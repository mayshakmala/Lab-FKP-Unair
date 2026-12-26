import { Fragment, type ReactNode } from "react"
import { Icon, Logo } from "@/components/lab/icons"
import { equipment, requests } from "@/lib/lab"

export function Button({
  children,
  variant = "primary",
  onClick,
  type = "button",
  disabled = false,
}: {
  children: ReactNode
  variant?: "primary" | "secondary" | "ghost" | "danger"
  onClick?: () => void
  type?: "button" | "submit"
  disabled?: boolean
}) {
  return (
    <button
      className={`btn ${variant === "primary" ? "" : variant}`}
      onClick={onClick}
      type={type}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

export function Badge({ children }: { children: ReactNode }) {
  const key = String(children).toLowerCase().replaceAll(" ", "-")
  return <span className={`badge badge-${key}`}>{children}</span>
}

export function Field({
  label,
  value,
  type = "text",
  onChange,
  name,
  placeholder,
  full = false,
  readOnly = false,
}: {
  label: string
  value?: string
  type?: string
  onChange?: (value: string) => void
  name?: string
  placeholder?: string
  full?: boolean
  readOnly?: boolean
}) {
  return (
    <label className={`field${full ? " full" : ""}`}>
      <span>{label}</span>
      {onChange ? (
        <input
          type={type}
          name={name}
          value={value ?? ""}
          placeholder={placeholder}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={type}
          name={name}
          defaultValue={value}
          placeholder={placeholder}
          readOnly={readOnly}
        />
      )}
    </label>
  )
}

export function EmptyState({
  icon = "file",
  title,
  description,
  action,
}: {
  icon?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <div>
        <Icon name={icon} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

export function Stepper({ step, labels }: { step: number; labels: string[] }) {
  return (
    <div className="stepper" aria-label={`Langkah ${step} dari ${labels.length}`}>
      {labels.map((label, index) => (
        <Fragment key={label}>
          <div
            className={
              step > index + 1
                ? "done"
                : step === index + 1
                  ? "active"
                  : ""
            }
          >
            <i>{step > index + 1 ? <Icon name="check" size={14} /> : index + 1}</i>
            <span>
              <small>Langkah {index + 1}</small>
              {label}
            </span>
          </div>
          {index < labels.length - 1 && <b className="stepper-line" />}
        </Fragment>
      ))}
    </div>
  )
}

export function Member({
  name,
  id,
  lead,
  idLabel = "NIM",
  onRemove,
}: {
  name: string
  id: string
  lead?: boolean
  idLabel?: string
  onRemove?: () => void
}) {
  return (
    <div className="member">
      <div className="avatar">
        {name
          .split(" ")
          .map((part) => part[0])
          .join("")
          .slice(0, 2)}
      </div>
      <div>
        <strong>
          {name} {lead && <Badge>Ketua Tim</Badge>}
        </strong>
        <span>
          {idLabel} {id}
        </span>
      </div>
      {!lead && onRemove && <button onClick={onRemove}>Hapus</button>}
    </div>
  )
}

export function Stat({
  label,
  value,
  note,
  tone = "navy",
}: {
  label: string
  value: string
  note: string
  tone?: string
}) {
  return (
    <article className="stat">
      <div className={`stat-icon ${tone === "navy" ? "" : tone}`}>
        <Icon
          name={
            label.includes("Peminjaman") || label.includes("pengembalian")
              ? "box"
              : label.includes("Jadwal")
                ? "calendar"
                : label.includes("masalah")
                  ? "file"
                  : "clock"
          }
        />
      </div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>
    </article>
  )
}

export function ReviewCard({
  kind,
  afterHours,
  memberName = "Maysha Putri Ananda",
  memberId = "082211133087",
  memberCount = 1,
  labName = "Laboratorium Kimia dan Analisis (B-205)",
  schedule,
  documentLabel = "KARTU TANDA MAHASISWA",
  signedAt = "12 Oktober 2026, 07.17 WIB",
}: {
  kind: string
  afterHours?: boolean
  memberName?: string
  memberId?: string
  memberCount?: number
  labName?: string
  schedule?: string
  documentLabel?: string
  signedAt?: string
}) {
  return (
    <>
      <h3>Tinjau & Tanda Tangan</h3>
      <p className="muted">
        {kind.includes("Peminjaman Alat")
          ? "Mohon titipkan kartu identitas Anda kepada Laboran saat mengambil barang."
          : "Periksa kembali informasi Anda sebelum Submit."}
      </p>
      <div className="review-grid">
        <div>
          <span>JENIS REQUEST</span>
          <strong>{kind}</strong>
        </div>
        <div>
          <span>LABORATORIUM</span>
          <strong>{labName}</strong>
        </div>
        <div>
          <span>JADWAL</span>
          <strong>
            {schedule ??
              `21 Oktober 2026 · 15.00–${
                afterHours ? "20.00" : "17.00"
              } WIB`}
          </strong>
        </div>
        <div>
          <span>ANGGOTA TIM</span>
          <strong>
            {memberName}
            {memberCount > 0 ? ` + ${memberCount} anggota` : ""}
          </strong>
        </div>
      </div>
      <div className="id-sign">
        <div>
          <span className="label">LAMPIRAN IDENTITAS</span>
          <div className="id-card">
            <img src="/unair-logo.png" alt="" />
            <div>
              <b>{documentLabel}</b>
              <strong>{memberName}</strong>
              <span>{memberId}</span>
            </div>
            <Badge>Terverifikasi</Badge>
          </div>
        </div>
        <div>
          <span className="label">TANDA TANGAN DIGITAL</span>
          <div className="signature">
            {memberName}
            <small>Ditandatangani pada {signedAt}</small>
          </div>
        </div>
      </div>
      <label className="check terms">
        <input type="checkbox" defaultChecked /> Saya menyatakan bahwa informasi
        ini benar dan setuju mematuhi peraturan laboratorium FPK.
      </label>
    </>
  )
}

export function Confirmation({
  type,
  onView,
  email,
}: {
  type: "room" | "loan"
  onView?: () => void
  email?: string | null
}) {
  return (
    <section className="confirmation">
      <div className="success-mark">
        <Icon name="check" size={34} />
      </div>
      <div className="eyebrow">REQUEST TELAH DI-SUBMIT</div>
      <h2>Request Anda sedang menunggu persetujuan.</h2>
      <p>
        Konfirmasi telah dikirim ke {email || "email terdaftar"}.
      </p>
      <div className="request-number">
        <span>{type === "room" ? "NOMOR REQUEST" : "NOMOR PEMINJAMAN"}</span>
        <strong>Menunggu verifikasi</strong>
        <Badge>Pending</Badge>
      </div>
      <div>
        <Button onClick={onView}>Lihat Request</Button>{" "}
        <Button variant="secondary">Unduh pengajuan</Button>
      </div>
    </section>
  )
}

export function RequestRows({ compact = false }: { compact?: boolean }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nomor Request</th>
            <th>Jenis</th>
            <th>Tanggal / Periode</th>
            <th>Status</th>
            {!compact && <th>Aksi</th>}
          </tr>
        </thead>
        <tbody>
          {requests.slice(0, compact ? 3 : 4).map((request) => (
            <tr key={request.no}>
              <td>
                <strong>{request.no}</strong>
              </td>
              <td>{request.type}</td>
              <td>{request.date}</td>
              <td>
                <Badge>{request.status}</Badge>
              </td>
              {!compact && (
                <td>
                  <button className="table-link">Lihat detail</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function RequestTable({
  title,
  empty = false,
  emptyTitle = "Belum ada data",
  emptyDescription,
}: {
  title: string
  empty?: boolean
  emptyTitle?: string
  emptyDescription?: string
}) {
  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>{title}</h2>
          <p>
            {empty
              ? "Riwayat peminjaman lab dan peminjaman alat Anda."
              : "Pantau Request, persetujuan, penyerahan, pengembalian, dan insiden."}
          </p>
        </div>
        {!empty && (
          <Button variant="secondary">
            <Icon name="download" /> Ekspor
          </Button>
        )}
      </div>
      <div className="panel">
        {empty ? (
          <EmptyState
            icon="file"
            title={emptyTitle}
            description={emptyDescription}
          />
        ) : (
          <>
            <div className="table-tools">
              <div className="search">
                <Icon name="search" />
                <input placeholder="Cari nomor, pemohon, atau barang..." />
              </div>
              <Button variant="secondary">
                <Icon name="filter" /> Filter
              </Button>
            </div>
            <RequestRows />
          </>
        )}
      </div>
    </section>
  )
}

export function EquipmentThumb({ index }: { index: number }) {
  return (
    <div className="equip-thumb">
      <img src={equipment[index].photo} alt={equipment[index].name} />
    </div>
  )
}
