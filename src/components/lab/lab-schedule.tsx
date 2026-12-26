"use client"

import { Alert, ErrorAlert, Skeleton } from "@/components/lab/ui"
import { useApi } from "@/lib/client"
import { addDays, formatSchedule, formatTime, fromWib, wibDate, wibTime } from "@/lib/time"

export type Busy = { labId: number; startAt: string; endAt: string; mine: boolean }
type Window = { from: string; to: string; start: string; end: string }
type Lab = { id: number; code: string; name: string }

const OPEN = 7
const CLOSE = 21
const MAX_ROWS = 7

// Jam yang sudah terisi di semua lab pada rentang tanggal ini
export function useBusy(from: string, to: string) {
  const valid = from && to && to >= from
  const { data, error, reload } = useApi<{ busy: Busy[] }>(
    valid ? `/api/labs/schedule?${new URLSearchParams({ from, to })}` : null
  )
  return { busy: data?.busy ?? [], loading: !data && !error, error, reload }
}

const onDay = (busy: Busy, day: string) => wibDate(busy.startAt) <= day && wibDate(busy.endAt) >= day

// Pemakaian beberapa hari memakai jam yang sama tiap hari, sama seperti aturan di server
export const clashes = (busy: Busy, { from, to, start, end }: Window) =>
  !!start &&
  !!end &&
  wibDate(busy.startAt) <= to &&
  wibDate(busy.endAt) >= from &&
  wibTime(busy.startAt) < end &&
  wibTime(busy.endAt) > start

const toHour = (time: string) => Number(time.slice(0, 2)) + Number(time.slice(3)) / 60
const toTime = (hour: number) =>
  `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`
const percent = (hour: number) =>
  ((Math.min(CLOSE, Math.max(OPEN, hour)) - OPEN) / (CLOSE - OPEN)) * 100
const span = (start: string, end: string) => ({
  left: `${percent(toHour(start))}%`,
  width: `${percent(toHour(end)) - percent(toHour(start))}%`,
})

// Jam kosong yang cukup panjang, di semua tanggal yang dipilih
function freeHours(busy: Busy[], { start, end }: Window) {
  const length = toHour(end) - toHour(start)
  const taken = busy
    .map((b) => [toHour(wibTime(b.startAt)), toHour(wibTime(b.endAt))])
    .sort((a, b) => a[0] - b[0])
  const gaps: string[][] = []
  let from = OPEN
  for (const [a, b] of [...taken, [CLOSE, CLOSE]]) {
    if (a - from >= length) gaps.push([toTime(from), toTime(from + length)])
    from = Math.max(from, b)
  }
  return gaps
}

// Jadwal satu lab, peringatan kalau bentrok, dan pilihan gantinya
export function LabSchedule({
  labs,
  labId,
  onLab,
  onHours,
  ...window
}: Window & {
  labs: Lab[]
  labId: number
  onLab: (id: number) => void
  onHours: (start: string, end: string) => void
}) {
  const { from, to, start, end } = window
  const { busy, loading, error } = useBusy(from, to)
  if (error) return <ErrorAlert message={error} />
  if (loading) return <Skeleton rows={2} />

  const lab = labs.find((l) => l.id === labId)
  if (!lab) return null
  const own = busy.filter((b) => b.labId === labId)
  const conflict = own.find((b) => clashes(b, window))
  const timed = start && end && end > start
  const hours = conflict && timed ? freeHours(own, window) : []
  const others = conflict
    ? labs.filter((l) => l.id !== labId && !busy.some((b) => b.labId === l.id && clashes(b, window)))
    : []

  const days: string[] = []
  for (let day = from; day <= to && days.length < 400; day = addDays(day, 1)) days.push(day)
  // Rentang panjang: cukup tampilkan hari yang ada isinya
  const relevant = days.length > MAX_ROWS ? days.filter((day) => own.some((b) => onDay(b, day))) : days
  const rows = relevant.slice(0, MAX_ROWS)
  const hidden = relevant.length - rows.length

  return (
    <div className="lab-schedule">
      <strong>Jadwal {lab.name}</strong>
      {rows.length > 0 && (
        <div className="day-rows">
          <div className="day-row head" aria-hidden="true">
            <span />
            <div>
              {[7, 9, 11, 13, 15, 17, 19, 21].map((h) => (
                <small key={h} style={{ left: `${percent(h)}%` }}>
                  {String(h).padStart(2, "0")}
                </small>
              ))}
            </div>
          </div>
          {rows.map((day) => (
            <div className="day-row" key={day}>
              <span>{dayLabel.format(fromWib(day))}</span>
              <div>
                {own
                  .filter((b) => onDay(b, day))
                  .map((b, i) => (
                    <i
                      key={i}
                      style={span(wibTime(b.startAt), wibTime(b.endAt))}
                      title={`Terisi ${formatTime(b.startAt)}–${formatTime(b.endAt)}`}
                    >
                      <span className="sr-only">Terisi </span>
                      {formatTime(b.startAt)}–{formatTime(b.endAt)}
                    </i>
                  ))}
                {timed && <b style={span(start, end)} aria-hidden="true" />}
              </div>
            </div>
          ))}
        </div>
      )}
      {hidden > 0 && <small className="muted">Dan {hidden} hari lain yang ada isinya.</small>}
      <p className="day-legend">
        <span className="busy">Sudah terisi</span>
        {timed && <span className="mine">Jam yang Anda pilih</span>}
      </p>

      {!timed ? null : !conflict ? (
        <Alert tone="success">{lab.name} masih kosong di jadwal Anda.</Alert>
      ) : (
        <Alert tone="danger">
          <strong>{lab.name} sudah penuh di jadwal Anda.</strong> Terisi{" "}
          {formatSchedule(conflict.startAt, conflict.endAt)}.
          {(hours.length > 0 || others.length > 0) && (
            <div className="swap">
              {hours.length > 0 && <span>Ganti jam:</span>}
              {hours.map(([a, b]) => (
                <button key={a} type="button" className="chip" onClick={() => onHours(a, b)}>
                  {a.replace(":", ".")}–{b.replace(":", ".")}
                </button>
              ))}
              {others.length > 0 && <span>Lab lain yang kosong:</span>}
              {others.map((l) => (
                <button key={l.id} type="button" className="chip" onClick={() => onLab(l.id)}>
                  {l.name.replace("Laboratorium ", "")}
                </button>
              ))}
            </div>
          )}
          {!hours.length && !others.length && <> Coba tanggal lain.</>}
        </Alert>
      )}
    </div>
  )
}

const dayLabel = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
})
