"use client"

import { useSession } from "next-auth/react"
import { Icon } from "@/components/lab/icons"
import { RequestOpener, RequestTable, useOpenRequest } from "@/components/lab/request-list"
import { Alert, Button, EmptyState, ErrorAlert, Skeleton, Stat } from "@/components/lab/ui"
import { type Kind, type RequestDto } from "@/lib/flow"
import { useApi } from "@/lib/client"
import { formatFullDate, wibTime } from "@/lib/time"

type Go = (section: string) => void
type Numbers<K extends string> = Partial<Record<K, number>>

function greeting() {
  const hour = Number(wibTime().slice(0, 2))
  return hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam"
}

function Welcome({ text, children }: { text: string; children?: React.ReactNode }) {
  const { data: session } = useSession()
  return (
    <section className="welcome">
      <div>
        <span>{formatFullDate(new Date())}</span>
        <h2>
          {greeting()}
          {session?.user?.name ? `, ${session.user.name}` : ""}
        </h2>
        <p>{text}</p>
      </div>
      {children && <div className="welcome-actions">{children}</div>}
    </section>
  )
}

// Gabungan beberapa jenis request dalam satu daftar pendek
function LatestRequests({
  title,
  kinds,
  view = "all",
  empty,
  onAll,
  showApplicant = true,
  onChanged,
  opener = true,
}: {
  title: string
  kinds: Kind[]
  view?: string
  empty: string
  onAll: () => void
  showApplicant?: boolean
  onChanged?: () => void
  opener?: boolean // satu halaman cukup satu pembuka request
}) {
  const { setOpen } = useOpenRequest()
  const ruang = useApi<{ items: RequestDto[] }>(kinds.includes("ruang") ? `/api/requests?kind=ruang&view=${view}` : null, true)
  const alat = useApi<{ items: RequestDto[] }>(kinds.includes("alat") ? `/api/requests?kind=alat&view=${view}` : null, true)
  const surat = useApi<{ items: RequestDto[] }>(kinds.includes("surat") ? `/api/requests?kind=surat&view=${view}` : null, true)
  const all = [ruang, alat, surat]
  const loading = all.some((r, i) => kinds.includes((["ruang", "alat", "surat"] as const)[i]) && !r.data && !r.error)
  const items = all
    .flatMap((r) => r.data?.items ?? [])
    .sort((a, b) => (view === "queue" ? 1 : -1) * a.createdAt.localeCompare(b.createdAt))
    .slice(0, 6)
  return (
    <div className="panel">
      <div className="panel-head">
        <h3>{title}</h3>
        <button type="button" className="link" onClick={onAll}>
          Lihat semua <Icon name="arrow" size={15} />
        </button>
      </div>
      <ErrorAlert message={all.find((r) => r.error)?.error ?? ""} />
      {loading ? (
        <Skeleton />
      ) : items.length ? (
        <RequestTable items={items} onOpen={setOpen} showApplicant={showApplicant} />
      ) : (
        <EmptyState icon="clipboard" title={empty} />
      )}
      {opener && (
        <RequestOpener
          onChanged={() => {
            all.forEach((r) => r.reload())
            onChanged?.()
          }}
        />
      )}
    </div>
  )
}

export function ApplicantDashboard({ go }: { go: Go }) {
  const { data, error, reload } =
    useApi<Numbers<"pending" | "upcoming" | "toReturn" | "pickup" | "checkIns">>("/api/dashboard", true)
  return (
    <>
      <Welcome text="Pinjam lab atau alat, lalu pantau posisinya sampai selesai.">
        <Button onClick={() => go("peminjaman-lab")}>
          <Icon name="lab" /> Pinjam lab
        </Button>
        <Button variant="secondary" onClick={() => go("peminjaman-alat")}>
          <Icon name="box" /> Pinjam alat
        </Button>
      </Welcome>
      <ErrorAlert message={error} />
      {!!data?.checkIns && (
        <Alert tone="warn" icon="clock">
          <strong>Alat penelitian Anda belum di-check-in hari ini.</strong> Batasnya pukul 09.00.{" "}
          <button type="button" className="link" onClick={() => go("check-in")}>
            Buka check-in
          </button>
        </Alert>
      )}
      <section className="stats">
        <Stat label="Menunggu persetujuan" value={data?.pending} note="Lab dan alat" icon="clock" tone="gold" onClick={() => go("request")} />
        <Stat label="Jadwal lab disetujui" value={data?.upcoming} note="Yang akan datang" icon="calendar" onClick={() => go("request")} />
        <Stat label="Alat siap diambil" value={data?.pickup} note="Ambil di petugas lab" icon="handover" tone="green" onClick={() => go("request")} />
        <Stat label="Unit belum kembali" value={data?.toReturn} note="Sedang Anda bawa" icon="return" tone="sea" onClick={() => go("request")} />
      </section>
      <LatestRequests
        title="Request terbaru"
        kinds={["ruang", "alat", "surat"]}
        empty="Belum ada request"
        showApplicant={false}
        onAll={() => go("request")}
        onChanged={reload}
      />
    </>
  )
}

export function DosenDashboard({ go }: { go: Go }) {
  const { data, error, reload } = useApi<Numbers<"rooms" | "loans" | "running">>("/api/dashboard", true)
  return (
    <>
      <Welcome text="Pengajuan mahasiswa yang mencantumkan Anda sebagai dosen pembimbing atau pengajar." />
      <ErrorAlert message={error} />
      <section className="stats three">
        <Stat label="Peminjaman lab" value={data?.rooms} note="Menunggu persetujuan Anda" icon="lab" tone="gold" onClick={() => go("pemantauan")} />
        <Stat label="Peminjaman alat" value={data?.loans} note="Menunggu persetujuan Anda" icon="box" tone="gold" onClick={() => go("pemantauan")} />
        <Stat label="Sedang berjalan" value={data?.running} note="Sudah Anda setujui" icon="check" tone="green" onClick={() => go("pemantauan")} />
      </section>
      <LatestRequests
        title="Menunggu keputusan Anda"
        kinds={["ruang", "alat"]}
        view="queue"
        empty="Semua pengajuan sudah diputuskan"
        onAll={() => go("pemantauan")}
        onChanged={reload}
      />
    </>
  )
}

export function LaboranDashboard({ go }: { go: Go }) {
  const { data, error, reload } =
    useApi<Numbers<"pending" | "handover" | "dueToday" | "late" | "issues" | "research" | "checkedIn" | "incoming">>("/api/dashboard", true)
  return (
    <>
      <Welcome text="Yang perlu dikerjakan hari ini.">
        <Button onClick={() => go("walk-in")}>Peminjaman walk-in</Button>
      </Welcome>
      <ErrorAlert message={error} />
      {!!data?.late && (
        <Alert tone="danger" icon="clock">
          <strong>{data.late} peminjaman alat terlambat kembali.</strong>{" "}
          <button type="button" className="link" onClick={() => go("pengembalian")}>
            Lihat daftarnya
          </button>
        </Alert>
      )}
      <section className="stats three">
        <Stat label="Perlu keputusan" value={data?.pending} note="Lab, alat, dan surat" icon="clipboard" tone="gold" onClick={() => go("persetujuan")} />
        <Stat label="Baru diajukan" value={data?.incoming} note="Masih menunggu dosen" icon="clock" onClick={() => go("pemantauan")} />
        <Stat label="Siap diserahkan" value={data?.handover} note="Mulai hari ini" icon="handover" tone="green" onClick={() => go("penyerahan")} />
        <Stat label="Kembali hari ini" value={data?.dueToday} note="Jatuh tempo" icon="return" tone="sea" onClick={() => go("pengembalian")} />
        <Stat label="Belum lengkap" value={data?.issues} note="Rusak, hilang, tertinggal" icon="alert" tone="red" onClick={() => go("pengembalian")} />
        <Stat
          label="Check-in penelitian"
          value={data ? `${data.checkedIn}/${data.research}` : undefined}
          note="Batas pukul 09.00"
          icon="check"
          onClick={() => go("check-in")}
        />
      </section>
      <LatestRequests
        title="Menunggu keputusan Anda"
        kinds={["ruang", "alat", "surat"]}
        view="queue"
        empty="Semua request sudah diputuskan"
        onAll={() => go("persetujuan")}
        onChanged={reload}
      />
      <LatestRequests
        title="Sudah diajukan, belum sampai ke Anda"
        kinds={["ruang", "alat"]}
        view="incoming"
        empty="Tidak ada pengajuan yang tertahan di tahap sebelumnya"
        onAll={() => go("pemantauan")}
        opener={false}
      />
    </>
  )
}

export function KasubagDashboard({ go }: { go: Go }) {
  const { data, error, reload } =
    useApi<Numbers<"rooms" | "afterHours" | "loans" | "letters" | "incoming" | "approvedToday">>("/api/dashboard", true)
  return (
    <>
      <Welcome text="Semua yang di sini sudah disetujui Laboran dan menunggu keputusan Anda." />
      <ErrorAlert message={error} />
      <section className="stats five">
        <Stat label="Peminjaman lab" value={data?.rooms} note={`${data?.afterHours ?? 0} melewati pukul 17.00`} icon="lab" tone="gold" onClick={() => go("persetujuan")} />
        <Stat label="Peminjaman alat" value={data?.loans} note="Menunggu keputusan" icon="box" tone="gold" onClick={() => go("persetujuan")} />
        <Stat label="Surat bebas pinjam" value={data?.letters} note="Petugas lab sudah lengkap" icon="certificate" tone="gold" onClick={() => go("persetujuan")} />
        <Stat label="Belum sampai ke Anda" value={data?.incoming} note="Masih di dosen atau Laboran" icon="clock" onClick={() => go("pemantauan")} />
        <Stat label="Disetujui hari ini" value={data?.approvedToday} note="Lab dan alat" icon="check" tone="green" onClick={() => go("riwayat")} />
      </section>
      <LatestRequests
        title="Menunggu keputusan Anda"
        kinds={["ruang", "alat", "surat"]}
        view="queue"
        empty="Semua request sudah diputuskan"
        onAll={() => go("persetujuan")}
        onChanged={reload}
      />
      <LatestRequests
        title="Sudah diajukan, belum sampai ke Anda"
        kinds={["ruang", "alat"]}
        view="incoming"
        empty="Tidak ada pengajuan yang tertahan di tahap sebelumnya"
        onAll={() => go("pemantauan")}
        opener={false}
      />
    </>
  )
}

type ViceData = {
  months: { label: string; rooms: number; loans: number }[]
  labs: { name: string; code: string; hours: number }[]
  pending: number
  issues: number
  late: number
}

const compare = (now: number, before: number) =>
  before === 0
    ? "Bulan lalu belum ada"
    : now === before
      ? "Sama dengan bulan lalu"
      : `${now > before ? "Naik" : "Turun"} dari ${before} bulan lalu`

export function ViceDashboard({ go }: { go: Go }) {
  const { data, error } = useApi<ViceData>("/api/dashboard", true)
  const now = data?.months[5]
  const before = data?.months[4]
  const maxHours = Math.max(1, ...(data?.labs ?? []).map((l) => l.hours))
  const maxCount = Math.max(1, ...(data?.months ?? []).flatMap((m) => [m.rooms, m.loans]))
  return (
    <>
      <Welcome text="Kondisi pemakaian laboratorium fakultas bulan ini.">
        <Button onClick={() => go("laporan")}>
          <Icon name="report" /> Buka laporan
        </Button>
      </Welcome>
      <ErrorAlert message={error} />
      <section className="stats">
        <Stat label="Pemakaian lab bulan ini" value={now?.rooms} note={now && before ? compare(now.rooms, before.rooms) : ""} icon="lab" onClick={() => go("laporan")} />
        <Stat label="Peminjaman alat bulan ini" value={now?.loans} note={now && before ? compare(now.loans, before.loans) : ""} icon="box" tone="sea" onClick={() => go("laporan")} />
        <Stat label="Menunggu persetujuan" value={data?.pending} note="Dosen, Laboran, Kasubag" icon="clock" tone="gold" onClick={() => go("proses")} />
        <Stat
          label="Masalah terbuka"
          value={data ? data.issues + data.late : undefined}
          note={data ? `${data.issues} belum lengkap, ${data.late} terlambat` : ""}
          icon="alert"
          tone="red"
          onClick={() => go("proses")}
        />
      </section>
      {!data ? (
        !error && <Skeleton rows={5} />
      ) : (
        <section className="chart-grid">
          <figure className="panel chart">
            <figcaption>
              <h3>Jam pemakaian per lab</h3>
              <p>Jadwal yang disetujui bulan ini</p>
            </figcaption>
            <ul className="bars">
              {data.labs.map((lab) => (
                <li key={lab.code} title={`${lab.name} (${lab.code}): ${lab.hours} jam`}>
                  <span>{lab.name}</span>
                  <i>
                    <b style={{ width: `${(lab.hours / maxHours) * 100}%` }} />
                  </i>
                  <strong>{lab.hours.toLocaleString("id-ID")} jam</strong>
                </li>
              ))}
            </ul>
          </figure>
          <figure className="panel chart">
            <figcaption>
              <h3>Enam bulan terakhir</h3>
              <p className="chart-legend">
                <span className="rooms">Peminjaman lab</span>
                <span className="loans">Peminjaman alat</span>
              </p>
            </figcaption>
            <ul className="columns">
              {data.months.map((m) => (
                <li key={m.label} title={`${m.label}: ${m.rooms} lab, ${m.loans} alat`}>
                  <div>
                    <span className="rooms" style={{ height: `${(m.rooms / maxCount) * 100}%` }}>
                      <small>{m.rooms}</small>
                    </span>
                    <span className="loans" style={{ height: `${(m.loans / maxCount) * 100}%` }}>
                      <small>{m.loans}</small>
                    </span>
                  </div>
                  <small>{m.label}</small>
                </li>
              ))}
            </ul>
          </figure>
        </section>
      )}
      <LatestRequests
        title="Aktivitas terbaru"
        kinds={["ruang", "alat"]}
        empty="Belum ada aktivitas"
        onAll={() => go("proses")}
      />
    </>
  )
}
