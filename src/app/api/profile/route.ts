import { NextRequest } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { isApplicant } from "@/lib/flow"
import { ApiError, handle } from "@/lib/http"

export const dynamic = "force-dynamic"

const select = { phone: true, address: true, nip: true }
const schema = z.object({
  phone: z.string().trim().min(10, "Nomor HP minimal 10 digit").max(20).optional(),
  address: z.string().trim().min(5, "Alamat minimal 5 karakter").max(200).optional(),
  nip: z.string().trim().max(40).optional(),
})

export const GET = () =>
  handle(null, (user) => prisma.user.findUniqueOrThrow({ where: { id: user.id }, select }))

export const PATCH = (req: NextRequest) =>
  handle(null, async (user) => {
    const data = schema.parse(await req.json().catch(() => null))
    if (data.nip !== undefined && isApplicant(user.role)) throw new ApiError("Akses ditolak", 403)
    return prisma.user.update({ where: { id: user.id }, data, select })
  })
