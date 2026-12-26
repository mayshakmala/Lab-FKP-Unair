import prisma from "@/lib/prisma"
import { handle } from "@/lib/http"

export const dynamic = "force-dynamic"

export const GET = () =>
  handle(null, async (user) => {
    const [items, unread] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { id: "desc" },
        take: 15,
      }),
      prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    ])
    return { items, unread }
  })

// Tandai semua sudah dibaca
export const POST = () =>
  handle(null, async (user) => {
    await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: new Date() },
    })
    return { unread: 0 }
  })
