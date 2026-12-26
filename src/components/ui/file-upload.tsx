"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Upload, X, FileText, Image, AlertCircle, CheckCircle } from "lucide-react"

interface FileUploadProps {
  label?: string
  accept?: string
  maxSizeMB?: number
  onChange?: (file: File | null) => void
  value?: File | null
  error?: string
  preview?: boolean
}

export function FileUpload({
  label = "Upload File",
  accept = ".jpg,.jpeg,.png,.pdf",
  maxSizeMB = 2,
  onChange,
  value,
  error,
  preview = true,
}: FileUploadProps) {
  const [dragActive, setDragActive] = React.useState(false)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (value && preview) {
      const url = URL.createObjectURL(value)
      setPreviewUrl(url)
      return () => URL.revokeObjectURL(url)
    } else if (!value) {
      setPreviewUrl(null)
    }
  }, [value, preview])

  const validateFile = (file: File): string | null => {
    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"]
    if (!allowedTypes.includes(file.type)) {
      return "Format file tidak didukung. Gunakan JPG, PNG, atau PDF."
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      return `Ukuran file maksimal ${maxSizeMB} MB.`
    }
    return null
  }

  const handleFileSelect = (file: File | null) => {
    if (!file) {
      onChange?.(null)
      setPreviewUrl(null)
      return
    }

    const validationError = validateFile(file)
    if (validationError) {
      onChange?.(null)
      return
    }

    onChange?.(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    handleFileSelect(file)
  }

  const removeFile = () => {
    handleFileSelect(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const getFileIcon = (file: File) => {
    if (file.type === "application/pdf") return <FileText className="w-8 h-8 text-red-500" />
    return <Image className="w-8 h-8 text-green-500" />
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}
        </label>
      )}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors",
          dragActive
            ? "border-indigo-500 bg-indigo-50"
            : "border-gray-300 hover:border-indigo-400",
          error && "border-red-500 bg-red-50"
        )}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            fileInputRef.current?.click()
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          aria-label={label}
          disabled={!!value}
        />

        {value && preview && previewUrl ? (
          <div className="flex items-center justify-between p-4 bg-white border rounded-lg">
            <div className="flex items-center gap-3">
              {getFileIcon(value)}
              <div>
                <p className="font-medium text-gray-900 truncate max-w-[200px]">
                  {value.name}
                </p>
                <p className="text-sm text-gray-500">{formatFileSize(value.size)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={removeFile}
              className="text-gray-400 hover:text-red-500 transition-colors"
              aria-label="Hapus file"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <Upload className="mx-auto w-10 h-10 text-gray-400" />
            <div>
              <p className="text-gray-700 font-medium">
                {value ? "File dipilih" : "Seret & lepas file di sini, atau klik untuk memilih"}
              </p>
              <p className="text-sm text-gray-500">
                Format: JPG, PNG, PDF • Maksimal {maxSizeMB} MB
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-3 flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {value && !error && (
          <div className="mt-3 flex items-center gap-2 text-green-600 text-sm">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>File siap diunggah</span>
          </div>
        )}
      </div>
    </div>
  )
}