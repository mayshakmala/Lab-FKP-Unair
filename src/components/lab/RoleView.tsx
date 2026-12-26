"use client"

import { useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { RequestList } from "@/components/lab/request-list"
import { EmptyState, PageHead, Skeleton } from "@/components/lab/ui"
import { menuHref, roleMeta, type Role } from "@/lib/lab"

type Go = (section: string) => void
type GoProps = { go: Go }

// Halaman dimuat hanya saat dibuka, supaya tiap peran tidak mengunduh semuanya.
const loading = () => <Skeleton rows={5} />
const dash = () => import("@/components/lab/dashboards")
const forms = () => import("@/components/lab/forms")
const views = () => import("@/components/lab/views")

const ApplicantDashboard = dynamic<GoProps>(() => dash().then((m) => m.ApplicantDashboard), { loading })
const LaboranDashboard = dynamic<GoProps>(() => dash().then((m) => m.LaboranDashboard), { loading })
const KasubagDashboard = dynamic<GoProps>(() => dash().then((m) => m.KasubagDashboard), { loading })
const ViceDashboard = dynamic<GoProps>(() => dash().then((m) => m.ViceDashboard), { loading })
const DosenDashboard = dynamic<GoProps>(() => dash().then((m) => m.DosenDashboard), { loading })
const RoomForm = dynamic<GoProps>(() => forms().then((m) => m.RoomForm), { loading })
const LoanForm = dynamic<GoProps>(() => forms().then((m) => m.LoanForm), { loading })
const WalkInForm = dynamic<GoProps>(() => forms().then((m) => m.WalkInForm), { loading })
const ClearanceForm = dynamic<GoProps>(() => forms().then((m) => m.ClearanceForm), { loading })
const MyCheckIn = dynamic<GoProps>(() => views().then((m) => m.MyCheckIn), { loading })
const MyRequests = dynamic(() => views().then((m) => m.MyRequests), { loading })
const MyDocuments = dynamic(() => views().then((m) => m.MyDocuments), { loading })
const ResearchCheckIns = dynamic(() => views().then((m) => m.ResearchCheckIns), { loading })
const Schedule = dynamic(() => views().then((m) => m.Schedule), { loading })
const Inventory = dynamic(() => views().then((m) => m.Inventory), { loading })
const LabUsers = dynamic<{ security: boolean }>(() => views().then((m) => m.LabUsers), { loading })
const Reports = dynamic<{ canAccept: boolean }>(() => views().then((m) => m.Reports), { loading })
const Staff = dynamic(() => views().then((m) => m.Staff), { loading })
const Profil = dynamic(() => views().then((m) => m.Profil), { loading })

// Peminjam yang datang langsung: pinjaman baru, atau penelitian yang telat check-in
function WalkInPage({ go }: GoProps) {
  const [late, setLate] = useState(false)
  return (
    <>
      <div className="segmented walk-in-tabs" role="tablist">
        {[false, true].map((value) => (
          <button
            key={String(value)}
            type="button"
            role="tab"
            aria-selected={late === value}
            className={late === value ? "active" : ""}
            onClick={() => setLate(value)}
          >
            {value ? "Telat check-in" : "Peminjaman baru"}
          </button>
        ))}
      </div>
      {late ? <ResearchCheckIns /> : <WalkInForm go={go} />}
    </>
  )
}

const listPage = (title: string, text: string, list: ReactNode) => (
  <section>
    <PageHead title={title} text={text} />
    {list}
  </section>
)

function page(role: Role, section: string, go: Go): ReactNode {
  switch (role) {
    case "MAHASISWA":
    case "EKSTERNAL":
      switch (section) {
        case "":
          return <ApplicantDashboard go={go} />
        case "peminjaman-lab":
          return <RoomForm go={go} />
        case "peminjaman-alat":
          return <LoanForm go={go} />
        case "check-in":
          return <MyCheckIn go={go} />
        case "bebas-pinjam":
          return <ClearanceForm go={go} />
        case "request":
          return <MyRequests />
        case "dokumen":
          return <MyDocuments />
      }
      return null
    case "DOSEN":
      if (section === "") return <DosenDashboard go={go} />
      if (section === "pemantauan")
        return listPage(
          "Mahasiswa Bimbingan",
          "Semua pengajuan yang mencantumkan Anda sebagai dosen, dan posisinya sekarang.",
          <RequestList key={section} kinds={["ruang", "alat"]} />
        )
      return null
    case "LABORAN":
      switch (section) {
        case "":
          return <LaboranDashboard go={go} />
        case "persetujuan":
          return listPage(
            "Menunggu Persetujuan",
            "Sudah disetujui dosen. Yang Anda setujui diteruskan ke Kasubag Sarpras.",
            <RequestList key={section} kinds={["ruang", "alat", "surat"]} view="queue" filters={false} emptyIcon="check" emptyTitle="Semua sudah diputuskan" />
          )
        case "penyerahan":
          return listPage(
            "Penyerahan Alat",
            "Sudah disetujui Kasubag. Alat diserahkan mulai tanggal pinjamnya.",
            <RequestList key={section} kinds={["alat"]} view="handover" emptyIcon="handover" emptyTitle="Tidak ada yang perlu diserahkan" />
          )
        case "pengembalian":
          return listPage(
            "Pengembalian",
            "Alat yang sedang di luar. Buka untuk mencatat kondisi tiap unit.",
            <RequestList key={section} kinds={["alat"]} view="out" emptyIcon="return" emptyTitle="Semua alat sudah kembali" />
          )
        case "walk-in":
          return <WalkInPage go={go} />
        case "check-in":
          return <ResearchCheckIns />
        case "jadwal":
          return <Schedule />
        case "inventaris":
          return <Inventory />
      }
      break
    case "KASUBAG_SARPRAS":
      switch (section) {
        case "":
          return <KasubagDashboard go={go} />
        case "persetujuan":
          return listPage(
            "Menunggu Persetujuan",
            "Semua yang di sini sudah disetujui dosen dan Laboran.",
            <RequestList key={section} kinds={["ruang", "alat", "surat"]} view="queue" filters={false} emptyIcon="check" emptyTitle="Semua sudah diputuskan" />
          )
        case "akun":
          return <Staff />
        case "riwayat":
          return listPage(
            "Riwayat Persetujuan",
            "Request yang sudah Anda putuskan.",
            <RequestList key={section} kinds={["ruang", "alat"]} view="history" emptyTitle="Belum ada riwayat" />
          )
      }
      break
    case "PENJAGA_LAB":
    case "SATPAM":
      switch (section) {
        case "":
          return <LabUsers security={role === "SATPAM"} />
        case "riwayat":
          return listPage(
            "Riwayat",
            "Semua jadwal lab yang pernah disetujui, beserta jam masuk dan keluarnya.",
            <RequestList key={section} kinds={["ruang"]} emptyTitle="Belum ada riwayat" />
          )
      }
      return null
    case "WADEK":
      if (section === "") return <ViceDashboard go={go} />
  }

  // Sama untuk Laboran, Kasubag, dan Wakil Dekan
  if (section === "pemantauan" || section === "proses")
    return listPage(
      section === "proses" ? "Seluruh Proses" : "Pemantauan",
      "Semua pengajuan dari awal sampai selesai, lengkap dengan siapa yang memprosesnya.",
      <RequestList key={section} kinds={["ruang", "alat", "surat"]} />
    )
  if (section === "laporan") return <Reports canAccept={role === "WADEK"} />
  return null
}

export default function RoleView({ role, section = "" }: { role: Role; section?: string }) {
  const router = useRouter()
  const go: Go = (next) => router.push(menuHref(roleMeta[role].base, next))
  if (section === "profil") return <Profil />
  return (
    page(role, section, go) ?? (
      <div className="panel">
        <EmptyState
          icon="search"
          title="Halaman tidak ditemukan"
          description="Menu ini tidak tersedia untuk peran Anda."
        />
      </div>
    )
  )
}
