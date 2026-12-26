import type { Metadata, Viewport } from "next"
import { Providers } from "@/components/providers"
import "@fontsource-variable/plus-jakarta-sans/wght.css"
import "./globals.css"

export const metadata: Metadata = {
  title: "Sistem Peminjaman Laboratorium FPK UNAIR",
  description: "Fakultas Perikanan dan Kelautan Universitas Airlangga",
  icons: "/unair-logo-kecil.png",
}

export const viewport: Viewport = { themeColor: "#0a2547" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
