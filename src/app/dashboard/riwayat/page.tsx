export default function RiwayatPage() {
  const history = [
    { name: "Mikroskop Binokuler", type: "Alat", date: "20-22 Jul 2026", status: "Selesai" },
    { name: "Lab Kimia (R. 201)", type: "Ruang", date: "19 Jul 2026", status: "Selesai" },
    { name: "Spektrofotometer", type: "Alat", date: "15-17 Jul 2026", status: "Selesai" },
    { name: "Lab Biologi Dasar", type: "Ruang", date: "14 Jul 2026", status: "Dibatalkan" },
    { name: "pH Meter Digital", type: "Alat", date: "10-12 Jul 2026", status: "Selesai" },
  ]

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Riwayat Peminjaman</h1>
        <p className="text-gray-500 mt-1">Riwayat peminjaman alat dan ruangan</p>
      </div>

      <div className="flex gap-2 mb-6">
        <button className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg">Semua</button>
        <button className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">Alat</button>
        <button className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50">Ruang</button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Item</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Tipe</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Tanggal</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody>
            {history.map((item, i) => (
              <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{item.type}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{item.date}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    item.status === "Selesai" ? "bg-green-50 text-green-700" :
                    "bg-red-50 text-red-700"
                  }`}>
                    {item.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
