"use client"

import { useSession } from "next-auth/react"
import { Icon } from "@/components/lab/icons"
import {
  Button,
  EmptyState,
  RequestRows,
  RequestTable,
  Stat,
} from "@/components/lab/ui"

type Go = (section: string) => void

export function ApplicantDashboard({
  go,
  role,
}: {
  go: Go
  role: "MAHASISWA" | "EKSTERNAL"
}) {
  const { data: session } = useSession()
  const user = session?.user
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Pengguna"
  const isExternal = role === "EKSTERNAL"

  return (
    <>
      <section className="welcome">
        <div>
          <span>
            {isExternal
              ? "LAYANAN LABORATORIUM UNTUK INSTITUSI ANDA"
              : "LAYANAN LABORATORIUM MAHASISWA"}
          </span>
          <h2>Halo, {firstName}.</h2>
          <p>
            {isExternal
              ? "Belum ada aktivitas laboratorium. Anda dapat mulai mengajukan request layanan laboratorium."
              : "Belum ada aktivitas laboratorium. Anda dapat mulai mengajukan request laboratorium."}
          </p>
        </div>
        <Button onClick={() => go("peminjaman-lab")}>Ajukan peminjaman</Button>
      </section>
      <section className="stats">
        <Stat
          label="Peminjaman aktif"
          value="0"
          note="Belum ada peminjaman"
        />
        <Stat
          label="Request Pending"
          value="0"
          note="Belum ada request"
          tone="amber"
        />
        <Stat
          label="Jadwal mendatang"
          value="0"
          note="Belum ada jadwal"
          tone="blue"
        />
        <Stat
          label="Barang perlu dikembalikan"
          value="0"
          note="Tidak ada barang dipinjam"
          tone="green"
        />
      </section>
      <section className="dashboard-grid">
        <article className="panel quick">
          <div className="panel-head">
            <div>
              <h3>Aksi cepat</h3>
              <p>Mulai Request laboratorium baru.</p>
            </div>
          </div>
          <button onClick={() => go("peminjaman-lab")}>
            <span className="action-icon">
              <Icon name="lab" />
            </span>
            <span>
              <b>Peminjaman lab</b>
              <small>Pesan ruang untuk kuliah atau penelitian</small>
            </span>
            <Icon name="arrow" />
          </button>
          <button onClick={() => go("peminjaman-alat")}>
            <span className="action-icon gold">
              <Icon name="box" />
            </span>
            <span>
              <b>Pinjam alat</b>
              <small>Peminjaman harian atau penelitian jangka panjang</small>
            </span>
            <Icon name="arrow" />
          </button>
        </article>
        <article className="panel activity">
          <div className="panel-head">
            <div>
              <h3>Request terbaru</h3>
              <p>Pengajuan dan pembaruan terbaru Anda.</p>
            </div>
            <button onClick={() => go("request")}>Lihat semua</button>
          </div>
          <EmptyState
            title="Belum ada request"
            description="Peminjaman lab dan peminjaman alat akan tampil di sini."
            action={
              <Button variant="secondary" onClick={() => go("peminjaman-lab")}>
                Buat request
              </Button>
            }
          />
        </article>
      </section>
    </>
  )
}

export function LaboranDashboard({ go }: { go: Go }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Ringkasan operasional</h2>
          <p>Senin, 12 Oktober 2026 · Aktivitas laboratorium terkini.</p>
        </div>
        <Button onClick={() => go("walk-in")}>Buat peminjaman Walk-in</Button>
      </div>
      <section className="stats five">
        <Stat label="Penyerahan hari ini" value="6" note="3 selesai" />
        <Stat
          label="Jatuh tempo pengembalian"
          value="8"
          note="Berikutnya pukul 11.00"
          tone="blue"
        />
        <Stat
          label="Pengembalian Pending"
          value="3"
          note="1 terlambat"
          tone="amber"
        />
        <Stat
          label="Barang bermasalah"
          value="2"
          note="Perlu ditindaklanjuti"
          tone="red"
        />
        <Stat
          label="Check-in Penelitian"
          value="11/14"
          note="Sebelum pukul 09.00"
          tone="green"
        />
      </section>
      <div className="alert danger">
        <Icon name="clock" />
        <p>
          <strong>1 peminjaman terlambat</strong>
          <br />
          LOAN/FPK/2026/09/0072 jatuh tempo kemarin. Hubungi Bagus Santoso.
        </p>
        <Button variant="secondary" onClick={() => go("pemantauan")}>
          Tinjau peminjaman
        </Button>
      </div>
      <RequestTable title="Jadwal hari ini" />
    </>
  )
}

export function PenyetujuDashboard({ go }: { go: Go }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Ringkasan persetujuan</h2>
          <p>Request yang menunggu persetujuan sarana dan prasarana.</p>
        </div>
      </div>
      <section className="stats">
        <Stat
          label="Peminjaman Lab Pending"
          value="7"
          note="2 di luar jam kuliah"
        />
        <Stat
          label="Peminjaman Pending"
          value="12"
          note="Terlama: 9 Oktober"
          tone="amber"
        />
        <Stat
          label="Disetujui hari ini"
          value="9"
          note="6 ruang · 3 peminjaman"
          tone="green"
        />
      </section>
      <div className="panel">
        <div className="panel-head">
          <h3>Request yang perlu ditinjau</h3>
          <Button onClick={() => go("persetujuan")}>Tinjau semua</Button>
        </div>
        <RequestRows compact />
      </div>
    </>
  )
}

export function ViceDashboard({ go }: { go: Go }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Ringkasan laboratorium fakultas</h2>
          <p>1–12 Oktober 2026 · Semua laboratorium.</p>
        </div>
        <Button variant="secondary" onClick={() => go("laporan")}>
          Buat laporan
        </Button>
      </div>
      <section className="stats">
        <Stat
          label="Total peminjaman"
          value="184"
          note="+12% dibanding September"
        />
        <Stat
          label="Penggunaan ruang"
          value="126"
          note="+8% dibanding September"
          tone="blue"
        />
        <Stat
          label="Pending"
          value="19"
          note="Menunggu persetujuan"
          tone="amber"
        />
        <Stat
          label="Masalah terbuka"
          value="3"
          note="2 rusak · 1 terlambat"
          tone="red"
        />
      </section>
      <div className="chart-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Penggunaan per laboratorium</h3>
              <p>Jam penggunaan bulan ini</p>
            </div>
          </div>
          <div className="bars">
            {[
              ["Kimia dan Analisis", 88],
              ["Mikrobiologi", 72],
              ["Bioteknologi", 64],
              ["Pengolahan Ikan", 48],
              ["Nutrisi", 36],
            ].map(([name, value]) => (
              <div key={name}>
                <span>{name}</span>
                <i>
                  <b style={{ width: `${value}%` }} />
                </i>
                <strong>{value}h</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Peminjaman alat</h3>
              <p>Volume bulanan</p>
            </div>
          </div>
          <div className="line-chart">
            <div className="chart-number">
              184 <span>peminjaman pada Oktober</span>
            </div>
            <svg viewBox="0 0 500 160">
              <polyline
                points="0,130 70,110 140,120 210,75 280,90 350,45 430,62 500,25"
                fill="none"
                stroke="#1A3A8F"
                strokeWidth="4"
              />
              <polyline
                points="0,130 70,110 140,120 210,75 280,90 350,45 430,62 500,25 500,160 0,160"
                fill="#edf2ff"
              />
            </svg>
            <div className="months">
              <span>April</span>
              <span>Mei</span>
              <span>Juni</span>
              <span>Juli</span>
              <span>Agustus</span>
              <span>September</span>
              <span>Oktober</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
