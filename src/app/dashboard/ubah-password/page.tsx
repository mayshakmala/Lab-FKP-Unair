export default function UbahPasswordPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Ubah Kata Sandi</h1>
        <p className="text-gray-500 mt-1">Perbarui kata sandi akun Anda</p>
      </div>

      <div className="max-w-xl bg-white rounded-xl border border-gray-200 p-6">
        <form className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Kata Sandi Saat Ini</label>
            <input type="password" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Kata Sandi Baru</label>
            <input type="password" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Konfirmasi Kata Sandi Baru</label>
            <input type="password" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-lg font-semibold text-sm hover:bg-indigo-700 transition-colors">
            Simpan Perubahan
          </button>
        </form>
      </div>
    </div>
  )
}
