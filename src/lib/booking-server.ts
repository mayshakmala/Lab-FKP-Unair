import type { Prisma } from "@prisma/client"
import { BLOCKING_STATUSES } from "@/lib/booking"

export const bookingInclude = {
  lab: { select: { code: true, name: true } },
  members: { select: { id: true, name: true, identity: true } },
  applicant: {
    select: {
      name: true,
      username: true,
      email: true,
      phone: true,
      institution: true,
      idCardPath: true,
    },
  },
  laboran: { select: { name: true } },
  kasubag: { select: { name: true } },
} satisfies Prisma.RoomBookingInclude

type BookingRow = Prisma.RoomBookingGetPayload<{
  include: typeof bookingInclude
}>

// Kirim nama file KTM/KTP saja, bukan path di server
export function serializeBooking({ applicant, ...booking }: BookingRow) {
  const { idCardPath, ...rest } = applicant
  return {
    ...booking,
    applicant: {
      ...rest,
      idCardFile: idCardPath?.split(/[\\/]/).pop() ?? null,
    },
  }
}

export type BookingDto = ReturnType<typeof serializeBooking>

export function findConflict(
  db: Prisma.TransactionClient,
  labId: number,
  startAt: Date,
  endAt: Date
) {
  return db.roomBooking.findFirst({
    where: {
      labId,
      status: { in: BLOCKING_STATUSES },
      startAt: { lt: endAt },
      endAt: { gt: startAt },
    },
    select: { startAt: true, endAt: true },
  })
}

// USE/FPK/2026/10/0001, urutannya mulai dari 1 lagi tiap bulan
export async function nextBookingNumber(db: Prisma.TransactionClient) {
  const [year, month] = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Asia/Jakarta",
  })
    .format(new Date())
    .split("-")
  const prefix = `USE/FPK/${year}/${month}/`
  const last = await db.roomBooking.findFirst({
    where: { number: { startsWith: prefix } },
    orderBy: { id: "desc" },
    select: { number: true },
  })
  const next = last ? Number(last.number.slice(prefix.length)) + 1 : 1
  return prefix + String(next).padStart(4, "0")
}
