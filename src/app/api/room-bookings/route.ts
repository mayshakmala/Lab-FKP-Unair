import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { bookingSchema, isAfterHours, isResearch, toRange } from "@/lib/booking"
import { ApiError, handle } from "@/lib/http"
import { notifyOfficer, notifyUser } from "@/lib/notify"
import {
  findConflict,
  nextNumber,
  pickDosen,
  requireAddress,
  roomFacts,
  roomInclude,
  signerOf,
} from "@/lib/requests"
import { sign } from "@/lib/signature"
import { formatSchedule } from "@/lib/time"

export const POST = (req: NextRequest) =>
  handle(["MAHASISWA", "EKSTERNAL"], async (user) => {
    const data = bookingSchema.parse(await req.json().catch(() => null))
    const afterHours = isAfterHours(data.endTime)
    const research = isResearch(data.activityType)
    const { startAt, endAt } = toRange(research ? data : { ...data, dateEnd: undefined })

    // Cek bentrok dan simpan dalam satu transaksi supaya dua orang
    // tidak bisa memesan jadwal yang sama bersamaan.
    const booking = await prisma.$transaction(
      async (tx) => {
        const signer = await signerOf(tx, user.id)
        if (research) await requireAddress(tx, user.id)
        const first = await pickDosen(tx, user, data.dosenId)
        const lab = await tx.lab.findFirst({ where: { id: data.labId, isActive: true } })
        if (!lab) throw new ApiError("Laboratorium tidak ditemukan", 404)
        const conflict = await findConflict(tx, lab.id, startAt, endAt)
        if (conflict)
          throw new ApiError(
            `Lab sudah dipesan pada ${formatSchedule(conflict.startAt, conflict.endAt)}. Pilih jadwal lain.`,
            409
          )
        const row = await tx.roomBooking.create({
          data: {
            number: await nextNumber(tx, "USE"),
            applicantId: user.id,
            labId: lab.id,
            startAt,
            endAt,
            purpose: data.purpose,
            isAfterHours: afterHours,
            activityType: data.activityType,
            activityName: data.activityName,
            ...first,
            members: { create: data.members },
          },
          include: roomInclude,
        })
        await sign(tx, "ruang", row.id, roomFacts(row), signer, "PEMOHON")
        return row
      },
      { isolationLevel: "Serializable" }
    )

    const message = {
      title: "Peminjaman lab baru",
      body: `${user.name} mengajukan ${booking.lab.name}, ${formatSchedule(startAt, endAt)}.`,
      open: `ruang-${booking.id}`,
    }
    if (booking.dosenId) await notifyUser(booking.dosenId, { ...message, section: "" })
    else await notifyOfficer(booking.lab.officerId, { ...message, section: "persetujuan" })
    return NextResponse.json({ id: booking.id, number: booking.number }, { status: 201 })
  })
