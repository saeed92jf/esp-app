// src/modules/projects/components/simplified/ProjectRoadmapView.tsx
"use client";

import React, { useState, useMemo } from "react";
import { useLocale } from "next-intl";
import {
  Buildings as Building2,
  MagnifyingGlass as Search,
  Stack as Layers,
  ShieldWarning,
  Users,
  Tag,
  ClipboardText,
  Clock,
  CaretRight,
  CaretLeft,
} from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { BidiText } from "@/components/ui/bidi-text";
import { cn } from "@/lib/utils";
import type {
  SimplifiedProject,
  ProjectStatus,
} from "../../types/simplified-projects.types";
import { ProjectCategoryBadge } from "./ProjectCategoryBadge";

type StatusFilter = "all" | ProjectStatus;

interface ProjectRoadmapViewProps {
  projects: SimplifiedProject[];
  onSelectProject: (project: SimplifiedProject) => void;
}

export function ProjectRoadmapView({
  projects,
  onSelectProject,
}: ProjectRoadmapViewProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const stats = useMemo(() => {
    return {
      total: projects.length,
      inProgress: projects.filter((p) => p.status === "in_progress").length,
      review: projects.filter((p) => p.status === "review").length,
      done: projects.filter((p) => p.status === "done").length,
      todo: projects.filter((p) => p.status === "todo").length,
      onHold: projects.filter((p) => p.status === "on_hold").length,
    };
  }, [projects]);

  const statusOptions = useMemo<ComboboxOption[]>(() => {
    const opts: ComboboxOption[] = [
      {
        value: "all",
        label: isRtl ? "همه پروژه‌ها" : "All Projects",
        hint: String(stats.total),
      },
      {
        value: "in_progress",
        label: isRtl ? "در حال انجام" : "In Progress",
        hint: String(stats.inProgress),
      },
      {
        value: "review",
        label: isRtl ? "در انتظار تایید" : "Under Review",
        hint: String(stats.review),
      },
      {
        value: "done",
        label: isRtl ? "تکمیل‌شده" : "Completed",
        hint: String(stats.done),
      },
    ];
    if (stats.todo > 0) {
      opts.push({
        value: "todo",
        label: isRtl ? "برای شروع" : "To Start",
        hint: String(stats.todo),
      });
    }
    if (stats.onHold > 0) {
      opts.push({
        value: "on_hold",
        label: isRtl ? "متوقف‌شده" : "On Hold",
        hint: String(stats.onHold),
      });
    }
    return opts;
  }, [isRtl, stats]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const hay = [
          p.name,
          p.espNumber,
          p.client,
          p.service,
          p.managerName,
          p.category,
          ...(p.projectTypes || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, search, statusFilter]);

  const statCards: {
    key: StatusFilter;
    labelFa: string;
    labelEn: string;
    count: number;
    baseClass: string;
    activeClass: string;
    labelClass: string;
    countClass: string;
  }[] = [
    {
      key: "all",
      labelFa: "کل پروژه‌ها",
      labelEn: "Total Projects",
      count: stats.total,
      baseClass: "border-border/60 bg-card hover:bg-muted/40",
      activeClass: "border-primary ring-2 ring-primary/25 bg-card",
      labelClass: "text-muted-foreground",
      countClass: "text-foreground",
    },
    {
      key: "in_progress",
      labelFa: "در حال مهندسی و ساخت",
      labelEn: "In Progress",
      count: stats.inProgress,
      baseClass: "border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10",
      activeClass: "border-amber-500 ring-2 ring-amber-500/25 bg-amber-500/10",
      labelClass: "text-amber-600 dark:text-amber-400 font-semibold",
      countClass: "text-amber-600 dark:text-amber-400",
    },
    {
      key: "review",
      labelFa: "در انتظار تایید کارفرما",
      labelEn: "Under Review",
      count: stats.review,
      baseClass: "border-pink-500/20 bg-pink-500/5 hover:bg-pink-500/10",
      activeClass: "border-pink-500 ring-2 ring-pink-500/25 bg-pink-500/10",
      labelClass: "text-pink-600 dark:text-pink-400 font-semibold",
      countClass: "text-pink-600 dark:text-pink-400",
    },
    {
      key: "done",
      labelFa: "تکمیل و تحویل‌شده",
      labelEn: "Completed",
      count: stats.done,
      baseClass: "border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10",
      activeClass: "border-emerald-500 ring-2 ring-emerald-500/25 bg-emerald-500/10",
      labelClass: "text-emerald-600 dark:text-emerald-400 font-semibold",
      countClass: "text-emerald-600 dark:text-emerald-400",
    },
  ];

  const activeStatusLabel =
    statusOptions.find((o) => o.value === statusFilter)?.label || "";

  return (
    <div className="space-y-6">
      {/* ── 1. Top Stats Cards (Interactive Status Filters) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((card) => {
          const isActive = statusFilter === card.key;
          return (
            <Button
              key={card.key}
              type="button"
              variant="ghost"
              aria-pressed={isActive}
              onClick={() => setStatusFilter(card.key)}
              className={cn(
                "h-auto w-full flex flex-col items-start justify-start text-start rounded-2xl border p-4 shadow-2xs transition-all cursor-pointer",
                isActive ? card.activeClass : card.baseClass
              )}
            >
              <span className={cn("text-xs block", card.labelClass)}>
                {isRtl ? card.labelFa : card.labelEn}
              </span>
              <p className={cn("text-2xl font-extrabold mt-1 fa-num", card.countClass)}>
                {card.count}
              </p>
            </Button>
          );
        })}
      </div>

      {/* ── 2. Visual High-Level Roadmap Section (نقشه راه کلی) ── */}
      <div className="bg-card rounded-3xl border border-border/60 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Layers className="size-5 text-primary" />
              <span>{isRtl ? "نمای کلی پروژه‌های اخیر" : "Recent Projects Overview"}</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isRtl
                ? "موقعیت زمانی پروژه‌های جاری در فازهای ۵ گانه (مهندسی ➔ DFA ➔ تایید کارفرما ➔ ساخت ➔ بارگیری)"
                : "Current stage of each contract across the 5 project execution phases"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isRtl ? "جستجوی پروژه، کارفرما..." : "Search projects..."}
                className="ps-9 h-9 text-xs rounded-xl bg-background"
              />
            </div>
          </div>
        </div>

        {/* Project Roadmap Rows */}
        <div className="space-y-4">
          {filteredProjects.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              {statusFilter === "all"
                ? isRtl
                  ? "پروژه‌ای برای نمایش یافت نشد."
                  : "No projects found."
                : isRtl
                ? `پروژه‌ای در وضعیت «${activeStatusLabel}» یافت نشد.`
                : `No projects found with status "${activeStatusLabel}".`}
            </div>
          ) : (
            filteredProjects.map((p) => {
              const phasesList = p.schedule?.phases || [];
              const urgentRisksCount = (p.risks || []).filter(
                (r) => (r.severity === "critical" || r.severity === "high") && r.status !== "closed"
              ).length;
              const teamCount = (p.teamMembers || []).length;
              const tagsCount = (p.tags || []).length;
              const vdisCount = (p.vdis || []).length;

              const statusMeta: Record<
                ProjectStatus,
                { labelEn: string; labelFa: string; accent: string; pill: string }
              > = {
                todo: {
                  labelEn: "To Start",
                  labelFa: "برای شروع",
                  accent: "border-s-slate-400",
                  pill: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
                },
                in_progress: {
                  labelEn: "In Progress",
                  labelFa: "در حال انجام",
                  accent: "border-s-amber-500",
                  pill: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
                },
                review: {
                  labelEn: "Under Review",
                  labelFa: "در انتظار تایید",
                  accent: "border-s-pink-500",
                  pill: "bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-500/30",
                },
                done: {
                  labelEn: "Completed",
                  labelFa: "تکمیل‌شده",
                  accent: "border-s-emerald-500",
                  pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
                },
                on_hold: {
                  labelEn: "On Hold",
                  labelFa: "متوقف‌شده",
                  accent: "border-s-rose-500",
                  pill: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30",
                },
              };

              const st = statusMeta[p.status] || statusMeta.todo;
              const progress = Math.max(0, Math.min(100, p.progressPercentage || 0));

              return (
                <div
                  key={p.id}
                  onClick={() => onSelectProject(p)}
                  className={cn(
                    "group rounded-2xl border border-border/70 border-s-4 bg-card hover:bg-muted/20 transition-all cursor-pointer shadow-xs hover:shadow-md hover:border-primary/40 overflow-hidden",
                    st.accent
                  )}
                >
                  {/* Top Header Band */}
                  <div className="px-4 sm:px-5 py-3.5 bg-muted/20 border-b border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                      <span
                        dir="ltr"
                        className="font-mono text-xs font-extrabold text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-lg shrink-0"
                      >
                        {p.espNumber}
                      </span>
                      <ProjectCategoryBadge category={p.category} size="sm" />
                      <h4 className="font-extrabold text-sm sm:text-[15px] text-foreground group-hover:text-primary transition-colors truncate">
                        <BidiText text={p.name} />
                      </h4>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {urgentRisksCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/35">
                          <span className="size-1.5 rounded-full bg-rose-600 animate-pulse" />
                          <ShieldWarning className="size-3.5" weight="fill" />
                          <span className="fa-num">
                            {urgentRisksCount} {isRtl ? "ریسک" : urgentRisksCount > 1 ? "Risks" : "Risk"}
                          </span>
                        </span>
                      )}
                      <span className={cn("px-2.5 py-0.5 rounded-full text-[11px] font-bold border", st.pill)}>
                        {isRtl ? st.labelFa : st.labelEn}
                      </span>
                      {isRtl ? (
                        <CaretLeft className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      ) : (
                        <CaretRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      )}
                    </div>
                  </div>

                  {/* Body: Client + Metadata + Phase Pills */}
                  <div className="p-4 sm:px-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                          <Building2 className="size-3.5 text-primary shrink-0" />
                          <BidiText text={p.client} />
                        </span>
                        {p.managerName && (
                          <span className="text-muted-foreground">
                            {isRtl ? "مهندس مسئول:" : "Eng.:"}{" "}
                            <span className="font-semibold text-foreground/85">
                              <bdi>{p.managerName}</bdi>
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 flex-wrap text-[11px] font-semibold text-muted-foreground fa-num">
                        {teamCount > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted/60">
                            <Users className="size-3.5 text-primary" />
                            {teamCount}
                          </span>
                        )}
                        {tagsCount > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted/60">
                            <Tag className="size-3.5 text-primary" />
                            {tagsCount}
                          </span>
                        )}
                        {vdisCount > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted/60">
                            <ClipboardText className="size-3.5 text-primary" />
                            {vdisCount}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold">
                          <Clock className="size-3.5" />
                          {p.schedule?.totalDays || 0} {isRtl ? "روز" : "d"}
                          {progress > 0 && ` · ${progress}%`}
                        </span>
                      </div>
                    </div>

                    {/* Horizontal Phase Stepper Tracker */}
                    {phasesList.length > 0 && (
                      <div className={cn("grid grid-cols-2 gap-2", phasesList.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5")}>
                        {phasesList.map((ph, idx) => {
                          const isCompleted = ph.status === "completed" || ph.progress === 100;
                          const isInProgress = ph.status === "in_progress" || (ph.progress > 0 && ph.progress < 100);
                          const phaseLabel = isRtl
                            ? ph.title.replace(/\s*\([^)]*\)\s*/g, "").trim()
                            : ph.titleEn || ph.title.split("(")[0].trim();
                          return (
                            <div
                              key={ph.id || idx}
                              className={cn(
                                "px-3 py-2 rounded-xl text-start border transition-all text-xs flex items-center justify-between gap-2",
                                isCompleted
                                  ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300 font-bold"
                                  : isInProgress
                                    ? "bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300 font-bold ring-1 ring-amber-500/20"
                                    : "bg-muted/25 border-border/50 text-muted-foreground"
                              )}
                            >
                              <span className="text-[11px] truncate leading-tight">
                                <bdi>{phaseLabel}</bdi>
                              </span>
                              <span className="text-[10px] font-mono fa-num opacity-85 shrink-0">
                                {ph.durationDays}{isRtl ? "ر" : "d"}
                                {isInProgress && ` (${ph.progress}%)`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

