"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export async function api<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || "Terjadi kesalahan server")
  return data
}

const LIVE_EVERY = 10_000

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Terjadi kesalahan"

// Ambil data dari API. `url` null berarti belum perlu mengambil apa-apa.
// `live` menyegarkan data sendiri, supaya pengajuan baru muncul tanpa memuat ulang halaman.
export function useApi<T>(url: string | null, live = false) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState("")
  const latest = useRef(0)

  const reload = useCallback(async (quiet = false) => {
    if (!url) return
    const ticket = ++latest.current
    try {
      const result = await api<T>(url)
      if (ticket !== latest.current) return // jawaban lama, sudah ada permintaan baru
      setData((old) => (quiet && JSON.stringify(old) === JSON.stringify(result) ? old : result))
      setError("")
    } catch (err) {
      if (ticket === latest.current && !quiet) setError(errorText(err))
    }
  }, [url])

  useEffect(() => {
    reload()
  }, [reload])

  useEffect(() => {
    if (!live) return
    const refresh = () => document.visibilityState === "visible" && reload(true)
    const timer = setInterval(refresh, LIVE_EVERY)
    document.addEventListener("visibilitychange", refresh)
    window.addEventListener("focus", refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", refresh)
      window.removeEventListener("focus", refresh)
    }
  }, [live, reload])

  return { data, error, reload: useCallback(() => reload(), [reload]), setData }
}
