import prisma from "@/lib/prisma"
import { CHECKIN_CLOSE, CHECKIN_REMIND } from "@/lib/flow"
import { notifyUser } from "@/lib/notify"
import { dayRange, wibDate, wibTime } from "@/lib/time"

// Antara 07.00 dan 09.00, ingatkan peminjam penelitian yang belum check-in hari ini.
// Tiap pinjaman ditandai dulu, jadi pesannya hanya terkirim sekali sehari.
export async function sendCheckInReminders() {
  const time = wibTime()
  if (time < CHECKIN_REMIND || time >= CHECKIN_CLOSE) return
  const today = wibDate()
  const day = dayRange(today)
  const notReminded = { OR: [{ remindedOn: null }, { remindedOn: { not: today } }] }
  const loans = await prisma.loan.findMany({
    where: {
      type: "PENELITIAN",
      status: "DIGUNAKAN",
      startAt: { lt: day.end },
      endAt: { gte: day.start },
      checkIns: { none: { date: today } },
      ...notReminded,
    },
    select: { id: true, number: true, applicantId: true },
  })
  for (const loan of loans) {
    const { count } = await prisma.loan.updateMany({
      where: { id: loan.id, ...notReminded },
      data: { remindedOn: today },
    })
    if (count)
      await notifyUser(loan.applicantId, {
        title: "Jangan lupa check-in sebelum 09.00",
        body: `Alat penelitian ${loan.number} belum di-check-in hari ini. Lewat pukul 09.00, alatnya dianggap tidak dipinjam hari ini.`,
        section: "check-in",
        open: `alat-${loan.id}`,
      })
  }
}

const store = globalThis as { reminderTimer?: NodeJS.Timeout }

export function startReminders() {
  if (store.reminderTimer) return
  const run = () => sendCheckInReminders().catch((error) => console.error("Gagal mengirim pengingat:", error))
  store.reminderTimer = setInterval(run, 60_000)
  run()
}
