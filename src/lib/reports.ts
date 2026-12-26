import { zipSync, strToU8 } from "fflate"
import { z } from "zod"
import type { Prisma } from "@prisma/client"
import prisma from "@/lib/prisma"
import { conditionLabel, statusMeta } from "@/lib/flow"
import { addDays, formatPeriod, formatSchedule, usageHours, formatShortDate, fromWib } from "@/lib/time"

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal laporan wajib diisi")

export const reportSchema = z
  .object({
    kind: z.enum(["ruang", "alat"]),
    from: date,
    to: date,
    labId: z.coerce.number().int().positive().optional().or(z.literal("").transform(() => undefined)),
    status: z.string().max(30).optional().transform((v) => v || undefined),
  })
  .refine((r) => r.from <= r.to, "Tanggal selesai harus setelah tanggal mulai")

export type ReportInput = z.infer<typeof reportSchema>
export type ReportSummary = { label: string; value: string }[]
export type ReportData = { columns: string[]; rows: string[][]; summary: ReportSummary }

const statusLabel = (status: string) => statusMeta[status]?.label ?? status

const hours = (total: number) =>
  total.toLocaleString("id-ID", { maximumFractionDigits: 1 })

export async function buildReport(input: ReportInput): Promise<ReportData> {
  const startAt = { gte: fromWib(input.from), lt: fromWib(addDays(input.to, 1)) }
  const status = input.status

  if (input.kind === "ruang") {
    const where: Prisma.RoomBookingWhereInput = { startAt, status, labId: input.labId }
    const rows = await prisma.roomBooking.findMany({
      where,
      orderBy: { startAt: "asc" },
      include: {
        lab: true,
        applicant: { select: { name: true, username: true } },
        _count: { select: { members: true } },
      },
    })
    const approved = rows.filter((r) => ["DISETUJUI", "SELESAI"].includes(r.status))
    return {
      columns: ["Nomor", "Pemohon", "Identitas", "Laboratorium", "Jadwal", "Orang", "Tujuan", "Status"],
      rows: rows.map((r) => [
        r.number,
        r.applicant.name,
        r.applicant.username,
        `${r.lab.name} (${r.lab.code})`,
        formatSchedule(r.startAt, r.endAt),
        String(r._count.members + 1),
        r.activityName ? `${r.activityType}: ${r.activityName}` : r.purpose,
        statusLabel(r.status),
      ]),
      summary: [
        { label: "Total pengajuan", value: String(rows.length) },
        { label: "Disetujui", value: String(approved.length) },
        { label: "Selesai dipakai", value: String(rows.filter((r) => r.status === "SELESAI").length) },
        {
          label: "Jam pemakaian",
          value: hours(approved.reduce((sum, r) => sum + usageHours(r.startAt, r.endAt), 0)),
        },
      ],
    }
  }

  const rows = await prisma.loan.findMany({
    where: { startAt, status },
    orderBy: { startAt: "asc" },
    include: {
      applicant: { select: { name: true, username: true } },
      items: {
        include: {
          equipment: { select: { name: true } },
          units: { include: { unit: { select: { code: true } } } },
        },
      },
    },
  })
  const problems = rows.flatMap((r) =>
    r.items.flatMap((i) => i.units.filter((u) => u.conditionReturn && u.conditionReturn !== "BAIK"))
  )
  return {
    columns: ["Nomor", "Peminjam", "Identitas", "Alat", "Periode", "Jenis", "Kembali", "Status"],
    rows: rows.map((r) => [
      r.number,
      r.applicant?.name ?? r.walkInName ?? "-",
      r.applicant?.username ?? r.walkInIdentity ?? "-",
      r.items.map((i) => `${i.quantity} ${i.equipment.name}`).join(", "),
      formatPeriod(r.startAt, r.endAt),
      r.isWalkIn ? "Walk-in" : r.type === "PENELITIAN" ? "Penelitian" : "Harian",
      [
        r.returnedAt ? formatShortDate(r.returnedAt) : "",
        ...r.items.flatMap((i) =>
          i.units
            .filter((u) => u.conditionReturn && u.conditionReturn !== "BAIK")
            .map((u) => `${u.unit.code} ${conditionLabel[u.conditionReturn!].toLowerCase()}`)
        ),
      ]
        .filter(Boolean)
        .join(", ") || "-",
      statusLabel(r.status),
    ]),
    summary: [
      { label: "Total peminjaman", value: String(rows.length) },
      {
        label: "Unit dipinjam",
        value: String(rows.reduce((sum, r) => sum + r.items.reduce((n, i) => n + i.units.length, 0), 0)),
      },
      { label: "Selesai", value: String(rows.filter((r) => r.status === "SELESAI").length) },
      { label: "Unit rusak atau hilang", value: String(problems.length) },
    ],
  }
}

const xml = (text: string) =>
  text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")

// Berkas .xlsx minimal: satu sheet, semua sel berupa teks.
export function toXlsx({ columns, rows }: ReportData) {
  const row = (cells: string[], style: number) =>
    `<row>${cells
      .map((c) => `<c t="inlineStr" s="${style}"><is><t xml:space="preserve">${xml(c)}</t></is></c>`)
      .join("")}</row>`
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const ns = "http://schemas.openxmlformats.org"
  const main = `${ns}/spreadsheetml/2006/main`
  const rel = `${ns}/officeDocument/2006/relationships`
  const type = "application/vnd.openxmlformats-officedocument.spreadsheetml"
  const files = {
    "[Content_Types].xml": `${head}<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
    "_rels/.rels": `${head}<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${head}<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Laporan" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${head}<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `${head}<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" xfId="0"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml": `${head}<worksheet xmlns="${main}"><cols>${columns.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="26" customWidth="1"/>`).join("")}</cols><sheetData>${row(columns, 1)}${rows.map((r) => row(r, 0)).join("")}</sheetData></worksheet>`,
  }
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])))
}
