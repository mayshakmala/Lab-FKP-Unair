"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import dynamic from "next/dynamic"
import { Icon } from "@/components/lab/icons"
import { EmptyState, ErrorAlert, Skeleton, StatusBadge, Track } from "@/components/lab/ui"
import {
  kindLabel,
  requestKey,
  statusMeta,
  statusOptions,
  type Kind,
  type RequestDto,
} from "@/lib/flow"
import { useApi } from "@/lib/client"
import type { IconName } from "@/lib/lab"
import { formatShortDate } from "@/lib/time"

const RequestDrawer = dynamic(() => import("@/components/lab/request-detail"))

type ListData = { items: RequestDto[]; total: number; pageSize: number }

// `?buka=ruang-3` dipakai notifikasi untuk langsung membuka satu request
export function useOpenRequest() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const match = /^(ruang|alat|surat)-(\d+)$/.exec(params.get("buka") ?? "")
  const key = match?.[0] ?? null
  return {
    open: key,
    setOpen: (next: string | null) =>
      router.replace(next ? `${pathname}?buka=${next}` : pathname, { scroll: false }),
  }
}

export function RequestTable({
  items,
  onOpen,
  showApplicant = true,
}: {
  items: RequestDto[]
  onOpen: (key: string) => void
  showApplicant?: boolean
}) {
  return (
    <table className="requests">
      <thead>
        <tr>
          <th>Request</th>
          {showApplicant && <th>Pemohon</th>}
          <th>Jadwal</th>
          <th>Proses</th>
          <th>Status</th>
          <th>
            <span className="sr-only">Buka</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={requestKey(item)} onClick={() => onOpen(requestKey(item))}>
            <td>
              <strong>{item.title}</strong>
              <small className="mono">{item.number}</small>
            </td>
            {showApplicant && (
              <td data-label="Pemohon">
                {item.applicant.name}
                <small>{item.applicant.identity}</small>
              </td>
            )}
            <td data-label="Jadwal">
              {item.schedule ?? `Diajukan ${formatShortDate(item.createdAt)}`}
            </td>
            <td data-label="Proses">
              <Track nodes={item.track} compact />
            </td>
            <td data-label="Status">
              <StatusBadge status={item.status} />
            </td>
            <td className="open-cell">
              <button
                type="button"
                className="link"
                onClick={(e) => {
                  e.stopPropagation()
                  onOpen(requestKey(item))
                }}
                aria-label={`Buka ${item.number}`}
              >
                Buka <Icon name="arrow" size={15} />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function RequestList({
  kinds,
  view = "all",
  filters = true,
  showApplicant = true,
  emptyIcon = "clipboard",
  emptyTitle = "Belum ada request",
  emptyText,
  onChanged,
}: {
  kinds: Kind[]
  view?: string
  filters?: boolean
  showApplicant?: boolean
  emptyIcon?: IconName
  emptyTitle?: string
  emptyText?: string
  onChanged?: () => void
}) {
  const { open, setOpen } = useOpenRequest()
  const [kind, setKind] = useState<Kind>(() => {
    const wanted = open?.split("-")[0] as Kind | undefined
    return wanted && kinds.includes(wanted) ? wanted : kinds[0]
  })
  const [search, setSearch] = useState("")
  const [q, setQ] = useState("")
  const [status, setStatus] = useState("")
  const [page, setPage] = useState(1)

  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const query = new URLSearchParams({ kind, view, q, status, page: String(page) })
  const { data, error, reload } = useApi<ListData>(`/api/requests?${query}`, true)
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const filtered = !!q || !!status

  return (
    <>
      <div className="panel">
        {(kinds.length > 1 || filters) && (
          <div className="table-tools">
            {kinds.length > 1 && (
              <div className="segmented" role="tablist">
                {kinds.map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={k === kind}
                    className={k === kind ? "active" : ""}
                    onClick={() => {
                      setKind(k)
                      setStatus("")
                      setPage(1)
                    }}
                  >
                    {kindLabel[k].replace("Peminjaman ", "").replace(" bebas pinjam", "").replace(/^./, (c) => c.toUpperCase())}
                  </button>
                ))}
              </div>
            )}
            {filters && (
              <div className="tools-right">
                <label className="search">
                  <Icon name="search" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nomor, nama, atau alat"
                    aria-label="Cari request"
                  />
                </label>
                {view === "all" && (
                  <select
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value)
                      setPage(1)
                    }}
                    aria-label="Saring status"
                  >
                    <option value="">Semua status</option>
                    {statusOptions[kind].map((s) => (
                      <option key={s} value={s}>
                        {statusMeta[s].label}
                      </option>
                    ))}
                    {kind === "alat" && <option value="TERLAMBAT">Terlambat kembali</option>}
                  </select>
                )}
              </div>
            )}
          </div>
        )}
        <ErrorAlert message={error} />
        {!data ? (
          !error && <Skeleton rows={4} />
        ) : data.items.length ? (
          <RequestTable items={data.items} onOpen={setOpen} showApplicant={showApplicant} />
        ) : (
          <EmptyState
            icon={filtered ? "search" : emptyIcon}
            title={filtered ? "Tidak ada yang cocok" : emptyTitle}
            description={filtered ? "Coba kata kunci atau status lain." : emptyText}
          />
        )}
        {pages > 1 && (
          <nav className="pager" aria-label="Halaman">
            <button type="button" className="btn secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Sebelumnya
            </button>
            <span>
              Halaman {page} dari {pages}
            </span>
            <button type="button" className="btn secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              Berikutnya
            </button>
          </nav>
        )}
      </div>
      <RequestOpener
        onChanged={() => {
          reload()
          onChanged?.()
        }}
      />
    </>
  )
}

export function RequestOpener({ onChanged }: { onChanged?: () => void }) {
  const { open, setOpen } = useOpenRequest()
  if (!open) return null
  return (
    <RequestDrawer key={open} target={open} onClose={() => setOpen(null)} onChanged={onChanged} />
  )
}
