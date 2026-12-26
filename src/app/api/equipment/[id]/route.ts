import { NextRequest } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { ApiError, handle } from "@/lib/http"
import { OUT } from "@/lib/stock"

export const dynamic = "force-dynamic"

type Params = { params: { id: string } }

// Daftar unit satu alat beserta peminjam terakhirnya
export const GET = (_req: NextRequest, { params }: Params) =>
  handle(["LABORAN", "KASUBAG_SARPRAS", "WADEK"], async () => {
    const item = await prisma.equipment.findUnique({
      where: { id: Number(params.id) || 0 },
      include: {
        units: {
          orderBy: { code: "asc" },
          include: {
            loanUnits: {
              orderBy: { id: "desc" },
              take: 1,
              include: {
                loanItem: {
                  select: {
                    loan: {
                      select: {
                        id: true,
                        number: true,
                        status: true,
                        walkInName: true,
                        applicant: { select: { name: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    if (!item) throw new ApiError("Alat tidak ditemukan", 404)
    return {
      id: item.id,
      name: item.name,
      units: item.units.map((unit) => {
        const last = unit.loanUnits[0]
        const loan = last?.loanItem.loan
        return {
          id: unit.id,
          code: unit.code,
          condition: unit.condition,
          out: !!last && !last.returnedAt && OUT.includes(loan!.status),
          lastLoan: loan
            ? { id: loan.id, number: loan.number, borrower: loan.applicant?.name ?? loan.walkInName ?? "-" }
            : null,
        }
      }),
    }
  })

const schema = z.object({ add: z.number().int().min(1).max(100) })

// Pindahkan alat ke lab lain
export const PATCH = (req: NextRequest, { params }: Params) =>
  handle(["LABORAN"], async () => {
    const { labId } = z
      .object({ labId: z.number().int().positive("Pilih lab") })
      .parse(await req.json().catch(() => null))
    await prisma.equipment.update({ where: { id: Number(params.id) || 0 }, data: { labId } })
    return { labId }
  })

// Tambah unit dengan nomor lanjutan
export const POST = (req: NextRequest, { params }: Params) =>
  handle(["LABORAN"], async () => {
    const { add } = schema.parse(await req.json().catch(() => null))
    const equipmentId = Number(params.id) || 0
    const last = await prisma.equipmentUnit.findFirst({
      where: { equipmentId },
      orderBy: { code: "desc" },
    })
    if (!last) throw new ApiError("Alat tidak ditemukan", 404)
    const [prefix, number] = last.code.split("-")
    await prisma.equipmentUnit.createMany({
      data: Array.from({ length: add }, (_, i) => ({
        equipmentId,
        code: `${prefix}-${String(Number(number) + i + 1).padStart(3, "0")}`,
      })),
    })
    return { added: add }
  })
