import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import type { ReactNode } from "react"
import QRCode from "qrcode"
import { PrintButton } from "@/components/lab/print-button"
import { SignatureImage } from "@/components/lab/signature"
import prisma from "@/lib/prisma"
import { getCurrentUser } from "@/lib/current-user"
import { conditionLabel, kindLabel, type RequestDto, type SignatureDto } from "@/lib/flow"
import type { CurrentUser } from "@/lib/http"
import { reportFacts } from "@/lib/report-facts"
import { buildReport, reportSchema, type ReportSummary } from "@/lib/reports"
import { documentUrl, loadRequest, loadSignatures } from "@/lib/requests"
import type { DocKind } from "@/lib/signature"
import { formatDate, formatDateTime, formatFullDate, formatTime, fromWib } from "@/lib/time"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Dokumen Laboratorium FPK" }

type Props = {
  params: { kind: string; id: string }
  searchParams: Record<string, string>
}

export default async function DocumentPage({ params, searchParams }: Props) {
  const user = (await getCurrentUser()) as CurrentUser | null
  if (!user) redirect("/login")
  if (params.kind === "laporan") {
    if (!["LABORAN", "KASUBAG_SARPRAS", "WADEK"].includes(user.role)) notFound()
    return params.id === "pratinjau" ? (
      <ReportDraft query={searchParams} />
    ) : (
      <ReportDocument id={Number(params.id)} />
    )
  }
  const id = Number(params.id)
  if (!["ruang", "alat", "surat"].includes(params.kind) || !Number.isInteger(id)) notFound()
  const request = await loadRequest(params.kind as RequestDto["kind"], id, user).catch(() => null)
  if (!request?.documentHref) notFound()
  return <RequestDocument request={request} />
}

async function Paper({
  title,
  form,
  number,
  numberLabel = "Nomor",
  issuedAt,
  signatures = [],
  verify,
  wide = false,
  children,
}: {
  title: string
  form?: string
  number: string
  numberLabel?: string
  issuedAt?: string
  signatures?: SignatureDto[]
  verify?: { kind: DocKind; id: number }
  wide?: boolean
  children: ReactNode
}) {
  const url = verify ? documentUrl(verify.kind, verify.id) : null
  const qr = url ? await QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M" }) : null
  return (
    <main className={`paper-page${wide ? " wide" : ""}`}>
      <div className="paper-tools">
        <PrintButton />
      </div>
      <article className="paper">
        <header>
          <div className="paper-logo">
            <img src="/unair-logo-kecil.png" alt="" width={58} height={58} />
            <strong>
              FAKULTAS PERIKANAN
              <br />
              DAN KELAUTAN UNAIR
            </strong>
          </div>
          <h1>{title}</h1>
          <dl>
            {form && <div>No. Form: {form}</div>}
            {issuedAt && <div>Tanggal terbit: {formatDate(issuedAt)}</div>}
            <div>
              {numberLabel}:<br />
              <b>{number}</b>
            </div>
          </dl>
        </header>
        {children}
        {signatures.length > 0 && (
          <Signatures items={signatures.map((s) => ({ heading: s.label, signature: s }))} />
        )}
        {qr && url && (
          <footer>
            <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
            <p>
              Dokumen ini ditandatangani secara digital. Pindai kode QR untuk memeriksa keasliannya, atau buka
              <br />
              <span className="mono">{url}</span>
            </p>
          </footer>
        )}
      </article>
    </main>
  )
}

type Signed = { heading: string; signature: SignatureDto | undefined; idLabel?: string }

// Kolom tanda tangan seperti di formulir: jabatan, tanda tangan, nama, NIP/NIK
const Signatures = ({ items }: { items: Signed[] }) => (
  <section className="paper-signatures">
    {items.map(
      ({ heading, signature: s, idLabel = "NIP/NIK" }) =>
        s && (
          <figure key={heading}>
            <figcaption>{heading}</figcaption>
            <SignatureImage strokes={s.strokes} label={`Tanda tangan ${s.name}`} />
            <strong>{s.name}</strong>
            <span>
              {idLabel} {s.identity || "-"}
            </span>
            <small>{formatDateTime(s.signedAt)}</small>
            {!s.valid && <small className="danger-text">Segel tidak cocok</small>}
          </figure>
        )
    )}
  </section>
)

const Rows = ({ rows }: { rows: [string, ReactNode][] }) => (
  <table className="paper-rows">
    <tbody>
      {rows.map(([label, value]) => (
        <tr key={label}>
          <th>{label}</th>
          <td>{value}</td>
        </tr>
      ))}
    </tbody>
  </table>
)

function People({ request }: { request: RequestDto }) {
  return (
    <ol className="paper-people">
      {[request.applicant, ...request.members].map((p, i) => (
        <li key={i}>
          {p.name} ({p.identity})
        </li>
      ))}
    </ol>
  )
}

const Rules = ({ title, items }: { title: string; items: ReactNode[] }) => (
  <section className="paper-rules">
    <strong>{title}</strong>
    <ol>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ol>
  </section>
)

const team = (request: RequestDto): [string, ReactNode][] =>
  request.members.length ? [["Anggota", <People key="p" request={request} />]] : []

// Susunan, nomor form, dan ketentuannya mengikuti formulir kertas FPK
function RequestDocument({ request }: { request: RequestDto }) {
  const by = (step: string) => request.signatures?.find((s) => s.step === step)
  const { applicant } = request
  const common = {
    number: request.number,
    issuedAt: (by("KASUBAG") ?? by("SERAH"))?.signedAt,
    verify: { kind: request.kind, id: request.id },
  }
  const laboran = by("LABORAN")
  const checked = laboran && (
    <p className="paper-note">
      Jadwal dan ketersediaan diperiksa {laboran.name}
      {laboran.identity && ` (${laboran.identity})`}, {formatDateTime(laboran.signedAt)}.
    </p>
  )
  const kasubag: Signed = { heading: "Kasubag Sarana dan Prasarana", signature: by("KASUBAG") }
  const contact: [string, ReactNode][] = [
    ["Nama", applicant.name],
    ["NIP/NIK/NIM", applicant.identity],
    ["Program studi", applicant.studyProgram || "-"],
    ["Alamat", applicant.address ?? "-"],
    ["Instansi", applicant.institution ?? "-"],
    ["No. Telp/HP", applicant.phone || "-"],
  ]
  const finished = request.status === "SELESAI"
  const officer = by("KEMBALI")

  if (request.kind === "ruang" && request.isResearch)
    return (
      <Paper
        title="Penggunaan Sarana Prasarana untuk Penelitian/Praktikum"
        form="014/PSPP/SP/2014"
        numberLabel="No. Izin Penggunaan"
        {...common}
      >
        <Rows
          rows={[
            ...contact,
            ["Kegiatan", request.activity],
            ...(request.purpose ? [["Keterangan", request.purpose] as [string, string]] : []),
            ["Tempat", request.title],
            ["Tanggal pelaksanaan", request.schedule],
            ...team(request),
          ]}
        />
        <Rules
          title="Dengan ketentuan sebagai berikut:"
          items={[
            "Pengguna selama melaksanakan kegiatan wajib ikut menjaga keamanan dan kebersihan tempat penelitian/praktikum.",
            "Kegiatan pada hari libur/besar wajib diberitahukan ke petugas jaga gedung FPK Unair, minimal 1 (satu) hari sebelum pelaksanaan.",
            <>
              Pengguna wajib menyerahkan <b>KTM/KTP asli</b> kepada Kasubag Sarana dan Prasarana, dan dapat diambil
              setelah ada <b>tanda bukti telah selesai penggunaan sarana prasarana</b> dari petugas laboratorium.
            </>,
            "Pengguna wajib menaati peraturan yang berlaku di FPK Unair.",
          ]}
        />
        {checked}
        <Signatures
          items={[
            kasubag,
            { heading: "Dosen Pembimbing", signature: by("DOSEN") },
            { heading: "Pengguna", signature: by("PEMOHON"), idLabel: "NIP/NIK/NIM" },
          ]}
        />
        {finished && officer && (
          <section className="paper-receipt">
            <h2>Tanda Bukti Telah Selesai Penggunaan Sarana Prasarana FPK Unair</h2>
            <p>
              Selesai pada {formatFullDate(officer.signedAt)}. Penggunaan sarana prasarana tersebut telah selesai kami
              gunakan <b>dalam kondisi baik dan sudah dicek oleh petugas lab</b>.
            </p>
            <Signatures
              items={[
                { heading: "Pengguna", signature: by("KEMBALI_PEMOHON"), idLabel: "NIP/NIK/NIM" },
                { heading: "Petugas Lab", signature: officer },
              ]}
            />
          </section>
        )}
      </Paper>
    )

  if (request.kind === "ruang")
    return (
      <Paper
        title="Persetujuan Penggunaan Fasilitas Sarana Prasarana untuk Kegiatan Akademik dan Non Akademik di FPK Unair"
        form="003/FPK/SP/2014"
        {...common}
      >
        <p>
          Yang bertanda tangan di bawah ini menyetujui penggunaan fasilitas sarana prasarana untuk{" "}
          <b>{request.activity ?? request.purpose}</b>.
        </p>
        <Rows
          rows={[
            ["Hari/Tanggal", formatFullDate(request.startAt!)],
            ["Waktu", `${formatTime(request.startAt!)}–${formatTime(request.endAt!)} WIB`],
            ["Tempat", request.title],
            ["Nama", applicant.name],
            ["NIP/NIK/NIM", applicant.identity],
            ["No. HP", applicant.phone || "-"],
            ...(request.activity && request.purpose ? [["Keterangan", request.purpose] as [string, string]] : []),
            ...team(request),
          ]}
        />
        {checked}
        <Signatures
          items={[{ heading: "Mengetahui, Dosen Pembimbing/Pengajar", signature: by("DOSEN") }, kasubag]}
        />
        <Rules
          title="Catatan:"
          items={[
            "Pengguna bisa berkoordinasi dengan penanggung jawab ruangan/lokasi. Jika ada perubahan atau pembatalan jadwal dan tempat, hubungi Bag. Sarana dan Prasarana FPK Unair.",
            "Mahasiswa tidak diperkenankan menggunakan jasa operator dari luar FPK Unair pada saat presentasi.",
            "Pengguna wajib menaati ketentuan dan peraturan yang berlaku di FPK Unair.",
          ]}
        />
      </Paper>
    )

  if (request.kind === "surat")
    return (
      <Paper
        title="Surat Keterangan Bebas Pinjaman Administrasi, Alat dan Bahan Laboratorium"
        form="015/SKBPAABL/SIP/2014"
        {...common}
      >
        <p>Yang bertanda tangan di bawah ini menerangkan bahwa:</p>
        <Rows
          rows={[
            ["Nama", applicant.name],
            ["NIM/NIP/NIK", applicant.identity],
            ["Alamat", applicant.address ?? "-"],
            ["No. HP", applicant.phone || "-"],
            ["Keperluan", request.purpose],
          ]}
        />
        <p>
          Yang bersangkutan <b>tidak</b> mempunyai pinjaman administrasi, alat dan bahan pada Laboratorium Pendidikan
          Perikanan Fakultas Perikanan dan Kelautan Universitas Airlangga. Demikian surat keterangan ini dibuat untuk
          dapat dipergunakan seperlunya.
        </p>
        <Signatures
          items={[
            { ...kasubag, heading: "Mengetahui, Kasubag Sarana dan Prasarana" },
            ...(request.signatures ?? [])
              .filter((s) => s.step.startsWith("LAB-"))
              .map((s) => ({ heading: s.label, signature: s })),
          ]}
        />
      </Paper>
    )

  return (
    <Paper
      title="Permohonan Peminjaman Alat/Barang di Laboratorium Pendidikan Fakultas Perikanan dan Kelautan Universitas Airlangga"
      form="004/PPAL/SP/2014"
      numberLabel="No. Daftar Peminjaman"
      {...common}
    >
      <Rows rows={[...contact, ["Keperluan", request.purpose || "-"], ...team(request)]} />
      <p>
        Bersama ini kami mengajukan permohonan peminjaman alat/barang di{" "}
        <b>{request.lab ? `${request.lab.name} (${request.lab.code})` : "Laboratorium Pendidikan"}</b> pada{" "}
        <b>{request.schedule}</b>, dengan rincian dan ketentuan sebagai berikut:
      </p>
      <table className="paper-table small">
        <thead>
          <tr>
            <th>No.</th>
            <th>Nama alat/barang</th>
            <th>No. kode</th>
            <th>Jumlah</th>
            <th>Keterangan</th>
          </tr>
        </thead>
        <tbody>
          {request.items!.map((item, i) => (
            <tr key={item.equipmentId}>
              <td>{i + 1}</td>
              <td>{item.name}</td>
              <td className="mono">{item.units.map((u) => u.code).join(", ") || "Diisi saat penyerahan"}</td>
              <td>{item.quantity}</td>
              <td>
                {finished
                  ? `Kembali ${[...new Set(item.units.map((u) => conditionLabel[u.conditionReturn ?? "BAIK"].toLowerCase()))].join(", ")}`
                  : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Rules
        title="Ketentuan:"
        items={[
          "Peminjam bertanggung jawab atas segala kerusakan dan kehilangan selama pemakaian peralatan/barang.",
          request.isWalkIn ? (
            "Peminjam menitipkan KTM/KTP asli kepada petugas lab dan mengembalikan alat pada hari yang sama."
          ) : (
            <>
              Peminjam wajib menyerahkan <b>KTM/KTP asli</b> kepada Kasubag Sarana dan Prasarana, dan dapat diambil
              setelah ada <b>Surat Keterangan Bebas Pinjaman Administrasi, Alat/Barang</b>.
            </>
          ),
          "Peminjam wajib mengisi log book penggunaan alat/barang dan menaati peraturan yang berlaku di FPK Unair.",
        ]}
      />
      {checked}
      <Signatures
        items={[
          kasubag,
          { heading: "Dosen Pembimbing", signature: by("DOSEN") },
          { heading: "Petugas Lab, penyerahan alat", signature: by("SERAH") },
          { heading: "Peminjam", signature: by("PEMOHON"), idLabel: "NIP/NIK/NIM" },
        ]}
      />
      {finished && officer && (
        <section className="paper-receipt">
          <h2>Tanda Bukti Pengembalian Alat/Barang Laboratorium FPK Unair</h2>
          <p>
            Dikembalikan pada {formatFullDate(officer.signedAt)}.{" "}
            {request.resolvedNote
              ? `Catatan: ${request.issueNote}. Diselesaikan: ${request.resolvedNote}.`
              : "Alat/barang tersebut telah kami kembalikan dalam kondisi baik dan telah dicek oleh petugas lab."}
          </p>
          <Signatures
            items={[
              { heading: "Peminjam", signature: by("KEMBALI_PEMOHON"), idLabel: "NIP/NIK/NIM" },
              { heading: "Petugas Lab", signature: officer },
            ]}
          />
        </section>
      )}
    </Paper>
  )
}

const Summary = ({ items }: { items: ReportSummary }) => (
  <Rows rows={items.map((s) => [s.label, s.value])} />
)

async function ReportDocument({ id }: { id: number }) {
  const report = Number.isInteger(id) ? await prisma.report.findUnique({ where: { id } }) : null
  if (!report) notFound()
  const lab = report.labId ? await prisma.lab.findUnique({ where: { id: report.labId } }) : null
  const signatures = await loadSignatures("laporan", id, () => reportFacts(report))
  return (
    <Paper
      title={`Laporan ${kindLabel[report.kind as "ruang" | "alat"]}`}
      number={report.number}
      signatures={signatures}
      verify={{ kind: "laporan", id }}
    >
      <Rows
        rows={[
          ["Periode", `${formatDate(fromWib(report.fromDate))} – ${formatDate(fromWib(report.toDate))}`],
          ...(lab ? [["Laboratorium", lab.name] as [string, string]] : []),
        ]}
      />
      <Summary items={JSON.parse(report.summary)} />
      <p>Ringkasan ini dikunci pada saat laporan diterima dan ditandatangani Wakil Dekan.</p>
    </Paper>
  )
}

async function ReportDraft({ query }: { query: Record<string, string> }) {
  const parsed = reportSchema.safeParse(query)
  if (!parsed.success) notFound()
  const input = parsed.data
  const data = await buildReport(input)
  return (
    <Paper title={`Laporan ${kindLabel[input.kind]}`} number="Belum ditandatangani" wide>
      <Rows rows={[["Periode", `${formatDate(fromWib(input.from))} – ${formatDate(fromWib(input.to))}`]]} />
      <Summary items={data.summary} />
      <table className="paper-table small">
        <thead>
          <tr>
            {data.columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Paper>
  )
}
