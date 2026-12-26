import type { Metadata } from "next"
import { Icon, Logo } from "@/components/lab/icons"
import { Alert } from "@/components/lab/ui"
import prisma from "@/lib/prisma"
import { kindLabel, statusMeta, stepVerb, type SignatureDto } from "@/lib/flow"
import { reportFacts } from "@/lib/report-facts"
import { loadForVerification, loadSignatures } from "@/lib/requests"
import { parseSignatureCode, parseVerifyCode } from "@/lib/signature"
import { formatDate, formatDateTime, formatFullDate, formatTime, fromWib } from "@/lib/time"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Verifikasi Dokumen Laboratorium FPK",
  robots: { index: false },
}

type Result = {
  title: string
  number: string
  rows: [string, string][]
  signatures: SignatureDto[]
  problem: string | null
}

type Target = NonNullable<ReturnType<typeof parseVerifyCode>>

// QR berisi satu tanda tangan. Kode dokumen lama tetap bisa dibuka.
async function check(code: string) {
  const id = parseSignatureCode(code)
  if (!id) {
    const target = parseVerifyCode(code)
    return { result: target && (await load(target)), signature: null }
  }
  const row = await prisma.documentSignature.findUnique({ where: { id } })
  const result = row && (await load({ kind: row.docType as Target["kind"], id: row.docId }))
  return { result, signature: result?.signatures.find((s) => s.id === id) ?? null }
}

async function load(target: Target): Promise<Result | null> {
  if (target.kind === "laporan") {
    const report = await prisma.report.findUnique({ where: { id: target.id } })
    if (!report) return null
    return {
      title: `Laporan ${kindLabel[report.kind as "ruang" | "alat"]}`,
      number: report.number,
      rows: [["Periode", `${formatDate(fromWib(report.fromDate))} – ${formatDate(fromWib(report.toDate))}`]],
      signatures: await loadSignatures("laporan", report.id, () => reportFacts(report)),
      problem: null,
    }
  }
  const request = await loadForVerification(target.kind, target.id)
  if (!request) return null
  return {
    title:
      request.kind === "ruang"
        ? "Persetujuan Penggunaan Laboratorium"
        : request.kind === "surat"
          ? "Surat Keterangan Bebas Pinjam"
          : "Peminjaman Alat Laboratorium",
    number: request.number,
    rows: [
      ["Nama", request.applicant.name],
      ...(request.kind === "surat" ? [] : [[request.kind === "ruang" ? "Laboratorium" : "Alat", request.title] as [string, string]]),
      ...(request.schedule ? [["Jadwal", request.schedule] as [string, string]] : []),
      ["Status", statusMeta[request.status].label],
    ],
    signatures: request.signatures ?? [],
    problem: request.documentHref
      ? null
      : `Status dokumen ini ${statusMeta[request.status].label.toLowerCase()}, jadi tidak berlaku.`,
  }
}

export default async function VerifyPage({ params }: { params: { code: string } }) {
  const { result, signature } = await check(params.code)
  const broken = result?.signatures.some((s) => !s.valid)
  const problem = !result
    ? "Kode ini tidak cocok dengan dokumen mana pun."
    : broken
      ? "Isi dokumen berubah setelah ditandatangani."
      : !result.signatures.length
        ? "Dokumen ini tidak punya tanda tangan digital."
        : signature
          ? null
          : result.problem
  return (
    <main className="auth-page">
      <section className="auth-card verify">
        <Logo />
        <div className={`verify-mark ${problem ? "bad" : "ok"}`}>
          <Icon name={problem ? "alert" : "check"} size={30} />
        </div>
        <h1>{problem ? "Tidak sah" : signature ? "Tanda tangan sah" : "Dokumen asli dan sah"}</h1>
        <p className="muted">
          {problem ?? "Isi dan semua tanda tangannya cocok dengan catatan Laboratorium FPK."}
        </p>
        {signature && (
          <div className="verify-signer">
            <span>{stepVerb(signature.step)}</span>
            <strong>{signature.name}</strong>
            <span>
              {signature.label}
              {signature.identity && `, ${signature.identity}`}
            </span>
            <time>
              {formatFullDate(signature.signedAt)}, pukul {formatTime(signature.signedAt)} WIB
            </time>
            {signature.witness && <small>Disetujui langsung di depan petugas lab {signature.witness}</small>}
          </div>
        )}
        {signature && result?.problem && <Alert tone="warn">{result.problem}</Alert>}
        {result && (
          <>
            <dl className="details">
              <div className="detail">
                <dt>Dokumen</dt>
                <dd>
                  {result.title}
                  <small className="mono">{result.number}</small>
                </dd>
              </div>
              {result.rows.map(([label, value]) => (
                <div className="detail" key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <h2 className="section-title">Semua tanda tangan di dokumen ini</h2>
            <ul className="lines">
              {result.signatures.map((s) => (
                <li key={s.step}>
                  <span>
                    <strong>{s.name}</strong>
                    <small>
                      {s.label}, {formatDateTime(s.signedAt)}
                    </small>
                  </span>
                  <span className={s.valid ? "seal ok" : "seal bad"}>
                    <Icon name={s.valid ? "check" : "alert"} size={13} />
                    {s.valid ? "Sah" : "Tidak cocok"}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </main>
  )
}
