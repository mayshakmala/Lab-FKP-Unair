import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex")
}

const DEMO_USERS = [
  { id: 1, nim: "142110001", nip: null, name: "Ahmad Fauzi", password: hashPassword("142110001"), role: "MAHASISWA" },
  { id: 2, nim: "142110002", nip: null, name: "Siti Nurhaliza", password: hashPassword("142110002"), role: "MAHASISWA" },
  { id: 3, nim: "142110003", nip: null, name: "Budi Santoso", password: hashPassword("142110003"), role: "MAHASISWA" },
  { id: 4, nim: null, nip: "19600101", name: "Dr. Lab Laboran", password: hashPassword("laboran123"), role: "LABORAN" },
  { id: 5, nim: null, nip: "19700101", name: "Kasubag Sarpras", password: hashPassword("sarpras123"), role: "KASUBAG_SARPRAS" },
  { id: 6, nim: null, nip: "19800101", name: "Wakil Dekan", password: hashPassword("wd123"), role: "WAKIL_DEKAN" },
]

export async function POST(req: NextRequest) {
  try {
    const { identity, password } = await req.json()

    if (!identity || !password) {
      return NextResponse.json(
        { message: "NIM/NIP dan kata sandi wajib diisi" },
        { status: 400 }
      )
    }

    const hashedInput = hashPassword(password)
    const user = DEMO_USERS.find(
      (u) => (u.nim === identity || u.nip === identity) && u.password === hashedInput
    )

    if (!user) {
      return NextResponse.json(
        { message: "NIM/NIP atau kata sandi salah" },
        { status: 401 }
      )
    }

    const response = NextResponse.json({
      message: "Login berhasil",
      user: { id: user.id, name: user.name, nim: user.nim, role: user.role },
    })

    response.cookies.set("session", String(user.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 8,
    })

    return response
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json(
      { message: "Terjadi kesalahan server" },
      { status: 500 }
    )
  }
}
