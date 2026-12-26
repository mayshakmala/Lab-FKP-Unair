import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { generateOtp, hashOtp, OTP_TTL_MS } from "@/lib/otp"
import { isMailConfigured, sendOtpEmail } from "@/lib/mail"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const identity = String(body?.identity ?? "").trim()

    if (!identity) {
      return NextResponse.json(
        { message: "NIM/NIP atau email wajib diisi" },
        { status: 400 }
      )
    }

    // Tanpa email, kode tidak akan pernah sampai. Lebih baik bilang apa adanya.
    if (!isMailConfigured() && process.env.NODE_ENV === "production")
      return NextResponse.json(
        { message: "Pengiriman email belum diaktifkan. Hubungi Kasubag Sarpras untuk bantuan." },
        { status: 503 }
      )

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: identity }, { email: identity }],
      },
    })

    const message =
      "Jika akun terdaftar, kode OTP telah dikirim ke email terdaftar."

    if (!user) {
      return NextResponse.json({ message })
    }

    const code = generateOtp()

    await prisma.$transaction([
      prisma.passwordResetOtp.deleteMany({
        where: { userId: user.id, usedAt: null },
      }),
      prisma.passwordResetOtp.create({
        data: {
          userId: user.id,
          codeHash: hashOtp(code),
          expiresAt: new Date(Date.now() + OTP_TTL_MS),
        },
      }),
    ])

    const sent = await sendOtpEmail(user.email, user.name, code).catch(
      (error) => {
        console.error("Gagal mengirim OTP:", error)
        return false
      }
    )

    const devCode =
      !sent && process.env.NODE_ENV !== "production" ? code : undefined

    return NextResponse.json({ message, ...(devCode ? { devCode } : {}) })
  } catch (error) {
    console.error("Forgot password error:", error)
    return NextResponse.json(
      { message: "Terjadi kesalahan server" },
      { status: 500 }
    )
  }
}
