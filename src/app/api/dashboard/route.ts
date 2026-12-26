import prisma from "@/lib/prisma"
import { isApplicant } from "@/lib/flow"
import { PENDING_STATUSES } from "@/lib/booking"
import { handle } from "@/lib/http"
import { expireStale, lettersWaitingFor } from "@/lib/requests"
import { addDays, dayRange, formatMonth, fromWib, usageHours, wibDate } from "@/lib/time"

export const dynamic = "force-dynamic"

const PENDING = PENDING_STATUSES

export const GET = () =>
  handle(null, async (user) => {
    await expireStale()
    const now = new Date()
    const day = dayRange(wibDate())
    const today = { gte: day.start, lt: day.end }

    if (isApplicant(user.role)) {
      const mine = { applicantId: user.id }
      const [rooms, loans, upcoming, toReturn, checkIns] = await Promise.all([
        prisma.roomBooking.count({ where: { ...mine, status: { in: PENDING } } }),
        prisma.loan.count({ where: { ...mine, status: { in: PENDING } } }),
        prisma.roomBooking.count({ where: { ...mine, status: "DISETUJUI", endAt: { gt: now } } }),
        prisma.loanItemUnit.count({ where: { returnedAt: null, loanItem: { loan: mine } } }),
        prisma.loan.count({
          where: {
            ...mine,
            type: "PENELITIAN",
            status: "DIGUNAKAN",
            startAt: { lt: day.end },
            endAt: { gte: day.start },
            checkIns: { none: { date: wibDate() } },
          },
        }),
      ])
      const pickup = await prisma.loan.count({ where: { ...mine, status: "DISETUJUI" } })
      return { pending: rooms + loans, upcoming, toReturn, pickup, checkIns }
    }

    if (user.role === "DOSEN") {
      const mine = { dosenId: user.id }
      const running = { in: ["PENDING_LABORAN", "PENDING_KASUBAG", "DISETUJUI", "DIGUNAKAN", "BELUM_LENGKAP"] }
      const [rooms, loans, runningRooms, runningLoans] = await Promise.all([
        prisma.roomBooking.count({ where: { ...mine, status: "PENDING_DOSEN" } }),
        prisma.loan.count({ where: { ...mine, status: "PENDING_DOSEN" } }),
        prisma.roomBooking.count({ where: { ...mine, status: running } }),
        prisma.loan.count({ where: { ...mine, status: running } }),
      ])
      return { rooms, loans, running: runningRooms + runningLoans }
    }

    if (user.role === "LABORAN") {
      const myLab = { OR: [{ officerId: null }, { officerId: user.id }] }
      const lab = { OR: [{ labId: null }, { lab: myLab }] }
      const myLabs = await prisma.lab.findMany({ where: { isActive: true, ...myLab }, select: { id: true } })
      const [rooms, loans, letters, handover, dueToday, late, issues, research, checkedIn, incoming] =
        await Promise.all([
          prisma.roomBooking.count({ where: { status: "PENDING_LABORAN", lab: myLab } }),
          prisma.loan.count({ where: { status: "PENDING_LABORAN", ...lab } }),
          lettersWaitingFor(prisma, myLabs.map((l) => l.id)).then((ids) => ids.length),
          prisma.loan.count({ where: { ...lab, status: "DISETUJUI", startAt: { lt: day.end } } }),
          prisma.loan.count({ where: { ...lab, status: "DIGUNAKAN", endAt: today } }),
          prisma.loan.count({ where: { ...lab, status: "DIGUNAKAN", endAt: { lt: now } } }),
          prisma.loan.count({ where: { ...lab, status: "BELUM_LENGKAP" } }),
          prisma.loan.count({ where: { status: "DIGUNAKAN", type: "PENELITIAN" } }),
          prisma.loanCheckIn.count({ where: { date: wibDate(), loan: { status: "DIGUNAKAN" } } }),
          Promise.all([
            prisma.roomBooking.count({ where: { status: "PENDING_DOSEN", lab: myLab } }),
            prisma.loan.count({ where: { status: "PENDING_DOSEN", ...lab } }),
          ]).then(([a, b]) => a + b),
        ])
      return { pending: rooms + loans + letters, handover, dueToday, late, issues, research, checkedIn, incoming }
    }

    if (user.role === "KASUBAG_SARPRAS") {
      const [rooms, afterHours, loans, letters, incoming, approvedRooms, approvedLoans] = await Promise.all([
        prisma.roomBooking.count({ where: { status: "PENDING_KASUBAG" } }),
        prisma.roomBooking.count({ where: { status: "PENDING_KASUBAG", isAfterHours: true } }),
        prisma.loan.count({ where: { status: "PENDING_KASUBAG" } }),
        prisma.clearanceLetter.count({ where: { status: "PENDING_KASUBAG" } }),
        Promise.all([
          prisma.loan.count({ where: { status: { in: ["PENDING_DOSEN", "PENDING_LABORAN"] } } }),
          prisma.roomBooking.count({ where: { status: { in: ["PENDING_DOSEN", "PENDING_LABORAN"] } } }),
        ]).then(([a, b]) => a + b),
        prisma.roomBooking.count({ where: { kasubagId: user.id, kasubagAt: today, status: { not: "DITOLAK" } } }),
        prisma.loan.count({ where: { kasubagId: user.id, kasubagAt: today, status: { not: "DITOLAK" } } }),
      ])
      return { rooms, afterHours, loans, letters, incoming, approvedToday: approvedRooms + approvedLoans }
    }

    if (user.role !== "WADEK") return {}

    // Enam bulan terakhir, bulan ini paling akhir
    const months: string[] = []
    let cursor = `${wibDate().slice(0, 7)}-01`
    for (let i = 0; i < 6; i++) {
      months.unshift(cursor)
      cursor = `${addDays(cursor, -1).slice(0, 7)}-01`
    }
    const since = fromWib(months[0])
    const [roomRows, loanRows, pendingRooms, pendingLoans, issues, late, labs] = await Promise.all([
      prisma.roomBooking.findMany({
        where: { endAt: { gte: since }, status: { in: ["DISETUJUI", "SELESAI"] } },
        select: { startAt: true, endAt: true, labId: true },
      }),
      prisma.loan.findMany({
        where: { startAt: { gte: since }, status: { in: ["DISETUJUI", "DIGUNAKAN", "BELUM_LENGKAP", "SELESAI"] } },
        select: { startAt: true },
      }),
      prisma.roomBooking.count({ where: { status: { in: PENDING } } }),
      prisma.loan.count({ where: { status: { in: PENDING } } }),
      prisma.loan.count({ where: { status: "BELUM_LENGKAP" } }),
      prisma.loan.count({ where: { status: "DIGUNAKAN", endAt: { lt: now } } }),
      prisma.lab.findMany({ where: { isActive: true }, orderBy: { code: "asc" } }),
    ])
    const inMonth = (at: Date, month: string) => wibDate(at).slice(0, 7) === month.slice(0, 7)
    const current = months[5]
    const monthEnd = `${current.slice(0, 7)}-31`
    return {
      months: months.map((m) => ({
        label: formatMonth(fromWib(m)),
        rooms: roomRows.filter((r) => inMonth(r.startAt, m)).length,
        loans: loanRows.filter((r) => inMonth(r.startAt, m)).length,
      })),
      labs: labs
        .map((lab) => ({
          name: lab.name.replace("Laboratorium ", ""),
          code: lab.code,
          hours:
            Math.round(
              roomRows
                .filter((r) => r.labId === lab.id)
                .reduce((sum, r) => sum + usageHours(r.startAt, r.endAt, current, monthEnd), 0) * 10
            ) / 10,
        }))
        .sort((a, b) => b.hours - a.hours),
      pending: pendingRooms + pendingLoans,
      issues,
      late,
    }
  })

