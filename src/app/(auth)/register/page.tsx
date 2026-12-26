"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Icon, Logo } from "@/components/lab/icons"
import { Button, Field } from "@/components/lab/ui"

type AccountMode = "MAHASISWA" | "EKSTERNAL"

interface RegisterForm {
  name: string
  username: string
  email: string
  phone: string
  institution: string
  studyProgram: string
  password: string
  confirmPassword: string
}

const emptyForm: RegisterForm = {
  name: "",
  username: "",
  email: "",
  phone: "",
  institution: "",
  studyProgram: "",
  password: "",
  confirmPassword: "",
}

export default function RegisterPage() {
  const router = useRouter()
  const [mode, setMode] = useState<AccountMode>("MAHASISWA")
  const [form, setForm] = useState<RegisterForm>(emptyForm)
  const [idCard, setIdCard] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const setField = (key: keyof RegisterForm) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }))

  const isStudent = mode === "MAHASISWA"

  function handleFile(file: File | null) {
    setFileError(null)
    if (!file) {
      setIdCard(null)
      return
    }

    const allowed = ["image/jpeg", "image/png", "application/pdf"]
    if (!allowed.includes(file.type)) {
      setFileError("Format file tidak didukung. Gunakan JPG, PNG, atau PDF.")
      setIdCard(null)
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setFileError("Ukuran file maksimal 2 MB.")
      setIdCard(null)
      return
    }
    setIdCard(file)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!idCard) {
      setFileError(`${isStudent ? "KTM" : "KTP"} wajib diunggah.`)
      return
    }

    setLoading(true)

    try {
      const data = new FormData()
      data.append("name", form.name)
      data.append("username", form.username)
      data.append("email", form.email)
      data.append("phone", form.phone)
      data.append("password", form.password)
      data.append("confirmPassword", form.confirmPassword)
      data.append("accountType", mode)
      data.append("institution", form.institution)
      data.append("studyProgram", form.studyProgram)
      data.append(
        "isFPK",
        String(isStudent && form.institution.toLowerCase().includes("perikanan"))
      )
      data.append("idCard", idCard)

      const response = await fetch("/api/register", {
        method: "POST",
        body: data,
      })
      const result = await response.json()

      if (!response.ok) {
        setError(result.message || "Registrasi gagal")
        return
      }

      setSuccess(true)
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <main className="auth-simple">
        <div className="success-mark">
          <Icon name="check" size={34} />
        </div>
        <h1>Pendaftaran selesai</h1>
        <p>
          Akun Anda telah dibuat. Anda sekarang dapat Login untuk mengajukan
          Request layanan laboratorium.
        </p>
        <Button onClick={() => router.push("/login")}>
          Lanjutkan ke Login
        </Button>
      </main>
    )
  }

  return (
    <main className="register-page">
      <header>
        <Logo />
        <Button variant="ghost" onClick={() => router.push("/login")}>
          Kembali ke Login
        </Button>
      </header>
      <section className="register-card">
        <div className="eyebrow">AKUN BARU</div>
        <h1>Buat akun Anda</h1>
        <p className="muted">
          Daftar untuk mengakses layanan laboratorium FPK.
        </p>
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
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="alert danger">
              <Icon name="file" />
              <p>{error}</p>
            </div>
          )}
          <div className="form-grid">
            <Field
              label="Nama lengkap"
              value={form.name}
              onChange={setField("name")}
              placeholder="Maysha Putri Ananda"
            />
            <Field
              label={isStudent ? "NIM" : "NIP / NIK"}
              value={form.username}
              onChange={setField("username")}
              placeholder="082211133087"
            />
            <Field
              label="Email"
              type="email"
              value={form.email}
              onChange={setField("email")}
              placeholder="maysha.putri@unair.ac.id"
            />
            <Field
              label="Telepon / WhatsApp"
              type="tel"
              value={form.phone}
              onChange={setField("phone")}
              placeholder="+62 812 3456 7890"
            />
            <Field
              label={isStudent ? "Fakultas" : "Institusi"}
              value={form.institution}
              onChange={setField("institution")}
              placeholder={
                isStudent
                  ? "Fakultas Perikanan dan Kelautan"
                  : "Dinas Kelautan dan Perikanan Jawa Timur"
              }
            />
            <Field
              label={isStudent ? "Program studi" : "Jabatan"}
              value={form.studyProgram}
              onChange={setField("studyProgram")}
              placeholder="Budidaya Perairan"
            />
            <label className="field">
              <span>Kata Sandi</span>
              <div className="password">
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(event) => setField("password")(event.target.value)}
                  placeholder="Minimal 8 karakter"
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
              <span>Konfirmasi kata sandi</span>
              <div className="password">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={form.confirmPassword}
                  onChange={(event) =>
                    setField("confirmPassword")(event.target.value)
                  }
                  placeholder="Ulangi kata sandi"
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
          </div>
          <label className="upload">
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
            />
            <div className="upload-icon">
              <Icon name="file" />
            </div>
            <strong>Unggah {isStudent ? "KTM" : "KTP"}</strong>
            {idCard ? (
              <span className="upload-file">{idCard.name}</span>
            ) : (
              <span>Letakkan JPG, PNG, atau PDF di sini, maksimal 2 MB</span>
            )}
            {fileError && <span className="upload-error">{fileError}</span>}
            <small>
              KTM/KTP Anda akan dilihat oleh Penjaga Lab dan Satpam sebagai
              identitas pengguna lab.
            </small>
          </label>
          <div className="form-actions">
            <Button variant="secondary" onClick={() => router.push("/login")}>
              Batalkan
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Memproses..." : "Buat akun"}
            </Button>
          </div>
        </form>
      </section>
    </main>
  )
}
