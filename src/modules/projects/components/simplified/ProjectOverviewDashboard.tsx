// src/modules/projects/components/simplified/ProjectOverviewDashboard.tsx
"use client";

import React, { useMemo } from "react";
import {
  Tag,
  ClipboardText,
  Users,
  ShieldWarning,
  FolderOpen,
  CalendarBlank as Calendar,
  CheckCircle as CheckCircle2,
  Plus,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  SimplifiedProject,
  ProjectTagItem,
} from "../../types/simplified-projects.types";

type TabKey = "overview" | "team" | "risks" | "similar" | "tags" | "dcc";

interface ProjectOverviewDashboardProps {
  project: SimplifiedProject;
  isRtl: boolean;
  onPhaseToggle: (index: number) => void;
  onNavigateTab: (tab: TabKey) => void;
}

const TAG_STATUS_CONFIG: {
  key: ProjectTagItem["status"];
  labelEn: string;
  labelFa: string;
  color: string;
  barCls: string;
  badgeCls: string;
  stepPct: number;
}[] = [
  {
    key: "pending",
    labelEn: "Pending",
    labelFa: "در انتظار",
    color: "#94a3b8",
    barCls: "bg-slate-400",
    badgeCls: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/25",
    stepPct: 10,
  },
  {
    key: "engineering",
    labelEn: "Engineering",
    labelFa: "مهندسی",
    color: "#3b82f6",
    barCls: "bg-blue-500",
    badgeCls: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
    stepPct: 35,
  },
  {
    key: "fabrication",
    labelEn: "Fabrication",
    labelFa: "ساخت و تولید",
    color: "#f59e0b",
    barCls: "bg-amber-500",
    badgeCls: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    stepPct: 65,
  },
  {
    key: "ready",
    labelEn: "Ready",
    labelFa: "آماده ارسال",
    color: "#8b5cf6",
    barCls: "bg-violet-500",
    badgeCls: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25",
    stepPct: 88,
  },
  {
    key: "delivered",
    labelEn: "Delivered",
    labelFa: "تحویل‌شده",
    color: "#10b981",
    barCls: "bg-emerald-500",
    badgeCls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    stepPct: 100,
  },
];

const PHASE_COLORS = [
  { hex: "#3b82f6", bar: "bg-blue-500", soft: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25" },
  { hex: "#f59e0b", bar: "bg-amber-500", soft: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25" },
  { hex: "#10b981", bar: "bg-emerald-500", soft: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25" },
  { hex: "#8b5cf6", bar: "bg-violet-500", soft: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25" },
  { hex: "#ec4899", bar: "bg-pink-500", soft: "bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-500/25" },
];

export function ProjectOverviewDashboard({
  project,
  isRtl,
  onPhaseToggle,
  onNavigateTab,
}: ProjectOverviewDashboardProps) {
  const tags = project.tags || [];
  const vdis = project.vdis || [];
  const team = project.teamMembers || [];
  const risks = project.risks || [];
  const dcc = project.dccDocuments || [];
  const phases = project.schedule?.phases || [];

  const openRisks = risks.filter((r) => r.status !== "closed").length;
  const urgentRisks = risks.filter(
    (r) => (r.severity === "critical" || r.severity === "high") && r.status !== "closed"
  ).length;
  const vdisApproved = vdis.filter((v) => v.status === "approved").length;
  const vdisPct = vdis.length > 0 ? Math.round((vdisApproved / vdis.length) * 100) : 0;

  // Overall weighted progress from phases
  const overallProgress = useMemo(() => {
    if (typeof project.progressPercentage === "number" && project.progressPercentage > 0) {
      return Math.min(100, Math.max(0, project.progressPercentage));
    }
    if (phases.length === 0) return 0;
    const total = phases.reduce((acc, p) => acc + (p.progress || (p.status === "completed" ? 100 : p.status === "in_progress" ? 50 : 0)), 0);
    return Math.round(total / phases.length);
  }, [project.progressPercentage, phases]);

  // Tag distribution for donut chart
  const tagCounts = useMemo(() => {
    return TAG_STATUS_CONFIG.map((cfg) => {
      const count = tags.filter((t) => t.status === cfg.key).length;
      const pct = tags.length > 0 ? Math.round((count / tags.length) * 100) : 0;
      return { ...cfg, count, pct };
    });
  }, [tags]);

  const tagsAvgProgress = useMemo(() => {
    if (tags.length === 0) return 0;
    const sum = tags.reduce((acc, t) => {
      const cfg = TAG_STATUS_CONFIG.find((c) => c.key === t.status);
      return acc + (cfg?.stepPct || 0);
    }, 0);
    return Math.round(sum / tags.length);
  }, [tags]);

  // SVG Donut math
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  // Overall phase ring math
  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCirc - (overallProgress / 100) * ringCirc;

  return (
    <div className="space-y-5">
      {/* ── 1. Graphic KPI Strip ── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigateTab("tags")}
          className="p-3.5 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:bg-muted/20 transition-all text-start cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground">
              {isRtl ? "تگ‌های پروژه" : "Project Tags"}
            </span>
            <Tag className="size-4 text-blue-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground fa-num mt-1">{tags.length}</p>
          <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden flex mt-2">
            {tags.length > 0 &&
              tagCounts.map((tc) =>
                tc.count > 0 ? (
                  <div
                    key={tc.key}
                    className={tc.barCls}
                    style={{ width: `${(tc.count / tags.length) * 100}%` }}
                  />
                ) : null
              )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("dcc")}
          className="p-3.5 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:bg-muted/20 transition-all text-start cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground">
              {isRtl ? "تاییدیه VDIS" : "VDIS Approved"}
            </span>
            <ClipboardText className="size-4 text-emerald-500" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <p className="text-2xl font-extrabold text-foreground fa-num">
              {vdisApproved}/{vdis.length}
            </p>
            <span className="text-[11px] font-bold text-emerald-600 fa-num">{vdisPct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden mt-2">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${vdisPct}%` }} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("team")}
          className="p-3.5 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:bg-muted/20 transition-all text-start cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground">
              {isRtl ? "افراد درگیر" : "Team Members"}
            </span>
            <Users className="size-4 text-violet-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground fa-num mt-1">{team.length}</p>
          <span className="text-[10px] text-muted-foreground mt-1.5 block">
            {isRtl ? "مشاهده تیم پروژه" : "Assigned specialists"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("risks")}
          className={cn(
            "p-3.5 rounded-2xl border transition-all text-start cursor-pointer",
            urgentRisks > 0
              ? "border-rose-500/40 bg-rose-500/[0.06] hover:bg-rose-500/10"
              : "border-border/60 bg-card hover:border-primary/40 hover:bg-muted/20"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground">
              {isRtl ? "ریسک‌های باز" : "Open Risks"}
            </span>
            <ShieldWarning
              className={cn("size-4", urgentRisks > 0 ? "text-rose-600" : "text-emerald-500")}
              weight={urgentRisks > 0 ? "fill" : "regular"}
            />
          </div>
          <p
            className={cn(
              "text-2xl font-extrabold fa-num mt-1",
              urgentRisks > 0 ? "text-rose-600" : "text-foreground"
            )}
          >
            {openRisks}
          </p>
          <span className="text-[10px] font-semibold mt-1.5 block text-muted-foreground">
            {urgentRisks > 0
              ? isRtl
                ? `${urgentRisks} بحرانی / بالا`
                : `${urgentRisks} critical/high`
              : isRtl
                ? "بدون ریسک بحرانی"
                : "Under control"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("dcc")}
          className="p-3.5 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:bg-muted/20 transition-all text-start cursor-pointer col-span-2 sm:col-span-1"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground">
              {isRtl ? "مدارک DCC" : "DCC Logs"}
            </span>
            <FolderOpen className="size-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground fa-num mt-1">{dcc.length}</p>
          <span className="text-[10px] text-muted-foreground mt-1.5 block">
            {isRtl ? "ترنسمیتال‌های ثبت‌شده" : "Transmittals logged"}
          </span>
        </button>
      </div>

      {/* ── 2. Visual Charts Row (Phases + Tags Donut) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Phase-by-Phase Graphic Progress */}
        <div className="lg:col-span-7 p-5 rounded-3xl border border-border/60 bg-card shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
                <Calendar className="size-4.5 text-primary" />
                <span>
                  {isRtl ? "نمودار پیشرفت مراحل اجرا" : "Execution Phases Progress"}
                </span>
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isRtl
                  ? "برای تغییر وضعیت هر مرحله (در انتظار ← در حال اجرا ← تکمیل) روی نوار آن کلیک کنید."
                  : "Click any phase bar to cycle status (Pending → Active → Done)."}
              </p>
            </div>
            {project.schedule?.startDate && (
              <span className="text-[11px] font-mono text-muted-foreground bg-muted/60 px-2.5 py-1 rounded-lg shrink-0">
                {project.schedule.startDate}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5 pt-1">
            {/* Circular Overall Progress Gauge */}
            <div className="relative size-32 shrink-0 flex items-center justify-center">
              <svg className="size-32 -rotate-90" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-muted/70"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringDashOffset}
                  className={cn(
                    "transition-all duration-500",
                    overallProgress >= 100
                      ? "text-emerald-500"
                      : overallProgress > 0
                        ? "text-primary"
                        : "text-muted-foreground/30"
                  )}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-extrabold text-foreground fa-num leading-none">
                  {overallProgress}%
                </span>
                <span className="text-[10px] font-semibold text-muted-foreground mt-1">
                  {isRtl ? "پیشرفت کل" : "Overall"}
                </span>
              </div>
            </div>

            {/* Interactive Phase Progress Bars */}
            <div className="flex-1 w-full space-y-3">
              {phases.map((ph, idx) => {
                const c = PHASE_COLORS[idx % PHASE_COLORS.length];
                const isCompleted = ph.status === "completed" || ph.progress === 100;
                const isInProgress = ph.status === "in_progress" || (ph.progress > 0 && ph.progress < 100);
                const pct = isCompleted ? 100 : isInProgress ? ph.progress || 50 : 0;
                const label = isRtl
                  ? ph.title.replace(/\s*\([^)]*\)\s*/g, "").trim()
                  : ph.titleEn || ph.title.split("(")[0].trim();

                return (
                  <button
                    key={ph.id || idx}
                    type="button"
                    onClick={() => onPhaseToggle(idx)}
                    className="w-full text-start p-2.5 -mx-2.5 rounded-xl hover:bg-muted/40 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            "size-5 rounded-md border text-[10px] font-bold flex items-center justify-center shrink-0 fa-num",
                            c.soft
                          )}
                        >
                          {isCompleted ? <CheckCircle2 className="size-3.5" weight="fill" /> : idx + 1}
                        </span>
                        <span className="font-bold text-foreground truncate group-hover:text-primary transition-colors">
                          <bdi>{label}</bdi>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 fa-num">
                        <span className="text-[10px] text-muted-foreground">
                          {ph.durationDays} {isRtl ? "روز" : "d"}
                        </span>
                        <span
                          className={cn(
                            "text-[11px] font-extrabold min-w-[34px] text-end",
                            isCompleted ? "text-emerald-600" : isInProgress ? "text-amber-600" : "text-muted-foreground"
                          )}
                        >
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-muted/70 overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          isCompleted ? "bg-emerald-500" : isInProgress ? "bg-amber-500" : c.bar
                        )}
                        style={{ width: `${pct}%`, opacity: pct === 0 ? 0.15 : 1 }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Tags Status SVG Donut Chart */}
        <div className="lg:col-span-5 p-5 rounded-3xl border border-border/60 bg-card shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
                <Tag className="size-4.5 text-primary" />
                <span>{isRtl ? "نمودار وضعیت تگ‌ها" : "Tags Status Breakdown"}</span>
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isRtl
                  ? "تفکیک پیشرفت تجهیزات بر اساس مهندسی، ساخت و تحویل"
                  : "Equipment progress by engineering, fabrication & delivery"}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onNavigateTab("tags")}
              className="h-8 px-2.5 rounded-xl text-xs font-semibold text-primary hover:bg-primary/10 gap-1"
            >
              <Plus className="size-3.5" />
              <span>{isRtl ? "مدیریت" : "Manage"}</span>
            </Button>
          </div>

          {tags.length === 0 ? (
            <div className="py-10 text-center space-y-2 border border-dashed rounded-2xl bg-muted/10">
              <Tag className="size-7 text-muted-foreground/50 mx-auto" />
              <p className="text-xs text-muted-foreground">
                {isRtl
                  ? "هنوز تگی برای این پروژه ثبت نشده است."
                  : "No tags registered yet."}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onNavigateTab("tags")}
                className="rounded-xl text-xs font-semibold h-8 mt-1"
              >
                {isRtl ? "افزودن اولین تگ" : "Add First Tag"}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Donut SVG */}
              <div className="relative size-32 shrink-0 flex items-center justify-center">
                <svg className="size-32 -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="14"
                    className="text-muted/60"
                  />
                  {tagCounts.map((seg) => {
                    if (seg.count === 0) return null;
                    const segLength = (seg.count / tags.length) * circumference;
                    const dashArray = `${segLength} ${circumference - segLength}`;
                    const dashOffset = -runningOffset;
                    runningOffset += segLength;
                    return (
                      <circle
                        key={seg.key}
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        className="transition-all duration-500"
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-extrabold text-foreground fa-num leading-none">
                    {tagsAvgProgress}%
                  </span>
                  <span className="text-[10px] font-semibold text-muted-foreground mt-1">
                    {isRtl ? `${tags.length} تگ` : `${tags.length} tags`}
                  </span>
                </div>
              </div>

              {/* Legend */}
              <div className="flex-1 w-full space-y-2 text-xs">
                {tagCounts.map((seg) => (
                  <div key={seg.key} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-semibold text-foreground/85 truncate">
                        {isRtl ? seg.labelFa : seg.labelEn}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 fa-num shrink-0">
                      <span className="font-extrabold text-foreground">{seg.count}</span>
                      <span className="text-[10px] text-muted-foreground min-w-[30px] text-end">
                        {seg.pct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── 3. Per-Tag Visual Progress Tracker Grid ── */}
      {tags.length > 0 && (
        <div className="p-5 rounded-3xl border border-border/60 bg-card shadow-xs space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
              <Tag className="size-4 text-primary" />
              <span>{isRtl ? "پیشرفت گرافیکی تک‌تک تگ‌ها" : "Per-Tag Stage Progress"}</span>
            </h3>
            <span className="text-xs font-bold text-primary fa-num bg-primary/10 px-2.5 py-0.5 rounded-full">
              {tags.length} {isRtl ? "تگ" : "tag(s)"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {tags.map((t) => {
              const cfgIdx = TAG_STATUS_CONFIG.findIndex((c) => c.key === t.status);
              const cfg = TAG_STATUS_CONFIG[Math.max(0, cfgIdx)];
              return (
                <div
                  key={t.id}
                  onClick={() => onNavigateTab("tags")}
                  className="p-3.5 rounded-2xl border border-border/60 bg-background hover:border-primary/40 transition-all cursor-pointer space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 text-start">
                      <span dir="ltr" className="font-mono text-xs font-extrabold text-primary block">
                        {t.tagNo}
                      </span>
                      <span className="text-xs font-semibold text-foreground truncate block">
                        {t.equipmentType || t.service || "—"}
                      </span>
                    </div>
                    <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0", cfg.badgeCls)}>
                      {isRtl ? cfg.labelFa : cfg.labelEn}
                    </span>
                  </div>

                  {/* 5-step mini segmented bar */}
                  <div className="space-y-1">
                    <div className="grid grid-cols-5 gap-1">
                      {TAG_STATUS_CONFIG.map((step, sIdx) => (
                        <div
                          key={step.key}
                          className={cn(
                            "h-1.5 rounded-full transition-all",
                            sIdx <= cfgIdx ? step.barCls : "bg-muted"
                          )}
                          title={isRtl ? step.labelFa : step.labelEn}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground fa-num">
                      <span>{t.material || (isRtl ? "تعداد:" : "Qty:")} {t.material ? `· ${t.qty || 1}` : t.qty || 1}</span>
                      <span className="font-bold text-foreground">{cfg.stepPct}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
