"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { getSession, signIn } from "next-auth/react"
import { Icon, Logo } from "@/components/lab/icons"
import { roleHome } from "@/lib/lab"

type ApplicantMode = "MAHASISWA" | "EKSTERNAL"

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<ApplicantMode>("MAHASISWA")
  const [staff, setStaff] = useState(false)
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")

  const usernameLabel = staff
    ? "ID Staf"
    : mode === "MAHASISWA"
      ? "NIM"
      : "NIP / NIK / NIM"

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const result = await signIn("credentials", {
        username,
        password,
        role: staff ? "STAFF" : mode,
        remember,
        redirect: false,
      })

      if (result?.error) {
        setError(
          `${usernameLabel} atau kata sandi tidak sesuai. Silakan periksa kembali, lalu pilih Login sekali lagi.`
        )
        return
      }

      const session = await getSession()
      router.push(roleHome(session?.user?.role))
      router.refresh()
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth">
      <section className="auth-brand">
        <Logo />
        <div>
          <div className="tag">FAKULTAS PERIKANAN DAN KELAUTAN</div>
          <h1>
            Akses laboratorium,
            <br />
            tertata dan akuntabel.
          </h1>
          <p>
            Kelola penggunaan ruang, peminjaman alat, persetujuan, dan
            pengembalian dalam satu sistem yang aman.
          </p>
        </div>
        <footer>Universitas Airlangga | Excellence with Morality</footer>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-form">
          <div className="mobile-logo">
            <Logo />
          </div>
          <div className="eyebrow">SELAMAT DATANG KEMBALI</div>
          <h2>{staff ? "Login Staf" : "Login ke akun Anda"}</h2>
          <p className="muted">
            {staff
              ? "Gunakan kredensial staf yang telah diberikan."
              : "Akses layanan laboratorium FPK."}
          </p>
          {!staff && (
            <div className="segmented">
              <button
                className={mode === "MAHASISWA" ? "active" : ""}
                onClick={() => setMode("MAHASISWA")}
                type="button"
              >
                Mahasiswa
              </button>
              <button
                className={mode === "EKSTERNAL" ? "active" : ""}
                onClick={() => setMode("EKSTERNAL")}
                type="button"
              >
                Eksternal
              </button>
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <label className="field">
              <span>{usernameLabel}</span>
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder={`Masukkan ${usernameLabel}`}
                className={error ? "invalid" : ""}
                autoComplete="username"
                required
              />
              {error && <small className="error">{error}</small>}
            </label>
            <label className="field">
              <span>Kata Sandi</span>
              <div className="password">
                <input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={
                    show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                  }
                  title={
                    show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                  }
                >
                  <Icon name={show ? "eyeOff" : "eye"} size={18} />
                </button>
              </div>
            </label>
            <div className="between">
              <label className="check">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />{" "}
                Ingat saya
              </label>
              <button
                type="button"
                className="link"
                onClick={() => router.push("/forgot-password")}
              >
                Lupa kata sandi?
              </button>
            </div>
            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Memproses..." : "Login"}
            </button>
          </form>
          <div className="staff-switch">
            <span>{staff ? "Akun pemohon?" : "Dosen atau staf operasional?"}</span>
            <button
              onClick={() => {
                setStaff(!staff)
                setError(null)
              }}
            >
              {staff ? "Login Pemohon" : "Login Staf"}
            </button>
          </div>
          <div className="register-link">
            Belum memiliki akun?{" "}
            <button onClick={() => router.push("/register")}>Daftar</button>
          </div>
        </div>
      </section>
    </main>
  )
}
