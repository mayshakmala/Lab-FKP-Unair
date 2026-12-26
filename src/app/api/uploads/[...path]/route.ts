import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { join } from "path"
import { readFile } from "fs/promises"
import { existsSync } from "fs"

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
    }

    const { path } = await params
    const filePath = join(UPLOAD_DIR, ...path)

    if (!existsSync(filePath)) {
      return NextResponse.json({ message: "File not found" }, { status: 404 })
    }

    const fileBuffer = await readFile(filePath)

    const extension = filePath.split(".").pop()?.toLowerCase()
    let contentType = "application/octet-stream"
    if (extension === "jpg" || extension === "jpeg") contentType = "image/jpeg"
    else if (extension === "png") contentType = "image/png"
    else if (extension === "pdf") contentType = "application/pdf"

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${path[path.length - 1]}"`,
      },
    })
  } catch (error) {
    console.error("File serve error:", error)
    return NextResponse.json({ message: "Internal server error" }, { status: 500 })
  }
}