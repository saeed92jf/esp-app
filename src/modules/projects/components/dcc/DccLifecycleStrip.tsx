// src/modules/projects/components/dcc/DccLifecycleStrip.tsx
"use client";

import React from "react";
import {
  GearSix,
  PaperPlaneTilt,
  ChatText,
  CheckCircle,
  BellRinging,
  CaretRight,
  CaretLeft,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { DccSuiteData } from "./dcc.types";

type DccTabKey =
  | "register"
  | "transmittals"
  | "actions"
  | "comments"
  | "workflow"
  | "progress"
  | "procurement"
  | "correspondence"
  | "reports"
  | "settings";

interface DccLifecycleStripProps {
  totalDocs: number;
  approvedDocs: number;
  underReviewDocs: number;
  overdueDocs: number;
  transmittalCount: number;
  suite: DccSuiteData;
  activeTab: DccTabKey;
  isRtl: boolean;
  onNavigate: (tab: DccTabKey) => void;
}

export function DccLifecycleStrip({
  totalDocs,
  approvedDocs,
  underReviewDocs,
  overdueDocs,
  transmittalCount,
  suite,
  activeTab,
  isRtl,
  onNavigate,
}: DccLifecycleStripProps) {
  const openComments = suite.commentSheets.filter((c) => c.status === "open").length;
  const repliedComments = suite.commentSheets.filter((c) => Boolean(c.replyNo)).length;
  const activeHolds = suite.holds.filter((h) => h.status === "hold").length;
  const reworkCount = suite.commentSheets.filter((c) => c.isRework).length;
  const alertCount = overdueDocs + activeHolds + reworkCount;
  const approvalPct = totalDocs > 0 ? Math.round((approvedDocs / totalDocs) * 100) : 0;

  const stages: {
    num: string;
    titleEn: string;
    titleFa: string;
    roleEn: string;
    roleFa: string;
    icon: React.ComponentType<{ className?: string }>;
    headerCls: string;
    activeRing: string;
    targetTab: DccTabKey;
    matchTabs: DccTabKey[];
    items: { labelEn: string; labelFa: string; value: string; tab: DccTabKey; alert?: boolean }[];
  }[] = [
    {
      num: "1",
      titleEn: "Setup",
      titleFa: "راه‌اندازی",
      roleEn: "Admin",
      roleFa: "ادمین / DCC",
      icon: GearSix,
      headerCls: "bg-slate-800 dark:bg-slate-700 text-white",
      activeRing: "ring-slate-500/40",
      targetTab: "settings",
      matchTabs: ["settings"],
      items: [
        { labelEn: "MDR Import", labelFa: "فهرست MDR", value: String(totalDocs), tab: "register" },
        { labelEn: "Auto Numbering", labelFa: "شماره‌گذاری", value: suite.settings.transmittalPrefix || "TRS-", tab: "settings" },
      ],
    },
    {
      num: "2",
      titleEn: "Document Issuance",
      titleFa: "صدور مدارک",
      roleEn: "Contractor",
      roleFa: "پیمانکار",
      icon: PaperPlaneTilt,
      headerCls: "bg-teal-700 dark:bg-teal-600 text-white",
      activeRing: "ring-teal-500/40",
      targetTab: "transmittals",
      matchTabs: ["register", "transmittals"],
      items: [
        { labelEn: "Transmittals", labelFa: "ترنسمیتال‌ها", value: String(transmittalCount), tab: "transmittals" },
        { labelEn: "Status & Files", labelFa: "وضعیت و فایل", value: `${totalDocs}`, tab: "register" },
      ],
    },
    {
      num: "3",
      titleEn: "Review Cycle",
      titleFa: "چرخه بررسی",
      roleEn: "Client",
      roleFa: "کارفرما / ناظر",
      icon: ChatText,
      headerCls: "bg-sky-900 dark:bg-sky-700 text-white",
      activeRing: "ring-sky-500/40",
      targetTab: "comments",
      matchTabs: ["comments", "workflow"],
      items: [
        { labelEn: "Comment Sheets", labelFa: "کامنت شیت", value: String(openComments), tab: "comments" },
        { labelEn: "In Review", labelFa: "در حال بررسی", value: String(underReviewDocs), tab: "workflow" },
      ],
    },
    {
      num: "4",
      titleEn: "Finalization",
      titleFa: "تایید و نهایی‌سازی",
      roleEn: "Project Team",
      roleFa: "تیم پروژه",
      icon: CheckCircle,
      headerCls: "bg-emerald-700 dark:bg-emerald-600 text-white",
      activeRing: "ring-emerald-500/40",
      targetTab: "progress",
      matchTabs: ["progress", "actions"],
      items: [
        { labelEn: "Reply & Conclusion", labelFa: "پاسخ و تایید", value: `${repliedComments} · ${approvalPct}%`, tab: "comments" },
        {
          labelEn: "Alerts",
          labelFa: "هشدارها",
          value: String(alertCount),
          tab: "actions",
          alert: alertCount > 0,
        },
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
      {stages.map((st, idx) => {
        const Icon = st.icon;
        const isActive = st.matchTabs.includes(activeTab);
        return (
          <div key={st.num} className="relative flex items-stretch">
            <div
              className={cn(
                "w-full rounded-2xl border border-border/60 bg-card overflow-hidden flex flex-col transition-all",
                isActive && `ring-2 ${st.activeRing}`
              )}
            >
              {/* Colored stage chevron header */}
              <button
                type="button"
                onClick={() => onNavigate(st.targetTab)}
                className={cn(
                  "px-3 py-2 flex items-center justify-between gap-2 text-start cursor-pointer hover:opacity-95 transition-opacity",
                  st.headerCls
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="size-5 rounded-full bg-white/20 text-[10.5px] font-extrabold flex items-center justify-center shrink-0 fa-num">
                    {st.num}
                  </span>
                  <div className="min-w-0">
                    <span className="text-[11.5px] font-extrabold block leading-tight truncate">
                      {isRtl ? st.titleFa : st.titleEn}
                    </span>
                    <span className="text-[9.5px] opacity-85 block leading-tight">
                      {isRtl ? `نقش: ${st.roleFa}` : `Role: ${st.roleEn}`}
                    </span>
                  </div>
                </div>
                <Icon className="size-4 shrink-0 opacity-90" />
              </button>

              {/* Quick clickable lifecycle metrics */}
              <div className="p-2 grid grid-cols-2 gap-1.5 flex-1">
                {st.items.map((it) => (
                  <button
                    key={it.labelEn}
                    type="button"
                    onClick={() => onNavigate(it.tab)}
                    className={cn(
                      "px-2 py-1.5 rounded-xl border text-start transition-colors cursor-pointer",
                      it.alert
                        ? "border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/15"
                        : "border-border/50 bg-muted/25 hover:bg-muted/50"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[9.5px] font-semibold flex items-center gap-1 truncate",
                        it.alert ? "text-rose-700 dark:text-rose-300" : "text-muted-foreground"
                      )}
                    >
                      {it.alert && <BellRinging className="size-3 shrink-0" weight="fill" />}
                      <span className="truncate">{isRtl ? it.labelFa : it.labelEn}</span>
                    </span>
                    <span
                      dir="ltr"
                      className={cn(
                        "text-[11.5px] font-extrabold block mt-0.5 truncate fa-num",
                        it.alert ? "text-rose-600 dark:text-rose-400" : "text-foreground"
                      )}
                    >
                      {it.value}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {idx < stages.length - 1 &&
              (isRtl ? (
                <CaretLeft
                  weight="bold"
                  className="hidden lg:block size-4 text-muted-foreground/50 absolute top-1/2 -translate-y-1/2 -end-[9px] z-10 pointer-events-none"
                />
              ) : (
                <CaretRight
                  weight="bold"
                  className="hidden lg:block size-4 text-muted-foreground/50 absolute top-1/2 -translate-y-1/2 -end-[9px] z-10 pointer-events-none"
                />
              ))}
          </div>
        );
      })}
    </div>
  );
}
