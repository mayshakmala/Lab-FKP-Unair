import { NextRequest, NextResponse } from "next/server"
import type { Prisma } from "@prisma/client"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { BLOCKING_STATUSES } from "@/lib/booking"
import { getCurrentUser } from "@/lib/current-user"

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve") }),
  z.object({
    action: z.literal("reject"),
    reason: z.string().trim().min(5, "Alasan minimal 5 karakter").max(500),
  }),
  z.object({ action: z.literal("cancel") }),
])

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { message: "Sesi berakhir. Silakan login ulang." },
      { status: 401 }
    )
  }

  const id = Number(params.id)
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!Number.isInteger(id) || !parsed.success) {
    return NextResponse.json(
      { message: parsed.error?.issues[0].message ?? "Request tidak valid" },
      { status: 400 }
    )
  }
  const input = parsed.data
  const now = new Date()

  // `where` memuat status yang wajib berlaku saat ini, jadi tahap tidak bisa
  // dilompati dan satu request tidak bisa diputuskan dua kali.
  let where: Prisma.RoomBookingWhereInput
  let data: Prisma.RoomBookingUncheckedUpdateManyInput

  if (input.action === "cancel") {
    where = {
      id,
      applicantId: user.id,
      status: { in: BLOCKING_STATUSES },
      startAt: { gt: now },
    }
    data = { status: "DIBATALKAN" }
  } else if (user.role === "LABORAN" || user.role === "KASUBAG_SARPRAS") {
    const isLaboran = user.role === "LABORAN"
    where = { id, status: isLaboran ? "PENDING_LABORAN" : "PENDING_KASUBAG" }
    data = isLaboran
      ? { laboranId: user.id, laboranAt: now }
      : { kasubagId: user.id, kasubagAt: now }

    if (input.action === "approve") {
      where.startAt = { gt: now }
      data.status = isLaboran ? "PENDING_KASUBAG" : "DISETUJUI"
    } else {
      data.status = "DITOLAK"
      data.rejectReason = input.reason
    }
  } else {
    return NextResponse.json({ message: "Akses ditolak" }, { status: 403 })
  }

  const { count } = await prisma.roomBooking.updateMany({ where, data })
  if (count === 0) {
    return NextResponse.json(
      {
        message:
          "Request tidak bisa diproses. Mungkin sudah diputuskan, dibatalkan, atau jadwalnya sudah lewat.",
      },
      { status: 409 }
    )
  }
  return NextResponse.json({ status: data.status })
}
