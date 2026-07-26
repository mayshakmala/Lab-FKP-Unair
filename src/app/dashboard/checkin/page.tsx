export default function CheckinPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Check-in Harian</h1>
        <p className="text-gray-500 mt-1">Check-in harian penggunaan laboratorium untuk penelitian</p>
      </div>

      <div className="max-w-2xl bg-white rounded-xl border border-gray-200 p-6">
        <form className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Nama Peneliti</label>
            <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Nama lengkap" />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Judul Penelitian</label>
            <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Judul penelitian" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Ruang</label>
              <select className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option>Pilih ruang</option>
                <option>Lab Biologi Dasar</option>
                <option>Lab Kimia</option>
                <option>Lab Komputer</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Durasi (jam)</label>
              <input type="number" min={1} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>

          <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-lg font-semibold text-sm hover:bg-indigo-700 transition-colors">
            Check-in
          </button>
        </form>
      </div>
    </div>
  )
}
