"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Icon, Logo } from "@/components/lab/icons"

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [identity, setIdentity] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity }),
      })
      const result = await response.json()

      if (!response.ok) {
        setError(result.message || "Gagal mengirim kode OTP")
        return
      }

      const params = new URLSearchParams({ identity })
      if (result.devCode) params.set("dev", result.devCode)
      router.push(`/reset-password?${params.toString()}`)
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Logo />
        <div className="eyebrow">LUPA KATA SANDI</div>
        <h1>Atur ulang kata sandi</h1>
        <p className="muted">
          Masukkan NIM/NIP atau email yang terdaftar. Kami akan mengirimkan kode
          OTP untuk mengatur ulang kata sandi Anda.
        </p>
        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>NIM / NIP / Email</span>
            <input
              value={identity}
              onChange={(event) => setIdentity(event.target.value)}
              placeholder="Masukkan NIM/NIP atau email"
              autoComplete="username"
              autoFocus
              required
            />
            {error && <small className="error">{error}</small>}
          </label>
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Mengirim..." : "Kirim kode OTP"}{" "}
            <Icon name="arrow" />
          </button>
        </form>
        <div className="auth-links">
          <span>Ingat kata sandi Anda?</span>
          <button type="button" onClick={() => router.push("/login")}>
            Kembali ke Login
          </button>
        </div>
      </section>
    </main>
  )
}
