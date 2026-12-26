import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import prisma from "@/lib/prisma"

// Ambil user dari database, bukan hanya dari token. Token lama (misalnya
// setelah database di-reset) bisa menunjuk ke id milik orang lain.
export async function getCurrentUser() {
  const session = await getServerSession(authOptions)
  const id = Number(session?.user?.id)
  if (!session || !Number.isInteger(id)) return null

  return prisma.user.findFirst({
    where: { id, username: session.user.username },
    select: { id: true, name: true, username: true, role: true },
  })
}
