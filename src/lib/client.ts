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

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Terjadi kesalahan"

// Ambil data dari API. `url` null berarti belum perlu mengambil apa-apa.
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState("")
  const latest = useRef(0)

  const reload = useCallback(async () => {
    if (!url) return
    const ticket = ++latest.current
    try {
      const result = await api<T>(url)
      if (ticket !== latest.current) return // jawaban lama, sudah ada permintaan baru
      setData(result)
      setError("")
    } catch (err) {
      if (ticket === latest.current) setError(errorText(err))
    }
  }, [url])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, error, reload, setData }
}
