import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { getCurrentUser } from "@/lib/current-user"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { message: "Sesi berakhir. Silakan login ulang." },
      { status: 401 }
    )
  }

  const labs = await prisma.lab.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
    select: { id: true, code: true, name: true },
  })
  return NextResponse.json({ labs })
}
