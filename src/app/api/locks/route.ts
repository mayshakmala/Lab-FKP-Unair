import { NextRequest } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { ApiError, handle } from "@/lib/http"

export const dynamic = "force-dynamic"

// dipakai: masih ada orang. terbuka: sudah kosong tapi belum dikunci.
async function lockStates() {
  const labs = await prisma.lab.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      locks: { orderBy: { at: "desc" }, take: 1, select: { at: true, staff: { select: { name: true } } } },
      bookings: {
        where: { visits: { some: {} } },
        select: { visits: { orderBy: { id: "desc" }, take: 1, select: { type: true, at: true } } },
      },
    },
  })
  return labs.map(({ locks: [lock], bookings, ...lab }) => {
    const visits = bookings.flatMap((b) => b.visits)
    const last = Math.max(0, ...visits.map((v) => v.at.getTime()))
    const state = visits.some((v) => v.type === "MASUK")
      ? "dipakai"
      : last > (lock?.at.getTime() ?? 0)
        ? "terbuka"
        : lock
          ? "terkunci"
          : "kosong"
    return { ...lab, state, lock: lock ? { at: lock.at.toISOString(), by: lock.staff.name } : null }
  })
}

export const GET = () =>
  handle(["PENJAGA_LAB", "SATPAM", "LABORAN", "KASUBAG_SARPRAS", "WADEK"], async () => ({
    labs: await lockStates(),
  }))

export const POST = (req: NextRequest) =>
  handle(["PENJAGA_LAB", "SATPAM"], async (user) => {
    const { labId } = z.object({ labId: z.number().int() }).parse(await req.json().catch(() => null))
    const lab = (await lockStates()).find((l) => l.id === labId)
    if (!lab) throw new ApiError("Laboratorium tidak ditemukan", 404)
    if (lab.state === "dipakai") throw new ApiError("Masih ada orang di dalam lab. Catat keluar dulu.", 409)
    await prisma.labLock.create({ data: { labId, staffId: user.id } })
    return { labs: await lockStates() }
  })
