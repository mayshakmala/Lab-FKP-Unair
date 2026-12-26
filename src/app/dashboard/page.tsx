import { redirect } from "next/navigation"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { roleHome } from "@/lib/lab"

export const dynamic = "force-dynamic"

export default async function DashboardIndexPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/login")
  }

  redirect(roleHome(session.user.role))
}
