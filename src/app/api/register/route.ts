import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import prisma from "@/lib/prisma"
import { registerSchema } from "@/lib/validations"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads"
const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"]
const MAX_SIZE = 2 * 1024 * 1024 // 2MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()

    const name = formData.get("name") as string
    const username = formData.get("username") as string
    const email = formData.get("email") as string
    const phone = formData.get("phone") as string
    const password = formData.get("password") as string
    const confirmPassword = formData.get("confirmPassword") as string
    const accountType = formData.get("accountType") as "MAHASISWA" | "EKSTERNAL"
    const institution = formData.get("institution") as string
    const studyProgram = formData.get("studyProgram") as string | null
    const isFPK = formData.get("isFPK") === "true"
    const idCard = formData.get("idCard") as File | null

    const validation = registerSchema.safeParse({
      accountType,
      name,
      username,
      email,
      phone,
      password,
      confirmPassword,
      institution,
      studyProgram: studyProgram || undefined,
      isFPK,
    })

    if (!validation.success) {
      return NextResponse.json(
        { message: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    if (!idCard || idCard.size === 0) {
      return NextResponse.json(
        { message: "KTM/KTP wajib diunggah" },
        { status: 400 }
      )
    }

    if (!ALLOWED_TYPES.includes(idCard.type)) {
      return NextResponse.json(
        { message: "Format file tidak didukung. Gunakan JPG, PNG, atau PDF." },
        { status: 400 }
      )
    }

    if (idCard.size > MAX_SIZE) {
      return NextResponse.json(
        { message: "Ukuran file maksimal 2 MB" },
        { status: 400 }
      )
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
    })

    if (existingUser) {
      return NextResponse.json(
        { message: "Username atau email sudah terdaftar" },
        { status: 409 }
      )
    }

    if (!existsSync(UPLOAD_DIR)) {
      await mkdir(UPLOAD_DIR, { recursive: true })
    }

    const timestamp = Date.now()
    const randomSuffix = Math.random().toString(36).substring(2, 10)
    const extension = idCard.name.split(".").pop() || "bin"
    const fileName = `${accountType.toLowerCase()}_${timestamp}_${randomSuffix}.${extension}`
    const filePath = join(UPLOAD_DIR, fileName)

    const bytes = await idCard.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filePath, buffer)

    const passwordHash = await bcrypt.hash(password, 12)

    const user = await prisma.user.create({
      data: {
        name,
        username,
        email,
        phone,
        passwordHash,
        role: accountType,
        institution,
        studyProgram: studyProgram || null,
        isFPK,
        idCardPath: filePath,
      },
    })

    return NextResponse.json({
      message: "Registrasi berhasil. Silakan login.",
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
      },
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { message: "Terjadi kesalahan server" },
      { status: 500 }
    )
  }
}