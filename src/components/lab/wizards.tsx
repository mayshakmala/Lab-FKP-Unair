"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { Icon } from "@/components/lab/icons"
import {
  Badge,
  Button,
  Confirmation,
  EmptyState,
  Field,
  Member,
  RequestRows,
  RequestTable,
  ReviewCard,
  Stepper,
} from "@/components/lab/ui"
import { equipment, labList } from "@/lib/lab"

type Go = (section: string) => void

function TeamMembers({
  defaultName,
  defaultId,
  idLabel,
}: {
  defaultName: string
  defaultId: string
  idLabel: string
}) {
  const [members, setMembers] = useState<{ name: string; id: string }[]>([])
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState("")
  const [id, setId] = useState("")

  const reset = () => {
    setAdding(false)
    setName("")
    setId("")
  }

  const addMember = () => {
    if (!name.trim() || !id.trim()) return
    setMembers([...members, { name: name.trim(), id: id.trim() }])
    reset()
  }

  return (
    <>
      <Member name={defaultName} id={defaultId} idLabel={idLabel} lead />
      {members.map((member, index) => (
        <Member
          key={`${member.id}-${index}`}
          name={member.name}
          id={member.id}
          idLabel={idLabel}
          onRemove={() =>
            setMembers(members.filter((_, position) => position !== index))
          }
        />
      ))}
      {adding ? (
        <div className="member-form">
          <label className="field">
            <span>Nama anggota</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nama lengkap"
            />
          </label>
          <label className="field">
            <span>{idLabel}</span>
            <input
              value={id}
              onChange={(event) => setId(event.target.value)}
              placeholder={idLabel}
            />
          </label>
          <div className="member-form-actions">
            <Button variant="secondary" onClick={reset}>
              Batal
            </Button>
            <Button onClick={addMember} disabled={!name.trim() || !id.trim()}>
              Simpan anggota
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="add-row"
          onClick={() => setAdding(true)}
        >
          + Tambah Anggota
        </button>
      )}
    </>
  )
}

export function RoomForm({ go }: { go: Go }) {
  const { data: session } = useSession()
  const [step, setStep] = useState(1)
  const [afterHours, setAfterHours] = useState(false)
  const applicant = session?.user
  const documentLabel =
    applicant?.role === "EKSTERNAL"
      ? "KARTU TANDA PENDUDUK"
      : "KARTU TANDA MAHASISWA"

  if (step === 5)
    return (
      <Confirmation
        type="room"
        email={applicant?.email}
        onView={() => go("request")}
      />
    )

  return (
    <section className="form-page">
      <div className="form-title">
        <div>
          <div className="eyebrow">PEMINJAMAN LAB BARU</div>
          <h2>Peminjaman Laboratorium</h2>
          <p>
            Ajukan peminjaman laboratorium untuk kegiatan di dalam maupun di
            luar jam kuliah.
          </p>
        </div>
        <Badge>Draft</Badge>
      </div>
      <Stepper
        step={step}
        labels={[
          "Laboratorium & Jadwal",
          "Anggota Tim",
          "Detail Kegiatan",
          "Tinjau & Tanda Tangan",
        ]}
      />
      <div className="form-card">
        {step === 1 && (
          <>
            <h3>Pilih laboratorium dan jadwal</h3>
            <p className="muted">
              Ketersediaan diperiksa berdasarkan jadwal yang Disetujui dan
              Pending.
            </p>
            <div className="form-grid">
              <label className="field full">
                <span>Laboratorium</span>
                <select>
                  {labList.map((lab) => (
                    <option key={lab}>{lab}</option>
                  ))}
                </select>
              </label>
              <Field label="Tanggal" type="date" />
              <div className="split full">
                <Field label="Waktu mulai" type="time" />
                <Field label="Waktu selesai" type="time" />
              </div>
              <label className="check full">
                <input
                  checked={afterHours}
                  onChange={(event) => setAfterHours(event.target.checked)}
                  type="checkbox"
                />{" "}
                Perpanjang jadwal ini melewati pukul 17.00
              </label>
              <label className="field full">
                <span>Tujuan / deskripsi</span>
                <textarea placeholder="Jelaskan tujuan penggunaan laboratorium." />
              </label>
            </div>
            <div className="availability">
              <Icon name="clock" />
              <div>
                <strong>Ketersediaan akan diperiksa</strong>
                <span>
                  Jadwal yang Anda pilih akan diverifikasi oleh Laboran.
                </span>
              </div>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h3>Tambahkan semua Anggota Tim</h3>
            <p className="muted">
              Setiap orang yang memasuki laboratorium wajib dicantumkan.
            </p>
            <TeamMembers
              defaultName={applicant?.name || "Pengguna"}
              defaultId={applicant?.username || "-"}
              idLabel={applicant?.role === "EKSTERNAL" ? "NIP / NIK" : "NIM"}
            />
          </>
        )}
        {step === 3 && (
          <>
            <h3>Detail kegiatan</h3>
            {afterHours ? (
              <>
                <div className="alert info">
                  <Icon name="clock" />
                  <p>
                    <strong>
                      Jadwal Anda melewati jam kuliah. Mohon lengkapi jenis
                      kegiatan dan judul. Satpam akan menerima informasi jadwal
                      ini.
                    </strong>
                  </p>
                </div>
                <div className="time-split">
                  <div>
                    <span>DALAM JAM KULIAH</span>
                    <b>Sesuai jadwal yang dipilih</b>
                    <small>Dipantau oleh Penjaga Lab</small>
                  </div>
                  <Icon name="arrow" />
                  <div>
                    <span>DI LUAR JAM KULIAH</span>
                    <b>Sesuai jadwal yang dipilih</b>
                    <small>Dipantau oleh Satpam</small>
                  </div>
                </div>
                <div className="form-grid">
                  <label className="field">
                    <span>Jenis Kegiatan</span>
                    <select>
                      <option>Seminar Proposal</option>
                      <option>Ujian PKL</option>
                      <option>Seminar Hasil</option>
                      <option>Ujian Skripsi</option>
                      <option>Kuliah</option>
                    </select>
                  </label>
                  <Field
                    label="Judul"
                    placeholder="Judul kegiatan"
                  />
                </div>
              </>
            ) : (
              <div className="empty">
                <div>
                  <Icon name="check" />
                </div>
                <h3>Tidak ada detail tambahan yang diperlukan</h3>
                <p>
                  Jadwal Anda sepenuhnya berada dalam jam kuliah. Lanjutkan
                  untuk meninjau.
                </p>
              </div>
            )}
          </>
        )}
        {step === 4 && (
          <ReviewCard
            kind="Peminjaman Lab"
            afterHours={afterHours}
            memberName={applicant?.name || "Pengguna"}
            memberId={applicant?.username || "-"}
            memberCount={0}
            labName="Belum dipilih"
            schedule="Belum dijadwalkan"
            documentLabel={documentLabel}
            signedAt="belum ditandatangani"
          />
        )}
      </div>
      <div className="wizard-actions">
        {step > 1 && (
          <Button variant="secondary" onClick={() => setStep(step - 1)}>
            Kembali
          </Button>
        )}
        <span />
        <Button onClick={() => setStep(step + 1)}>
          {step === 4 ? "Submit Request" : "Lanjutkan"} <Icon name="arrow" />
        </Button>
      </div>
    </section>
  )
}

export function EquipmentForm({
  walkin = false,
  go,
}: {
  walkin?: boolean
  go: Go
}) {
  const { data: session } = useSession()
  const [step, setStep] = useState(walkin ? 3 : 1)
  const [loanJenis, setLoanJenis] = useState("Harian")
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [dateStart, setDateStart] = useState("")
  const [dateEnd, setDateEnd] = useState("")
  const [timeStart, setTimeStart] = useState("")
  const [timeEnd, setTimeEnd] = useState("")
  const applicant = session?.user
  const documentLabel =
    applicant?.role === "EKSTERNAL"
      ? "KARTU TANDA PENDUDUK"
      : "KARTU TANDA MAHASISWA"
  const memberName = walkin
    ? "Pemohon walk-in"
    : applicant?.name || "Pengguna"
  const memberId = walkin ? "-" : applicant?.username || "-"
  const memberIdLabel = walkin
    ? "ID"
    : applicant?.role === "EKSTERNAL"
      ? "NIP / NIK"
      : "NIM"
  const schedule = [
    dateStart || "Tanggal belum dipilih",
    timeStart || timeEnd
      ? `${timeStart || "--.--"} – ${timeEnd || "--.--"} WIB`
      : null,
    loanJenis === "Penelitian" && dateEnd ? `s.d. ${dateEnd}` : null,
  ]
    .filter(Boolean)
    .join(" • ")

  if (step === 5)
    return (
      <Confirmation
        type="loan"
        email={walkin ? undefined : applicant?.email}
        onView={() => go(walkin ? "pemantauan" : "request")}
      />
    )

  return (
    <section className="form-page">
      <div className="form-title">
        <div>
          <div className="eyebrow">
            {walkin ? "LAYANAN LABORAN" : "REQUEST ALAT BARU"}
          </div>
          <h2>{walkin ? "Peminjaman Walk-in" : "Peminjaman Alat"}</h2>
          <p>
            {walkin
              ? "Buat peminjaman mendadak dan tetapkan unit barang."
              : "Pesan alat berdasarkan ketersediaan terkini."}
          </p>
        </div>
        <Badge>{walkin ? "Mendesak" : "Draft"}</Badge>
      </div>
      <Stepper
        step={step}
        labels={[
          "Jenis Peminjaman",
          "Anggota Tim",
          "Pilih Alat",
          "Tinjau & Tanda Tangan",
        ]}
      />
      <div className="form-card equipment-form">
        {step === 1 && (
          <>
            <h3>Pilih jenis peminjaman</h3>
            <div className="choice-grid">
              {["Harian", "Penelitian"].map((type) => (
                <button
                  key={type}
                  className={loanJenis === type ? "selected" : ""}
                  onClick={() => setLoanJenis(type)}
                >
                  <Icon
                    name={type === "Harian" ? "clock" : "calendar"}
                    size={24}
                  />
                  <strong>{type}</strong>
                  <span>
                    {type === "Harian"
                      ? "Waktu mulai dan selesai tepat pada satu hari"
                      : "Peminjaman penelitian mengunci stok barang selama periode penelitian. Anda wajib Check-in setiap pagi sebelum pukul 09.00."}
                  </span>
                  <i />
                </button>
              ))}
            </div>
            <div className="form-grid">
              <Field
                label="Tanggal mulai"
                type="date"
                value={dateStart}
                onChange={setDateStart}
              />
              {loanJenis === "Penelitian" && (
                <Field
                  label="Tanggal selesai"
                  type="date"
                  value={dateEnd}
                  onChange={setDateEnd}
                />
              )}
              <div className="split full">
                <Field
                  label="Jam mulai"
                  type="time"
                  value={timeStart}
                  onChange={setTimeStart}
                />
                <Field
                  label="Jam selesai"
                  type="time"
                  value={timeEnd}
                  onChange={setTimeEnd}
                />
              </div>
            </div>
            <div className="rule-note">
              <Icon name="clock" />
              <p>
                <b>Ketentuan Request H-3</b>
                <span>
                  Request harus diajukan minimal 3 hari sebelum tanggal
                  peminjaman. Untuk kebutuhan mendadak, silakan datang langsung
                  ke Laboran.
                </span>
              </p>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h3>Tambahkan semua Anggota Tim</h3>
            <TeamMembers
              defaultName={memberName}
              defaultId={memberId}
              idLabel={memberIdLabel}
            />
          </>
        )}
        {step === 3 && (
          <>
            <div className="catalog-head">
              <div>
                <h3>Pilih alat</h3>
                <p>Stok alat yang tersedia saat ini.</p>
              </div>
              <div className="search">
                <Icon name="search" />
                <input placeholder="Cari nama alat..." />
              </div>
            </div>
            <div className="catalog-layout">
              <div className="catalog">
                {equipment.map((item) => {
                  const available = !item.stock.endsWith("/ 0")
                  const qty = selected[item.name] || 0
                  return (
                    <article className="item-card" key={item.name}>
                      <div className="photo">
                        <img src={item.photo} alt={item.name} />
                        {!available && <Badge>Tidak Tersedia</Badge>}
                      </div>
                      <div>
                        <span>{item.cat}</span>
                        <h4>{item.name}</h4>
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
                        <div className="qty">
                          <span>Jumlah</span>
                          <div>
                            <button
                              disabled={!qty}
                              onClick={() =>
                                setSelected({
                                  ...selected,
                                  [item.name]: Math.max(0, qty - 1),
                                })
                              }
                            >
                              −
                            </button>
                            <b>{qty}</b>
                            <button
                              disabled={!available}
                              onClick={() =>
                                setSelected({
                                  ...selected,
                                  [item.name]: qty + 1,
                                })
                              }
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
              <aside className="cart">
                <div>
                  <h3>Barang dipilih</h3>
                  <Badge>
                    {Object.values(selected).reduce((a, b) => a + b, 0)} barang
                  </Badge>
                </div>
                {Object.entries(selected).filter(([, q]) => q > 0).length ? (
                  Object.entries(selected)
                    .filter(([, q]) => q > 0)
                    .map(([name, qty]) => (
                      <p key={name}>
                        <span>
                          {name}
                          <small>Jumlah {qty}</small>
                        </span>
                        <b>× {qty}</b>
                      </p>
                    ))
                ) : (
                  <div className="cart-empty">
                    <Icon name="box" />
                    <span>Belum ada barang yang dipilih</span>
                  </div>
                )}
                <small>
                  Kode Barang ditetapkan oleh Laboran saat penyerahan.
                </small>
              </aside>
            </div>
          </>
        )}
        {step === 4 && (
          <ReviewCard
            kind={`Peminjaman Alat ${loanJenis}`}
            memberName={memberName}
            memberId={memberId}
            memberCount={0}
            labName="Belum dipilih"
            schedule={schedule}
            documentLabel={documentLabel}
            signedAt="belum ditandatangani"
          />
        )}
      </div>
      <div className="wizard-actions">
        {step > 1 && (
          <Button variant="secondary" onClick={() => setStep(step - 1)}>
            Kembali
          </Button>
        )}
        <span />
        <Button onClick={() => setStep(step + 1)}>
          {step === 4
            ? walkin
              ? "Buat & serahkan"
              : "Submit Request"
            : "Lanjutkan"}{" "}
          <Icon name="arrow" />
        </Button>
      </div>
    </section>
  )
}

export function CheckIn({ staff, go }: { staff: boolean; go?: Go }) {
  if (!staff) {
    return (
      <section>
        <div className="page-heading">
          <div>
            <div className="eyebrow">CHECK-IN HARIAN</div>
            <h2>Check-in Harian Penelitian</h2>
            <p>Belum ada peminjaman penelitian aktif.</p>
          </div>
        </div>
        <div className="panel">
          <EmptyState
            icon="calendar"
            title="Belum ada peminjaman penelitian aktif"
            description="Check-in harian akan tersedia di sini setelah peminjaman penelitian Anda disetujui."
            action={
              go ? (
                <Button
                  variant="secondary"
                  onClick={() => go("peminjaman-alat")}
                >
                  Ajukan peminjaman alat
                </Button>
              ) : undefined
            }
          />
        </div>
      </section>
    )
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <div className="eyebrow">CHECK-IN PENELITIAN</div>
          <h2>Check-in Penelitian</h2>
          <p>Status langsung peminjam penelitian aktif.</p>
        </div>
      </div>
      <RequestTable title="Status Check-in hari ini" />
    </section>
  )
}

export function Laporan() {
  const [generated, setGenerated] = useState(false)
  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Buat Laporan Riwayat</h2>
          <p>
            Buat dan ekspor catatan laboratorium fakultas yang terverifikasi.
          </p>
        </div>
      </div>
      <div className="panel report-form">
        <div className="form-grid">
          <label className="field">
            <span>Jenis laporan</span>
            <select>
              <option>Peminjaman Alat</option>
              <option>Peminjaman Lab</option>
            </select>
          </label>
          <label className="field">
            <span>Laboratorium</span>
            <select>
              <option>Semua laboratorium</option>
              <option>Laboratorium Kimia dan Analisis</option>
            </select>
          </label>
          <Field label="Tanggal mulai" type="date" value="2026-09-01" />
          <Field label="Tanggal selesai" type="date" value="2026-10-12" />
          <label className="field full">
            <span>Status</span>
            <select>
              <option>Semua status</option>
              <option>Selesai</option>
              <option>Pengembalian Belum Lengkap</option>
            </select>
          </label>
        </div>
        <Button onClick={() => setGenerated(true)}>Buat laporan</Button>
      </div>
      {generated && (
        <div className="panel report-results">
          <div className="panel-head">
            <div>
              <h3>Riwayat Peminjaman Alat</h3>
              <p>1 September–12 Oktober 2026 · 184 data</p>
            </div>
            <div>
              <Button variant="secondary">
                <Icon name="download" /> PDF
              </Button>{" "}
              <Button variant="secondary">
                <Icon name="download" /> XLSX
              </Button>
            </div>
          </div>
          <RequestRows />
          <div className="report-accept">
            <p>
              <strong>Ringkasan laporan siap ditinjau</strong>
              <span>184 peminjaman · 412 barang · 3 masalah tercatat</span>
            </p>
            <Button>Terima ringkasan laporan</Button>
          </div>
        </div>
      )}
    </section>
  )
}
