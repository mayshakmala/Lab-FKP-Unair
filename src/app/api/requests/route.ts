import { NextRequest } from "next/server"
import type { Prisma } from "@prisma/client"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { BLOCKING_STATUSES } from "@/lib/booking"
import { isApplicant } from "@/lib/flow"
import { ApiError, handle } from "@/lib/http"
import {
  canGuard,
  expireStale,
  letterContext,
  lettersWaitingFor,
  mayHandleLab,
  letterDto,
  letterInclude,
  loanDto,
  loanInclude,
  roomDto,
  roomInclude,
} from "@/lib/requests"
import { dayRange, wibDate } from "@/lib/time"

export const dynamic = "force-dynamic"

const PAGE = 20
const schema = z.object({
  kind: z.enum(["ruang", "alat", "surat"]),
  // queue: menunggu keputusan saya, history: sudah saya putuskan,
  // incoming: sudah diajukan tapi belum sampai giliran saya, active: jadwal lab yang belum lewat
  view: z.enum(["all", "queue", "history", "handover", "out", "research", "incoming", "active"]).default("all"),
  q: z.string().trim().max(100).default(""),
  status: z.string().max(30).default(""),
  date: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).default(""),
  page: z.coerce.number().int().min(1).default(1),
})

export const GET = (req: NextRequest) =>
  handle(null, async (user) => {
    const { kind, view, q, status, date, page } = schema.parse(
      Object.fromEntries(req.nextUrl.searchParams)
    )
    await expireStale()

    const guard = user.role === "PENJAGA_LAB" || user.role === "SATPAM"
    if (guard && kind !== "ruang") throw new ApiError("Akses ditolak", 403)
    const isLaboran = user.role === "LABORAN"
    const isDosen = user.role === "DOSEN"
    if (isDosen && kind === "surat") throw new ApiError("Akses ditolak", 403)
    const own = isApplicant(user.role)
      ? { applicantId: user.id }
      : isDosen && kind !== "surat"
        ? { dosenId: user.id }
        : {}
    // Lab yang sudah punya petugas hanya muncul di antrean petugasnya
    const myLab = { OR: [{ officerId: null }, { officerId: user.id }] }
    const mine =
      view === "history"
        ? isLaboran
          ? { laboranId: user.id }
          : isDosen
            ? { dosenAt: { not: null } }
            : { kasubagId: user.id }
        : view === "queue"
          ? { status: isLaboran ? "PENDING_LABORAN" : isDosen ? "PENDING_DOSEN" : "PENDING_KASUBAG" }
          : view === "incoming" && !guard
            ? { status: { in: isLaboran ? ["PENDING_DOSEN"] : ["PENDING_DOSEN", "PENDING_LABORAN"] } }
            : {}
    const applicant: Prisma.UserWhereInput = {
      OR: [{ name: { contains: q } }, { username: { contains: q } }],
    }
    const byStatus = status ? { status } : {}
    // Tampilan harian selalu utuh, tanpa halaman
    const skip = date ? undefined : (page - 1) * PAGE
    const take = date ? undefined : PAGE
    const oldestFirst = view === "queue" || view === "handover" || view === "out"
    const orderBy = { id: oldestFirst ? ("asc" as const) : ("desc" as const) }

    if (kind === "ruang") {
      const range = date ? dayRange(date) : null
      const where: Prisma.RoomBookingWhereInput = {
        AND: [
          own,
          mine,
          byStatus,
          view === "queue" && isLaboran ? { lab: myLab } : {},
          view === "incoming" && isLaboran ? { lab: myLab } : {},
          view === "active" ? { status: { in: BLOCKING_STATUSES }, endAt: { gt: new Date() } } : {},
          guard && view === "incoming" ? { status: { in: BLOCKING_STATUSES }, startAt: { gte: dayRange(wibDate()).end } } : {},
          guard && view !== "incoming" ? { status: { in: ["DISETUJUI", "SELESAI"] } } : {},
          user.role === "SATPAM" ? { isAfterHours: true } : {},
          range ? { startAt: { lt: range.end }, endAt: { gte: range.start } } : {},
          range && !status && !guard
            ? { status: { in: [...BLOCKING_STATUSES, "SELESAI"] } }
            : {},
          q
            ? { OR: [{ number: { contains: q } }, { applicant }, { lab: { name: { contains: q } } }] }
            : {},
        ],
      }
      const [rows, total] = await Promise.all([
        prisma.roomBooking.findMany({
          where,
          include: roomInclude,
          orderBy: date || (guard && view === "incoming") ? { startAt: "asc" } : orderBy,
          skip,
          take,
        }),
        prisma.roomBooking.count({ where }),
      ])
      const visible = guard && (date || view === "incoming") ? rows.filter((r) => canGuard(user.role, r)) : rows
      return { items: visible.map((r) => roomDto(r, user)), total, pageSize: PAGE }
    }

    if (kind === "alat") {
      const where: Prisma.LoanWhereInput = {
        AND: [
          own,
          mine,
          status === "TERLAMBAT"
            ? { status: "DIGUNAKAN", endAt: { lt: new Date() } }
            : byStatus,
          isLaboran && ["queue", "incoming", "handover", "out"].includes(view)
            ? { OR: [{ labId: null }, { lab: myLab }] }
            : {},
          view === "handover" ? { status: "DISETUJUI" } : {},
          view === "out" ? { status: { in: ["DIGUNAKAN", "BELUM_LENGKAP"] } } : {},
          view === "research" ? { status: "DIGUNAKAN", type: "PENELITIAN" } : {},
          q
            ? {
                OR: [
                  { number: { contains: q } },
                  { applicant },
                  { walkInName: { contains: q } },
                  { items: { some: { equipment: { name: { contains: q } } } } },
                ],
              }
            : {},
        ],
      }
      const [rows, total] = await Promise.all([
        prisma.loan.findMany({ where, include: loanInclude, orderBy, skip, take }),
        prisma.loan.count({ where }),
      ])
      return { items: rows.map((r) => loanDto(r, user)), total, pageSize: PAGE }
    }

    const context = await letterContext(prisma, [])
    const myLabs = context.labs.filter((lab) => mayHandleLab(user, lab.officerId)).map((lab) => lab.id)
    const waiting = view === "queue" && isLaboran ? await lettersWaitingFor(prisma, myLabs) : []
    const where: Prisma.ClearanceLetterWhereInput = {
      AND: [
        own,
        byStatus,
        view === "incoming" ? { status: "PENDING" } : {},
        view === "queue" ? (isLaboran ? { id: { in: waiting } } : { status: "PENDING_KASUBAG" }) : {},
        view === "history" ? { decidedById: user.id } : {},
        q ? { OR: [{ number: { contains: q } }, { applicant }] } : {},
      ],
    }
    const [rows, total] = await Promise.all([
      prisma.clearanceLetter.findMany({ where, include: letterInclude, orderBy, skip, take }),
      prisma.clearanceLetter.count({ where }),
    ])
    const { signed } = await letterContext(prisma, rows.map((r) => r.id))
    return { items: rows.map((r) => letterDto(r, user, { labs: context.labs, signed })), total, pageSize: PAGE }
  })
