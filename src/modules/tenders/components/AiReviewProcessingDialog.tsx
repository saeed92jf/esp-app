"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import {
  Sparkle,
  CheckCircle,
  WarningCircle,
  SpinnerGap,
  TerminalWindow,
  FolderOpen,
  Cpu,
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
import { getAuthToken } from "@/lib/auth/token-storage";
import { cn } from "@/lib/utils";

export interface AiReviewPayload {
  source: "email" | "manual";
  rfq_code?: string;
  company?: string;
  subject?: string;
  body_text: string;
  files: Array<{
    name: string;
    relative_path?: string;
    size_bytes?: number;
    file_type?: string;
  }>;
  rawFiles?: File[];
}

interface OrganizedResult {
  package_folder: string;
  saved_count: number;
  excel_file: string;
  skipped_junk?: string[];
}

interface LogEntry {
  ts: string;
  level: "info" | "ok" | "warn" | "error";
  stage: string;
  message: string;
}

interface ClassificationItem {
  file: string;
  folder: string;
  confidence: string;
  reason: string;
}

interface AiSummary {
  classifications?: ClassificationItem[];
  risks?: string[];
  emphases?: string[];
  questions?: string[];
}

interface AiReviewProcessingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  payload: AiReviewPayload | null;
}

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function nowTs(): string {
  const d = new Date();
  return d.toISOString().slice(11, 23);
}

export function AiReviewProcessingDialog({
  open,
  onOpenChange,
  title,
  payload,
}: AiReviewProcessingDialogProps) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const [phase, setPhase] = useState<"checking" | "connected" | "running" | "done" | "error">("checking");
  const [modelName, setModelName] = useState<string>("");
  const [storagePath, setStoragePath] = useState<string>("");
  const [progress, setProgress] = useState<number>(10);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<AiSummary | null>(null);
  const [organized, setOrganized] = useState<OrganizedResult | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  useEffect(() => {
    if (!open || !payload) return;

    let cancelled = false;
    setPhase("checking");
    setModelName("");
    setStoragePath("");
    setProgress(20);
    setErrorMsg(null);
    setSummary(null);
    setOrganized(null);
    setLogs([
      {
        ts: nowTs(),
        level: "info",
        stage: "init",
        message: "Reading active AI model & API key from Admin Settings...",
      },
    ]);

    const runPreflight = async () => {
      try {
        const preRes = await fetch("/api/tenders/ai-review/preflight", {
          method: "POST",
          headers: authHeaders(),
        });
        const preJson = await preRes.json().catch(() => ({}));
        if (cancelled) return;

        if (preJson.model_name) setModelName(preJson.model_name);
        if (preJson.storage_path) setStoragePath(preJson.storage_path);
        if (Array.isArray(preJson.logs) && preJson.logs.length > 0) {
          setLogs(preJson.logs);
        }

        if (!preRes.ok || !preJson.ok) {
          setPhase("error");
          setProgress(100);
          setErrorMsg(
            preJson.error ||
              preJson.detail ||
              "Could not connect to the configured Google AI model."
          );
          return;
        }

        setPhase("connected");
        setProgress(45);
        setLogs((prev) => [
          ...prev,
          {
            ts: nowTs(),
            level: "ok",
            stage: "ready",
            message:
              "Ready. Click 'Analyze Data' to run full Rule 37 classification, risk & emphasis extraction.",
          },
        ]);
      } catch (err: unknown) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : "Network error during AI connection check.";
        setLogs((prev) => [...prev, { ts: nowTs(), level: "error", stage: "network", message: msg }]);
        setErrorMsg(msg);
        setPhase("error");
        setProgress(100);
      }
    };

    runPreflight();
    return () => {
      cancelled = true;
    };
  }, [open, payload]);

  const handleAnalyzeData = async () => {
    if (!payload) return;
    setPhase("running");
    setProgress(68);
    setErrorMsg(null);
    setSummary(null);
    setOrganized(null);
    setLogs((prev) => [
      ...prev,
      {
        ts: nowTs(),
        level: "info",
        stage: "analyze",
        message: `Starting Rule 37 analysis with '${modelName}' (${payload.files.length} file(s))...`,
      },
    ]);

    try {
      let runRes: Response;
      if (payload.rawFiles && payload.rawFiles.length > 0) {
        const fd = new FormData();
        const relativePaths = payload.rawFiles.map(
          (f) => (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name
        );
        fd.append(
          "metadata_json",
          JSON.stringify({
            source: payload.source,
            rfq_code: payload.rfq_code,
            company: payload.company,
            subject: payload.subject,
            body_text: payload.body_text,
            relative_paths: relativePaths,
          })
        );
        for (const file of payload.rawFiles) {
          fd.append("files", file, file.name);
        }
        const token = getAuthToken();
        const headers: Record<string, string> = { Accept: "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;
        runRes = await fetch("/api/tenders/ai-review/execute", {
          method: "POST",
          headers,
          body: fd,
        });
      } else {
        runRes = await fetch("/api/tenders/ai-review/run", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            source: payload.source,
            rfq_code: payload.rfq_code,
            company: payload.company,
            subject: payload.subject,
            body_text: payload.body_text,
            files: payload.files,
          }),
        });
      }
      const runJson = await runRes.json().catch(() => ({}));

      if (runJson.model_name) setModelName(runJson.model_name);
      if (runJson.storage_path) setStoragePath(runJson.storage_path);
      if (Array.isArray(runJson.logs) && runJson.logs.length > 0) {
        setLogs(runJson.logs);
      }

      if (!runRes.ok || !runJson.ok) {
        setPhase("error");
        setProgress(100);
        setErrorMsg(runJson.error || runJson.detail || "AI analysis failed.");
        return;
      }

      setSummary(runJson.summary || null);
      setOrganized(runJson.organized || null);
      setProgress(100);
      setPhase("done");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error during AI analysis.";
      setLogs((prev) => [...prev, { ts: nowTs(), level: "error", stage: "network", message: msg }]);
      setErrorMsg(msg);
      setPhase("error");
      setProgress(100);
    }
  };

  const isBusy = phase === "checking" || phase === "running";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden gap-0">
        {/* Animated Nano-Banana / Gemini Hero Surface */}
        <div
          className={cn(
            "relative h-36 w-full overflow-hidden flex flex-col items-center justify-center border-b border-border/60 transition-colors duration-300",
            phase === "error"
              ? "bg-gradient-to-br from-rose-500/15 via-orange-500/10 to-background"
              : phase === "done"
                ? "bg-gradient-to-br from-emerald-500/15 via-cyan-500/10 to-background"
                : "bg-gradient-to-br from-primary/15 via-violet-500/15 to-cyan-500/15"
          )}
        >
          {isBusy && (
            <>
              <div className="absolute -top-12 -start-10 size-44 rounded-full bg-primary/30 blur-3xl animate-pulse" />
              <div
                className="absolute -bottom-14 -end-10 size-48 rounded-full bg-violet-500/25 blur-3xl animate-pulse"
                style={{ animationDelay: "500ms" }}
              />
            </>
          )}

          <div className="relative flex items-center justify-center">
            {isBusy && (
              <>
                <div className="absolute size-16 rounded-full border-2 border-primary/40 border-t-primary animate-spin" />
                <div
                  className="absolute size-20 rounded-full border border-violet-500/30 border-b-cyan-400/70 animate-spin"
                  style={{ animationDirection: "reverse", animationDuration: "3s" }}
                />
              </>
            )}
            <div className="relative size-12 rounded-2xl bg-background/90 backdrop-blur-md border border-border shadow-md flex items-center justify-center">
              {phase === "error" ? (
                <WarningCircle className="size-6 text-destructive" weight="fill" />
              ) : phase === "done" || phase === "connected" ? (
                <CheckCircle className="size-6 text-emerald-600 dark:text-emerald-400" weight="fill" />
              ) : (
                <Sparkle className="size-6 text-primary animate-pulse" weight="duotone" />
              )}
            </div>
          </div>

          <div className="relative mt-3 flex flex-wrap items-center justify-center gap-2 px-4">
            <Badge variant="secondary" className="text-[11px] font-mono gap-1.5 bg-background/85 backdrop-blur-sm">
              <Cpu className="size-3.5 text-primary" />
              <span>{modelName ? `Model: ${modelName}` : isFa ? "در حال خواندن مدل..." : "Loading model..."}</span>
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                "text-[11px] gap-1 bg-background/85 backdrop-blur-sm",
                phase === "error" && "border-destructive/40 text-destructive",
                (phase === "done" || phase === "connected") &&
                  "border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
              )}
            >
              {isBusy && <SpinnerGap className="size-3 animate-spin" />}
              <span>
                {phase === "checking"
                  ? isFa
                    ? "بررسی اتصال..."
                    : "Checking Connection..."
                  : phase === "connected"
                    ? isFa
                      ? "متصل و آماده تحلیل"
                      : "Connected — Ready"
                    : phase === "running"
                      ? isFa
                        ? "در حال تحلیل مدارک..."
                        : "Analyzing Package..."
                      : phase === "done"
                        ? isFa
                          ? "اتصال و تحلیل موفق"
                          : "Connected & Completed"
                        : isFa
                          ? "خطای اتصال"
                          : "Connection Failed"}
              </span>
            </Badge>
          </div>
        </div>

        <DialogHeader className="px-5 pt-4 pb-2 text-start">
          <DialogTitle className="text-base font-bold text-foreground truncate">
            {title || (isFa ? "تحلیل و دسته‌بندی هوشمند کوتیشن" : "AI Quotation Review")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5">
            {storagePath ? (
              <>
                <FolderOpen className="size-3.5 shrink-0" />
                <span className="font-mono truncate" dir="ltr">
                  {storagePath}
                </span>
              </>
            ) : isFa ? (
              "دریافت زنده مدل و کلید API از تنظیمات ادمین"
            ) : (
              "Loading live model & encrypted API key from Admin Settings"
            )}
          </DialogDescription>
        </DialogHeader>

        {/* Progress Bar */}
        <div className="px-5 pb-3">
          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300 ease-out",
                phase === "error"
                  ? "bg-destructive"
                  : phase === "done"
                    ? "bg-emerald-500"
                    : "bg-gradient-to-r from-primary via-violet-500 to-cyan-500"
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Live Log Console + Summary */}
        <div className="px-5 pb-4 space-y-3 max-h-[50vh] overflow-y-auto">
          <div className="rounded-xl border border-border bg-zinc-950 text-zinc-100 p-3 space-y-1.5 font-mono text-[11px]" dir="ltr">
            <div className="flex items-center gap-1.5 text-zinc-400 border-b border-zinc-800 pb-1.5 mb-1.5">
              <TerminalWindow className="size-3.5" />
              <span>AI Execution Logs</span>
            </div>
            {logs.map((entry, idx) => (
              <div key={idx} className="flex items-start gap-2 leading-relaxed">
                <span className="text-zinc-500 shrink-0">{entry.ts}</span>
                <span
                  className={cn(
                    "uppercase font-bold shrink-0 w-12",
                    entry.level === "ok" && "text-emerald-400",
                    entry.level === "error" && "text-rose-400",
                    entry.level === "warn" && "text-amber-400",
                    entry.level === "info" && "text-sky-400"
                  )}
                >
                  [{entry.level}]
                </span>
                <span className="text-zinc-200 break-words min-w-0">{entry.message}</span>
              </div>
            ))}
            <div ref={logEndRef} />
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
              {errorMsg}
            </div>
          )}

          {organized && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs space-y-1">
              <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle className="size-4 shrink-0" weight="fill" />
                <span>
                  {isFa
                    ? `${organized.saved_count} فایل در ساختار ۱۳ پوشه‌ای دسته‌بندی و ذخیره شد`
                    : `Organized ${organized.saved_count} file(s) into the 13-folder structure`}
                </span>
              </div>
              <div className="font-mono text-[11px] text-foreground break-all" dir="ltr">
                {organized.package_folder}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {isFa ? `فایل اکسل خلاصه: ${organized.excel_file}` : `Excel summary: ${organized.excel_file}`}
              </div>
            </div>
          )}

          {summary && (
            <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-3 text-xs">
              {Array.isArray(summary.classifications) && summary.classifications.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-bold text-foreground">
                    {isFa ? "دسته‌بندی پیشنهادی مدارک" : "Suggested Classifications"}
                  </div>
                  <div className="divide-y divide-border rounded-lg border border-border bg-background">
                    {summary.classifications.map((item, i) => (
                      <div key={i} className="p-2.5 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground truncate">{item.file}</span>
                          <Badge variant="outline" className="text-[10px] shrink-0">
                            {item.confidence}
                          </Badge>
                        </div>
                        <div className="font-mono text-[11px] text-primary break-all" dir="ltr">
                          {item.folder}
                        </div>
                        {item.reason && (
                          <div className="text-[11px] text-muted-foreground">{item.reason}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(summary.questions) && summary.questions.length > 0 && (
                <div className="space-y-1">
                  <div className="font-bold text-foreground">
                    {isFa ? "سوالات هوش مصنوعی درباره مدارک" : "Open Questions"}
                  </div>
                  <ul className="list-disc ps-5 space-y-1 text-muted-foreground">
                    {summary.questions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(summary.risks) && summary.risks.length > 0 && (
                <div className="space-y-1">
                  <div className="font-bold text-foreground">
                    {isFa ? "ریسک‌های شناسایی‌شده" : "Identified Risks"}
                  </div>
                  <ul className="list-disc ps-5 space-y-1 text-muted-foreground">
                    {summary.risks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/50 bg-muted/20 gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {isFa ? "بستن" : "Close"}
          </Button>
          {phase === "connected" && (
            <Button type="button" size="sm" onClick={handleAnalyzeData} className="gap-1.5 font-semibold">
              <Sparkle className="size-4" weight="duotone" />
              {isFa ? "تحلیل داده‌ها" : "Analyze Data"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
