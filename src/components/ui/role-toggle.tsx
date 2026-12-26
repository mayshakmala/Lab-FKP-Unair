"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface RoleToggleProps<T extends string> {
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
}

export function RoleToggle<T extends string>({ options, value, onChange, className }: RoleToggleProps<T>) {
  return (
    <div
      className={cn(
        "flex bg-gray-100 rounded-lg p-1",
        className
      )}
      role="radiogroup"
      aria-label="Pilih peran"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex-1 py-2 px-4 text-sm font-medium rounded-md transition-all",
            value === option.value
              ? "bg-white text-indigo-600 shadow-sm"
              : "text-gray-600 hover:text-gray-900"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}