"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Icon } from "@/components/lab/icons"
import { statusMeta, type TrackNode } from "@/lib/flow"
import { initials, type IconName } from "@/lib/lab"
import { formatDateTime } from "@/lib/time"

export function Button({
  children,
  variant = "primary",
  onClick,
  type = "button",
  disabled = false,
  missing = "",
}: {
  children: ReactNode
  variant?: "primary" | "secondary" | "ghost" | "danger"
  onClick?: () => void
  type?: "button" | "submit"
  disabled?: boolean
  missing?: string // yang masih kurang. Tombol tetap bisa ditekan dan memberi tahu ini
}) {
  const [asked, setAsked] = useState(false)
  return (
    <>
      {asked && missing && (
        <small className="btn-hint" role="alert">
          {missing}
        </small>
      )}
      <button
        className={`btn ${variant === "primary" ? "" : variant}${missing ? " waiting" : ""}`}
        onClick={() => {
          setAsked(!!missing)
          if (!missing) onClick?.()
        }}
        type={type}
        disabled={disabled}
      >
        {children}
      </button>
    </>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const meta = statusMeta[status] ?? { label: status, tone: "off" }
  return <span className={`badge tone-${meta.tone}`}>{meta.label}</span>
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="badge tone-off">{children}</span>
}

export function Field({
  label,
  value,
  type = "text",
  onChange,
  placeholder,
  full = false,
  readOnly = false,
  min,
  max,
  hint,
}: {
  label: string
  value?: string
  type?: string
  onChange?: (value: string) => void
  placeholder?: string
  full?: boolean
  readOnly?: boolean
  min?: string
  max?: string
  hint?: string
}) {
  return (
    <label className={`field${full ? " full" : ""}`}>
      <span>{label}</span>
      <input
        type={type}
        value={value ?? ""}
        placeholder={placeholder}
        readOnly={readOnly || !onChange}
        min={min}
        max={max}
        onChange={(e) => onChange?.(e.target.value)}
      />
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function TextArea({
  label,
  value,
  onChange,
  placeholder,
  maxLength = 1000,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
}) {
  return (
    <label className="field full">
      <span>{label}</span>
      <textarea
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

export function Select({
  label,
  value,
  onChange,
  options,
  full = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  full?: boolean
}) {
  return (
    <label className={`field${full ? " full" : ""}`}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function PageHead({
  title,
  text,
  children,
}: {
  title: string
  text?: string
  children?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  )
}

export function Alert({
  tone = "info",
  icon,
  children,
}: {
  tone?: "info" | "danger" | "success" | "warn"
  icon?: IconName
  children: ReactNode
}) {
  return (
    <div className={`alert ${tone}`} role={tone === "danger" ? "alert" : "status"}>
      <Icon name={icon ?? (tone === "success" ? "check" : tone === "info" ? "file" : "alert")} />
      <div>{children}</div>
    </div>
  )
}

export const ErrorAlert = ({ message }: { message: string }) =>
  message ? <Alert tone="danger">{message}</Alert> : null

export function EmptyState({
  icon = "file",
  title,
  description,
  action,
}: {
  icon?: IconName
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={24} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="skeleton" aria-busy="true" aria-label="Memuat">
      {Array.from({ length: rows }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  )
}

export function Stepper({ step, labels }: { step: number; labels: string[] }) {
  return (
    <ol className="stepper" aria-label={`Langkah ${step} dari ${labels.length}`}>
      {labels.map((label, index) => (
        <li
          key={label}
          className={step > index + 1 ? "done" : step === index + 1 ? "active" : ""}
          aria-current={step === index + 1 ? "step" : undefined}
        >
          <i>{step > index + 1 ? <Icon name="check" size={14} /> : index + 1}</i>
          <span>{label}</span>
        </li>
      ))}
    </ol>
  )
}

// Rute pengajuan dari pemohon sampai selesai. Tampilannya sama untuk semua peran.
export function Track({ nodes, compact = false }: { nodes: TrackNode[]; compact?: boolean }) {
  if (compact) {
    const current =
      nodes.find((n) => n.state === "fail") ??
      nodes.find((n) => n.state === "now") ??
      [...nodes].reverse().find((n) => n.state === "done")
    return (
      <span className="track-mini" title={nodes.map((n) => n.label).join(" → ")}>
        <span aria-hidden="true">
          {nodes.map((node, i) => (
            <i key={i} className={node.state} />
          ))}
        </span>
        <small>{current?.label}</small>
      </span>
    )
  }
  return (
    <ol className="track">
      {nodes.map((node, i) => (
        <li key={i} className={node.state}>
          <i>
            {node.state === "done" ? (
              <Icon name="check" size={13} />
            ) : node.state === "fail" ? (
              <Icon name="close" size={12} />
            ) : null}
          </i>
          <div>
            <strong>{node.label}</strong>
            {node.note && <span>{node.note}</span>}
            {node.at && <time dateTime={node.at}>{formatDateTime(node.at)}</time>}
          </div>
        </li>
      ))}
    </ol>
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
      <div className="avatar">{initials(name)}</div>
      <div>
        <strong>
          {name} {lead && <Tag>Ketua tim</Tag>}
        </strong>
        <span>
          {idLabel} {id}
        </span>
      </div>
      {!lead && onRemove && (
        <button type="button" className="link danger" onClick={onRemove}>
          Hapus
        </button>
      )}
    </div>
  )
}

export function Stat({
  label,
  value,
  note,
  icon,
  tone = "navy",
  onClick,
}: {
  label: string
  value: string | number | undefined
  note: string
  icon: IconName
  tone?: "navy" | "gold" | "sea" | "red" | "green"
  onClick?: () => void
}) {
  const body = (
    <>
      <span className={`stat-icon ${tone}`}>
        <Icon name={icon} />
      </span>
      <span className="stat-label">{label}</span>
      <strong>{value ?? "–"}</strong>
      <small>{note}</small>
    </>
  )
  return onClick ? (
    <button type="button" className="stat" onClick={onClick}>
      {body}
    </button>
  ) : (
    <article className="stat">{body}</article>
  )
}

export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="detail">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

// Panel samping memakai <dialog>, jadi fokus dan tombol Esc diurus browser.
export function Drawer({
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="drawer-body">
        <header>
          <div>
            {subtitle && <span>{subtitle}</span>}
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
            <Icon name="close" />
          </button>
        </header>
        <div className="drawer-scroll">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </dialog>
  )
}
