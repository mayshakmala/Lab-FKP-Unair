export default function DashboardPage() {
  return (
    <div className="p-8" style={{ backgroundColor: "#F8F9FA" }}>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-2xl font-semibold" style={{ color: "#1A1C1C" }}>
            Selamat Datang, Budi Santoso
          </h1>
          <span
            className="text-xs font-medium px-2 py-0.5 rounded"
            style={{ color: "#004787", backgroundColor: "#E8F0FE" }}
          >
            Mahasiswa FPK
          </span>
        </div>
        <p className="text-sm" style={{ color: "#4D4632" }}>
          Senin, 24 Mei 2024
        </p>
      </div>

      <div
        className="flex items-center justify-between p-4 mb-8 rounded-lg"
        style={{ backgroundColor: "#FEF9E7", border: "1px solid #FDE68A" }}
      >
        <p className="text-sm font-medium" style={{ color: "#6F5A00" }}>
          Jangan lupa lakukan check-in harian untuk penelitian Anda hari ini.
        </p>
        <button
          className="text-xs font-bold px-4 py-2 rounded-lg"
          style={{ color: "#6F5A00", backgroundColor: "#FCD21D" }}
        >
          Check-in Sekarang
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <ServiceCard
          title="Ajukan Peminjaman Alat"
          desc="Pinjam mikroskop, spektrofotometer, atau perlengkapan lab lainnya untuk penelitian."
          linkText="Buat Pengajuan"
          linkColor="#3B4AD5"
          href="/dashboard/peminjaman-alat"
        />
        <ServiceCard
          title="Ajukan Penggunaan Ruang Lab"
          desc="Reservasi ruang laboratorium untuk kegiatan praktikum atau eksperimen mandiri."
          linkText="Pesan Ruangan"
          linkColor="#715C00"
          href="/dashboard/peminjaman-ruang"
        />
        <ServiceCard
          title="Ajukan Surat Bebas Pinjam"
          desc="Kebutuhan administratif untuk yudisium atau kelengkapan administrasi lainnya."
          linkText="Mulai Proses"
          linkColor="#005FB0"
          href="/dashboard/bebas-pinjam"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold" style={{ color: "#1A1C1C" }}>
            Pengajuan Saya
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr style={{ backgroundColor: "#3B4AD5" }}>
              {["NO. SURAT", "JENIS", "RUANG/ALAT", "TANGGAL", "STATUS", "AKSI"].map(
                (h) => (
                  <th
                    key={h}
                    className="text-left px-6 py-3 text-xs font-semibold"
                    style={{ color: "#FFFFFF" }}
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {[
              {
                no: "SURAT/2024/0452",
                jenis: "Peminjaman Alat",
                item: "Centrifuge X-200",
                tgl: "25 Mei 2024",
                status: "Menunggu Verifikasi",
                statusColor: "#715C00",
                statusBg: "#FEF9E7",
              },
              {
                no: "SURAT/2024/0411",
                jenis: "Booking Ruangan",
                item: "Lab Biologi Laut",
                tgl: "22 Mei 2024",
                status: "Disetujui",
                statusColor: "#15803D",
                statusBg: "#F0FDF4",
              },
              {
                no: "SURAT/2024/0398",
                jenis: "Peminjaman Alat",
                item: "Mikroskop Elektron",
                tgl: "18 Mei 2024",
                status: "Ditolak",
                statusColor: "#93000A",
                statusBg: "#FEF2F2",
              },
            ].map((row, i) => (
              <tr key={i} className="border-b border-gray-100">
                <td className="px-6 py-4 text-sm" style={{ color: "#1A1C1C" }}>
                  {row.no}
                </td>
                <td className="px-6 py-4 text-sm" style={{ color: "#1A1C1C" }}>
                  {row.jenis}
                </td>
                <td className="px-6 py-4 text-sm" style={{ color: "#4D4632" }}>
                  {row.item}
                </td>
                <td className="px-6 py-4 text-sm" style={{ color: "#4D4632" }}>
                  {row.tgl}
                </td>
                <td className="px-6 py-4">
                  <span
                    className="text-xs font-medium px-2 py-1 rounded-full"
                    style={{
                      color: row.statusColor,
                      backgroundColor: row.statusBg,
                    }}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <button
                    className="text-xs font-bold"
                    style={{ color: "#3B4AD5" }}
                  >
                    Detail
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div
          className="px-6 py-3 text-xs flex justify-between items-center"
          style={{ color: "#4D4632" }}
        >
          <span>Menampilkan 3 dari 12 pengajuan</span>
          <div className="flex gap-4">
            <button>Previous</button>
            <button>Next</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ServiceCard({
  title,
  desc,
  linkText,
  linkColor,
  href,
}: {
  title: string
  desc: string
  linkText: string
  linkColor: string
  href: string
}) {
  return (
    <a
      href={href}
      className="bg-white rounded-xl border border-gray-200 p-6 block hover:shadow-md transition-shadow"
    >
      <h3 className="text-lg font-semibold mb-2" style={{ color: "#1A1C1C" }}>
        {title}
      </h3>
      <p className="text-sm mb-4" style={{ color: "#4D4632" }}>
        {desc}
      </p>
      <span className="text-xs font-bold" style={{ color: linkColor }}>
        {linkText} →
      </span>
    </a>
  )
}
