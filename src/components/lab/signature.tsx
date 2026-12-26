"use client"

import { useEffect, useRef, useState, type PointerEvent } from "react"
import { Icon } from "@/components/lab/icons"
import { Button, ErrorAlert } from "@/components/lab/ui"
import { SIGNATURE_BOX } from "@/lib/flow"
import { api, errorText, useApi } from "@/lib/client"

export function SignatureImage({ strokes, label }: { strokes: string; label?: string }) {
  return (
    <svg
      className="signature-image"
      viewBox={`0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}`}
      role="img"
      aria-label={label ?? "Tanda tangan"}
    >
      <path d={strokes} />
    </svg>
  )
}

// Goresan disimpan sebagai path SVG: ringan, dan tetap tajam saat dicetak.
export function SignaturePad({
  value,
  onChange,
}: {
  value: string
  onChange: (strokes: string) => void
}) {
  const ref = useRef<SVGSVGElement>(null)
  const last = useRef<[number, number] | null>(null)
  const path = useRef(value)
  path.current = value

  const point = (event: { clientX: number; clientY: number }): [number, number] => {
    const box = ref.current!.getBoundingClientRect()
    const clamp = (n: number, max: number) => Math.min(max, Math.max(0, Math.round(n)))
    return [
      clamp(((event.clientX - box.left) / box.width) * SIGNATURE_BOX.width, SIGNATURE_BOX.width),
      clamp(((event.clientY - box.top) / box.height) * SIGNATURE_BOX.height, SIGNATURE_BOX.height),
    ]
  }

  const start = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    ref.current!.setPointerCapture(event.pointerId)
    const [x, y] = point(event)
    last.current = [x, y]
    // Garis satu titik supaya ketukan pun terlihat
    path.current += `M${x} ${y}L${x} ${y}`
    onChange(path.current)
  }

  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!last.current) return
    const events = event.nativeEvent.getCoalescedEvents?.() ?? []
    let next = path.current
    for (const item of events.length ? events : [event]) {
      const [x, y] = point(item)
      // Titik yang terlalu rapat dilewati supaya datanya kecil
      if (Math.hypot(x - last.current[0], y - last.current[1]) < 3) continue
      next += `L${x} ${y}`
      last.current = [x, y]
    }
    if (next !== path.current) {
      path.current = next
      onChange(next)
    }
  }

  const end = () => {
    last.current = null
  }

  return (
    <div className="signature-pad">
      <svg
        ref={ref}
        viewBox={`0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}`}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        role="img"
        aria-label="Area tanda tangan"
      >
        <line x1="40" y1="118" x2="360" y2="118" />
        <path d={value} />
      </svg>
      {value ? (
        <button type="button" className="link" onClick={() => onChange("")}>
          Ulangi
        </button>
      ) : (
        <span>Tanda tangan di sini dengan jari, stylus, atau mouse</span>
      )}
    </div>
  )
}

// Tanda tangan milik akun ini. Cukup dibuat sekali, lalu dipakai setiap menandatangani.
export function MySignature({ onReady }: { onReady?: (ready: boolean) => void }) {
  const { data, error, setData } = useApi<{ strokes: string | null }>("/api/signature")
  const [draft, setDraft] = useState("")
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState("")
  const saved = data?.strokes ?? null

  const ready = !!saved && !editing
  const loaded = data !== null

  useEffect(() => {
    if (loaded) onReady?.(ready)
    // onReady sengaja tidak dipantau: cukup dipanggil saat statusnya berubah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, ready])

  const save = async () => {
    setBusy(true)
    setSaveError("")
    try {
      setData(await api<{ strokes: string }>("/api/signature", "PUT", { strokes: draft }))
      setEditing(false)
      setDraft("")
    } catch (err) {
      setSaveError(errorText(err))
    }
    setBusy(false)
  }

  if (!data) return error ? <ErrorAlert message={error} /> : <div className="signature-pad loading" />

  if (saved && !editing)
    return (
      <div className="signature-saved">
        <SignatureImage strokes={saved} label="Tanda tangan Anda" />
        <button type="button" className="link" onClick={() => setEditing(true)}>
          <Icon name="pen" size={15} /> Ganti
        </button>
      </div>
    )

  return (
    <div className="signature-edit">
      <SignaturePad value={draft} onChange={setDraft} />
      <ErrorAlert message={saveError} />
      <div className="row-end">
        {saved && (
          <Button variant="secondary" onClick={() => setEditing(false)}>
            Batal
          </Button>
        )}
        <Button onClick={save} disabled={busy} missing={draft ? "" : "Gambar tanda tangan Anda dulu di kotak di atas."}>
          {busy ? "Menyimpan..." : "Simpan tanda tangan"}
        </Button>
      </div>
    </div>
  )
}
