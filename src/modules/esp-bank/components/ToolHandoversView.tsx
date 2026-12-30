"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import {
  Swap,
  Plus,
  CheckCircle,
  ArrowUUpLeft,
  Clock,
  WarningCircle,
  Scissors,
  Wrench,
  User,
  Tag,
  Trash,
  MagnifyingGlass as Search,
  ArrowCounterClockwise as RotateCcw,
  SpinnerGap,
  Stack,
  FloppyDisk,
} from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { getAuthToken } from "@/lib/auth/token-storage";
import { formatLocaleNumber } from "@/lib/format-number";

interface HandoverTool {
  tool_id: string;
  tool_code: string;
  tool_type: string;
  qty: number;
}

interface ToolHandover {
  id: string;
  handover_no: string;
  esp_number?: string;
  project_name: string;
  tag?: string;
  handed_by: string;
  received_by: string;
  condition_out: "new" | "used" | string;
  status: "pending_confirm" | "in_workshop" | "returned" | string;
  tools: HandoverTool[];
  notes?: string;
  confirmed_by?: string;
  confirmed_at?: string | null;
  returned_to?: string;
  returned_at?: string | null;
  condition_in?: string;
  return_notes?: string;
  created_at?: string;
}

interface HandoverTotals {
  total: number;
  pending_confirm: number;
  in_workshop: number;
  returned: number;
  needs_regrind: number;
  damaged: number;
}

interface ToolRef {
  id: string;
  code: string;
  tool_type: string;
  shape?: string;
  size?: string;
}

function authHeaders(isJson = false): Record<string, string> {
  const token = getAuthToken();
  return {
    Accept: "application/json",
    ...(isJson ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusBadge(status: string, isRtl: boolean) {
  if (status === "pending_confirm") {
    return {
      label: isRtl ? "در انتظار تأیید دریافت" : "Pending Confirm",
      cls: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    };
  }
  if (status === "in_workshop") {
    return {
      label: isRtl ? "تحویل شده (در سالن)" : "In Workshop",
      cls: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
    };
  }
  return {
    label: isRtl ? "عودت به انبار" : "Returned",
    cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  };
}

function conditionInLabel(c: string, isRtl: boolean) {
  if (c === "needs_regrind") return isRtl ? "نیاز به تیزکاری" : "Needs Regrind";
  if (c === "damaged") return isRtl ? "آسیب‌دیده" : "Damaged";
  if (c === "scrapped") return isRtl ? "اسقاط" : "Scrapped";
  return isRtl ? "سالم" : "Good";
}

export function ToolHandoversView({ titleOverride }: { titleOverride?: string }) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [items, setItems] = useState<ToolHandover[]>([]);
  const [totals, setTotals] = useState<HandoverTotals | null>(null);
  const [toolRefs, setToolRefs] = useState<ToolRef[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create Dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    esp_number: "",
    project_name: "",
    tag: "",
    received_by: "",
    condition_out: "used" as "new" | "used",
    require_confirm: true,
    notes: "",
    tools: [{ tool_id: "", tool_code: "", tool_type: "", qty: 1 }] as HandoverTool[],
  });

  // Return Dialog
  const [returnTarget, setReturnTarget] = useState<ToolHandover | null>(null);
  const [returnForm, setReturnForm] = useState({
    condition_in: "good" as "good" | "needs_regrind" | "damaged" | "scrapped",
    increment_regrind: false,
    return_notes: "",
  });
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [hRes, tRes] = await Promise.all([
        fetch("/api/tool-handovers", { headers: authHeaders(), cache: "no-store" }),
        fetch("/api/factory-tools", { headers: authHeaders(), cache: "no-store" }),
      ]);
      if (hRes.ok) {
        const d = await hRes.json();
        setItems(Array.isArray(d.items) ? d.items : []);
        setTotals(d.totals || null);
      }
      if (tRes.ok) {
        const td = await tRes.json();
        setToolRefs(
          Array.isArray(td.items)
            ? td.items.map((x: ToolRef) => ({
                id: x.id,
                code: x.code,
                tool_type: x.tool_type,
                shape: x.shape,
                size: x.size,
              }))
            : []
        );
      }
    } catch {
      toast.error(isRtl ? "خطا در بارگذاری اطلاعات" : "Failed to load handovers");
    } finally {
      setIsLoading(false);
    }
  }, [isRtl]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toolOptions = useMemo<ComboboxOption[]>(
    () =>
      toolRefs.map((t) => ({
        value: t.id,
        label: t.code,
        hint: [t.tool_type, t.shape, t.size ? `${t.size}mm` : ""].filter(Boolean).join(" • "),
        searchTerms: [t.code, t.tool_type, t.shape || "", t.size || ""],
      })),
    [toolRefs]
  );

  const statusFilterOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "all", label: isRtl ? "همه وضعیت‌ها" : "All Status" },
      { value: "pending_confirm", label: isRtl ? "در انتظار تأیید" : "Pending Confirm" },
      { value: "in_workshop", label: isRtl ? "در سالن" : "In Workshop" },
      { value: "returned", label: isRtl ? "عودت‌شده" : "Returned" },
    ],
    [isRtl]
  );

  const conditionOutOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "used", label: isRtl ? "کارکرده (Used)" : "Used" },
      { value: "new", label: isRtl ? "نو از انبار (New)" : "New from Store" },
    ],
    [isRtl]
  );

  const conditionInOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "good", label: isRtl ? "سالم" : "Good" },
      { value: "needs_regrind", label: isRtl ? "نیاز به تیزکاری" : "Needs Regrind" },
      { value: "damaged", label: isRtl ? "آسیب‌دیده" : "Damaged" },
      { value: "scrapped", label: isRtl ? "اسقاط" : "Scrapped" },
    ],
    [isRtl]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (statusFilter !== "all" && it.status !== statusFilter) return false;
      if (q) {
        const hay = [
          it.handover_no,
          it.esp_number,
          it.project_name,
          it.tag,
          it.handed_by,
          it.received_by,
          it.notes,
          ...(it.tools || []).map((t) => t.tool_code),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, statusFilter]);

  const handleCreate = async () => {
    if (!form.project_name.trim() || !form.received_by.trim()) {
      toast.error(isRtl ? "نام پروژه و تحویل‌گیرنده الزامی است." : "Project name and receiver are required.");
      return;
    }
    const cleanTools = form.tools.filter((t) => t.tool_code.trim());
    if (cleanTools.length === 0) {
      toast.error(isRtl ? "حداقل یک ابزار انتخاب کنید." : "Select at least one tool.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetchWithTimeout("/api/tool-handovers", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ ...form, tools: cleanTools }),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.success(isRtl ? "حواله تحویل ابزار ثبت شد." : "Tool handover created.");
      setCreateOpen(false);
      setForm({
        esp_number: "",
        project_name: "",
        tag: "",
        received_by: "",
        condition_out: "used",
        require_confirm: true,
        notes: "",
        tools: [{ tool_id: "", tool_code: "", tool_type: "", qty: 1 }],
      });
      void loadData();
    } catch {
      toast.error(isRtl ? "خطا در ثبت حواله تحویل." : "Failed to create handover.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async (rec: ToolHandover) => {
    setBusyId(rec.id);
    try {
      const res = await fetchWithTimeout(`/api/tool-handovers/${encodeURIComponent(rec.id)}/confirm`, {
        method: "POST",
        headers: authHeaders(true),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.success(isRtl ? "تحویل ابزار تأیید شد." : "Receipt confirmed.");
      void loadData();
    } catch {
      toast.error(isRtl ? "خطا در تأیید تحویل." : "Failed to confirm receipt.");
    } finally {
      setBusyId(null);
    }
  };

  const handleReturn = async () => {
    if (!returnTarget) return;
    setBusyId(returnTarget.id);
    try {
      const res = await fetchWithTimeout(`/api/tool-handovers/${encodeURIComponent(returnTarget.id)}/return`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(returnForm),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.success(isRtl ? "عودت ابزار به انبار ثبت شد." : "Tool returned to store.");
      setReturnTarget(null);
      setReturnForm({ condition_in: "good", increment_regrind: false, return_notes: "" });
      void loadData();
    } catch {
      toast.error(isRtl ? "خطا در ثبت عودت." : "Failed to record return.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (rec: ToolHandover) => {
    setBusyId(rec.id);
    try {
      const res = await fetchWithTimeout(`/api/tool-handovers/${encodeURIComponent(rec.id)}`, {
        method: "DELETE",
        headers: authHeaders(),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setItems((prev) => prev.filter((x) => x.id !== rec.id));
      toast.success(isRtl ? "حواله حذف شد." : "Handover deleted.");
      void loadData();
    } catch {
      toast.error(isRtl ? "خطا در حذف." : "Failed to delete handover.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4 w-full" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Swap className="size-5" weight="duotone" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-foreground truncate">
              {titleOverride || (isRtl ? "تحویل و عودت ابزار" : "Tool Handovers")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isRtl
                ? "ردیابی دقیق تحویل‌دهنده، تحویل‌گیرنده، تأیید دوطرفه و عودت ابزار از سالن به انبار"
                : "Track store checkout, receiver confirmation, and workshop returns per project"}
            </p>
          </div>
        </div>
        <Button type="button" size="sm" onClick={() => setCreateOpen(true)} className="h-9 rounded-xl px-4 text-xs font-semibold gap-1.5 shrink-0">
          <Plus className="size-4" />
          <span>{isRtl ? "ثبت تحویل ابزار جدید" : "New Handover"}</span>
        </Button>
      </div>

      {/* KPI Strip */}
      {totals && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: isRtl ? "کل حواله‌ها" : "Total", value: totals.total, icon: Stack, tone: "text-primary" },
            { label: isRtl ? "در انتظار تأیید" : "Pending", value: totals.pending_confirm, icon: Clock, tone: "text-amber-600 dark:text-amber-400" },
            { label: isRtl ? "در سالن" : "In Workshop", value: totals.in_workshop, icon: Wrench, tone: "text-sky-600 dark:text-sky-400" },
            { label: isRtl ? "عودت‌شده" : "Returned", value: totals.returned, icon: CheckCircle, tone: "text-emerald-600 dark:text-emerald-400" },
            { label: isRtl ? "نیاز به تیزکاری" : "Needs Regrind", value: totals.needs_regrind, icon: Scissors, tone: "text-violet-600 dark:text-violet-400" },
            { label: isRtl ? "آسیب / اسقاط" : "Damaged", value: totals.damaged, icon: WarningCircle, tone: "text-rose-600 dark:text-rose-400" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-xl border border-border/70 bg-card px-3 py-2.5 flex items-center gap-2.5">
                <div className={cn("size-8 rounded-lg bg-muted/60 flex items-center justify-center shrink-0", k.tone)}>
                  <Icon className="size-4" weight="duotone" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground truncate">{k.label}</div>
                  <div className="text-sm font-bold tabular-nums text-foreground">
                    {formatLocaleNumber(k.value, isRtl)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filter Bar */}
      <div className="p-3.5 rounded-2xl border border-border/80 bg-card shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="size-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRtl ? "جستجو: شماره ESP، پروژه، تگ، تحویل‌گیرنده، کد ابزار..." : "Search ESP No., project, tag, receiver, tool code..."}
              className="ps-9 h-9 text-xs rounded-lg"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0">
              <Combobox
                options={statusFilterOptions}
                value={statusFilter}
                onChange={setStatusFilter}
                showSearch={false}
                size="sm"
                className="h-9 text-xs"
              />
            </div>
            {(search.trim() || statusFilter !== "all") && (
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                }}
                className="h-9 w-9 rounded-lg shrink-0"
              >
                <RotateCcw className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Handovers List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 rounded-2xl border border-border bg-card space-y-3">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center space-y-3">
          <Swap className="size-10 text-muted-foreground/40 mx-auto" />
          <p className="text-sm font-semibold text-foreground">
            {isRtl ? "هنوز حواله تحویلی ثبت نشده است" : "No tool handovers yet"}
          </p>
          <Button type="button" size="sm" onClick={() => setCreateOpen(true)} className="rounded-xl gap-1.5">
            <Plus className="size-4" />
            <span>{isRtl ? "ثبت اولین تحویل" : "Create First Handover"}</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((rec) => {
            const st = statusBadge(rec.status, isRtl);
            const isBusy = busyId === rec.id;
            return (
              <div key={rec.id} className="rounded-2xl border border-border/80 bg-card p-4 space-y-3 hover:border-primary/40 transition-colors">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" dir="ltr" className="font-mono text-[10px] font-bold">
                        {rec.handover_no}
                      </Badge>
                      <Badge variant="outline" className={cn("text-[10px]", st.cls)}>
                        {st.label}
                      </Badge>
                      {rec.esp_number && (
                        <Badge variant="outline" dir="ltr" className="font-mono text-[10px] border-primary/40 text-primary bg-primary/5">
                          {rec.esp_number}
                        </Badge>
                      )}
                      {rec.tag && (
                        <Badge variant="outline" dir="ltr" className="font-mono text-[10px] gap-1">
                          <Tag className="size-3" />
                          {rec.tag}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-foreground truncate">{rec.project_name}</h3>
                  </div>

                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {rec.condition_out === "new" ? (isRtl ? "خروج: نو" : "Out: New") : (isRtl ? "خروج: کارکرده" : "Out: Used")}
                  </Badge>
                </div>

                {/* Handed by -> Received by */}
                <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="size-3.5 text-primary" />
                    <span className="text-muted-foreground">{isRtl ? "تحویل‌دهنده:" : "From:"}</span>
                    <strong className="text-foreground">{rec.handed_by}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-muted-foreground">{isRtl ? "تحویل‌گیرنده:" : "To:"}</span>
                    <strong className="text-foreground">{rec.received_by}</strong>
                  </span>
                </div>

                {/* Tools chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(rec.tools || []).map((t, i) => (
                    <Badge key={`${t.tool_code}-${i}`} variant="outline" className="text-[10px] gap-1 bg-muted/30">
                      <Wrench className="size-3 text-primary" />
                      <span dir="ltr" className="font-mono font-semibold">{t.tool_code}</span>
                      <span className="text-muted-foreground">×{t.qty}</span>
                    </Badge>
                  ))}
                </div>

                {/* Timestamps & Return info */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span>{isRtl ? "ثبت:" : "Issued:"} {formatDateTime(rec.created_at)}</span>
                  {rec.status === "returned" && rec.condition_in && (
                    <Badge variant="outline" className="text-[10px]">
                      {isRtl ? "وضعیت عودت:" : "Returned:"} {conditionInLabel(rec.condition_in, isRtl)}
                    </Badge>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-2 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {rec.status === "pending_confirm" && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleConfirm(rec)}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <CheckCircle className="size-3.5" />
                        <span>{isRtl ? "تأیید دریافت" : "Confirm Receipt"}</span>
                      </Button>
                    )}
                    {rec.status !== "returned" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => {
                          setReturnTarget(rec);
                          setReturnForm({ condition_in: "good", increment_regrind: false, return_notes: "" });
                        }}
                        className="h-8 rounded-lg text-xs gap-1 border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                      >
                        <ArrowUUpLeft className="size-3.5" />
                        <span>{isRtl ? "عودت به انبار" : "Return to Store"}</span>
                      </Button>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    disabled={isBusy}
                    onClick={() => void handleDelete(rec)}
                    className="size-8 rounded-lg text-destructive hover:bg-destructive/10"
                    title={isRtl ? "حذف" : "Delete"}
                  >
                    <Trash className="size-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Handover Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent
          className="sm:max-w-3xl w-[calc(100%-1.5rem)] max-h-[90dvh] p-0 overflow-hidden flex flex-col rounded-2xl"
          dir={isRtl ? "rtl" : "ltr"}
        >
          <div className="px-5 pt-5 pb-3 border-b border-border/70 bg-muted/20 shrink-0">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">
                {isRtl ? "ثبت حواله تحویل ابزار به سالن" : "New Tool Handover"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {isRtl
                  ? "ابزارهایی که از انبار تحویل داده می‌شوند را انتخاب کنید؛ نام تحویل‌دهنده خودکار ثبت می‌شود."
                  : "Select tools leaving the store. Your name is automatically recorded as the storekeeper."}
              </DialogDescription>
            </DialogHeader>
          </div>

          <ScrollArea className="flex-1 min-h-0 max-h-[calc(90dvh-150px)]">
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "شماره ESP" : "ESP Number"}
                  </label>
                  <Input
                    dir="ltr"
                    value={form.esp_number}
                    onChange={(e) => setForm((p) => ({ ...p, esp_number: e.target.value }))}
                    placeholder="ESP 1460"
                    className="h-9 text-xs font-mono font-semibold"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "نام پروژه *" : "Project Name *"}
                  </label>
                  <Input
                    value={form.project_name}
                    onChange={(e) => setForm((p) => ({ ...p, project_name: e.target.value }))}
                    placeholder={isRtl ? "نام پروژه..." : "Project name..."}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "تگ تجهیز" : "Tag"}
                  </label>
                  <Input
                    dir="ltr"
                    value={form.tag}
                    onChange={(e) => setForm((p) => ({ ...p, tag: e.target.value }))}
                    placeholder="V-79401"
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "تحویل‌گیرنده (اپراتور سالن) *" : "Received By (Operator) *"}
                  </label>
                  <Input
                    value={form.received_by}
                    onChange={(e) => setForm((p) => ({ ...p, received_by: e.target.value }))}
                    placeholder={isRtl ? "نام و نام خانوادگی..." : "Operator full name..."}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "وضعیت ابزار هنگام خروج" : "Condition on Checkout"}
                  </label>
                  <Combobox
                    options={conditionOutOptions}
                    value={form.condition_out}
                    onChange={(v) => setForm((p) => ({ ...p, condition_out: (v === "new" ? "new" : "used") }))}
                    showSearch={false}
                    allowClear={false}
                    size="sm"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              {/* Multi-tool selector */}
              <div className="rounded-xl border border-border/80 bg-muted/15 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Wrench className="size-4 text-primary" />
                    <span>{isRtl ? "ابزارهای تحویلی" : "Tools Being Handed Over"}</span>
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        tools: [...p.tools, { tool_id: "", tool_code: "", tool_type: "", qty: 1 }],
                      }))
                    }
                    className="h-7 text-[11px] rounded-lg gap-1"
                  >
                    <Plus className="size-3.5" />
                    <span>{isRtl ? "افزودن ابزار" : "Add Tool"}</span>
                  </Button>
                </div>

                <div className="space-y-2">
                  {form.tools.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-card p-2.5 rounded-xl border border-border/60">
                      <div className="sm:col-span-8 min-w-0 space-y-1">
                        <label className="text-[10px] font-medium text-muted-foreground block">
                          {isRtl ? "کد ابزار" : "Tool Code"}
                        </label>
                        <Combobox
                          options={toolOptions}
                          value={row.tool_id}
                          onChange={(val) => {
                            const found = toolRefs.find((t) => t.id === val);
                            setForm((p) => ({
                              ...p,
                              tools: p.tools.map((r, i) =>
                                i === idx
                                  ? { ...r, tool_id: val, tool_code: found?.code || r.tool_code, tool_type: found?.tool_type || "" }
                                  : r
                              ),
                            }));
                          }}
                          placeholder={isRtl ? "انتخاب ابزار..." : "Select tool code..."}
                          size="sm"
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <label className="text-[10px] font-medium text-muted-foreground block">
                          {isRtl ? "تعداد (Qty)" : "Quantity (Qty)"}
                        </label>
                        <Input
                          type="number"
                          min={1}
                          value={row.qty}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              tools: p.tools.map((r, i) =>
                                i === idx ? { ...r, qty: Math.max(1, Number(e.target.value) || 1) } : r
                              ),
                            }))
                          }
                          className="h-8 text-xs tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          onClick={() =>
                            setForm((p) => ({ ...p, tools: p.tools.filter((_, i) => i !== idx) }))
                          }
                          className="size-8 rounded-lg text-destructive hover:bg-destructive/10"
                        >
                          <Trash className="size-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5 cursor-pointer">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-foreground">
                    {isRtl ? "نیاز به تأیید دریافت دوطرفه" : "Require two-way receipt confirmation"}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {isRtl
                      ? "تا زمانی که تحویل‌گیرنده روی «تأیید دریافت» نزند، وضعیت حواله «در انتظار تأیید» می‌ماند."
                      : "Stays Pending Confirm until the receiver clicks Confirm Receipt."}
                  </div>
                </div>
                <Switch
                  checked={form.require_confirm}
                  onCheckedChange={(v) => setForm((p) => ({ ...p, require_confirm: v }))}
                />
              </label>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  {isRtl ? "توضیحات" : "Notes"}
                </label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  rows={2}
                  className="text-xs"
                />
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/70 bg-muted/20 shrink-0">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)} className="rounded-xl text-xs">
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button type="button" size="sm" onClick={() => void handleCreate()} disabled={saving} className="rounded-xl text-xs gap-1.5 px-5">
              {saving ? <SpinnerGap className="size-3.5 animate-spin" /> : <FloppyDisk className="size-3.5" />}
              <span>{isRtl ? "ثبت حواله تحویل" : "Save Handover"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Return to Store Modal */}
      <Dialog open={Boolean(returnTarget)} onOpenChange={(open) => !open && setReturnTarget(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl" dir={isRtl ? "rtl" : "ltr"}>
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {isRtl ? "عودت ابزار به انبار" : "Return Tools to Store"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isRtl
                ? `وضعیت ابزارهای حواله ${returnTarget?.handover_no || ""} هنگام بازگشت به انبار را ثبت کنید.`
                : `Record the return condition for handover ${returnTarget?.handover_no || ""}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="text-[11px] text-muted-foreground block">
                {isRtl ? "وضعیت هنگام برگشت" : "Return Condition"}
              </label>
              <Combobox
                options={conditionInOptions}
                value={returnForm.condition_in}
                onChange={(v) => {
                  const cond = (v || "good") as "good" | "needs_regrind" | "damaged" | "scrapped";
                  setReturnForm((p) => ({
                    ...p,
                    condition_in: cond,
                    increment_regrind: cond === "needs_regrind" ? true : p.increment_regrind,
                  }));
                }}
                showSearch={false}
                allowClear={false}
                size="sm"
                className="h-9 text-xs"
              />
            </div>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-3 py-2 cursor-pointer">
              <span className="text-xs">
                {isRtl ? "افزایش شمارنده دفعات تیزکاری ابزار (+۱)" : "Increment tool Regrind count (+1)"}
              </span>
              <Switch
                checked={returnForm.increment_regrind}
                onCheckedChange={(v) => setReturnForm((p) => ({ ...p, increment_regrind: v }))}
              />
            </label>

            <Textarea
              value={returnForm.return_notes}
              onChange={(e) => setReturnForm((p) => ({ ...p, return_notes: e.target.value }))}
              rows={2}
              placeholder={isRtl ? "توضیحات عودت (اختیاری)..." : "Return notes (optional)..."}
              className="text-xs"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setReturnTarget(null)} className="rounded-xl text-xs">
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!returnTarget || busyId === returnTarget?.id}
              onClick={() => void handleReturn()}
              className="rounded-xl text-xs gap-1.5"
            >
              <ArrowUUpLeft className="size-3.5" />
              <span>{isRtl ? "ثبت عودت به انبار" : "Confirm Return"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
