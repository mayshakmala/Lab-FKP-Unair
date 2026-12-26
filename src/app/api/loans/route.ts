import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { BLOCKING_STATUSES, bookingSchema, isResearch, loanSchema } from "@/lib/booking"
import { LOAN_LEAD_DAYS } from "@/lib/flow"
import { ApiError, handle } from "@/lib/http"
import {
  createRoomBooking,
  loanFacts,
  loanInclude,
  nextNumber,
  pickDosen,
  requireAddress,
  signerOf,
  tellNewRoom,
  tellSubmitted,
} from "@/lib/requests"
import { sign } from "@/lib/signature"
import { availability } from "@/lib/stock"
import { addDays, formatDate, formatPeriod, fromWib, wibDate } from "@/lib/time"

export const POST = (req: NextRequest) =>
  handle(["MAHASISWA", "EKSTERNAL"], async (user) => {
    const data = loanSchema.parse(await req.json().catch(() => null))
    const startAt = fromWib(data.dateStart, data.startTime)
    const endAt = fromWib(data.type === "HARIAN" ? data.dateStart : data.dateEnd, data.endTime)
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()))
      throw new ApiError("Tanggal tidak valid")
    if (endAt <= startAt) throw new ApiError("Waktu selesai harus setelah waktu mulai")
    if (data.type === "PENELITIAN" && data.dateEnd <= data.dateStart)
      throw new ApiError("Peminjaman penelitian minimal berjalan dua hari")
    if (startAt <= new Date()) throw new ApiError("Jadwal sudah lewat")
    const linked = data.roomBookingId
      ? await prisma.roomBooking.findFirst({
          where: { id: data.roomBookingId, applicantId: user.id, status: { in: BLOCKING_STATUSES } },
        })
      : null
    if (data.roomBookingId) {
      if (!linked) throw new ApiError("Jadwal lab itu sudah tidak aktif. Isi jadwal alatnya manual.", 409)
      if (data.room) throw new ApiError("Labnya sudah diajukan")
      if (data.dateStart < wibDate(linked.startAt) || wibDate(endAt) > wibDate(linked.endAt))
        throw new ApiError("Tanggal alat harus di dalam jadwal labnya")
    }
    // Alat untuk jadwal lab yang sudah ada tidak terkena batas H-3
    const earliest = addDays(wibDate(), LOAN_LEAD_DAYS)
    if (!linked && data.dateStart < earliest)
      throw new ApiError(
        `Peminjaman alat diajukan paling lambat H-${LOAN_LEAD_DAYS}. Tanggal paling awal: ${formatDate(fromWib(earliest))}. Untuk kebutuhan mendadak, datang langsung ke Laboran.`
      )

    const room = data.room
      ? bookingSchema.parse({
          ...data.room,
          date: data.dateStart,
          dateEnd: data.type === "HARIAN" ? undefined : data.dateEnd,
          members: data.members,
          dosenId: data.dosenId,
        })
      : null
    if (room && data.type === "PENELITIAN" && !isResearch(room.activityType))
      throw new ApiError("Peminjaman beberapa hari hanya untuk penelitian atau praktikum")

    // Lab dan alat disimpan bersama: kalau salah satunya penuh, dua-duanya tidak jadi
    const { loan, booking } = await prisma.$transaction(
      async (tx) => {
        const signer = await signerOf(tx, user.id)
        await requireAddress(tx, user.id)
        const first = await pickDosen(tx, user, data.dosenId)
        const stock = await availability(tx, { startAt, endAt })
        for (const item of data.items) {
          const found = stock.find((s) => s.id === item.equipmentId)
          if (!found) throw new ApiError("Alat tidak ditemukan", 404)
          if (found.available < item.quantity)
            throw new ApiError(
              `${found.name} hanya tersedia ${found.available} unit pada jadwal itu.`,
              409
            )
        }
        // Satu formulir untuk satu lab, sama seperti formulir 004/PPAL/SP/2014
        const labIds = new Set(
          data.items.map((item) => stock.find((s) => s.id === item.equipmentId)!.labId)
        )
        if (labIds.size > 1) throw new ApiError("Satu request hanya untuk alat dari satu lab. Ajukan terpisah.")
        const booking = room ? await createRoomBooking(tx, user, signer, room) : null
        const row = await tx.loan.create({
          data: {
            number: await nextNumber(tx, "LOAN"),
            type: data.type,
            applicantId: user.id,
            startAt,
            endAt,
            purpose: data.purpose,
            labId: [...labIds][0],
            roomBookingId: booking?.id ?? linked?.id,
            ...first,
            members: { create: data.members },
            items: { create: data.items },
          },
          include: loanInclude,
        })
        await sign(tx, "alat", row.id, loanFacts(row, "PEMOHON"), signer, "PEMOHON")
        return { loan: row, booking }
      },
      { isolationLevel: "Serializable" }
    )

    if (booking) await tellNewRoom(booking)
    const message = {
      title: "Peminjaman alat baru",
      body: `${user.name} mengajukan ${loan.items.length} jenis alat, ${formatPeriod(startAt, endAt)}.`,
      open: `alat-${loan.id}`,
    }
    await tellSubmitted(message, loan.dosenId, loan.lab?.officerId)
    return NextResponse.json({ id: loan.id, number: loan.number, roomNumber: booking?.number ?? null }, { status: 201 })
  })
