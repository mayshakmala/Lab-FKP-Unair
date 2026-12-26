import { NextRequest } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { ApiError, handle } from "@/lib/http"
import { OUT } from "@/lib/stock"

const schema = z.object({ condition: z.enum(["BAIK", "RUSAK", "HILANG", "PERAWATAN"]) })

export const PATCH = (req: NextRequest, { params }: { params: { id: string } }) =>
  handle(["LABORAN"], async () => {
    const { condition } = schema.parse(await req.json().catch(() => null))
    const id = Number(params.id) || 0
    const { count } = await prisma.equipmentUnit.updateMany({
      where: {
        id,
        loanUnits: {
          none: { returnedAt: null, loanItem: { loan: { status: { in: OUT } } } },
        },
      },
      data: { condition },
    })
    if (!count)
      throw new ApiError("Unit sedang dipinjam. Ubah kondisinya lewat pengembalian.", 409)
    return { condition }
  })
