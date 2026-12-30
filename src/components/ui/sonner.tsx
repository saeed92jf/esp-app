"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import {
  CheckCircle as CircleCheckIcon,
  Info as InfoIcon,
  Warning as TriangleAlertIcon,
  XCircle as OctagonXIcon,
  SpinnerGap as Loader2Icon,
} from "@phosphor-icons/react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position="top-center"
      offset={{ top: 18 }}
      mobileOffset={{ top: 12 }}
      gap={10}
      visibleToasts={4}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon weight="duotone" className="size-[19px] shrink-0 text-emerald-600 dark:text-emerald-400" />
        ),
        info: (
          <InfoIcon weight="duotone" className="size-[19px] shrink-0 text-sky-600 dark:text-sky-400" />
        ),
        warning: (
          <TriangleAlertIcon weight="duotone" className="size-[19px] shrink-0 text-amber-600 dark:text-amber-400" />
        ),
        error: (
          <OctagonXIcon weight="duotone" className="size-[19px] shrink-0 text-rose-600 dark:text-rose-400" />
        ),
        loading: (
          <Loader2Icon weight="bold" className="size-[18px] shrink-0 animate-spin text-primary" />
        ),
      }}
      style={
        {
          "--normal-bg": "color-mix(in oklab, var(--popover) 92%, transparent)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "color-mix(in oklab, var(--border) 80%, transparent)",
          "--border-radius": "1rem",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "cn-toast !rounded-2xl !border !px-4 !py-3 !backdrop-blur-xl !shadow-[0_14px_38px_-12px_rgba(0,0,0,0.2)] dark:!shadow-[0_16px_42px_-12px_rgba(0,0,0,0.55)] !text-[13px] !font-semibold !tracking-tight !items-center !gap-2.5",
          title: "!text-[13px] !font-semibold !leading-snug",
          description: "!text-xs !font-normal !opacity-85 !leading-relaxed !mt-0.5",
          closeButton:
            "!border-border/60 !bg-background/90 !text-muted-foreground hover:!bg-muted hover:!text-foreground !shadow-sm !transition-colors",
          success:
            "!bg-emerald-50/95 !text-emerald-950 !border-emerald-200/90 dark:!bg-emerald-950/90 dark:!text-emerald-100 dark:!border-emerald-800/70",
          error:
            "!bg-rose-50/95 !text-rose-950 !border-rose-200/90 dark:!bg-rose-950/90 dark:!text-rose-100 dark:!border-rose-800/70",
          warning:
            "!bg-amber-50/95 !text-amber-950 !border-amber-200/90 dark:!bg-amber-950/90 dark:!text-amber-100 dark:!border-amber-800/70",
          info:
            "!bg-sky-50/95 !text-sky-950 !border-sky-200/90 dark:!bg-sky-950/90 dark:!text-sky-100 dark:!border-sky-800/70",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
