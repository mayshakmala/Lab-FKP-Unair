"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getSession, signIn } from "next-auth/react"
import { Icon, Logo } from "@/components/lab/icons"
import { BettaFish } from "@/components/lab/betta-fish"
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

  const [created, setCreated] = useState(false)

  // Baru selesai mendaftar: beri tahu, dan NIM-nya tidak perlu diketik lagi
  useEffect(() => {
    const saved = sessionStorage.getItem("akun-baru")
    if (!saved) return
    sessionStorage.removeItem("akun-baru")
    const account: { username: string; mode: ApplicantMode } = JSON.parse(saved)
    setUsername(account.username)
    setMode(account.mode)
    setCreated(true)
  }, [])
  useEffect(() => {
    if (!created) return
    const timer = setTimeout(() => setCreated(false), 8000)
    return () => clearTimeout(timer)
  }, [created])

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
          `${usernameLabel} atau kata sandi tidak sesuai. Silakan periksa kembali, lalu coba lagi.`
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
      {created && (
        <div className="toast" role="status">
          <Icon name="check" /> Akun berhasil dibuat. Silakan masuk.
        </div>
      )}
      <section className="auth-brand">
        <BettaFish />
        <Logo />
        <div>
          <div className="tag">Fakultas Perikanan dan Kelautan</div>
          <h1>
            Pinjam lab dan alat,
            <br />
            jelas sampai mana prosesnya.
          </h1>
          <p>
            Dari pengajuan mahasiswa, persetujuan Laboran dan Kasubag, sampai
            laporan ke Wakil Dekan, semuanya tersambung di sini.
          </p>
        </div>
        <footer>Excellence with Morality</footer>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-form">
          <h2>{staff ? "Masuk sebagai staf" : "Masuk ke akun Anda"}</h2>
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
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>
          <div className="staff-switch">
            <span>{staff ? "Akun pemohon?" : "Staf laboratorium?"}</span>
            <button
              onClick={() => {
                setStaff(!staff)
                setError(null)
              }}
            >
              {staff ? "Masuk sebagai pemohon" : "Masuk sebagai staf"}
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
