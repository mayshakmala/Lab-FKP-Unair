import { createHmac, timingSafeEqual } from "crypto"
import type { Prisma } from "@prisma/client"
import type { Kind } from "@/lib/flow"

export type DocKind = Kind | "laporan"
type Facts = Record<string, unknown>
type Db = Prisma.TransactionClient

function secret() {
  const value = process.env.SIGNATURE_SECRET || process.env.NEXTAUTH_SECRET
  if (!value) throw new Error("SIGNATURE_SECRET atau NEXTAUTH_SECRET belum diisi")
  return value
}

const hmac = (text: string) =>
  createHmac("sha256", secret()).update(text).digest("hex")

const same = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

type SignatureCore = {
  step: string
  signerId: number | null
  signerName: string
  signerIdentity: string
  strokes: string
  signedAt: Date
}

export type Signer = { id: number | null; name: string; identity: string }

// Segel mencakup isi dokumen dan penandatangannya. Kalau salah satu diubah
// langsung di database, segelnya tidak cocok lagi.
const seal = (kind: DocKind, id: number, facts: Facts, sig: SignatureCore) =>
  hmac(
    JSON.stringify([
      "ttd-v1",
      kind,
      id,
      facts,
      sig.step,
      sig.signerId,
      sig.signerName,
      sig.signerIdentity,
      sig.strokes,
      sig.signedAt.toISOString(),
    ])
  )

export async function sign(
  db: Db,
  kind: DocKind,
  id: number,
  facts: Facts,
  signer: Signer,
  step: string
) {
  const core: SignatureCore = {
    step,
    signerId: signer.id,
    signerName: signer.name,
    signerIdentity: signer.identity,
    strokes: "",
    signedAt: new Date(),
  }
  await db.documentSignature.create({
    data: { docType: kind, docId: id, ...core, seal: seal(kind, id, facts, core) },
  })
}

export const isSealValid = (
  kind: DocKind,
  id: number,
  facts: Facts,
  sig: SignatureCore & { seal: string }
) => same(seal(kind, id, facts, sig), sig.seal)

const PREFIX: Record<DocKind, string> = { ruang: "R", alat: "A", surat: "S", laporan: "L" }

// Kode QR satu tanda tangan. Tidak bisa ditebak tanpa kunci server.
export const signatureCode = (id: number) => `T${id}-${hmac(`tanda-tangan:${id}`).slice(0, 16)}`

export function parseSignatureCode(code: string) {
  const id = Number(/^T(\d{1,9})-[0-9a-f]{16}$/.exec(code)?.[1])
  return id && same(signatureCode(id), code) ? id : null
}

// Kode QR satu dokumen, dari dokumen yang dicetak sebelum tiap tanda tangan punya QR sendiri
export const verifyCode = (kind: DocKind, id: number) =>
  `${PREFIX[kind]}${id}-${hmac(`verifikasi:${kind}:${id}`).slice(0, 16)}`

export function parseVerifyCode(code: string) {
  const match = /^([RASL])(\d{1,9})-[0-9a-f]{16}$/.exec(code)
  if (!match) return null
  const kind = (Object.keys(PREFIX) as DocKind[]).find((k) => PREFIX[k] === match[1])!
  const id = Number(match[2])
  return same(verifyCode(kind, id), code) ? { kind, id } : null
}
