"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { Icon, Logo } from "@/components/lab/icons"
import { initials, menuHref, roleMeta, type Role } from "@/lib/lab"

interface DashboardLayoutProps {
  children: React.ReactNode
  role: Role
  userName?: string | null
  userEmail?: string | null
}

export default function DashboardLayout({
  children,
  role,
  userName,
  userEmail,
}: DashboardLayoutProps) {
  const pathname = usePathname()
  const [mobile, setMobile] = useState(false)
  const [notifications, setNotifications] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const meta = roleMeta[role]
  const isApplicant = role === "MAHASISWA" || role === "EKSTERNAL"
  const profileHref = menuHref(meta.base, "profil")

  const activeMenu =
    meta.menus.find((menu) => menu.section && pathname.startsWith(menu.href)) ??
    meta.menus.find((menu) => menu.href === pathname) ??
    meta.menus[0]
  const pageTitle = pathname === profileHref ? "Profil" : activeMenu?.label ?? meta.label

  const avatar = initials(userName)

  const handleLogout = () => {
    setConfirmLogout(false)
    signOut({ callbackUrl: "/login" })
  }

  return (
    <div className="shell">
      <aside className={mobile ? "open" : ""}>
        <div className="sidebar-head">
          <Logo compact />
          <button className="mobile-close" onClick={() => setMobile(false)}>
            <Icon name="close" />
          </button>
        </div>
        <nav>
          {meta.menus.map((menu) => (
            <Link
              key={menu.href}
              href={menu.href}
              className={activeMenu?.href === menu.href ? "active" : ""}
              onClick={() => setMobile(false)}
            >
              <Icon name={menu.icon} />
              {menu.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-user">
          <Link
            href={profileHref}
            className="sidebar-profile"
            onClick={() => setMobile(false)}
            aria-label="Buka profil"
          >
            <div className="avatar">{avatar}</div>
            <div>
              <strong>{userName || "Pengguna"}</strong>
              <span>{userEmail || meta.label}</span>
            </div>
          </Link>
          <button
            onClick={() => setConfirmLogout(true)}
            aria-label="Keluar"
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setMobile(true)}>
            <Icon name="menu" />
          </button>
          <div>
            <span className="breadcrumb">Sistem Laboratorium FPK</span>
            <h1>{pageTitle}</h1>
          </div>
          <div className="top-actions">
            <button
              className="icon-btn"
              onClick={() => setNotifications(!notifications)}
              aria-label="Notifikasi"
            >
              <Icon name="bell" />
              {!isApplicant && <i />}
            </button>
            <Link
              href={profileHref}
              className="avatar"
              aria-label="Buka profil"
              title="Buka profil"
            >
              {avatar}
            </Link>
          </div>
          {notifications && (
            <div className="notification-pop">
              <strong>Notifikasi</strong>
              {isApplicant ? (
                <div>
                  <p>
                    <b>Belum ada notifikasi</b>
                    <span>
                      Pembaruan request Anda akan tampil di sini.
                    </span>
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <i className="dot green" />
                    <p>
                      <b>Peminjaman lab disetujui</b>
                      <span>USE/FPK/2026/10/0001 · 12 menit lalu</span>
                    </p>
                  </div>
                  <div>
                    <i className="dot amber" />
                    <p>
                      <b>Check-in penelitian jatuh tempo</b>
                      <span>Konfirmasi barang hari ini sebelum pukul 09.00</span>
                    </p>
                  </div>
                </>
              )}
            </div>
          )}
        </header>
        <main className="content">{children}</main>
      </div>
      {confirmLogout && (
        <div
          className="modal-overlay"
          onClick={() => setConfirmLogout(false)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon">
              <Icon name="logout" size={22} />
            </div>
            <h3 id="logout-title">Keluar dari akun?</h3>
            <p>
              Anda perlu masuk kembali untuk mengakses layanan laboratorium.
            </p>
            <div className="modal-actions">
              <button
                className="btn secondary"
                onClick={() => setConfirmLogout(false)}
              >
                Batal
              </button>
              <button className="btn danger" onClick={handleLogout}>
                Ya, keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
