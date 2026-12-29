// src/modules/projects/components/dcc/DccReportsDashboard.tsx
"use client";

import React, { useMemo, useState } from "react";
import {
  Export,
  Clock,
  CheckCircle,
  WarningCircle,
  FileText,
  NotePencil,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  ProjectVdisItem,
  ProjectDccDocument,
} from "../../types/simplified-projects.types";
import type {
  DccSuiteData,
  DccPhaseProgress,
  DccNarrativeReport,
} from "./dcc.types";

interface Props {
  espNumber: string;
  vdis: ProjectVdisItem[];
  dccDocs: ProjectDccDocument[];
  suite: DccSuiteData;
  isRtl: boolean;
  onSaveSuite: (next: DccSuiteData, msg?: string) => Promise<boolean>;
}

function downloadCsv(filename: string, rows: string[][]) {
  const esc = (s: string) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const csv = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Compute days between two YYYY-MM-DD dates (positive = overdue)
function daysOverdueFrom(baseDateStr: string | undefined, slaDays: number): { respondBy: string; delayDays: number } | null {
  if (!baseDateStr) return null;
  const base = new Date(`${baseDateStr}T00:00:00`);
  if (Number.isNaN(base.getTime())) return null;
  const respond = new Date(base);
  respond.setDate(respond.getDate() + slaDays);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const delayDays = Math.round((today.getTime() - respond.getTime()) / (1000 * 60 * 60 * 24));
  return {
    respondBy: respond.toISOString().slice(0, 10),
    delayDays,
  };
}

export function DccReportsDashboard({
  espNumber,
  vdis,
  dccDocs,
  suite,
  isRtl,
  onSaveSuite,
}: Props) {
  const [delayTab, setDelayTab] = useState<"client" | "esp">("client");
  const [narrativeDraft, setNarrativeDraft] = useState<DccNarrativeReport>(suite.narrative);
  const [showNarrative, setShowNarrative] = useState(false);

  const clientSla = suite.settings.clientSlaDays || 14;
  const espSla = suite.settings.contractorSlaDays || 14;

  // ── 1. Exact Euroslot Pars DCC Code Classification (NC/AC/CM/ISU/RE/Pending) ──
  const codeStats = useMemo(() => {
    let nc = 0; // Approved (Code 1)
    let ac = 0; // Approved w/ Comment (Code 2)
    let cm = 0; // Commented (Code 3)
    let isu = 0; // Issued for Review (waiting on client)
    let re = 0; // Rejected (Code 4)
    let pending = 0;

    for (const doc of vdis) {
      const latestRev = doc.revisions?.[0];
      if (doc.status === "approved") {
        if (latestRev?.status === "code2_comments") ac++;
        else nc++;
      } else if (doc.status === "rejected") {
        re++;
      } else if (doc.status === "under_review") {
        if (latestRev?.status === "code3_commented") cm++;
        else isu++;
      } else if (doc.status === "submitted") {
        isu++;
      } else {
        pending++;
      }
    }
    return { nc, ac, cm, isu, re, pending };
  }, [vdis]);

  // Live Engineering actual % from real VDIS using Euroslot Pars codes (NC=100, AC=90, CM=60, ISU=60, RE=0)
  const engActualPct = useMemo(() => {
    if (vdis.length === 0) return 0;
    const sum =
      codeStats.nc * 100 +
      codeStats.ac * 90 +
      codeStats.cm * 60 +
      codeStats.isu * 60;
    return Math.round(sum / vdis.length);
  }, [vdis.length, codeStats]);

  // ── 2. Overall 6-Phase Weighted Progress (Monthly Report-10.pdf format) ──
  const phases: DccPhaseProgress[] = useMemo(
    () =>
      (suite.overallPhases || []).map((p) =>
        p.key === "engineering" && vdis.length > 0 && p.actualPct === 0
          ? { ...p, actualPct: engActualPct }
          : p
      ),
    [suite.overallPhases, vdis.length, engActualPct]
  );

  const overallPlanPct = useMemo(
    () =>
      Math.round(
        phases.reduce((acc, p) => acc + (p.weightPct * p.planPct) / 100, 0) * 10
      ) / 10,
    [phases]
  );
  const overallActualPct = useMemo(
    () =>
      Math.round(
        phases.reduce((acc, p) => acc + (p.weightPct * p.actualPct) / 100, 0) * 10
      ) / 10,
    [phases]
  );
  const variancePct = Math.round((overallActualPct - overallPlanPct) * 10) / 10;

  // ── 3. Real Euroslot Pars Delay Tables (formula.docx: Issue/Reply Date + SLA -> Delay Days) ──
  const { clientDelayRows, espDelayRows } = useMemo(() => {
    const cRows: {
      docNo: string;
      tagNo: string;
      title: string;
      rev: string;
      transNo: string;
      baseDate: string;
      respondBy: string;
      delayDays: number;
      code: string;
    }[] = [];
    const eRows: typeof cRows = [];

    for (const doc of vdis) {
      if (doc.status === "approved") continue;
      const latestRev = doc.revisions?.[0];
      const linkedTr = dccDocs.find(
        (d) =>
          d.docRef &&
          d.docRef.trim().toLowerCase().includes(doc.docNo.trim().toLowerCase())
      );

      // Client Delay: Issued (ISU) waiting on client reply
      if (doc.status === "submitted" || (doc.status === "under_review" && latestRev?.status !== "code3_commented")) {
        const baseDate = latestRev?.sentDate || linkedTr?.date;
        const calc = daysOverdueFrom(baseDate, clientSla);
        if (calc && calc.delayDays > 0) {
          cRows.push({
            docNo: doc.docNo,
            tagNo: doc.tagNo || "ALL",
            title: doc.title,
            rev: doc.rev,
            transNo: latestRev?.transmittalNo || linkedTr?.transmittalNo || "—",
            baseDate: baseDate || "—",
            respondBy: calc.respondBy,
            delayDays: calc.delayDays,
            code: "ISU",
          });
        }
      }

      // ESP Delay: Commented (CM) / Rejected (RE) waiting on ESP resubmittal
      if (doc.status === "rejected" || latestRev?.status === "code3_commented") {
        const baseDate = latestRev?.receivedDate || latestRev?.sentDate || linkedTr?.date;
        const calc = daysOverdueFrom(baseDate, espSla);
        if (calc && calc.delayDays > 0) {
          eRows.push({
            docNo: doc.docNo,
            tagNo: doc.tagNo || "ALL",
            title: doc.title,
            rev: doc.rev,
            transNo: latestRev?.transmittalNo || linkedTr?.transmittalNo || "—",
            baseDate: baseDate || "—",
            respondBy: calc.respondBy,
            delayDays: calc.delayDays,
            code: doc.status === "rejected" ? "RE" : "CM",
          });
        }
      }
    }

    // Also include workflow overdue entries if VDIS has no explicit dates
    const todayIso = new Date().toISOString().slice(0, 10);
    for (const w of suite.workflows) {
      if (w.stage === "approved" || !w.dueDate || w.dueDate >= todayIso) continue;
      const calc = daysOverdueFrom(w.dueDate, 0);
      if (!calc || calc.delayDays <= 0) continue;
      const targetArr = w.ownerParty === "client" ? cRows : eRows;
      if (targetArr.some((r) => r.docNo.toLowerCase() === w.docNo.toLowerCase())) continue;
      targetArr.push({
        docNo: w.docNo,
        tagNo: "WF",
        title: w.notes || w.assignedRole,
        rev: "—",
        transNo: "Workflow",
        baseDate: w.dueDate,
        respondBy: w.dueDate,
        delayDays: calc.delayDays,
        code: w.ownerParty === "client" ? "ISU" : "CM",
      });
    }

    cRows.sort((a, b) => b.delayDays - a.delayDays);
    eRows.sort((a, b) => b.delayDays - a.delayDays);
    return { clientDelayRows: cRows, espDelayRows: eRows };
  }, [vdis, dccDocs, suite.workflows, clientSla, espSla]);

  // ── 4. Visual Donut Chart for DCC Status Codes ──
  const donutSegments = [
    { key: "NC", label: isRtl ? "تایید نهایی (NC)" : "NC Approved", value: codeStats.nc, color: "#10b981" },
    { key: "AC", label: isRtl ? "تایید با کامنت (AC)" : "AC Minor", value: codeStats.ac, color: "#14b8a6" },
    { key: "CM", label: isRtl ? "کامنت‌شده (CM)" : "CM Commented", value: codeStats.cm, color: "#f59e0b" },
    { key: "ISU", label: isRtl ? "ارسال‌شده (ISU)" : "ISU Issued", value: codeStats.isu, color: "#0ea5e9" },
    { key: "RE", label: isRtl ? "مردود (RE)" : "RE Rejected", value: codeStats.re, color: "#ef4444" },
    { key: "P", label: isRtl ? "شروع‌نشده" : "Pending", value: codeStats.pending, color: "#94a3b8" },
  ];
  const donutTotal = Math.max(1, vdis.length);
  const r = 46;
  const circ = 2 * Math.PI * r;
  let accum = 0;

  // ── 5. S-Curve Points (Monthly style) ──
  const planCurve = [0, 12, 26, 42, 58, 74, 88, 100];
  const actCurve = [
    0,
    Math.round(overallActualPct * 0.25),
    Math.round(overallActualPct * 0.55),
    Math.round(overallActualPct * 0.8),
    overallActualPct,
  ];
  const pt = (val: number, idx: number, total: number) => ({
    x: 44 + (idx * 380) / (total - 1),
    y: 155 - (val / 100) * 130,
  });
  const planPoly = planCurve.map((v, i) => `${pt(v, i, planCurve.length).x},${pt(v, i, planCurve.length).y}`).join(" ");
  const actPoly = actCurve.map((v, i) => `${pt(v, i, planCurve.length).x},${pt(v, i, planCurve.length).y}`).join(" ");
  const actArea = `${pt(0, 0, planCurve.length).x},155 ${actPoly} ${pt(actCurve[actCurve.length - 1], actCurve.length - 1, planCurve.length).x},155`;

  const handleUpdatePhase = async (key: string, field: "planPct" | "actualPct", val: number) => {
    const clamped = Math.max(0, Math.min(100, Number(val) || 0));
    const next = phases.map((p) => (p.key === key ? { ...p, [field]: clamped } : p));
    await onSaveSuite({ ...suite, overallPhases: next });
  };

  const handleSaveNarrative = async () => {
    await onSaveSuite(
      { ...suite, narrative: narrativeDraft },
      isRtl ? "گزارش متنی ماهانه ذخیره شد." : "Monthly narrative report saved."
    );
  };

  const exportFullReport = () => {
    const rows: string[][] = [
      ["Section", "Item", "Weight / Code", "Plan / Date", "Actual / Delay"],
      ...phases.map((p) => ["Overall Progress", p.labelEn, `${p.weightPct}%`, `${p.planPct}%`, `${p.actualPct}%`]),
      ["Overall Total", "Weighted Total", "100%", `${overallPlanPct}%`, `${overallActualPct}%`],
      ...clientDelayRows.map((d) => ["Client Delay (CDR)", d.docNo, d.code, d.respondBy, `${d.delayDays} days`]),
      ...espDelayRows.map((d) => ["ESP Delay (DET)", d.docNo, d.code, d.respondBy, `${d.delayDays} days`]),
    ];
    downloadCsv(`${espNumber}_Monthly_Progress_Report.csv`, rows);
    toast.success(isRtl ? "خروجی گزارش ماهانه آماده شد." : "Monthly report CSV exported.");
  };

  const activeDelayRows = delayTab === "client" ? clientDelayRows : espDelayRows;

  return (
    <div className="space-y-4">
      {/* ── Top Executive Banner (Ring + 4 Live Counters + Export) ── */}
      <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-gradient-to-br from-primary/[0.04] via-background to-emerald-500/[0.04] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Overall Ring Gauge */}
          <div className="relative size-24 shrink-0">
            <svg viewBox="0 0 110 110" className="size-full -rotate-90">
              <circle cx="55" cy="55" r="46" fill="none" stroke="currentColor" strokeWidth="10" className="text-muted/60" />
              <circle
                cx="55"
                cy="55"
                r="46"
                fill="none"
                stroke="#10b981"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${(overallActualPct / 100) * circ} ${circ}`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-extrabold fa-num text-foreground leading-none">{overallActualPct}%</span>
              <span className="text-[9.5px] font-bold text-muted-foreground mt-0.5">{isRtl ? "واقعی" : "Actual"}</span>
            </div>
          </div>

          <div className="space-y-1 text-start">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-extrabold text-foreground">
                {isRtl ? "گزارش جامع پیشرفت و کنترل پروژه" : "Monthly Progress & Control Report"}
              </h3>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10.5px] font-bold fa-num",
                  variancePct >= 0
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                )}
              >
                {variancePct >= 0 ? `+${variancePct}%` : `${variancePct}%`} vs Plan ({overallPlanPct}%)
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {isRtl
                ? `بر اساس فرمت گزارش‌دهی ماهانه یورواسلات پارس (کدهای NC / AC / CM / ISU / RE و محاسبه تاخیر SLA ${clientSla} روزه)`
                : `Formatted to Euroslot Pars Monthly Report standard (NC / AC / CM / ISU / RE codes & ${clientSla}d SLA delay formula).`}
            </p>
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <Button type="button" size="sm" onClick={exportFullReport} className="h-8 px-3 rounded-xl text-xs font-bold gap-1.5">
                <Export className="size-3.5" />
                <span>{isRtl ? "خروجی گزارش (CSV)" : "Export Monthly Report"}</span>
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setShowNarrative((v) => !v)} className="h-8 px-3 rounded-xl text-xs font-bold gap-1.5">
                <NotePencil className="size-3.5" />
                <span>{isRtl ? "گزارش متنی ماهانه" : "Narrative Report"}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* 4 Compact Status KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
          <div className="px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-center">
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 block">NC / AC</span>
            <span className="text-lg font-extrabold text-emerald-600 fa-num">{codeStats.nc + codeStats.ac}</span>
          </div>
          <div className="px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-center">
            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 block">CM</span>
            <span className="text-lg font-extrabold text-amber-600 fa-num">{codeStats.cm}</span>
          </div>
          <div className="px-3 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-center">
            <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 block">{isRtl ? "تاخیر کارفرما" : "Client Delay"}</span>
            <span className="text-lg font-extrabold text-rose-600 fa-num">{clientDelayRows.length}</span>
          </div>
          <div className="px-3 py-2.5 rounded-xl bg-orange-500/10 border border-orange-500/25 text-center">
            <span className="text-[10px] font-bold text-orange-700 dark:text-orange-300 block">{isRtl ? "تاخیر ESP" : "ESP Delay"}</span>
            <span className="text-lg font-extrabold text-orange-600 fa-num">{espDelayRows.length}</span>
          </div>
        </div>
      </div>

      {/* Optional Narrative Report Box (Page 2 of Monthly Report-10.pdf) */}
      {showNarrative && (
        <div className="p-4 rounded-2xl border border-border/60 bg-background space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-1.5">
              <FileText className="size-4 text-primary" />
              <span>{isRtl ? "گزارش تشریحی ماهانه (Narrative Report)" : "Monthly Narrative Report"}</span>
            </h4>
            <Button type="button" size="sm" onClick={handleSaveNarrative} className="h-8 px-3 rounded-xl text-xs font-bold">
              {isRtl ? "ذخیره گزارش متنی" : "Save Narrative"}
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "۱. اقدامات اصلی این ماه" : "1. Major Activities This Month"}</span>
              <Input value={narrativeDraft.thisMonth} onChange={(e) => setNarrativeDraft((p) => ({ ...p, thisMonth: e.target.value }))} placeholder="Engineering in progress, POs issued..." className="h-9 rounded-xl text-xs" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "۲. برنامه ماه آینده" : "2. Major Activities Next Month"}</span>
              <Input value={narrativeDraft.nextMonth} onChange={(e) => setNarrativeDraft((p) => ({ ...p, nextMonth: e.target.value }))} placeholder="Continue fabrication & IFA approvals..." className="h-9 rounded-xl text-xs" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "۳. مشکلات و اثر روی زمان‌بندی" : "3. Problems & Schedule Impact"}</span>
              <Input value={narrativeDraft.problemsAndImpact} onChange={(e) => setNarrativeDraft((p) => ({ ...p, problemsAndImpact: e.target.value }))} placeholder="Pending client comments or raw material..." className="h-9 rounded-xl text-xs" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "۴. اطلاعات فوری مورد نیاز از کارفرما" : "4. Urgent Info / Approvals Needed from Client"}</span>
              <Input value={narrativeDraft.urgentClientInfo} onChange={(e) => setNarrativeDraft((p) => ({ ...p, urgentClientInfo: e.target.value }))} placeholder="Urgent return of GA drawings..." className="h-9 rounded-xl text-xs" />
            </div>
          </div>
        </div>
      )}

      {/* ── Row 2: Graphic S-Curve + DCC Status Donut ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Big Clean S-Curve */}
        <div className="lg:col-span-7 p-4 rounded-2xl border border-border/60 bg-background space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h4 className="text-xs sm:text-sm font-bold text-foreground">
              {isRtl ? "منحنی S پیشرفت کلی (برنامه در برابر واقعی)" : "Overall S-Curve (Plan vs Actual)"}
            </h4>
            <div className="flex items-center gap-3 text-[10.5px] font-bold">
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-slate-400 inline-block" />Plan ({overallPlanPct}%)</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-emerald-500 inline-block" />Actual ({overallActualPct}%)</span>
            </div>
          </div>
          <svg viewBox="0 0 460 185" className="w-full h-52 overflow-visible">
            {[0, 25, 50, 75, 100].map((v) => {
              const y = 155 - (v / 100) * 130;
              return (
                <g key={v}>
                  <line x1="44" x2="424" y1={y} y2={y} stroke="currentColor" strokeDasharray="3 3" className="text-border" />
                  <text x="36" y={y + 4} textAnchor="end" className="fill-muted-foreground text-[9.5px] font-mono">
                    {v}%
                  </text>
                </g>
              );
            })}
            <polygon points={actArea} fill="#10b981" fillOpacity="0.12" />
            <polyline points={planPoly} fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="5 4" />
            <polyline points={actPoly} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {actCurve.map((v, i) => {
              const p = pt(v, i, planCurve.length);
              return <circle key={i} cx={p.x} cy={p.y} r="4" fill="#10b981" stroke="white" strokeWidth="1.5" />;
            })}
            {["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8"].map((m, i) => {
              const p = pt(0, i, planCurve.length);
              return (
                <text key={m} x={p.x} y="175" textAnchor="middle" className="fill-muted-foreground text-[9.5px] font-mono">
                  {m}
                </text>
              );
            })}
          </svg>
        </div>

        {/* DCC Code Donut Chart (NC / AC / CM / ISU / RE / Pending) */}
        <div className="lg:col-span-5 p-4 rounded-2xl border border-border/60 bg-background space-y-3">
          <h4 className="text-xs sm:text-sm font-bold text-foreground">
            {isRtl ? "وضعیت مدارک مهندسی (کدهای DCC)" : "Engineering Status Breakdown (DCC Codes)"}
          </h4>
          <div className="flex items-center gap-4">
            <div className="relative size-32 shrink-0">
              <svg viewBox="0 0 110 110" className="size-full -rotate-90">
                {donutSegments.map((s) => {
                  const dash = (s.value / donutTotal) * circ;
                  const offset = -accum;
                  accum += dash;
                  if (s.value === 0) return null;
                  return (
                    <circle
                      key={s.key}
                      cx="55"
                      cy="55"
                      r={r}
                      fill="none"
                      stroke={s.color}
                      strokeWidth="12"
                      strokeDasharray={`${dash} ${circ}`}
                      strokeDashoffset={offset}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-extrabold fa-num">{vdis.length}</span>
                <span className="text-[9.5px] text-muted-foreground">{isRtl ? "مدرک" : "docs"}</span>
              </div>
            </div>
            <div className="flex-1 space-y-1.5 text-[11px]">
              {donutSegments.map((s) => (
                <div key={s.key} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                    <span className="truncate text-foreground">{s.label}</span>
                  </span>
                  <span className="font-mono font-bold fa-num text-muted-foreground">
                    {s.value} ({Math.round((s.value / donutTotal) * 100)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Row 3: Graphic 6-Phase Overall Report (Exact Monthly Report-10 Table) ── */}
      <div className="p-4 rounded-2xl border border-border/60 bg-background space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="text-xs sm:text-sm font-bold text-foreground">
            {isRtl ? "پیشرفت وزنی ۶ فاز اصلی پروژه (Vendor Progress Overall Report)" : "6-Phase Weighted Overall Progress (Editable Plan / Actual)"}
          </h4>
          <span className="text-[10.5px] text-muted-foreground">
            {isRtl ? "درصدها قابل ویرایش زنده هستند و منحنی S را خودکار آپدیت می‌کنند." : "Edit Plan/Actual % directly — S-Curve updates live."}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {phases.map((p) => {
            const behind = p.actualPct + 1 < p.planPct;
            return (
              <div key={p.key} className={cn("p-3 rounded-xl border space-y-2", behind ? "border-rose-500/30 bg-rose-500/[0.02]" : "border-border/50 bg-muted/15")}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground truncate">{isRtl ? p.labelFa : p.labelEn}</span>
                  <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[10px] font-extrabold fa-num">
                    WF {p.weightPct}%
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-slate-400/70 rounded-full" style={{ width: `${p.planPct}%` }} />
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div className={cn("h-full rounded-full", behind ? "bg-rose-500" : "bg-emerald-500")} style={{ width: `${p.actualPct}%` }} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <label className="flex items-center justify-between gap-1 text-[10px] text-muted-foreground">
                    <span>Plan</span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={p.planPct}
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (v !== p.planPct) handleUpdatePhase(p.key, "planPct", v);
                      }}
                      className="h-6 w-14 rounded-md text-center font-mono text-[10.5px] bg-background fa-num px-1"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-1 text-[10px] text-muted-foreground">
                    <span>Actual</span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={p.actualPct}
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (v !== p.actualPct) handleUpdatePhase(p.key, "actualPct", v);
                      }}
                      className="h-6 w-14 rounded-md text-center font-mono text-[10.5px] bg-background fa-num px-1 font-bold text-primary"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Row 4: Real Euroslot Pars Delay Report (CDR Client Delay vs DET ESP Delay) ── */}
      <div className="p-4 rounded-2xl border border-border/60 bg-background space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
            <button
              type="button"
              onClick={() => setDelayTab("client")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all",
                delayTab === "client" ? "bg-background text-rose-600 shadow-2xs" : "text-muted-foreground"
              )}
            >
              <WarningCircle className="size-3.5" />
              <span>{isRtl ? "تاخیر کارفرما (CDR)" : "Client Delay (CDR)"}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 text-[10px] fa-num">{clientDelayRows.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setDelayTab("esp")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all",
                delayTab === "esp" ? "bg-background text-orange-600 shadow-2xs" : "text-muted-foreground"
              )}
            >
              <Clock className="size-3.5" />
              <span>{isRtl ? "تاخیر ESP (DET)" : "ESP Delay (DET)"}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-600 text-[10px] fa-num">{espDelayRows.length}</span>
            </button>
          </div>
          <span className="text-[10.5px] text-muted-foreground font-mono">
            {delayTab === "client" ? `Formula: Issue Date + ${clientSla}d SLA` : `Formula: Reply Date + ${espSla}d SLA`}
          </span>
        </div>

        {activeDelayRows.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl bg-emerald-500/[0.03] space-y-1">
            <CheckCircle className="size-6 text-emerald-500 mx-auto" />
            <p className="font-bold text-foreground">
              {delayTab === "client"
                ? isRtl ? "هیچ تاخیری از سمت کارفرما ثبت نشده است." : "No client delays past SLA."
                : isRtl ? "هیچ تاخیری از سمت ESP ثبت نشده است." : "No ESP delays past SLA."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border/50">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-start font-bold">Doc No.</th>
                  <th className="px-3 py-2 text-start font-bold">Tag</th>
                  <th className="px-3 py-2 text-start font-bold">{isRtl ? "عنوان" : "Title"}</th>
                  <th className="px-3 py-2 text-start font-bold">Trans. No.</th>
                  <th className="px-3 py-2 text-center font-bold">Date of Respond</th>
                  <th className="px-3 py-2 text-center font-bold">Status</th>
                  <th className="px-3 py-2 text-center font-bold">Delay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {activeDelayRows.map((d) => (
                  <tr key={`${d.docNo}-${d.code}`} className="hover:bg-rose-500/[0.03]">
                    <td dir="ltr" className="px-3 py-2 font-mono font-bold text-primary whitespace-nowrap">{d.docNo}</td>
                    <td dir="ltr" className="px-3 py-2 font-mono text-muted-foreground whitespace-nowrap">{d.tagNo}</td>
                    <td className="px-3 py-2 font-semibold truncate max-w-[260px]"><bdi>{d.title}</bdi></td>
                    <td dir="ltr" className="px-3 py-2 font-mono text-[11px] whitespace-nowrap">{d.transNo}</td>
                    <td dir="ltr" className="px-3 py-2 text-center font-mono text-[11px]">{d.respondBy}</td>
                    <td className="px-3 py-2 text-center">
                      <span className="px-2 py-0.5 rounded bg-muted font-mono font-bold text-[10px]">{d.code}</span>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 font-extrabold font-mono fa-num">
                        {d.delayDays}d
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
