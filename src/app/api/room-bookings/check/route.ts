import { NextRequest } from "next/server"
import prisma from "@/lib/prisma"
import { scheduleSchema, toRange } from "@/lib/booking"
import { ApiError, handle } from "@/lib/http"
import { findConflict } from "@/lib/requests"
import { formatSchedule } from "@/lib/time"

export const dynamic = "force-dynamic"

export const GET = (req: NextRequest) =>
  handle(null, async () => {
    const input = scheduleSchema.parse(Object.fromEntries(req.nextUrl.searchParams))
    const { startAt, endAt } = toRange(input)
    const conflict = await findConflict(prisma, input.labId, startAt, endAt)
    if (conflict)
      throw new ApiError(
        `Lab sudah dipesan pada ${formatSchedule(conflict.startAt, conflict.endAt)}. Pilih jadwal lain.`,
        409
      )
    return { available: true }
  })
