import { NextResponse } from "next/server"
import { ZodError } from "zod"
import { getCurrentUser } from "@/lib/current-user"
import type { Role } from "@/lib/lab"

export class ApiError extends Error {
  constructor(message: string, public status = 400) {
    super(message)
  }
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> & {
  role: Role
}

// Cek login dan peran, lalu ubah error menjadi pesan yang bisa dibaca pengguna.
export async function handle(
  roles: Role[] | null,
  run: (user: CurrentUser) => Promise<unknown>
) {
  try {
    const user = await getCurrentUser()
    if (!user) throw new ApiError("Sesi berakhir. Silakan login ulang.", 401)
    if (roles && !roles.includes(user.role as Role))
      throw new ApiError("Akses ditolak", 403)
    const result = await run(user as CurrentUser)
    return result instanceof Response ? result : NextResponse.json(result)
  } catch (error) {
    if (error instanceof ApiError)
      return NextResponse.json({ message: error.message }, { status: error.status })
    if (error instanceof ZodError)
      return NextResponse.json({ message: error.issues[0].message }, { status: 400 })
    console.error(error)
    return NextResponse.json(
      { message: "Terjadi kesalahan server. Silakan coba lagi." },
      { status: 500 }
    )
  }
}
