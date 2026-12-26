"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import { useSession } from "next-auth/react"
import { Icon } from "@/components/lab/icons"
import { LabSchedule, clashes, useBusy } from "@/components/lab/lab-schedule"
import { PresentCheck, SignNote } from "@/components/lab/signature"
import {
  Alert,
  Button,
  Detail,
  EmptyState,
  ErrorAlert,
  Field,
  Member,
  PageHead,
  Select,
  Skeleton,
  Stepper,
  TextArea,
} from "@/components/lab/ui"
import { ACTIVITY_TYPES, RESEARCH_TYPES, isAfterHours, isResearch, periodOfRoom } from "@/lib/booking"
import { CHECKIN_CLOSE, LOAN_LEAD_DAYS, type RequestDto } from "@/lib/flow"
import { api, errorText, useApi } from "@/lib/client"
import { addDays, formatDate, formatPeriod, formatSchedule, fromWib, hasWeekend, wibDate, wibTime } from "@/lib/time"

type Go = (section: string) => void
type TeamMember = { name: string; identity: string }
type Stock = {
  id: number
  name: string
  category: string
  photoUrl: string | null
  total: number
  used: number
  available: number
  labId: number | null
}
type Contact = { phone: string; address: string | null; nip: string | null }
type FreeUnit = { id: number; code: string; equipmentId: number }

// ---------- Bagian yang dipakai kedua formulir ----------

function useApplicant() {
  const { data: session } = useSession()
  const user = session?.user
  return {
    name: user?.name || "Pengguna",
    identity: user?.username || "-",
    external: user?.role === "EKSTERNAL",
    idLabel: user?.role === "EKSTERNAL" ? "NIP / NIK" : "NIM",
  }
}

function TeamStep({
  members,
  onChange,
  draft,
  onDraft,
}: {
  members: TeamMember[]
  onChange: (members: TeamMember[]) => void
  draft: TeamMember | null
  onDraft: (draft: TeamMember | null) => void
}) {
  const me = useApplicant()
  return (
    <>
      <h3>Siapa saja yang ikut?</h3>
      <p className="muted">Semua orang yang masuk lab wajib dicantumkan. Petugas mencocokkannya dengan KTM/KTP yang diunggah di akun masing-masing.</p>
      <Member name={me.name} id={me.identity} idLabel={me.idLabel} lead />
      {members.map((member, index) => (
        <Member
          key={`${member.identity}-${index}`}
          name={member.name}
          id={member.identity}
          idLabel={me.idLabel}
          onRemove={() => onChange(members.filter((_, i) => i !== index))}
        />
      ))}
      {draft ? (
        <div className="member-form">
          <Field label="Nama anggota" value={draft.name} onChange={(name) => onDraft({ ...draft, name })} />
          <Field label={me.idLabel} value={draft.identity} onChange={(identity) => onDraft({ ...draft, identity })} />
          <div className="row-end full">
            <Button variant="secondary" onClick={() => onDraft(null)}>
              Batal
            </Button>
            <Button
              missing={draft.name.trim() && draft.identity.trim() ? "" : `Isi nama dan ${me.idLabel} anggota.`}
              onClick={() => {
                onChange([...members, draft])
                onDraft(null)
              }}
            >
              Simpan anggota
            </Button>
          </div>
        </div>
      ) : (
        <button type="button" className="add-row" onClick={() => onDraft({ name: "", identity: "" })}>
          + Tambah anggota
        </button>
      )}
    </>
  )
}

// Alamat dan nomor HP tercetak di formulir. Cukup diisi sekali.
function MyContact({ onReady }: { onReady: (ready: boolean) => void }) {
  const { data, error, setData } = useApi<Contact>("/api/profile")
  const [editing, setEditing] = useState(false)
  const [address, setAddress] = useState("")
  const [phone, setPhone] = useState("")
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState("")
  const saved = !!data?.address && !editing

  useEffect(() => {
    if (!data) return
    setAddress(data.address ?? "")
    setPhone(data.phone)
  }, [data])
  useEffect(() => {
    onReady(saved)
    // Cukup dipanggil saat statusnya berubah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved])

  if (!data) return error ? <ErrorAlert message={error} /> : <Skeleton rows={1} />
  if (saved)
    return (
      <div className="contact-saved">
        <span>
          {data.address}
          <small>{data.phone}</small>
        </span>
        <button type="button" className="link" onClick={() => setEditing(true)}>
          <Icon name="pen" size={15} /> Ganti
        </button>
      </div>
    )
  return (
    <div className="contact-edit">
      <Field label="Alamat" value={address} onChange={setAddress} />
      <Field label="No. HP" type="tel" value={phone} onChange={setPhone} />
      <ErrorAlert message={saveError} />
      <div className="row-end">
        <Button
          disabled={busy}
          missing={address.trim().length < 5 ? "Isi alamat minimal 5 karakter." : ""}
          onClick={async () => {
            setBusy(true)
            setSaveError("")
            try {
              setData(await api<Contact>("/api/profile", "PATCH", { address, phone }))
              setEditing(false)
            } catch (err) {
              setSaveError(errorText(err))
            }
            setBusy(false)
          }}
        >
          Simpan alamat
        </Button>
      </div>
    </div>
  )
}

function DosenSelect({ value, onChange, label }: { value: string; onChange: (id: string) => void; label: string }) {
  const { data: session } = useSession()
  const { data, error } = useApi<{ dosen: { id: number; name: string }[] }>("/api/dosen")
  const optional = session?.user?.role === "EKSTERNAL"
  if (error) return <ErrorAlert message={error} />
  if (data && !data.dosen.length && !optional)
    return (
      <div className="full">
        <Alert tone="warn">Belum ada akun dosen. Minta Kasubag Sarpras mendaftarkan dosen Anda dulu.</Alert>
      </div>
    )
  return (
    <Select
      full
      label={optional ? `${label} (kosongkan kalau bukan bimbingan dosen FPK)` : label}
      value={value}
      onChange={onChange}
      options={[
        { value: "", label: optional ? "Tidak ada" : "Pilih dosen" },
        ...(data?.dosen ?? []).map((d) => ({ value: String(d.id), label: d.name })),
      ]}
    />
  )
}

function SignStep({
  children,
  agreed,
  onAgree,
  onContact,
}: {
  children: ReactNode
  agreed: boolean
  onAgree: (value: boolean) => void
  onContact?: (value: boolean) => void
}) {
  return (
    <>
      <h3>Tinjau dan tanda tangani</h3>
      <dl className="details">{children}</dl>
      {onContact && (
        <div className="field">
          <span>Alamat dan kontak di formulir</span>
          <MyContact onReady={onContact} />
        </div>
      )}
      <SignNote />
      <label className="check">
        <input type="checkbox" checked={agreed} onChange={(e) => onAgree(e.target.checked)} />
        Data ini benar dan saya bersedia mematuhi peraturan laboratorium FPK.
      </label>
    </>
  )
}

const signingGap = (contact: boolean, agreed: boolean) =>
  !contact
    ? "Simpan alamat dan nomor HP dulu."
    : !agreed
      ? "Centang pernyataan persetujuan dulu."
      : ""

function WizardShell({
  title,
  text,
  steps,
  step,
  error,
  busy,
  missing = "",
  onBack,
  onNext,
  children,
}: {
  title: string
  text: string
  steps: string[]
  step: number
  error: string
  busy: boolean
  missing?: string
  onBack: () => void
  onNext: () => void
  children: ReactNode
}) {
  return (
    <section className="form-page">
      <PageHead title={title} text={text} />
      <Stepper step={step} labels={steps} />
      <div className="panel form-card">{children}</div>
      <ErrorAlert message={error} />
      <div className="wizard-actions">
        {step > 1 && (
          <Button variant="secondary" disabled={busy} onClick={onBack}>
            Kembali
          </Button>
        )}
        <Button onClick={onNext} disabled={busy} missing={missing}>
          {busy ? "Memproses..." : step === steps.length ? "Kirim request" : "Lanjutkan"}
          <Icon name="arrow" />
        </Button>
      </div>
    </section>
  )
}

function Sent({
  number,
  text,
  onView,
  children,
}: {
  number: string
  text: string
  onView: () => void
  children?: ReactNode
}) {
  return (
    <section className="panel confirmation">
      <div className="success-mark">
        <Icon name="check" size={32} />
      </div>
      <h2>Request terkirim</h2>
      <p>{text}</p>
      <strong className="mono big">{number}</strong>
      <div className="sent-actions">
        <Button onClick={onView}>Pantau prosesnya</Button>
        {children}
      </div>
    </section>
  )
}

// ---------- Peminjaman lab ----------

export function RoomForm({ go }: { go: Go }) {
  const me = useApplicant()
  const { external } = me
  const { data: labData, error: labError } = useApi<{
    labs: { id: number; code: string; name: string }[]
  }>("/api/labs")
  const [step, setStep] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState("")
  const [labId, setLabId] = useState("")
  const [date, setDate] = useState("")
  const [dateEnd, setDateEnd] = useState("")
  const [dosenId, setDosenId] = useState("")
  const [contact, setContact] = useState(false)
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [purpose, setPurpose] = useState("")
  const [members, setMembers] = useState<TeamMember[]>([])
  const [draft, setDraft] = useState<TeamMember | null>(null)
  const [activityType, setActivityType] = useState("")
  const [activityName, setActivityName] = useState("")
  const [agreed, setAgreed] = useState(false)

  const afterHours = isAfterHours(endTime)
  const research = isResearch(activityType)
  const lastDate = research && dateEnd ? dateEnd : date
  const lab = labData?.labs.find((item) => String(item.id) === labId)
  const titleLabel = activityType === "Kuliah" ? "Mata kuliah" : "Judul"
  const dosenLabel = activityType === "Kuliah" ? "Dosen pengajar" : "Dosen pembimbing"

  const next = async () => {
    setError("")
    if (step === 1) {
      if (!activityType) return setError("Pilih jenis kegiatan")
      if (!labId) return setError("Pilih laboratorium")
      if (!date || !startTime || !endTime) return setError("Tanggal dan waktu wajib diisi")
      if (activityName.trim().length < 3) return setError(`${titleLabel} wajib diisi`)
      if (!dosenId && !external) return setError(`Pilih ${dosenLabel.toLowerCase()}`)
    }
    if (step === 2 && draft) return setError("Simpan atau batalkan anggota yang sedang diisi")

    setBusy(true)
    try {
      if (step === 1)
        await api(`/api/room-bookings/check?${new URLSearchParams({ labId, date, dateEnd: lastDate, startTime, endTime })}`)
      if (step < 3) setStep(step + 1)
      else {
        const result = await api<{ number: string }>("/api/room-bookings", "POST", {
          labId,
          date,
          dateEnd: lastDate,
          startTime,
          endTime,
          purpose,
          members,
          activityType,
          activityName,
          dosenId: Number(dosenId) || null,
        })
        setSent(result.number)
      }
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }

  if (sent)
    return (
      <Sent
        number={sent}
        text={`${dosenId ? "Dosen Anda sudah diberi tahu. Setelah disetujui dosen, request diteruskan otomatis ke Laboran, lalu" : "Laboran sudah diberi tahu. Setelah disetujui, request diteruskan otomatis ke"} Kasubag Sarpras.`}
        onView={() => go("request")}
      >
        <Button variant="secondary" onClick={() => go("peminjaman-alat")}>
          Pinjam alat juga
        </Button>
      </Sent>
    )

  return (
    <WizardShell
      title="Peminjaman Lab"
      text="Untuk penelitian, praktikum, kuliah, seminar, atau ujian di laboratorium FPK."
      steps={["Kegiatan dan jadwal", "Anggota", "Tanda tangan"]}
      step={step}
      error={error || labError}
      busy={busy}
      missing={step < 3 ? "" : signingGap(!research || contact, agreed)}
      onBack={() => {
        setError("")
        setStep(step - 1)
      }}
      onNext={next}
    >
      {step === 1 && (
        <>
          <h3>Kegiatannya apa?</h3>
          <div className="chips" role="radiogroup" aria-label="Jenis kegiatan">
            {ACTIVITY_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={type === activityType}
                className={`chip${type === activityType ? " on" : ""}`}
                onClick={() => setActivityType(type)}
              >
                {type}
              </button>
            ))}
          </div>
          <div className="form-grid">
            <Field full label={titleLabel} value={activityName} onChange={setActivityName} />
            <DosenSelect label={dosenLabel} value={dosenId} onChange={setDosenId} />
            <Select
              full
              label="Laboratorium"
              value={labId}
              onChange={setLabId}
              options={[
                { value: "", label: "Pilih laboratorium" },
                ...(labData?.labs ?? []).map((l) => ({
                  value: String(l.id),
                  label: `${l.name} (${l.code})`,
                })),
              ]}
            />
            <Field label={research ? "Tanggal mulai" : "Tanggal"} type="date" value={date} min={wibDate()} onChange={setDate} />
            {research && (
              <Field
                label="Sampai tanggal"
                type="date"
                value={dateEnd}
                min={date || wibDate()}
                onChange={setDateEnd}
                hint="Kosongkan kalau hanya sehari"
              />
            )}
            <div className="split">
              <Field label="Mulai" type="time" value={startTime} onChange={setStartTime} />
              <Field label="Selesai" type="time" value={endTime} onChange={setEndTime} />
            </div>
            {labId && date && lastDate >= date && (
              <div className="full">
                <LabSchedule
                  labs={labData?.labs ?? []}
                  labId={Number(labId)}
                  from={date}
                  to={lastDate}
                  start={startTime}
                  end={endTime}
                  onLab={(id) => setLabId(String(id))}
                  onHours={(start, end) => {
                    setStartTime(start)
                    setEndTime(end)
                  }}
                />
              </div>
            )}
            {(afterHours || (date && hasWeekend(date, lastDate))) && (
              <div className="full">
                <Alert tone="warn" icon="clock">
                  {afterHours && "Lewat pukul 17.00, lab diawasi Satpam. "}
                  {date &&
                    hasWeekend(date, lastDate) &&
                    "Jadwalnya kena hari libur, jadi ajukan minimal sehari sebelumnya. Petugas jaga gedung otomatis diberi tahu setelah disetujui."}
                </Alert>
              </div>
            )}
            <TextArea label="Keterangan (opsional)" value={purpose} onChange={setPurpose} />
          </div>
        </>
      )}
      {step === 2 && (
        <TeamStep members={members} onChange={setMembers} draft={draft} onDraft={setDraft} />
      )}
      {step === 3 && lab && (
        <SignStep
          agreed={agreed}
          onAgree={setAgreed}
         
          onContact={research ? setContact : undefined}
        >
          <Detail label="Kegiatan">
            {activityType}: {activityName}
          </Detail>
          <Detail label="Laboratorium">
            {lab.name} ({lab.code})
          </Detail>
          <Detail label="Jadwal">{formatSchedule(fromWib(date, startTime), fromWib(lastDate, endTime))}</Detail>
          <Detail label="Diawasi">
            {startTime >= "17:00" ? "Satpam" : afterHours ? "Penjaga Lab, lalu Satpam setelah 17.00" : "Penjaga Lab"}
          </Detail>
          {purpose && <Detail label="Keterangan">{purpose}</Detail>}
          <Detail label="Orang">{[me.name, ...members.map((m) => m.name)].join(", ")}</Detail>
        </SignStep>
      )}
    </WizardShell>
  )
}

// ---------- Peminjaman alat ----------

// Foto dimuat belakangan. Kalau tidak ada atau gagal, dipakai ikon kategori.
export function EquipmentPhoto({ item }: { item: { name: string; photoUrl: string | null } }) {
  const [failed, setFailed] = useState(false)
  const src = item.photoUrl?.replace("w=700", "w=360").replace("q=80", "q=60")
  return (
    <div className="photo">
      {src && !failed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          width={360}
          height={200}
          ref={(node) => {
            // Gagal sebelum React sempat memasang onError
            if (node?.complete && !node.naturalWidth) setFailed(true)
          }}
          onError={() => setFailed(true)}
        />
      ) : (
        <Icon name="lab" size={34} />
      )}
    </div>
  )
}

const CHECKIN_NOTE = "wajib check-in tiap hari sebelum 09.00. Kami ingatkan pukul 07.00."

export function LoanForm({ go }: { go: Go }) {
  const me = useApplicant()
  const { external } = me
  const earliest = addDays(wibDate(), LOAN_LEAD_DAYS)
  const [step, setStep] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState("")
  const [type, setType] = useState<"HARIAN" | "PENELITIAN">("HARIAN")
  const [dateStart, setDateStart] = useState("")
  const [dateEnd, setDateEnd] = useState("")
  const [dosenId, setDosenId] = useState("")
  const [contact, setContact] = useState(false)
  const [labId, setLabId] = useState("")
  const [startTime, setStartTime] = useState("08:00")
  const [endTime, setEndTime] = useState("16:00")
  const [purpose, setPurpose] = useState("")
  const [members, setMembers] = useState<TeamMember[]>([])
  const [draft, setDraft] = useState<TeamMember | null>(null)
  const [quantity, setQuantity] = useState<Record<number, number>>({})
  const [search, setSearch] = useState("")
  const [agreed, setAgreed] = useState(false)

  // Jadwal lab yang masih aktif bisa langsung dipakai untuk alatnya. 0 berarti isi manual.
  const { data: active, error: activeError } = useApi<{ items: RequestDto[] }>("/api/requests?kind=ruang&view=active")
  const [source, setSource] = useState<number | null>(null)
  const rooms = (active?.items ?? []).flatMap((room) => {
    const period = periodOfRoom({ startAt: room.startAt!, endAt: room.endAt! })
    return period ? [{ ...room, period }] : []
  })
  const linked = rooms.find((room) => room.id === source)
  const pickRoom = (room: (typeof rooms)[number]) => {
    setSource(room.id)
    setError("")
    setType(room.period.type)
    setDateStart(room.period.dateStart)
    setDateEnd(room.period.dateEnd)
    setStartTime(room.period.startTime)
    setEndTime(room.period.endTime)
    setDosenId(room.dosenId ? String(room.dosenId) : "")
    setPurpose(room.activity ?? room.purpose)
    setMembers(room.members.map(({ name, identity }) => ({ name, identity })))
    setLabId(String(room.lab!.id))
    setQuantity({})
  }

  const lastDate = type === "HARIAN" ? dateStart : dateEnd
  const stockUrl =
    step >= 2 && dateStart && lastDate
      ? `/api/equipment?${new URLSearchParams({
          start: fromWib(dateStart, startTime).toISOString(),
          end: fromWib(lastDate, endTime).toISOString(),
        })}`
      : null
  const { data: stock, error: stockError, reload } = useApi<{ equipment: Stock[] }>(stockUrl)
  const { data: labData } = useApi<{ labs: { id: number; code: string; name: string }[] }>("/api/labs")
  const [useLab, setUseLab] = useState<boolean | null>(null)
  const [roomLab, setRoomLab] = useState(0)
  const [roomStart, setRoomStart] = useState("08:00")
  const [roomEnd, setRoomEnd] = useState("16:00")
  const [activityType, setActivityType] = useState("")
  const [activityName, setActivityName] = useState("")
  const schedule = useBusy(step >= 2 ? dateStart : "", step >= 2 ? lastDate : "")
  const roomTypes = type === "PENELITIAN" ? RESEARCH_TYPES : ACTIVITY_TYPES
  const roomName = labData?.labs.find((l) => l.id === roomLab)?.name ?? ""
  const window = { from: dateStart, to: lastDate, start: roomStart, end: roomEnd }
  const booked = linked
    ? { labId: linked.lab!.id, startAt: linked.startAt!, endAt: linked.endAt! }
    : schedule.busy.find((b) => b.mine && clashes(b, window))
  const inLab = (e: Stock) => String(e.labId ?? 0) === labId
  const labOptions = [
    ...(labData?.labs ?? []).map((l) => ({ id: l.id, label: `${l.name} (${l.code})` })),
    { id: 0, label: "Belum ditentukan labnya" },
  ].filter((l) => stock?.equipment.some((e) => (e.labId ?? 0) === l.id))
  const noTools = !!stock && !!labId && !labOptions.some((l) => String(l.id) === labId)
  const chosen = (stock?.equipment ?? []).filter((e) => quantity[e.id] > 0)

  const sendRoom = !booked && useLab === true

  const next = async () => {
    setError("")
    if (step === 1) {
      if (rooms.length && source === null) return setError("Pilih jadwal labnya, atau pilih isi manual")
      if (!dateStart || !lastDate || !startTime || !endTime)
        return setError("Tanggal dan jam wajib diisi")
      if (!linked && dateStart < earliest)
        return setError(
          `Request paling lambat H-${LOAN_LEAD_DAYS}, jadi tanggal paling awal ${formatDate(fromWib(earliest))}.`
        )
      if (type === "HARIAN" && endTime <= startTime)
        return setError("Jam selesai harus setelah jam mulai")
      if (type === "PENELITIAN" && dateEnd <= dateStart)
        return setError("Peminjaman penelitian minimal berjalan dua hari")
      if (purpose.trim().length < 5) return setError("Keperluan minimal 5 karakter")
      if (!dosenId && !external) return setError("Pilih dosen pembimbing")
      setRoomStart(type === "HARIAN" ? startTime : "08:00")
      setRoomEnd(type === "HARIAN" ? endTime : "16:00")
    }
    if (step === 2) {
      if (!labId) return setError("Pilih lab tempat alatnya")
      if (!chosen.length) return setError("Pilih minimal satu alat")
      const short = chosen.find((e) => quantity[e.id] > e.available)
      if (short) return setError(`${short.name} hanya tersedia ${short.available} unit pada jadwal itu.`)
      if (!booked && useLab === null)
        return setError("Jawab dulu: alatnya mau dipakai di lab atau tidak?")
      if (sendRoom) {
        if (roomEnd <= roomStart) return setError("Jam selesai pakai lab harus setelah jam mulai")
        if (!roomTypes.includes(activityType)) return setError("Pilih jenis kegiatan di lab")
        if (activityName.trim().length < 3) return setError("Isi judul atau mata kuliahnya")
        if (schedule.busy.some((b) => b.labId === roomLab && clashes(b, window)))
          return setError(`${roomName} sudah penuh di jadwal itu. Ganti jam, lab, atau tanggalnya.`)
      }
    }
    if (step === 3 && draft) return setError("Simpan atau batalkan anggota yang sedang diisi")
    if (step < 4) return setStep(step + 1)

    setBusy(true)
    try {
      const result = await api<{ number: string; roomNumber: string | null }>("/api/loans", "POST", {
        type,
        dateStart,
        dateEnd: lastDate,
        startTime,
        endTime,
        purpose,
        members,
        dosenId: Number(dosenId) || null,
        items: chosen.map((e) => ({ equipmentId: e.id, quantity: quantity[e.id] })),
        roomBookingId: linked?.id,
        ...(sendRoom
          ? { room: { labId: roomLab, startTime: roomStart, endTime: roomEnd, activityType, activityName } }
          : {}),
      })
      setSent([result.number, result.roomNumber].filter(Boolean).join("\n"))
    } catch (err) {
      setError(errorText(err))
      reload()
      schedule.reload()
    }
    setBusy(false)
  }

  if (sent)
    return (
      <Sent
        number={sent}
        text={`${dosenId ? "Dosen Anda sudah diberi tahu. Setelah disetujui dosen, Laboran," : "Laboran sudah diberi tahu. Setelah disetujui Laboran"} dan Kasubag, ambil alatnya di petugas lab.`}
        onView={() => go("request")}
      />
    )

  return (
    <WizardShell
      title="Peminjaman Alat"
      text="Stok yang tampil sudah memperhitungkan pesanan orang lain di tanggal yang sama."
      steps={["Jenis dan jadwal", "Pilih alat", "Anggota", "Tanda tangan"]}
      step={step}
      error={error || stockError}
      busy={busy}
      missing={step < 4 ? "" : signingGap(contact, agreed)}
      onBack={() => {
        setError("")
        setStep(step - 1)
      }}
      onNext={next}
    >
      {step === 1 && !active && !activeError && <Skeleton rows={4} />}
      {step === 1 && rooms.length > 0 && (
        <section className="lab-check">
          <h4>Alatnya untuk jadwal lab Anda yang ini?</h4>
          <p className="muted">Tanggal, jam, dosen, dan anggotanya langsung ikut, jadi tidak perlu diisi lagi.</p>
          <div className="choice-grid" role="radiogroup" aria-label="Jadwal alat">
            {rooms.map((room) => (
              <button
                key={room.id}
                type="button"
                role="radio"
                aria-checked={source === room.id}
                className={source === room.id ? "selected" : ""}
                onClick={() => pickRoom(room)}
              >
                <Icon name="lab" size={22} />
                <strong>{room.lab!.name}</strong>
                <span>
                  {room.schedule}
                  <br />
                  {room.activity}
                </span>
              </button>
            ))}
            <button
              type="button"
              role="radio"
              aria-checked={source === 0}
              className={source === 0 ? "selected" : ""}
              onClick={() => {
                setSource(0)
                setError("")
                setType("HARIAN")
                setDateStart("")
                setDateEnd("")
                setPurpose("")
                setMembers([])
                setLabId("")
                setQuantity({})
              }}
            >
              <Icon name="calendar" size={22} />
              <strong>Bukan, isi manual</strong>
              <span>Tentukan sendiri tanggal dan jamnya.</span>
            </button>
          </div>
        </section>
      )}
      {step === 1 && linked && (
        <>
          <dl className="details">
            <Detail label="Alat dipinjam">
              {formatSchedule(fromWib(dateStart, startTime), fromWib(lastDate, endTime))}
            </Detail>
            {linked.dosen && <Detail label="Dosen">{linked.dosen}</Detail>}
            <Detail label="Orang">{[me.name, ...members.map((m) => m.name)].join(", ")}</Detail>
          </dl>
          <div className="form-grid">
            <TextArea label="Keperluan" value={purpose} onChange={setPurpose} />
          </div>
          {type === "PENELITIAN" && <p className="muted">Lebih dari satu hari, jadi {CHECKIN_NOTE}</p>}
        </>
      )}
      {step === 1 && (active || activeError) && (source === 0 || !rooms.length) && (
        <>
          <h3>Dipakai berapa lama?</h3>
          <div className="choice-grid" role="radiogroup" aria-label="Jenis peminjaman">
            {(
              [
                ["HARIAN", "clock", "Harian", "Diambil dan dikembalikan pada hari yang sama."],
                ["PENELITIAN", "calendar", "Penelitian", "Beberapa hari atau bulan. Wajib check-in tiap hari sebelum 09.00, diingatkan pukul 07.00."],
              ] as const
            ).map(([value, icon, label, note]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={type === value}
                className={type === value ? "selected" : ""}
                onClick={() => setType(value)}
              >
                <Icon name={icon} size={22} />
                <strong>{label}</strong>
                <span>{note}</span>
              </button>
            ))}
          </div>
          <div className="form-grid">
            <Field
              label={type === "HARIAN" ? "Tanggal" : "Tanggal mulai"}
              type="date"
              value={dateStart}
              min={earliest}
              onChange={setDateStart}
              hint={`Paling cepat ${formatDate(fromWib(earliest))}, karena alat diajukan minimal ${LOAN_LEAD_DAYS} hari sebelumnya`}
            />
            {type === "PENELITIAN" && (
              <Field label="Tanggal selesai" type="date" value={dateEnd} min={dateStart || earliest} onChange={setDateEnd} />
            )}
            <div className="split">
              <Field label="Jam ambil" type="time" value={startTime} onChange={setStartTime} />
              <Field label="Jam kembali" type="time" value={endTime} onChange={setEndTime} />
            </div>
            <DosenSelect label="Dosen pembimbing" value={dosenId} onChange={setDosenId} />
            <TextArea label="Keperluan" value={purpose} onChange={setPurpose} placeholder="Contoh: pengamatan plankton untuk skripsi" />
          </div>
          <p className="muted">Butuh hari ini? Datang langsung ke Laboran untuk peminjaman walk-in.</p>
        </>
      )}
      {step === 2 && (
        <>
          <div className="catalog-head">
            <h3>Alat apa yang dibutuhkan?</h3>
            <label className="search">
              <Icon name="search" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari alat" aria-label="Cari alat" />
            </label>
          </div>
          <Select
            label="Lab tempat alat"
            value={noTools ? "" : labId}
            onChange={(id) => {
              setLabId(id)
              setQuantity({}) // satu formulir hanya untuk satu lab
              setRoomLab(Number(id))
            }}
            options={[
              { value: "", label: "Pilih lab" },
              ...labOptions.map((l) => ({ value: String(l.id), label: l.label })),
            ]}
          />
          {labId && booked && (
            <Alert tone="success">
              Anda sudah punya jadwal{" "}
              {labData?.labs.find((l) => l.id === booked.labId)?.name ?? "lab"} pada{" "}
              {formatSchedule(booked.startAt, booked.endAt)}, jadi tidak perlu mengajukan lab lagi.
            </Alert>
          )}
          {labId && !booked && (
            <section className="lab-check">
              <h4>Alatnya mau dipakai di lab?</h4>
              <p className="muted">Cek dulu jadwal labnya, supaya tidak telanjur pinjam alat tapi labnya penuh.</p>
              {Number(labId) > 0 && (
                <LabSchedule
                  labs={labData?.labs ?? []}
                  labId={roomLab}
                  {...window}
                  onLab={setRoomLab}
                  onHours={(start, end) => {
                    setRoomStart(start)
                    setRoomEnd(end)
                  }}
                />
              )}
              <div className="choice-grid" role="radiogroup" aria-label="Pakai lab">
                {(
                  [
                    [true, "lab", "Ya, sekalian pinjam lab", "Lab dan alat diajukan bersama dalam satu kali kirim."],
                    [false, "box", "Tidak, alatnya saja", "Alat dipakai di luar lab, misalnya di lapangan."],
                  ] as const
                ).map(([value, icon, label, note]) => (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={useLab === value}
                    className={useLab === value ? "selected" : ""}
                    onClick={() => {
                      setUseLab(value)
                      setError("")
                    }}
                  >
                    <Icon name={icon} size={22} />
                    <strong>{label}</strong>
                    <span>{note}</span>
                  </button>
                ))}
              </div>
              {useLab && (
                <div className="form-grid">
                  <Select
                    label="Lab yang dipakai"
                    value={String(roomLab)}
                    onChange={(id) => setRoomLab(Number(id))}
                    options={[
                      ...(roomLab ? [] : [{ value: "0", label: "Pilih lab" }]),
                      ...(labData?.labs ?? []).map((l) => ({
                        value: String(l.id),
                        label: `${l.name} (${schedule.busy.some((b) => b.labId === l.id && clashes(b, window)) ? "penuh" : l.code})`,
                      })),
                    ]}
                  />
                  <div className="split">
                    <Field label="Mulai pakai lab" type="time" value={roomStart} onChange={setRoomStart} />
                    <Field label="Selesai" type="time" value={roomEnd} onChange={setRoomEnd} />
                  </div>
                  <Select
                    label="Jenis kegiatan"
                    value={activityType}
                    onChange={setActivityType}
                    options={[
                      { value: "", label: "Pilih kegiatan" },
                      ...roomTypes.map((t) => ({ value: t, label: t })),
                    ]}
                  />
                  <Field label="Judul / mata kuliah" value={activityName} onChange={setActivityName} />
                </div>
              )}
            </section>
          )}
          {!stock ? (
            <Skeleton rows={4} />
          ) : noTools ? (
            <EmptyState
              icon="box"
              title="Lab ini belum punya alat di inventaris"
              description="Pilih lab lain sebagai tempat ambil alatnya."
            />
          ) : !labId ? (
            <EmptyState icon="lab" title="Pilih lab dulu" description="Satu request berisi alat dari satu lab." />
          ) : (
            <div className="catalog">
              {stock.equipment
                .filter((e) => inLab(e) && `${e.name} ${e.category}`.toLowerCase().includes(search.toLowerCase()))
                .map((item) => {
                  const count = quantity[item.id] || 0
                  const set = (n: number) => setQuantity({ ...quantity, [item.id]: n })
                  return (
                    <article className={`item-card${count ? " selected" : ""}`} key={item.id}>
                      <EquipmentPhoto item={item} />
                      <div>
                        <small>{item.category}</small>
                        <h4>{item.name}</h4>
                        <p className={item.available ? "" : "danger-text"}>
                          {item.available ? `${item.available} dari ${item.total} tersedia` : "Habis pada jadwal ini"}
                        </p>
                        <div className="qty">
                          <button type="button" disabled={!count} onClick={() => set(count - 1)} aria-label={`Kurangi ${item.name}`}>
                            −
                          </button>
                          <b>{count}</b>
                          <button type="button" disabled={count >= item.available} onClick={() => set(count + 1)} aria-label={`Tambah ${item.name}`}>
                            +
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
            </div>
          )}
        </>
      )}
      {step === 3 && (
        <TeamStep members={members} onChange={setMembers} draft={draft} onDraft={setDraft} />
      )}
      {step === 4 && (
        <SignStep agreed={agreed} onAgree={setAgreed} onContact={setContact}>
          <Detail label="Jenis">{type === "HARIAN" ? "Harian" : "Penelitian"}</Detail>
          <Detail label="Jadwal">{formatPeriod(fromWib(dateStart, startTime), fromWib(lastDate, endTime))}</Detail>
          {sendRoom && (
            <Detail label="Lab">
              {roomName}, {formatSchedule(fromWib(dateStart, roomStart), fromWib(lastDate, roomEnd))}
              <small>
                {activityType}: {activityName}
              </small>
            </Detail>
          )}
          <Detail label="Alat">{chosen.map((e) => `${quantity[e.id]} ${e.name}`).join(", ")}</Detail>
          <Detail label="Keperluan">{purpose}</Detail>
          <Detail label="Orang">{[me.name, ...members.map((m) => m.name)].join(", ")}</Detail>
        </SignStep>
      )}
    </WizardShell>
  )
}

// ---------- Walk-in, diisi Laboran ----------

export function WalkInForm({ go }: { go: Go }) {
  const [name, setName] = useState("")
  const [identity, setIdentity] = useState("")
  const [purpose, setPurpose] = useState("")
  const [endTime, setEndTime] = useState("16:00")
  const [units, setUnits] = useState<number[]>([])
  const [present, setPresent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState("")

  const [stockEnd, setStockEnd] = useState("16:00")
  useEffect(() => {
    const timer = setTimeout(() => /^\d{2}:\d{2}$/.test(endTime) && setStockEnd(endTime), 400)
    return () => clearTimeout(timer)
  }, [endTime])
  const late = stockEnd <= wibTime()
  const stockUrl = useMemo(
    () => (late ? null : `/api/equipment?end=${encodeURIComponent(fromWib(wibDate(), stockEnd).toISOString())}`),
    [late, stockEnd]
  )
  const { data: stock, error: stockError, reload } = useApi<{ equipment: Stock[]; freeUnits: FreeUnit[] }>(stockUrl)

  const submit = async () => {
    setBusy(true)
    setError("")
    try {
      const result = await api<{ number: string }>("/api/loans/walk-in", "POST", {
        name,
        identity,
        purpose,
        endTime,
        unitIds: units,
        present,
      })
      setSent(result.number)
    } catch (err) {
      setError(errorText(err))
      reload()
    }
    setBusy(false)
  }

  const gap = !units.length
    ? "Pilih minimal satu unit alat."
    : !present
      ? "Centang dulu kalau peminjam sudah menyetujui."
      : ""

  if (sent)
    return (
      <Sent
        number={sent}
        text="Alat tercatat sudah diserahkan. Prosesnya muncul di menu Pengembalian, dan Kasubag ikut diberi tahu."
        onView={() => go("pengembalian")}
      />
    )

  return (
    <section className="form-page">
      <PageHead
        title="Peminjaman Walk-in"
        text="Untuk peminjam yang datang mendadak. Alat langsung diserahkan dan kembali hari ini juga."
      />
      <div className="panel form-card">
        <h3>Peminjam</h3>
        <div className="form-grid">
          <Field label="Nama lengkap" value={name} onChange={setName} />
          <Field
            label="NIM / NIP / NIK"
            value={identity}
            onChange={setIdentity}
            hint="Kalau punya akun, pinjaman ini otomatis masuk ke akunnya"
          />
          <Field label="Kembali hari ini pukul" type="time" value={endTime} onChange={setEndTime} />
          <Field label="Keperluan" value={purpose} onChange={setPurpose} />
        </div>
      </div>
      <div className="panel form-card">
        <h3>Unit yang diserahkan</h3>
        <ErrorAlert message={stockError} />
        {late ? (
          <Alert tone="warn">Jam kembali sudah lewat. Pilih jam yang lebih akhir.</Alert>
        ) : !stock ? (
          <Skeleton rows={3} />
        ) : (
          stock.equipment.map((item) => {
            // Batasi ke jumlah yang tidak dipesan orang lain hari ini
            const free = stock.freeUnits.filter((u) => u.equipmentId === item.id)
            const count = free.filter((u) => units.includes(u.id)).length
            return (
              <fieldset className="unit-group" key={item.id}>
                <legend>
                  {item.name} <small>{item.available} bisa dipinjam</small>
                </legend>
                {item.available === 0 && <span className="muted">Tidak ada unit bebas</span>}
                {item.available > 0 &&
                  free.map((unit) => {
                    const on = units.includes(unit.id)
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        aria-pressed={on}
                        className={`chip mono${on ? " on" : ""}`}
                        disabled={!on && count >= item.available}
                        onClick={() => setUnits(on ? units.filter((id) => id !== unit.id) : [...units, unit.id])}
                      >
                        {unit.code}
                      </button>
                    )
                  })}
              </fieldset>
            )
          })
        )}
      </div>
      <div className="panel form-card">
        <h3>Serah terima</h3>
        <PresentCheck checked={present} onChange={setPresent}>
          {name.trim() ? <strong>{name.trim()}</strong> : "Peminjam"} hadir di depan saya, menerima alatnya, dan
          bertanggung jawab atas kerusakan atau kehilangan.
        </PresentCheck>
        <SignNote />
      </div>
      <ErrorAlert message={error} />
      <div className="wizard-actions">
        <Button onClick={submit} disabled={busy} missing={gap}>
          {busy ? "Memproses..." : `Serahkan ${units.length || ""} unit`}
          <Icon name="arrow" />
        </Button>
      </div>
    </section>
  )
}

// ---------- Surat bebas pinjam ----------

const LETTER_PURPOSES = ["Persyaratan Skripsi", "Persyaratan Ujian", "Administrasi Umum", "Lainnya"]

export function ClearanceForm({ go }: { go: Go }) {
  const { data, error: loadError } = useApi<{ openLoans: { id: number; number: string }[] }>("/api/clearances")
  const [purpose, setPurpose] = useState(LETTER_PURPOSES[0])
  const [note, setNote] = useState("")
  const [contact, setContact] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)

  const submit = async () => {
    setBusy(true)
    setError("")
    try {
      await api("/api/clearances", "POST", { purpose, note })
      setSent(true)
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }

  if (sent)
    return (
      <Sent
        number="Menunggu petugas lab"
        text="Petugas setiap lab memeriksa dan menandatangani, lalu Kasubag Sarpras. Setelah lengkap, suratnya bisa dibuka di menu Dokumen."
        onView={() => go("request")}
      />
    )

  const blocked = !!data?.openLoans.length
  return (
    <section className="form-page">
      <PageHead
        title="Surat Bebas Pinjam"
        text="Ditandatangani petugas setiap lab dan Kasubag Sarpras."
      />
      <ErrorAlert message={loadError} />
      {!data ? (
        !loadError && <Skeleton rows={3} />
      ) : blocked ? (
        <div className="panel">
          <EmptyState
            icon="alert"
            title="Selesaikan dulu pinjaman Anda"
            description={`Masih terbuka: ${data.openLoans.map((l) => l.number).join(", ")}.`}
            action={
              <Button variant="secondary" onClick={() => go("request")}>
                Lihat pinjaman
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="panel form-card">
            <Alert tone="success">Tidak ada pinjaman yang terbuka. Surat bisa diajukan.</Alert>
            <div className="form-grid">
              <Select
                full
                label="Keperluan"
                value={purpose}
                onChange={setPurpose}
                options={LETTER_PURPOSES.map((p) => ({ value: p, label: p }))}
              />
              <TextArea label="Keterangan tambahan (opsional)" value={note} onChange={setNote} maxLength={500} />
            </div>
            <div className="field">
              <span>Alamat dan kontak di surat</span>
              <MyContact onReady={setContact} />
            </div>
            <SignNote />
          </div>
          <ErrorAlert message={error} />
          <div className="wizard-actions">
            <Button onClick={submit} disabled={busy} missing={signingGap(contact, true)}>
              {busy ? "Mengirim..." : "Ajukan surat"}
              <Icon name="arrow" />
            </Button>
          </div>
        </>
      )}
    </section>
  )
}

export const checkInOpen = () => wibTime() < CHECKIN_CLOSE
