import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { ApiError, handle } from "@/lib/http"
import { notifyRole } from "@/lib/notify"
import { letterFacts, letterInclude, openLoans, requireAddress, signerOf } from "@/lib/requests"
import { sign } from "@/lib/signature"

export const dynamic = "force-dynamic"

const schema = z.object({
  purpose: z.string().trim().min(3, "Pilih keperluan").max(100),
  note: z.string().trim().max(500).optional(),
})

// Pinjaman yang masih terbuka, supaya pemohon tahu apa yang harus dibereskan
export const GET = () =>
  handle(["MAHASISWA", "EKSTERNAL"], async (user) => ({
    openLoans: await openLoans(prisma, user.id),
  }))

export const POST = (req: NextRequest) =>
  handle(["MAHASISWA", "EKSTERNAL"], async (user) => {
    const data = schema.parse(await req.json().catch(() => null))
    const letter = await prisma.$transaction(async (tx) => {
      const signer = await signerOf(tx, user.id)
      await requireAddress(tx, user.id)
      if ((await openLoans(tx, user.id)).length)
        throw new ApiError("Masih ada peminjaman yang belum selesai.", 409)
      if (await tx.clearanceLetter.findFirst({ where: { applicantId: user.id, status: { in: ["PENDING", "PENDING_KASUBAG"] } } }))
        throw new ApiError("Pengajuan Anda sebelumnya masih diproses.", 409)
      const row = await tx.clearanceLetter.create({
        data: { applicantId: user.id, purpose: data.purpose, note: data.note || null },
        include: letterInclude,
      })
      await sign(tx, "surat", row.id, letterFacts(row, "PEMOHON"), signer, "PEMOHON")
      return row
    })
    // Petugas setiap lab harus tanda tangan, sesuai formulir 015
    await notifyRole(["LABORAN"], {
      title: "Pengajuan surat bebas pinjam",
      body: `${user.name} mengajukan surat untuk ${data.purpose}.`,
      section: "persetujuan",
      open: `surat-${letter.id}`,
    })
    return NextResponse.json({ id: letter.id }, { status: 201 })
  })
