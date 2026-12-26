import { NextRequest } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { ApiError, handle } from "@/lib/http"

const schema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter").max(100),
  nip: z.string().trim().max(40),
})

// Nama dan NIP/NIK yang tercetak di surat
export const PATCH = (req: NextRequest, { params }: { params: { id: string } }) =>
  handle(["KASUBAG_SARPRAS"], async () => {
    const { name, nip } = schema.parse(await req.json().catch(() => null))
    const { count } = await prisma.user.updateMany({
      where: { id: Number(params.id) || 0, role: { notIn: ["MAHASISWA", "EKSTERNAL"] } },
      data: { name, nip: nip || null },
    })
    if (!count) throw new ApiError("Akun tidak ditemukan", 404)
    return { ok: true }
  })
