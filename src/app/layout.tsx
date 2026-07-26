import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "FPK Lab Management",
  description: "Fakultas Perikanan dan Kelautan Universitas Airlangga",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
