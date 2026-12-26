"use client"

import { Icon } from "@/components/lab/icons"

export function PrintButton() {
  return (
    <button type="button" className="btn" onClick={() => window.print()}>
      <Icon name="print" /> Cetak atau simpan PDF
    </button>
  )
}
