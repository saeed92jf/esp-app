"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import {
  Sparkle,
  CheckCircle,
  SpinnerGap,
  FileArchive,
  FilePdf,
  FolderOpen,
  FileXls,
  EnvelopeSimpleOpen,
} from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AiReviewProcessingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  fileCount?: number;
}

const STEPS = [
  {
    key: "read",
    icon: EnvelopeSimpleOpen,
    en: "Reading request letter & document metadata",
    fa: "خواندن متن درخواست و مشخصات مدارک",
  },
  {
    key: "archives",
    icon: FileArchive,
    en: "Checking & extracting ZIP / RAR archives",
    fa: "بررسی و استخراج فایل‌های فشرده ZIP / RAR",
  },
  {
    key: "cad",
    icon: FilePdf,
    en: "Converting DWG drawings to PDF (keeping originals)",
    fa: "تبدیل نقشه‌های DWG به PDF (با حفظ فایل اصلی)",
  },
  {
    key: "classify",
    icon: FolderOpen,
    en: "Classifying files into the 13 Template Quotation folders",
    fa: "دسته‌بندی مدارک در ۱۳ پوشه استاندارد Template Quotation",
  },
  {
    key: "excel",
    icon: FileXls,
    en: "Structuring technical data, risks & emphases into Excel",
    fa: "استخراج داده‌های فنی، ریسک‌ها و تاکیدها در اکسل ۶ شیتی",
  },
];

export function AiReviewProcessingDialog({
  open,
  onOpenChange,
  title,
  fileCount = 0,
}: AiReviewProcessingDialogProps) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const [activeStep, setActiveStep] = useState(0);
  const [progress, setProgress] = useState(8);

  useEffect(() => {
    if (!open) {
      setActiveStep(0);
      setProgress(8);
      return;
    }

    const stepTimer = window.setInterval(() => {
      setActiveStep((prev) => (prev < STEPS.length - 1 ? prev + 1 : prev));
    }, 1500);

    const progressTimer = window.setInterval(() => {
      setProgress((prev) => (prev < 92 ? prev + 2 : prev));
    }, 180);

    return () => {
      window.clearInterval(stepTimer);
      window.clearInterval(progressTimer);
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden gap-0">
        {/* Animated Nano-Banana / Gemini Hero Surface */}
        <div className="relative h-44 w-full overflow-hidden flex flex-col items-center justify-center bg-gradient-to-br from-primary/15 via-violet-500/15 to-cyan-500/15 border-b border-border/60">
          {/* Soft drifting aura blobs */}
          <div className="absolute -top-12 -start-10 size-44 rounded-full bg-primary/30 blur-3xl animate-pulse" />
          <div
            className="absolute -bottom-14 -end-10 size-48 rounded-full bg-violet-500/25 blur-3xl animate-pulse"
            style={{ animationDelay: "600ms" }}
          />
          <div
            className="absolute top-6 end-16 size-32 rounded-full bg-cyan-400/20 blur-2xl animate-pulse"
            style={{ animationDelay: "300ms" }}
          />

          {/* Shimmer sweep */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.22)_50%,transparent_75%)] dark:bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.08)_50%,transparent_75%)] bg-[length:200%_100%] animate-pulse" />

          {/* Central orbiting sparkle emblem */}
          <div className="relative flex items-center justify-center">
            <div className="absolute size-20 rounded-full border-2 border-primary/40 border-t-primary animate-spin" />
            <div
              className="absolute size-24 rounded-full border border-violet-500/30 border-b-cyan-400/70 animate-spin"
              style={{ animationDirection: "reverse", animationDuration: "3.2s" }}
            />
            <div className="relative size-14 rounded-2xl bg-background/90 backdrop-blur-md border border-primary/30 shadow-lg flex items-center justify-center">
              <Sparkle className="size-7 text-primary animate-pulse" weight="duotone" />
            </div>
          </div>

          <div className="relative mt-4 flex items-center gap-2">
            <Badge variant="secondary" className="text-[11px] font-medium bg-background/80 backdrop-blur-sm border border-border/60 gap-1.5 px-2.5 py-0.5">
              <SpinnerGap className="size-3 animate-spin text-primary" />
              <span>{isFa ? "در حال پردازش هوشمند مدارک..." : "AI Processing Package..."}</span>
            </Badge>
            {fileCount > 0 && (
              <Badge variant="outline" className="text-[11px] bg-background/80 backdrop-blur-sm">
                {isFa ? `${fileCount} فایل` : `${fileCount} Files`}
              </Badge>
            )}
          </div>
        </div>

        <DialogHeader className="px-5 pt-4 pb-2 text-start">
          <DialogTitle className="text-base font-bold text-foreground truncate">
            {title || (isFa ? "تحلیل و دسته‌بندی هوشمند کوتیشن" : "AI Quotation Review")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isFa
              ? "لطفاً چند لحظه صبر کنید؛ ساختار پوشه‌ها و خلاصه اکسل در حال آماده‌سازی است."
              : "Please wait while the AI analyzes documents, prepares folder classifications, and builds the Excel summary."}
          </DialogDescription>
        </DialogHeader>

        {/* Smooth Progress Bar */}
        <div className="px-5 pt-2 pb-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>{isFa ? "پیشرفت پردازش" : "Progress"}</span>
            <span className="font-mono font-semibold text-foreground">{progress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary via-violet-500 to-cyan-500 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Live Multi-Step Pipeline */}
        <div className="px-5 pb-4 space-y-2">
          {STEPS.map((step, idx) => {
            const StepIcon = step.icon;
            const isDone = idx < activeStep;
            const isCurrent = idx === activeStep;
            return (
              <div
                key={step.key}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3 py-2 text-xs transition-all duration-200",
                  isDone && "border-emerald-500/25 bg-emerald-500/5 text-foreground",
                  isCurrent && "border-primary/40 bg-primary/5 text-foreground shadow-xs",
                  !isDone && !isCurrent && "border-border/50 bg-muted/20 text-muted-foreground opacity-70"
                )}
              >
                {isDone ? (
                  <CheckCircle className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" weight="fill" />
                ) : isCurrent ? (
                  <SpinnerGap className="size-4 text-primary shrink-0 animate-spin" />
                ) : (
                  <StepIcon className="size-4 shrink-0" />
                )}
                <span className={cn("truncate", isCurrent && "font-semibold")}>
                  {isFa ? step.fa : step.en}
                </span>
              </div>
            );
          })}
        </div>

        <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/50 bg-muted/20 sm:justify-between">
          <span className="text-[11px] text-muted-foreground">
            {isFa ? "پیش‌نمایش طراحی (اتصال نهایی بک‌اند AI در مرحله بعد)" : "Processing preview (live AI pipeline connects next)"}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {isFa ? "بستن" : "Close"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
