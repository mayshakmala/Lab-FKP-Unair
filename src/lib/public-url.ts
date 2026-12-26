import { networkInterfaces } from "os"

// Jaringan buatan Docker, WSL, dan mesin virtual tidak bisa dibuka dari HP
const VIRTUAL = /vethernet|virtual|vmware|vbox|docker|wsl|hyper-v|tailscale|zerotier|^br-|^veth/i

function lanAddress() {
  const found = Object.entries(networkInterfaces())
    .filter(([name]) => !VIRTUAL.test(name))
    .flatMap(([, list]) => list ?? [])
    .filter((item) => item.family === "IPv4" && !item.internal && !item.address.startsWith("169.254."))
    .map((item) => item.address)
  return found.find((address) => address.startsWith("192.168.")) ?? found[0]
}

// Alamat yang ditulis di QR. Waktu dicoba di laptop, localhost diganti alamat Wi-Fi laptop
// supaya QR-nya bisa dipindai HP di jaringan yang sama.
export function publicUrl(path: string) {
  const url = new URL(path, process.env.PUBLIC_URL || process.env.NEXTAUTH_URL || "http://localhost:3000")
  if (process.env.NODE_ENV === "development" && url.hostname === "localhost") url.hostname = lanAddress() ?? "localhost"
  return url.href
}
