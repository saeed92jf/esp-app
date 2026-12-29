// src/modules/projects/components/dcc/DccProgressCbsPanel.tsx
"use client";

import React, { useState, useMemo } from "react";
import {
  ChartLineUp,
  Clock,
  CurrencyDollar,
  Plus,
  Trash as Trash2,
  SlidersHorizontal,
} from "@phosphor-icons/react";
import {
  DccIssueWeightingPanel,
  DccResourceCalendar,
  DccPmInsightsStrip,
} from "./DccProjectControlPanels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { ProjectVdisItem } from "../../types/simplified-projects.types";
import type {
  DccSuiteData,
  DccTimesheetEntry,
  DccCbsItem,
  DccDeleteRequest,
} from "./dcc.types";

interface Props {
  suite: DccSuiteData;
  vdis: ProjectVdisItem[];
  vdisDocOptions: ComboboxOption[];
  isRtl: boolean;
  onSaveSuite: (next: DccSuiteData, msg?: string) => Promise<boolean>;
  onRequestDelete: (req: DccDeleteRequest) => void;
}

export function DccProgressCbsPanel({
  suite,
  vdis,
  vdisDocOptions,
  isRtl,
  onSaveSuite,
  onRequestDelete,
}: Props) {
  const [view, setView] = useState<"setup" | "scurve" | "timesheet" | "cbs">("scurve");

  // Timesheet form
  const [tsDoc, setTsDoc] = useState("");
  const [tsDisc, setTsDisc] = useState("Mechanical");
  const [tsPerson, setTsPerson] = useState("");
  const [tsPlan, setTsPlan] = useState(8);
  const [tsActual, setTsActual] = useState(0);
  const [tsSource, setTsSource] = useState<"workflow" | "standalone">("workflow");

  // CBS form
  const [cbsCode, setCbsCode] = useState("");
  const [cbsTitle, setCbsTitle] = useState("");
  const [cbsWf, setCbsWf] = useState(10);
  const [cbsBudget, setCbsBudget] = useState(0);

  // Compute actual progress from VDIS using POI Scenarios!
  const poiMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of suite.settings.poiScenarios) {
      m.set(s.purpose, s.progressPct);
    }
    return m;
  }, [suite.settings.poiScenarios]);

  const actualDocProgress = useMemo(() => {
    if (vdis.length === 0) return 0;
    const weights = suite.docWeights || {};
    const totalW = vdis.reduce((acc, d) => acc + (Number(weights[d.docNo]) || 0), 0);
    const useWeighted = totalW > 0;
    let earned = 0;
    for (const doc of vdis) {
      const pct =
        doc.status === "approved"
          ? 100
          : doc.status === "submitted" || doc.status === "under_review"
            ? (poiMap.get(doc.purpose) ?? 50)
            : 0;
      const w = useWeighted ? Number(weights[doc.docNo]) || 0 : 1;
      earned += pct * w;
    }
    return Math.round(earned / (useWeighted ? totalW : vdis.length));
  }, [vdis, poiMap, suite.docWeights]);

  // Discipline Breakdown Chart
  const discStats = useMemo(() => {
    const m = new Map<string, { total: number; approved: number }>();
    for (const d of vdis) {
      const k = d.discipline || "General";
      const cur = m.get(k) || { total: 0, approved: 0 };
      cur.total += 1;
      if (d.status === "approved") cur.approved += 1;
      m.set(k, cur);
    }
    return Array.from(m.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [vdis]);

  const maxDisc = Math.max(1, ...discStats.map(([, s]) => s.total));

  // S-Curve SVG points (Plan vs Actual over 6 periods)
  const planPoints = [10, 28, 52, 74, 90, 100];
  const actualPoints = [
    Math.min(100, Math.round(actualDocProgress * 0.2)),
    Math.min(100, Math.round(actualDocProgress * 0.45)),
    Math.min(100, Math.round(actualDocProgress * 0.72)),
    actualDocProgress,
  ];
  const toSvg = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x = 40 + i * 68;
        const y = 135 - (v / 100) * 115;
        return `${x},${y}`;
      })
      .join(" ");

  const planTotalHrs = suite.timesheets.reduce((a, t) => a + (t.planHours || 0), 0);
  const actualTotalHrs = suite.timesheets.reduce((a, t) => a + (t.actualHours || 0), 0);
  const cbsBudgetTotal = suite.cbsItems.reduce((a, c) => a + (c.budgetAmount || 0), 0);
  const cbsEarnedTotal = suite.cbsItems.reduce(
    (a, c) => a + ((c.budgetAmount || 0) * (c.progressPct || 0)) / 100,
    0
  );
  const cbsPaidTotal = suite.cbsItems.reduce((a, c) => a + (c.paidAmount || 0), 0);

  const handleAddTs = async () => {
    if (!tsPerson.trim()) {
      toast.error(isRtl ? "نام نفر الزامی است." : "Person name is required.");
      return;
    }
    const entry: DccTimesheetEntry = {
      id: `ts_${Date.now()}`,
      docNo: tsDoc || undefined,
      discipline: tsDisc,
      personName: tsPerson.trim(),
      planHours: Math.max(0, tsPlan || 0),
      actualHours: Math.max(0, tsActual || 0),
      date: new Date().toISOString().slice(0, 10),
      source: tsSource,
    };
    const ok = await onSaveSuite(
      { ...suite, timesheets: [entry, ...suite.timesheets] },
      isRtl ? "تایم‌شیت ثبت شد." : "Timesheet logged."
    );
    if (ok) {
      setTsPerson("");
      setTsActual(0);
    }
  };

  const handleAddCbs = async () => {
    if (!cbsCode.trim() || !cbsTitle.trim()) {
      toast.error(isRtl ? "کد و عنوان CBS الزامی است." : "CBS code & title required.");
      return;
    }
    const item: DccCbsItem = {
      id: `cbs_${Date.now()}`,
      code: cbsCode.trim(),
      title: cbsTitle.trim(),
      weightFactor: Math.max(0, cbsWf || 0),
      budgetAmount: Math.max(0, cbsBudget || 0),
      invoicedAmount: 0,
      paidAmount: 0,
      progressPct: actualDocProgress,
    };
    const ok = await onSaveSuite(
      { ...suite, cbsItems: [...suite.cbsItems, item] },
      isRtl ? "ردیف CBS اضافه شد." : "CBS item added."
    );
    if (ok) {
      setCbsCode("");
      setCbsTitle("");
      setCbsBudget(0);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 flex-wrap">
        <Button type="button" size="sm" variant={view === "setup" ? "default" : "outline"} onClick={() => setView("setup")} className="h-8 rounded-xl text-xs font-bold gap-1.5">
          <SlidersHorizontal className="size-3.5" />
          <span>{isRtl ? "۱. وزن‌دهی و زمان‌بندی" : "1. POI / WF / Schedule"}</span>
        </Button>
        <Button type="button" size="sm" variant={view === "scurve" ? "default" : "outline"} onClick={() => setView("scurve")} className="h-8 rounded-xl text-xs font-bold gap-1.5">
          <ChartLineUp className="size-3.5" />
          <span>{isRtl ? "۲. پیشرفت و S-Curve" : "2. Progress & S-Curve"}</span>
        </Button>
        <Button type="button" size="sm" variant={view === "timesheet" ? "default" : "outline"} onClick={() => setView("timesheet")} className="h-8 rounded-xl text-xs font-bold gap-1.5">
          <Clock className="size-3.5" />
          <span>{isRtl ? "۳. منابع و تایم‌شیت" : "3. Resources & Timesheets"}</span>
        </Button>
        <Button type="button" size="sm" variant={view === "cbs" ? "default" : "outline"} onClick={() => setView("cbs")} className="h-8 rounded-xl text-xs font-bold gap-1.5">
          <CurrencyDollar className="size-3.5" />
          <span>{isRtl ? "۴. CBS و صورت‌وضعیت" : "4. CBS & Payments"}</span>
        </Button>
      </div>

      {/* PM Performance Insights Strip (always visible in Project Control tab) */}
      <DccPmInsightsStrip suite={suite} vdis={vdis} isRtl={isRtl} />

      {view === "setup" && (
        <DccIssueWeightingPanel
          suite={suite}
          vdis={vdis}
          isRtl={isRtl}
          onSaveSuite={onSaveSuite}
          onRequestDelete={onRequestDelete}
        />
      )}

      {view === "scurve" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* S-Curve */}
          <div className="lg:col-span-7 p-4 rounded-2xl border border-border/60 bg-background space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs sm:text-sm font-bold text-foreground">
                {isRtl ? "منحنی S-Curve (برنامه در برابر واقعی)" : "Project S-Curve (Plan vs Actual)"}
              </h4>
              <span className="text-xs font-extrabold text-primary fa-num">
                Actual: {actualDocProgress}%
              </span>
            </div>
            <svg viewBox="0 0 420 165" className="w-full h-44">
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = 135 - (tick / 100) * 115;
                return (
                  <g key={tick}>
                    <line x1="35" y1={y} x2="395" y2={y} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
                    <text x="28" y={y + 3} fontSize="9" textAnchor="end" fill="currentColor" opacity="0.55">
                      {tick}%
                    </text>
                  </g>
                );
              })}
              {["M1", "M2", "M3", "M4", "M5", "M6"].map((m, i) => (
                <text key={m} x={40 + i * 68} y="152" fontSize="9" textAnchor="middle" fill="currentColor" opacity="0.6">
                  {m}
                </text>
              ))}
              <polyline fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="5 4" points={toSvg(planPoints)} />
              <polyline fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" points={toSvg(actualPoints)} />
              {actualPoints.map((v, i) => (
                <circle key={i} cx={40 + i * 68} cy={135 - (v / 100) * 115} r="4" fill="#2563eb" />
              ))}
            </svg>
            <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><span className="w-4 h-0.5 bg-slate-400 inline-block" /> Plan</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-4 h-0.5 bg-blue-600 inline-block" /> Actual (POI-weighted)</span>
            </div>
          </div>

          {/* Discipline Bar Chart */}
          <div className="lg:col-span-5 p-4 rounded-2xl border border-border/60 bg-background space-y-3">
            <h4 className="text-xs sm:text-sm font-bold text-foreground">
              {isRtl ? "تعداد مدارک به تفکیک دیسیپلین" : "Documents by Discipline"}
            </h4>
            {discStats.length === 0 ? (
              <p className="text-xs text-muted-foreground py-8 text-center">No documents yet.</p>
            ) : (
              <div className="space-y-2.5">
                {discStats.map(([disc, s]) => (
                  <div key={disc} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground">{disc}</span>
                      <span className="font-mono text-[11px] text-muted-foreground fa-num">
                        {s.approved}/{s.total} approved
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden flex">
                      <div className="h-full bg-emerald-500" style={{ width: `${(s.approved / maxDisc) * 100}%` }} />
                      <div className="h-full bg-blue-500/45" style={{ width: `${((s.total - s.approved) / maxDisc) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {view === "timesheet" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl border border-border/60 bg-background">
              <span className="text-[11px] text-muted-foreground block">{isRtl ? "نفر-ساعت برنامه‌ای" : "Plan Hours"}</span>
              <span className="text-xl font-extrabold fa-num">{planTotalHrs} h</span>
            </div>
            <div className="p-3 rounded-2xl border border-border/60 bg-background">
              <span className="text-[11px] text-muted-foreground block">{isRtl ? "نفر-ساعت واقعی" : "Actual Hours"}</span>
              <span className="text-xl font-extrabold text-primary fa-num">{actualTotalHrs} h</span>
            </div>
            <div className="p-3 rounded-2xl border border-border/60 bg-background col-span-2 sm:col-span-1">
              <span className="text-[11px] text-muted-foreground block">{isRtl ? "انحراف" : "Variance"}</span>
              <span className={cn("text-xl font-extrabold fa-num", actualTotalHrs > planTotalHrs ? "text-rose-600" : "text-emerald-600")}>
                {planTotalHrs - actualTotalHrs} h
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Doc No.</span>
              <Combobox options={vdisDocOptions} value={tsDoc} onChange={(v) => setTsDoc(v || "")} placeholder="Link doc..." className="h-9 rounded-xl bg-background font-mono text-xs" allowClear creatable />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "دیسیپلین" : "Disc."}</span>
              <Combobox options={[{ value: "Mechanical", label: "Mechanical" }, { value: "Process", label: "Process" }, { value: "Piping", label: "Piping" }, { value: "QC", label: "QC" }, { value: "Planning", label: "Planning" }, { value: "DCC", label: "DCC" }]} value={tsDisc} onChange={(v) => setTsDisc(v || "Mechanical")} className="h-9 rounded-xl bg-background text-xs" creatable />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "نام نفر *" : "Person *"}</span>
              <Input value={tsPerson} onChange={(e) => setTsPerson(e.target.value)} placeholder="Engineer name..." className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "محل ثبت" : "Source"}</span>
              <Combobox options={[{ value: "workflow", label: isRtl ? "داخل گردش کار" : "In Workflow" }, { value: "standalone", label: isRtl ? "مستقل" : "Standalone" }]} value={tsSource} onChange={(v) => setTsSource((v as "workflow" | "standalone") || "workflow")} className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-1 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Plan</span>
              <Input type="number" min={0} value={tsPlan} onChange={(e) => setTsPlan(Number(e.target.value) || 0)} className="h-9 rounded-xl bg-background text-center fa-num text-xs" />
            </div>
            <div className="sm:col-span-1 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Act.</span>
              <Input type="number" min={0} value={tsActual} onChange={(e) => setTsActual(Number(e.target.value) || 0)} className="h-9 rounded-xl bg-background text-center fa-num text-xs" />
            </div>
            <div className="sm:col-span-2">
              <Button type="button" onClick={handleAddTs} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
                <Plus className="size-4" />
                <span>{isRtl ? "ثبت" : "Log"}</span>
              </Button>
            </div>
          </div>

          <DccResourceCalendar suite={suite} isRtl={isRtl} />

          <div className="p-3.5 rounded-2xl border border-border/60 bg-background space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-foreground">
                {isRtl ? "هیستوگرام منابع انسانی (Resource Planning)" : "Resource Planning Histogram"}
              </h4>
              <div className="flex items-center gap-3 text-[10px] font-bold">
                <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-slate-300 dark:bg-slate-600" />Plan</span>
                <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-primary" />Actual</span>
              </div>
            </div>
            {suite.timesheets.length === 0 ? (
              <p className="text-[11px] text-muted-foreground py-3 text-center">
                {isRtl ? "با ثبت تایم‌شیت، نمودار بار کاری نفرات به‌صورت خودکار رسم می‌شود." : "Log timesheets to visualize per-person workload allocation."}
              </p>
            ) : (() => {
              const byPerson = new Map<string, { plan: number; actual: number }>();
              for (const t of suite.timesheets) {
                const k = t.personName.trim() || "Unknown";
                const cur = byPerson.get(k) || { plan: 0, actual: 0 };
                cur.plan += t.planHours || 0;
                cur.actual += t.actualHours || 0;
                byPerson.set(k, cur);
              }
              const entries = Array.from(byPerson.entries()).sort((a, b) => Math.max(b[1].plan, b[1].actual) - Math.max(a[1].plan, a[1].actual));
              const maxH = Math.max(1, ...entries.map(([, v]) => Math.max(v.plan, v.actual)));
              return (
                <div className="space-y-2.5">
                  {entries.map(([person, v]) => {
                    const isOver = v.plan > 0 && v.actual > v.plan;
                    const pct = v.plan > 0 ? Math.round((v.actual / v.plan) * 100) : 0;
                    return (
                      <div key={person} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-foreground flex items-center gap-1.5">
                            {person}
                            {isOver && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 text-[9px] font-bold">
                                {isRtl ? "اضافه‌بار" : "Over"}
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-muted-foreground fa-num">
                            {v.actual}h / {v.plan}h {v.plan > 0 ? `(${pct}%)` : ""}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-slate-300 dark:bg-slate-600 rounded-full" style={{ width: `${(v.plan / maxH) * 100}%` }} />
                          </div>
                          <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                            <div className={cn("h-full rounded-full", isOver ? "bg-rose-500" : "bg-primary")} style={{ width: `${(v.actual / maxH) * 100}%` }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-start font-bold">{isRtl ? "نفر" : "Person"}</th>
                  <th className="px-3 py-2 text-start font-bold">Doc</th>
                  <th className="px-3 py-2 text-center font-bold">Plan</th>
                  <th className="px-3 py-2 text-center font-bold">Actual</th>
                  <th className="px-3 py-2 text-start font-bold">Date</th>
                  <th className="px-2 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 bg-background">
                {suite.timesheets.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No timesheet entries yet.</td></tr>
                ) : suite.timesheets.map((t) => (
                  <tr key={t.id}>
                    <td className="px-3 py-2 font-semibold">{t.personName}</td>
                    <td className="px-3 py-2 font-mono text-primary" dir="ltr">{t.docNo || "—"}</td>
                    <td className="px-3 py-2 text-center fa-num">{t.planHours}h</td>
                    <td className="px-3 py-2 text-center font-bold fa-num">{t.actualHours}h</td>
                    <td className="px-3 py-2 font-mono text-muted-foreground">{t.date}</td>
                    <td className="px-2 py-2"><Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: t.personName, description: `${t.docNo || t.discipline} (${t.date})`, onConfirm: () => onSaveSuite({ ...suite, timesheets: suite.timesheets.filter((x) => x.id !== t.id) }, isRtl ? "رکورد تایم‌شیت حذف شد." : "Timesheet entry deleted.") })} className="size-7 text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === "cbs" && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl border border-border/60 bg-background">
              <span className="text-[11px] text-muted-foreground block">{isRtl ? "بودجه کل CBS" : "Total CBS Budget"}</span>
              <span className="text-lg font-extrabold fa-num">{cbsBudgetTotal.toLocaleString()}</span>
            </div>
            <div className="p-3 rounded-2xl border border-primary/25 bg-primary/5">
              <span className="text-[11px] text-primary block">{isRtl ? "ارزش کسب‌شده (EV)" : "Earned Value"}</span>
              <span className="text-lg font-extrabold text-primary fa-num">{Math.round(cbsEarnedTotal).toLocaleString()}</span>
            </div>
            <div className="p-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/5">
              <span className="text-[11px] text-emerald-700 dark:text-emerald-300 block">{isRtl ? "پرداخت‌شده" : "Paid Amount"}</span>
              <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 fa-num">{cbsPaidTotal.toLocaleString()}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">CBS Code *</span>
              <Input dir="ltr" value={cbsCode} onChange={(e) => setCbsCode(e.target.value)} placeholder="CBS-01" className="h-9 rounded-xl bg-background font-mono text-xs" />
            </div>
            <div className="sm:col-span-4 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "عنوان *" : "Title *"}</span>
              <Input value={cbsTitle} onChange={(e) => setCbsTitle(e.target.value)} placeholder="Engineering & Drawings" className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">WF %</span>
              <Input type="number" min={0} max={100} value={cbsWf} onChange={(e) => setCbsWf(Number(e.target.value) || 0)} className="h-9 rounded-xl bg-background text-center fa-num text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Budget</span>
              <Input type="number" min={0} value={cbsBudget} onChange={(e) => setCbsBudget(Number(e.target.value) || 0)} className="h-9 rounded-xl bg-background text-center fa-num text-xs" />
            </div>
            <div className="sm:col-span-2">
              <Button type="button" onClick={handleAddCbs} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
                <Plus className="size-4" />
                <span>{isRtl ? "افزودن" : "Add CBS"}</span>
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-start font-bold">Code</th>
                  <th className="px-3 py-2 text-start font-bold">{isRtl ? "عنوان" : "Title"}</th>
                  <th className="px-3 py-2 text-center font-bold">WF%</th>
                  <th className="px-3 py-2 text-end font-bold">Budget</th>
                  <th className="px-3 py-2 text-center font-bold">Progress</th>
                  <th className="px-3 py-2 text-end font-bold">Earned</th>
                  <th className="px-3 py-2 text-start font-bold">{isRtl ? "وضعیت پرداخت" : "Payment Status"}</th>
                  <th className="px-2 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 bg-background">
                {suite.cbsItems.length === 0 ? (
                  <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">No CBS items defined yet.</td></tr>
                ) : suite.cbsItems.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 font-mono font-bold text-primary" dir="ltr">{c.code}</td>
                    <td className="px-3 py-2 font-semibold">{c.title}</td>
                    <td className="px-3 py-2 text-center fa-num">{c.weightFactor}%</td>
                    <td className="px-3 py-2 text-end font-mono">{c.budgetAmount.toLocaleString()}</td>
                    <td className="px-3 py-2 text-center font-bold text-primary fa-num">{c.progressPct}%</td>
                    <td className="px-3 py-2 text-end font-mono font-bold text-emerald-600">{Math.round((c.budgetAmount * c.progressPct) / 100).toLocaleString()}</td>
                    <td className="px-3 py-2 min-w-[140px]">
                      <Combobox
                        options={[
                          { value: "not_invoiced", label: isRtl ? "بدون صورت‌وضعیت" : "Not Invoiced" },
                          { value: "invoiced", label: isRtl ? "صادرشده" : "Invoiced" },
                          { value: "approved", label: isRtl ? "تایید پرداخت" : "Approved" },
                          { value: "paid", label: isRtl ? "پرداخت‌شده" : "Paid" },
                        ]}
                        value={c.paymentStatus || "not_invoiced"}
                        onChange={(v) => {
                          if (!v) return;
                          const earned = Math.round((c.budgetAmount * c.progressPct) / 100);
                          onSaveSuite({
                            ...suite,
                            cbsItems: suite.cbsItems.map((x) =>
                              x.id === c.id
                                ? {
                                    ...x,
                                    paymentStatus: v as DccCbsItem["paymentStatus"],
                                    paidAmount: v === "paid" ? (x.paidAmount || earned) : x.paidAmount,
                                  }
                                : x
                            ),
                          });
                        }}
                        showSearch={false}
                        allowClear={false}
                        className="h-7 rounded-lg text-[11px]"
                      />
                    </td>
                    <td className="px-2 py-2"><Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: c.code, description: c.title, onConfirm: () => onSaveSuite({ ...suite, cbsItems: suite.cbsItems.filter((x) => x.id !== c.id) }, isRtl ? "ردیف CBS حذف شد." : "CBS item deleted.") })} className="size-7 text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
