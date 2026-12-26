"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Icon } from "@/components/lab/icons"
import { PresentCheck, SignNote, SignatureQr } from "@/components/lab/signature"
import {
  Alert,
  Button,
  Detail,
  Drawer,
  ErrorAlert,
  Skeleton,
  StatusBadge,
  Tag,
  TextArea,
  Track,
} from "@/components/lab/ui"
import { CHECKIN_CLOSE, conditionLabel, kindLabel, statusMeta, type Action, type RequestDto } from "@/lib/flow"
import { api, errorText, useApi } from "@/lib/client"
import { formatDateTime, formatTime, wibTime } from "@/lib/time"

type FreeUnit = { id: number; code: string; equipmentId: number }

// Langkah yang butuh isian sebelum dikirim
const NEEDS_FORM: Action[] = ["approve", "reject", "handover", "return", "resolve", "checkin", "activate", "finish"]

const actionLabel: Record<Action, string> = {
  approve: "Setujui",
  reject: "Tolak",
  cancel: "Batalkan request",
  enter: "Catat masuk",
  exit: "Catat keluar",
  handover: "Serahkan alat",
  return: "Proses pengembalian",
  resolve: "Selesaikan masalah",
  checkin: "Check-in hari ini",
  finish: "Periksa lab dan selesaikan",
  activate: "Aktifkan untuk hari ini",
}

const doneLabel: Record<Action, string> = {
  approve: "Disetujui dan ditandatangani.",
  reject: "Request ditolak. Pemohon sudah diberi tahu.",
  cancel: "Request dibatalkan.",
  enter: "Tercatat masuk.",
  exit: "Tercatat keluar.",
  handover: "Alat sudah diserahkan dan tercatat.",
  return: "Pengembalian tercatat.",
  resolve: "Masalah selesai dan pinjaman ditutup.",
  checkin: "Check-in tercatat. Selamat meneliti.",
  finish: "Tanda bukti selesai terbit.",
  activate: "Pinjaman hari ini aktif lagi. Peminjam sudah diberi tahu.",
}

export default function RequestDrawer({
  target,
  onClose,
  onChanged,
}: {
  target: string
  onClose: () => void
  onChanged?: () => void
}) {
  const [kind, id] = target.split("-")
  const url = `/api/requests/${kind}/${id}`
  const { data, error, setData } = useApi<{ request: RequestDto }>(url)
  const [active, setActive] = useState<Action | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState("")
  const [notice, setNotice] = useState("")
  const request = data?.request

  const act = async (action: Action, body: object = {}) => {
    setBusy(true)
    setActionError("")
    try {
      setData(await api<{ request: RequestDto }>(url, "PATCH", { action, ...body }))
      setNotice(doneLabel[action])
      setActive(null)
      onChanged?.()
    } catch (err) {
      setActionError(errorText(err))
    }
    setBusy(false)
  }

  const footer =
    request && request.actions.length > 0 && !active ? (
      <>
        {request.actions.map((action) => (
          <Button
            key={action}
            variant={action === "reject" || action === "cancel" ? "danger" : "primary"}
            disabled={busy}
            onClick={() => {
              setNotice("")
              setActionError("")
              if (NEEDS_FORM.includes(action) || action === "cancel") setActive(action)
              else act(action)
            }}
          >
            {actionLabel[action]}
          </Button>
        ))}
      </>
    ) : undefined

  return (
    <Drawer
      title={request?.title ?? "Memuat request"}
      subtitle={request ? `${kindLabel[request.kind]} · ${request.number}` : undefined}
      onClose={onClose}
      footer={footer}
    >
      <ErrorAlert message={error} />
      {!request ? (
        !error && <Skeleton rows={6} />
      ) : (
        <>
          {notice && <Alert tone="success">{notice}</Alert>}
          <ErrorAlert message={actionError} />
          {active && (
            <ActionForm
              key={active}
              action={active}
              request={request}
              busy={busy}
              onCancel={() => setActive(null)}
              onSubmit={(body) => act(active, body)}
            />
          )}
          <div className="drawer-status">
            <StatusBadge status={request.status} />
            {request.isWalkIn && <Tag>Walk-in</Tag>}
            {request.loanType && !request.isWalkIn && (
              <Tag>{request.loanType === "PENELITIAN" ? "Penelitian" : "Harian"}</Tag>
            )}
            {request.isAfterHours && <Tag>Lewat 17.00</Tag>}
            {request.documentHref && (
              <a className="link" href={request.documentHref} target="_blank" rel="noreferrer">
                <Icon name="print" size={16} />
                {request.kind === "ruang"
                  ? request.isResearch && request.status === "SELESAI"
                    ? "Buka tanda bukti selesai"
                    : "Buka surat izin"
                  : request.kind === "surat"
                    ? "Buka surat"
                    : request.status === "SELESAI"
                      ? "Buka bukti pengembalian"
                      : "Buka surat peminjaman"}
              </a>
            )}
          </div>
          <Track nodes={request.track} />
          {request.rejectReason && (
            <Alert tone="danger">
              <strong>Alasan penolakan</strong>
              <p>{request.rejectReason}</p>
            </Alert>
          )}
          {request.issueNote && (
            <Alert tone={request.resolvedNote ? "info" : "danger"}>
              <strong>Catatan pengembalian</strong>
              <p>{request.issueNote}</p>
              {request.resolvedNote && <p>Diselesaikan: {request.resolvedNote}</p>}
            </Alert>
          )}
          <RequestFacts request={request} />
        </>
      )}
    </Drawer>
  )
}

function RequestFacts({ request }: { request: RequestDto }) {
  const { applicant } = request
  return (
    <>
      <dl className="details">
        {request.schedule && <Detail label="Jadwal">{request.schedule}</Detail>}
        {request.kind === "alat" && request.lab && <Detail label="Lab">{request.lab.name}</Detail>}
        <Detail label={request.activity ? "Kegiatan" : "Keperluan"}>
          {request.activity ? <strong>{request.activity}</strong> : null}
          {request.activity && request.purpose && <br />}
          {request.purpose || (request.activity ? null : "-")}
        </Detail>
        {request.note && <Detail label="Keterangan">{request.note}</Detail>}
        <Detail label="Pemohon">
          {applicant.name} ({applicant.identity})
          {applicant.institution && <small>{applicant.institution}</small>}
          {(applicant.phone || applicant.email) && (
            <small>{[applicant.phone, applicant.email].filter(Boolean).join(" · ")}</small>
          )}
        </Detail>
        {request.dosen && <Detail label="Dosen">{request.dosen}</Detail>}
        {!!request.related?.length && (
          <Detail label={request.kind === "alat" ? "Lab yang diajukan" : "Alat yang diajukan"}>
            {request.related.map((item) => (
              <Link key={item.number} className="link" href={`?buka=${item.kind}-${item.id}`}>
                {item.number} ({statusMeta[item.status].label.toLowerCase()})
              </Link>
            ))}
          </Detail>
        )}
        {request.loanType === "PENELITIAN" && request.status === "DIGUNAKAN" && (
          <Detail label="Check-in hari ini">
            {request.checkInToday
              ? `${formatTime(request.checkInToday.at)}${request.checkInToday.activatedBy ? `, diaktifkan ${request.checkInToday.activatedBy}` : ""}`
              : wibTime() < CHECKIN_CLOSE
                ? "Belum, batasnya 09.00"
                : "Tidak check-in, dianggap tidak dipinjam hari ini"}
          </Detail>
        )}
        {request.checkInCount !== undefined && request.loanType === "PENELITIAN" && (
          <Detail label="Check-in">
            {request.checkInCount} kali
            {request.checkInToday && `, hari ini ${formatDateTime(request.checkInToday.at)}`}
          </Detail>
        )}
      </dl>

      {request.labSigns && request.status !== "DITOLAK" && (
        <section className="drawer-section">
          <h3>Tanda tangan petugas lab</h3>
          <ul className="lines">
            {request.labSigns.map((item) => (
              <li key={item.lab}>
                <span>
                  <strong>{item.lab}</strong>
                  <small>{item.officer ?? "Semua Laboran"}</small>
                </span>
                <span className={`badge tone-${item.signed ? "ok" : "wait"}`}>
                  {item.signed ? "Sudah" : "Menunggu"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {request.items && (
        <section className="drawer-section">
          <h3>Alat</h3>
          <ul className="lines">
            {request.items.map((item) => (
              <li key={item.equipmentId}>
                <span>
                  <strong>{item.name}</strong>
                  {item.units.length > 0 && (
                    <small>
                      {item.units
                        .map((u) =>
                          u.conditionReturn && u.conditionReturn !== "BAIK"
                            ? `${u.code} (${conditionLabel[u.conditionReturn].toLowerCase()})`
                            : u.code
                        )
                        .join(", ")}
                    </small>
                  )}
                </span>
                <b>{item.quantity} unit</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      {request.kind !== "surat" && !request.isWalkIn && (
        <section className="drawer-section">
          <h3>Orang yang terdaftar ({request.members.length + 1})</h3>
          <ul className="lines">
            {[applicant, ...request.members].map((person, i) => (
              <li key={i}>
                <span>
                  <strong>{person.name}</strong>
                  <small>
                    {person.identity}
                    {i === 0 && " · ketua tim"}
                  </small>
                </span>
                {person.idCardFile && (
                  <a
                    className="link"
                    href={`/api/uploads/${person.idCardFile}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Lihat KTM/KTP
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!!request.visits?.length && (
        <section className="drawer-section">
          <h3>Catatan masuk dan keluar</h3>
          <ul className="lines">
            {request.visits.map((visit, i) => (
              <li key={i}>
                <span>
                  <strong>{visit.type === "MASUK" ? "Masuk" : "Keluar"}</strong>
                  <small>
                    {visit.staff}
                    {visit.note && ` · ${visit.note}`}
                  </small>
                </span>
                {formatDateTime(visit.at)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!!request.signatures?.length && (
        <section className="drawer-section">
          <h3>Tanda tangan digital</h3>
          <p className="muted">Pindai atau tekan QR-nya untuk melihat siapa yang menandatangani dan kapan.</p>
          <div className="signature-row">
            {request.signatures.map((signature) => (
              <figure key={signature.step}>
                <SignatureQr signature={signature} />
                <figcaption>
                  <small>{signature.label}</small>
                  <strong>{signature.name}</strong>
                  <small>{formatDateTime(signature.signedAt)}</small>
                  <span className={signature.valid ? "seal ok" : "seal bad"}>
                    <Icon name={signature.valid ? "check" : "alert"} size={13} />
                    {signature.valid ? "Segel sah" : "Segel tidak cocok"}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

function ActionForm({
  action,
  request,
  busy,
  onCancel,
  onSubmit,
}: {
  action: Action
  request: RequestDto
  busy: boolean
  onCancel: () => void
  onSubmit: (body: object) => void
}) {
  const top = useRef<HTMLElement>(null)
  // Pakai kurung kurawal: Chrome baru mengembalikan Promise dari scrollIntoView,
  // dan React menganggap nilai balik efek sebagai fungsi pembersih
  useEffect(() => {
    top.current?.scrollIntoView({ block: "nearest" })
  }, [])
  const units = (request.items ?? []).flatMap((item) =>
    item.units.map((unit) => ({ ...unit, name: item.name }))
  )
  const [text, setText] = useState("")
  const [present, setPresent] = useState(false)
  const [picked, setPicked] = useState<Record<string, number>>({})
  const [conditions, setConditions] = useState<Record<number, string>>(() =>
    Object.fromEntries(units.map((u) => [u.id, "BAIK"]))
  )
  const [using, setUsing] = useState<number[]>(() => units.map((u) => u.unitId))

  const needsSignature = ["approve", "handover", "return", "resolve", "finish"].includes(action)
  const complete = Object.values(conditions).every((c) => c === "BAIK")

  // Tanda bukti selesai ditandatangani pengguna dan petugas lab sekaligus
  const needsUser = action === "finish" || action === "resolve" || (action === "return" && complete)

  // Kode unit yang akan diserahkan, otomatis terisi unit bebas pertama
  const stockUrl =
    action === "handover" ? `/api/equipment?end=${encodeURIComponent(request.endAt!)}&loan=${request.id}` : null
  const { data: stock, error: stockError } = useApi<{ freeUnits: FreeUnit[] }>(stockUrl)
  const slots = (request.items ?? []).flatMap((item) => {
    const free = stock?.freeUnits.filter((u) => u.equipmentId === item.equipmentId) ?? []
    return Array.from({ length: item.quantity }, (_, i) => {
      const key = `${item.equipmentId}-${i}`
      return { key, item, free, value: picked[key] ?? free[i]?.id }
    })
  })
  const chosen = slots.map((s) => s.value)
  const unitsReady =
    action !== "handover" ||
    (chosen.every(Boolean) && new Set(chosen).size === chosen.length)

  const submit = () => {
    if (action === "reject") onSubmit({ reason: text })
    else if (action === "resolve") onSubmit({ note: text, present })
    else if (action === "handover") onSubmit({ unitIds: chosen })
    else if (action === "finish") onSubmit({ present })
    else if (action === "checkin" || action === "activate") onSubmit({ unitIds: using })
    else if (action === "return")
      onSubmit({
        units: units.map((u) => ({ id: u.id, condition: conditions[u.id] })),
        ...(complete ? { present } : { issueNote: text }),
      })
    else onSubmit({})
  }

  const needsText = action === "reject" || action === "resolve" || (action === "return" && !complete)
  const missing = !unitsReady
    ? "Kode unit belum lengkap atau ada yang dipilih dua kali."
    : (action === "checkin" || action === "activate") && !using.length
      ? "Pilih minimal satu alat yang dipakai."
      : needsText && text.trim().length < 5
        ? "Isi catatannya dulu, minimal 5 karakter."
        : needsUser && !present
          ? `Centang dulu kalau ${request.applicant.name} sudah menyetujui.`
          : ""

  return (
    <section className="action-form" ref={top}>
      <h3>{action === "cancel" ? "Batalkan request ini?" : actionLabel[action]}</h3>

      {action === "cancel" && (
        <p>Jadwal atau alat yang sudah dipesan akan dilepas untuk orang lain.</p>
      )}

      {action === "reject" && (
        <TextArea
          label="Alasan penolakan"
          value={text}
          onChange={setText}
          maxLength={500}
          placeholder="Alasan ini dilihat pemohon"
        />
      )}

      {action === "handover" && (
        <>
          <ErrorAlert message={stockError} />
          {!stock && !stockError && <Skeleton rows={2} />}
          {stock &&
            slots.map((slot) => (
              <label className="unit-row" key={slot.key}>
                <span>{slot.item.name}</span>
                {slot.free.length ? (
                  <select
                    value={slot.value ?? ""}
                    onChange={(e) => setPicked({ ...picked, [slot.key]: Number(e.target.value) })}
                  >
                    {!slot.value && <option value="">Unit habis</option>}
                    {slot.free.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.code}
                      </option>
                    ))}
                  </select>
                ) : (
                  <b className="danger-text">Tidak ada unit bebas</b>
                )}
              </label>
            ))}
          {stock && !unitsReady && chosen.every(Boolean) && (
            <p className="danger-text">Ada kode unit yang dipilih dua kali.</p>
          )}
        </>
      )}

      {action === "return" && (
        <>
          {units.map((unit) => (
            <label className="unit-row" key={unit.id}>
              <span>
                {unit.name}
                <small className="mono">{unit.code}</small>
              </span>
              <select
                value={conditions[unit.id]}
                onChange={(e) => setConditions({ ...conditions, [unit.id]: e.target.value })}
              >
                <option value="BAIK">Baik</option>
                <option value="RUSAK">Rusak</option>
                <option value="HILANG">Hilang</option>
                <option value="BELUM">Belum kembali</option>
              </select>
            </label>
          ))}
          {complete ? (
            <p>
              {request.isWalkIn
                ? "Semua unit kembali baik."
                : "Semua unit kembali baik dan sudah dicek."}
            </p>
          ) : (
            <TextArea
              label="Catatan masalah"
              value={text}
              onChange={setText}
              maxLength={500}
              placeholder="Contoh: GLB-018 retak, mohon diganti"
            />
          )}
        </>
      )}

      {action === "resolve" && (
        <>
          <p>
            Pakai ini setelah barang diganti, diperbaiki, atau dikembalikan. Unitnya masuk lagi ke stok
            dengan kondisi baik.
          </p>
          <TextArea
            label="Bagaimana diselesaikan"
            value={text}
            onChange={setText}
            maxLength={500}
            placeholder="Contoh: gelas beker sudah diganti baru"
          />
        </>
      )}

      {action === "finish" && (
        <p>Pastikan lab sudah diperiksa dan dalam kondisi baik. Setelah ini tanda bukti selesai langsung terbit.</p>
      )}

      {action === "approve" && request.labSigns && request.status === "PENDING" && (
        <p>
          Anda menandatangani untuk lab{" "}
          {request.labSigns
            .filter((item) => item.mine && !item.signed)
            .map((item) => item.lab)
            .join(", ")}
          .
        </p>
      )}

      {(action === "checkin" || action === "activate") && (
        <>
          <p>Pilih alat yang dipakai hari ini. Yang tidak dipilih dilepas ke stok untuk hari ini saja.</p>
          {units.map((unit) => (
            <label className="check" key={unit.id}>
              <input
                type="checkbox"
                checked={using.includes(unit.unitId)}
                onChange={(e) =>
                  setUsing(
                    e.target.checked
                      ? [...using, unit.unitId]
                      : using.filter((id) => id !== unit.unitId)
                  )
                }
              />
              <span>
                {unit.name} <span className="mono">{unit.code}</span>
              </span>
            </label>
          ))}
        </>
      )}

      {needsUser && (
        <PresentCheck checked={present} onChange={setPresent}>
          <strong>{request.applicant.name}</strong> hadir di depan saya dan menyetujui bahwa{" "}
          {request.kind === "ruang" ? "pemakaian labnya sudah selesai" : "alatnya sudah dikembalikan"}.
        </PresentCheck>
      )}

      {needsSignature && <SignNote />}

      <div className="row-end">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Kembali
        </Button>
        <Button
          variant={action === "reject" || action === "cancel" ? "danger" : "primary"}
          onClick={submit}
          disabled={busy}
          missing={missing}
        >
          {busy
            ? "Memproses..."
            : action === "approve"
              ? "Setujui dan tanda tangani"
              : action === "reject"
                ? "Tolak request"
                : action === "cancel"
                  ? "Ya, batalkan"
                  : action === "return" && !complete
                    ? "Simpan, belum lengkap"
                    : actionLabel[action]}
        </Button>
      </div>
    </section>
  )
}
