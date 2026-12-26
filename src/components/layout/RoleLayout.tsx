import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { Suspense } from "react"
import DashboardLayout from "@/components/layout/DashboardLayout"
import type { Role } from "@/lib/lab"

export default async function RoleLayout({
  role,
  children,
}: {
  role: Role
  children: React.ReactNode
}) {
  const session = await getServerSession(authOptions)

  return (
    <DashboardLayout
      role={role}
      userName={session?.user?.name}
      userEmail={session?.user?.email}
    >
      <Suspense>{children}</Suspense>
    </DashboardLayout>
  )
}
