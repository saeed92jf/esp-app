// src/modules/projects/components/dcc/DccProjectControlPanels.tsx
"use client";

import React, { useRef, useMemo } from "react";
import {
  SlidersHorizontal,
  DownloadSimple,
  Export,
  Trash as Trash2,
  CalendarBlank,
  WarningCircle,
  CheckCircle,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { ProjectVdisItem } from "../../types/simplified-projects.types";
import type {
  DccSuiteData,
  DccScheduleActivity,
  DccDeleteRequest,
} from "./dcc.types";

interface SetupProps {
  suite: DccSuiteData;
  vdis: ProjectVdisItem[];
  isRtl: boolean;
  onSaveSuite: (next: DccSuiteData, msg?: string) => Promise<boolean>;
  onRequestDelete: (req: DccDeleteRequest) => void;
}

// ── Pillar 1 & 2: Issue Scenarios, Weight Factors & Schedule Import (MSP / Primavera CSV) ──
export function DccIssueWeightingPanel({
  suite,
  vdis,
  isRtl,
  onSaveSuite,
  onRequestDelete,
}: SetupProps) {
  const scheduleFileRef = useRef<HTMLInputElement>(null);
  const wfFileRef = useRef<HTMLInputElement>(null);

  const totalDocWf = useMemo(
    () =>
      vdis.reduce(
        (acc, d) => acc + (Number(suite.docWeights?.[d.docNo]) || 0),
        0
      ),
    [vdis, suite.docWeights]
  );

  const handlePoiChange = async (purpose: string, val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val || 0)));
    const nextScenarios = suite.settings.poiScenarios.map((s) =>
      s.purpose === purpose ? { ...s, progressPct: clamped } : s
    );
    await onSaveSuite({
      ...suite,
      settings: { ...suite.settings, poiScenarios: nextScenarios },
    });
  };

  const handleAutoNormalizeWf = async () => {
    if (vdis.length === 0) return;
    const per = Number((100 / vdis.length).toFixed(2));
    const weights: Record<string, number> = {};
    vdis.forEach((d, idx) => {
      weights[d.docNo] =
        idx === vdis.length - 1
          ? Number((100 - per * (vdis.length - 1)).toFixed(2))
          : per;
    });
    await onSaveSuite(
      { ...suite, docWeights: weights },
      isRtl ? "وزن مدارک روی ۱۰۰٪ نرمال‌سازی شد." : "Document weights normalized to 100%."
    );
  };

  const handleImportDocWfCsv = async (file: File) => {
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const next: Record<string, number> = { ...(suite.docWeights || {}) };
      let count = 0;
      for (const line of lines.slice(1)) {
        const cols = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((c) => c.replace(/^"|"$/g, "").trim());
        const dNo = cols[0];
        const wf = parseFloat(cols[1]);
        if (dNo && !Number.isNaN(wf)) {
          next[dNo] = Math.max(0, wf);
          count++;
        }
      }
      if (count === 0) {
        toast.info(isRtl ? "ردیف معتبری در CSV پیدا نشد (ستون‌ها: DocNo, WF%)." : "No valid rows found (columns: DocNo, WF%).");
        return;
      }
      await onSaveSuite(
        { ...suite, docWeights: next },
        isRtl ? `ضریب وزنی ${count} مدرک وارد شد.` : `Imported weights for ${count} docs.`
      );
    } catch {
      toast.error(isRtl ? "خطا در خواندن فایل CSV" : "Failed to parse CSV");
    }
  };

  const handleImportScheduleCsv = async (file: File) => {
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const items: DccScheduleActivity[] = [];
      for (const line of lines.slice(1)) {
        const cols = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((c) => c.replace(/^"|"$/g, "").trim());
        if (!cols[0]) continue;
        items.push({
          id: `sch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: cols[0],
          discipline: cols[1] || "Mechanical",
          plannedDate: cols[2] || undefined,
          weightFactor: Math.max(0, parseFloat(cols[3]) || 0),
          plannedProgressPct: Math.max(0, Math.min(100, parseFloat(cols[4]) || 0)),
          actualProgressPct: Math.max(0, Math.min(100, parseFloat(cols[5]) || 0)),
        });
      }
      if (items.length === 0) {
        toast.info(
          isRtl
            ? "فعالیتی یافت نشد (ستون‌ها: Activity, Discipline, PlannedDate, WF%, Plan%, Actual%)."
            : "No activities found (columns: Activity, Discipline, PlannedDate, WF%, Plan%, Actual%)."
        );
        return;
      }
      await onSaveSuite(
        { ...suite, scheduleActivities: [...items, ...(suite.scheduleActivities || [])] },
        isRtl ? `${items.length} فعالیت زمان‌بندی وارد شد.` : `Imported ${items.length} schedule activities.`
      );
    } catch {
      toast.error(isRtl ? "خطا در خواندن فایل زمان‌بندی" : "Failed to parse schedule CSV");
    }
  };

  const activities = suite.scheduleActivities || [];
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      {/* 1. POI & Issue Scenarios */}
      <div className="p-4 rounded-2xl border border-border/60 bg-background space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-primary" />
            <span>
              {isRtl
                ? "سناریوی Issue و درصد پیشرفت هر POI"
                : "Issue Scenarios & Purpose of Issue (POI) Progress Weights"}
            </span>
          </h4>
          <span className="text-[10.5px] text-muted-foreground">
            {isRtl ? "تغییر این مقادیر کل پیشرفت واقعی را به‌روز می‌کند." : "Changes recalculate Actual Progress live."}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {suite.settings.poiScenarios.map((s) => (
            <div key={s.purpose} className="p-2.5 rounded-xl border border-border/50 bg-muted/20 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-xs font-extrabold text-primary">{s.purpose}</span>
                <span className="text-[10px] text-muted-foreground truncate">{isRtl ? s.labelFa : s.labelEn}</span>
              </div>
              <div className="flex items-center gap-1">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={s.progressPct}
                  onBlur={(e) => {
                    const val = Number(e.target.value);
                    if (val !== s.progressPct) handlePoiChange(s.purpose, val);
                  }}
                  className="h-8 rounded-lg bg-background text-center font-mono text-xs font-bold fa-num"
                />
                <span className="text-xs font-bold text-muted-foreground">%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Document Weight Factors & CSV Import */}
      <div className="p-4 rounded-2xl border border-border/60 bg-background space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-foreground">
              {isRtl ? "ضریب وزنی مدارک (Document Weight Factors)" : "Document Weight Factors (WF%)"}
            </h4>
            <p className="text-[11px] text-muted-foreground">
              {isRtl ? "جمع فعلی اوزان:" : "Total Assigned Weight:"}{" "}
              <span className={cn("font-mono font-bold fa-num", Math.abs(totalDocWf - 100) < 0.5 ? "text-emerald-600" : "text-amber-600")}>
                {totalDocWf.toFixed(1)}%
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              ref={wfFileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportDocWfCsv(f);
                e.target.value = "";
              }}
            />
            <Button type="button" size="sm" variant="outline" onClick={() => wfFileRef.current?.click()} className="h-8 px-2.5 rounded-xl text-[11px] font-bold gap-1">
              <DownloadSimple className="size-3.5" />
              <span>{isRtl ? "ایمپورت WF (CSV)" : "Import WF CSV"}</span>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleAutoNormalizeWf} className="h-8 px-2.5 rounded-xl text-[11px] font-bold">
              {isRtl ? "نرمال‌سازی به ۱۰۰٪" : "Auto-Balance 100%"}
            </Button>
          </div>
        </div>
        {vdis.length > 0 && (
          <div className="max-h-56 overflow-y-auto rounded-xl border border-border/50">
            <table className="w-full text-xs">
              <thead className="bg-muted/35 text-muted-foreground sticky top-0">
                <tr>
                  <th className="px-3 py-1.5 text-start font-bold">Doc No.</th>
                  <th className="px-3 py-1.5 text-start font-bold">{isRtl ? "عنوان" : "Title"}</th>
                  <th className="px-3 py-1.5 text-center font-bold w-28">WF%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {vdis.slice(0, 40).map((d) => (
                  <tr key={d.id}>
                    <td dir="ltr" className="px-3 py-1.5 font-mono font-bold text-primary whitespace-nowrap">{d.docNo}</td>
                    <td className="px-3 py-1.5 truncate max-w-[260px]"><bdi>{d.title}</bdi></td>
                    <td className="px-2 py-1">
                      <Input
                        type="number"
                        step="0.1"
                        min={0}
                        max={100}
                        defaultValue={suite.docWeights?.[d.docNo] ?? 0}
                        onBlur={(e) => {
                          const v = Math.max(0, parseFloat(e.target.value) || 0);
                          if (v !== (suite.docWeights?.[d.docNo] ?? 0)) {
                            onSaveSuite({
                              ...suite,
                              docWeights: { ...(suite.docWeights || {}), [d.docNo]: v },
                            });
                          }
                        }}
                        className="h-7 rounded-md text-center font-mono text-[11px] fa-num"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Schedule Import (MSP / Primavera P6 CSV) */}
      <div className="p-4 rounded-2xl border border-border/60 bg-background space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="text-xs sm:text-sm font-bold text-foreground">
            {isRtl
              ? "ایمپورت برنامه زمان‌بندی (خروجی CSV از MSP / Primavera)"
              : "Schedule Import (MSP / Primavera P6 CSV)"}
          </h4>
          <input
            ref={scheduleFileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportScheduleCsv(f);
              e.target.value = "";
            }}
          />
          <Button type="button" size="sm" variant="outline" onClick={() => scheduleFileRef.current?.click()} className="h-8 px-3 rounded-xl text-[11px] font-bold gap-1.5">
            <DownloadSimple className="size-3.5" />
            <span>{isRtl ? "ایمپورت زمان‌بندی (CSV)" : "Import Schedule CSV"}</span>
          </Button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border/50">
          <table className="w-full text-xs">
            <thead className="bg-muted/35 text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-start font-bold">{isRtl ? "فعالیت" : "Activity"}</th>
                <th className="px-3 py-2 text-start font-bold">{isRtl ? "دیسیپلین" : "Disc."}</th>
                <th className="px-3 py-2 text-start font-bold">{isRtl ? "تاریخ برنامه" : "Planned"}</th>
                <th className="px-3 py-2 text-center font-bold">WF%</th>
                <th className="px-3 py-2 text-center font-bold">Plan%</th>
                <th className="px-3 py-2 text-center font-bold">Actual%</th>
                <th className="px-3 py-2 text-center font-bold">Var.</th>
                <th className="px-2 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-muted-foreground">
                    {isRtl
                      ? "ستون‌های فایل CSV: Activity, Discipline, PlannedDate, WF%, Plan%, Actual%"
                      : "CSV columns: Activity, Discipline, PlannedDate, WF%, Plan%, Actual%"}
                  </td>
                </tr>
              ) : (
                activities.map((a) => {
                  const variance = a.actualProgressPct - a.plannedProgressPct;
                  const delayed =
                    variance < -5 || (a.plannedDate && a.plannedDate < todayIso && a.actualProgressPct < 100);
                  return (
                    <tr key={a.id} className={delayed ? "bg-rose-500/[0.04]" : ""}>
                      <td className="px-3 py-2 font-semibold">{a.name}</td>
                      <td className="px-3 py-2 text-muted-foreground">{a.discipline}</td>
                      <td dir="ltr" className="px-3 py-2 font-mono text-[11px]">{a.plannedDate || "—"}</td>
                      <td className="px-3 py-2 text-center fa-num">{a.weightFactor}%</td>
                      <td className="px-3 py-2 text-center fa-num">{a.plannedProgressPct}%</td>
                      <td className="px-3 py-2 text-center font-bold text-primary fa-num">{a.actualProgressPct}%</td>
                      <td className={cn("px-3 py-2 text-center font-bold fa-num", variance < 0 ? "text-rose-600" : "text-emerald-600")}>
                        {variance > 0 ? `+${variance}` : variance}%
                      </td>
                      <td className="px-2 py-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            onRequestDelete({
                              title: a.name,
                              description: a.discipline,
                              onConfirm: () =>
                                onSaveSuite(
                                  { ...suite, scheduleActivities: activities.filter((x) => x.id !== a.id) },
                                  isRtl ? "فعالیت حذف شد." : "Activity deleted."
                                ),
                            })
                          }
                          className="size-7 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Pillar 3 Extra: Resource Calendar & Conflict Detection (> 8h/day) ──
export function DccResourceCalendar({
  suite,
  isRtl,
}: {
  suite: DccSuiteData;
  isRtl: boolean;
}) {
  const { people, dates, map, conflicts } = useMemo(() => {
    const pSet = new Set<string>();
    const dSet = new Set<string>();
    const m = new Map<string, number>();
    for (const t of suite.timesheets) {
      const p = t.personName.trim() || "Unknown";
      const d = t.date || "";
      if (!d) continue;
      pSet.add(p);
      dSet.add(d);
      const k = `${p}|${d}`;
      m.set(k, (m.get(k) || 0) + (t.actualHours || 0));
    }
    const c: { person: string; date: string; hours: number }[] = [];
    m.forEach((hours, k) => {
      if (hours > 8) {
        const [person, date] = k.split("|");
        c.push({ person, date, hours });
      }
    });
    return {
      people: Array.from(pSet).sort(),
      dates: Array.from(dSet).sort().slice(-10),
      map: m,
      conflicts: c,
    };
  }, [suite.timesheets]);

  if (dates.length === 0) return null;

  return (
    <div className="p-3.5 rounded-2xl border border-border/60 bg-background space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <CalendarBlank className="size-4 text-primary" />
          <span>{isRtl ? "تقویم منابع و تشخیص تداخل (> ۸ ساعت/روز)" : "Resource Calendar & Conflict Detection (> 8h/day)"}</span>
        </h4>
        {conflicts.length > 0 ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 text-[10px] font-bold fa-num">
            <WarningCircle className="size-3.5" weight="fill" />
            {conflicts.length} {isRtl ? "تداخل ظرفیت" : "conflict(s)"}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 text-[10px] font-bold">
            <CheckCircle className="size-3.5" weight="fill" />
            {isRtl ? "بدون تداخل" : "No conflicts"}
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead className="bg-muted/35 text-muted-foreground">
            <tr>
              <th className="px-2.5 py-1.5 text-start font-bold whitespace-nowrap">{isRtl ? "نفر" : "Person"}</th>
              {dates.map((d) => (
                <th key={d} dir="ltr" className="px-2 py-1.5 text-center font-mono text-[10px] whitespace-nowrap">
                  {d.slice(5)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {people.map((p) => (
              <tr key={p}>
                <td className="px-2.5 py-1.5 font-semibold whitespace-nowrap">{p}</td>
                {dates.map((d) => {
                  const hrs = map.get(`${p}|${d}`) || 0;
                  const over = hrs > 8;
                  return (
                    <td key={d} className="px-1.5 py-1 text-center">
                      {hrs > 0 ? (
                        <span
                          className={cn(
                            "inline-block min-w-[34px] px-1.5 py-0.5 rounded font-mono font-bold fa-num",
                            over
                              ? "bg-rose-500/15 text-rose-600 border border-rose-500/30"
                              : "bg-primary/10 text-primary"
                          )}
                        >
                          {hrs}h
                        </span>
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Pillar 4: Management Insight (Delay Analysis, Shortage, Report Export) ──
export function DccPmInsightsStrip({
  suite,
  vdis,
  isRtl,
}: {
  suite: DccSuiteData;
  vdis: ProjectVdisItem[];
  isRtl: boolean;
}) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const contractorDelays = suite.workflows.filter(
    (w) => w.ownerParty === "contractor" && w.stage !== "approved" && w.dueDate && w.dueDate < todayIso
  ).length;
  const clientDelays = suite.workflows.filter(
    (w) => w.ownerParty === "client" && w.stage !== "approved" && w.dueDate && w.dueDate < todayIso
  ).length;

  const discShortages = useMemo(() => {
    const m = new Map<string, { plan: number; actual: number }>();
    for (const t of suite.timesheets) {
      const k = t.discipline || "General";
      const cur = m.get(k) || { plan: 0, actual: 0 };
      cur.plan += t.planHours || 0;
      cur.actual += t.actualHours || 0;
      m.set(k, cur);
    }
    return Array.from(m.entries());
  }, [suite.timesheets]);

  const handleExportReport = () => {
    const rows = [
      ["Section", "Metric", "Value"],
      ["Progress", "Total Controlled Docs", String(vdis.length)],
      ["Progress", "Approved Docs", String(vdis.filter((v) => v.status === "approved").length)],
      ["Delays", "Contractor Overdue", String(contractorDelays)],
      ["Delays", "Client Overdue", String(clientDelays)],
      ["Delays", "Active Holds", String(suite.holds.filter((h) => h.status === "hold").length)],
      ["Resources", "Total Plan Hours", String(suite.timesheets.reduce((a, t) => a + t.planHours, 0))],
      ["Resources", "Total Actual Hours", String(suite.timesheets.reduce((a, t) => a + t.actualHours, 0))],
      ["CBS", "Total Budget", String(suite.cbsItems.reduce((a, c) => a + c.budgetAmount, 0))],
      ["CBS", "Total Paid", String(suite.cbsItems.reduce((a, c) => a + c.paidAmount, 0))],
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map((x) => `"${x}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "DCC_Project_Control_Report.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(isRtl ? "گزارش کنترل پروژه خروجی گرفته شد." : "Project Control report exported.");
  };

  return (
    <div className="p-3.5 rounded-2xl border border-border/60 bg-background space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h4 className="text-xs font-bold text-foreground">
          {isRtl ? "گزارش مدیریتی کنترل پروژه (تاخیرات و کمبود نیرو)" : "PM Performance Insight (Delays & Manpower Shortage)"}
        </h4>
        <Button type="button" size="sm" variant="outline" onClick={handleExportReport} className="h-7 px-2.5 rounded-lg text-[10.5px] font-bold gap-1">
          <Export className="size-3.5" />
          <span>{isRtl ? "خروجی گزارش (CSV)" : "Export Report"}</span>
        </Button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25">
          <span className="text-[10px] text-rose-700 dark:text-rose-300 block">{isRtl ? "تاخیر پیمانکار" : "Contractor Delays"}</span>
          <span className="text-lg font-extrabold text-rose-600 fa-num">{contractorDelays}</span>
        </div>
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25">
          <span className="text-[10px] text-amber-700 dark:text-amber-300 block">{isRtl ? "تاخیر کارفرما" : "Client Delays"}</span>
          <span className="text-lg font-extrabold text-amber-600 fa-num">{clientDelays}</span>
        </div>
        <div className="p-2.5 rounded-xl bg-muted/30 border border-border/50 col-span-2">
          <span className="text-[10px] text-muted-foreground block mb-1">{isRtl ? "تراز نیروی دیسیپلین‌ها (Plan vs Actual)" : "Discipline Manpower Balance"}</span>
          {discShortages.length === 0 ? (
            <span className="text-[11px] text-muted-foreground">{isRtl ? "داده‌ای در تایم‌شیت ثبت نشده." : "No timesheet data yet."}</span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {discShortages.map(([disc, v]) => {
                const shortage = v.actual > v.plan;
                return (
                  <span
                    key={disc}
                    className={cn(
                      "px-2 py-0.5 rounded-md text-[10px] font-bold fa-num",
                      shortage ? "bg-rose-500/15 text-rose-600" : "bg-emerald-500/10 text-emerald-700"
                    )}
                  >
                    {disc}: {v.actual}/{v.plan}h {shortage ? "⚠" : ""}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
