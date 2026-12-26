import { NextRequest, NextResponse } from "next/server"
import { join } from "path"
import { readFile } from "fs/promises"
import prisma from "@/lib/prisma"
import { getCurrentUser } from "@/lib/current-user"

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads"
const REVIEWER_ROLES = ["LABORAN", "KASUBAG_SARPRAS"]
const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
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

  // KTM/KTP hanya boleh dibuka pemiliknya dan petugas yang memeriksa
  if (!REVIEWER_ROLES.includes(user.role)) {
    const owned = await prisma.user.findFirst({
      where: { id: user.id, idCardPath: { endsWith: fileName } },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ message: "File not found" }, { status: 404 })
    }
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
