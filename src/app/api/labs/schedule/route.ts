import { NextRequest } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { BLOCKING_STATUSES } from "@/lib/booking"
import { handle } from "@/lib/http"
import { expireStale } from "@/lib/requests"
import { dayRange } from "@/lib/time"

export const dynamic = "force-dynamic"

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid")
const schema = z.object({ from: date, to: date })

// Jam yang sudah terisi di semua lab. Nama pemesannya tidak ikut dikirim.
export const GET = (req: NextRequest) =>
  handle(null, async (user) => {
    const { from, to } = schema.parse(Object.fromEntries(req.nextUrl.searchParams))
    await expireStale()
    const rows = await prisma.roomBooking.findMany({
      where: {
        status: { in: BLOCKING_STATUSES },
        startAt: { lt: dayRange(to).end },
        endAt: { gte: dayRange(from).start },
      },
      orderBy: { startAt: "asc" },
      select: { labId: true, startAt: true, endAt: true, applicantId: true },
    })
    return {
      busy: rows.map(({ applicantId, ...row }) => ({ ...row, mine: applicantId === user.id })),
    }
  })
