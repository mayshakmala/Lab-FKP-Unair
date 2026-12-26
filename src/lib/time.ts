// Semua tanggal dan jam di aplikasi ini memakai WIB, di mana pun servernya berjalan.
const WIB = 7 * 60 * 60 * 1000
const TZ = "Asia/Jakarta"

export const wibDate = (at: Date | string = new Date()) =>
  new Date(new Date(at).getTime() + WIB).toISOString().slice(0, 10)

export const wibTime = (at: Date | string = new Date()) =>
  new Date(new Date(at).getTime() + WIB).toISOString().slice(11, 16)

export const fromWib = (date: string, time = "00:00") =>
  new Date(`${date}T${time}:00+07:00`)

export const addDays = (date: string, days: number) =>
  wibDate(new Date(fromWib(date).getTime() + days * 86_400_000))

export const dayRange = (date: string) => ({
  start: fromWib(date),
  end: fromWib(addDays(date, 1)),
})

const longDate = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: TZ })
const shortDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TZ,
})
const fullDate = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: TZ })
const monthName = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: TZ })

export const formatDate = (at: Date | string) => longDate.format(new Date(at))
export const formatShortDate = (at: Date | string) => shortDate.format(new Date(at))
export const formatFullDate = (at: Date | string) => fullDate.format(new Date(at))
export const formatMonth = (at: Date | string) => monthName.format(new Date(at))
export const formatTime = (at: Date | string) => wibTime(at).replace(":", ".")
export const formatDateTime = (at: Date | string) =>
  `${formatShortDate(at)}, ${formatTime(at)} WIB`

// Pemakaian lab beberapa hari berarti jam yang sama setiap hari
export const formatSchedule = (start: Date | string, end: Date | string) =>
  wibDate(start) === wibDate(end)
    ? formatPeriod(start, end)
    : `${formatPeriod(start, end)}, tiap hari ${formatTime(start)}–${formatTime(end)} WIB`

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

// Total jam pemakaian lab, bisa dibatasi ke rentang tanggal tertentu
export function usageHours(start: Date, end: Date, from = "", to = "9999") {
  const first = wibDate(start) > from ? wibDate(start) : from
  const last = wibDate(end) < to ? wibDate(end) : to
  const days = (fromWib(last).getTime() - fromWib(first).getTime()) / 86_400_000 + 1
  return Math.max(0, days) * ((minutes(wibTime(end)) - minutes(wibTime(start))) / 60)
}

export const isWeekend = (date: string) => [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay())

export function hasWeekend(start: string, end: string) {
  for (let day = start, i = 0; day <= end && i < 7; day = addDays(day, 1), i++)
    if (isWeekend(day)) return true
  return false
}

export function formatPeriod(start: Date | string, end: Date | string) {
  if (wibDate(start) === wibDate(end))
    return `${formatShortDate(start)}, ${formatTime(start)}–${formatTime(end)} WIB`
  return `${formatShortDate(start)} – ${formatShortDate(end)}`
}
