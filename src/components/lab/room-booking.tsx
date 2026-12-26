"use client"

import { useCallback, useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { Icon } from "@/components/lab/icons"
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Member,
  Stepper,
} from "@/components/lab/ui"
import {
  ACTIVITY_TYPES,
  formatSchedule,
  isAfterHours,
  statusLabel,
  toRange,
  type BookingStatus,
} from "@/lib/booking"

type Lab = { id: number; code: string; name: string }
type TeamMember = { name: string; identity: string }
type Booking = {
  id: number
  number: string
  startAt: string
  endAt: string
  purpose: string
  isAfterHours: boolean
  activityType: string | null
  activityName: string | null
  status: BookingStatus
  rejectReason: string | null
  lab: { code: string; name: string }
  members: (TeamMember & { id: number })[]
  laboran: { name: string } | null
  kasubag: { name: string } | null
  applicant: {
    name: string
    username: string
    email: string
    phone: string
    institution: string | null
    idCardFile: string | null
  }
}

async function api<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || "Terjadi kesalahan server")
  return data
}

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Terjadi kesalahan"

function ErrorAlert({ message }: { message: string }) {
  if (!message) return null
  return (
    <div className="alert danger" role="alert">
      <p>{message}</p>
    </div>
  )
}

function useBookings(url: string) {
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [error, setError] = useState("")

  const reload = useCallback(async () => {
    try {
      const data = await api<{ bookings: Booking[] }>(url)
      setBookings(data.bookings)
      setError("")
    } catch (err) {
      setError(errorText(err))
    }
  }, [url])

  useEffect(() => {
    reload()
  }, [reload])

  return { bookings, error, reload }
}

// ---------- Form pemohon ----------

export function RoomForm({ go }: { go: (section: string) => void }) {
  const { data: session } = useSession()
  const user = session?.user
  const idLabel = user?.role === "EKSTERNAL" ? "NIP / NIK" : "NIM"

  const [labs, setLabs] = useState<Lab[]>([])
  const [step, setStep] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [savedNumber, setSavedNumber] = useState("")

  const [labId, setLabId] = useState("")
  const [date, setDate] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [purpose, setPurpose] = useState("")
  const [members, setMembers] = useState<TeamMember[]>([])
  const [draft, setDraft] = useState<TeamMember | null>(null)
  const [activityType, setActivityType] = useState(ACTIVITY_TYPES[0])
  const [activityName, setActivityName] = useState("")
  const [agreed, setAgreed] = useState(false)

  useEffect(() => {
    api<{ labs: Lab[] }>("/api/labs")
      .then((data) => setLabs(data.labs))
      .catch((err) => setError(errorText(err)))
  }, [])

  const afterHours = isAfterHours(endTime)
  const lab = labs.find((item) => String(item.id) === labId)

  const next = async () => {
    setError("")
    if (step === 1) {
      if (!labId) return setError("Pilih laboratorium")
      if (!date || !startTime || !endTime)
        return setError("Tanggal dan waktu wajib diisi")
      if (purpose.trim().length < 5)
        return setError("Tujuan minimal 5 karakter")
    }
    if (step === 2 && draft)
      return setError("Simpan atau batalkan anggota yang sedang diisi")
    if (step === 3 && afterHours && !activityName.trim())
      return setError("Judul kegiatan wajib diisi")
    if (step === 4 && !agreed)
      return setError("Centang pernyataan persetujuan terlebih dahulu")

    setBusy(true)
    try {
      if (step === 1) {
        const query = new URLSearchParams({ labId, date, startTime, endTime })
        await api(`/api/room-bookings/check?${query}`)
      }
      if (step === 4) {
        const result = await api<{ booking: { number: string } }>(
          "/api/room-bookings",
          "POST",
          {
            labId,
            date,
            startTime,
            endTime,
            purpose,
            members,
            ...(afterHours ? { activityType, activityName } : {}),
          }
        )
        setSavedNumber(result.booking.number)
        return
      }
      setStep(step + 1)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (savedNumber)
    return (
      <section className="confirmation">
        <div className="success-mark" style={{ marginInline: "auto" }}>
          <Icon name="check" size={34} />
        </div>
        <div className="eyebrow">REQUEST TERKIRIM</div>
        <h2>Request Anda menunggu persetujuan Laboran.</h2>
        <p>
          Setelah disetujui Laboran, request diteruskan ke Kasubag Sarpras. Lab
          baru boleh digunakan setelah keduanya menyetujui.
        </p>
        <div className="request-number">
          <span>NOMOR REQUEST</span>
          <strong>{savedNumber}</strong>
        </div>
        <Button onClick={() => go("request")}>Lihat Request</Button>
      </section>
    )

  return (
    <section className="form-page">
      <div className="form-title">
        <div>
          <div className="eyebrow">PEMINJAMAN LAB BARU</div>
          <h2>Peminjaman Laboratorium</h2>
          <p>
            Ajukan peminjaman laboratorium untuk kegiatan di dalam maupun di
            luar jam kuliah.
          </p>
        </div>
        <Badge>Draft</Badge>
      </div>
      <Stepper
        step={step}
        labels={[
          "Laboratorium & Jadwal",
          "Anggota Tim",
          "Detail Kegiatan",
          "Tinjau & Kirim",
        ]}
      />
      <ErrorAlert message={error} />
      <div className="form-card">
        {step === 1 && (
          <>
            <h3>Pilih laboratorium dan jadwal</h3>
            <p className="muted">
              Jadwal yang sudah dipesan orang lain tidak bisa dipilih.
            </p>
            <div className="form-grid">
              <label className="field full">
                <span>Laboratorium</span>
                <select
                  value={labId}
                  onChange={(event) => setLabId(event.target.value)}
                >
                  <option value="">Pilih laboratorium</option>
                  {labs.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.code})
                    </option>
                  ))}
                </select>
              </label>
              <Field label="Tanggal" type="date" value={date} onChange={setDate} />
              <div className="split full">
                <Field
                  label="Waktu mulai"
                  type="time"
                  value={startTime}
                  onChange={setStartTime}
                />
                <Field
                  label="Waktu selesai"
                  type="time"
                  value={endTime}
                  onChange={setEndTime}
                />
              </div>
              <label className="field full">
                <span>Tujuan / deskripsi</span>
                <textarea
                  value={purpose}
                  maxLength={1000}
                  onChange={(event) => setPurpose(event.target.value)}
                  placeholder="Jelaskan tujuan penggunaan laboratorium."
                />
              </label>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h3>Tambahkan semua Anggota Tim</h3>
            <p className="muted">
              Setiap orang yang memasuki laboratorium wajib dicantumkan.
            </p>
            <Member
              name={user?.name || "Pengguna"}
              id={user?.username || "-"}
              idLabel={idLabel}
              lead
            />
            {members.map((member, index) => (
              <Member
                key={`${member.identity}-${index}`}
                name={member.name}
                id={member.identity}
                idLabel={idLabel}
                onRemove={() =>
                  setMembers(members.filter((_, position) => position !== index))
                }
              />
            ))}
            {draft ? (
              <div className="member-form">
                <Field
                  label="Nama anggota"
                  value={draft.name}
                  onChange={(name) => setDraft({ ...draft, name })}
                />
                <Field
                  label={idLabel}
                  value={draft.identity}
                  onChange={(identity) => setDraft({ ...draft, identity })}
                />
                <div className="member-form-actions">
                  <Button variant="secondary" onClick={() => setDraft(null)}>
                    Batal
                  </Button>
                  <Button
                    disabled={!draft.name.trim() || !draft.identity.trim()}
                    onClick={() => {
                      setMembers([...members, draft])
                      setDraft(null)
                      setError("")
                    }}
                  >
                    Simpan anggota
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="add-row"
                onClick={() => setDraft({ name: "", identity: "" })}
              >
                + Tambah Anggota
              </button>
            )}
          </>
        )}
        {step === 3 && (
          <>
            <h3>Detail kegiatan</h3>
            {afterHours ? (
              <>
                <div className="alert info">
                  <Icon name="clock" />
                  <p>
                    Jadwal Anda melewati pukul 17.00. Lengkapi jenis kegiatan
                    dan judulnya.
                  </p>
                </div>
                <div className="form-grid">
                  <label className="field">
                    <span>Jenis Kegiatan</span>
                    <select
                      value={activityType}
                      onChange={(event) => setActivityType(event.target.value)}
                    >
                      {ACTIVITY_TYPES.map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </label>
                  <Field
                    label="Judul"
                    value={activityName}
                    onChange={setActivityName}
                    placeholder="Judul kegiatan"
                  />
                </div>
              </>
            ) : (
              <EmptyState
                icon="check"
                title="Tidak ada detail tambahan yang diperlukan"
                description="Jadwal Anda selesai sebelum pukul 17.00. Lanjutkan untuk meninjau."
              />
            )}
          </>
        )}
        {step === 4 && lab && (
          <>
            <h3>Tinjau request</h3>
            <div className="review-grid">
              <Detail label="LABORATORIUM" value={`${lab.name} (${lab.code})`} />
              <Detail label="JADWAL" value={previewSchedule(date, startTime, endTime)} />
              <Detail label="TUJUAN" value={purpose} />
              <Detail
                label="ANGGOTA TIM"
                value={[user?.name, ...members.map((m) => m.name)].join(", ")}
              />
              {afterHours && (
                <Detail
                  label="KEGIATAN"
                  value={`${activityType}: ${activityName}`}
                />
              )}
            </div>
            <label className="check terms">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(event) => setAgreed(event.target.checked)}
              />{" "}
              Saya menyatakan bahwa informasi ini benar dan setuju mematuhi
              peraturan laboratorium FPK.
            </label>
          </>
        )}
      </div>
      <div className="wizard-actions">
        {step > 1 && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setError("")
              setStep(step - 1)
            }}
          >
            Kembali
          </Button>
        )}
        <span />
        <Button onClick={next} disabled={busy}>
          {busy ? "Memproses..." : step === 4 ? "Submit Request" : "Lanjutkan"}{" "}
          <Icon name="arrow" />
        </Button>
      </div>
    </section>
  )
}

function previewSchedule(date: string, startTime: string, endTime: string) {
  const { startAt, endAt } = toRange({ date, startTime, endTime })
  return formatSchedule(startAt, endAt)
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span>{label}</span>
      <strong style={{ overflowWrap: "anywhere" }}>{value}</strong>
    </div>
  )
}

// ---------- Daftar ----------

function BookingTable({
  bookings,
  showApplicant = false,
  onCancel,
  busyId,
}: {
  bookings: Booking[]
  showApplicant?: boolean
  onCancel?: (booking: Booking) => void
  busyId?: number | null
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nomor Request</th>
            {showApplicant && <th>Pemohon</th>}
            <th>Laboratorium</th>
            <th>Jadwal</th>
            <th>Status</th>
            {onCancel && <th>Aksi</th>}
          </tr>
        </thead>
        <tbody>
          {bookings.map((booking) => (
            <tr key={booking.id}>
              <td>
                <strong>{booking.number}</strong>
              </td>
              {showApplicant && <td>{booking.applicant.name}</td>}
              <td>
                {booking.lab.name} ({booking.lab.code})
              </td>
              <td>{formatSchedule(booking.startAt, booking.endAt)}</td>
              <td>
                <Badge>{statusLabel[booking.status]}</Badge>
                {booking.rejectReason && (
                  <small style={{ display: "block", marginTop: 5 }}>
                    {booking.kasubag ? "Kasubag" : "Laboran"}:{" "}
                    {booking.rejectReason}
                  </small>
                )}
              </td>
              {onCancel && (
                <td>
                  {["PENDING_LABORAN", "PENDING_KASUBAG", "DISETUJUI"].includes(
                    booking.status
                  ) &&
                    new Date(booking.startAt) > new Date() && (
                      <button
                        className="table-link"
                        disabled={busyId === booking.id}
                        onClick={() => onCancel(booking)}
                      >
                        Batalkan
                      </button>
                    )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function MyRoomBookings() {
  const { bookings, error, reload } = useBookings("/api/room-bookings")
  const [actionError, setActionError] = useState("")
  const [busyId, setBusyId] = useState<number | null>(null)

  const cancel = async (booking: Booking) => {
    if (!window.confirm(`Batalkan request ${booking.number}?`)) return
    setBusyId(booking.id)
    setActionError("")
    try {
      await api(`/api/room-bookings/${booking.id}`, "PATCH", {
        action: "cancel",
      })
    } catch (err) {
      setActionError(errorText(err))
    }
    await reload()
    setBusyId(null)
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Request Saya</h2>
          <p>Status peminjaman lab Anda.</p>
        </div>
      </div>
      <ErrorAlert message={error || actionError} />
      <div className="panel">
        {bookings?.length ? (
          <BookingTable bookings={bookings} onCancel={cancel} busyId={busyId} />
        ) : (
          !error && (
            <EmptyState
              title={bookings ? "Belum ada request" : "Memuat..."}
              description={
                bookings ? "Peminjaman lab akan tampil di sini." : undefined
              }
            />
          )
        )}
      </div>
    </section>
  )
}

export function DecisionHistory() {
  const { bookings, error } = useBookings("/api/room-bookings?view=history")
  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Riwayat Persetujuan</h2>
          <p>Peminjaman lab yang sudah Anda putuskan.</p>
        </div>
      </div>
      <ErrorAlert message={error} />
      <div className="panel">
        {bookings?.length ? (
          <BookingTable bookings={bookings} showApplicant />
        ) : (
          !error && (
            <EmptyState title={bookings ? "Belum ada riwayat" : "Memuat..."} />
          )
        )}
      </div>
    </section>
  )
}

// ---------- Persetujuan Laboran & Kasubag ----------

export function RoomApprovals({ stage }: { stage: "LABORAN" | "KASUBAG" }) {
  const { bookings, error, reload } = useBookings("/api/room-bookings")
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState("")
  const [actionError, setActionError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)

  const booking =
    bookings?.find((item) => item.id === selectedId) ?? bookings?.[0]

  const select = (id: number) => {
    setSelectedId(id)
    setRejecting(false)
    setReason("")
    setActionError("")
  }

  const decide = async (action: "approve" | "reject") => {
    if (!booking) return
    setBusy(true)
    setActionError("")
    setNotice("")
    try {
      await api(`/api/room-bookings/${booking.id}`, "PATCH", {
        action,
        ...(action === "reject" ? { reason } : {}),
      })
      setNotice(
        action === "reject"
          ? `${booking.number} ditolak.`
          : stage === "LABORAN"
            ? `${booking.number} disetujui dan diteruskan ke Kasubag.`
            : `${booking.number} disetujui. Lab sudah boleh digunakan sesuai jadwal.`
      )
      setSelectedId(null)
      setRejecting(false)
      setReason("")
    } catch (err) {
      setActionError(errorText(err))
    }
    await reload()
    setBusy(false)
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Menunggu Persetujuan</h2>
          <p>
            {stage === "LABORAN"
              ? "Tahap 1 dari 2. Yang Anda setujui diteruskan ke Kasubag Sarpras."
              : "Tahap 2 dari 2. Semua request di sini sudah disetujui Laboran."}
          </p>
        </div>
      </div>
      <ErrorAlert message={error || actionError} />
      {notice && (
        <div className="alert info" role="status">
          <Icon name="check" />
          <p>{notice}</p>
        </div>
      )}
      {!booking ? (
        !error && (
          <div className="panel">
            <EmptyState
              icon="check"
              title={
                bookings ? "Tidak ada request yang menunggu" : "Memuat..."
              }
            />
          </div>
        )
      ) : (
        <div className="approval-layout">
          <div className="panel approval-list">
            {bookings!.map((item) => (
              <button
                key={item.id}
                className={item.id === booking.id ? "selected" : ""}
                disabled={busy}
                onClick={() => select(item.id)}
              >
                <div className="avatar">
                  {item.applicant.name.slice(0, 2).toUpperCase()}
                </div>
                <span>
                  <b>{item.applicant.name}</b>
                  <small>
                    {item.lab.name} · {formatSchedule(item.startAt, item.endAt)}
                  </small>
                </span>
              </button>
            ))}
          </div>
          <div className="panel approval-detail">
            <h3>{booking.number}</h3>
            <div className="review-grid">
              <Detail
                label="PEMOHON"
                value={`${booking.applicant.name} (${booking.applicant.username})`}
              />
              <Detail
                label="KONTAK"
                value={`${booking.applicant.phone} · ${booking.applicant.email}`}
              />
              <Detail
                label="LABORATORIUM"
                value={`${booking.lab.name} (${booking.lab.code})`}
              />
              <Detail
                label="JADWAL"
                value={formatSchedule(booking.startAt, booking.endAt)}
              />
              <Detail label="TUJUAN" value={booking.purpose} />
              <Detail
                label="ANGGOTA TIM"
                value={
                  booking.members
                    .map((member) => `${member.name} (${member.identity})`)
                    .join(", ") || "Hanya pemohon"
                }
              />
              {booking.isAfterHours && (
                <Detail
                  label="DI LUAR JAM KULIAH"
                  value={`${booking.activityType}: ${booking.activityName}`}
                />
              )}
              {booking.laboran && (
                <Detail label="DISETUJUI LABORAN" value={booking.laboran.name} />
              )}
            </div>
            {booking.applicant.idCardFile && (
              <a
                className="table-link"
                href={`/api/uploads/${booking.applicant.idCardFile}`}
                target="_blank"
                rel="noreferrer"
              >
                Lihat KTM/KTP pemohon
              </a>
            )}
            {rejecting && (
              <label className="field" style={{ marginTop: 20 }}>
                <span>Alasan penolakan</span>
                <textarea
                  value={reason}
                  maxLength={500}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Alasan ini akan dilihat pemohon."
                />
              </label>
            )}
            <div className="decision">
              {rejecting ? (
                <>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => setRejecting(false)}
                  >
                    Batal
                  </Button>
                  <Button
                    variant="danger"
                    disabled={busy || reason.trim().length < 5}
                    onClick={() => decide("reject")}
                  >
                    Tolak Request
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => setRejecting(true)}
                  >
                    Reject
                  </Button>
                  <Button disabled={busy} onClick={() => decide("approve")}>
                    Approve Request
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
