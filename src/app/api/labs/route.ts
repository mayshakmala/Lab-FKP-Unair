import { NextRequest } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { ApiError, handle } from "@/lib/http"

export const dynamic = "force-dynamic"

export const GET = () =>
  handle(null, async () => ({
    labs: await prisma.lab.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
  }))

const schema = z.object({
  labId: z.number().int().positive(),
  officerId: z.number().int().positive().nullable(),
})

// Tentukan petugas sebuah lab
export const PATCH = (req: NextRequest) =>
  handle(["KASUBAG_SARPRAS"], async () => {
    const { labId, officerId } = schema.parse(await req.json().catch(() => null))
    if (officerId && !(await prisma.user.findFirst({ where: { id: officerId, role: "LABORAN" } })))
      throw new ApiError("Petugas lab harus akun Laboran", 400)
    await prisma.lab.update({ where: { id: labId }, data: { officerId } })
    return { ok: true }
  })
