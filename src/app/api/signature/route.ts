import { NextRequest } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { signaturePattern } from "@/lib/flow"
import { handle } from "@/lib/http"

export const dynamic = "force-dynamic"

const schema = z.object({
  strokes: z
    .string()
    .max(20_000, "Tanda tangan terlalu rumit. Coba lebih sederhana.")
    .regex(signaturePattern, "Tanda tangan masih kosong"),
})

export const GET = () =>
  handle(null, async (user) => {
    const row = await prisma.user.findUnique({
      where: { id: user.id },
      select: { signature: true },
    })
    return { strokes: row?.signature ?? null }
  })

export const PUT = (req: NextRequest) =>
  handle(null, async (user) => {
    const { strokes } = schema.parse(await req.json().catch(() => null))
    await prisma.user.update({ where: { id: user.id }, data: { signature: strokes } })
    return { strokes }
  })
