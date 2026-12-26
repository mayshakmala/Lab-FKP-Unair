"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Icon, Logo } from "@/components/lab/icons"

export default function ResetPasswordForm({
  identity: initialIdentity,
  initialDevCode,
}: {
  identity: string
  initialDevCode: string
}) {
  const router = useRouter()
  const [identity, setIdentity] = useState(initialIdentity)
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [devCode, setDevCode] = useState(initialDevCode)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setInfo(null)

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identity,
          code,
          password,
          confirmPassword,
        }),
      })
      const result = await response.json()

      if (!response.ok) {
        setError(result.message || "Gagal mengatur ulang kata sandi")
        return
      }

      setDone(true)
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    setResending(true)
    setError(null)
    setInfo(null)

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity }),
      })
      const result = await response.json()

      if (!response.ok) {
        setError(result.message || "Gagal mengirim ulang kode OTP")
        return
      }

      setDevCode(result.devCode ?? "")
      setInfo("Kode OTP baru telah dikirim. Periksa email Anda.")
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
    } finally {
      setResending(false)
    }
  }

  if (done) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="success-mark">
            <Icon name="check" size={34} />
          </div>
          <h1>Kata sandi diperbarui</h1>
          <p className="muted">
            Kata sandi akun Anda berhasil diubah. Silakan masuk kembali
            menggunakan kata sandi baru.
          </p>
          <button className="btn" onClick={() => router.push("/login")}>
            Kembali ke Login <Icon name="arrow" />
          </button>
        </section>
      </main>
    )
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Logo />
        <div className="eyebrow">VERIFIKASI OTP</div>
        <h1>Masukkan kode OTP</h1>
        <p className="muted">
          Masukkan kode 6 digit yang dikirim ke email terdaftar, lalu buat kata
          sandi baru Anda.
        </p>

        {devCode && (
          <div className="otp-dev">
            Mode pengembangan (email belum dikonfigurasi). Kode OTP Anda:{" "}
            <strong>{devCode}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>NIM / NIP / Email</span>
            <input
              value={identity}
              onChange={(event) => setIdentity(event.target.value)}
              placeholder="Masukkan NIM/NIP atau email"
              autoComplete="username"
              required
            />
          </label>
          <label className="field otp-input">
            <span>Kode OTP</span>
            <input
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="000000"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
            />
          </label>
          <label className="field">
            <span>Kata sandi baru</span>
            <div className="password">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                title={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
              >
                <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
              </button>
            </div>
          </label>
          <label className="field">
            <span>Konfirmasi kata sandi baru</span>
            <div className="password">
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Ulangi kata sandi baru"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                aria-label={
                  showConfirm
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                title={
                  showConfirm
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
              >
                <Icon name={showConfirm ? "eyeOff" : "eye"} size={18} />
              </button>
            </div>
          </label>
          {error && <p className="form-error">{error}</p>}
          {info && <p className="otp-note">{info}</p>}
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Memproses..." : "Atur Ulang Kata Sandi"}
          </button>
        </form>
        <div className="auth-links">
          <span>Belum menerima kode?</span>
          <button type="button" onClick={handleResend} disabled={resending}>
            {resending ? "Mengirim..." : "Kirim ulang OTP"}
          </button>
        </div>
      </section>
    </main>
  )
}
