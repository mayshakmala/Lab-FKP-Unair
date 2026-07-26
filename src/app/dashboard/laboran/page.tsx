export default function DashboardLaboranPage() {
  return (
    <div className="p-8" style={{ backgroundColor: "#F8F9FA" }}>
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold" style={{ color: "#1A1C1C" }}>Statistik Harian</h1>
            <p className="text-sm mt-1" style={{ color: "#4D4632" }}>
              Selamat datang kembali. Berikut adalah ringkasan operasional laboratorium hari ini.
            </p>
          </div>
          <span className="text-base" style={{ color: "#4D4632" }}>14 Oktober 2024</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard
          label="TOTAL PEMINJAMAN HARI INI"
          value="42"
          badge="+12%"
          badgeColor="#16A34A"
        />
        <StatCard
          label="ALAT DIPINJAM"
          value="128"
          badge="Aktif"
          badgeColor="#4D4632"
        />
        <StatCard
          label="ALAT RUSAK/HILANG"
          value="3"
          badge="Mendesak"
          badgeColor="#BA1A1A"
        />
        <StatCard
          label="RUANG AKTIF DIGUNAKAN"
          value="8"
          badge="8/10"
          badgeColor="#4D4632"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-semibold" style={{ color: "#1A1C1C" }}>Peminjaman Hari Ini</h2>
            <div className="flex gap-2">
              <button className="text-sm px-4 py-1.5 border border-gray-200 rounded-lg" style={{ color: "#1A1C1C" }}>Filter</button>
              <button className="text-sm px-4 py-1.5 border border-gray-200 rounded-lg" style={{ color: "#1A1C1C" }}>Export</button>
            </div>
          </div>
          <table className="w-full">
            <thead>
              <tr style={{ backgroundColor: "#3B4AD5" }}>
                {["No. Surat", "Nama Pemohon", "Ruang / Alat", "Jam", "Status", "Aksi"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-bold" style={{ color: "#FFFFFF" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { no: "#INV-2024001", name: "Andi Wijaya", nim: "142111133100", item: "Mikroskop Binokuler (3 unit)", time: "08:00 - 12:00", status: "Approved", statusColor: "#166534", statusBg: "#F0FDF4" },
                { no: "#INV-2024002", name: "Siti Aminah", nim: "142111133105", item: "Lab Manajemen Kesehatan Ikan", time: "09:30 - 15:00", status: "Pending", statusColor: "#854D0E", statusBg: "#FEF9E7" },
                { no: "#INV-2024003", name: "Rizky Ramadhan", nim: "142111133120", item: "pH Meter Digital, DO Meter", time: "13:00 - 17:00", status: "In Use", statusColor: "#1E40AF", statusBg: "#E8F0FE" },
                { no: "#INV-2024004", name: "Dewi Sartika", nim: "142111133144", item: "Sentrifugasi High Speed", time: "10:00 - 11:30", status: "Completed", statusColor: "#1F2937", statusBg: "#F3F4F6" },
                { no: "#INV-2024005", name: "Eko Prasetyo", nim: "142111133201", item: "Lab Nutrisi Ikan", time: "08:00 - 16:00", status: "Rejected", statusColor: "#991B1B", statusBg: "#FEF2F2" },
              ].map((row, i) => (
                <tr key={i} className="border-b border-gray-100">
                  <td className="px-4 py-4">
                    <span className="text-base font-bold" style={{ color: "#3B4AD5" }}>{row.no}</span>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-base font-semibold" style={{ color: "#1A1C1C" }}>{row.name}</p>
                    <p className="text-xs" style={{ color: "#4D4632" }}>NIM: {row.nim}</p>
                  </td>
                  <td className="px-4 py-4 text-base" style={{ color: "#1A1C1C" }}>{row.item}</td>
                  <td className="px-4 py-4 text-base" style={{ color: "#4D4632" }}>{row.time}</td>
                  <td className="px-4 py-4">
                    <span className="text-xs font-medium px-2 py-1 rounded-full" style={{ color: row.statusColor, backgroundColor: row.statusBg }}>{row.status}</span>
                  </td>
                  <td className="px-4 py-4">
                    <button className="text-xs font-bold" style={{ color: "#3B4AD5" }}>Review</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3 text-sm" style={{ color: "#4D4632" }}>
            Menampilkan 5 dari 42 data
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4" style={{ color: "#1A1C1C" }}>Aktivitas Terkini</h2>
            <div className="space-y-4">
              {[
                { title: "Peminjaman Disetujui", time: "2 Menit yang lalu", desc: "Andi Wijaya untuk peminjaman Mikroskop Binokuler (3 unit)." },
                { title: "Laporan Kerusakan", time: "15 Menit yang lalu", desc: "Satu unit pH Meter Digital dilaporkan tidak berfungsi oleh Kelompok 3." },
                { title: "Pengajuan Baru", time: "45 Menit yang lalu", desc: "Siti Aminah mengajukan booking Ruang Lab Manajemen Kesehatan Ikan." },
              ].map((a, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between">
                    <p className="text-base font-bold" style={{ color: "#1A1C1C" }}>{a.title}</p>
                    <span className="text-xs" style={{ color: "#4D4632" }}>{a.time}</span>
                  </div>
                  <p className="text-sm mt-1" style={{ color: "#4D4632" }}>{a.desc}</p>
                </div>
              ))}
            </div>
            <button className="text-sm font-bold mt-4" style={{ color: "#3B4AD5" }}>Lihat Semua Aktivitas →</button>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4" style={{ color: "#1A1C1C" }}>Kapasitas Lab</h2>
            <div className="space-y-3">
              {[
                { name: "Lab Budidaya", pct: "85%" },
                { name: "Lab Nutrisi", pct: "40%" },
                { name: "Lab Patologi", pct: "95%" },
                { name: "Lab Oseanografi", pct: "20%" },
              ].map((lab, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-base" style={{ color: "#4D4632" }}>{lab.name}</span>
                  <span className="text-base font-bold" style={{ color: "#1A1C1C" }}>{lab.pct}</span>
                </div>
              ))}
            </div>
            <p className="text-xs mt-4" style={{ color: "#4D4632" }}>
              Laboratorium Patologi hampir mencapai kapasitas maksimal. Mohon tinjau jadwal booking berikutnya.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, badge, badgeColor }: { label: string; value: string; badge: string; badgeColor: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-medium" style={{ color: "#4D4632" }}>{label}</p>
        <span className="text-xs font-bold" style={{ color: badgeColor }}>{badge}</span>
      </div>
      <p className="text-3xl font-bold" style={{ color: "#1A1C1C" }}>{value}</p>
    </div>
  )
}
