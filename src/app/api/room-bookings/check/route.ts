import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { formatSchedule, scheduleSchema, toRange } from "@/lib/booking"
import { findConflict } from "@/lib/booking-server"
import { getCurrentUser } from "@/lib/current-user"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { message: "Sesi berakhir. Silakan login ulang." },
      { status: 401 }
    )
  }

  const parsed = scheduleSchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams)
  )
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0].message },
      { status: 400 }
    )
  }

  const { startAt, endAt } = toRange(parsed.data)
  const conflict = await findConflict(prisma, parsed.data.labId, startAt, endAt)
  if (conflict) {
    return NextResponse.json(
      {
        message: `Lab sudah dipesan pada ${formatSchedule(conflict.startAt, conflict.endAt)}. Pilih jadwal lain.`,
      },
      { status: 409 }
    )
  }
  return NextResponse.json({ available: true })
}
