"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowsClockwise,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  Copy,
  Eye,
  FileText,
  Key,
  MagnifyingGlass,
  Pulse,
  SpinnerGap,
  Warning,
  WarningCircle,
} from "@phosphor-icons/react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getAuthToken } from "@/lib/auth/token-storage";

export interface AiReviewLogSummary {
  id: string;
  trace_id: string;
  endpoint: string;
  source: string | null;
  rfq_code: string | null;
  company: string | null;
  subject: string | null;
  model_name: string;
  status: "ok" | "error" | "non_json";
  http_status: number | null;
  latency_ms: number;
  attempts: number;
  prompt_tokens: number | null;
  output_tokens: number | null;
  total_tokens: number | null;
  processed_files: string[];
  file_count: number;
  error_message: string | null;
  created_by: string | null;
  created_at: string | null;
}

interface AiReviewLogDetail extends AiReviewLogSummary {
  prompt_text: string | null;
  system_instruction: string | null;
  output_json: unknown | null;
  raw_output: string | null;
}

export interface AiReviewStats {
  total_calls: number;
  ok_count: number;
  error_count: number;
  non_json_count: number;
  prompt_tokens: number;
  output_tokens: number;
  total_tokens: number;
  avg_latency_ms: number;
}

export interface AiModelUsageItem {
  model_name: string;
  calls: number;
  ok_count: number;
  error_count: number;
  non_json_count: number;
  prompt_tokens: number;
  output_tokens: number;
  total_tokens: number;
  avg_latency_ms: number;
  last_used_at: string | null;
}

interface AdminAiUsageLogsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeModel: string;
  hasApiKey: boolean;
  onStatsUpdated?: (stats: AiReviewStats, modelCount: number) => void;
}

const PAGE_SIZE = 20;
const LIVE_POLL_MS = 10_000;

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function formatDateTime(iso: string | null, isRtl: boolean): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(isRtl ? "fa-IR" : "en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return n.toLocaleString("en-US");
}

function StatusBadge({ status, isRtl }: { status: AiReviewLogSummary["status"]; isRtl: boolean }) {
  if (status === "ok") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
      >
        <CheckCircle className="size-3" weight="fill" />
        <span>{isRtl ? "موفق" : "OK"}</span>
      </Badge>
    );
  }
  if (status === "non_json") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
      >
        <Warning className="size-3" weight="fill" />
        <span>{isRtl ? "غیر JSON" : "Non-JSON"}</span>
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="gap-1 border-destructive/30 bg-destructive/10 text-destructive"
    >
      <WarningCircle className="size-3" weight="fill" />
      <span>{isRtl ? "خطا" : "Error"}</span>
    </Badge>
  );
}

export function AdminAiUsageLogsDialog({
  open,
  onOpenChange,
  activeModel,
  hasApiKey,
  onStatsUpdated,
}: AdminAiUsageLogsDialogProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  // Keep callback in a ref so parent re-renders never trigger an infinite fetch loop
  const onStatsUpdatedRef = useRef(onStatsUpdated);
  useEffect(() => {
    onStatsUpdatedRef.current = onStatsUpdated;
  }, [onStatsUpdated]);

  const [items, setItems] = useState<AiReviewLogSummary[]>([]);
  const [byModel, setByModel] = useState<AiModelUsageItem[]>([]);
  const [stats, setStats] = useState<AiReviewStats>({
    total_calls: 0,
    ok_count: 0,
    error_count: 0,
    non_json_count: 0,
    prompt_tokens: 0,
    output_tokens: 0,
    total_tokens: 0,
    avg_latency_ms: 0,
  });
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [endpointFilter, setEndpointFilter] = useState("all");
  const [modelFilter, setModelFilter] = useState("all");

  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<AiReviewLogDetail | null>(null);
  const [showSystemInstruction, setShowSystemInstruction] = useState(false);

  const statusOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "all", label: isRtl ? "همه وضعیت‌ها" : "All Statuses" },
      { value: "ok", label: isRtl ? "موفق" : "OK" },
      { value: "error", label: isRtl ? "خطا" : "Error" },
      { value: "non_json", label: isRtl ? "پاسخ غیر JSON" : "Non-JSON" },
    ],
    [isRtl]
  );

  const endpointOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "all", label: isRtl ? "همه مراحل" : "All Stages" },
      { value: "test_connection", label: isRtl ? "تست اتصال" : "Test Connection" },
      { value: "preflight", label: "Preflight" },
      { value: "resolve_registration", label: isRtl ? "شناسایی پروژه و کارفرما" : "Resolve Registration" },
      { value: "run", label: "Run" },
      { value: "execute_letter", label: "Execute Letter" },
      { value: "execute_file", label: "Execute File" },
    ],
    [isRtl]
  );

  const modelOptions = useMemo<ComboboxOption[]>(() => {
    const names = new Set<string>();
    if (activeModel) names.add(activeModel);
    for (const m of byModel) {
      if (m.model_name) names.add(m.model_name);
    }
    return [
      { value: "all", label: isRtl ? "همه مدل‌ها" : "All Models" },
      ...Array.from(names).map((n) => ({ value: n, label: n })),
    ];
  }, [activeModel, byModel, isRtl]);

  const fetchLogs = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set("limit", String(PAGE_SIZE));
        params.set("offset", String(offset));
        if (statusFilter !== "all") params.set("status", statusFilter);
        if (endpointFilter !== "all") params.set("endpoint", endpointFilter);
        if (modelFilter !== "all") params.set("model_name", modelFilter);
        if (searchQuery.trim()) params.set("search", searchQuery.trim());

        const res = await fetch(`/api/admin/ai-settings/logs?${params.toString()}`, {
          headers: authHeaders(),
          cache: "no-store",
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json?.detail || `HTTP ${res.status}`);
        }
        const nextItems = Array.isArray(json?.items) ? json.items : [];
        const nextByModel = Array.isArray(json?.by_model) ? json.by_model : [];
        setItems(nextItems);
        setByModel(nextByModel);
        setTotal(Number(json?.total || 0));
        setLastUpdated(new Date());
        if (json?.stats) {
          setStats(json.stats);
          onStatsUpdatedRef.current?.(json.stats, nextByModel.length);
        }
      } catch (err: unknown) {
        if (!silent) {
          setError(err instanceof Error ? err.message : "Failed to load AI review logs.");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [offset, statusFilter, endpointFilter, modelFilter, searchQuery]
  );

  // Fetch when dialog opens or filters change
  useEffect(() => {
    if (open) {
      void fetchLogs(false);
    } else {
      setSelectedDetail(null);
      setShowSystemInstruction(false);
    }
  }, [open, fetchLogs]);

  // Live auto-refresh every 10s while dialog is open
  useEffect(() => {
    if (!open || !liveEnabled || selectedDetail) return;
    const timer = window.setInterval(() => {
      void fetchLogs(true);
    }, LIVE_POLL_MS);
    return () => window.clearInterval(timer);
  }, [open, liveEnabled, selectedDetail, fetchLogs]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0);
    setSearchQuery(searchInput);
  };

  const openDetail = async (row: AiReviewLogSummary) => {
    setDetailLoading(true);
    setShowSystemInstruction(false);
    setSelectedDetail({
      ...row,
      prompt_text: null,
      system_instruction: null,
      output_json: null,
      raw_output: null,
    });
    try {
      const res = await fetch(`/api/admin/ai-settings/logs/${row.id}`, {
        headers: authHeaders(),
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.detail || `HTTP ${res.status}`);
      }
      setSelectedDetail(json);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load log detail.");
    } finally {
      setDetailLoading(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(isRtl ? `${label} کپی شد.` : `${label} copied.`);
    } catch {
      toast.error(isRtl ? "کپی انجام نشد." : "Failed to copy.");
    }
  };

  const canPrev = offset > 0;
  const canNext = offset + PAGE_SIZE < total;
  const rangeStart = total === 0 ? 0 : offset + 1;
  const rangeEnd = Math.min(offset + PAGE_SIZE, total);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl w-[calc(100%-2rem)] max-h-[88vh] p-0 overflow-hidden flex flex-col gap-0 rounded-2xl">
        <DialogHeader className="px-6 pt-5 pb-4 pe-14 border-b border-border/70 shrink-0 text-start">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <DialogTitle className="text-base font-semibold flex items-center gap-2 flex-wrap">
                {selectedDetail ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedDetail(null)}
                    className="h-7 px-2 gap-1 -ms-2"
                  >
                    <ArrowLeft className="size-3.5" />
                    <span>{isRtl ? "بازگشت به گزارش" : "Back"}</span>
                  </Button>
                ) : (
                  <Pulse className="size-5 text-primary shrink-0" weight="duotone" />
                )}
                <span className="truncate">
                  {selectedDetail
                    ? isRtl
                      ? "جزئیات اجرای هوش مصنوعی"
                      : "AI Execution Trace Detail"
                    : isRtl
                      ? "گزارش مصرف و لاگ‌های Google Gemini"
                      : "Google Gemini Usage & Trace Logs"}
                </span>
                {selectedDetail && <StatusBadge status={selectedDetail.status} isRtl={isRtl} />}
              </DialogTitle>
              <DialogDescription className="text-xs flex flex-wrap items-center gap-x-2.5 gap-y-1">
                {selectedDetail ? (
                  <>
                    <span>{selectedDetail.model_name}</span>
                    <span>•</span>
                    <span>{selectedDetail.endpoint}</span>
                    <span>•</span>
                    <span className="tabular-nums">{formatNumber(selectedDetail.latency_ms)} ms</span>
                    <span>•</span>
                    <span>{formatDateTime(selectedDetail.created_at, isRtl)}</span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <Key className="size-3.5" />
                      {hasApiKey
                        ? isRtl
                          ? "کلید API ثبت شده"
                          : "API Key Configured"
                        : isRtl
                          ? "کلید API تنظیم نشده"
                          : "No API Key"}
                    </span>
                    <span>•</span>
                    <span>
                      {isRtl ? "مدل فعال:" : "Active Model:"}{" "}
                      <span className="font-medium text-foreground">{activeModel || "—"}</span>
                    </span>
                    {lastUpdated && (
                      <>
                        <span>•</span>
                        <span className="tabular-nums">
                          {isRtl ? "آخرین بروزرسانی:" : "Updated:"}{" "}
                          {lastUpdated.toLocaleTimeString(isRtl ? "fa-IR" : "en-US")}
                        </span>
                      </>
                    )}
                  </>
                )}
              </DialogDescription>
            </div>

            {!selectedDetail && (
              <div className="flex items-center gap-3 shrink-0">
                <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`size-2 rounded-full ${
                        liveEnabled ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground/40"
                      }`}
                    />
                    <span>{isRtl ? "زنده" : "Live"}</span>
                  </span>
                  <Switch checked={liveEnabled} onCheckedChange={setLiveEnabled} />
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void fetchLogs(false)}
                  disabled={loading}
                  className="gap-1.5 h-8 text-xs rounded-xl"
                >
                  {loading ? (
                    <SpinnerGap className="size-3.5 animate-spin" />
                  ) : (
                    <ArrowsClockwise className="size-3.5" />
                  )}
                  <span>{isRtl ? "به‌روزرسانی" : "Refresh"}</span>
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0">
          {selectedDetail ? (
            <div className="px-6 py-4 space-y-4 text-xs">
              {detailLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
                  <SpinnerGap className="size-4 animate-spin" />
                  <span>{isRtl ? "در حال بارگذاری جزئیات..." : "Loading trace details..."}</span>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                      <div className="text-[11px] text-muted-foreground">
                        {isRtl ? "توکن ورودی" : "Prompt Tokens"}
                      </div>
                      <div className="text-sm font-semibold tabular-nums mt-0.5">
                        {formatNumber(selectedDetail.prompt_tokens)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                      <div className="text-[11px] text-muted-foreground">
                        {isRtl ? "توکن خروجی" : "Output Tokens"}
                      </div>
                      <div className="text-sm font-semibold tabular-nums mt-0.5">
                        {formatNumber(selectedDetail.output_tokens)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                      <div className="text-[11px] text-muted-foreground">
                        {isRtl ? "جمع توکن" : "Total Tokens"}
                      </div>
                      <div className="text-sm font-semibold tabular-nums mt-0.5">
                        {formatNumber(selectedDetail.total_tokens)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                      <div className="text-[11px] text-muted-foreground">
                        {isRtl ? "تعداد تلاش" : "Attempts"}
                      </div>
                      <div className="text-sm font-semibold tabular-nums mt-0.5">
                        {selectedDetail.attempts}
                      </div>
                    </div>
                  </div>

                  {selectedDetail.error_message && (
                    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 space-y-1">
                      <div className="font-semibold text-destructive">
                        {isRtl ? "پیام خطا" : "Error Message"}
                      </div>
                      <pre
                        dir="ltr"
                        className="whitespace-pre-wrap break-words text-[11px] font-mono text-destructive"
                      >
                        {selectedDetail.error_message}
                      </pre>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="font-semibold text-foreground">
                      {isRtl
                        ? `فایل‌های پردازش‌شده (${selectedDetail.processed_files.length})`
                        : `Processed Files (${selectedDetail.processed_files.length})`}
                    </div>
                    {selectedDetail.processed_files.length === 0 ? (
                      <div className="text-muted-foreground">—</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedDetail.processed_files.map((f, idx) => (
                          <Badge key={`${f}-${idx}`} variant="outline" className="font-normal text-[11px]">
                            {String(f)}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {isRtl ? "پرامپت ارسال‌شده" : "Sent Prompt"}
                      </span>
                      {selectedDetail.prompt_text && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            void copyText(
                              selectedDetail.prompt_text || "",
                              isRtl ? "پرامپت" : "Prompt"
                            )
                          }
                          className="h-6 px-2 gap-1 text-[11px]"
                        >
                          <Copy className="size-3" />
                          <span>{isRtl ? "کپی" : "Copy"}</span>
                        </Button>
                      )}
                    </div>
                    <pre
                      dir="ltr"
                      className="rounded-xl border border-border/70 bg-muted/30 p-3 text-[11px] font-mono whitespace-pre-wrap break-words max-h-60 overflow-auto"
                    >
                      {selectedDetail.prompt_text || "—"}
                    </pre>
                  </div>

                  {selectedDetail.system_instruction && (
                    <div className="space-y-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowSystemInstruction((s) => !s)}
                        className="h-7 text-[11px] rounded-lg"
                      >
                        {showSystemInstruction
                          ? isRtl
                            ? "مخفی کردن System Instruction"
                            : "Hide System Instruction"
                          : isRtl
                            ? "نمایش System Instruction"
                            : "Show System Instruction"}
                      </Button>
                      {showSystemInstruction && (
                        <pre
                          dir="ltr"
                          className="rounded-xl border border-border/70 bg-muted/30 p-3 text-[11px] font-mono whitespace-pre-wrap break-words max-h-56 overflow-auto"
                        >
                          {selectedDetail.system_instruction}
                        </pre>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {selectedDetail.output_json !== null
                          ? isRtl
                            ? "خروجی JSON"
                            : "JSON Output"
                          : isRtl
                            ? "خروجی خام"
                            : "Raw Output"}
                      </span>
                      {(selectedDetail.output_json !== null || selectedDetail.raw_output) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            void copyText(
                              selectedDetail.output_json !== null
                                ? JSON.stringify(selectedDetail.output_json, null, 2)
                                : selectedDetail.raw_output || "",
                              isRtl ? "خروجی" : "Output"
                            )
                          }
                          className="h-6 px-2 gap-1 text-[11px]"
                        >
                          <Copy className="size-3" />
                          <span>{isRtl ? "کپی" : "Copy"}</span>
                        </Button>
                      )}
                    </div>
                    <pre
                      dir="ltr"
                      className="rounded-xl border border-border/70 bg-muted/30 p-3 text-[11px] font-mono whitespace-pre-wrap break-words max-h-80 overflow-auto"
                    >
                      {selectedDetail.output_json !== null
                        ? JSON.stringify(selectedDetail.output_json, null, 2)
                        : selectedDetail.raw_output || "—"}
                    </pre>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="px-6 py-4 space-y-5">
              {/* Overall Usage KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5">
                  <div className="text-[11px] text-muted-foreground">
                    {isRtl ? "کل اجراها" : "Total Calls"}
                  </div>
                  <div className="text-base font-semibold tabular-nums mt-0.5">
                    {formatNumber(stats.total_calls)}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5">
                  <div className="text-[11px] text-muted-foreground">
                    {isRtl ? "موفق" : "Successful"}
                  </div>
                  <div className="text-base font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {formatNumber(stats.ok_count)}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5">
                  <div className="text-[11px] text-muted-foreground">
                    {isRtl ? "خطا" : "Errors"}
                  </div>
                  <div className="text-base font-semibold tabular-nums text-destructive mt-0.5">
                    {formatNumber(stats.error_count)}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5">
                  <div className="text-[11px] text-muted-foreground">
                    {isRtl ? "توکن ورودی" : "Prompt Tokens"}
                  </div>
                  <div className="text-base font-semibold tabular-nums mt-0.5">
                    {formatNumber(stats.prompt_tokens)}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5">
                  <div className="text-[11px] text-muted-foreground">
                    {isRtl ? "توکن خروجی" : "Output Tokens"}
                  </div>
                  <div className="text-base font-semibold tabular-nums mt-0.5">
                    {formatNumber(stats.output_tokens)}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5">
                  <div className="text-[11px] text-muted-foreground">
                    {isRtl ? "میانگین زمان" : "Avg Latency"}
                  </div>
                  <div className="text-base font-semibold tabular-nums mt-0.5">
                    {formatNumber(stats.avg_latency_ms)} ms
                  </div>
                </div>
              </div>

              {/* Usage Breakdown by Model */}
              {byModel.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {isRtl
                        ? "میزان مصرف به تفکیک مدل‌های استفاده‌شده"
                        : "Usage Breakdown by Model"}
                    </span>
                    {modelFilter !== "all" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setOffset(0);
                          setModelFilter("all");
                        }}
                        className="h-6 px-2 text-[11px]"
                      >
                        {isRtl ? "نمایش همه مدل‌ها" : "Show All Models"}
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {byModel.map((m) => {
                      const isSelected = modelFilter === m.model_name;
                      return (
                        <Button
                          key={m.model_name}
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setOffset(0);
                            setModelFilter(isSelected ? "all" : m.model_name);
                          }}
                          className={`h-auto p-3 rounded-xl flex flex-col items-start justify-start gap-1.5 text-start font-normal ${
                            isSelected ? "border-primary bg-primary/5 ring-1 ring-primary/30" : ""
                          }`}
                        >
                          <div className="w-full flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold truncate">{m.model_name}</span>
                            {m.model_name === activeModel && (
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0">
                                {isRtl ? "فعال" : "Active"}
                              </Badge>
                            )}
                          </div>
                          <div className="w-full flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                            <span>
                              {isRtl ? "اجرا:" : "Calls:"}{" "}
                              <strong className="text-foreground">{formatNumber(m.calls)}</strong>
                            </span>
                            <span>
                              {isRtl ? "توکن:" : "Tokens:"}{" "}
                              <strong className="text-foreground">
                                {formatNumber(m.total_tokens)}
                              </strong>
                            </span>
                            <span>
                              {isRtl ? "خطا:" : "Err:"}{" "}
                              <strong
                                className={
                                  m.error_count > 0 ? "text-destructive" : "text-foreground"
                                }
                              >
                                {formatNumber(m.error_count)}
                              </strong>
                            </span>
                            <span>{formatNumber(m.avg_latency_ms)} ms</span>
                          </div>
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Filters */}
              <div className="flex flex-col lg:flex-row gap-2.5">
                <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center gap-2 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <MagnifyingGlass className="size-4 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder={
                        isRtl
                          ? "جستجو در RFQ، شرکت، مدل یا خطا..."
                          : "Search RFQ, company, model, or error..."
                      }
                      className="ps-8 h-9 text-xs"
                    />
                  </div>
                  <Button type="submit" variant="outline" size="sm" className="h-9 rounded-lg shrink-0">
                    {isRtl ? "جستجو" : "Search"}
                  </Button>
                </form>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="w-44">
                    <Combobox
                      options={modelOptions}
                      value={modelFilter}
                      onChange={(v) => {
                        setOffset(0);
                        setModelFilter(v || "all");
                      }}
                      placeholder={isRtl ? "مدل" : "Model"}
                    />
                  </div>
                  <div className="w-36">
                    <Combobox
                      options={statusOptions}
                      value={statusFilter}
                      onChange={(v) => {
                        setOffset(0);
                        setStatusFilter(v || "all");
                      }}
                      placeholder={isRtl ? "وضعیت" : "Status"}
                    />
                  </div>
                  <div className="w-40">
                    <Combobox
                      options={endpointOptions}
                      value={endpointFilter}
                      onChange={(v) => {
                        setOffset(0);
                        setEndpointFilter(v || "all");
                      }}
                      placeholder={isRtl ? "مرحله" : "Stage"}
                    />
                  </div>
                </div>
              </div>

              {/* Trace Table */}
              {error ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-xs text-destructive">
                  {error}
                </div>
              ) : loading && items.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
                  <SpinnerGap className="size-4 animate-spin" />
                  <span>{isRtl ? "در حال دریافت لاگ‌ها..." : "Loading trace logs..."}</span>
                </div>
              ) : items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-10 px-4 text-center space-y-1.5">
                  <div className="text-xs font-medium text-foreground">
                    {isRtl
                      ? "هنوز هیچ درخواستی با این کلید API ثبت نشده است"
                      : "No AI Requests Recorded Yet"}
                  </div>
                  <p className="text-[11px] text-muted-foreground max-w-lg mx-auto">
                    {isRtl
                      ? "از این لحظه هر «تست اتصال» یا «بررسی AI مناقصه» به‌صورت آنلاین اینجا ثبت می‌شود (توکن ورودی/خروجی، مدل، زمان پاسخ و خروجی JSON)."
                      : "Every Test Connection or Tender AI Review call is recorded here live with real prompt/output tokens, model name, latency, and JSON output."}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-border overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/40 border-b border-border text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2.5 text-start font-medium whitespace-nowrap">
                          {isRtl ? "زمان" : "Time"}
                        </th>
                        <th className="px-3 py-2.5 text-start font-medium whitespace-nowrap">
                          {isRtl ? "مرحله" : "Stage"}
                        </th>
                        <th className="px-3 py-2.5 text-start font-medium whitespace-nowrap">
                          {isRtl ? "مدل" : "Model"}
                        </th>
                        <th className="px-3 py-2.5 text-start font-medium">
                          {isRtl ? "پروژه / شرکت" : "RFQ / Company"}
                        </th>
                        <th className="px-3 py-2.5 text-start font-medium whitespace-nowrap">
                          {isRtl ? "فایل" : "Files"}
                        </th>
                        <th className="px-3 py-2.5 text-start font-medium whitespace-nowrap">
                          {isRtl ? "توکن" : "Tokens"}
                        </th>
                        <th className="px-3 py-2.5 text-start font-medium whitespace-nowrap">
                          {isRtl ? "زمان پاسخ" : "Latency"}
                        </th>
                        <th className="px-3 py-2.5 text-start font-medium whitespace-nowrap">
                          {isRtl ? "وضعیت" : "Status"}
                        </th>
                        <th className="px-3 py-2.5 text-end font-medium whitespace-nowrap">
                          {isRtl ? "جزئیات" : "Details"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {items.map((row) => (
                        <tr key={row.id} className="hover:bg-muted/25 transition-colors">
                          <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-muted-foreground">
                            {formatDateTime(row.created_at, isRtl)}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <Badge variant="secondary" className="text-[11px] font-normal">
                              {row.endpoint}
                            </Badge>
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap font-medium text-foreground">
                            {row.model_name}
                          </td>
                          <td className="px-3 py-2.5 max-w-[200px]">
                            <div className="truncate font-medium text-foreground">
                              {row.rfq_code || row.subject || "—"}
                            </div>
                            {row.company && (
                              <div className="truncate text-[11px] text-muted-foreground">
                                {row.company}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                            {row.file_count > 0 ? (
                              <span className="inline-flex items-center gap-1">
                                <FileText className="size-3.5 text-muted-foreground" />
                                {row.file_count}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                            {row.total_tokens !== null ? (
                              <span
                                title={`In: ${row.prompt_tokens ?? 0} / Out: ${row.output_tokens ?? 0}`}
                              >
                                {formatNumber(row.total_tokens)}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                              <Clock className="size-3" />
                              {formatNumber(row.latency_ms)} ms
                            </span>
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <StatusBadge status={row.status} isRtl={isRtl} />
                          </td>
                          <td className="px-3 py-2.5 text-end whitespace-nowrap">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => void openDetail(row)}
                              className="h-7 px-2 gap-1 text-xs"
                            >
                              <Eye className="size-3.5" />
                              <span>{isRtl ? "مشاهده" : "View"}</span>
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination + Live Transparency Note */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                <span className="tabular-nums">
                  {total > 0
                    ? isRtl
                      ? `نمایش ${rangeStart} تا ${rangeEnd} از ${total}`
                      : `Showing ${rangeStart}–${rangeEnd} of ${total}`
                    : isRtl
                      ? "بروزرسانی خودکار هر ۱۰ ثانیه بر اساس توکن واقعی پاسخ‌های Google Gemini."
                      : "Auto-updates every 10s from real Google Gemini response token metadata."}
                </span>
                {total > 0 && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!canPrev || loading}
                      onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                      className="h-7 px-2 gap-1"
                    >
                      <CaretLeft className="size-3.5" />
                      <span>{isRtl ? "قبلی" : "Previous"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!canNext || loading}
                      onClick={() => setOffset(offset + PAGE_SIZE)}
                      className="h-7 px-2 gap-1"
                    >
                      <span>{isRtl ? "بعدی" : "Next"}</span>
                      <CaretRight className="size-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="mx-0 mb-0 px-6 py-3 border-t border-border/70 shrink-0">
          {selectedDetail && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedDetail(null)}
            >
              {isRtl ? "بازگشت به لیست" : "Back to Logs"}
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {isRtl ? "بستن" : "Close"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
