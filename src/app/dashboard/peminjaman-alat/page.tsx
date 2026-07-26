export default function PeminjamanAlatPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Form Peminjaman Alat</h1>
        <p className="text-gray-500 mt-1">Ajukan peminjaman alat laboratorium</p>
      </div>

      <div className="max-w-2xl bg-white rounded-xl border border-gray-200 p-6">
        <form className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Nama Alat</label>
            <select className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option>Pilih alat</option>
              <option>Mikroskop Binokuler</option>
              <option>Spektrofotometer</option>
              <option>pH Meter Digital</option>
              <option>Timbangan Analitik</option>
              <option>Autoclave</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Jumlah</label>
            <input type="number" min={1} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Tanggal Pinjam</label>
              <input type="date" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Tanggal Kembali</label>
              <input type="date" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Keperluan</label>
            <textarea rows={3} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Deskripsi keperluan peminjaman" />
          </div>

          <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-lg font-semibold text-sm hover:bg-indigo-700 transition-colors">
            Ajukan Peminjaman
          </button>
        </form>
      </div>
    </div>
  )
}
