import type { IconName } from "@/lib/lab"

const paths: Record<IconName, string> = {
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  file: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7",
  box: "M4 7l8-4 8 4-8 4zM4 7v10l8 4 8-4V7M12 11v10",
  calendar: "M5 4v3M19 4v3M4 9h16M5 6h14a1 1 0 011 1v13H4V7a1 1 0 011-1z",
  check: "M5 12l4 4L19 6",
  search: "M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15zM16 16l5 5",
  bell: "M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  users:
    "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM17 3a4 4 0 010 8M22 21v-2a4 4 0 00-3-3.87",
  report: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  arrow: "M5 12h14M14 7l5 5-5 5",
  logout: "M10 17l5-5-5-5M15 12H3M15 4h5v16h-5",
  menu: "M4 6h16M4 12h16M4 18h16",
  clock: "M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  filter: "M4 5h16l-6 7v6l-4 2v-8z",
  close: "M6 6l12 12M18 6L6 18",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z",
  eyeOff:
    "M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A11.5 11.5 0 0112 5c6.5 0 10 7 10 7a17.7 17.7 0 01-3.2 4.1M6.6 6.6A17.7 17.7 0 002 12s3.5 7 10 7a11.5 11.5 0 004.1-.8",
  lab: "M9 3h6M10 3v6l-5.2 9.3A2 2 0 006.6 21h10.8a2 2 0 001.8-2.7L14 9V3M7.6 15h8.8",
  clipboard:
    "M9 4h6v3H9zM9 5H6a1 1 0 00-1 1v14a1 1 0 001 1h12a1 1 0 001-1V6a1 1 0 00-1-1h-3M9 12h6M9 16h4",
  handover: "M4 14l5-5 4 3 3-2 4 4M3 9l4-4h4M13 5h4l4 4M9 15l3 3M12 13l3 3",
  return: "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3",
  pen: "M3 21c3-1 5-1 7-3L20 8a2.1 2.1 0 00-3-3L7 15c-2 2-2 4-4 6zM14 8l3 3M13 21h8",
  print: "M7 8V3h10v5M7 17H4v-7a2 2 0 012-2h12a2 2 0 012 2v7h-3M7 14h10v7H7z",
  back: "M19 12H5M10 7l-5 5 5 5",
  alert: "M12 3l10 18H2zM12 10v5M12 18v.5",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  certificate:
    "M7 3h10a2 2 0 012 2v10a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2zM8 7h8M8 11h5M12 17v4l2.5-1.5L17 21v-4",
}

export function Icon({
  name,
  size = 18,
}: {
  name: IconName | string
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name as IconName] || paths.file} />
    </svg>
  )
}

export function Logo() {
  return (
    <div className="brand">
      <img src="/unair-logo-kecil.png" alt="Lambang Universitas Airlangga" width={44} height={44} />
      <div>
        <strong>Laboratorium FPK</strong>
        <span>Universitas Airlangga</span>
      </div>
    </div>
  )
}
