export default function PengembalianPage() {
  const returns = [
    { name: "Mikroskop Binokuler", borrower: "Ahmad Fauzi", date: "26 Jul 2026", condition: "Baik" },
    { name: "pH Meter Digital", borrower: "Dewi Lestari", date: "25 Jul 2026", condition: "Baik" },
    { name: "Spektrofotometer", borrower: "Budi Santoso", date: "24 Jul 2026", condition: "Perlu Kalibrasi" },
  ]

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Verifikasi Pengembalian</h1>
        <p className="text-gray-500 mt-1">Verifikasi kondisi alat yang dikembalikan</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Alat</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Peminjam</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Tanggal</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Kondisi</th>
              <th className="text-right px-6 py-3 text-sm font-semibold text-gray-600">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {returns.map((item, i) => (
              <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{item.borrower}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{item.date}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    item.condition === "Baik" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"
                  }`}>
                    {item.condition}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button className="px-3 py-1.5 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100">
                    Konfirmasi
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
