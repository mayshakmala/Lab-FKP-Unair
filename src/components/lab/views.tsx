"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { Icon, Logo } from "@/components/lab/icons"
import {
  Badge,
  Button,
  EmptyState,
  Field,
  ReviewCard,
} from "@/components/lab/ui"
import { equipment, initials } from "@/lib/lab"

export function Approvals() {
  const [approved, setApproved] = useState(false)
  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Menunggu Persetujuan</h2>
          <p>Tinjau seluruh pengajuan pemohon sebelum memutuskan.</p>
        </div>
      </div>
      <div className="approval-layout">
        <div className="panel approval-list">
          <div className="tabs">
            <button className="active">
              Peminjaman Lab <b>7</b>
            </button>
            <button>
              Peminjaman Alat <b>12</b>
            </button>
          </div>
          {["Maysha Putri Ananda", "Rizky Pratama", "Dewi Lestari"].map(
            (name, index) => (
              <button className={index === 0 ? "selected" : ""} key={name}>
                <div className="avatar">
                  {name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <span>
                  <b>{name}</b>
                  <small>
                    Laboratorium Kimia dan Analisis · {12 + index} Oktober
                  </small>
                </span>
                <Badge>Pending</Badge>
              </button>
            ),
          )}
        </div>
        <div className="panel approval-detail">
          <div className="document-head">
            <Logo />
            <div>
              <span>REQUEST PENGGUNAAN RUANG LAB</span>
              <strong>USE/FPK/2026/10/0017</strong>
            </div>
          </div>
          <ReviewCard kind="Peminjaman Lab · Di Luar Jam Kuliah" afterHours />
          <div className="decision">
            {approved ? (
              <div className="approved-box">
                <Icon name="check" />
                <div>
                  <strong>Request Disetujui</strong>
                  <span>
                    Tanda Tangan Digital dan verifikasi Barcode telah dibuat.
                  </span>
                </div>
                <div className="qr">
                  FPK
                  <br />
                  26017
                </div>
              </div>
            ) : (
              <>
                <Button variant="danger">Reject</Button>
                <Button onClick={() => setApproved(true)}>
                  Approve Request
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export function Pengembalian() {
  const [incomplete, setIncomplete] = useState(false)
  const [complete, setComplete] = useState(false)
  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Proses Pengembalian Alat</h2>
          <p>LOAN/FPK/2026/10/0008 · Maysha Putri Ananda</p>
        </div>
        <Badge>Sedang Digunakan</Badge>
      </div>
      <div className="panel returns">
        <div className="loan-summary">
          <span>JATUH TEMPO HARI INI · 16.00</span>
          <strong>3 barang</strong>
          <small>
            Jaminan KTM: <Badge>Dititipkan</Badge>
          </small>
        </div>
        {[
          "MKS-001 · Mikroskop Binokuler",
          "PHM-004 · pH Meter Digital",
          "GLB-018 · Gelas Beker 500 ml",
        ].map((item, index) => (
          <label className="return-item" key={item}>
            <input type="checkbox" defaultChecked={index < 2} />
            <div className="equip-thumb">
              <img src={equipment[index].photo} alt={equipment[index].name} />
            </div>
            <span>
              <b>{item.split(" · ")[1]}</b>
              <small>
                Kode Barang {item.split(" · ")[0]} · Kondisi saat diserahkan:
                Baik
              </small>
            </span>
            <select defaultValue={index === 2 ? "Rusak" : "Baik"}>
              <option>Baik</option>
              <option>Rusak</option>
              <option>Hilang</option>
            </select>
          </label>
        ))}
        {incomplete && (
          <label className="field">
            <span>Catatan masalah wajib</span>
            <textarea defaultValue="Pengembalian belum lengkap: Gelas Beker GLB-018 retak. Mohon ganti barang untuk mendapatkan Surat Bebas Pinjam." />
          </label>
        )}
        <div className="return-actions">
          <Button variant="secondary" onClick={() => setIncomplete(true)}>
            Tandai Pengembalian Belum Lengkap
          </Button>
          <Button onClick={() => setComplete(true)}>
            Selesaikan pengembalian
          </Button>
        </div>
        {complete && (
          <div className="alert success">
            <Icon name="check" />
            <p>
              <strong>
                Bukti Pengembalian Alat telah dibuat dan dikirim melalui email
              </strong>
              <br />
              Kembalikan KTM mahasiswa sebelum menutup transaksi ini.
            </p>
            <Button variant="secondary">Lihat bukti</Button>
          </div>
        )}
      </div>
    </section>
  )
}

export function Inventaris() {
  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Inventaris Alat</h2>
          <p>
            Stok, kondisi, dan riwayat peminjaman setiap unit secara terkini.
          </p>
        </div>
        <Button>Tambah alat</Button>
      </div>
      <div className="inventory-grid">
        {equipment.map((item, index) => (
          <article className="inventory-card" key={item.name}>
            <img src={item.photo} alt={item.name} />
            <div>
              <span>{item.cat}</span>
              <h3>{item.name}</h3>
              <div className="stock">
                <span>
                  Total <b>{item.stock.split(" / ")[0]}</b>
                </span>
                <span>
                  Dipakai <b>{item.stock.split(" / ")[1]}</b>
                </span>
                <span>
                  Tersedia <b>{item.stock.split(" / ")[2]}</b>
                </span>
              </div>
              <footer>
                <Badge>{index === 4 ? "Perawatan" : "Baik"}</Badge>
                <button>Lihat unit →</button>
              </footer>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export function Schedule() {
  const labs = [
    "Laboratorium Pendidikan Bioteknologi (A-106)",
    "Laboratorium Nutrisi (B-101)",
    "Laboratorium Pakan Alami (B-102)",
    "Laboratorium Kimia dan Analisis (B-205)",
  ]
  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Jadwal Ruangan</h2>
          <p>Jadwal laboratorium yang Disetujui dan Pending.</p>
        </div>
        <div>
          <Button variant="secondary">Hari</Button> <Button>Minggu</Button>
        </div>
      </div>
      <div className="panel calendar">
        <div className="calendar-head">
          <b>Laboratorium</b>
          {["08.00", "10.00", "12.00", "14.00", "16.00", "18.00"].map((time) => (
            <span key={time}>{time}</span>
          ))}
        </div>
        {labs.map((lab, index) => (
          <div className="calendar-row" key={lab}>
            <b>{lab}</b>
            <div className={`booking b${index}`}>
              <span>
                {index % 2
                  ? "Penelitian skripsi"
                  : "Kuliah budidaya perairan"}
              </span>
              <small>
                {8 + index}.00–{11 + index}.00 WIB · Disetujui
              </small>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function LabUsers({ security }: { security: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <section>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {security
              ? "PEMANTAUAN DI LUAR JAM KULIAH"
              : "PEMANTAUAN DALAM JAM KULIAH"}
          </div>
          <h2>
            {security ? "Pengguna Lab Malam Ini" : "Pengguna Lab Hari Ini"}
          </h2>
          <p>Senin, 12 Oktober 2026 · Hanya jadwal yang Disetujui.</p>
        </div>
        <Field label="Tanggal dipilih" type="date" value="2026-10-12" />
      </div>
      <div className="lab-groups">
        {[
          "Laboratorium Kimia dan Analisis (B-205)",
          "Laboratorium Mikrobiologi (C-401)",
        ].map((lab, index) => (
          <div className="panel lab-group" key={lab}>
            <header>
              <div>
                <Icon name="calendar" />
                <strong>{lab}</strong>
              </div>
              <Badge>{index + 1} Jadwal</Badge>
            </header>
            <button onClick={() => setOpen(true)}>
              <time>
                {security ? "17.00" : "09.00"}
                <span>{security ? "20.00 WIB" : "12.00 WIB"}</span>
              </time>
              <div className="avatar">{index ? "RA" : "MP"}</div>
              <div>
                <strong>{index ? "Rizky Pratama" : "Maysha Putri Ananda"}</strong>
                <span>
                  {index ? "Seminar Hasil" : "Seminar Proposal"} · {index + 2}{" "}
                  anggota
                </span>
              </div>
              <Icon name="arrow" />
            </button>
          </div>
        ))}
      </div>
      {open && (
        <div className="drawer-overlay" onClick={() => setOpen(false)}>
          <aside className="drawer" onClick={(event) => event.stopPropagation()}>
            <header>
              <div>
                <span>DETAIL JADWAL</span>
                <h2>Akses laboratorium Disetujui</h2>
              </div>
              <button onClick={() => setOpen(false)}>
                <Icon name="close" />
              </button>
            </header>
            <ReviewCard
              kind={
                security
                  ? "Peminjaman Lab di Luar Jam Kuliah"
                  : "Peminjaman Lab"
              }
              afterHours={security}
            />
            <h3>Verifikasi identitas</h3>
            <div className="id-list">
              <div className="id-card">
                <img src="/unair-logo.png" alt="" />
                <div>
                  <b>KTM</b>
                  <strong>Maysha Putri Ananda</strong>
                  <span>082211133087</span>
                </div>
                <Badge>Ketua</Badge>
              </div>
              <div className="id-card">
                <img src="/unair-logo.png" alt="" />
                <div>
                  <b>KTM</b>
                  <strong>Rizky Pratama</strong>
                  <span>082211336074</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </section>
  )
}

export function BebasPinjam() {
  const [requested, setRequested] = useState(false)
  return (
    <section>
      <div className="page-heading">
        <div>
          <div className="eyebrow">LAYANAN DOKUMEN</div>
          <h2>Surat Bebas Pinjam</h2>
          <p>
            Ajukan surat keterangan bebas peminjaman alat laboratorium untuk
            keperluan skripsi, ujian, atau administrasi lainnya.
          </p>
        </div>
        <Badge>{requested ? "Menunggu Verifikasi" : "Siap Diajukan"}</Badge>
      </div>
      <div className="alert info">
        <Icon name="certificate" />
        <p>
          <strong>Surat dapat diajukan setelah seluruh peminjaman selesai</strong>
          <span>
            Pastikan tidak ada alat yang masih dipinjam atau pengembalian yang
            belum lengkap. Surat yang disetujui akan dikirim ke email terdaftar.
          </span>
        </p>
      </div>
      <div className="panel clearance-panel">
        {requested ? (
          <>
            <div className="success-mark">
              <Icon name="check" size={30} />
            </div>
            <h3>Pengajuan surat bebas pinjam terkirim</h3>
            <p className="muted">
              Pengajuan Anda akan diverifikasi oleh Laboran. Surat resmi dapat
              diunduh pada menu Dokumen setelah disetujui.
            </p>
            <Badge>Pending</Badge>
          </>
        ) : (
          <>
            <h3>Formulir pengajuan</h3>
            <p className="muted">
              Lengkapi data berikut untuk mengajukan surat.
            </p>
            <div className="form-grid">
              <label className="field">
                <span>Keperluan</span>
                <select>
                  <option>Persyaratan Skripsi</option>
                  <option>Persyaratan Ujian</option>
                  <option>Administrasi Umum</option>
                  <option>Lainnya</option>
                </select>
              </label>
              <Field label="Tanggal pengajuan" type="date" />
              <label className="field full">
                <span>Keterangan tambahan</span>
                <textarea placeholder="Tuliskan keterangan bila diperlukan." />
              </label>
            </div>
            <Button onClick={() => setRequested(true)}>
              <Icon name="certificate" /> Ajukan Surat Bebas Pinjam
            </Button>
          </>
        )}
      </div>
    </section>
  )
}

export function Dokumen() {
  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Dokumen</h2>
          <p>Surat izin, bukti pengembalian, dan Surat Bebas Pinjam resmi.</p>
        </div>
      </div>
      <div className="alert info">
        <Icon name="file" />
        <p>
          Bukti Pengembalian Alat dan Surat Bebas Pinjam dapat digunakan untuk
          persyaratan skripsi atau ujian. Setiap dokumen juga dikirim ke email
          terdaftar Anda.
        </p>
      </div>
      <div className="panel">
        <EmptyState
          title="Belum ada dokumen"
          description="Dokumen akan tersedia di sini setelah request atau peminjaman Anda selesai diproses."
        />
      </div>
    </section>
  )
}

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
]

function formatMonthYear(value?: string) {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export function Profil() {
  const { data: session } = useSession()
  const user = session?.user
  const isExternal = user?.role === "EKSTERNAL"
  const identityLabel = isExternal ? "NIP / NIK" : "NIM"
  const documentLabel = isExternal ? "KTP" : "KTM"
  const fileName = user?.idCardPath?.split(/[\\/]/).pop()
  const subtitle = isExternal
    ? `Eksternal · ${user?.institution || "Institusi belum diisi"}`
    : `Mahasiswa${user?.isFPK ? " FPK" : ""} · ${
        user?.studyProgram || "Program studi belum diisi"
      }`

  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Profil</h2>
          <p>Data pribadi dan dokumen identitas akun Anda.</p>
        </div>
      </div>
      <div className="profile-grid">
        <div className="panel profile-card">
          <div className="large-avatar">{initials(user?.name)}</div>
          <h3>{user?.name || "Pengguna"}</h3>
          <p>{subtitle}</p>
          <Badge>
            {fileName ? "Identitas Terverifikasi" : "Identitas Belum Diunggah"}
          </Badge>
          <hr />
          <small>ANGGOTA SEJAK</small>
          <strong>{formatMonthYear(user?.createdAt)}</strong>
        </div>
        <div className="panel profile-form">
          <h3>Data pribadi</h3>
          <div className="form-grid">
            <Field
              label="Nama lengkap"
              value={user?.name ?? ""}
              readOnly
            />
            <Field
              label={identityLabel}
              value={user?.username ?? ""}
              readOnly
            />
            <Field label="Email" value={user?.email ?? ""} readOnly />
            <Field
              label="Telepon / WhatsApp"
              value={user?.phone ?? ""}
              readOnly
            />
            <Field
              label={isExternal ? "Institusi" : "Fakultas"}
              value={user?.institution ?? ""}
              readOnly
            />
            <Field
              label={isExternal ? "Jabatan" : "Program studi"}
              value={user?.studyProgram ?? ""}
              readOnly
            />
          </div>
          <h3>Dokumen identitas</h3>
          {fileName ? (
            <div className="id-card">
              <img src="/unair-logo.png" alt="" />
              <div>
                <b>{documentLabel}</b>
                <strong>{fileName}</strong>
                <span>Sudah diunggah</span>
              </div>
            </div>
          ) : (
            <p className="muted">
              Belum ada dokumen identitas yang diunggah.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
