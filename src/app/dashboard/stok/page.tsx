export default function StokAlatPage() {
  const equipment = [
    { name: "Mikroskop Binokuler", stock: 12, used: 3, category: "Optik" },
    { name: "Spektrofotometer", stock: 4, used: 1, category: "Analitik" },
    { name: "pH Meter Digital", stock: 8, used: 2, category: "Pengukuran" },
    { name: "Timbangan Analitik", stock: 6, used: 0, category: "Analitik" },
    { name: "Autoclave", stock: 3, used: 1, category: "Sterilisasi" },
    { name: "Centrifuge", stock: 5, used: 2, category: "Analitik" },
    { name: "Water Bath", stock: 4, used: 0, category: "Laboratorium" },
    { name: "Oven", stock: 3, used: 1, category: "Laboratorium" },
  ]

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Kelola Stok Alat</h1>
        <p className="text-gray-500 mt-1">Manajemen inventaris alat laboratorium</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Nama Alat</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">Kategori</th>
              <th className="text-center px-6 py-3 text-sm font-semibold text-gray-600">Stok</th>
              <th className="text-center px-6 py-3 text-sm font-semibold text-gray-600">Dipinjam</th>
              <th className="text-center px-6 py-3 text-sm font-semibold text-gray-600">Tersedia</th>
              <th className="text-right px-6 py-3 text-sm font-semibold text-gray-600">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {equipment.map((item, i) => (
              <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{item.category}</td>
                <td className="px-6 py-4 text-sm text-center text-gray-900">{item.stock}</td>
                <td className="px-6 py-4 text-sm text-center text-amber-600">{item.used}</td>
                <td className="px-6 py-4 text-sm text-center">
                  <span className={`font-medium ${item.stock - item.used > 0 ? "text-green-600" : "text-red-600"}`}>
                    {item.stock - item.used}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button className="px-3 py-1.5 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100">
                    Edit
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
