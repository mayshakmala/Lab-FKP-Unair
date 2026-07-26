"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function LoginPage() {
  const [role, setRole] = useState<"MAHASISWA" | "EKSTERNAL">("MAHASISWA")
  const [identity, setIdentity] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity, password, role }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.message || "Login gagal")
        return
      }

      router.push("/dashboard")
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">
      <div className="flex flex-col items-center gap-8 w-[448px]">
        <div className="text-center space-y-1">
          <div className="w-[68px] h-[68px] mx-auto bg-white rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.12)] flex items-center justify-center mb-3">
            <span className="text-[28px] font-bold text-indigo-600">FPK</span>
          </div>
          <h1 className="text-2xl font-semibold" style={{ color: "#1A1C1C" }}>
            FPK Lab Management
          </h1>
          <p className="text-sm" style={{ color: "#4D4632" }}>
            Fakultas Perikanan dan Kelautan Universitas Airlangga
          </p>
        </div>

        <div
          className="w-full bg-white rounded-xl border border-gray-100 shadow-lg"
          style={{ padding: 24, gap: 24 }}
        >
          <div
            className="flex p-1"
            style={{ backgroundColor: "#EEEEEE", borderRadius: 8, gap: 0 }}
          >
            <button
              onClick={() => setRole("MAHASISWA")}
              className={`flex-1 py-2 text-xs font-medium transition-all`}
              style={{
                backgroundColor: role === "MAHASISWA" ? "#FFFFFF" : "transparent",
                color: role === "MAHASISWA" ? "#3B4AD5" : "#4D4632",
                borderRadius: 6,
              }}
            >
              Mahasiswa
            </button>
            <button
              onClick={() => setRole("EKSTERNAL")}
              className={`flex-1 py-2 text-xs font-medium transition-all`}
              style={{
                backgroundColor: role === "EKSTERNAL" ? "#FFFFFF" : "transparent",
                color: role === "EKSTERNAL" ? "#3B4AD5" : "#4D4632",
                borderRadius: 6,
              }}
            >
              Eksternal
            </button>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col" style={{ gap: 20 }}>
            <div className="flex flex-col" style={{ gap: 4 }}>
              <label className="text-xs font-medium" style={{ color: "#4D4632" }}>
                {role === "MAHASISWA" ? "NIM / NIP" : "NIP / NIM"}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={identity}
                  onChange={(e) => setIdentity(e.target.value)}
                  placeholder="Masukkan nomor identitas"
                  className="w-full text-sm outline-none border"
                  style={{
                    padding: "13px 40px 13px 16px",
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E5E7EB",
                    borderRadius: 8,
                    color: "#1A1C1C",
                  }}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col" style={{ gap: 4 }}>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium" style={{ color: "#4D4632" }}>
                  Kata Sandi
                </label>
                <Link
                  href="#"
                  className="text-xs"
                  style={{ color: "#3B4AD5", fontWeight: 400, fontSize: 11 }}
                >
                  Lupa Password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full text-sm outline-none border"
                  style={{
                    padding: "13px 40px 13px 16px",
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E5E7EB",
                    borderRadius: 8,
                    color: "#1A1C1C",
                  }}
                  required
                />
              </div>
            </div>

            <div
              className="flex items-start"
              style={{
                backgroundColor: "#DFE0FF",
                borderRadius: 8,
                padding: 12,
                gap: 12,
              }}
            >
              <div
                className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ backgroundColor: "#3B4AD5" }}
              >
                <span className="text-[10px] text-white font-bold">i</span>
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: "#2030C0" }}>
                  Pertama kali login?
                </p>
                <button
                  type="button"
                  className="text-xs font-bold text-left"
                  style={{ color: "#3B4AD5", fontSize: 11 }}
                >
                  GANTI PASSWORD SEKARANG
                </button>
              </div>
            </div>

            {error && (
              <p
                className="text-sm p-3"
                style={{
                  color: "#DC2626",
                  backgroundColor: "#FEF2F2",
                  borderRadius: 8,
                }}
              >
                {error}
              </p>
            )}

            <div className="flex flex-col" style={{ gap: 12 }}>
              <button
                type="submit"
                disabled={loading}
                className="w-full font-bold text-base"
                style={{
                  padding: "14px 0",
                  backgroundColor: "#FCD21D",
                  color: "#6F5A00",
                  borderRadius: 8,
                  gap: 8,
                }}
              >
                {loading ? "Memproses..." : "Masuk ke Sistem"}
              </button>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px" style={{ backgroundColor: "#E5E7EB" }} />
                <span className="text-xs font-medium" style={{ color: "#4D4632" }}>
                  Atau
                </span>
                <div className="flex-1 h-px" style={{ backgroundColor: "#E5E7EB" }} />
              </div>

              <button
                type="button"
                className="w-full font-semibold text-base border"
                style={{
                  padding: "12px 0",
                  backgroundColor: "#FFFFFF",
                  color: "#3B4AD5",
                  borderColor: "#D1D5DB",
                  borderRadius: 8,
                  gap: 8,
                }}
              >
                Masuk dengan Akun UNAIR
              </button>
            </div>
          </form>
        </div>

        <div className="flex gap-6">
          {["Panduan Pengguna", "Kontak Admin", "Kebijakan Privasi"].map((item) => (
            <Link
              key={item}
              href="#"
              className="text-xs font-medium"
              style={{ color: "#4D4632" }}
            >
              {item}
            </Link>
          ))}
        </div>

        <p className="text-xs" style={{ color: "#4D4632" }}>
          &copy; 2024 FPK UNAIR - EXCELLENCE WITH MORALITY
        </p>
      </div>
    </div>
  )
}
