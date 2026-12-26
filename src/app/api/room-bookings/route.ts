import { NextRequest, NextResponse } from "next/server"
import type { Prisma } from "@prisma/client"
import prisma from "@/lib/prisma"
import {
  bookingSchema,
  formatSchedule,
  isAfterHours,
  toRange,
} from "@/lib/booking"
import {
  bookingInclude,
  findConflict,
  nextBookingNumber,
  serializeBooking,
} from "@/lib/booking-server"
import { getCurrentUser } from "@/lib/current-user"

export const dynamic = "force-dynamic"

const unauthorized = () =>
  NextResponse.json(
    { message: "Sesi berakhir. Silakan login ulang." },
    { status: 401 }
  )

// Pemohon: request miliknya.
// Laboran/Kasubag: antrean tahapnya, atau ?view=history untuk yang sudah ia putuskan.
export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return unauthorized()

  const history = req.nextUrl.searchParams.get("view") === "history"
  let where: Prisma.RoomBookingWhereInput
  switch (user.role) {
    case "MAHASISWA":
    case "EKSTERNAL":
      where = { applicantId: user.id }
      break
    case "LABORAN":
      where = history ? { laboranId: user.id } : { status: "PENDING_LABORAN" }
      break
    case "KASUBAG_SARPRAS":
      where = history ? { kasubagId: user.id } : { status: "PENDING_KASUBAG" }
      break
    default:
      return NextResponse.json({ message: "Akses ditolak" }, { status: 403 })
  }

  const isQueue = "status" in where
  const bookings = await prisma.roomBooking.findMany({
    where,
    include: bookingInclude,
    orderBy: { id: isQueue ? "asc" : "desc" },
  })
  return NextResponse.json({ bookings: bookings.map(serializeBooking) })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return unauthorized()
  if (user.role !== "MAHASISWA" && user.role !== "EKSTERNAL") {
    return NextResponse.json({ message: "Akses ditolak" }, { status: 403 })
  }

  const parsed = bookingSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0].message },
      { status: 400 }
    )
  }
  const data = parsed.data
  const afterHours = isAfterHours(data.endTime)
  if (afterHours && (!data.activityType || !data.activityName)) {
    return NextResponse.json(
      { message: "Jenis kegiatan dan judul wajib diisi untuk jadwal lewat 17.00" },
      { status: 400 }
    )
  }

  const { startAt, endAt } = toRange(data)
  try {
    // Cek bentrok dan simpan dalam satu transaksi supaya dua orang
    // tidak bisa memesan jadwal yang sama bersamaan.
    const result = await prisma.$transaction(
      async (tx) => {
        const lab = await tx.lab.findFirst({
          where: { id: data.labId, isActive: true },
        })
        if (!lab) return { error: "Laboratorium tidak ditemukan", status: 404 }

        const conflict = await findConflict(tx, lab.id, startAt, endAt)
        if (conflict) {
          return {
            error: `Lab sudah dipesan pada ${formatSchedule(conflict.startAt, conflict.endAt)}. Pilih jadwal lain.`,
            status: 409,
          }
        }

        const booking = await tx.roomBooking.create({
          data: {
            number: await nextBookingNumber(tx),
            applicantId: user.id,
            labId: lab.id,
            startAt,
            endAt,
            purpose: data.purpose,
            isAfterHours: afterHours,
            activityType: afterHours ? data.activityType : null,
            activityName: afterHours ? data.activityName : null,
            members: { create: data.members },
          },
          select: { id: true, number: true },
        })
        return { booking }
      },
      { isolationLevel: "Serializable" }
    )

    if ("error" in result) {
      return NextResponse.json(
        { message: result.error },
        { status: result.status }
      )
    }
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error("Gagal menyimpan peminjaman lab:", error)
    return NextResponse.json(
      { message: "Gagal menyimpan. Silakan coba lagi." },
      { status: 500 }
    )
  }
}
