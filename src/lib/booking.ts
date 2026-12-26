import { z } from "zod"
import { LAB_CLOSE } from "@/lib/flow"
import { addDays, fromWib, isWeekend, wibDate, wibTime } from "@/lib/time"

// File ini dipakai di server dan client, jadi jangan import prisma di sini.

export const PENDING_STATUSES = ["PENDING_DOSEN", "PENDING_LABORAN", "PENDING_KASUBAG"]
// Status yang membuat jadwal lab dianggap terisi
export const BLOCKING_STATUSES = [...PENDING_STATUSES, "DISETUJUI"]

// Formulir 014/PSPP/SP/2014: bisa beberapa hari
export const RESEARCH_TYPES = ["Penelitian", "Praktikum"]
// Formulir 003/FPK/SP/2014: satu kali kegiatan
export const ACADEMIC_TYPES = ["Ujian PKL", "Seminar Proposal", "Seminar Hasil", "Ujian Skripsi", "Kuliah"]
export const ACTIVITY_TYPES = [...RESEARCH_TYPES, ...ACADEMIC_TYPES]
export const isResearch = (type: string | null | undefined) => RESEARCH_TYPES.includes(type ?? "")

export const membersSchema = z
  .array(
    z.object({
      name: z.string().trim().min(1, "Nama anggota wajib diisi").max(100),
      identity: z.string().trim().min(1, "Identitas anggota wajib diisi").max(50),
    })
  )
  .max(50, "Anggota maksimal 50 orang")

export const scheduleSchema = z
  .object({
    labId: z.coerce.number().int().positive("Pilih laboratorium"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi"),
    dateEnd: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Tanggal selesai tidak valid").optional(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Waktu mulai wajib diisi"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Waktu selesai wajib diisi"),
  })
  .superRefine((data, ctx) => {
    const { startAt, endAt } = toRange(data)
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      ctx.addIssue({ code: "custom", message: "Tanggal atau waktu tidak valid" })
    } else if (data.endTime <= data.startTime) {
      ctx.addIssue({
        code: "custom",
        message: "Waktu selesai harus setelah waktu mulai",
      })
    } else if (startAt <= new Date()) {
      ctx.addIssue({ code: "custom", message: "Jadwal sudah lewat" })
    } else if (endAt <= startAt) {
      ctx.addIssue({ code: "custom", message: "Tanggal selesai harus setelah tanggal mulai" })
    } else if (isWeekend(data.date) && data.date === wibDate()) {
      ctx.addIssue({
        code: "custom",
        message: "Kegiatan di hari libur diajukan paling lambat satu hari sebelumnya.",
      })
    }
  })

export const bookingSchema = z.intersection(
  scheduleSchema,
  z.object({
    activityType: z.enum(ACTIVITY_TYPES as [string, ...string[]], {
      errorMap: () => ({ message: "Pilih jenis kegiatan" }),
    }),
    activityName: z.string().trim().min(3, "Judul atau mata kuliah minimal 3 karakter").max(300),
    purpose: z.string().trim().max(1000).default(""),
    dosenId: z.number().int().positive().nullish(),
    members: membersSchema,
  })
)

export function toRange(input: { date: string; dateEnd?: string; startTime: string; endTime: string }) {
  return {
    startAt: fromWib(input.date, input.startTime),
    endAt: fromWib(input.dateEnd || input.date, input.endTime),
  }
}

export const isAfterHours = (endTime: string) => endTime > LAB_CLOSE

// ---------- Peminjaman alat ----------

// Jadwal alat yang sama dengan jadwal lab, dimulai dari hari terdekat yang belum lewat
export function periodOfRoom(room: { startAt: string; endAt: string }, now = new Date()) {
  const startTime = wibTime(room.startAt)
  const dateEnd = wibDate(room.endAt)
  let dateStart = wibDate(room.startAt)
  if (fromWib(dateStart, startTime) <= now) {
    dateStart = wibDate(now)
    if (fromWib(dateStart, startTime) <= now) dateStart = addDays(dateStart, 1)
  }
  if (dateStart > dateEnd) return null
  const type: "HARIAN" | "PENELITIAN" = dateStart === dateEnd ? "HARIAN" : "PENELITIAN"
  return { type, dateStart, dateEnd, startTime, endTime: wibTime(room.endAt) }
}

const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi")
const timeField = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam wajib diisi")

export const loanPeriodSchema = z.object({
  type: z.enum(["HARIAN", "PENELITIAN"]),
  dateStart: dateField,
  dateEnd: dateField,
  startTime: timeField,
  endTime: timeField,
})

export const loanSchema = loanPeriodSchema.extend({
  purpose: z.string().trim().min(5, "Keperluan minimal 5 karakter").max(1000),
  members: membersSchema,
  dosenId: z.number().int().positive().nullish(),
  items: z
    .array(
      z.object({
        equipmentId: z.number().int().positive(),
        quantity: z.number().int().positive().max(1000),
      })
    )
    .min(1, "Pilih minimal satu alat")
    .refine((items) => new Set(items.map((i) => i.equipmentId)).size === items.length, "Alat tidak boleh ganda"),
  // Alat untuk jadwal lab yang sudah diajukan sebelumnya
  roomBookingId: z.number().int().positive().optional(),
  // Diisi kalau labnya diajukan sekalian. Tanggalnya sama dengan tanggal pinjam alat.
  room: z
    .object({
      labId: z.number().int().positive("Pilih laboratorium"),
      startTime: timeField,
      endTime: timeField,
      activityType: z.string(),
      activityName: z.string(),
    })
    .optional(),
})
