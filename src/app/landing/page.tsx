import Link from "next/link"

export default function LandingPublikPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Top bar */}
      <div className="text-xs font-medium px-6 py-2 flex items-center justify-end gap-4" style={{ backgroundColor: "#1A1C1C", color: "#FFFFFF" }}>
        <span>info@fpk.unair.ac.id</span>
        <span>(031) 5911451</span>
        <span className="opacity-50">|</span>
        <span>Portal Akademik</span>
        <span className="opacity-50">|</span>
        <span>Digital Library</span>
      </div>

      {/* Navbar */}
      <header className="border-b border-gray-100" style={{ backgroundColor: "#FFFFFF" }}>
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: "#3B4AD5" }}>
              <span className="text-white font-bold text-sm">FPK</span>
            </div>
            <span className="font-bold text-xl" style={{ color: "#3B4AD5" }}>Sistem Lab FPK UNAIR</span>
          </div>
          <nav className="flex items-center gap-8">
            <Link href="/landing" className="text-sm font-bold" style={{ color: "#715C00" }}>Beranda</Link>
            <Link href="#" className="text-sm font-semibold" style={{ color: "#4D4632" }}>Layanan</Link>
            <Link href="#" className="text-sm font-semibold" style={{ color: "#4D4632" }}>Cara Pengajuan</Link>
            <Link href="#" className="text-sm font-semibold" style={{ color: "#4D4632" }}>Kontak</Link>
            <Link href="/login" className="text-sm font-bold px-5 py-2.5 rounded-lg" style={{ backgroundColor: "#3B4AD5", color: "#FFFFFF" }}>
              Login / Daftar
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden" style={{ backgroundColor: "#1A1C1C" }}>
        <div className="max-w-6xl mx-auto px-4 py-20 text-center relative z-10">
          <span className="text-xs font-medium tracking-wider" style={{ color: "#FFFFFF", opacity: 0.8 }}>
            TERINTEGRASI & TERVERIFIKASI
          </span>
          <h1 className="text-5xl font-bold mt-4 mb-6" style={{ color: "#FFFFFF" }}>
            Ajukan Peminjaman Alat &<br />Ruang Lab — Cepat,<br />Transparan, Tanpa Antre
          </h1>
          <p className="text-base max-w-2xl mx-auto mb-8" style={{ color: "#FFFFFF", opacity: 0.8 }}>
            Sistem manajemen laboratorium terpusat untuk memfasilitasi riset dan
            praktikum di lingkungan Fakultas Perikanan dan Kelautan Universitas Airlangga.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/login" className="text-base font-bold px-8 py-3.5 rounded-lg" style={{ backgroundColor: "#FCD21D", color: "#6F5A00" }}>
              Ajukan Sekarang
            </Link>
            <Link href="#" className="text-base font-bold px-8 py-3.5 rounded-lg border" style={{ borderColor: "#FFFFFF", color: "#FFFFFF" }}>
              Lihat Cara Kerja
            </Link>
          </div>
          <div className="flex justify-center gap-8 mt-12">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#3B4AD5" }} />
              <span className="text-xs" style={{ color: "#FFFFFF" }}>Akses Terjamin</span>
            </div>
            <span className="text-xs font-medium" style={{ color: "#4D4632" }}>50+ Laboratorium Aktif</span>
          </div>
        </div>
      </section>

      {/* Kenapa Pakai */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-center mb-16" style={{ color: "#1A1C1C" }}>Kenapa Pakai Sistem Ini</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-xl border border-gray-200" style={{ backgroundColor: "#FFFFFF" }}>
            <h3 className="text-xl font-semibold mb-3" style={{ color: "#3B4AD5" }}>Pengajuan Online</h3>
            <p className="text-sm" style={{ color: "#4D4632" }}>
              Proses pengisian formulir peminjaman secara digital yang dapat diakses kapan saja dan di mana saja tanpa perlu berkas fisik.
            </p>
          </div>
          <div className="p-6 rounded-xl" style={{ backgroundColor: "#E8F4FD" }}>
            <h3 className="text-xl font-semibold mb-3" style={{ color: "#005DAD" }}>Verifikasi Transparan</h3>
            <p className="text-sm" style={{ color: "#005DAD" }}>
              Pantau status pengajuan Anda secara real-time dari tingkat laboran hingga divalidasi oleh kepala laboratorium.
            </p>
          </div>
          <div className="p-6 rounded-xl" style={{ backgroundColor: "#1A1C1C" }}>
            <h3 className="text-xl font-semibold mb-3" style={{ color: "#FFFFFF" }}>Riwayat & Bukti Digital</h3>
            <p className="text-sm" style={{ color: "#FFFFFF" }}>
              Simpan semua arsip peminjaman Anda dalam satu dashboard terpadu dan unduh sertifikat bebas pinjam secara otomatis.
            </p>
          </div>
        </div>
      </section>

      {/* Layanan */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-2" style={{ color: "#1A1C1C" }}>Layanan yang Tersedia</h2>
          <p className="text-base" style={{ color: "#4D4632" }}>Pilih jenis layanan administrasi yang Anda butuhkan</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "Peminjaman Alat",
              desc: "Akses ratusan instrumen analitik untuk penelitian mikrobiologi, kimia air, dan genetika ikan.",
              link: "Ajukan Peminjaman",
              bg: "#3B4AD5",
            },
            {
              title: "Booking Ruang Lab",
              desc: "Pesan jadwal penggunaan workstation atau ruang laboratorium basah/kering untuk praktikum terbimbing.",
              link: "Cek Ketersediaan",
              bg: "#005FB0",
            },
            {
              title: "Bebas Pinjam Lab",
              desc: "Layanan verifikasi kelengkapan pengembalian alat untuk syarat kelulusan mahasiswa FPK UNAIR.",
              link: "Cetak Sertifikat",
              bg: "#1A1C1C",
            },
          ].map((svc, i) => (
            <div key={i} className="rounded-xl overflow-hidden border border-gray-200">
              <div className="p-6" style={{ backgroundColor: svc.bg }}>
                <h3 className="text-xl font-bold" style={{ color: "#FFFFFF" }}>{svc.title}</h3>
              </div>
              <div className="p-6 bg-white">
                <p className="text-sm mb-4" style={{ color: "#4D4632" }}>{svc.desc}</p>
                <Link href="#" className="text-base font-bold" style={{ color: "#3B4AD5" }}>
                  {svc.link} →
                </Link>
              </div>
            </div>
          ))}
        </div>
        <div className="text-center mt-8">
          <Link href="#" className="text-base font-bold" style={{ color: "#3B4AD5" }}>
            Lihat Semua Layanan →
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-bold mb-4" style={{ color: "#1A1C1C" }}>
          Mendukung Riset Unggulan di Bidang Perikanan dan Kelautan
        </h2>
        <p className="text-base max-w-3xl mx-auto mb-12" style={{ color: "#4D4632" }}>
          Fakultas Perikanan dan Kelautan Universitas Airlangga berkomitmen untuk terus
          meningkatkan kualitas layanan fasilitas riset melalui digitalisasi.
        </p>
        <div className="flex justify-center gap-16">
          <div>
            <p className="text-4xl font-extrabold" style={{ color: "#3B4AD5" }}>500+</p>
            <p className="text-xs font-bold mt-1" style={{ color: "#4D4632" }}>PENGAJUAN / SEMESTER</p>
          </div>
          <div>
            <p className="text-4xl font-extrabold" style={{ color: "#3B4AD5" }}>4.8/5</p>
            <p className="text-xs font-bold mt-1" style={{ color: "#4D4632" }}>KEPUASAN PENGGUNA</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ backgroundColor: "#1A1C1C" }}>
        <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-xl font-semibold mb-3" style={{ color: "#FFFFFF" }}>Sistem Lab FPK UNAIR</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#FFFFFF" }}>
              Fakultas Perikanan dan Kelautan Universitas Airlangga. Mencetak pakar maritim dan perikanan yang unggul, kreatif, dan mandiri berbasis nilai moral agama.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-bold mb-4" style={{ color: "#FFFFFF" }}>Navigasi Cepat</h3>
            <ul className="space-y-2 text-sm" style={{ color: "#FFFFFF" }}>
              {["Beranda", "Layanan Peminjaman", "Cara Pengajuan", "Kontak Kami", "Kebijakan Privasi"].map((item) => (
                <li key={item}><Link href="#" className="hover:underline">{item}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-bold mb-4" style={{ color: "#FFFFFF" }}>Kontak Kami</h3>
            <p className="text-sm leading-relaxed" style={{ color: "#FFFFFF" }}>
              Kampus C UNAIR, Mulyorejo, Surabaya, Jawa Timur 60115<br />
              (031) 5911451<br />
              info@fpk.unair.ac.id
            </p>
          </div>
        </div>
        <div className="border-t border-white/20 py-4 text-center text-xs font-medium" style={{ color: "#FFFFFF" }}>
          &copy; 2024 Fakultas Perikanan dan Kelautan Universitas Airlangga. All Rights Reserved.
        </div>
      </footer>
    </div>
  )
}
