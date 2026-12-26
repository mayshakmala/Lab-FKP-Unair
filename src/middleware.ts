import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

const roleRoutes: Record<string, string[]> = {
  "/dashboard/mahasiswa": ["MAHASISWA"],
  "/dashboard/eksternal": ["EKSTERNAL"],
  "/dashboard/dosen": ["DOSEN"],
  "/dashboard/laboran": ["LABORAN"],
  "/dashboard/satpam": ["SATPAM"],
  "/dashboard/kasubag-sarpras": ["KASUBAG_SARPRAS"],
  "/dashboard/penjaga-lab": ["PENJAGA_LAB"],
  "/dashboard/wadek": ["WADEK"],
}

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const path = req.nextUrl.pathname

    for (const [route, allowedRoles] of Object.entries(roleRoutes)) {
      if (path.startsWith(route)) {
        const userRole = token?.role as string | undefined
        if (!userRole || !allowedRoles.includes(userRole)) {
          const loginUrl = new URL("/login", req.url)
          loginUrl.searchParams.set("callbackUrl", path)
          loginUrl.searchParams.set("error", "unauthorized")
          return NextResponse.redirect(loginUrl)
        }
        break
      }
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
)

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/mahasiswa/:path*",
    "/dashboard/eksternal/:path*",
    "/dashboard/dosen/:path*",
    "/dashboard/laboran/:path*",
    "/dashboard/satpam/:path*",
    "/dashboard/kasubag-sarpras/:path*",
    "/dashboard/penjaga-lab/:path*",
    "/dashboard/wadek/:path*",
  ],
}