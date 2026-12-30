"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import {
  Wrench,
  Plus,
  Play,
  Pause,
  CheckCircle,
  Clock,
  Trash,
  PencilSimple,
  MagnifyingGlass as Search,
  ArrowCounterClockwise as RotateCcw,
  SpinnerGap,
  Lightning,
  Crosshair,
  Stack,
  FloppyDisk,
  Tag,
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

interface MountedTool {
  tool_id: string;
  tool_code: string;
  tool_type: string;
  qty: number;
  strokes: number;
  note?: string;
}

interface WorkSession {
  id: string;
  started_at: string;
  ended_at: string | null;
  duration_minutes?: number;
  stop_reason?: string;
}

interface PunchLaserLog {
  id: string;
  esp_number?: string;
  project_name: string;
  tag: string;
  machine_type: "punch" | "laser" | "punch_laser" | string;
  sheet_material?: string;
  sheet_thickness?: string;
  lantek_file?: string;
  operator_name?: string;
  notes?: string;
  status: "running" | "paused" | "completed" | string;
  sync_to_tools: boolean;
  tools: MountedTool[];
  sessions: WorkSession[];
  total_strokes: number;
  total_minutes: number;
  created_at?: string;
  updated_at?: string;
}

interface LogsTotals {
  total_jobs: number;
  running: number;
  paused: number;
  completed: number;
  total_strokes: number;
  total_minutes: number;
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

function toLocalInputValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function nowLocalInput(): string {
  return toLocalInputValue(new Date().toISOString());
}

function fromLocalInputValue(val: string): string {
  if (!val) return "";
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? val : d.toISOString();
}

function formatMinutes(total: number, isRtl: boolean): string {
  const m = Math.max(0, Math.round(total || 0));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (isRtl) {
    if (h === 0) return `${formatLocaleNumber(rem, true)} دقیقه`;
    return rem > 0
      ? `${formatLocaleNumber(h, true)} ساعت و ${formatLocaleNumber(rem, true)} د`
      : `${formatLocaleNumber(h, true)} ساعت`;
  }
  if (h === 0) return `${rem}m`;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

function formatShortTime(iso?: string | null): string {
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

function calcSessionMinutes(s: WorkSession): number {
  if (!s.started_at || !s.ended_at) return 0;
  const a = new Date(s.started_at).getTime();
  const b = new Date(s.ended_at).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return 0;
  return Math.round((b - a) / 60000);
}

function statusMeta(status: string, isRtl: boolean) {
  if (status === "running") {
    return {
      label: isRtl ? "در حال اجرا" : "Running",
      cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    };
  }
  if (status === "completed") {
    return {
      label: isRtl ? "تکمیل‌شده" : "Completed",
      cls: "border-slate-500/35 bg-slate-500/10 text-slate-700 dark:text-slate-300",
    };
  }
  return {
    label: isRtl ? "متوقف / استپ" : "Paused",
    cls: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  };
}

function machineLabel(mt: string, isRtl: boolean) {
  if (mt === "laser") return isRtl ? "لیزر" : "Laser";
  if (mt === "punch_laser") return isRtl ? "پانچ و لیزر" : "Punch & Laser";
  return isRtl ? "پانچ" : "Punch";
}

export function PunchLaserLogsView({ titleOverride }: { titleOverride?: string }) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [logs, setLogs] = useState<PunchLaserLog[]>([]);
  const [totals, setTotals] = useState<LogsTotals | null>(null);
  const [toolRefs, setToolRefs] = useState<ToolRef[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [machineFilter, setMachineFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create / Edit Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    esp_number: "",
    project_name: "",
    tag: "",
    machine_type: "punch",
    lantek_file: "",
    sheet_material: "",
    sheet_thickness: "",
    operator_name: "",
    notes: "",
    sync_to_tools: true,
    tools: [] as MountedTool[],
    sessions: [] as WorkSession[],
  });

  // Stop / Pause dialog state
  const [stopTarget, setStopTarget] = useState<PunchLaserLog | null>(null);
  const [stopReason, setStopReason] = useState("");
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [logsRes, toolsRes] = await Promise.all([
        fetch("/api/punch-laser-logs", { headers: authHeaders(), cache: "no-store" }),
        fetch("/api/factory-tools", { headers: authHeaders(), cache: "no-store" }),
      ]);
      if (logsRes.ok) {
        const d = await logsRes.json();
        setLogs(Array.isArray(d.items) ? d.items : []);
        setTotals(d.totals || null);
      }
      if (toolsRes.ok) {
        const td = await toolsRes.json();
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
      toast.error(isRtl ? "خطا در بارگذاری اطلاعات" : "Failed to load logs");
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

  const machineOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "punch", label: isRtl ? "پانچ CNC" : "CNC Punch" },
      { value: "laser", label: isRtl ? "لیزر" : "Laser" },
      { value: "punch_laser", label: isRtl ? "ترکیبی پانچ و لیزر" : "Punch & Laser" },
    ],
    [isRtl]
  );

  const machineFilterOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "all", label: isRtl ? "همه دستگاه‌ها" : "All Machines" },
      ...machineOptions,
    ],
    [isRtl, machineOptions]
  );

  const statusFilterOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "all", label: isRtl ? "همه وضعیت‌ها" : "All Status" },
      { value: "running", label: isRtl ? "در حال اجرا" : "Running" },
      { value: "paused", label: isRtl ? "متوقف / استپ" : "Paused" },
      { value: "completed", label: isRtl ? "تکمیل‌شده" : "Completed" },
    ],
    [isRtl]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (machineFilter !== "all" && l.machine_type !== machineFilter) return false;
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (q) {
        const hay = [
          l.esp_number,
          l.project_name,
          l.tag,
          l.lantek_file,
          l.operator_name,
          l.sheet_material,
          l.notes,
          ...(l.tools || []).map((t) => t.tool_code),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, machineFilter, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      esp_number: "",
      project_name: "",
      tag: "",
      machine_type: "punch",
      lantek_file: "",
      sheet_material: "",
      sheet_thickness: "",
      operator_name: "",
      notes: "",
      sync_to_tools: true,
      tools: [{ tool_id: "", tool_code: "", tool_type: "", qty: 1, strokes: 0 }],
      sessions: [{ id: `s_${Date.now()}`, started_at: new Date().toISOString(), ended_at: null, stop_reason: "" }],
    });
    setDialogOpen(true);
  };

  const openEdit = (log: PunchLaserLog) => {
    setEditingId(log.id);
    setForm({
      esp_number: log.esp_number || "",
      project_name: log.project_name || "",
      tag: log.tag || "",
      machine_type: log.machine_type || "punch",
      lantek_file: log.lantek_file || "",
      sheet_material: log.sheet_material || "",
      sheet_thickness: log.sheet_thickness || "",
      operator_name: log.operator_name || "",
      notes: log.notes || "",
      sync_to_tools: log.sync_to_tools !== false,
      tools: (log.tools || []).map((t) => ({ ...t })),
      sessions: (log.sessions || []).map((s) => ({ ...s })),
    });
    setDialogOpen(true);
  };

  const addToolRow = () => {
    setForm((p) => ({
      ...p,
      tools: [...p.tools, { tool_id: "", tool_code: "", tool_type: "", qty: 1, strokes: 0 }],
    }));
  };

  const updateToolRow = (idx: number, patch: Partial<MountedTool>) => {
    setForm((p) => ({
      ...p,
      tools: p.tools.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    }));
  };

  const removeToolRow = (idx: number) => {
    setForm((p) => ({ ...p, tools: p.tools.filter((_, i) => i !== idx) }));
  };

  const addSessionRow = () => {
    setForm((p) => ({
      ...p,
      sessions: [
        ...p.sessions,
        { id: `s_${Date.now()}_${p.sessions.length}`, started_at: new Date().toISOString(), ended_at: null, stop_reason: "" },
      ],
    }));
  };

  const updateSessionRow = (idx: number, patch: Partial<WorkSession>) => {
    setForm((p) => ({
      ...p,
      sessions: p.sessions.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    }));
  };

  const removeSessionRow = (idx: number) => {
    setForm((p) => ({ ...p, sessions: p.sessions.filter((_, i) => i !== idx) }));
  };

  const handleSave = async () => {
    if (!form.project_name.trim()) {
      toast.error(isRtl ? "نام پروژه را وارد کنید." : "Project name is required.");
      return;
    }
    const cleanTools = form.tools.filter((t) => t.tool_code.trim());
    const cleanSessions = form.sessions.filter((s) => s.started_at);

    setSaving(true);
    try {
      const url = editingId ? `/api/punch-laser-logs/${encodeURIComponent(editingId)}` : "/api/punch-laser-logs";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetchWithTimeout(url, {
        method,
        headers: authHeaders(true),
        body: JSON.stringify({
          ...form,
          tools: cleanTools,
          sessions: cleanSessions,
        }),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast.success(
        editingId
          ? isRtl ? "رکورد کارکرد به‌روزرسانی شد." : "Production log updated."
          : isRtl ? "کارکرد جدید ثبت و با ابزارها همگام‌سازی شد." : "Production log created."
      );
      setDialogOpen(false);
      void loadData();
    } catch {
      toast.error(isRtl ? "خطا در ذخیره‌سازی." : "Failed to save log.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAction = async (
    log: PunchLaserLog,
    action: "start" | "stop" | "resume" | "complete",
    reason = ""
  ) => {
    setActionBusyId(log.id);
    try {
      const res = await fetchWithTimeout(`/api/punch-laser-logs/${encodeURIComponent(log.id)}/sessions`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ action, stop_reason: reason }),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated: PunchLaserLog = await res.json();
      setLogs((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setStopTarget(null);
      setStopReason("");
      toast.success(
        action === "stop"
          ? isRtl ? "کار متوقف شد و زمان پایان ثبت گردید." : "Job paused and stop time recorded."
          : action === "resume" || action === "start"
            ? isRtl ? "شروع دوباره ثبت شد." : "Session resumed."
            : isRtl ? "کار تکمیل شد." : "Job marked as completed."
      );
      void loadData();
    } catch {
      toast.error(isRtl ? "خطا در ثبت زمان." : "Failed to update session.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDelete = async (log: PunchLaserLog) => {
    setActionBusyId(log.id);
    try {
      const res = await fetchWithTimeout(`/api/punch-laser-logs/${encodeURIComponent(log.id)}`, {
        method: "DELETE",
        headers: authHeaders(),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setLogs((prev) => prev.filter((x) => x.id !== log.id));
      toast.success(isRtl ? "رکورد حذف شد." : "Log deleted.");
      void loadData();
    } catch {
      toast.error(isRtl ? "خطا در حذف رکورد." : "Failed to delete log.");
    } finally {
      setActionBusyId(null);
    }
  };

  const totalFormStrokes = useMemo(
    () => form.tools.reduce((sum, t) => sum + (Number(t.strokes) || 0), 0),
    [form.tools]
  );
  const totalFormMinutes = useMemo(
    () => form.sessions.reduce((sum, s) => sum + calcSessionMinutes(s), 0),
    [form.sessions]
  );

  const hasFilters = Boolean(search.trim()) || machineFilter !== "all" || statusFilter !== "all";

  return (
    <div className="space-y-4 w-full" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Crosshair className="size-5" weight="duotone" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-foreground truncate">
              {titleOverride || (isRtl ? "ثبت کارکرد پانچ و لیزر" : "Punch & Laser Logs")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isRtl
                ? "ثبت پروژه، تگ، ابزارهای بسته شده، تعداد ضرب Lantek و زمان‌های شروع / توقف / ادامه"
                : "Log projects, tags, mounted tools, Lantek strokes, and start/stop/resume runs"}
            </p>
          </div>
        </div>
        <Button type="button" size="sm" onClick={openCreate} className="h-9 rounded-xl px-4 text-xs font-semibold gap-1.5 shrink-0">
          <Plus className="size-4" />
          <span>{isRtl ? "ثبت کارکرد جدید" : "New Production Log"}</span>
        </Button>
      </div>

      {/* KPI Strip */}
      {totals && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: isRtl ? "کل سفارش‌ها" : "Total Jobs", value: formatLocaleNumber(totals.total_jobs, isRtl), icon: Stack, tone: "text-primary" },
            { label: isRtl ? "در حال اجرا" : "Running", value: formatLocaleNumber(totals.running, isRtl), icon: Play, tone: "text-emerald-600 dark:text-emerald-400" },
            { label: isRtl ? "متوقف / استپ" : "Paused", value: formatLocaleNumber(totals.paused, isRtl), icon: Pause, tone: "text-amber-600 dark:text-amber-400" },
            { label: isRtl ? "تکمیل‌شده" : "Completed", value: formatLocaleNumber(totals.completed, isRtl), icon: CheckCircle, tone: "text-slate-600 dark:text-slate-400" },
            { label: isRtl ? "مجموع ضرب" : "Total Hits", value: formatLocaleNumber(totals.total_strokes, isRtl), icon: Lightning, tone: "text-sky-600 dark:text-sky-400" },
            { label: isRtl ? "زمان مفید" : "Active Time", value: formatMinutes(totals.total_minutes, isRtl), icon: Clock, tone: "text-violet-600 dark:text-violet-400" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-xl border border-border/70 bg-card px-3 py-2.5 flex items-center gap-2.5">
                <div className={cn("size-8 rounded-lg bg-muted/60 flex items-center justify-center shrink-0", k.tone)}>
                  <Icon className="size-4" weight="duotone" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground truncate">{k.label}</div>
                  <div className="text-sm font-bold tabular-nums text-foreground truncate">{k.value}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filter Bar */}
      <div className="p-3.5 rounded-2xl border border-border/80 bg-card shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="size-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRtl ? "جستجوی پروژه، تگ، کد ابزار، فایل Lantek..." : "Search project, tag, tool code, Lantek file..."}
              className="ps-9 h-9 text-xs rounded-lg"
            />
          </div>
          <Combobox
            options={machineFilterOptions}
            value={machineFilter}
            onChange={setMachineFilter}
            placeholder={isRtl ? "دستگاه" : "Machine"}
            size="sm"
            showSearch={false}
            className="h-9 text-xs"
          />
          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0">
              <Combobox
                options={statusFilterOptions}
                value={statusFilter}
                onChange={setStatusFilter}
                placeholder={isRtl ? "وضعیت" : "Status"}
                size="sm"
                showSearch={false}
                className="h-9 text-xs"
              />
            </div>
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => {
                  setSearch("");
                  setMachineFilter("all");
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

      {/* Job Cards List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 rounded-2xl border border-border bg-card space-y-3">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center space-y-3">
          <Crosshair className="size-10 text-muted-foreground/40 mx-auto" />
          <p className="text-sm font-semibold text-foreground">
            {isRtl ? "هنوز کارکردی ثبت نشده است" : "No punch or laser logs yet"}
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {isRtl
              ? "روی «ثبت کارکرد جدید» بزنید تا پروژه، تگ، ابزارهای بسته شده، تعداد ضرب Lantek و زمان‌های شروع/توقف را ثبت کنید."
              : "Click New Production Log to record a project, tag, mounted tools, Lantek strokes, and work sessions."}
          </p>
          <Button type="button" size="sm" onClick={openCreate} className="rounded-xl gap-1.5">
            <Plus className="size-4" />
            <span>{isRtl ? "ثبت اولین کارکرد" : "Create First Log"}</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((log) => {
            const st = statusMeta(log.status, isRtl);
            const isBusy = actionBusyId === log.id;
            const lastSession = (log.sessions || [])[log.sessions.length - 1];
            return (
              <div
                key={log.id}
                className="rounded-2xl border border-border/80 bg-card p-4 space-y-3 hover:border-primary/40 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className={cn("text-[10px]", st.cls)}>
                        {st.label}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {machineLabel(log.machine_type, isRtl)}
                      </Badge>
                      {log.esp_number && (
                        <Badge variant="outline" dir="ltr" className="font-mono text-[10px] font-bold border-primary/40 text-primary bg-primary/5">
                          {log.esp_number}
                        </Badge>
                      )}
                      {log.tag && (
                        <Badge variant="outline" dir="ltr" className="font-mono text-[10px] gap-1">
                          <Tag className="size-3" />
                          {log.tag}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-foreground truncate">{log.project_name}</h3>
                    {(log.lantek_file || log.sheet_material) && (
                      <p className="text-[11px] text-muted-foreground truncate">
                        {[
                          log.lantek_file ? `Lantek: ${log.lantek_file}` : "",
                          [log.sheet_material, log.sheet_thickness].filter(Boolean).join(" "),
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    )}
                  </div>

                  <div className="text-end shrink-0">
                    <div className="text-xs font-bold tabular-nums text-primary">
                      {formatLocaleNumber(log.total_strokes || 0, isRtl)} {isRtl ? "ضرب" : "hits"}
                    </div>
                    <div className="text-[11px] text-muted-foreground tabular-nums">
                      {formatMinutes(log.total_minutes || 0, isRtl)} ({log.sessions?.length || 0} {isRtl ? "نوبت" : "runs"})
                    </div>
                  </div>
                </div>

                {/* Mounted Tools Chips */}
                {log.tools && log.tools.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {log.tools.map((t, idx) => (
                      <Badge key={`${t.tool_code}-${idx}`} variant="outline" className="text-[10px] gap-1 bg-muted/30">
                        <Wrench className="size-3 text-primary" />
                        <span dir="ltr" className="font-mono font-semibold">{t.tool_code}</span>
                        <span className="text-muted-foreground">• {formatLocaleNumber(t.strokes || 0, isRtl)}</span>
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Sessions Timeline Preview */}
                {lastSession && (
                  <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="size-3.5 text-primary" />
                      <span>
                        {formatShortTime(lastSession.started_at)} →{" "}
                        {lastSession.ended_at ? formatShortTime(lastSession.ended_at) : isRtl ? "در حال کار..." : "Active..."}
                      </span>
                    </span>
                    {lastSession.stop_reason && (
                      <span className="text-amber-700 dark:text-amber-400 truncate max-w-[180px]">
                        {lastSession.stop_reason}
                      </span>
                    )}
                  </div>
                )}

                {/* Quick Actions */}
                <div className="pt-2 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {log.status === "running" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => {
                          setStopTarget(log);
                          setStopReason("");
                        }}
                        className="h-8 rounded-lg text-xs gap-1 border-amber-500/40 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10"
                      >
                        <Pause className="size-3.5" />
                        <span>{isRtl ? "توقف / استپ" : "Stop / Pause"}</span>
                      </Button>
                    )}
                    {log.status === "paused" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => void handleQuickAction(log, "resume")}
                        className="h-8 rounded-lg text-xs gap-1 border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                      >
                        <Play className="size-3.5" />
                        <span>{isRtl ? "شروع دوباره" : "Resume"}</span>
                      </Button>
                    )}
                    {log.status !== "completed" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => void handleQuickAction(log, "complete")}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <CheckCircle className="size-3.5 text-emerald-600" />
                        <span>{isRtl ? "تکمیل" : "Complete"}</span>
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => openEdit(log)}
                      className="size-8 rounded-lg"
                      title={isRtl ? "ویرایش جزئیات و ابزارها" : "Edit Details"}
                    >
                      <PencilSimple className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={isBusy}
                      onClick={() => void handleDelete(log)}
                      className="size-8 rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10"
                      title={isRtl ? "حذف" : "Delete"}
                    >
                      <Trash className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Production Log Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="sm:max-w-4xl w-[calc(100%-1.5rem)] max-h-[90dvh] p-0 overflow-hidden flex flex-col rounded-2xl"
          dir={isRtl ? "rtl" : "ltr"}
        >
          <div className="px-5 pt-5 pb-3 border-b border-border/70 bg-muted/20 shrink-0">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">
                {editingId
                  ? isRtl ? "ویرایش کارکرد پانچ / لیزر" : "Edit Production Log"
                  : isRtl ? "ثبت کارکرد جدید پانچ / لیزر" : "New Punch & Laser Log"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {isRtl
                  ? "مشخصات پروژه، ابزارهای همزمان بسته شده با تعداد ضرب خروجی Lantek و بازه‌های شروع و پایان را وارد کنید."
                  : "Enter project details, simultaneously mounted tools with Lantek hit counts, and work time sessions."}
              </DialogDescription>
            </DialogHeader>
          </div>

          <ScrollArea className="flex-1 min-h-0 max-h-[calc(90dvh-150px)]">
            <div className="p-5 space-y-5">
              {/* Project & Machine Info (ESP Number First) */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "شماره ESP *" : "ESP Number *"}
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
                    placeholder={isRtl ? "مثلاً پالایشگاه بندرعباس..." : "e.g. Bandar Abbas Refinery..."}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "تگ تجهیز" : "Equipment Tag"}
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "نوع دستگاه" : "Machine Type"}
                  </label>
                  <Combobox
                    options={machineOptions}
                    value={form.machine_type}
                    onChange={(v) => setForm((p) => ({ ...p, machine_type: v || "punch" }))}
                    showSearch={false}
                    allowClear={false}
                    size="sm"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "فایل / برنامه Lantek" : "Lantek File / Program"}
                  </label>
                  <Input
                    dir="ltr"
                    value={form.lantek_file}
                    onChange={(e) => setForm((p) => ({ ...p, lantek_file: e.target.value }))}
                    placeholder="NEST-001.DXF"
                    className="h-9 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground block">
                    {isRtl ? "متریال و ضخامت ورق" : "Material & Thickness"}
                  </label>
                  <Input
                    value={form.sheet_material}
                    onChange={(e) => setForm((p) => ({ ...p, sheet_material: e.target.value }))}
                    placeholder={isRtl ? "مثلاً SS304 - 2mm" : "e.g. SS304 - 2mm"}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              {/* Mounted Tools (Multi-tool + Lantek strokes) */}
              <div className="rounded-xl border border-border/80 bg-muted/15 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Wrench className="size-4 text-primary" weight="duotone" />
                    <span>
                      {isRtl
                        ? `ابزارهای بسته شده روی دستگاه (مجموع ضرب: ${formatLocaleNumber(totalFormStrokes, true)})`
                        : `Mounted Tools (Total Hits: ${formatLocaleNumber(totalFormStrokes, false)})`}
                    </span>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={addToolRow} className="h-7 text-[11px] rounded-lg gap-1">
                    <Plus className="size-3.5" />
                    <span>{isRtl ? "افزودن ابزار" : "Add Tool"}</span>
                  </Button>
                </div>

                <div className="space-y-2">
                  {form.tools.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-card p-2.5 rounded-xl border border-border/60">
                      <div className="sm:col-span-6 min-w-0 space-y-1">
                        <label className="text-[10px] font-medium text-muted-foreground block">
                          {isRtl ? "کد ابزار" : "Tool Code"}
                        </label>
                        <Combobox
                          options={toolOptions}
                          value={row.tool_id}
                          onChange={(val) => {
                            const found = toolRefs.find((t) => t.id === val);
                            updateToolRow(idx, {
                              tool_id: val,
                              tool_code: found?.code || row.tool_code,
                              tool_type: found?.tool_type || "",
                            });
                          }}
                          placeholder={isRtl ? "انتخاب ابزار از لیست..." : "Select tool code..."}
                          size="sm"
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <label className="text-[10px] font-medium text-muted-foreground block">
                          {isRtl ? "تعداد ضرب (Lantek)" : "Lantek Hits (Strokes)"}
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={row.strokes}
                          onChange={(e) => updateToolRow(idx, { strokes: Math.max(0, Number(e.target.value) || 0) })}
                          placeholder="0"
                          className="h-8 text-xs tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[10px] font-medium text-muted-foreground block">
                          {isRtl ? "تعداد ابزار (Qty)" : "Tool Qty"}
                        </label>
                        <Input
                          type="number"
                          min={1}
                          value={row.qty}
                          onChange={(e) => updateToolRow(idx, { qty: Math.max(1, Number(e.target.value) || 1) })}
                          placeholder="1"
                          className="h-8 text-xs tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => removeToolRow(idx)}
                          className="size-8 rounded-lg text-destructive hover:bg-destructive/10"
                        >
                          <Trash className="size-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Work Time Sessions (Multiple Start / Stop / Resume intervals) */}
              <div className="rounded-xl border border-border/80 bg-muted/15 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Clock className="size-4 text-primary" weight="duotone" />
                    <span>
                      {isRtl
                        ? `زمان‌های شروع و پایان (جمع مفید: ${formatMinutes(totalFormMinutes, true)})`
                        : `Start / Stop Sessions (Active: ${formatMinutes(totalFormMinutes, false)})`}
                    </span>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={addSessionRow} className="h-7 text-[11px] rounded-lg gap-1">
                    <Plus className="size-3.5" />
                    <span>{isRtl ? "نوبت جدید (ادامه کار)" : "Add Session"}</span>
                  </Button>
                </div>

                <div className="space-y-2">
                  {form.sessions.map((s, idx) => {
                    const mins = calcSessionMinutes(s);
                    return (
                      <div key={s.id || idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-card p-2.5 rounded-xl border border-border/60">
                        <div className="sm:col-span-4 space-y-0.5">
                          <label className="text-[10px] text-muted-foreground block">
                            {isRtl ? `شروع نوبت ${idx + 1}` : `Start #${idx + 1}`}
                          </label>
                          <Input
                            type="datetime-local"
                            value={toLocalInputValue(s.started_at)}
                            onChange={(e) => updateSessionRow(idx, { started_at: fromLocalInputValue(e.target.value) })}
                            className="h-8 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-4 space-y-0.5">
                          <label className="text-[10px] text-muted-foreground flex items-center justify-between">
                            <span>{isRtl ? `پایان / استپ ${idx + 1}` : `Stop / End #${idx + 1}`}</span>
                            <Button
                              type="button"
                              variant="link"
                              onClick={() => updateSessionRow(idx, { ended_at: fromLocalInputValue(nowLocalInput()) })}
                              className="h-auto p-0 text-[10px]"
                            >
                              {isRtl ? "الان" : "Now"}
                            </Button>
                          </label>
                          <Input
                            type="datetime-local"
                            value={toLocalInputValue(s.ended_at)}
                            onChange={(e) =>
                              updateSessionRow(idx, { ended_at: e.target.value ? fromLocalInputValue(e.target.value) : null })
                            }
                            className="h-8 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-3 space-y-0.5">
                          <label className="text-[10px] text-muted-foreground block">
                            {isRtl ? "دلیل استپ / یادداشت" : "Stop Reason / Note"} ({mins > 0 ? formatMinutes(mins, isRtl) : "—"})
                          </label>
                          <Input
                            value={s.stop_reason || ""}
                            onChange={(e) => updateSessionRow(idx, { stop_reason: e.target.value })}
                            placeholder={isRtl ? "اختیاری..." : "Optional..."}
                            className="h-8 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            onClick={() => removeSessionRow(idx)}
                            className="size-8 rounded-lg text-destructive hover:bg-destructive/10"
                          >
                            <Trash className="size-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  {isRtl ? "یادداشت کلی" : "Notes"}
                </label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  rows={2}
                  className="text-xs"
                />
              </div>

              <label className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5 cursor-pointer">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-foreground">
                    {isRtl ? "همگام‌سازی خودکار با بخش ابزارآلات (Factory Tools)" : "Auto-sync strokes & project usage to Factory Tools"}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {isRtl
                      ? "تعداد ضرب واردشده و نام پروژه/تگ بدون شمارش تکراری در سابقه هر ابزار ثبت می‌شود."
                      : "Updates each tool's stroke count and project usage history safely without double-counting."}
                  </div>
                </div>
                <Switch
                  checked={form.sync_to_tools}
                  onCheckedChange={(v) => setForm((p) => ({ ...p, sync_to_tools: v }))}
                />
              </label>
            </div>
          </ScrollArea>

          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/70 bg-muted/20 shrink-0">
            <Button type="button" variant="outline" size="sm" onClick={() => setDialogOpen(false)} className="rounded-xl text-xs">
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button type="button" size="sm" onClick={() => void handleSave()} disabled={saving} className="rounded-xl text-xs gap-1.5 px-5">
              {saving ? <SpinnerGap className="size-3.5 animate-spin" /> : <FloppyDisk className="size-3.5" />}
              <span>{isRtl ? "ذخیره کارکرد" : "Save Log"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quick Stop / Pause Modal */}
      <Dialog open={Boolean(stopTarget)} onOpenChange={(open) => !open && setStopTarget(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl" dir={isRtl ? "rtl" : "ltr"}>
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {isRtl ? "توقف موقت / استپ کار" : "Stop / Pause Job"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isRtl
                ? `زمان پایان این نوبت برای «${stopTarget?.project_name || ""}» همین الان ثبت می‌شود و بعداً می‌توانید روی «شروع دوباره» بزنید.`
                : `Records the stop time for "${stopTarget?.project_name || ""}" now. You can resume anytime later.`}
            </DialogDescription>
          </DialogHeader>
          <Input
            value={stopReason}
            onChange={(e) => setStopReason(e.target.value)}
            placeholder={isRtl ? "علت استپ (مثلاً تعویض ابزار، پایان شیفت، تیزکاری)..." : "Reason (e.g. tool change, end of shift)..."}
            className="h-9 text-xs"
          />
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setStopTarget(null)} className="rounded-xl text-xs">
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!stopTarget || actionBusyId === stopTarget?.id}
              onClick={() => stopTarget && void handleQuickAction(stopTarget, "stop", stopReason)}
              className="rounded-xl text-xs gap-1.5"
            >
              <Pause className="size-3.5" />
              <span>{isRtl ? "ثبت توقف" : "Confirm Stop"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
