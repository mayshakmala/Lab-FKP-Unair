"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { Icon, Logo } from "@/components/lab/icons"
import { api, useApi } from "@/lib/client"
import { formatDateTime } from "@/lib/time"
import { initials, menuHref, roleMeta, type Role } from "@/lib/lab"

type Inbox = {
  unread: number
  items: { id: number; title: string; body: string; href: string; readAt: string | null; createdAt: string }[]
}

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
  const profileHref = menuHref(meta.base, "profil")

  const activeMenu =
    meta.menus.find((menu) => menu.section && pathname.startsWith(menu.href)) ??
    meta.menus.find((menu) => menu.href === pathname) ??
    meta.menus[0]
  const pageTitle = pathname === profileHref ? "Profil" : activeMenu?.label ?? meta.label

  const avatar = initials(userName)

  const { data: inbox, reload: reloadInbox } = useApi<Inbox>("/api/notifications")
  const unread = inbox?.unread ?? 0

  // Cek notifikasi baru saat pindah halaman, saat tab dibuka lagi, dan tiap menit
  useEffect(() => {
    reloadInbox()
    const refresh = () => document.visibilityState === "visible" && reloadInbox()
    const timer = setInterval(refresh, 60_000)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [pathname, reloadInbox])

  const toggleNotifications = async () => {
    setNotifications(!notifications)
    if (!notifications && unread) {
      await api("/api/notifications", "POST").catch(() => {})
    } else if (notifications) reloadInbox()
  }

  const handleLogout = () => {
    setConfirmLogout(false)
    signOut({ callbackUrl: "/login" })
  }

  return (
    <div className="shell">
      <aside className={mobile ? "open" : ""}>
        <div className="sidebar-head">
          <Logo />
          <button className="icon-btn mobile-close" onClick={() => setMobile(false)} aria-label="Tutup menu">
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
      {mobile && <div className="scrim" onClick={() => setMobile(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMobile(true)} aria-label="Buka menu">
            <Icon name="menu" />
          </button>
          <div>
            <span className="breadcrumb">{meta.label}</span>
            <h1>{pageTitle}</h1>
          </div>
          <div className="top-actions">
            <button
              className="icon-btn"
              onClick={toggleNotifications}
              aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"}
              aria-expanded={notifications}
            >
              <Icon name="bell" />
              {unread > 0 && <i>{unread > 9 ? "9+" : unread}</i>}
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
            <div className="notification-pop" role="dialog" aria-label="Notifikasi">
              <strong>Notifikasi</strong>
              {inbox?.items.length ? (
                inbox.items.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={item.readAt ? "" : "unread"}
                    onClick={() => setNotifications(false)}
                  >
                    <b>{item.title}</b>
                    <span>{item.body}</span>
                    <time>{formatDateTime(item.createdAt)}</time>
                  </Link>
                ))
              ) : (
                <p>Belum ada notifikasi.</p>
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
              <button className="btn danger solid" onClick={handleLogout}>
                Ya, keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
