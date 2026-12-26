import prisma from "@/lib/prisma"
import { handle } from "@/lib/http"

export const dynamic = "force-dynamic"

export const GET = () =>
  handle(["MAHASISWA", "EKSTERNAL"], async () => ({
    dosen: await prisma.user.findMany({
      where: { role: "DOSEN" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  }))
