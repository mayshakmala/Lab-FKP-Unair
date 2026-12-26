import { NextRequest } from "next/server"
import type { Prisma } from "@prisma/client"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { BLOCKING_STATUSES, isResearch } from "@/lib/booking"
import { CHECKIN_CLOSE, LAB_CLOSE, kindLabel, type Kind } from "@/lib/flow"
import { ApiError, handle, type CurrentUser } from "@/lib/http"
import type { Role } from "@/lib/lab"
import { notifyOfficer, notifyRole, notifyUser } from "@/lib/notify"
import {
  canGuard,
  isInside,
  letterContext,
  letterFacts,
  letterInclude,
  loadRequest,
  loanFacts,
  loanInclude,
  mayDecide,
  mayHandleLab,
  nextNumber,
  openLoans,
  roomFacts,
  roomInclude,
  signerOf,
} from "@/lib/requests"
import { sign, type Signer } from "@/lib/signature"
import { availability, freeUnits, nowUntil } from "@/lib/stock"
import { formatPeriod, formatSchedule, hasWeekend, wibDate, wibTime } from "@/lib/time"

export const dynamic = "force-dynamic"

type Params = { params: { kind: string; id: string } }
type Tx = Prisma.TransactionClient

const note = z.string().trim().max(500)
const present = z.literal(true, { errorMap: () => ({ message: "Pengguna belum menyetujui di depan petugas" }) })
const ids = z.array(z.number().int().positive())
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("reject"), reason: note.min(5, "Alasan minimal 5 karakter") }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("enter"), note: note.optional() }),
  z.object({ action: z.literal("exit"), note: note.optional() }),
  z.object({
    action: z.literal("handover"),
    unitIds: ids.min(1, "Pilih unit yang diserahkan"),
  }),
  z.object({
    action: z.literal("return"),
    // BELUM berarti unit belum dibawa kembali
    units: z.array(
      z.object({
        id: z.number().int().positive(),
        condition: z.enum(["BAIK", "RUSAK", "HILANG", "BELUM"]),
      })
    ),
    issueNote: note.optional(),
    present: present.optional(),
  }),
  z.object({ action: z.literal("resolve"), note: note.min(5, "Catatan minimal 5 karakter"), present }),
  z.object({ action: z.literal("finish"), present }),
  z.object({ action: z.literal("checkin"), unitIds: ids.min(1, "Pilih minimal satu alat") }),
  z.object({ action: z.literal("activate"), unitIds: ids.min(1, "Pilih minimal satu alat") }),
])
type Input = z.infer<typeof actionSchema>

const stale = () =>
  new ApiError(
    "Request tidak bisa diproses. Mungkin sudah diputuskan, dibatalkan, atau jadwalnya sudah lewat.",
    409
  )
const forbidden = () => new ApiError("Akses ditolak", 403)

function target({ params }: Params) {
  const id = Number(params.id)
  if (!(params.kind in kindLabel) || !Number.isInteger(id))
    throw new ApiError("Request tidak ditemukan", 404)
  return { kind: params.kind as Kind, id }
}

export const GET = (_req: NextRequest, context: Params) =>
  handle(null, async (user) => {
    const { kind, id } = target(context)
    return { request: await loadRequest(kind, id, user) }
  })

export const PATCH = (req: NextRequest, context: Params) =>
  handle(null, async (user) => {
    const { kind, id } = target(context)
    const input = actionSchema.parse(await req.json().catch(() => null))
    await loadRequest(kind, id, user) // memastikan user memang boleh melihatnya
    if (kind === "ruang") await actOnRoom(id, input, user)
    else if (kind === "alat") await actOnLoan(id, input, user)
    else await actOnLetter(id, input, user)
    return { request: await loadRequest(kind, id, user) }
  })

const STAGES = {
  PENDING_DOSEN: { step: "DOSEN", next: "PENDING_LABORAN", label: "dosen", by: "dosen" },
  PENDING_LABORAN: { step: "LABORAN", next: "PENDING_KASUBAG", label: "Laboran", by: "laboran" },
  PENDING_KASUBAG: { step: "KASUBAG", next: "DISETUJUI", label: "Kasubag", by: "kasubag" },
} as const

type Pending = {
  id: number
  number: string
  status: string
  applicantId: number | null
  dosenId: number | null
  lab: { officerId: number | null } | null
}

// Tahap yang sedang menunggu keputusan peran ini. Status awal ikut masuk ke `where`,
// jadi tahap tidak bisa dilompati dan satu request tidak bisa diputuskan dua kali.
function decision(input: { action: "approve" | "reject"; reason?: string }, user: CurrentUser, row: Pending) {
  if (!mayDecide(user, row)) throw stale()
  const stage = STAGES[row.status as keyof typeof STAGES]
  const approve = input.action === "approve"
  return {
    approve,
    stage,
    final: approve && stage.step === "KASUBAG",
    where: { id: row.id, status: row.status, startAt: approve ? { gt: new Date() } : undefined },
    data: {
      [`${stage.by}Id`]: user.id,
      [`${stage.by}At`]: new Date(),
      status: approve ? stage.next : "DITOLAK",
      rejectReason: approve ? null : input.reason,
    },
  }
}

// Kabari pemohon, lalu orang yang harus memproses berikutnya
async function tellDecision(
  kind: "ruang" | "alat",
  row: Pending & { rejectReason: string | null; applicant: { name: string } | null },
  { approve, final, stage }: ReturnType<typeof decision>,
  detail: string,
  next: string,
  user: CurrentUser
) {
  const open = `${kind}-${row.id}`
  await notifyUser(row.applicantId, {
    title: !approve
      ? "Request ditolak"
      : final
        ? "Request disetujui"
        : `Disetujui ${stage.label}, lanjut ke ${stage.step === "DOSEN" ? "Laboran" : "Kasubag"}`,
    body: approve
      ? `${row.number}: ${detail}.${final ? ` ${next}` : ""}`
      : `${row.number} ditolak ${user.name}: ${row.rejectReason}`,
    section: "request",
    open,
  })
  if (!approve || final) return
  const message = {
    title: `${kindLabel[kind]} menunggu persetujuan`,
    body: `${row.applicant?.name}: ${detail}.`,
    section: "persetujuan",
    open,
  }
  if (stage.step === "DOSEN") await notifyOfficer(row.lab?.officerId, message)
  else await notifyRole(["KASUBAG_SARPRAS"], message)
}

// Semua yang dikabari saat pengajuan masuk juga dikabari kalau pemohon membatalkan
async function tellCancelled(kind: "ruang" | "alat", row: Pending, body: string) {
  const message = { title: `${kindLabel[kind]} dibatalkan`, body, section: "pemantauan", open: `${kind}-${row.id}` }
  await notifyUser(row.dosenId, message)
  await notifyOfficer(row.lab?.officerId, message)
  await notifyRole(["KASUBAG_SARPRAS"], message)
}

// Tanda bukti selesai: pengguna menyetujui di depan petugas, lalu petugas ikut menandatangani
async function signFinished(
  tx: Tx,
  kind: "ruang" | "alat",
  id: number,
  facts: Record<string, unknown>,
  person: { id: number | null; name: string; identity: string },
  present: boolean | undefined,
  officer: Signer
) {
  if (!present) throw new ApiError("Pengguna belum menyetujui di depan petugas")
  await sign(tx, kind, id, facts, person, "KEMBALI_PEMOHON")
  await sign(tx, kind, id, facts, officer, "KEMBALI")
}

async function actOnRoom(id: number, input: Input, user: CurrentUser) {
  const open = `ruang-${id}`
  const load = (tx: Tx) => tx.roomBooking.findUniqueOrThrow({ where: { id }, include: roomInclude })

  if (input.action === "cancel") {
    const row = await load(prisma)
    const { count } = await prisma.roomBooking.updateMany({
      where: {
        id,
        applicantId: user.id,
        startAt: { gt: new Date() },
        AND: [{ status: row.status }, { status: { in: BLOCKING_STATUSES } }],
      },
      data: { status: "DIBATALKAN" },
    })
    if (!count) throw stale()
    await tellLoansRemain(row)
    const body = `${row.number}, ${row.lab.name}, dibatalkan pemohon.`
    await tellCancelled("ruang", row, body)
    if (row.status === "DISETUJUI")
      await notifyRole(guards(row), { title: "Jadwal lab dibatalkan", body, section: "" })
    return
  }

  if (input.action === "approve" || input.action === "reject") {
    const { row, step } = await prisma.$transaction(async (tx) => {
      const step = decision(input, user, await load(tx))
      const signer = step.approve ? await signerOf(tx, user.id) : null
      const { count } = await tx.roomBooking.updateMany({ where: step.where, data: step.data })
      if (!count) throw stale()
      const row = await load(tx)
      if (signer) await sign(tx, "ruang", id, roomFacts(row), signer, step.stage.step)
      return { row, step }
    })
    const schedule = `${row.lab.name}, ${formatSchedule(row.startAt, row.endAt)}`
    await tellDecision("ruang", row, step, schedule, "Surat izinnya sudah bisa dibuka.", user)
    if (!step.approve) await tellLoansRemain(row)
    if (step.final) {
      const holiday = hasWeekend(wibDate(row.startAt), wibDate(row.endAt))
      const message = { title: "Peminjaman lab disetujui", body: `${row.applicant.name}: ${schedule}.` }
      await notifyRole(guards(row), {
        title: holiday ? "Lab dipakai di hari libur" : "Jadwal lab baru disetujui",
        body: message.body,
        section: "",
      })
      await notifyOfficer(row.lab.officerId, { ...message, section: "jadwal", open })
      await notifyRole(["WADEK"], { ...message, section: "proses", open })
    }
    return
  }

  if (input.action === "enter" || input.action === "exit") {
    const type = input.action === "enter" ? "MASUK" : "KELUAR"
    const { row, finished } = await prisma.$transaction(async (tx) => {
      const row = await load(tx)
      if (!canGuard(user.role, row)) throw forbidden()
      const today = wibDate()
      const research = isResearch(row.activityType)
      if (row.status !== "DISETUJUI" || (type === "MASUK") === isInside(row)) throw stale()
      if (type === "MASUK") {
        if (wibDate(row.startAt) > today || wibDate(row.endAt) < today) throw stale()
      }
      await tx.roomVisitLog.create({
        data: { bookingId: id, type, staffId: user.id, note: input.note || null },
      })
      // Penelitian dan praktikum baru selesai setelah labnya diperiksa petugas
      const finished = type === "KELUAR" && !research
      if (finished) await tx.roomBooking.update({ where: { id }, data: { status: "SELESAI" } })
      return { row, finished }
    })
    const verb = type === "MASUK" ? "sudah masuk" : "sudah keluar dari"
    const body = `${row.applicant.name} ${verb} ${row.lab.name}, dicatat ${user.name}.`
    const title = type === "MASUK" ? "Lab mulai dipakai" : finished ? "Peminjaman lab selesai" : "Pengguna lab sudah keluar"
    await notifyOfficer(row.lab.officerId, { title, body, section: "pemantauan", open })
    await notifyUser(row.applicantId, { title, body, section: "request", open })
    if (type === "MASUK" && user.role === "PENJAGA_LAB" && row.isAfterHours)
      await notifyRole(["SATPAM"], {
        title: `Lab dipakai melewati ${LAB_CLOSE.replace(":", ".")}`,
        body,
        section: "",
      })
    return
  }

  if (input.action === "finish") {
    const row = await prisma.$transaction(async (tx) => {
      const row = await load(tx)
      if (!mayHandleLab(user, row.lab.officerId)) throw forbidden()
      if (row.status !== "DISETUJUI" || !isResearch(row.activityType) || !row.visits.length || isInside(row))
        throw stale()
      const officer = await signerOf(tx, user.id)
      await tx.roomBooking.update({ where: { id }, data: { status: "SELESAI" } })
      const { applicant } = row
      await signFinished(tx, "ruang", id, roomFacts(row), { id: applicant.id, name: applicant.name, identity: applicant.username }, input.present, officer)
      return row
    })
    await notifyUser(row.applicantId, {
      title: "Tanda bukti selesai terbit",
      body: `${row.number} selesai dan lab sudah diperiksa. Buktinya bisa dibuka di menu Dokumen.`,
      section: "request",
      open,
    })
    await notifyRole(["KASUBAG_SARPRAS"], {
      title: "Pemakaian lab selesai",
      body: `${row.applicant.name} sudah selesai memakai ${row.lab.name}, dan labnya sudah diperiksa.`,
      section: "pemantauan",
      open,
    })
    return
  }
  throw forbidden()
}

// Lab batal dipakai, tapi alat yang diajukan bersamanya tidak ikut batal
async function tellLoansRemain(row: {
  applicantId: number
  number: string
  loans: { id: number; number: string; status: string }[]
}) {
  for (const loan of row.loans.filter((l) => BLOCKING_STATUSES.includes(l.status)))
    await notifyUser(row.applicantId, {
      title: "Peminjaman alat Anda masih berjalan",
      body: `Lab ${row.number} tidak jadi dipakai. Batalkan juga ${loan.number} kalau alatnya tidak diperlukan.`,
      section: "request",
      open: `alat-${loan.id}`,
    })
}

const guards = (row: { startAt: Date; isAfterHours: boolean }) =>
  (["PENJAGA_LAB", "SATPAM"] as Role[]).filter((role) => canGuard(role, row))

const loadLoan = (tx: Tx, id: number) => tx.loan.findUniqueOrThrow({ where: { id }, include: loanInclude })

async function actOnLoan(id: number, input: Input, user: CurrentUser) {
  const open = `alat-${id}`
  const load = (tx: Tx) => loadLoan(tx, id)

  if (input.action === "cancel") {
    const row = await load(prisma)
    const { count } = await prisma.loan.updateMany({
      where: { id, applicantId: user.id, AND: [{ status: row.status }, { status: { in: BLOCKING_STATUSES } }] },
      data: { status: "DIBATALKAN" },
    })
    if (!count) throw stale()
    await tellCancelled("alat", row, `${row.number} dibatalkan pemohon.`)
    return
  }

  if (input.action === "approve" || input.action === "reject") {
    const { row, step } = await prisma.$transaction(async (tx) => {
      const step = decision(input, user, await load(tx))
      const signer = step.approve ? await signerOf(tx, user.id) : null
      const { count } = await tx.loan.updateMany({ where: step.where, data: step.data })
      if (!count) throw stale()
      const row = await load(tx)
      if (signer) await sign(tx, "alat", id, loanFacts(row, step.stage.step), signer, step.stage.step)
      return { row, step }
    })
    const detail = `${row.items.map((i) => `${i.quantity} ${i.equipment.name}`).join(", ")}, ${formatPeriod(row.startAt, row.endAt)}`
    await tellDecision("alat", row, step, detail, "Ambil alatnya di petugas lab pada tanggal mulai.", user)
    if (step.final) {
      const body = `${row.applicant?.name}: ${detail}.`
      await notifyOfficer(row.lab?.officerId, { title: "Siapkan penyerahan alat", body, section: "penyerahan", open })
      await notifyRole(["WADEK"], { title: "Peminjaman alat disetujui", body, section: "proses", open })
    }
    return
  }

  if (input.action === "checkin") {
    const row = await load(prisma)
    if (row.applicantId !== user.id) throw forbidden()
    const today = wibDate()
    if (
      row.type !== "PENELITIAN" ||
      row.status !== "DIGUNAKAN" ||
      wibDate(row.startAt) > today ||
      wibDate(row.endAt) < today
    )
      throw stale()
    if (wibTime() >= CHECKIN_CLOSE)
      throw new ApiError(
        "Check-in ditutup pukul 09.00, jadi alat dianggap tidak dipinjam hari ini. Datang ke Laboran kalau tetap perlu.",
        409
      )
    const held = row.items.flatMap((i) => i.units.filter((u) => !u.returnedAt).map((u) => u.unitId))
    const unitIds = [...new Set(input.unitIds)]
    if (unitIds.some((unit) => !held.includes(unit))) throw new ApiError("Unit tidak sesuai pinjaman")
    if (row.checkIns.some((c) => c.date === today))
      throw new ApiError("Anda sudah check-in hari ini", 409)
    await prisma.loanCheckIn.create({
      data: { loanId: id, date: today, units: { create: unitIds.map((unitId) => ({ unitId })) } },
    })
    return
  }

  if (!mayHandleLab(user, (await load(prisma)).lab?.officerId)) throw forbidden()

  // Peminjam yang telat check-in datang ke Laboran, lalu pinjaman hari ini diaktifkan lagi
  if (input.action === "activate") {
    const row = await prisma.$transaction(
      async (tx) => {
        const loan = await load(tx)
        const today = wibDate()
        if (
          loan.type !== "PENELITIAN" ||
          loan.status !== "DIGUNAKAN" ||
          wibDate(loan.startAt) > today ||
          wibDate(loan.endAt) < today
        )
          throw stale()
        if (wibTime() < CHECKIN_CLOSE)
          throw new ApiError("Belum lewat pukul 09.00. Peminjam masih bisa check-in sendiri.", 409)
        if (loan.checkIns.some((c) => c.date === today)) throw new ApiError("Hari ini sudah check-in", 409)
        const unitIds = [...new Set(input.unitIds)]
        const held = loan.items.flatMap((i) =>
          i.units.filter((u) => !u.returnedAt).map((u) => ({ unitId: u.unitId, code: u.unit.code, item: i }))
        )
        const chosen = held.filter((u) => unitIds.includes(u.unitId))
        if (chosen.length !== unitIds.length) throw new ApiError("Unit tidak sesuai pinjaman")
        // Sejak 09.00 unitnya sudah dilepas, jadi bisa saja sudah dipakai orang lain
        const taken = await tx.loanItemUnit.findFirst({
          where: { unitId: { in: unitIds }, returnedAt: null, loanItem: { loanId: { not: id } } },
          include: { unit: true },
        })
        if (taken) throw new ApiError(`${taken.unit.code} sudah dipinjam orang lain hari ini.`, 409)
        if (loan.handedOverAt && wibDate(loan.handedOverAt) < today) {
          const stock = await availability(tx, nowUntil(today, "23:59"))
          for (const { equipmentId, equipment } of loan.items) {
            const need = chosen.filter((u) => u.item.equipmentId === equipmentId).length
            if (need > (stock.find((s) => s.id === equipmentId)?.available ?? 0))
              throw new ApiError(`${equipment.name} sudah dipesan orang lain hari ini.`, 409)
          }
        }
        await tx.loanCheckIn.create({
          data: {
            loanId: id,
            date: today,
            activatedById: user.id,
            units: { create: unitIds.map((unitId) => ({ unitId })) },
          },
        })
        return loan
      },
      { isolationLevel: "Serializable" }
    )
    await notifyUser(row.applicantId, {
      title: "Pinjaman hari ini aktif lagi",
      body: `${row.number} diaktifkan ${user.name} karena lewat batas check-in. Besok check-in sebelum pukul 09.00, ya.`,
      section: "request",
      open,
    })
    return
  }

  if (input.action === "handover") {
    const row = await prisma.$transaction(
      async (tx) => {
        const signer = await signerOf(tx, user.id)
        const loan = await load(tx)
        const now = new Date()
        if (loan.status !== "DISETUJUI" || loan.endAt < now) throw stale()
        if (wibDate(loan.startAt) > wibDate(now))
          throw new ApiError("Alat baru bisa diserahkan pada tanggal mulai", 409)
        const picked = [...new Set(input.unitIds)]
        const free = await freeUnits(tx, { startAt: now, endAt: loan.endAt })
        const units = free.filter((u) => picked.includes(u.id))
        if (units.length !== picked.length)
          throw new ApiError("Ada unit yang tidak tersedia. Pilih unit lain.", 409)
        for (const item of loan.items)
          if (units.filter((u) => u.equipmentId === item.equipmentId).length !== item.quantity)
            throw new ApiError(`Pilih tepat ${item.quantity} unit ${item.equipment.name}`)
        if (units.some((u) => !loan.items.some((i) => i.equipmentId === u.equipmentId)))
          throw new ApiError("Ada unit di luar daftar request")
        for (const item of loan.items)
          await tx.loanItemUnit.createMany({
            data: units
              .filter((u) => u.equipmentId === item.equipmentId)
              .map((u) => ({ loanItemId: item.id, unitId: u.id })),
          })
        await tx.loan.update({
          where: { id },
          data: {
            status: "DIGUNAKAN",
            handedOverById: user.id,
            handedOverAt: now,
          },
        })
        const updated = await load(tx)
        await sign(tx, "alat", id, loanFacts(updated, "SERAH"), signer, "SERAH")
        return updated
      },
      { isolationLevel: "Serializable" }
    )
    await notifyUser(row.applicantId, {
      title: "Alat sudah diserahkan",
      body: `${row.number}. ${row.type === "PENELITIAN" ? "Jangan lupa check-in setiap hari sebelum pukul 09.00." : "Kembalikan tepat waktu, ya."}`,
      section: "request",
      open,
    })
    return
  }

  if (input.action === "return") {
    const row = await prisma.$transaction(async (tx) => {
      const signer = await signerOf(tx, user.id)
      const loan = await load(tx)
      if (loan.status !== "DIGUNAKAN") throw stale()
      const held = loan.items.flatMap((i) => i.units)
      const result = new Map(input.units.map((u) => [u.id, u.condition]))
      if (held.some((u) => !result.has(u.id)) || result.size !== held.length)
        throw new ApiError("Isi kondisi semua unit")
      const complete = held.every((u) => result.get(u.id) === "BAIK")
      if (!complete && (input.issueNote?.length ?? 0) < 5)
        throw new ApiError("Catatan masalah wajib diisi, minimal 5 karakter")
      const now = new Date()
      for (const unit of held) {
        const condition = result.get(unit.id)!
        if (condition === "BELUM") continue
        await tx.loanItemUnit.update({
          where: { id: unit.id },
          data: { conditionReturn: condition, returnedAt: now },
        })
        if (condition !== "BAIK")
          await tx.equipmentUnit.update({ where: { id: unit.unitId }, data: { condition } })
      }
      await tx.loan.update({
        where: { id },
        data: complete
          ? { status: "SELESAI", returnedAt: now }
          : { status: "BELUM_LENGKAP", issueNote: input.issueNote },
      })
      const updated = await load(tx)
      if (complete)
        await signFinished(tx, "alat", id, loanFacts(updated, "KEMBALI"), borrower(updated), input.present, signer)
      return updated
    })
    await tellReturned(row, open)
    return
  }

  if (input.action === "resolve") {
    const row = await prisma.$transaction(async (tx) => {
      const signer = await signerOf(tx, user.id)
      const loan = await load(tx)
      if (loan.status !== "BELUM_LENGKAP") throw stale()
      const now = new Date()
      for (const unit of loan.items.flatMap((i) => i.units)) {
        // Barang yang rusak/hilang sudah diganti, dan yang tertinggal sudah kembali
        if (unit.conditionReturn !== "BAIK")
          await tx.equipmentUnit.update({ where: { id: unit.unitId }, data: { condition: "BAIK" } })
        if (!unit.returnedAt)
          await tx.loanItemUnit.update({
            where: { id: unit.id },
            data: { conditionReturn: "BAIK", returnedAt: now },
          })
      }
      await tx.loan.update({
        where: { id },
        data: { status: "SELESAI", returnedAt: now, resolvedNote: input.note },
      })
      const updated = await load(tx)
      await signFinished(tx, "alat", id, loanFacts(updated, "KEMBALI"), borrower(updated), input.present, signer)
      return updated
    })
    await tellReturned(row, open)
    return
  }
  throw forbidden()
}

const borrower = (row: Awaited<ReturnType<typeof loadLoan>>) => ({
  id: row.applicantId,
  name: row.applicant?.name ?? row.walkInName ?? "",
  identity: row.applicant?.username ?? row.walkInIdentity ?? "",
})

async function tellReturned(row: Awaited<ReturnType<typeof loadLoan>>, open: string) {
  const done = row.status === "SELESAI"
  await notifyUser(row.applicantId, {
    title: done ? "Pengembalian selesai" : "Pengembalian belum lengkap",
    body: done
      ? `${row.number} selesai.${row.isWalkIn ? "" : " Surat Bebas Pinjam sudah bisa diajukan kalau diperlukan."}`
      : `${row.number}: ${row.issueNote}`,
    section: done && !row.isWalkIn ? "bebas-pinjam" : "request",
    open: done && !row.isWalkIn ? undefined : open,
  })
  if (!done)
    await notifyRole(["KASUBAG_SARPRAS", "WADEK"], {
      title: "Ada masalah pengembalian alat",
      body: `${row.number}: ${row.issueNote}`,
      section: "",
    })
}

// Petugas tiap lab menandatangani bagiannya, setelah lengkap baru Kasubag
async function actOnLetter(id: number, input: Input, user: CurrentUser) {
  if (input.action !== "approve" && input.action !== "reject") throw forbidden()
  const { action } = input
  const reason = input.action === "reject" ? input.reason : null
  const row = await prisma.$transaction(async (tx) => {
    const load = () => tx.clearanceLetter.findUniqueOrThrow({ where: { id }, include: letterInclude })
    const letter = await load()
    const { labs, signed } = await letterContext(tx, [id])
    const kasubag = letter.status === "PENDING_KASUBAG" && user.role === "KASUBAG_SARPRAS"
    const open = labs.filter((lab) => !signed.some((s) => s.step === `LAB-${lab.id}`))
    const mine = letter.status === "PENDING" ? open.filter((lab) => mayHandleLab(user, lab.officerId)) : []
    if (!kasubag && !mine.length) throw stale()

    if (action === "reject")
      return tx.clearanceLetter.update({
        where: { id },
        data: { status: "DITOLAK", rejectReason: reason, decidedById: user.id, decidedAt: new Date() },
        include: letterInclude,
      })

    const signer = await signerOf(tx, user.id)
    const blocking = await openLoans(tx, letter.applicantId)
    if (blocking.length)
      throw new ApiError(
        `Pemohon masih punya pinjaman terbuka: ${blocking.map((l) => l.number).join(", ")}.`,
        409
      )
    if (kasubag) {
      const updated = await tx.clearanceLetter.update({
        where: { id },
        data: {
          status: "DISETUJUI",
          number: await nextNumber(tx, "SBP"),
          decidedById: user.id,
          decidedAt: new Date(),
        },
        include: letterInclude,
      })
      await sign(tx, "surat", id, letterFacts(updated, "KASUBAG"), signer, "KASUBAG")
      return updated
    }
    for (const lab of mine) await sign(tx, "surat", id, letterFacts(letter, `LAB-${lab.id}`), signer, `LAB-${lab.id}`)
    if (mine.length < open.length) return letter
    return tx.clearanceLetter.update({ where: { id }, data: { status: "PENDING_KASUBAG" }, include: letterInclude })
  })

  const open = `surat-${id}`
  if (row.status === "PENDING_KASUBAG")
    await notifyRole(["KASUBAG_SARPRAS"], {
      title: "Surat bebas pinjam menunggu tanda tangan",
      body: `Semua petugas lab sudah menandatangani surat ${row.applicant.name}.`,
      section: "persetujuan",
      open,
    })
  if (row.status !== "DISETUJUI" && row.status !== "DITOLAK") return
  const ok = row.status === "DISETUJUI"
  await notifyUser(row.applicantId, {
    title: ok ? "Surat bebas pinjam terbit" : "Surat bebas pinjam ditolak",
    body: ok
      ? `Nomor ${row.number}. Suratnya sudah bisa dibuka.`
      : `Alasan: ${row.rejectReason}`,
    section: ok ? "dokumen" : "request",
  })
}
