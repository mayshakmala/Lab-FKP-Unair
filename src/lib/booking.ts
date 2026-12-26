import { z } from "zod"

// File ini dipakai di server dan client, jadi jangan import prisma di sini.

export type BookingStatus =
  | "PENDING_LABORAN"
  | "PENDING_KASUBAG"
  | "DISETUJUI"
  | "DITOLAK"
  | "DIBATALKAN"
  | "SELESAI"

export const statusLabel: Record<BookingStatus, string> = {
  PENDING_LABORAN: "Menunggu Laboran",
  PENDING_KASUBAG: "Menunggu Kasubag",
  DISETUJUI: "Disetujui",
  DITOLAK: "Ditolak",
  DIBATALKAN: "Dibatalkan",
  SELESAI: "Selesai",
}

// Status yang membuat jadwal lab dianggap terisi
export const BLOCKING_STATUSES: BookingStatus[] = [
  "PENDING_LABORAN",
  "PENDING_KASUBAG",
  "DISETUJUI",
]

export const ACTIVITY_TYPES = [
  "Seminar Proposal",
  "Ujian PKL",
  "Seminar Hasil",
  "Ujian Skripsi",
  "Kuliah",
]

export const scheduleSchema = z
  .object({
    labId: z.coerce.number().int().positive("Pilih laboratorium"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi"),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Waktu mulai wajib diisi"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Waktu selesai wajib diisi"),
  })
  .superRefine((data, ctx) => {
    const { startAt, endAt } = toRange(data)
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      ctx.addIssue({ code: "custom", message: "Tanggal atau waktu tidak valid" })
    } else if (endAt <= startAt) {
      ctx.addIssue({
        code: "custom",
        message: "Waktu selesai harus setelah waktu mulai",
      })
    } else if (startAt <= new Date()) {
      ctx.addIssue({ code: "custom", message: "Jadwal sudah lewat" })
    }
  })

export const bookingSchema = z.intersection(
  scheduleSchema,
  z.object({
    purpose: z.string().trim().min(5, "Tujuan minimal 5 karakter").max(1000),
    activityType: z.string().trim().max(100).optional(),
    activityName: z.string().trim().max(200).optional(),
    members: z
      .array(
        z.object({
          name: z.string().trim().min(1, "Nama anggota wajib diisi").max(100),
          identity: z
            .string()
            .trim()
            .min(1, "Identitas anggota wajib diisi")
            .max(50),
        })
      )
      .max(50, "Anggota maksimal 50 orang"),
  })
)

// Input form selalu dianggap WIB, di mana pun servernya berjalan
export function toRange(input: {
  date: string
  startTime: string
  endTime: string
}) {
  return {
    startAt: new Date(`${input.date}T${input.startTime}:00+07:00`),
    endAt: new Date(`${input.date}T${input.endTime}:00+07:00`),
  }
}

export function isAfterHours(endTime: string) {
  return endTime > "17:00"
}

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "Asia/Jakarta",
})
const timeFormat = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Jakarta",
})

export function formatSchedule(startAt: string | Date, endAt: string | Date) {
  const start = new Date(startAt)
  const end = new Date(endAt)
  return `${dateFormat.format(start)} · ${timeFormat.format(start)}–${timeFormat.format(end)} WIB`
}
