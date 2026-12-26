import { NextRequest, NextResponse } from "next/server"
import { join } from "path"
import { readFile } from "fs/promises"
import prisma from "@/lib/prisma"
import { getCurrentUser } from "@/lib/current-user"

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads"
const REVIEWER_ROLES = ["LABORAN", "KASUBAG_SARPRAS"]
const GUARD_ROLES = ["PENJAGA_LAB", "SATPAM"]
const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
}

// KTM/KTP hanya boleh dibuka pemiliknya, petugas yang memeriksa request, dan
// Penjaga Lab/Satpam untuk orang yang namanya ada di jadwal lab yang disetujui.
async function mayView(user: { id: number; role: string }, fileName: string) {
  if (REVIEWER_ROLES.includes(user.role)) return true
  const owner = await prisma.user.findFirst({
    where: { idCardPath: { endsWith: fileName } },
    select: { id: true, username: true },
  })
  if (!owner) return false
  if (owner.id === user.id) return true
  if (!GUARD_ROLES.includes(user.role)) return false
  const booking = await prisma.roomBooking.findFirst({
    where: {
      status: { in: ["DISETUJUI", "SELESAI"] },
      OR: [{ applicantId: owner.id }, { members: { some: { identity: owner.username } } }],
    },
    select: { id: true },
  })
  return booking !== null
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  const fileName = params.path[0]
  // Hanya nama file biasa, supaya tidak bisa keluar dari folder uploads
  if (params.path.length !== 1 || !/^[\w-]+\.\w+$/.test(fileName)) {
    return NextResponse.json({ message: "File not found" }, { status: 404 })
  }

  if (!(await mayView(user, fileName))) {
    return NextResponse.json({ message: "File not found" }, { status: 404 })
  }

  try {
    const file = await readFile(join(UPLOAD_DIR, fileName))
    const extension = fileName.split(".").pop()!.toLowerCase()
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": CONTENT_TYPES[extension] ?? "application/octet-stream",
        "Content-Disposition": `inline; filename="${fileName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    })
  } catch {
    return NextResponse.json({ message: "File not found" }, { status: 404 })
  }
}
