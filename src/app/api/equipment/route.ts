import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { ApiError, handle } from "@/lib/http"
import { availability, freeUnits } from "@/lib/stock"

export const dynamic = "force-dynamic"

// Stok pada rentang waktu tertentu. Laboran juga mendapat daftar unit yang bebas.
export const GET = (req: NextRequest) =>
  handle(null, async (user) => {
    const start = req.nextUrl.searchParams.get("start")
    const end = req.nextUrl.searchParams.get("end")
    const startAt = start ? new Date(start) : new Date()
    const endAt = end ? new Date(end) : new Date(startAt.getTime() + 60_000)
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || endAt <= startAt)
      throw new ApiError("Rentang waktu tidak valid")
    const exceptLoan = Number(req.nextUrl.searchParams.get("loan")) || undefined
    const range = { startAt, endAt }
    const equipment = await availability(prisma, range, exceptLoan)
    if (user.role !== "LABORAN") return { equipment }
    return { equipment, freeUnits: await freeUnits(prisma, range) }
  })

const schema = z.object({
  name: z.string().trim().min(2, "Nama alat wajib diisi").max(100),
  category: z.string().trim().min(2, "Kategori wajib diisi").max(60),
  prefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,5}$/, "Kode awal 2 sampai 5 huruf"),
  labId: z.number().int().positive("Pilih lab"),
  total: z.number().int().min(1, "Jumlah unit minimal 1").max(500, "Jumlah unit maksimal 500"),
})

export const POST = (req: NextRequest) =>
  handle(["LABORAN"], async () => {
    const data = schema.parse(await req.json().catch(() => null))
    if (await prisma.equipment.findUnique({ where: { name: data.name } }))
      throw new ApiError("Alat dengan nama itu sudah ada", 409)
    if (await prisma.equipmentUnit.findFirst({ where: { code: { startsWith: `${data.prefix}-` } } }))
      throw new ApiError("Kode awal itu sudah dipakai alat lain", 409)
    const item = await prisma.equipment.create({
      data: {
        name: data.name,
        category: data.category,
        labId: data.labId,
        units: {
          create: Array.from({ length: data.total }, (_, i) => ({
            code: `${data.prefix}-${String(i + 1).padStart(3, "0")}`,
          })),
        },
      },
    })
    return NextResponse.json({ id: item.id }, { status: 201 })
  })
