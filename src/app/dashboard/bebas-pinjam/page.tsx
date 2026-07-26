export default function BebasPinjamPage() {
  const requests = [
    { name: "Ahmad Fauzi", nim: "142110001", date: "26 Jul 2026", status: "Menunggu" },
    { name: "Siti Nurhaliza", nim: "142110002", date: "25 Jul 2026", status: "Disetujui" },
    { name: "Budi Santoso", nim: "142110003", date: "24 Jul 2026", status: "Ditolak" },
  ]

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Pengajuan Surat Bebas Pinjam</h1>
        <p className="text-gray-500 mt-1">Verifikasi surat bebas pinjam mahasiswa</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Nama</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">NIM</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Tanggal</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Status</th>
              <th className="text-right px-6 py-3 text-sm font-semibold text-gray-600">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req, i) => (
              <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{req.name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{req.nim}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{req.date}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    req.status === "Menunggu" ? "bg-amber-50 text-amber-700" :
                    req.status === "Disetujui" ? "bg-green-50 text-green-700" :
                    "bg-red-50 text-red-700"
                  }`}>
                    {req.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button className="px-3 py-1.5 text-xs font-medium bg-green-50 text-green-700 rounded-lg hover:bg-green-100">
                    Setujui
                  </button>
                  <button className="px-3 py-1.5 text-xs font-medium bg-red-50 text-red-700 rounded-lg hover:bg-red-100">
                    Tolak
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
