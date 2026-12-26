import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { ApiError, handle } from "@/lib/http"
import { notifyRole } from "@/lib/notify"
import { buildReport, reportSchema, toXlsx } from "@/lib/reports"
import { nextNumber, signerOf } from "@/lib/requests"
import { sign } from "@/lib/signature"
import { reportFacts } from "@/lib/report-facts"

export const dynamic = "force-dynamic"

export const GET = (req: NextRequest) =>
  handle(["LABORAN", "KASUBAG_SARPRAS", "WADEK"], async () => {
    const params = req.nextUrl.searchParams
    if (params.get("view") === "accepted")
      return {
        reports: await prisma.report.findMany({
          orderBy: { id: "desc" },
          take: 20,
          select: {
            id: true,
            number: true,
            kind: true,
            fromDate: true,
            toDate: true,
            acceptedAt: true,
            acceptedBy: { select: { name: true } },
          },
        }),
      }
    const input = reportSchema.parse(Object.fromEntries(params))
    const report = await buildReport(input)
    if (params.get("format") !== "xlsx") return report
    return new NextResponse(toXlsx(report), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="laporan-${input.kind}-${input.from}-${input.to}.xlsx"`,
      },
    })
  })

// Wakil Dekan menerima dan menandatangani laporan
export const POST = (req: NextRequest) =>
  handle(["WADEK"], async (user) => {
    const input = reportSchema.parse(await req.json().catch(() => null))
    const { summary, rows } = await buildReport(input)
    if (!rows.length) throw new ApiError("Tidak ada data pada periode ini")
    const report = await prisma.$transaction(async (tx) => {
      const signer = await signerOf(tx, user.id)
      const row = await tx.report.create({
        data: {
          number: await nextNumber(tx, "LAP"),
          kind: input.kind,
          fromDate: input.from,
          toDate: input.to,
          labId: input.labId,
          status: input.status,
          summary: JSON.stringify(summary),
          acceptedById: user.id,
        },
      })
      await sign(tx, "laporan", row.id, reportFacts(row), signer, "WADEK")
      return row
    })
    await notifyRole(["LABORAN", "KASUBAG_SARPRAS"], {
      title: "Laporan diterima Wakil Dekan",
      body: `${report.number} sudah ditandatangani ${user.name}.`,
      section: "laporan",
    })
    return NextResponse.json({ id: report.id, number: report.number }, { status: 201 })
  })
