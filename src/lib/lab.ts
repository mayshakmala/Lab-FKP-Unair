export type Role =
  | "MAHASISWA"
  | "EKSTERNAL"
  | "DOSEN"
  | "LABORAN"
  | "KASUBAG_SARPRAS"
  | "PENJAGA_LAB"
  | "SATPAM"
  | "WADEK"

export type IconName =
  | "grid"
  | "file"
  | "box"
  | "calendar"
  | "check"
  | "search"
  | "bell"
  | "users"
  | "report"
  | "arrow"
  | "logout"
  | "menu"
  | "clock"
  | "download"
  | "filter"
  | "close"
  | "eye"
  | "eyeOff"
  | "lab"
  | "clipboard"
  | "certificate"
  | "handover"
  | "return"
  | "pen"
  | "print"
  | "alert"
  | "user"
  | "back"

export interface MenuItem {
  label: string
  section: string
  href: string
  icon: IconName
}

const applicantMenus: Omit<MenuItem, "href">[] = [
  { label: "Dashboard", section: "", icon: "grid" },
  { label: "Peminjaman Lab", section: "peminjaman-lab", icon: "lab" },
  { label: "Peminjaman Alat", section: "peminjaman-alat", icon: "box" },
  { label: "Check-in Harian", section: "check-in", icon: "calendar" },
  { label: "Surat Bebas Pinjam", section: "bebas-pinjam", icon: "certificate" },
  { label: "Request Saya", section: "request", icon: "clipboard" },
  { label: "Dokumen", section: "dokumen", icon: "file" },
]

export const roleMeta: Record<
  Role,
  { label: string; base: string; menus: MenuItem[] }
> = {
  MAHASISWA: {
    label: "Mahasiswa",
    base: "/dashboard/mahasiswa",
    menus: applicantMenus.map((m) => ({ ...m, href: menuHref("/dashboard/mahasiswa", m.section) })),
  },
  EKSTERNAL: {
    label: "Eksternal",
    base: "/dashboard/eksternal",
    menus: applicantMenus.map((m) => ({ ...m, href: menuHref("/dashboard/eksternal", m.section) })),
  },
  DOSEN: {
    label: "Dosen",
    base: "/dashboard/dosen",
    menus: [
      { label: "Perlu Persetujuan", section: "", icon: "clipboard", href: "/dashboard/dosen" },
      { label: "Mahasiswa Bimbingan", section: "pemantauan", icon: "users", href: "/dashboard/dosen/pemantauan" },
    ],
  },
  LABORAN: {
    label: "Laboran",
    base: "/dashboard/laboran",
    menus: [
      { label: "Dashboard", section: "", icon: "grid", href: "/dashboard/laboran" },
      { label: "Menunggu Persetujuan", section: "persetujuan", icon: "clipboard", href: "/dashboard/laboran/persetujuan" },
      { label: "Penyerahan Alat", section: "penyerahan", icon: "handover", href: "/dashboard/laboran/penyerahan" },
      { label: "Pengembalian", section: "pengembalian", icon: "return", href: "/dashboard/laboran/pengembalian" },
      { label: "Peminjaman Walk-in", section: "walk-in", icon: "users", href: "/dashboard/laboran/walk-in" },
      { label: "Check-in Penelitian", section: "check-in", icon: "check", href: "/dashboard/laboran/check-in" },
      { label: "Jadwal Ruangan", section: "jadwal", icon: "calendar", href: "/dashboard/laboran/jadwal" },
      { label: "Inventaris", section: "inventaris", icon: "box", href: "/dashboard/laboran/inventaris" },
      { label: "Pemantauan", section: "pemantauan", icon: "eye", href: "/dashboard/laboran/pemantauan" },
      { label: "Laporan", section: "laporan", icon: "report", href: "/dashboard/laboran/laporan" },
    ],
  },
  KASUBAG_SARPRAS: {
    label: "Kasubag Sarpras",
    base: "/dashboard/kasubag-sarpras",
    menus: [
      { label: "Dashboard", section: "", icon: "grid", href: "/dashboard/kasubag-sarpras" },
      { label: "Menunggu Persetujuan", section: "persetujuan", icon: "clipboard", href: "/dashboard/kasubag-sarpras/persetujuan" },
      { label: "Titipan KTM/KTP", section: "titipan", icon: "user", href: "/dashboard/kasubag-sarpras/titipan" },
      { label: "Dosen dan Petugas", section: "akun", icon: "users", href: "/dashboard/kasubag-sarpras/akun" },
      { label: "Riwayat Persetujuan", section: "riwayat", icon: "clock", href: "/dashboard/kasubag-sarpras/riwayat" },
      { label: "Pemantauan", section: "pemantauan", icon: "eye", href: "/dashboard/kasubag-sarpras/pemantauan" },
      { label: "Laporan", section: "laporan", icon: "report", href: "/dashboard/kasubag-sarpras/laporan" },
    ],
  },
  PENJAGA_LAB: {
    label: "Penjaga Lab",
    base: "/dashboard/penjaga-lab",
    menus: [
      { label: "Pengguna Lab Hari Ini", section: "", icon: "users", href: "/dashboard/penjaga-lab" },
      { label: "Riwayat", section: "riwayat", icon: "clock", href: "/dashboard/penjaga-lab/riwayat" },
    ],
  },
  SATPAM: {
    label: "Satpam",
    base: "/dashboard/satpam",
    menus: [
      { label: "Pengguna Lab Malam Ini", section: "", icon: "users", href: "/dashboard/satpam" },
      { label: "Riwayat", section: "riwayat", icon: "clock", href: "/dashboard/satpam/riwayat" },
    ],
  },
  WADEK: {
    label: "Wakil Dekan",
    base: "/dashboard/wadek",
    menus: [
      { label: "Dashboard", section: "", icon: "grid", href: "/dashboard/wadek" },
      { label: "Seluruh Proses", section: "proses", icon: "clipboard", href: "/dashboard/wadek/proses" },
      { label: "Laporan", section: "laporan", icon: "report", href: "/dashboard/wadek/laporan" },
    ],
  },
}

export function menuHref(base: string, section: string) {
  return section ? `${base}/${section}` : base
}

export function initials(name?: string | null) {
  if (!name) return "U"
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export function roleLabel(role?: string | null) {
  if (!role) return "Pengguna"
  return roleMeta[role as Role]?.label ?? role
}

export function roleHome(role?: string | null) {
  if (!role) return "/login"
  return roleMeta[role as Role]?.base ?? "/login"
}
