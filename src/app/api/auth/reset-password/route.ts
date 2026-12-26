import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import prisma from "@/lib/prisma"
import { hashOtp, OTP_MAX_ATTEMPTS } from "@/lib/otp"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const identity = String(body?.identity ?? "").trim()
    const code = String(body?.code ?? "").trim()
    const password = String(body?.password ?? "")
    const confirmPassword = String(body?.confirmPassword ?? "")

    if (!identity || !code) {
      return NextResponse.json(
        { message: "NIM/NIP dan kode OTP wajib diisi" },
        { status: 400 }
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { message: "Kata sandi minimal 8 karakter" },
        { status: 400 }
      )
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { message: "Konfirmasi kata sandi tidak cocok" },
        { status: 400 }
      )
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: identity }, { email: identity }],
      },
    })

    if (!user) {
      return NextResponse.json(
        { message: "Kode OTP tidak valid atau sudah kedaluwarsa" },
        { status: 400 }
      )
    }

    const otp = await prisma.passwordResetOtp.findFirst({
      where: {
        userId: user.id,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    })

    if (!otp) {
      return NextResponse.json(
        { message: "Kode OTP tidak valid atau sudah kedaluwarsa" },
        { status: 400 }
      )
    }

    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      return NextResponse.json(
        { message: "Terlalu banyak percobaan. Silakan minta kode OTP baru." },
        { status: 429 }
      )
    }

    if (otp.codeHash !== hashOtp(code)) {
      await prisma.passwordResetOtp.update({
        where: { id: otp.id },
        data: { attempts: { increment: 1 } },
      })
      return NextResponse.json(
        {
          message: `Kode OTP salah. Sisa percobaan: ${
            OTP_MAX_ATTEMPTS - otp.attempts - 1
          }`,
        },
        { status: 400 }
      )
    }

    const passwordHash = await bcrypt.hash(password, 12)

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      prisma.passwordResetOtp.update({
        where: { id: otp.id },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetOtp.deleteMany({
        where: { userId: user.id, usedAt: null },
      }),
    ])

    return NextResponse.json({
      message: "Kata sandi berhasil diperbarui. Silakan login kembali.",
    })
  } catch (error) {
    console.error("Reset password error:", error)
    return NextResponse.json(
      { message: "Terjadi kesalahan server" },
      { status: 500 }
    )
  }
}
