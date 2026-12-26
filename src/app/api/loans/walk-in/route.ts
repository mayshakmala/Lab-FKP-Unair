import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { signaturePattern } from "@/lib/flow"
import { ApiError, handle } from "@/lib/http"
import { notifyRole, notifyUser } from "@/lib/notify"
import { loanFacts, loanInclude, nextNumber, signerOf } from "@/lib/requests"
import { sign } from "@/lib/signature"
import { freeUnits, nowUntil } from "@/lib/stock"
import { formatTime, wibDate } from "@/lib/time"

const schema = z.object({
  name: z.string().trim().min(2, "Nama peminjam wajib diisi").max(100),
  identity: z.string().trim().min(3, "NIM/NIP/NIK peminjam wajib diisi").max(50),
  purpose: z.string().trim().min(5, "Keperluan minimal 5 karakter").max(1000),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam kembali wajib diisi"),
  unitIds: z.array(z.number().int().positive()).min(1, "Pilih minimal satu unit alat").max(200),
  idCardHeld: z.literal(true, {
    errorMap: () => ({ message: "Terima KTM/KTP peminjam sebagai jaminan terlebih dahulu" }),
  }),
  strokes: z.string().max(20_000).regex(signaturePattern, "Peminjam belum tanda tangan"),
})

// Peminjaman mendadak: Laboran mencatat dan langsung menyerahkan alat, kembali hari itu juga.
export const POST = (req: NextRequest) =>
  handle(["LABORAN"], async (user) => {
    const data = schema.parse(await req.json().catch(() => null))
    const range = nowUntil(wibDate(), data.endTime)
    if (range.endAt <= range.startAt) throw new ApiError("Jam kembali sudah lewat")

    const loan = await prisma.$transaction(
      async (tx) => {
        const signer = await signerOf(tx, user.id)
        const units = (await freeUnits(tx, range)).filter((u) => data.unitIds.includes(u.id))
        if (units.length !== new Set(data.unitIds).size)
          throw new ApiError("Ada unit yang baru saja dipakai. Muat ulang daftar alat.", 409)
        const account = await tx.user.findFirst({
          where: { username: data.identity, role: { in: ["MAHASISWA", "EKSTERNAL"] } },
          select: { id: true },
        })
        const equipmentIds = [...new Set(units.map((u) => u.equipmentId))]
        const labs = await tx.equipment.findMany({
          where: { id: { in: equipmentIds } },
          distinct: ["labId"],
          select: { labId: true },
        })
        const row = await tx.loan.create({
          data: {
            number: await nextNumber(tx, "LOAN"),
            type: "HARIAN",
            labId: labs.length === 1 ? labs[0].labId : null,
            isWalkIn: true,
            applicantId: account?.id ?? null,
            walkInName: data.name,
            walkInIdentity: data.identity,
            ...range,
            purpose: data.purpose,
            status: "DIGUNAKAN",
            idCardHeld: true,
            handedOverById: user.id,
            handedOverAt: new Date(),
            items: {
              create: equipmentIds.map((equipmentId) => {
                const own = units.filter((u) => u.equipmentId === equipmentId)
                return {
                  equipmentId,
                  quantity: own.length,
                  units: { create: own.map((u) => ({ unitId: u.id })) },
                }
              }),
            },
          },
          include: loanInclude,
        })
        await sign(tx, "alat", row.id, loanFacts(row, "PEMOHON"), { id: account?.id ?? null, name: data.name, identity: data.identity, strokes: data.strokes }, "PEMOHON")
        await sign(tx, "alat", row.id, loanFacts(row, "SERAH"), signer, "SERAH")
        return row
      },
      { isolationLevel: "Serializable" }
    )

    const body = `${loan.number} diserahkan ke ${data.name}, kembali pukul ${formatTime(loan.endAt)}.`
    await notifyRole(["KASUBAG_SARPRAS"], {
      title: "Peminjaman walk-in",
      body,
      section: "pemantauan",
      open: `alat-${loan.id}`,
    })
    await notifyUser(loan.applicantId, {
      title: "Alat sudah Anda terima",
      body: `${loan.number}, kembalikan pukul ${formatTime(loan.endAt)} WIB hari ini.`,
      section: "request",
      open: `alat-${loan.id}`,
    })
    return NextResponse.json({ id: loan.id, number: loan.number }, { status: 201 })
  })
