import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { bookingSchema } from "@/lib/booking"
import { handle } from "@/lib/http"
import { createRoomBooking, signerOf, tellNewRoom } from "@/lib/requests"

export const POST = (req: NextRequest) =>
  handle(["MAHASISWA", "EKSTERNAL"], async (user) => {
    const data = bookingSchema.parse(await req.json().catch(() => null))
    const booking = await prisma.$transaction(
      async (tx) => createRoomBooking(tx, user, await signerOf(tx, user.id), data),
      { isolationLevel: "Serializable" }
    )
    await tellNewRoom(booking)
    return NextResponse.json({ id: booking.id, number: booking.number }, { status: 201 })
  })
