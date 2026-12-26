import type { Prisma } from "@prisma/client"
import type { z } from "zod"
import prisma from "@/lib/prisma"
import { ApiError, type CurrentUser } from "@/lib/http"
import {
  LAB_CLOSE,
  isApplicant,
  requestKey,
  stepLabel,
  type Action,
  type Kind,
  type Person,
  type RequestDto,
  type TrackNode,
} from "@/lib/flow"
import { isSealValid, sign, verifyCode, type DocKind, type Signer } from "@/lib/signature"
import { formatPeriod, formatSchedule, formatShortDate, formatTime, wibDate, wibTime } from "@/lib/time"
import {
  BLOCKING_STATUSES,
  PENDING_STATUSES,
  RESEARCH_TYPES,
  isAfterHours,
  isResearch,
  toRange,
  type bookingSchema,
} from "@/lib/booking"
import { notifyOfficer, notifyUser } from "@/lib/notify"

type Db = Prisma.TransactionClient

const person = {
  select: {
    id: true,
    name: true,
    username: true,
    email: true,
    phone: true,
    institution: true,
    idCardPath: true,
    studyProgram: true,
    address: true,
  },
} satisfies Prisma.UserDefaultArgs
const staff = { select: { name: true } } satisfies Prisma.UserDefaultArgs

export const roomInclude = {
  lab: true,
  members: { orderBy: { id: "asc" } },
  applicant: person,
  dosen: staff,
  laboran: staff,
  kasubag: staff,
  visits: { orderBy: { id: "asc" }, include: { staff } },
  loans: { select: { id: true, number: true, status: true } },
} satisfies Prisma.RoomBookingInclude

export const loanInclude = {
  members: { orderBy: { id: "asc" } },
  lab: true,
  roomBooking: { select: { id: true, number: true, status: true } },
  applicant: {
    select: {
      ...person.select,
      clearanceRequests: {
        where: { status: "DISETUJUI" },
        orderBy: { id: "desc" },
        take: 1,
        select: { decidedAt: true },
      },
    },
  },
  dosen: staff,
  laboran: staff,
  kasubag: staff,
  handedOverBy: staff,
  items: {
    orderBy: { id: "asc" },
    include: {
      equipment: { select: { name: true } },
      units: { orderBy: { id: "asc" }, include: { unit: { select: { code: true } } } },
    },
  },
  checkIns: { include: { units: { select: { unitId: true } } } },
} satisfies Prisma.LoanInclude

export const letterInclude = {
  applicant: person,
  decidedBy: staff,
} satisfies Prisma.ClearanceLetterInclude

type Room = Prisma.RoomBookingGetPayload<{ include: typeof roomInclude }>
type Loan = Prisma.LoanGetPayload<{ include: typeof loanInclude }>
type Letter = Prisma.ClearanceLetterGetPayload<{ include: typeof letterInclude }>

// ---------- Isi dokumen yang disegel tanda tangan ----------

const memberFacts = (members: { name: string; identity: string }[]) =>
  members.map((m) => [m.name, m.identity])

export const roomFacts = (r: Room) => ({
  number: r.number,
  applicantId: r.applicantId,
  labId: r.labId,
  dosenId: r.dosenId,
  startAt: r.startAt.toISOString(),
  endAt: r.endAt.toISOString(),
  purpose: r.purpose,
  activity: [r.activityType, r.activityName],
  members: memberFacts(r.members),
})

export function loanFacts(l: Loan, step: string) {
  const units = l.items.flatMap((i) => i.units)
  return {
    number: l.number,
    type: l.type,
    applicantId: l.isWalkIn ? null : l.applicantId,
    labId: l.labId,
    dosenId: l.dosenId,
    walkIn: [l.walkInName, l.walkInIdentity],
    startAt: l.startAt.toISOString(),
    endAt: l.endAt.toISOString(),
    purpose: l.purpose,
    members: memberFacts(l.members),
    items: l.items.map((i) => [i.equipmentId, i.quantity]),
    ...(step === "SERAH" ? { units: units.map((u) => u.unitId) } : {}),
    ...(step.startsWith("KEMBALI")
      ? { returns: units.map((u) => [u.unitId, u.conditionReturn]) }
      : {}),
  }
}

export const letterFacts = (c: Letter, step: string) => ({
  applicantId: c.applicantId,
  purpose: c.purpose,
  note: c.note,
  ...(step === "KASUBAG" ? { number: c.number } : {}),
})

// ---------- Bentuk data untuk tampilan ----------

const fileName = (path: string | null | undefined) =>
  path?.split(/[\\/]/).pop() ?? null

const iso = (at: Date | null) => at?.toISOString() ?? null

function applicantDto(
  user: Room["applicant"] | null,
  fallback?: { name: string | null; identity: string | null }
) {
  return {
    name: user?.name ?? fallback?.name ?? "-",
    identity: user?.username ?? fallback?.identity ?? "-",
    idCardFile: fileName(user?.idCardPath),
    email: user?.email ?? null,
    phone: user?.phone ?? null,
    institution: user?.institution ?? null,
    studyProgram: user?.studyProgram ?? null,
    address: user?.address ?? null,
  }
}

const STOPPED = ["DITOLAK", "DIBATALKAN", "KEDALUWARSA"]

type Decision = { name: string } | null

function approvalTrack(row: {
  status: string
  createdAt: Date
  updatedAt: Date
  dosen: Decision
  dosenAt: Date | null
  laboran: Decision
  laboranAt: Date | null
  kasubag: Decision
  kasubagAt: Date | null
}): TrackNode[] {
  // Penolakan dicatat pada tahap terakhir yang memutuskan
  const rejectedBy =
    row.status !== "DITOLAK" ? null : row.kasubagAt ? "KASUBAG" : row.laboranAt ? "LABORAN" : "DOSEN"

  const node = (label: string, key: string, who: Decision, at: Date | null): TrackNode => {
    const name = who?.name ?? ""
    if (rejectedBy === key) return { label, note: `Ditolak ${name}`.trim(), at: iso(at), state: "fail" }
    if (at) return { label, note: name, at: iso(at), state: "done" }
    if (row.status === `PENDING_${key}`)
      return { label, note: name ? `Menunggu ${name}` : "Sedang ditinjau", at: null, state: "now" }
    return { label, note: "", at: null, state: "todo" }
  }

  const track: TrackNode[] = [
    { label: "Diajukan", note: "", at: iso(row.createdAt), state: "done" },
    ...(row.dosen ? [node("Dosen", "DOSEN", row.dosen, row.dosenAt)] : []),
    node("Laboran", "LABORAN", row.laboran, row.laboranAt),
    node("Kasubag", "KASUBAG", row.kasubag, row.kasubagAt),
  ]
  if (STOPPED.includes(row.status) && row.status !== "DITOLAK") {
    const index = track.findIndex((t) => t.state === "todo")
    const stop: TrackNode = {
      label: row.status === "DIBATALKAN" ? "Dibatalkan" : "Kedaluwarsa",
      note: "",
      at: iso(row.updatedAt),
      state: "fail",
    }
    return index === -1 ? [...track, stop] : [...track.slice(0, index), stop]
  }
  return track
}

// Lab yang sudah punya petugas hanya diproses petugasnya
export const mayHandleLab = (user: { id: number; role: string }, officerId: number | null | undefined) =>
  user.role === "LABORAN" && (!officerId || officerId === user.id)

export function mayDecide(
  user: CurrentUser,
  row: { status: string; dosenId: number | null; lab: { officerId: number | null } | null }
) {
  if (row.status === "PENDING_DOSEN") return user.role === "DOSEN" && row.dosenId === user.id
  if (row.status === "PENDING_LABORAN") return mayHandleLab(user, row.lab?.officerId)
  return row.status === "PENDING_KASUBAG" && user.role === "KASUBAG_SARPRAS"
}

// Lab sedang diisi kalau catatan terakhirnya MASUK
export const isInside = (row: { visits: { type: string }[] }) =>
  row.visits.length > 0 && row.visits[row.visits.length - 1].type === "MASUK"

export function roomDto(row: Room, user: CurrentUser): RequestDto {
  const research = isResearch(row.activityType)
  const entered = row.visits.find((v) => v.type === "MASUK")
  const left = [...row.visits].reverse().find((v) => v.type === "KELUAR")
  const inside = isInside(row)
  const startsLate = wibTime(row.startAt) >= LAB_CLOSE
  const guard = startsLate ? "Satpam" : row.isAfterHours ? "Penjaga Lab & Satpam" : "Penjaga Lab"
  const approved = row.status === "DISETUJUI" || row.status === "SELESAI"
  const finished = row.status === "SELESAI"
  const today = wibDate()

  const track = approvalTrack(row)
  if (!STOPPED.includes(row.status)) {
    if (research)
      track.push({
        label: "Titip KTM/KTP",
        note: row.idCardHeld ? "Dititipkan di Kasubag" : finished ? "Sudah diambil" : approved ? "Serahkan ke Kasubag" : "",
        at: null,
        state: row.idCardHeld || finished ? "done" : approved ? "now" : "todo",
      })
    const waiting = approved && (!research || row.idCardHeld)
    track.push(
      {
        label: guard,
        note: entered ? `Masuk, dicatat ${entered.staff.name}` : waiting ? "Menunggu kedatangan" : "",
        at: iso(entered?.at ?? null),
        state: entered ? "done" : waiting ? "now" : "todo",
      },
      {
        label: "Selesai",
        note: finished
          ? research
            ? "Lab sudah diperiksa petugas"
            : left
              ? `Keluar, dicatat ${left.staff.name}`
              : ""
          : inside
            ? "Lab sedang dipakai"
            : entered
              ? "Menunggu pemeriksaan petugas lab"
              : "",
        at: finished ? iso(left?.at ?? null) : null,
        state: finished ? "done" : entered ? "now" : "todo",
      }
    )
  }

  const actions: Action[] = []
  if (mayDecide(user, row)) actions.push("approve", "reject")
  if (row.applicantId === user.id && BLOCKING_STATUSES.includes(row.status) && row.startAt > new Date())
    actions.push("cancel")
  if (user.role === "KASUBAG_SARPRAS") {
    if (research && row.status === "DISETUJUI" && !row.idCardHeld) actions.push("takecard")
    if (row.idCardHeld && [...STOPPED, "SELESAI"].includes(row.status)) actions.push("givecard")
  }
  if (row.status === "DISETUJUI" && canGuard(user.role, row)) {
    if (inside) actions.push("exit")
    else if (
      wibDate(row.startAt) <= today &&
      wibDate(row.endAt) >= today &&
      (!research || row.idCardHeld)
    )
      actions.push("enter")
  }
  if (research && row.status === "DISETUJUI" && entered && !inside && mayHandleLab(user, row.lab.officerId))
    actions.push("finish")

  return {
    kind: "ruang",
    id: row.id,
    number: row.number,
    status: row.status,
    title: `${row.lab.name} (${row.lab.code})`,
    schedule: formatSchedule(row.startAt, row.endAt),
    startAt: iso(row.startAt),
    endAt: iso(row.endAt),
    createdAt: row.createdAt.toISOString(),
    purpose: row.purpose,
    applicant: applicantDto(row.applicant),
    dosen: row.dosen?.name ?? null,
    track,
    rejectReason: row.rejectReason,
    members: row.members.map(memberDto),
    actions,
    documentHref: approved ? `/dokumen/ruang/${row.id}` : null,
    lab: { id: row.lab.id, code: row.lab.code, name: row.lab.name },
    related:
      user.role === "PENJAGA_LAB" || user.role === "SATPAM"
        ? []
        : row.loans.map((loan) => ({ kind: "alat" as const, ...loan })),
    isResearch: research,
    isAfterHours: row.isAfterHours,
    idCardHeld: row.idCardHeld,
    idCardNote: row.idCardHeld
      ? "Dititipkan di Kasubag sampai tanda bukti selesai terbit"
      : research && row.status === "DISETUJUI"
        ? "Belum dititipkan ke Kasubag"
        : null,
    activity: row.activityType ? `${row.activityType}: ${row.activityName}` : null,
    visits: row.visits.map((v) => ({
      type: v.type,
      at: v.at.toISOString(),
      staff: v.staff.name,
      note: v.note,
    })),
  }
}

// Penjaga Lab mengawasi sampai 17.00, Satpam sesudahnya
export const canGuard = (role: string, row: { startAt: Date; isAfterHours: boolean }) =>
  role === "PENJAGA_LAB"
    ? wibTime(row.startAt) < LAB_CLOSE
    : role === "SATPAM" && row.isAfterHours

const memberDto = (m: { name: string; identity: string }): Person => ({
  name: m.name,
  identity: m.identity,
  idCardFile: null,
})

// KTM/KTP peminjam alat baru boleh diambil setelah surat bebas pinjamnya terbit
export const loanCleared = (row: Loan) => {
  const letter = row.applicant?.clearanceRequests[0]
  return !!letter?.decidedAt && !!row.returnedAt && letter.decidedAt >= row.returnedAt
}

export function loanDto(row: Loan, user: CurrentUser): RequestDto {
  const now = new Date()
  const today = wibDate(now)
  const late = row.status === "DIGUNAKAN" && row.endAt < now
  const handed = row.handedOverAt !== null
  const approved = row.status === "DISETUJUI"
  const mine = row.applicantId === user.id
  const finished = row.status === "SELESAI"
  const cardReady = STOPPED.includes(row.status) || (finished && loanCleared(row))

  const track = row.isWalkIn
    ? [{ label: "Walk-in", note: "Datang langsung", at: iso(row.createdAt), state: "done" } as TrackNode]
    : approvalTrack(row)
  if (!STOPPED.includes(row.status)) {
    if (!row.isWalkIn)
      track.push({
        label: "Titip KTM/KTP",
        note: row.idCardHeld ? "Dititipkan di Kasubag" : handed ? "Sudah diambil" : approved ? "Serahkan ke Kasubag" : "",
        at: null,
        state: row.idCardHeld || handed ? "done" : approved ? "now" : "todo",
      })
    const waiting = approved && row.idCardHeld
    track.push(
      {
        label: "Diserahkan",
        note: row.handedOverBy?.name ?? (waiting ? "Ambil di petugas lab" : ""),
        at: iso(row.handedOverAt),
        state: handed ? "done" : waiting ? "now" : "todo",
      },
      {
        label: "Dikembalikan",
        note:
          row.status === "BELUM_LENGKAP"
            ? "Belum lengkap"
            : late
              ? "Terlambat"
              : handed && !row.returnedAt
                ? `Paling lambat ${formatShortDate(row.endAt)}, ${formatTime(row.endAt)}`
                : "",
        at: iso(row.returnedAt),
        state: finished
          ? "done"
          : row.status === "BELUM_LENGKAP" || late
            ? "fail"
            : handed
              ? "now"
              : "todo",
      }
    )
  }

  const checkIn = row.checkIns.find((c) => c.date === today)
  const inPeriod = wibDate(row.startAt) <= today && wibDate(row.endAt) >= today
  const actions: Action[] = []
  if (mayDecide(user, row)) actions.push("approve", "reject")
  if (mayHandleLab(user, row.lab?.officerId)) {
    if (approved && row.idCardHeld && wibDate(row.startAt) <= today) actions.push("handover")
    if (row.status === "DIGUNAKAN") actions.push("return")
    if (row.status === "BELUM_LENGKAP") actions.push("resolve")
  }
  if (user.role === "KASUBAG_SARPRAS" && !row.isWalkIn) {
    if (approved && !row.idCardHeld) actions.push("takecard")
    if (row.idCardHeld && cardReady) actions.push("givecard")
  }
  if (mine && BLOCKING_STATUSES.includes(row.status)) actions.push("cancel")
  if (mine && row.type === "PENELITIAN" && row.status === "DIGUNAKAN" && inPeriod && !checkIn)
    actions.push("checkin")

  return {
    kind: "alat",
    id: row.id,
    number: row.number,
    status: late ? "TERLAMBAT" : row.status,
    title: row.items.map((i) => `${i.quantity} ${i.equipment.name}`).join(", "),
    schedule: formatPeriod(row.startAt, row.endAt),
    startAt: iso(row.startAt),
    endAt: iso(row.endAt),
    createdAt: row.createdAt.toISOString(),
    purpose: row.purpose,
    applicant: applicantDto(row.applicant, { name: row.walkInName, identity: row.walkInIdentity }),
    dosen: row.dosen?.name ?? null,
    track,
    rejectReason: row.rejectReason,
    members: row.members.map(memberDto),
    actions,
    documentHref: approved || handed ? `/dokumen/alat/${row.id}` : null,
    lab: row.lab ? { id: row.lab.id, code: row.lab.code, name: row.lab.name } : undefined,
    related: row.roomBooking ? [{ kind: "ruang" as const, ...row.roomBooking }] : [],
    loanType: row.type,
    isWalkIn: row.isWalkIn,
    idCardHeld: row.idCardHeld,
    idCardNote: row.isWalkIn
      ? row.idCardHeld
        ? "Dititipkan di Laboran sampai alat kembali"
        : null
      : row.idCardHeld
        ? cardReady
          ? "Sudah bisa diambil di Kasubag"
          : finished
            ? "Dititipkan di Kasubag. Bisa diambil setelah Surat Bebas Pinjam terbit"
            : "Dititipkan di Kasubag sampai Surat Bebas Pinjam terbit"
        : approved
          ? "Belum dititipkan ke Kasubag"
          : null,
    issueNote: row.issueNote,
    resolvedNote: row.resolvedNote,
    items: row.items.map((i) => ({
      equipmentId: i.equipmentId,
      name: i.equipment.name,
      quantity: i.quantity,
      units: i.units.map((u) => ({
        id: u.id,
        unitId: u.unitId,
        code: u.unit.code,
        conditionReturn: u.conditionReturn,
      })),
    })),
    checkInToday: checkIn
      ? { at: checkIn.checkedAt.toISOString(), unitIds: checkIn.units.map((u) => u.unitId) }
      : null,
    checkInCount: row.checkIns.length,
  }
}

export type LetterContext = {
  labs: { id: number; name: string; officerId: number | null; officer: { name: string } | null }[]
  signed: { docId: number; step: string }[]
}

// Lab yang harus tanda tangan di surat bebas pinjam, dan yang sudah
export async function letterContext(db: Db, letterIds: number[]): Promise<LetterContext> {
  const [labs, signed] = await Promise.all([
    db.lab.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
      select: { id: true, name: true, officerId: true, officer: staff },
    }),
    db.documentSignature.findMany({
      where: { docType: "surat", docId: { in: letterIds }, step: { startsWith: "LAB-" } },
      select: { docId: true, step: true },
    }),
  ])
  return { labs, signed }
}

// Surat yang masih menunggu tanda tangan salah satu lab ini
export async function lettersWaitingFor(db: Db, labIds: number[]) {
  if (!labIds.length) return []
  const letters = await db.clearanceLetter.findMany({ where: { status: "PENDING" }, select: { id: true } })
  const signed = await db.documentSignature.findMany({
    where: { docType: "surat", docId: { in: letters.map((l) => l.id) }, step: { in: labIds.map((id) => `LAB-${id}`) } },
    select: { docId: true },
  })
  return letters
    .filter((l) => signed.filter((s) => s.docId === l.id).length < labIds.length)
    .map((l) => l.id)
}

export function letterDto(row: Letter, user: CurrentUser, context: LetterContext): RequestDto {
  const ok = row.status === "DISETUJUI"
  const rejected = row.status === "DITOLAK"
  const labSigns = context.labs.map((lab) => ({
    lab: lab.name.replace("Laboratorium ", ""),
    officer: lab.officer?.name ?? null,
    signed: context.signed.some((s) => s.docId === row.id && s.step === `LAB-${lab.id}`),
    mine: mayHandleLab(user, lab.officerId),
  }))
  const count = labSigns.filter((l) => l.signed).length
  const pending = row.status === "PENDING"
  // Kasubag hanya memutuskan setelah semua petugas lab tanda tangan
  const byKasubag = !pending && count === labSigns.length
  const myTurn =
    (pending && labSigns.some((l) => l.mine && !l.signed)) ||
    (row.status === "PENDING_KASUBAG" && user.role === "KASUBAG_SARPRAS")
  const rejectNote = `Ditolak ${row.decidedBy?.name ?? ""}`.trim()
  return {
    kind: "surat",
    id: row.id,
    number: row.number ?? "Nomor terbit setelah disetujui",
    status: row.status,
    title: "Surat Bebas Pinjam",
    schedule: null,
    startAt: null,
    endAt: null,
    createdAt: row.createdAt.toISOString(),
    purpose: row.purpose,
    applicant: applicantDto(row.applicant),
    dosen: null,
    track: [
      { label: "Diajukan", note: "", at: iso(row.createdAt), state: "done" },
      {
        label: "Petugas lab",
        note: rejected && !byKasubag ? rejectNote : `${count} dari ${labSigns.length} lab sudah tanda tangan`,
        at: rejected && !byKasubag ? iso(row.decidedAt) : null,
        state: rejected && !byKasubag ? "fail" : pending ? "now" : "done",
      },
      {
        label: "Kasubag",
        note: rejected && byKasubag ? rejectNote : ok ? (row.decidedBy?.name ?? "") : "",
        at: ok || (rejected && byKasubag) ? iso(row.decidedAt) : null,
        state: ok ? "done" : rejected && byKasubag ? "fail" : row.status === "PENDING_KASUBAG" ? "now" : "todo",
      },
      { label: "Surat terbit", note: "", at: ok ? iso(row.decidedAt) : null, state: ok ? "done" : "todo" },
    ],
    rejectReason: row.rejectReason,
    members: [],
    actions: myTurn ? ["approve", "reject"] : [],
    documentHref: ok ? `/dokumen/surat/${row.id}` : null,
    note: row.note,
    labSigns,
  }
}

// ---------- Ambil satu request beserta tanda tangannya ----------

const OVERSEERS = ["LABORAN", "KASUBAG_SARPRAS", "WADEK"]

export function canSee(
  user: CurrentUser,
  kind: Kind,
  row: { applicantId: number | null; dosenId?: number | null; status: string }
) {
  if (OVERSEERS.includes(user.role)) return true
  if (isApplicant(user.role)) return row.applicantId === user.id
  if (user.role === "DOSEN") return row.dosenId === user.id
  return kind === "ruang" && (row.status === "DISETUJUI" || row.status === "SELESAI")
}

const labStep = (step: string) => Number(/^LAB-(\d+)$/.exec(step)?.[1]) || 0

export async function loadSignatures(kind: DocKind, id: number, factsFor: (step: string) => object) {
  const rows = await prisma.documentSignature.findMany({
    where: { docType: kind, docId: id },
    orderBy: { id: "asc" },
  })
  const labIds = rows.map((row) => labStep(row.step)).filter(Boolean)
  const labs = labIds.length ? await prisma.lab.findMany({ where: { id: { in: labIds } } }) : []
  return rows.map((row) => ({
    step: row.step,
    label:
      labs.find((lab) => lab.id === labStep(row.step))?.name.replace("Laboratorium", "Petugas Lab.") ??
      stepLabel(row.step),
    name: row.signerName,
    identity: row.signerIdentity,
    signedAt: row.signedAt.toISOString(),
    strokes: row.strokes,
    valid: isSealValid(kind, id, factsFor(row.step) as Record<string, unknown>, row),
  }))
}

// Anggota yang punya akun ikut ditampilkan KTM-nya supaya petugas bisa mencocokkan
async function attachIdCards(dto: RequestDto) {
  if (!dto.members.length) return
  const users = await prisma.user.findMany({
    where: {
      username: { in: dto.members.map((m) => m.identity) },
      role: { in: ["MAHASISWA", "EKSTERNAL"] },
    },
    select: { username: true, idCardPath: true },
  })
  for (const member of dto.members)
    member.idCardFile = fileName(users.find((u) => u.username === member.identity)?.idCardPath)
}

export async function loadRequest(kind: Kind, id: number, user: CurrentUser): Promise<RequestDto> {
  const missing = new ApiError("Request tidak ditemukan", 404)
  let dto: RequestDto
  let facts: (step: string) => object
  if (kind === "ruang") {
    const row = await prisma.roomBooking.findUnique({ where: { id }, include: roomInclude })
    if (!row || !canSee(user, kind, row)) throw missing
    dto = roomDto(row, user)
    facts = () => roomFacts(row)
  } else if (kind === "alat") {
    const row = await prisma.loan.findUnique({ where: { id }, include: loanInclude })
    if (!row || !canSee(user, kind, row)) throw missing
    dto = loanDto(row, user)
    facts = (step) => loanFacts(row, step)
  } else {
    const row = await prisma.clearanceLetter.findUnique({ where: { id }, include: letterInclude })
    if (!row || !canSee(user, kind, row)) throw missing
    dto = letterDto(row, user, await letterContext(prisma, [id]))
    facts = (step) => letterFacts(row, step)
  }
  dto.signatures = await loadSignatures(kind, id, facts)
  if (!isApplicant(user.role)) await attachIdCards(dto)
  return dto
}

// Untuk halaman verifikasi publik: tanpa cek pemilik, dan hanya data seperlunya
export async function loadForVerification(kind: Kind, id: number) {
  const system = { id: -1, name: "", username: "", role: "WADEK" } as CurrentUser
  return loadRequest(kind, id, system).catch(() => null)
}

export const documentUrl = (kind: DocKind, id: number) =>
  new URL(
    `/verifikasi/${verifyCode(kind, id)}`,
    process.env.NEXTAUTH_URL || "http://localhost:3000"
  ).href

// ---------- Bantuan proses ----------

export async function signerOf(db: Db, userId: number): Promise<Signer> {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, name: true, username: true, role: true, nip: true, signature: true },
  })
  if (!user.signature) throw new ApiError("Buat tanda tangan digital Anda terlebih dahulu.", 422)
  return { id: user.id, name: user.name, identity: isApplicant(user.role) ? user.username : (user.nip ?? ""), strokes: user.signature }
}

// Alamat tercetak di formulir peminjaman alat, penelitian, dan surat bebas pinjam
export async function requireAddress(db: Db, userId: number) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { address: true } })
  if (!user?.address) throw new ApiError("Isi alamat Anda terlebih dahulu.", 422)
}

// Mahasiswa wajib memilih dosen. Pemohon eksternal boleh tanpa dosen FPK.
export async function pickDosen(db: Db, user: CurrentUser, dosenId: number | null | undefined) {
  if (!dosenId) {
    if (user.role === "MAHASISWA") throw new ApiError("Pilih dosen pembimbing atau pengajar")
    return { dosenId: null, status: "PENDING_LABORAN" }
  }
  if (!(await db.user.findFirst({ where: { id: dosenId, role: "DOSEN" }, select: { id: true } })))
    throw new ApiError("Dosen tidak ditemukan", 404)
  return { dosenId, status: "PENDING_DOSEN" }
}

// USE/FPK/2026/10/0001, urutannya mulai dari 1 lagi tiap bulan
export async function nextNumber(db: Db, code: "USE" | "LOAN" | "SBP" | "LAP") {
  const [year, month] = wibDate().split("-")
  const prefix = `${code}/FPK/${year}/${month}/`
  const query = {
    where: { number: { startsWith: prefix } },
    orderBy: { number: "desc" as const },
    select: { number: true },
  }
  const last =
    code === "USE"
      ? await db.roomBooking.findFirst(query)
      : code === "LOAN"
        ? await db.loan.findFirst(query)
        : code === "SBP"
          ? await db.clearanceLetter.findFirst(query)
          : await db.report.findFirst(query)
  const next = last?.number ? Number(last.number.slice(prefix.length)) + 1 : 1
  return prefix + String(next).padStart(4, "0")
}

// Pemesanan beberapa hari memakai jam yang sama tiap hari, jadi jam di luar itu tetap bebas
export async function findConflict(db: Db, labId: number, startAt: Date, endAt: Date) {
  const rows = await db.roomBooking.findMany({
    where: {
      labId,
      status: { in: BLOCKING_STATUSES },
      startAt: { lt: endAt },
      endAt: { gt: startAt },
    },
    select: { startAt: true, endAt: true },
  })
  return rows.find(
    (row) => wibTime(row.startAt) < wibTime(endAt) && wibTime(row.endAt) > wibTime(startAt)
  )
}

// Simpan satu peminjaman lab. Dipanggil di dalam transaksi Serializable, jadi dua orang
// tidak bisa memesan jadwal yang sama bersamaan.
export async function createRoomBooking(
  db: Db,
  user: CurrentUser,
  signer: Signer,
  data: z.output<typeof bookingSchema>
) {
  const research = isResearch(data.activityType)
  const { startAt, endAt } = toRange(research ? data : { ...data, dateEnd: undefined })
  if (research) await requireAddress(db, user.id)
  const first = await pickDosen(db, user, data.dosenId)
  const lab = await db.lab.findFirst({ where: { id: data.labId, isActive: true } })
  if (!lab) throw new ApiError("Laboratorium tidak ditemukan", 404)
  const conflict = await findConflict(db, lab.id, startAt, endAt)
  if (conflict)
    throw new ApiError(
      `${lab.name} sudah dipesan pada ${formatSchedule(conflict.startAt, conflict.endAt)}. Pilih jadwal atau lab lain.`,
      409
    )
  const row = await db.roomBooking.create({
    data: {
      number: await nextNumber(db, "USE"),
      applicantId: user.id,
      labId: lab.id,
      startAt,
      endAt,
      purpose: data.purpose,
      isAfterHours: isAfterHours(data.endTime),
      activityType: data.activityType,
      activityName: data.activityName,
      ...first,
      members: { create: data.members },
    },
    include: roomInclude,
  })
  await sign(db, "ruang", row.id, roomFacts(row), signer, "PEMOHON")
  return row
}

export async function tellNewRoom(row: Room) {
  const message = {
    title: "Peminjaman lab baru",
    body: `${row.applicant.name} mengajukan ${row.lab.name}, ${formatSchedule(row.startAt, row.endAt)}.`,
    open: `ruang-${row.id}`,
  }
  if (row.dosenId) await notifyUser(row.dosenId, { ...message, section: "" })
  else await notifyOfficer(row.lab.officerId, { ...message, section: "persetujuan" })
}

// Pinjaman yang masih menghalangi Surat Bebas Pinjam: alat yang belum beres, dan
// pemakaian lab untuk penelitian/praktikum yang belum diperiksa petugas
export async function openLoans(db: Db, userId: number) {
  const select = { id: true, number: true }
  const [loans, rooms] = await Promise.all([
    db.loan.findMany({
      where: { applicantId: userId, status: { in: [...BLOCKING_STATUSES, "DIGUNAKAN", "BELUM_LENGKAP"] } },
      select,
    }),
    db.roomBooking.findMany({
      where: { applicantId: userId, status: "DISETUJUI", visits: { some: {} }, activityType: { in: RESEARCH_TYPES } },
      select,
    }),
  ])
  return [...loans, ...rooms]
}

let lastSweep = 0

// Request yang tidak sempat disetujui atau dipakai sampai jadwalnya lewat ditutup
// otomatis, supaya antrean bersih dan stoknya lepas.
export async function expireStale() {
  const now = new Date()
  if (now.getTime() - lastSweep < 30_000) return
  lastSweep = now.getTime()

  const pending = { in: PENDING_STATUSES }
  const select = { id: true, number: true, applicantId: true }
  const loanWhere: Prisma.LoanWhereInput = {
    OR: [
      { status: pending, startAt: { lt: now } },
      { status: "DISETUJUI", endAt: { lt: now } },
    ],
  }
  const roomWhere: Prisma.RoomBookingWhereInput = {
    OR: [
      { status: pending, startAt: { lt: now } },
      { status: "DISETUJUI", endAt: { lt: now }, visits: { none: {} } },
    ],
  }
  const [rooms, loans] = await Promise.all([
    prisma.roomBooking.findMany({ where: roomWhere, select }),
    prisma.loan.findMany({ where: loanWhere, select }),
  ])
  if (!rooms.length && !loans.length) return

  const data = { status: "KEDALUWARSA" }
  await prisma.$transaction([
    prisma.roomBooking.updateMany({ where: { AND: [roomWhere, { id: { in: rooms.map((r) => r.id) } }] }, data }),
    prisma.loan.updateMany({ where: { AND: [loanWhere, { id: { in: loans.map((l) => l.id) } }] }, data }),
  ])
  for (const [kind, rows] of [["ruang", rooms], ["alat", loans]] as const)
    for (const row of rows)
      await notifyUser(row.applicantId, {
        title: "Request kedaluwarsa",
        body: `${row.number} ditutup otomatis karena jadwalnya sudah lewat.`,
        section: "request",
        open: requestKey({ kind, id: row.id }),
      })
}
