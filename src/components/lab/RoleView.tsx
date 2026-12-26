"use client"

import { useRouter } from "next/navigation"
import {
  ApplicantDashboard,
  LaboranDashboard,
  PenyetujuDashboard,
  ViceDashboard,
} from "@/components/lab/dashboards"
import { RequestTable } from "@/components/lab/ui"
import {
  CheckIn,
  EquipmentForm,
  Laporan,
} from "@/components/lab/wizards"
import {
  BebasPinjam,
  Dokumen,
  Inventaris,
  LabUsers,
  Pengembalian,
  Profil,
  Schedule,
} from "@/components/lab/views"
import {
  DecisionHistory,
  MyRoomBookings,
  RoomApprovals,
  RoomForm,
} from "@/components/lab/room-booking"
import { menuHref, roleMeta, type Role } from "@/lib/lab"

export default function RoleView({
  role,
  section = "",
}: {
  role: Role
  section?: string
}) {
  const router = useRouter()
  const meta = roleMeta[role]
  const go = (nextSection: string) =>
    router.push(menuHref(meta.base, nextSection))

  if (section === "profil") return <Profil />

  if (role === "MAHASISWA" || role === "EKSTERNAL") {
    switch (section) {
      case "":
        return <ApplicantDashboard go={go} role={role} />
      case "peminjaman-lab":
      case "request-ruang":
        return <RoomForm go={go} />
      case "peminjaman-alat":
        return <EquipmentForm go={go} />
      case "check-in":
        return <CheckIn staff={false} go={go} />
      case "bebas-pinjam":
        return <BebasPinjam />
      case "request":
        return <MyRoomBookings />
      case "dokumen":
        return <Dokumen />
    }
  }

  if (role === "LABORAN") {
    switch (section) {
      case "":
        return <LaboranDashboard go={go} />
      case "persetujuan":
        return <RoomApprovals stage="LABORAN" />
      case "pemantauan":
        return <RequestTable title="Pemantauan Peminjaman" />
      case "jadwal":
        return <Schedule />
      case "walk-in":
        return <EquipmentForm walkin go={go} />
      case "pengembalian":
        return <Pengembalian />
      case "inventaris":
        return <Inventaris />
      case "check-in":
        return <CheckIn staff />
      case "laporan":
        return <RequestTable title="Laporan / Riwayat" />
    }
  }

  if (role === "KASUBAG_SARPRAS") {
    switch (section) {
      case "":
        return <PenyetujuDashboard go={go} />
      case "persetujuan":
        return <RoomApprovals stage="KASUBAG" />
      case "riwayat":
        return <DecisionHistory />
    }
  }

  if (role === "PENJAGA_LAB") {
    switch (section) {
      case "":
        return <LabUsers security={false} />
      case "riwayat":
        return <RequestTable title="Riwayat" />
    }
  }

  if (role === "SATPAM") {
    switch (section) {
      case "":
        return <LabUsers security />
      case "riwayat":
        return <RequestTable title="Riwayat" />
    }
  }

  if (role === "WADEK") {
    switch (section) {
      case "":
        return <ViceDashboard go={go} />
      case "proses":
        return <RequestTable title="Seluruh Proses" />
      case "laporan":
        return <Laporan />
    }
  }

  return (
    <div className="panel">
      <div className="empty">
        <div>
          <span>404</span>
        </div>
        <h3>Halaman tidak ditemukan</h3>
        <p>Menu yang Anda tuju tidak tersedia untuk peran ini.</p>
      </div>
    </div>
  )
}
