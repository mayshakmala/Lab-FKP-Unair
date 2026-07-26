import Link from "next/link"

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50 px-4">
      <div className="max-w-3xl mx-auto text-center space-y-6">
        <div className="w-20 h-20 mx-auto bg-white rounded-2xl shadow-lg flex items-center justify-center">
          <span className="text-3xl font-bold text-indigo-600">FPK</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900">
          FPK Lab Management
        </h1>
        <p className="text-lg text-gray-600">
          Fakultas Perikanan dan Kelautan Universitas Airlangga
        </p>
        <p className="text-gray-500 max-w-xl mx-auto">
          Sistem manajemen laboratorium terintegrasi untuk peminjaman alat, ruangan,
          dan pengelolaan penelitian di lingkungan FPK UNAIR.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
          <Link
            href="/login"
            className="px-8 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
          >
            Masuk
          </Link>
          <Link
            href="/login"
            className="px-8 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
          >
            Registrasi
          </Link>
        </div>
        <div className="flex gap-6 justify-center pt-8 text-sm text-gray-500">
          <Link href="#" className="hover:text-indigo-600">Panduan Pengguna</Link>
          <Link href="#" className="hover:text-indigo-600">Kontak Admin</Link>
          <Link href="#" className="hover:text-indigo-600">Kebijakan Privasi</Link>
        </div>
      </div>
      <div className="mt-12 text-xs text-gray-400">
        &copy; 2024 FPK UNAIR - EXCELLENCE WITH MORALITY
      </div>
    </div>
  )
}
