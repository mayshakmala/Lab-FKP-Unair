"use client"

import { useState } from "react"

export default function RegistrasiPage() {
  const [role, setRole] = useState<"MAHASISWA" | "EKSTERNAL">("MAHASISWA")

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Registrasi</h1>
        <p className="text-gray-500 mt-1">Daftar akun baru {role === "MAHASISWA" ? "mahasiswa" : "eksternal"}</p>
      </div>

      <div className="max-w-2xl bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex bg-gray-100 rounded-lg p-1 mb-6 w-fit">
          <button
            onClick={() => setRole("MAHASISWA")}
            className={`px-6 py-2 text-sm font-medium rounded-md transition-all ${
              role === "MAHASISWA" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"
            }`}
          >
            Mahasiswa
          </button>
          <button
            onClick={() => setRole("EKSTERNAL")}
            className={`px-6 py-2 text-sm font-medium rounded-md transition-all ${
              role === "EKSTERNAL" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"
            }`}
          >
            Eksternal
          </button>
        </div>

        <form className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">{role === "MAHASISWA" ? "NIM" : "NIP"}</label>
              <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Nama Lengkap</label>
              <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Email</label>
            <input type="email" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Kata Sandi</label>
              <input type="password" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Konfirmasi Kata Sandi</label>
              <input type="password" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>

          <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-lg font-semibold text-sm hover:bg-indigo-700 transition-colors">
            Daftar
          </button>
        </form>
      </div>
    </div>
  )
}
