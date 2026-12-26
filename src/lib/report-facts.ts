import type { Report } from "@prisma/client"

export const reportFacts = (r: Report) => ({
  number: r.number,
  kind: r.kind,
  from: r.fromDate,
  to: r.toDate,
  labId: r.labId,
  status: r.status,
  summary: r.summary,
})
