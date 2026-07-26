"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const menuItems = [
  { label: "Dashboard", href: "/dashboard", icon: "📊" },
  { label: "Peminjaman Alat", href: "/dashboard/peminjaman-alat", icon: "🔧" },
  { label: "Booking Ruangan", href: "/dashboard/peminjaman-ruang", icon: "🏠" },
  { label: "Riwayat Pengajuan", href: "/dashboard/riwayat", icon: "📋" },
  { label: "Verifikasi", href: "/dashboard/verifikasi", icon: "✅" },
  { label: "Pengembalian", href: "/dashboard/pengembalian", icon: "🔄" },
  { label: "Bebas Pinjam", href: "/dashboard/bebas-pinjam", icon: "📄" },
  { label: "Check-in", href: "/dashboard/checkin", icon: "📌" },
  { label: "Pantau", href: "/dashboard/pantau", icon: "👁️" },
  { label: "Stok Alat", href: "/dashboard/stok", icon: "📦" },
  { label: "Pengaturan", href: "/dashboard/ubah-password", icon: "⚙️" },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside
      className="w-[280px] h-screen fixed left-0 top-0 overflow-y-auto flex flex-col"
      style={{ backgroundColor: "#F3F3F5" }}
    >
      <div className="p-6 border-b border-[#C6C1AB]/50">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: "#3B4AD5" }}
          >
            <span className="text-white font-bold text-sm">FPK</span>
          </div>
          <div>
            <p className="font-bold text-sm" style={{ color: "#1A1C1C" }}>
              Sistem Lab FPK
            </p>
            <p className="text-xs" style={{ color: "#4D4632" }}>
              FPK Universitas Airlangga
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-4 space-y-0.5">
        {menuItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
              style={{
                backgroundColor: isActive ? "#3B4AD5" : "transparent",
                color: isActive ? "#FFFBFF" : "#4D4632",
              }}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 space-y-0.5 border-t border-[#C6C1AB]/50">
        <Link
          href="#"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold"
          style={{ color: "#6F5A00" }}
        >
          ➕ Ajukan Baru
        </Link>
        <Link
          href="#"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium"
          style={{ color: "#4D4632" }}
        >
          ❓ Bantuan
        </Link>
        <Link
          href="/login"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium"
          style={{ color: "#BA1A1A" }}
        >
          🚪 Logout
        </Link>
      </div>
    </aside>
  )
}
