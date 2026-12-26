import Link from "next/link"

export default function NotFound() {
  return (
    <main className="auth-simple">
      <h1>Halaman tidak ditemukan</h1>
      <p>Alamatnya mungkin salah, atau Anda tidak punya akses ke halaman ini.</p>
      <Link href="/dashboard" className="btn">
        Kembali ke dashboard
      </Link>
    </main>
  )
}
