// Aturan alur yang dipakai bersama oleh server dan client.
import type { Role } from "@/lib/lab"

export type Kind = "ruang" | "alat" | "surat"

export const LAB_CLOSE = "17:00" // setelah jam ini pengawasan pindah ke Satpam
export const CHECKIN_CLOSE = "09:00" // batas check-in penelitian
export const LOAN_LEAD_DAYS = 3 // peminjaman alat diajukan paling lambat H-3

export const kindLabel: Record<Kind, string> = {
  ruang: "Peminjaman lab",
  alat: "Peminjaman alat",
  surat: "Surat bebas pinjam",
}

export type Tone = "wait" | "ok" | "active" | "done" | "bad" | "off"

export const statusMeta: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: "Menunggu petugas lab", tone: "wait" },
  PENDING_DOSEN: { label: "Menunggu dosen", tone: "wait" },
  PENDING_LABORAN: { label: "Menunggu Laboran", tone: "wait" },
  PENDING_KASUBAG: { label: "Menunggu Kasubag", tone: "wait" },
  DISETUJUI: { label: "Disetujui", tone: "ok" },
  DIGUNAKAN: { label: "Sedang digunakan", tone: "active" },
  SELESAI: { label: "Selesai", tone: "done" },
  BELUM_LENGKAP: { label: "Belum lengkap", tone: "bad" },
  DITOLAK: { label: "Ditolak", tone: "bad" },
  DIBATALKAN: { label: "Dibatalkan", tone: "off" },
  KEDALUWARSA: { label: "Kedaluwarsa", tone: "off" },
  TERLAMBAT: { label: "Terlambat kembali", tone: "bad" },
}

export const statusOptions: Record<Kind, string[]> = {
  ruang: ["PENDING_DOSEN", "PENDING_LABORAN", "PENDING_KASUBAG", "DISETUJUI", "SELESAI", "DITOLAK", "DIBATALKAN", "KEDALUWARSA"],
  alat: ["PENDING_DOSEN", "PENDING_LABORAN", "PENDING_KASUBAG", "DISETUJUI", "DIGUNAKAN", "BELUM_LENGKAP", "SELESAI", "DITOLAK", "DIBATALKAN", "KEDALUWARSA"],
  surat: ["PENDING", "PENDING_KASUBAG", "DISETUJUI", "DITOLAK"],
}

export const conditionLabel: Record<string, string> = {
  BAIK: "Baik",
  RUSAK: "Rusak",
  HILANG: "Hilang",
  PERAWATAN: "Perawatan",
}

const steps: Record<string, string> = {
  PEMOHON: "Pemohon",
  DOSEN: "Dosen Pembimbing/Pengajar",
  LABORAN: "Laboran",
  KASUBAG: "Kasubag Sarpras",
  SERAH: "Penyerahan, Petugas Lab",
  KEMBALI_PEMOHON: "Selesai, Pengguna",
  KEMBALI: "Selesai, Petugas Lab",
  WADEK: "Wakil Dekan",
}

// Surat bebas pinjam ditandatangani petugas setiap lab, langkahnya LAB-<id lab>
export const stepLabel = (step: string) => steps[step] ?? "Petugas Lab"

export type TrackNode = {
  label: string
  note: string
  at: string | null
  state: "done" | "now" | "todo" | "fail"
}

export type Action =
  | "approve"
  | "reject"
  | "cancel"
  | "enter"
  | "exit"
  | "handover"
  | "return"
  | "resolve"
  | "checkin"
  | "finish"
  | "takecard"
  | "givecard"

export type Person = { name: string; identity: string; idCardFile: string | null }

export type SignatureDto = {
  step: string
  label: string
  name: string
  identity: string
  signedAt: string
  strokes: string
  valid: boolean
}

export type RequestDto = {
  kind: Kind
  id: number
  number: string
  status: string // termasuk TERLAMBAT, yang dihitung dari jadwal
  title: string
  schedule: string | null
  startAt: string | null
  endAt: string | null
  createdAt: string
  purpose: string
  applicant: Person & {
    email: string | null
    phone: string | null
    institution: string | null
    studyProgram: string | null
    address: string | null
  }
  dosen: string | null
  track: TrackNode[]
  rejectReason: string | null
  members: Person[]
  actions: Action[]
  documentHref: string | null
  signatures?: SignatureDto[]
  // Pengajuan lain yang dikirim bersamaan
  related?: { kind: Kind; id: number; number: string; status: string }[]
  // Peminjaman lab
  lab?: { id: number; code: string; name: string }
  isResearch?: boolean // penelitian/praktikum, memakai formulir 014
  isAfterHours?: boolean
  activity?: string | null
  visits?: { type: string; at: string; staff: string; note: string | null }[]
  // Peminjaman alat
  loanType?: string
  isWalkIn?: boolean
  idCardHeld?: boolean
  idCardNote?: string | null
  issueNote?: string | null
  resolvedNote?: string | null
  items?: {
    equipmentId: number
    name: string
    quantity: number
    units: { id: number; unitId: number; code: string; conditionReturn: string | null }[]
  }[]
  checkInToday?: { at: string; unitIds: number[] } | null
  checkInCount?: number
  // Surat
  labSigns?: { lab: string; officer: string | null; signed: boolean; mine: boolean }[]
  note?: string | null
}

export const isApplicant = (role: Role | string) =>
  role === "MAHASISWA" || role === "EKSTERNAL"

export const requestKey = (item: { kind: Kind; id: number }) =>
  `${item.kind}-${item.id}`

// Tanda tangan disimpan sebagai path SVG pada kanvas 400 x 150
export const SIGNATURE_BOX = { width: 400, height: 150 }
export const signaturePattern = /^(M\d{1,3} \d{1,3}(L\d{1,3} \d{1,3})+)+$/
