import type { Prisma } from "@prisma/client"
import prisma from "@/lib/prisma"
import { roleMeta, menuHref, type Role } from "@/lib/lab"
import { sendNoticeEmail } from "@/lib/mail"

type Message = { title: string; body: string; section: string; open?: string }

const hrefFor = (role: Role, { section, open }: Message) =>
  menuHref(roleMeta[role].base, section) + (open ? `?buka=${open}` : "")

// Notifikasi tidak boleh menggagalkan proses utamanya.
async function send(where: Prisma.UserWhereInput, message: Message, email: boolean) {
  try {
    const users = await prisma.user.findMany({
      where,
      select: { id: true, role: true, name: true, email: true },
    })
    if (!users.length) return
    await prisma.notification.createMany({
      data: users.map((user) => ({
        userId: user.id,
        title: message.title,
        body: message.body,
        href: hrefFor(user.role as Role, message),
      })),
    })
    if (email)
      for (const user of users)
        sendNoticeEmail(
          user.email,
          user.name,
          message.title,
          message.body,
          hrefFor(user.role as Role, message)
        ).catch((error) => console.error("Gagal mengirim email:", error))
  } catch (error) {
    console.error("Gagal membuat notifikasi:", error)
  }
}

export const notifyRole = (roles: Role[], message: Message) =>
  send({ role: { in: roles } }, message, false)

// Petugas lab tertentu, atau semua Laboran kalau lab itu belum punya petugas
export const notifyOfficer = (officerId: number | null | undefined, message: Message) =>
  send(officerId ? { id: officerId } : { role: "LABORAN" }, message, false)

export const notifyUser = (userId: number | null, message: Message) =>
  userId === null ? Promise.resolve() : send({ id: userId }, message, true)
