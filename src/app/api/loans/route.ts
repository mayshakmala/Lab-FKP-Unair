import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { loanSchema } from "@/lib/booking"
import { LOAN_LEAD_DAYS } from "@/lib/flow"
import { ApiError, handle } from "@/lib/http"
import { notifyOfficer, notifyUser } from "@/lib/notify"
import { loanFacts, loanInclude, nextNumber, pickDosen, requireAddress, signerOf } from "@/lib/requests"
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
    const earliest = addDays(wibDate(), LOAN_LEAD_DAYS)
    if (data.dateStart < earliest)
      throw new ApiError(
        `Peminjaman alat diajukan paling lambat H-${LOAN_LEAD_DAYS}. Tanggal paling awal: ${formatDate(fromWib(earliest))}. Untuk kebutuhan mendadak, datang langsung ke Laboran.`
      )

    const loan = await prisma.$transaction(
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
        const row = await tx.loan.create({
          data: {
            number: await nextNumber(tx, "LOAN"),
            type: data.type,
            applicantId: user.id,
            startAt,
            endAt,
            purpose: data.purpose,
            labId: [...labIds][0],
            ...first,
            members: { create: data.members },
            items: { create: data.items },
          },
          include: loanInclude,
        })
        await sign(tx, "alat", row.id, loanFacts(row, "PEMOHON"), signer, "PEMOHON")
        return row
      },
      { isolationLevel: "Serializable" }
    )

    const message = {
      title: "Peminjaman alat baru",
      body: `${user.name} mengajukan ${loan.items.length} jenis alat, ${formatPeriod(startAt, endAt)}.`,
      open: `alat-${loan.id}`,
    }
    if (loan.dosenId) await notifyUser(loan.dosenId, { ...message, section: "" })
    else await notifyOfficer(loan.lab?.officerId, { ...message, section: "persetujuan" })
    return NextResponse.json({ id: loan.id, number: loan.number }, { status: 201 })
  })
