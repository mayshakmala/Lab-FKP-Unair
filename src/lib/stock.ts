import type { Prisma } from "@prisma/client"
import { BLOCKING_STATUSES } from "@/lib/booking"
import { CHECKIN_CLOSE } from "@/lib/flow"
import { fromWib, wibDate, wibTime } from "@/lib/time"

type Db = Prisma.TransactionClient
type Range = { startAt: Date; endAt: Date }

const RESERVED = BLOCKING_STATUSES
export const OUT = ["DIGUNAKAN", "BELUM_LENGKAP"]

// Unit yang sedang di luar lemari dan masih mengikat stok pada rentang ini.
// Barang penelitian yang tidak di-check-in sebelum 09.00 dilepas, khusus hari itu.
async function unitsOut(db: Db, range?: Range) {
  const now = new Date()
  const today = wibDate(now)
  const released =
    !!range &&
    wibTime(now) >= CHECKIN_CLOSE &&
    wibDate(range.startAt) === today &&
    wibDate(range.endAt) === today

  const rows = await db.loanItemUnit.findMany({
    where: { returnedAt: null, loanItem: { loan: { status: { in: OUT } } } },
    select: {
      unitId: true,
      loanItem: {
        select: {
          equipmentId: true,
          loan: {
            select: {
              type: true,
              status: true,
              startAt: true,
              endAt: true,
              handedOverAt: true,
              checkIns: {
                where: { date: today },
                select: { units: { select: { unitId: true } } },
              },
            },
          },
        },
      },
    },
  })

  return rows
    .filter(({ unitId, loanItem: { loan } }) => {
      const late = loan.endAt < now
      if (range && !late && loan.status === "DIGUNAKAN" && loan.endAt <= range.startAt)
        return false
      const isReleased =
        released &&
        !late &&
        loan.type === "PENELITIAN" &&
        loan.status === "DIGUNAKAN" &&
        loan.handedOverAt !== null &&
        wibDate(loan.handedOverAt) < today &&
        !loan.checkIns.some((c) => c.units.some((u) => u.unitId === unitId))
      return !isReleased
    })
    .map((row) => ({ unitId: row.unitId, equipmentId: row.loanItem.equipmentId }))
}

// Jumlah yang masih bisa dipesan per alat pada rentang waktu tertentu
export async function availability(db: Db, range: Range, exceptLoanId?: number) {
  const [equipment, reserved, out] = await Promise.all([
    db.equipment.findMany({
      orderBy: { name: "asc" },
      include: { units: { select: { id: true, condition: true } } },
    }),
    db.loanItem.findMany({
      where: {
        loan: {
          id: exceptLoanId ? { not: exceptLoanId } : undefined,
          status: { in: RESERVED },
          startAt: { lt: range.endAt },
          endAt: { gt: range.startAt },
        },
      },
      select: { equipmentId: true, quantity: true },
    }),
    unitsOut(db, range),
  ])

  return equipment.map(({ units, ...item }) => {
    const good = new Set(units.filter((u) => u.condition === "BAIK").map((u) => u.id))
    const outNow = new Set(
      out.filter((o) => o.equipmentId === item.id && good.has(o.unitId)).map((o) => o.unitId)
    )
    const booked = reserved
      .filter((r) => r.equipmentId === item.id)
      .reduce((sum, r) => sum + r.quantity, 0)
    return {
      ...item,
      total: units.length,
      used: outNow.size + booked,
      available: Math.max(0, good.size - outNow.size - booked),
    }
  })
}

// Unit fisik yang bisa diserahkan sekarang
export async function freeUnits(db: Db, range: Range, equipmentIds?: number[]) {
  const out = await unitsOut(db, range)
  return db.equipmentUnit.findMany({
    where: {
      condition: "BAIK",
      equipmentId: equipmentIds ? { in: equipmentIds } : undefined,
      id: { notIn: out.map((o) => o.unitId) },
    },
    orderBy: { code: "asc" },
    select: { id: true, code: true, equipmentId: true },
  })
}

export const nowUntil = (date: string, time: string): Range => ({
  startAt: new Date(),
  endAt: fromWib(date, time),
})
