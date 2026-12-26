export type Role =
  | "MAHASISWA"
  | "EKSTERNAL"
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
  LABORAN: {
    label: "Laboran",
    base: "/dashboard/laboran",
    menus: [
      { label: "Dashboard", section: "", icon: "grid", href: "/dashboard/laboran" },
      { label: "Menunggu Persetujuan", section: "persetujuan", icon: "file", href: "/dashboard/laboran/persetujuan" },
      { label: "Pemantauan Peminjaman", section: "pemantauan", icon: "box", href: "/dashboard/laboran/pemantauan" },
      { label: "Jadwal Ruangan", section: "jadwal", icon: "calendar", href: "/dashboard/laboran/jadwal" },
      { label: "Peminjaman Walk-in", section: "walk-in", icon: "box", href: "/dashboard/laboran/walk-in" },
      { label: "Pengembalian", section: "pengembalian", icon: "box", href: "/dashboard/laboran/pengembalian" },
      { label: "Inventaris", section: "inventaris", icon: "box", href: "/dashboard/laboran/inventaris" },
      { label: "Check-in Penelitian", section: "check-in", icon: "calendar", href: "/dashboard/laboran/check-in" },
      { label: "Laporan / Riwayat", section: "laporan", icon: "report", href: "/dashboard/laboran/laporan" },
    ],
  },
  KASUBAG_SARPRAS: {
    label: "Kasubag Sarpras",
    base: "/dashboard/kasubag-sarpras",
    menus: [
      { label: "Dashboard", section: "", icon: "grid", href: "/dashboard/kasubag-sarpras" },
      { label: "Menunggu Persetujuan", section: "persetujuan", icon: "file", href: "/dashboard/kasubag-sarpras/persetujuan" },
      { label: "Riwayat Persetujuan", section: "riwayat", icon: "file", href: "/dashboard/kasubag-sarpras/riwayat" },
    ],
  },
  PENJAGA_LAB: {
    label: "Penjaga Lab",
    base: "/dashboard/penjaga-lab",
    menus: [
      { label: "Pengguna Lab Hari Ini", section: "", icon: "users", href: "/dashboard/penjaga-lab" },
      { label: "Riwayat", section: "riwayat", icon: "file", href: "/dashboard/penjaga-lab/riwayat" },
    ],
  },
  SATPAM: {
    label: "Satpam",
    base: "/dashboard/satpam",
    menus: [
      { label: "Pengguna Lab Malam Ini", section: "", icon: "users", href: "/dashboard/satpam" },
      { label: "Riwayat", section: "riwayat", icon: "file", href: "/dashboard/satpam/riwayat" },
    ],
  },
  WADEK: {
    label: "Wakil Dekan",
    base: "/dashboard/wadek",
    menus: [
      { label: "Dashboard", section: "", icon: "grid", href: "/dashboard/wadek" },
      { label: "Seluruh Proses", section: "proses", icon: "file", href: "/dashboard/wadek/proses" },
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

export const requests = [
  {
    no: "USE/FPK/2026/10/0001",
    type: "Penggunaan ruang",
    date: "12 Oktober 2026",
    status: "Disetujui",
  },
  {
    no: "LOAN/FPK/2026/10/0008",
    type: "Peminjaman penelitian",
    date: "14 Oktober–14 Desember 2026",
    status: "Sedang Digunakan",
  },
  {
    no: "LOAN/FPK/2026/10/0014",
    type: "Peminjaman harian",
    date: "18 Oktober 2026",
    status: "Pending",
  },
  {
    no: "USE/FPK/2026/09/0089",
    type: "Penggunaan ruang",
    date: "28 September 2026",
    status: "Selesai",
  },
]

export const equipment = [
  {
    name: "Mikroskop Binokuler",
    cat: "Peralatan optik",
    stock: "8 / 3 / 5",
    photo:
      "https://images.unsplash.com/photo-1602052577122-f73b9710adba?auto=format&fit=crop&w=700&q=80",
  },
  {
    name: "Gelas Beker 500 ml",
    cat: "Peralatan gelas",
    stock: "24 / 8 / 16",
    photo:
      "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=700&q=80",
  },
  {
    name: "Timbangan Analitik",
    cat: "Pengukuran",
    stock: "4 / 3 / 1",
    photo:
      "https://images.unsplash.com/photo-1581093458791-9d42e3cbd0e0?auto=format&fit=crop&w=700&q=80",
  },
  {
    name: "pH Meter Digital",
    cat: "Pengukuran",
    stock: "10 / 4 / 6",
    photo:
      "https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=700&q=80",
  },
  {
    name: "Serok Ikan",
    cat: "Budidaya Perairan",
    stock: "12 / 12 / 0",
    photo:
      "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=700&q=80",
  },
]

export const labList = [
  "Laboratorium Pendidikan Bioteknologi (A-106)",
  "Laboratorium Nutrisi (B-101)",
  "Laboratorium Pakan Alami (B-102)",
  "Laboratorium Anatomi dan Budidaya (B-103)",
  "Laboratorium Pengolahan Ikan (B-202)",
  "Laboratorium Kimia dan Analisis (B-205)",
  "Laboratorium Mikrobiologi (C-401)",
]
