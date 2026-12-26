import { randomInt } from "crypto"
import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { ApiError, handle } from "@/lib/http"

export const dynamic = "force-dynamic"

export const GET = () =>
  handle(["KASUBAG_SARPRAS"], async () => ({
    staff: await prisma.user.findMany({
      where: { role: { notIn: ["MAHASISWA", "EKSTERNAL"] } },
      orderBy: [{ role: "asc" }, { name: "asc" }],
      select: { id: true, name: true, username: true, nip: true, email: true, role: true },
    }),
    labs: await prisma.lab.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true, officerId: true },
    }),
  }))

const schema = z.object({
  role: z.enum(["DOSEN", "LABORAN"]),
  name: z.string().trim().min(3, "Nama minimal 3 karakter").max(100),
  nip: z
    .string()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().regex(/^[\w.-]{5,40}$/, "NIP/NIK minimal 5 karakter, tanpa spasi")),
  email: z.string().trim().email("Format email tidak valid"),
})

// Tanpa huruf dan angka yang mirip, supaya gampang dibacakan
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789"
const newPassword = () => Array.from({ length: 10 }, () => LETTERS[randomInt(LETTERS.length)]).join("")

// Akun dosen dan petugas lab dibuat Kasubag. Password awalnya hanya tampil sekali.
export const POST = (req: NextRequest) =>
  handle(["KASUBAG_SARPRAS"], async () => {
    const data = schema.parse(await req.json().catch(() => null))
    if (await prisma.user.findFirst({ where: { OR: [{ username: data.nip }, { email: data.email }] } }))
      throw new ApiError("NIP/NIK atau email itu sudah punya akun", 409)
    const password = newPassword()
    const user = await prisma.user.create({
      data: {
        ...data,
        username: data.nip,
        phone: "",
        institution: "Fakultas Perikanan dan Kelautan",
        passwordHash: await bcrypt.hash(password, 12),
      },
    })
    return NextResponse.json({ id: user.id, username: user.username, password }, { status: 201 })
  })
