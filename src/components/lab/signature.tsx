"use client"

import { useSession } from "next-auth/react"
import { Icon } from "@/components/lab/icons"
import type { SignatureDto } from "@/lib/flow"

export const SignatureQr = ({ signature }: { signature: SignatureDto }) => (
  <a
    className="signature-qr"
    href={signature.url}
    target="_blank"
    rel="noreferrer"
    aria-label={`Periksa tanda tangan ${signature.name}`}
    dangerouslySetInnerHTML={{ __html: signature.qr }}
  />
)

// Menandatangani berarti menekan tombol setuju dari akun sendiri. QR-nya terbit setelah itu.
export function SignNote() {
  const { data: session } = useSession()
  return (
    <div className="sign-note">
      <Icon name="certificate" size={22} />
      <span>
        <strong>Ditandatangani sebagai {session?.user?.name}</strong>
        <small>QR berisi nama Anda, tanggal, dan jamnya terbit otomatis setelah dikirim.</small>
      </span>
    </div>
  )
}

// Orang yang sedang berdiri di depan petugas, jadi tidak lewat akunnya sendiri
export const PresentCheck = ({
  checked,
  onChange,
  children,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  children: React.ReactNode
}) => (
  <label className="check">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span>{children}</span>
  </label>
)
