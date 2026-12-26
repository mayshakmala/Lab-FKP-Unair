"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { Icon } from "@/components/lab/icons"
import { SignNote } from "@/components/lab/signature"
import { EquipmentPhoto, checkInOpen } from "@/components/lab/forms"
import { RequestList, RequestOpener, RequestTable, useOpenRequest } from "@/components/lab/request-list"
import {
  Alert,
  Button,
  Drawer,
  EmptyState,
  ErrorAlert,
  Field,
  PageHead,
  Select,
  Skeleton,
  StatusBadge,
  Tag,
} from "@/components/lab/ui"
import {
  conditionLabel,
  kindLabel,
  requestKey,
  statusMeta,
  statusOptions,
  type RequestDto,
} from "@/lib/flow"
import { api, errorText, useApi } from "@/lib/client"
import { initials, roleLabel, type Role } from "@/lib/lab"
import { addDays, formatDate, formatDateTime, formatFullDate, formatTime, fromWib, wibDate } from "@/lib/time"

type Go = (section: string) => void
type ListData = { items: RequestDto[]; total: number }

// ---------- Pemohon ----------

export function MyRequests() {
  return (
    <section>
      <PageHead title="Request Saya" text="Setiap pengajuan dan posisinya sekarang." />
      <RequestList
        kinds={["ruang", "alat", "surat"]}
        showApplicant={false}
        emptyText="Pengajuan Anda akan tampil di sini."
      />
    </section>
  )
}

export function MyDocuments() {
  const rooms = useApi<ListData>("/api/requests?kind=ruang", true)
  const loans = useApi<ListData>("/api/requests?kind=alat", true)
  const letters = useApi<ListData>("/api/requests?kind=surat", true)
  const all = [rooms, loans, letters]
  const items = all.flatMap((r) => r.data?.items ?? []).filter((item) => item.documentHref)
  const error = all.find((r) => r.error)?.error ?? ""
  const name = (item: RequestDto) =>
    item.kind === "ruang"
      ? item.isResearch && item.status === "SELESAI"
        ? "Tanda Bukti Selesai Penggunaan Lab"
        : "Persetujuan Penggunaan Lab"
      : item.kind === "surat"
        ? "Surat Bebas Pinjam"
        : item.status === "SELESAI"
          ? "Bukti Pengembalian Alat"
          : "Permohonan Peminjaman Alat"
  return (
    <section>
      <PageHead title="Dokumen" text="Surat resmi yang sudah ditandatangani. Buka lalu cetak atau simpan sebagai PDF." />
      <ErrorAlert message={error} />
      <div className="panel">
        {all.some((r) => !r.data && !r.error) ? (
          <Skeleton />
        ) : items.length ? (
          <ul className="doc-list">
            {items.map((item) => (
              <li key={requestKey(item)}>
                <a href={item.documentHref!} target="_blank" rel="noreferrer">
                  <span className="stat-icon navy">
                    <Icon name={item.kind === "surat" ? "certificate" : "file"} />
                  </span>
                  <span>
                    <strong>{name(item)}</strong>
                    <small className="mono">{item.number}</small>
                    <small>{item.title}</small>
                  </span>
                  <Icon name="arrow" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="file"
            title="Belum ada dokumen"
            description="Surat izin, bukti pengembalian, dan surat bebas pinjam muncul di sini setelah disetujui."
          />
        )}
      </div>
    </section>
  )
}

export function MyCheckIn({ go }: { go: Go }) {
  const { data, error, reload } = useApi<ListData>("/api/requests?kind=alat&view=research", true)
  const { setOpen } = useOpenRequest()
  return (
    <section>
      <PageHead
        title="Check-in Harian"
        text="Pilih alat penelitian yang dipakai hari ini, paling lambat pukul 09.00. Kalau belum, kami ingatkan pukul 07.00 lewat email dan notifikasi."
      />
      <ErrorAlert message={error} />
      {data && data.items.length > 0 && !checkInOpen() && (
        <Alert tone="warn" icon="clock">
          Check-in hari ini sudah ditutup. Alat yang tidak di-check-in dianggap tidak dipinjam hari ini. Masih perlu? Datang ke Laboran untuk diaktifkan lagi.
        </Alert>
      )}
      {!data ? (
        !error && <Skeleton />
      ) : data.items.length ? (
        <div className="card-grid">
          {data.items.map((item) => (
            <article className="panel loan-card" key={item.id}>
              <small className="mono">{item.number}</small>
              <h3>{item.title}</h3>
              <p>{item.schedule}</p>
              {item.checkInToday ? (
                <Alert tone="success">Sudah check-in pukul {formatTime(item.checkInToday.at)}</Alert>
              ) : (
                <Button
                  missing={
                    !checkInOpen()
                      ? "Check-in ditutup pukul 09.00. Datang ke Laboran untuk mengaktifkannya hari ini."
                      : item.actions.includes("checkin")
                        ? ""
                        : "Check-in dibuka mulai tanggal pinjam."
                  }
                  onClick={() => setOpen(requestKey(item))}
                >
                  Check-in sekarang
                </Button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="panel">
          <EmptyState
            icon="calendar"
            title="Tidak ada penelitian yang berjalan"
            description="Check-in dibuka setelah alat penelitian Anda diserahkan Laboran."
            action={
              <Button variant="secondary" onClick={() => go("peminjaman-alat")}>
                Ajukan peminjaman alat
              </Button>
            }
          />
        </div>
      )}
      <RequestOpener onChanged={reload} />
    </section>
  )
}

// ---------- Laboran ----------

export function ResearchCheckIns() {
  const [search, setSearch] = useState("")
  const [q, setQ] = useState("")
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])
  const { data, error, reload } = useApi<ListData>(
    `/api/requests?${new URLSearchParams({ kind: "alat", view: "research", q })}`,
    true
  )
  const { setOpen } = useOpenRequest()
  return (
    <section>
      <PageHead
        title="Check-in Penelitian"
        text={`${formatFullDate(new Date())}. Batas check-in pukul 09.00. Yang telat bisa Anda aktifkan lagi: cari NIM-nya, lalu buka pinjamannya.`}
      />
      <ErrorAlert message={error} />
      <div className="panel">
        <div className="table-tools">
          <label className="search">
            <Icon name="search" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari NIM atau nama"
              aria-label="Cari NIM atau nama"
            />
          </label>
        </div>
        {!data ? (
          !error && <Skeleton />
        ) : data.items.length ? (
          <ul className="doc-list">
            {data.items.map((item) => {
              const units = item.items!.flatMap((i) => i.units)
              const used = item.checkInToday?.unitIds ?? []
              return (
                <li key={item.id}>
                  <button type="button" onClick={() => setOpen(requestKey(item))}>
                    <span className="avatar">{initials(item.applicant.name)}</span>
                    <span>
                      <strong>{item.applicant.name}</strong>
                      <small>
                        {item.applicant.identity} · {item.title}
                      </small>
                      {item.checkInToday && (
                        <small className="mono">
                          Dipakai: {units.filter((u) => used.includes(u.unitId)).map((u) => u.code).join(", ")}
                        </small>
                      )}
                    </span>
                    <span className={`badge tone-${item.checkInToday ? "ok" : checkInOpen() ? "wait" : "bad"}`}>
                      {item.checkInToday
                        ? `${item.checkInToday.activatedBy ? "Diaktifkan" : "Check-in"} ${formatTime(item.checkInToday.at)}`
                        : checkInOpen()
                          ? "Belum check-in"
                          : item.actions.includes("activate")
                            ? "Telat, bisa diaktifkan"
                            : "Tidak dipinjam hari ini"}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState
            icon={q ? "search" : "calendar"}
            title={q ? `Tidak ada penelitian berjalan untuk "${q}"` : "Tidak ada penelitian yang berjalan"}
            description={q ? "Cek lagi NIM-nya. Alat yang belum diserahkan ada di menu Penyerahan Alat." : undefined}
          />
        )}
      </div>
      <RequestOpener onChanged={reload} />
    </section>
  )
}

const DAY_START = 7
const DAY_END = 21

export function Schedule() {
  const [date, setDate] = useState(wibDate())
  const labs = useApi<{ labs: { id: number; code: string; name: string }[] }>("/api/labs")
  const { data, error, reload } = useApi<ListData>(`/api/requests?kind=ruang&date=${date}`, true)
  const { setOpen } = useOpenRequest()
  const hour = (at: string) => {
    const [h, m] = formatTime(at).split(".").map(Number)
    return Math.min(DAY_END, Math.max(DAY_START, h + m / 60))
  }
  const percent = (h: number) => ((h - DAY_START) / (DAY_END - DAY_START)) * 100
  const ticks = Array.from({ length: (DAY_END - DAY_START) / 2 + 1 }, (_, i) => DAY_START + i * 2)
  return (
    <section>
      <PageHead title="Jadwal Ruangan" text={formatFullDate(fromWib(date))}>
        <DateSwitch date={date} onChange={setDate} />
      </PageHead>
      <ErrorAlert message={error || labs.error} />
      <div className="panel schedule">
        <div className="schedule-inner">
          <div className="schedule-head" aria-hidden="true">
            <span />
            <div>
              {ticks.map((t) => (
                <i key={t} style={{ left: `${percent(t)}%` }}>
                  {String(t).padStart(2, "0")}
                </i>
              ))}
            </div>
          </div>
          {(labs.data?.labs ?? []).map((lab) => (
            <div className="schedule-row" key={lab.id}>
              <b>
                {lab.name.replace("Laboratorium ", "")}
                <small>{lab.code}</small>
              </b>
              <div>
                <span className="closing" style={{ left: `${percent(17)}%` }} />
                {(data?.items ?? [])
                  .filter((item) => item.lab?.id === lab.id)
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`booking tone-${statusMeta[item.status].tone}`}
                      style={{
                        left: `${percent(hour(item.startAt!))}%`,
                        width: `${percent(hour(item.endAt!)) - percent(hour(item.startAt!))}%`,
                      }}
                      title={`${item.applicant.name}, ${item.schedule}`}
                      onClick={() => setOpen(requestKey(item))}
                    >
                      <strong>{item.applicant.name}</strong>
                      <small>
                        {formatTime(item.startAt!)}–{formatTime(item.endAt!)}
                      </small>
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="legend">
        <span className="badge tone-wait">Menunggu</span>
        <span className="badge tone-ok">Disetujui</span>
        <span className="badge tone-done">Selesai</span>
        Garis putus-putus menandai pukul 17.00, saat pengawasan pindah ke Satpam.
      </p>
      <LabLocks />
      <RequestOpener onChanged={reload} />
    </section>
  )
}

function DateSwitch({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  return (
    <div className="date-switch">
      <button type="button" className="icon-btn" onClick={() => onChange(addDays(date, -1))} aria-label="Hari sebelumnya">
        <Icon name="back" />
      </button>
      <input type="date" value={date} onChange={(e) => e.target.value && onChange(e.target.value)} aria-label="Tanggal" />
      <button type="button" className="icon-btn" onClick={() => onChange(addDays(date, 1))} aria-label="Hari berikutnya">
        <Icon name="arrow" />
      </button>
    </div>
  )
}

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
type LabOption = { id: number; code: string; name: string }

const labOptions = (labs: LabOption[] | undefined) => [
  { value: "", label: "Belum ditentukan" },
  ...(labs ?? []).map((l) => ({ value: String(l.id), label: `${l.name} (${l.code})` })),
]

export function Inventory() {
  const { data, error, reload } = useApi<{ equipment: Stock[] }>("/api/equipment")
  const labs = useApi<{ labs: LabOption[] }>("/api/labs").data?.labs
  const [open, setOpen] = useState<Stock | null>(null)
  const [adding, setAdding] = useState(false)
  return (
    <section>
      <PageHead title="Inventaris Alat" text="Stok saat ini dan kondisi setiap unit.">
        <Button onClick={() => setAdding(true)}>Tambah alat</Button>
      </PageHead>
      <ErrorAlert message={error} />
      {!data ? (
        !error && <Skeleton rows={4} />
      ) : (
        <div className="catalog wide">
          {data.equipment.map((item) => (
            <article className="item-card" key={item.id}>
              <EquipmentPhoto item={item} />
              <div>
                <small>
                  {item.category}, {labs?.find((l) => l.id === item.labId)?.code ?? "lab belum ditentukan"}
                </small>
                <h4>{item.name}</h4>
                <div className="stock-bar" aria-hidden="true">
                  <i style={{ width: `${(item.available / Math.max(1, item.total)) * 100}%` }} />
                </div>
                <p>
                  {item.available} dari {item.total} tersedia
                </p>
                <button type="button" className="link" onClick={() => setOpen(item)}>
                  Lihat unit <Icon name="arrow" size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {open && <UnitDrawer item={open} labs={labs} onClose={() => setOpen(null)} onChanged={reload} />}
      {adding && (
        <AddEquipment
          labs={labs}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            reload()
          }}
        />
      )}
    </section>
  )
}

type UnitRow = {
  id: number
  code: string
  condition: string
  out: boolean
  lastLoan: { id: number; number: string; borrower: string } | null
}

function UnitDrawer({
  item,
  labs,
  onClose,
  onChanged,
}: {
  item: Stock
  labs?: LabOption[]
  onClose: () => void
  onChanged: () => void
}) {
  const [labId, setLabId] = useState(String(item.labId ?? ""))
  const { data, error, reload } = useApi<{ units: UnitRow[] }>(`/api/equipment/${item.id}`)
  const [actionError, setActionError] = useState("")
  const [busy, setBusy] = useState(false)
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true)
    setActionError("")
    try {
      await work()
    } catch (err) {
      setActionError(errorText(err))
    }
    await reload()
    onChanged()
    setBusy(false)
  }
  return (
    <Drawer
      title={item.name}
      subtitle={item.category}
      onClose={onClose}
      footer={
        <Button
          variant="secondary"
          disabled={busy || !data}
          onClick={() => run(() => api(`/api/equipment/${item.id}`, "POST", { add: 1 }))}
        >
          Tambah 1 unit
        </Button>
      }
    >
      <ErrorAlert message={error || actionError} />
      <Select
        label="Lab tempat alat"
        value={labId}
        onChange={(id) => {
          if (!id) return
          setLabId(id)
          run(() => api(`/api/equipment/${item.id}`, "PATCH", { labId: Number(id) }))
        }}
        options={labOptions(labs)}
      />
      {!data ? (
        !error && <Skeleton rows={5} />
      ) : (
        <ul className="lines">
          {data.units.map((unit) => (
            <li key={unit.id}>
              <span>
                <strong className="mono">{unit.code}</strong>
                <small>
                  {unit.lastLoan
                    ? `${unit.out ? "Dibawa" : "Terakhir"} ${unit.lastLoan.borrower}`
                    : "Belum pernah dipinjam"}
                </small>
              </span>
              {unit.out ? (
                <StatusBadge status="DIGUNAKAN" />
              ) : (
                <select
                  value={unit.condition}
                  disabled={busy}
                  aria-label={`Kondisi ${unit.code}`}
                  onChange={(e) =>
                    run(() => api(`/api/equipment/units/${unit.id}`, "PATCH", { condition: e.target.value }))
                  }
                >
                  {Object.entries(conditionLabel).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  )
}

function AddEquipment({
  labs,
  onClose,
  onSaved,
}: {
  labs?: LabOption[]
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState({ name: "", category: "", prefix: "", total: "1", labId: "" })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value })
  const save = async () => {
    setBusy(true)
    setError("")
    try {
      await api("/api/equipment", "POST", { ...form, total: Number(form.total), labId: Number(form.labId) })
      onSaved()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }
  return (
    <Drawer
      title="Tambah alat"
      onClose={onClose}
      footer={
        <Button onClick={save} disabled={busy}>
          {busy ? "Menyimpan..." : "Simpan alat"}
        </Button>
      }
    >
      <ErrorAlert message={error} />
      <Field label="Nama alat" value={form.name} onChange={set("name")} placeholder="Contoh: Refraktometer" />
      <Field label="Kategori" value={form.category} onChange={set("category")} placeholder="Contoh: Pengukuran" />
      <Select label="Lab tempat alat" value={form.labId} onChange={set("labId")} options={labOptions(labs)} />
      <Field
        label="Kode awal"
        value={form.prefix}
        onChange={(v) => set("prefix")(v.toUpperCase())}
        placeholder="Contoh: RFK"
        hint="Unitnya otomatis bernomor, misalnya RFK-001"
      />
      <Field label="Jumlah unit" type="number" min="1" max="500" value={form.total} onChange={set("total")} />
    </Drawer>
  )
}

// ---------- Penjaga Lab dan Satpam ----------

// Jadwal setelah hari ini, termasuk yang masih menunggu persetujuan
function Upcoming() {
  const { data } = useApi<ListData>("/api/requests?kind=ruang&view=incoming", true)
  const { setOpen } = useOpenRequest()
  return (
    <div className="panel">
      <div className="panel-head">
        <h3>Jadwal mendatang</h3>
      </div>
      {data?.items.length ? (
        <RequestTable items={data.items} onOpen={setOpen} />
      ) : (
        <EmptyState icon="calendar" title="Belum ada pengajuan untuk hari-hari berikutnya" />
      )}
    </div>
  )
}

export function LabUsers({ security }: { security: boolean }) {
  const [date, setDate] = useState(wibDate())
  const { data, error, reload } = useApi<ListData>(`/api/requests?kind=ruang&date=${date}`, true)
  const { setOpen } = useOpenRequest()
  const [busy, setBusy] = useState<number | null>(null)
  const [actionError, setActionError] = useState("")

  const record = async (item: RequestDto, action: string) => {
    setBusy(item.id)
    setActionError("")
    try {
      await api(`/api/requests/ruang/${item.id}`, "PATCH", { action })
    } catch (err) {
      setActionError(errorText(err))
    }
    await reload()
    setBusy(null)
  }

  return (
    <section>
      <PageHead
        title={
          date === wibDate()
            ? security
              ? "Pengguna Lab Malam Ini"
              : "Pengguna Lab Hari Ini"
            : `Pengguna Lab ${formatDate(fromWib(date))}`
        }
        text={
          security
            ? "Jadwal yang melewati pukul 17.00 dan sudah disetujui Kasubag."
            : "Jadwal sampai pukul 17.00 yang sudah disetujui Kasubag."
        }
      >
        <DateSwitch date={date} onChange={setDate} />
      </PageHead>
      <ErrorAlert message={error || actionError} />
      {!data ? (
        !error && <Skeleton rows={4} />
      ) : data.items.length ? (
        <div className="guard-list">
          {data.items.map((item) => {
            const last = item.visits![item.visits!.length - 1]
            const inside = last?.type === "MASUK"
            const leftToday = last?.type === "KELUAR" && wibDate(last.at) === date
            const [tone, label] = inside
              ? ["active", "Di dalam lab"]
              : item.status === "SELESAI" || leftToday
                ? ["done", "Sudah keluar"]
                : ["wait", "Belum datang"]
            const action = item.actions.find((a) => a === "enter" || a === "exit")
            return (
              <article className={`panel guard-card${inside ? " inside" : ""}`} key={item.id}>
                <time>
                  <strong>{formatTime(item.startAt!)}</strong>
                  <span>{formatTime(item.endAt!)}</span>
                </time>
                <div>
                  <h3>{item.lab!.name}</h3>
                  <p>
                    <Tag>{item.lab!.code}</Tag> {item.applicant.name}, {item.members.length + 1} orang
                  </p>
                  <p className="muted">{item.activity ?? item.purpose}</p>
                </div>
                <div className="guard-actions">
                  <span className={`badge tone-${tone}`}>{label}</span>
                  <Button variant="secondary" onClick={() => setOpen(requestKey(item))}>
                    Cek identitas
                  </Button>
                  {action && (
                    <Button disabled={busy === item.id} onClick={() => record(item, action)}>
                      {action === "enter" ? "Catat masuk" : "Catat keluar"}
                    </Button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="panel">
          <EmptyState
            icon="calendar"
            title="Tidak ada jadwal"
            description="Jadwal muncul di sini begitu Kasubag menyetujuinya."
          />
        </div>
      )}
      <Upcoming />
      <LabLocks key={JSON.stringify(data?.items.map((item) => item.visits?.length))} canLock />
      <RequestOpener onChanged={reload} />
    </section>
  )
}

type LockState = {
  id: number
  code: string
  name: string
  state: "dipakai" | "terbuka" | "terkunci" | "kosong"
  lock: { at: string; by: string } | null
}
const lockBadge = {
  dipakai: ["active", "Sedang dipakai"],
  terbuka: ["bad", "Belum dikunci"],
  terkunci: ["ok", "Terkunci"],
  kosong: ["off", "Belum dipakai"],
} as const

// Setelah lab kosong, Penjaga Lab atau Satpam mencatat labnya sudah dikunci
export function LabLocks({ canLock = false }: { canLock?: boolean }) {
  const { data, error, setData } = useApi<{ labs: LockState[] }>("/api/locks")
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState("")
  const lock = async (labId: number) => {
    setBusy(true)
    setActionError("")
    try {
      setData(await api<{ labs: LockState[] }>("/api/locks", "POST", { labId }))
    } catch (err) {
      setActionError(errorText(err))
    }
    setBusy(false)
  }
  return (
    <>
      <h3 className="section-title">Kunci lab</h3>
      <ErrorAlert message={error || actionError} />
      <div className="panel">
        {!data ? (
          !error && <Skeleton rows={3} />
        ) : (
          <ul className="lines lock-list">
            {data.labs.map((lab) => (
              <li key={lab.id}>
                <span>
                  <strong>
                    {lab.name.replace("Laboratorium ", "")} <Tag>{lab.code}</Tag>
                  </strong>
                  {lab.lock && lab.state !== "dipakai" && (
                    <small>
                      {lab.state === "terbuka" ? "Terakhir dikunci" : "Dikunci"} {lab.lock.by},{" "}
                      {formatDateTime(lab.lock.at)}
                    </small>
                  )}
                </span>
                <span className="lock-actions">
                  <span className={`badge tone-${lockBadge[lab.state][0]}`}>{lockBadge[lab.state][1]}</span>
                  {canLock && (lab.state === "terbuka" || lab.state === "kosong") && (
                    <Button
                      variant={lab.state === "terbuka" ? "primary" : "secondary"}
                      disabled={busy}
                      onClick={() => lock(lab.id)}
                    >
                      Catat terkunci
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

// ---------- Kasubag: akun dosen dan petugas lab ----------

type StaffRow = { id: number; name: string; username: string; nip: string | null; email: string; role: Role }
type StaffData = {
  staff: StaffRow[]
  labs: { id: number; code: string; name: string; officerId: number | null }[]
}

export function Staff() {
  const { data, error, reload } = useApi<StaffData>("/api/staff")
  const [editing, setEditing] = useState<StaffRow | null>(null)
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState("")

  const assign = async (labId: number, officerId: string) => {
    setBusy(true)
    setActionError("")
    try {
      await api("/api/labs", "PATCH", { labId, officerId: Number(officerId) || null })
    } catch (err) {
      setActionError(errorText(err))
    }
    await reload()
    setBusy(false)
  }

  return (
    <section>
      <PageHead title="Dosen dan Petugas" text="Nama dan NIP/NIK di sini yang tercetak di surat.">
        <Button onClick={() => setAdding(true)}>Tambah akun</Button>
      </PageHead>
      <ErrorAlert message={error || actionError} />
      {!data ? (
        !error && <Skeleton rows={5} />
      ) : (
        <>
          <div className="panel form-card">
            <h3>Petugas tiap lab</h3>
            <p className="muted">
              Petugas memproses request di labnya dan menandatangani surat bebas pinjam. Kalau belum dipilih, semua
              Laboran bisa memprosesnya.
            </p>
            <div className="form-grid">
              {data.labs.map((lab) => (
                <label className="field" key={lab.id}>
                  <span>
                    {lab.name.replace("Laboratorium ", "")} ({lab.code})
                  </span>
                  <select value={lab.officerId ?? ""} disabled={busy} onChange={(e) => assign(lab.id, e.target.value)}>
                    <option value="">Semua Laboran</option>
                    {data.staff
                      .filter((s) => s.role === "LABORAN")
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </label>
              ))}
            </div>
          </div>
          <div className="panel">
            <ul className="doc-list">
              {data.staff.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => setEditing(s)}>
                    <span className="avatar">{initials(s.name)}</span>
                    <span>
                      <strong>{s.name}</strong>
                      <small>{s.nip ? `NIP/NIK ${s.nip}` : "NIP/NIK belum diisi"}</small>
                      <small>ID masuk: {s.username}</small>
                    </span>
                    <Tag>{roleLabel(s.role)}</Tag>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {editing && (
        <EditStaff
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      )}
      {adding && <AddStaff onClose={() => setAdding(false)} onSaved={reload} />}
    </section>
  )
}

function EditStaff({ row, onClose, onSaved }: { row: StaffRow; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(row.name)
  const [nip, setNip] = useState(row.nip ?? "")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    setError("")
    try {
      await api(`/api/staff/${row.id}`, "PATCH", { name, nip })
      onSaved()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }
  return (
    <Drawer
      title={row.name}
      subtitle={roleLabel(row.role)}
      onClose={onClose}
      footer={
        <Button onClick={save} disabled={busy}>
          {busy ? "Menyimpan..." : "Simpan"}
        </Button>
      }
    >
      <ErrorAlert message={error} />
      <Field label="Nama dan gelar" value={name} onChange={setName} />
      <Field label="NIP/NIK" value={nip} onChange={setNip} hint="Surat yang sudah ditandatangani tidak ikut berubah" />
      <Field label="ID masuk" value={row.username} />
      <Field label="Email" value={row.email} />
    </Drawer>
  )
}

function AddStaff({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ role: "DOSEN", name: "", nip: "", email: "" })
  const [created, setCreated] = useState<{ username: string; password: string } | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value })
  const save = async () => {
    setBusy(true)
    setError("")
    try {
      setCreated(await api("/api/staff", "POST", form))
      onSaved()
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }
  if (created)
    return (
      <Drawer title="Akun dibuat" onClose={onClose} footer={<Button onClick={onClose}>Selesai</Button>}>
        <Alert tone="warn">Password ini hanya tampil sekali. Catat dan berikan ke {form.name}.</Alert>
        <Field label="ID masuk" value={created.username} />
        <Field label="Password awal" value={created.password} />
        <p className="muted">Password bisa diganti lewat menu Lupa password di halaman masuk.</p>
      </Drawer>
    )
  return (
    <Drawer
      title="Tambah akun"
      onClose={onClose}
      footer={
        <Button onClick={save} disabled={busy}>
          {busy ? "Menyimpan..." : "Buat akun"}
        </Button>
      }
    >
      <ErrorAlert message={error} />
      <Select
        label="Peran"
        value={form.role}
        onChange={set("role")}
        options={[
          { value: "DOSEN", label: "Dosen pembimbing/pengajar" },
          { value: "LABORAN", label: "Laboran / petugas lab" },
        ]}
      />
      <Field label="Nama dan gelar" value={form.name} onChange={set("name")} />
      <Field label="NIP/NIK" value={form.nip} onChange={set("nip")} hint="Dipakai juga sebagai ID masuk" />
      <Field label="Email" type="email" value={form.email} onChange={set("email")} />
    </Drawer>
  )
}

// ---------- Laporan ----------

type Report = {
  columns: string[]
  rows: string[][]
  summary: { label: string; value: string }[]
}
type Accepted = {
  id: number
  number: string
  kind: string
  fromDate: string
  toDate: string
  acceptedAt: string
  acceptedBy: { name: string }
}

export function Reports({ canAccept }: { canAccept: boolean }) {
  const today = wibDate()
  const [kind, setKind] = useState<"ruang" | "alat">("ruang")
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`)
  const [to, setTo] = useState(today)
  const [labId, setLabId] = useState("")
  const [status, setStatus] = useState("")
  const [accepting, setAccepting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState("")
  const labs = useApi<{ labs: { id: number; code: string; name: string }[] }>("/api/labs")
  const accepted = useApi<{ reports: Accepted[] }>("/api/reports?view=accepted")

  const input = { kind, from, to, labId: kind === "ruang" ? labId : "", status }
  const query = new URLSearchParams(input).toString()
  const valid = from && to && from <= to
  const { data, error } = useApi<Report>(valid ? `/api/reports?${query}` : null)

  const accept = async () => {
    setBusy(true)
    setActionError("")
    try {
      const result = await api<{ id: number }>("/api/reports", "POST", {
        ...input,
        labId: input.labId || undefined,
      })
      setAccepting(false)
      await accepted.reload()
      window.open(`/dokumen/laporan/${result.id}`, "_blank", "noopener")
    } catch (err) {
      setActionError(errorText(err))
    }
    setBusy(false)
  }

  return (
    <section>
      <PageHead
        title="Laporan"
        text="Data langsung dari proses peminjaman, jadi selalu sama dengan yang tercatat."
      />
      <div className="panel report-form">
        <Select
          label="Jenis"
          value={kind}
          onChange={(v) => {
            setKind(v as "ruang" | "alat")
            setStatus("")
          }}
          options={[
            { value: "ruang", label: kindLabel.ruang },
            { value: "alat", label: kindLabel.alat },
          ]}
        />
        <Field label="Dari" type="date" value={from} max={to} onChange={setFrom} />
        <Field label="Sampai" type="date" value={to} min={from} onChange={setTo} />
        {kind === "ruang" && (
          <Select
            label="Laboratorium"
            value={labId}
            onChange={setLabId}
            options={[
              { value: "", label: "Semua lab" },
              ...(labs.data?.labs ?? []).map((l) => ({
                value: String(l.id),
                label: l.name.replace("Laboratorium ", ""),
              })),
            ]}
          />
        )}
        <Select
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: "Semua status" },
            ...statusOptions[kind].map((s) => ({ value: s, label: statusMeta[s].label })),
          ]}
        />
      </div>
      <ErrorAlert message={valid ? error || actionError : "Tanggal selesai harus setelah tanggal mulai"} />
      {valid && data && (
        <div className="panel">
          <div className="summary">
            {data.summary.map((s) => (
              <div key={s.label}>
                <span>{s.label}</span>
                <strong>{s.value}</strong>
              </div>
            ))}
          </div>
          <div className="table-tools">
            <strong>{data.rows.length} data</strong>
            <div className="tools-right">
              <a className="btn secondary" href={`/dokumen/laporan/pratinjau?${query}`} target="_blank" rel="noreferrer">
                <Icon name="print" /> Cetak / PDF
              </a>
              <a className="btn secondary" href={`/api/reports?${query}&format=xlsx`}>
                <Icon name="download" /> Excel
              </a>
              {canAccept && (
                <Button missing={data.rows.length ? "" : "Tidak ada data pada periode ini."} onClick={() => setAccepting(true)}>
                  Terima dan tanda tangani
                </Button>
              )}
            </div>
          </div>
          {data.rows.length ? (
            <div className="table-wrap">
              <table className="report-table">
                <thead>
                  <tr>
                    {data.columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j} className={j === 0 ? "mono" : ""}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon="report" title="Tidak ada data pada periode ini" />
          )}
        </div>
      )}
      <h3 className="section-title">Laporan yang sudah diterima Wakil Dekan</h3>
      <div className="panel">
        <ErrorAlert message={accepted.error} />
        {accepted.data?.reports.length ? (
          <ul className="doc-list">
            {accepted.data.reports.map((r) => (
              <li key={r.id}>
                <a href={`/dokumen/laporan/${r.id}`} target="_blank" rel="noreferrer">
                  <span className="stat-icon navy">
                    <Icon name="report" />
                  </span>
                  <span>
                    <strong>{kindLabel[r.kind as "ruang" | "alat"]}</strong>
                    <small className="mono">{r.number}</small>
                    <small>
                      {formatDate(fromWib(r.fromDate))} – {formatDate(fromWib(r.toDate))}, diterima {r.acceptedBy.name}
                    </small>
                  </span>
                  <Icon name="arrow" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          accepted.data && <EmptyState icon="report" title="Belum ada laporan yang diterima" />
        )}
      </div>
      {accepting && (
        <Drawer
          title="Terima laporan"
          subtitle={`${kindLabel[kind]}, ${formatDate(fromWib(from))} – ${formatDate(fromWib(to))}`}
          onClose={() => setAccepting(false)}
          footer={
            <Button onClick={accept} disabled={busy}>
              {busy ? "Memproses..." : "Tanda tangani laporan"}
            </Button>
          }
        >
          <ErrorAlert message={actionError} />
          <p>Angka ringkasannya dikunci saat ditandatangani. Laboran dan Kasubag akan diberi tahu.</p>
          <SignNote />
        </Drawer>
      )}
    </section>
  )
}

// ---------- Profil ----------

type Contact = { phone: string; address: string | null; nip: string | null }

// Data yang tercetak di formulir dan boleh diubah sendiri
function ContactForm({ staff }: { staff: boolean }) {
  const { data, error, setData } = useApi<Contact>("/api/profile")
  const [form, setForm] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState("")
  const [saveError, setSaveError] = useState("")
  const [busy, setBusy] = useState(false)
  if (!data) return error ? <ErrorAlert message={error} /> : <Skeleton rows={2} />
  const field = (key: keyof Contact, label: string, hint?: string) => (
    <Field
      label={label}
      hint={hint}
      value={form[key] ?? data[key] ?? ""}
      onChange={(value) => {
        setNotice("")
        setForm({ ...form, [key]: value })
      }}
    />
  )
  const save = async () => {
    setBusy(true)
    setSaveError("")
    try {
      setData(await api<Contact>("/api/profile", "PATCH", form))
      setForm({})
      setNotice("Data tersimpan.")
    } catch (err) {
      setSaveError(errorText(err))
    }
    setBusy(false)
  }
  return (
    <>
      <div className="form-grid">
        {field("phone", "No. HP / WhatsApp")}
        {staff
          ? field("nip", "NIP/NIK", "Tercetak di bawah QR tanda tangan Anda")
          : field("address", "Alamat", "Tercetak di formulir peminjaman dan surat bebas pinjam")}
      </div>
      <ErrorAlert message={saveError} />
      {notice && <Alert tone="success">{notice}</Alert>}
      <div className="row-end">
        <Button disabled={busy} missing={Object.keys(form).length ? "" : "Belum ada yang diubah."} onClick={save}>
          {busy ? "Menyimpan..." : "Simpan perubahan"}
        </Button>
      </div>
    </>
  )
}

export function Profil() {
  const { data: session } = useSession()
  const user = session?.user
  const isExternal = user?.role === "EKSTERNAL"
  const isApplicant = isExternal || user?.role === "MAHASISWA"
  const fileName = user?.idCardPath?.split(/[\\/]/).pop()

  return (
    <section className="form-page">
      <PageHead title="Profil" text="Data akun Anda." />
      <div className="panel form-card">
        <h3>Data pribadi</h3>
        <div className="form-grid">
          <Field label="Nama lengkap" value={user?.name ?? ""} />
          <Field label={!isApplicant ? "ID staf" : isExternal ? "NIP / NIK" : "NIM"} value={user?.username ?? ""} />
          <Field label="Email" value={user?.email ?? ""} />
          {isApplicant && (
            <>
              <Field label={isExternal ? "Institusi" : "Fakultas"} value={user?.institution ?? "-"} />
              <Field label={isExternal ? "Jabatan" : "Program studi"} value={user?.studyProgram || "-"} />
            </>
          )}
        </div>
        <ContactForm staff={!isApplicant} />
        {fileName && (
          <a className="link" href={`/api/uploads/${fileName}`} target="_blank" rel="noreferrer">
            <Icon name="eye" size={16} /> Lihat {isExternal ? "KTP" : "KTM"} yang diunggah
          </a>
        )}
      </div>
    </section>
  )
}
