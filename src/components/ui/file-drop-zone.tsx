"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { useLocale } from "next-intl"
import { UploadSimple } from "@phosphor-icons/react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

/**
 * Checks whether a dropped File matches an HTML input `accept` string.
 * Supports wildcards (`image/*`, `video/*`), MIME types (`application/pdf`),
 * and extensions (`.glb`, `.dwg`).
 */
export function matchesFileAccept(file: File, accept?: string | null): boolean {
  if (!accept || !accept.trim()) return true
  const tokens = accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
  if (tokens.length === 0) return true

  const fileName = (file.name || "").toLowerCase()
  const mime = (file.type || "").toLowerCase()

  return tokens.some((token) => {
    if (token === "*/*") return true
    if (token.startsWith(".")) return fileName.endsWith(token)
    if (token.endsWith("/*")) {
      const prefix = token.slice(0, -1)
      return mime.startsWith(prefix)
    }
    return mime === token
  })
}

export function filterFilesByAccept(
  fileList: FileList | File[],
  accept?: string | null
): File[] {
  return Array.from(fileList).filter((file) => matchesFileAccept(file, accept))
}

export function hasDraggedFiles(e: DragEvent | React.DragEvent): boolean {
  const types = e.dataTransfer?.types
  if (!types) return false
  return Array.from(types).includes("Files")
}

export interface UseFileDropOptions {
  accept?: string
  multiple?: boolean
  disabled?: boolean
  onFiles: (files: File[]) => void
  onReject?: (rejectedCount: number) => void
}

/**
 * Reusable drag-and-drop hook for any custom upload area or dialog.
 */
export function useFileDrop({
  accept,
  multiple = true,
  disabled = false,
  onFiles,
  onReject,
}: UseFileDropOptions) {
  const [isDragOver, setIsDragOver] = useState(false)
  const depthRef = useRef(0)

  const reset = useCallback(() => {
    depthRef.current = 0
    setIsDragOver(false)
  }, [])

  const onDragEnter = useCallback(
    (e: React.DragEvent) => {
      if (disabled || !hasDraggedFiles(e)) return
      e.preventDefault()
      e.stopPropagation()
      depthRef.current += 1
      setIsDragOver(true)
    },
    [disabled]
  )

  const onDragOver = useCallback(
    (e: React.DragEvent) => {
      if (disabled || !hasDraggedFiles(e)) return
      e.preventDefault()
      e.stopPropagation()
      e.dataTransfer.dropEffect = "copy"
    },
    [disabled]
  )

  const onDragLeave = useCallback(
    (e: React.DragEvent) => {
      if (disabled || !hasDraggedFiles(e)) return
      e.preventDefault()
      e.stopPropagation()
      depthRef.current = Math.max(0, depthRef.current - 1)
      if (depthRef.current === 0) {
        setIsDragOver(false)
      }
    },
    [disabled]
  )

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      if (disabled || !hasDraggedFiles(e)) return
      e.preventDefault()
      e.stopPropagation()
      reset()
      const all = Array.from(e.dataTransfer.files || [])
      if (all.length === 0) return
      const accepted = filterFilesByAccept(all, accept)
      if (accepted.length === 0) {
        onReject?.(all.length)
        return
      }
      onFiles(multiple ? accepted : [accepted[0]])
    },
    [accept, disabled, multiple, onFiles, onReject, reset]
  )

  return {
    isDragOver,
    reset,
    dropProps: {
      "data-file-drop-zone": "true",
      onDragEnter,
      onDragOver,
      onDragLeave,
      onDrop,
    },
  }
}

export interface FileDropZoneProps {
  children: React.ReactNode
  accept?: string
  multiple?: boolean
  disabled?: boolean
  onFiles: (files: File[]) => void
  onReject?: (rejectedCount: number) => void
  overlayTitle?: string
  overlaySubtitle?: string
  className?: string
  overlayClassName?: string
}

/**
 * Reusable drag-and-drop wrapper with a sleek translucent drop overlay.
 */
export function FileDropZone({
  children,
  accept,
  multiple = true,
  disabled = false,
  onFiles,
  onReject,
  overlayTitle,
  overlaySubtitle,
  className,
  overlayClassName,
}: FileDropZoneProps) {
  const locale = useLocale()
  const isFa = locale === "fa"
  const { isDragOver, dropProps } = useFileDrop({
    accept,
    multiple,
    disabled,
    onFiles,
    onReject:
      onReject ??
      (() => {
        toast.error(
          isFa
            ? "فرمت فایل رها شده پشتیبانی نمی‌شود"
            : "Dropped file type is not supported"
        )
      }),
  })

  return (
    <div {...dropProps} className={cn("relative", className)}>
      {children}
      {isDragOver && (
        <div
          className={cn(
            "pointer-events-none absolute inset-2 z-40 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary bg-primary/10 px-4 text-center backdrop-blur-sm animate-in fade-in duration-150",
            overlayClassName
          )}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary shadow-sm">
            <UploadSimple className="h-6 w-6" weight="bold" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            {overlayTitle ||
              (isFa ? "فایل‌ها را اینجا رها کنید" : "Drop files here to upload")}
          </p>
          {overlaySubtitle && (
            <p className="text-xs text-muted-foreground">{overlaySubtitle}</p>
          )}
        </div>
      )}
    </div>
  )
}

function findActiveFileInput(): HTMLInputElement | null {
  if (typeof document === "undefined") return null

  const isUsable = (el: HTMLInputElement) => !el.disabled

  // Prioritize the topmost open modal/dialog first
  const dialogs = Array.from(
    document.querySelectorAll<HTMLElement>(
      '[role="dialog"][data-state="open"], [role="dialog"]:not([hidden]), dialog[open]'
    )
  )
  for (let i = dialogs.length - 1; i >= 0; i--) {
    const dialogInputs = Array.from(
      dialogs[i].querySelectorAll<HTMLInputElement>('input[type="file"]')
    ).filter(isUsable)
    if (dialogInputs.length > 0) {
      return dialogInputs[0]
    }
  }

  // Fallback to page-level active file input
  const pageInputs = Array.from(
    document.querySelectorAll<HTMLInputElement>('input[type="file"]')
  ).filter(isUsable)
  return pageInputs.length > 0 ? pageInputs[0] : null
}

/**
 * Global drag-and-drop host mounted once in `src/app/[locale]/layout.tsx`.
 * Automatically enables drag-and-drop file upload for ALL `<input type="file">`
 * controls across the app (while yielding to any explicit `[data-file-drop-zone]`).
 */
export function GlobalFileDropHost() {
  const locale = useLocale()
  const isFa = locale === "fa"
  const [overlayState, setOverlayState] = useState<{
    active: boolean
    hasTarget: boolean
    accept: string
  }>({ active: false, hasTarget: false, accept: "" })
  const depthRef = useRef(0)

  useEffect(() => {
    const isInsideCustomZone = (target: EventTarget | null) =>
      target instanceof Element && Boolean(target.closest("[data-file-drop-zone]"))

    const clearOverlay = () => {
      depthRef.current = 0
      setOverlayState({ active: false, hasTarget: false, accept: "" })
    }

    const onDragEnter = (e: DragEvent) => {
      if (!hasDraggedFiles(e)) return
      if (isInsideCustomZone(e.target)) {
        clearOverlay()
        return
      }
      e.preventDefault()
      depthRef.current += 1
      const targetInput = findActiveFileInput()
      setOverlayState({
        active: true,
        hasTarget: Boolean(targetInput),
        accept: targetInput?.accept || "",
      })
    }

    const onDragOver = (e: DragEvent) => {
      if (!hasDraggedFiles(e)) return
      if (isInsideCustomZone(e.target)) {
        clearOverlay()
        return
      }
      e.preventDefault()
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = findActiveFileInput() ? "copy" : "none"
      }
    }

    const onDragLeave = (e: DragEvent) => {
      if (!hasDraggedFiles(e)) return
      if (isInsideCustomZone(e.target)) return
      depthRef.current = Math.max(0, depthRef.current - 1)
      if (depthRef.current === 0) {
        clearOverlay()
      }
    }

    const onDrop = (e: DragEvent) => {
      if (!hasDraggedFiles(e)) return
      if (isInsideCustomZone(e.target)) {
        clearOverlay()
        return
      }
      e.preventDefault()
      clearOverlay()

      const dropped = Array.from(e.dataTransfer?.files || [])
      if (dropped.length === 0) return

      const input = findActiveFileInput()
      if (!input) {
        toast.info(
          isFa
            ? "در این صفحه بخش آپلود فعالی وجود ندارد"
            : "No active upload field on this page"
        )
        return
      }

      const accept = input.accept || ""
      const accepted = filterFilesByAccept(dropped, accept)
      if (accepted.length === 0) {
        toast.error(
          isFa
            ? `فرمت فایل نامعتبر است${accept ? ` (مجاز: ${accept})` : ""}`
            : `Unsupported file type${accept ? ` (allowed: ${accept})` : ""}`
        )
        return
      }

      const filesToAssign = input.multiple ? accepted : [accepted[0]]
      const dt = new DataTransfer()
      filesToAssign.forEach((f) => dt.items.add(f))

      try {
        // Assign via native setter so React's internal value tracking always fires
        const descriptor = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "files"
        )
        if (descriptor?.set) {
          descriptor.set.call(input, dt.files)
        } else {
          input.files = dt.files
        }
      } catch {
        // fallback ignored
      }

      input.dispatchEvent(new Event("input", { bubbles: true }))
      input.dispatchEvent(new Event("change", { bubbles: true }))
    }

    window.addEventListener("dragenter", onDragEnter)
    window.addEventListener("dragover", onDragOver)
    window.addEventListener("dragleave", onDragLeave)
    window.addEventListener("drop", onDrop)
    window.addEventListener("dragend", clearOverlay)
    window.addEventListener("blur", clearOverlay)

    return () => {
      window.removeEventListener("dragenter", onDragEnter)
      window.removeEventListener("dragover", onDragOver)
      window.removeEventListener("dragleave", onDragLeave)
      window.removeEventListener("drop", onDrop)
      window.removeEventListener("dragend", clearOverlay)
      window.removeEventListener("blur", clearOverlay)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFa])

  if (!overlayState.active) return null

  return (
    <div
      dir={isFa ? "rtl" : "ltr"}
      className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center bg-background/45 p-6 backdrop-blur-[3px] animate-in fade-in duration-150"
    >
      <div
        className={cn(
          "flex w-full max-w-md flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed px-8 py-10 text-center shadow-2xl backdrop-blur-xl",
          overlayState.hasTarget
            ? "border-primary bg-card/95 text-foreground"
            : "border-muted-foreground/40 bg-card/90 text-muted-foreground"
        )}
      >
        <div
          className={cn(
            "flex h-14 w-14 items-center justify-center rounded-2xl shadow-inner",
            overlayState.hasTarget
              ? "bg-primary/15 text-primary"
              : "bg-muted text-muted-foreground"
          )}
        >
          <UploadSimple className="h-7 w-7" weight="duotone" />
        </div>
        <div className="space-y-1">
          <p className="text-base font-bold">
            {overlayState.hasTarget
              ? isFa
                ? "فایل را اینجا رها کنید تا آپلود شود"
                : "Drop file here to upload"
              : isFa
                ? "بخش آپلود فعالی در این صفحه نیست"
                : "No active upload field on this page"}
          </p>
          {overlayState.hasTarget && overlayState.accept && (
            <p dir="ltr" className="font-mono text-[11px] text-muted-foreground">
              {overlayState.accept}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
