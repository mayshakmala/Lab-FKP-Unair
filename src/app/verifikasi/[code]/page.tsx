import type { Metadata } from "next"
import { Icon, Logo } from "@/components/lab/icons"
import prisma from "@/lib/prisma"
import { kindLabel, statusMeta, type SignatureDto } from "@/lib/flow"
import { reportFacts } from "@/lib/report-facts"
import { loadForVerification, loadSignatures } from "@/lib/requests"
import { parseVerifyCode } from "@/lib/signature"
import { formatDate, formatDateTime, fromWib } from "@/lib/time"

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

async function check(code: string): Promise<Result | null> {
  const target = parseVerifyCode(code)
  if (!target) return null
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
  const result = await check(params.code)
  const broken = result?.signatures.some((s) => !s.valid)
  const problem = !result
    ? "Kode ini tidak cocok dengan dokumen mana pun."
    : broken
      ? "Isi dokumen berubah setelah ditandatangani."
      : !result.signatures.length
        ? "Dokumen ini tidak punya tanda tangan digital."
        : result.problem
  return (
    <main className="auth-page">
      <section className="auth-card verify">
        <Logo />
        <div className={`verify-mark ${problem ? "bad" : "ok"}`}>
          <Icon name={problem ? "alert" : "check"} size={30} />
        </div>
        <h1>{problem ? "Dokumen tidak sah" : "Dokumen asli dan sah"}</h1>
        <p className="muted">
          {problem ?? "Isi dan semua tanda tangannya cocok dengan catatan Laboratorium FPK."}
        </p>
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
