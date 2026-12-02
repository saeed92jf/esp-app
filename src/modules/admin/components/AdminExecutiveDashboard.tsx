"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import {
  Users,
  UserCheck,
  Building2,
  Briefcase,
  ShieldCheck,
  BarChart3,
  GraduationCap,
  MapPin,
  TableProperties,
  Search,
  ChevronUp,
  ChevronDown,
  Network,
  Layers,
  TrendingUp,
  X,
  Gauge,
  PieChart as PieChartIcon,
  Mars,
  Venus,
  Award,
  BookOpen,
  ScrollText,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import type { User } from "../types/admin.types";
import { ChartCard } from "./charts/ChartCard";
import {
  ESP_CHART_PALETTE,
  formatChartNumber,
  getEChartsThemeTokens,
} from "./charts/echarts-theme";
import { computeExecutiveAnalytics } from "./charts/executive-analytics";
import {
  buildCampusBarOption,
  buildCohortTrendOption,
  buildContractDonutOption,
  buildDegreeBarOption,
  buildDepartmentComparisonOption,
  buildKpiArcGaugeOption,
  buildKpiRingOption,
  buildRetentionGaugeOption,
} from "./charts/executive-chart-options";
import { DashboardGrid } from "../dashboard/components/DashboardGrid";
import { DashboardToolbar } from "../dashboard/components/DashboardToolbar";
import { WidgetLibrary } from "../dashboard/components/WidgetLibrary";
import { useDashboardLayout } from "../dashboard/hooks/useDashboardLayout";
import { useDashboardWidgets } from "../dashboard/hooks/useDashboardWidgets";
import type { AdminWidgetId, DashboardWidgetDefinition } from "../dashboard/types/dashboard.types";

const LazyEChart = dynamic(
  () => import("./charts/BaseEChart").then((m) => m.BaseEChart),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[48px] rounded-xl bg-muted/30 animate-pulse" />
    ),
  }
);

const DASHBOARD_ID = "admin-executive";

interface GenderRatioStripProps {
  femalePrimaryPct: number;
  malePrimaryPct: number;
  femalePrimarySub: string;
  malePrimarySub: string;
  femaleSecondaryText: string;
  maleSecondaryText: string;
  tooltip: string;
}

function GenderRatioStrip({
  femalePrimaryPct,
  malePrimaryPct,
  femalePrimarySub,
  malePrimarySub,
  femaleSecondaryText,
  maleSecondaryText,
  tooltip,
}: GenderRatioStripProps) {
  const isRtl = useLocale() === "fa";
  return (
    <div className="flex flex-col gap-1 pt-1 border-t border-border/40">
      <div
        className="w-full h-1.5 rounded-full bg-muted/60 overflow-hidden flex"
        title={tooltip}
      >
        <div
          className="h-full bg-gradient-to-r from-pink-500 to-rose-400 transition-all duration-300"
          style={{ width: `${Math.max(0, Math.min(100, femalePrimaryPct))}%` }}
        />
        <div
          className="h-full bg-gradient-to-r from-sky-500 to-blue-500 transition-all duration-300"
          style={{ width: `${Math.max(0, Math.min(100, malePrimaryPct))}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-1.5 fa-num tabular-nums">
        <div className="flex items-center gap-1.5 rounded-xl px-1.5 py-1 bg-gradient-to-br from-pink-500/[0.09] to-rose-500/[0.03] border border-pink-500/25 min-w-0">
          <div className="size-7 rounded-lg bg-gradient-to-br from-pink-500/25 to-rose-500/15 text-pink-600 dark:text-pink-400 border border-pink-500/35 shadow-2xs flex items-center justify-center shrink-0">
            <Venus className="size-4.5" strokeWidth={2.25} />
          </div>
          <div className="flex flex-col min-w-0 leading-tight">
            <span className="text-[10.5px] font-bold text-pink-600 dark:text-pink-400 truncate">
              {formatChartNumber(femalePrimaryPct, isRtl, 1)}%{" "}
              <span className="text-[9px] font-medium text-muted-foreground">
                {femalePrimarySub}
              </span>
            </span>
            <span className="text-[9.5px] font-semibold text-foreground/85 truncate">
              {femaleSecondaryText}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl px-1.5 py-1 bg-gradient-to-br from-sky-500/[0.09] to-blue-500/[0.03] border border-sky-500/25 min-w-0">
          <div className="size-7 rounded-lg bg-gradient-to-br from-sky-500/25 to-blue-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/35 shadow-2xs flex items-center justify-center shrink-0">
            <Mars className="size-4.5" strokeWidth={2.25} />
          </div>
          <div className="flex flex-col min-w-0 leading-tight">
            <span className="text-[10.5px] font-bold text-sky-600 dark:text-sky-400 truncate">
              {formatChartNumber(malePrimaryPct, isRtl, 1)}%{" "}
              <span className="text-[9px] font-medium text-muted-foreground">
                {malePrimarySub}
              </span>
            </span>
            <span className="text-[9.5px] font-semibold text-foreground/85 truncate">
              {maleSecondaryText}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface AdminExecutiveDashboardProps {
  users?: User[];
}

export function AdminExecutiveDashboard({ users = [] }: AdminExecutiveDashboardProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { user: currentUser } = useAuth();
  const tGrid = useTranslations("Admin.dashboardGrid");

  const [deptSearch, setDeptSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | "factory" | "engineering" | "admin" | "high_retention"
  >("all");
  const [sortField, setSortField] = useState<
    "retentionRate" | "active" | "inactive" | "total" | "nameFa"
  >("active");
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [deptTab, setDeptTab] = useState<"chart" | "table">("chart");
  const [retentionTab, setRetentionTab] = useState<"gauge" | "campus" | "cohort">("gauge");
  const [compositionTab, setCompositionTab] = useState<"education" | "contract">("education");
  const gridWrapperRef = useRef<HTMLDivElement | null>(null);
  const [dynamicRowHeight, setDynamicRowHeight] = useState<number>(52);

  useEffect(() => {
    const el = gridWrapperRef.current;
    if (!el) return;
    const updateHeight = () => {
      const h = el.clientHeight;
      if (h > 200) {
        const computed = Math.max(36, Math.floor((h - 9 * 10 - 6) / 10));
        setDynamicRowHeight((prev) => (prev === computed ? prev : computed));
      }
    };
    updateHeight();
    const obs = new ResizeObserver(updateHeight);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const {
    isEditing,
    isSaving,
    layouts,
    visibleWidgetIds,
    enterEditMode,
    cancelEditMode,
    saveLayout,
    resetLayout,
    addWidget,
    removeWidget,
    onLayoutsChange,
  } = useDashboardLayout(DASHBOARD_ID, currentUser?.role);

  const { availableToAdd, activeWidgets } = useDashboardWidgets(
    visibleWidgetIds,
    currentUser?.role
  );

  const analytics = useMemo(() => computeExecutiveAnalytics(users), [users]);

  const handleSort = useCallback(
    (field: "retentionRate" | "active" | "inactive" | "total" | "nameFa") => {
      if (sortField === field) {
        setSortAsc((prev) => !prev);
      } else {
        setSortField(field);
        setSortAsc(false);
      }
    },
    [sortField]
  );

  const processedDepts = useMemo(() => {
    let list = analytics.deptMatrix;

    if (categoryFilter === "factory") {
      list = list.filter((d) => d.category === "factory");
    } else if (categoryFilter === "engineering") {
      list = list.filter((d) => d.category === "engineering");
    } else if (categoryFilter === "admin") {
      list = list.filter((d) => d.category === "admin" || d.category === "sales");
    } else if (categoryFilter === "high_retention") {
      list = list.filter((d) => d.retentionRate >= 50);
    }

    if (deptSearch.trim()) {
      const q = deptSearch.trim().toLowerCase();
      list = list.filter(
        (d) => d.nameFa.toLowerCase().includes(q) || d.nameEn.toLowerCase().includes(q)
      );
    }

    return [...list].sort((a, b) => {
      if (sortField === "nameFa") {
        const cmp = a.nameFa.localeCompare(b.nameFa, isRtl ? "fa" : "en");
        return sortAsc ? cmp : -cmp;
      }
      const valA = a[sortField] || 0;
      const valB = b[sortField] || 0;
      return sortAsc ? valA - valB : valB - valA;
    });
  }, [analytics.deptMatrix, deptSearch, categoryFilter, sortField, sortAsc, isRtl]);

  const deptComboOption = useCallback(
    (size: { width: number; height: number }) =>
      buildDepartmentComparisonOption(processedDepts, isDark, isRtl, size),
    [processedDepts, isDark, isRtl]
  );

  const retentionGaugeOption = useCallback(
    (size: { width: number; height: number }) =>
      buildRetentionGaugeOption(analytics.retentionRate, isDark, isRtl, size),
    [analytics.retentionRate, isDark, isRtl]
  );

  const degreeBarOption = useCallback(
    (size: { width: number; height: number }) =>
      buildDegreeBarOption(analytics.degreeData, isDark, isRtl, size),
    [analytics.degreeData, isDark, isRtl]
  );

  const contractDonutOption = useCallback(
    (size: { width: number; height: number }) =>
      buildContractDonutOption(analytics.contractData, isDark, isRtl, size),
    [analytics.contractData, isDark, isRtl]
  );

  const campusBarOption = useCallback(
    (size: { width: number; height: number }) =>
      buildCampusBarOption(analytics.locationData, isDark, isRtl, size),
    [analytics.locationData, isDark, isRtl]
  );

  const cohortTrendOption = useCallback(
    (size: { width: number; height: number }) =>
      buildCohortTrendOption(analytics.cohortTrend, isDark, isRtl, size),
    [analytics.cohortTrend, isDark, isRtl]
  );

  const retentionKpiRingOption = useCallback(
    (size: { width: number; height: number }) =>
      buildKpiRingOption(
        {
          centerText: `${formatChartNumber(analytics.retentionRate, isRtl, 1)}%`,
          segments: [
            {
              name: isRtl ? "شاغل فعال" : "Active",
              value: analytics.activeCount,
              color: ESP_CHART_PALETTE.emerald,
            },
            {
              name: isRtl ? "قطع همکاری" : "Separated",
              value: analytics.inactiveCount,
              color: ESP_CHART_PALETTE.rose,
            },
          ],
        },
        isDark,
        isRtl,
        size
      ),
    [analytics.activeCount, analytics.inactiveCount, analytics.retentionRate, isDark, isRtl]
  );

  const campusKpiRingOption = useCallback(
    (size: { width: number; height: number }) => {
      const parand = analytics.locationData[0];
      const tehran = analytics.locationData[1];
      return buildKpiRingOption(
        {
          centerText: `${formatChartNumber(parand?.share || 0, isRtl, 0)}%`,
          segments: [
            {
              name: isRtl ? "کارخانه پرند" : "Parand Plant",
              value: parand?.active || 0,
              color: ESP_CHART_PALETTE.brandBlue,
            },
            {
              name: isRtl ? "دفتر تهران" : "Tehran HQ",
              value: tehran?.active || 0,
              color: ESP_CHART_PALETTE.amber,
            },
          ],
        },
        isDark,
        isRtl,
        size
      );
    },
    [analytics.locationData, isDark, isRtl]
  );

  const leadershipKpiRingOption = useCallback(
    (size: { width: number; height: number }) => {
      const tokens = getEChartsThemeTokens(isDark, isRtl);
      const nonLead = Math.max(0, analytics.activeCount - analytics.leadershipCount);
      return buildKpiRingOption(
        {
          centerText: `${formatChartNumber(analytics.leadershipRatio, isRtl, 1)}%`,
          segments: [
            {
              name: isRtl ? "کادر مدیریت" : "Leadership",
              value: analytics.leadershipCount,
              color: ESP_CHART_PALETTE.indigo,
            },
            {
              name: isRtl ? "سایر شاغلین" : "Staff",
              value: nonLead,
              color: tokens.emptyTrack,
            },
          ],
        },
        isDark,
        isRtl,
        size
      );
    },
    [analytics.activeCount, analytics.leadershipCount, analytics.leadershipRatio, isDark, isRtl]
  );

  const insuranceKpiGaugeOption = useCallback(
    (size: { width: number; height: number }) =>
      buildKpiArcGaugeOption(
        {
          value: analytics.insuranceRatio,
          label: isRtl ? "پوشش بیمه" : "Insured",
          color: ESP_CHART_PALETTE.emerald,
          count: analytics.insuranceCount,
          total: analytics.activeCount,
        },
        isDark,
        isRtl,
        size
      ),
    [analytics.activeCount, analytics.insuranceCount, analytics.insuranceRatio, isDark, isRtl]
  );

  const handleSave = useCallback(async () => {
    try {
      await saveLayout();
      toast.success(tGrid("layoutSaved"));
    } catch {
      toast.error(tGrid("layoutSaveError"));
    }
  }, [saveLayout, tGrid]);

  const handleReset = useCallback(async () => {
    try {
      await resetLayout();
      toast.success(tGrid("layoutReset"));
    } catch {
      toast.error(tGrid("layoutResetError"));
    }
  }, [resetLayout, tGrid]);

  const getWidgetTitle = useCallback(
    (w: DashboardWidgetDefinition) => tGrid(w.titleKey as never),
    [tGrid]
  );
  const getWidgetDescription = useCallback(
    (w: DashboardWidgetDefinition) => tGrid(w.descriptionKey as never),
    [tGrid]
  );
  const getCategoryLabel = useCallback(
    (type: DashboardWidgetDefinition["type"]) => tGrid(`categories.${type}` as never),
    [tGrid]
  );

  const renderWidget = useCallback(
    (id: AdminWidgetId) => {
      switch (id) {
        case "kpi_active_workforce":
          return (
            <div className="p-2 sm:p-2.5 h-full flex flex-col justify-between gap-1">
              <div className="flex items-center justify-between gap-2 min-h-0">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="size-8 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25 shadow-2xs shrink-0">
                    <UserCheck className="size-4" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-foreground truncate">
                      {isRtl ? "کل کاربران و شاغلین" : "All Staff & Active"}
                    </div>
                    <div className="flex items-baseline gap-1.5 flex-wrap fa-num tabular-nums mt-0.5">
                      <span className="text-lg font-bold text-foreground leading-none">
                        {formatChartNumber(analytics.activeCount, isRtl)}
                      </span>
                      <span className="text-[10px] text-muted-foreground truncate">
                        {isRtl
                          ? `شاغل از ${formatChartNumber(analytics.totalHeadcount, true)}`
                          : `of ${formatChartNumber(analytics.totalHeadcount, false)} total`}
                      </span>
                      <span className="text-[9.5px] text-rose-600 dark:text-rose-400 font-medium">
                        • {formatChartNumber(analytics.inactiveCount, isRtl)} {isRtl ? "غیرفعال" : "inactive"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-[48px] h-[48px] shrink-0 esp-rgl-no-drag">
                  <LazyEChart
                    option={retentionKpiRingOption}
                    height="100%"
                    empty={!analytics.hasData}
                  />
                </div>
              </div>

              <GenderRatioStrip
                femalePrimaryPct={analytics.femaleTotalRatio}
                malePrimaryPct={analytics.maleTotalRatio}
                femalePrimarySub={
                  isRtl
                    ? `کل (${formatChartNumber(analytics.femaleTotal, true)})`
                    : `All (${analytics.femaleTotal})`
                }
                malePrimarySub={
                  isRtl
                    ? `کل (${formatChartNumber(analytics.maleTotal, true)})`
                    : `All (${analytics.maleTotal})`
                }
                femaleSecondaryText={
                  isRtl
                    ? `${formatChartNumber(analytics.femaleRatio, true, 1)}% شاغل (${formatChartNumber(analytics.femaleActive, true)})`
                    : `${formatChartNumber(analytics.femaleRatio, false, 1)}% Active (${analytics.femaleActive})`
                }
                maleSecondaryText={
                  isRtl
                    ? `${formatChartNumber(analytics.maleRatio, true, 1)}% شاغل (${formatChartNumber(analytics.maleActive, true)})`
                    : `${formatChartNumber(analytics.maleRatio, false, 1)}% Active (${analytics.maleActive})`
                }
                tooltip={
                  isRtl
                    ? `کل کاربران: خانم ${formatChartNumber(analytics.femaleTotalRatio, true, 1)}% (${formatChartNumber(analytics.femaleTotal, true)}) • آقا ${formatChartNumber(analytics.maleTotalRatio, true, 1)}% (${formatChartNumber(analytics.maleTotal, true)})\nشاغلین فعال: خانم ${formatChartNumber(analytics.femaleRatio, true, 1)}% (${formatChartNumber(analytics.femaleActive, true)}) • آقا ${formatChartNumber(analytics.maleRatio, true, 1)}% (${formatChartNumber(analytics.maleActive, true)})`
                    : `All Users: Female ${formatChartNumber(analytics.femaleTotalRatio, false, 1)}% (${analytics.femaleTotal}) • Male ${formatChartNumber(analytics.maleTotalRatio, false, 1)}% (${analytics.maleTotal})\nActive Staff: Female ${formatChartNumber(analytics.femaleRatio, false, 1)}% (${analytics.femaleActive}) • Male ${formatChartNumber(analytics.maleRatio, false, 1)}% (${analytics.maleActive})`
                }
              />
            </div>
          );

        case "kpi_campus_split": {
          const parand = analytics.locationData[0];
          const tehran = analytics.locationData[1];
          return (
            <div className="p-2.5 sm:p-3 h-full flex items-center justify-between gap-2.5">
              <div className="flex flex-col justify-between h-full min-w-0 flex-1 py-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-8 rounded-xl bg-gradient-to-br from-sky-500/20 to-sky-500/5 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-500/25 shadow-2xs shrink-0">
                    <MapPin className="size-4" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-foreground truncate">
                      {isRtl ? "توزیع محل خدمت" : "Campus Split"}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">
                      {isRtl ? "نسبت کارخانه و دفتر" : "Plant vs Head Office"}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1 fa-num">
                  <div className="flex items-center justify-between gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground truncate">
                      <span className="size-2 rounded-full bg-blue-600 shrink-0" />
                      <span>{isRtl ? "کارخانه پرند" : "Parand"}</span>
                    </span>
                    <span className="font-bold text-foreground">
                      {formatChartNumber(parand?.active || 0, isRtl)}{" "}
                      <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                        ({formatChartNumber(parand?.share || 0, isRtl, 1)}%)
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground truncate">
                      <span className="size-2 rounded-full bg-amber-500 shrink-0" />
                      <span>{isRtl ? "دفتر تهران" : "Tehran"}</span>
                    </span>
                    <span className="font-bold text-foreground">
                      {formatChartNumber(tehran?.active || 0, isRtl)}{" "}
                      <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                        ({formatChartNumber(tehran?.share || 0, isRtl, 1)}%)
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="w-[70px] h-[70px] shrink-0 esp-rgl-no-drag">
                <LazyEChart
                  option={campusKpiRingOption}
                  height="100%"
                  empty={!analytics.hasData}
                />
              </div>
            </div>
          );
        }

        case "kpi_leadership_balance":
          return (
            <div className="p-2 sm:p-2.5 h-full flex flex-col justify-between gap-1">
              <div className="flex items-center justify-between gap-2 min-h-0">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="size-8 rounded-xl bg-gradient-to-br from-indigo-500/20 to-indigo-500/5 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/25 shadow-2xs shrink-0">
                    <ShieldCheck className="size-4" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-1.5">
                      <span className="text-xs font-bold text-foreground truncate">
                        {isRtl ? "مدیریت و ترکیب جنسیت" : "Leadership & Gender"}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5 fa-num mt-0.5">
                      <span className="text-lg font-bold text-foreground leading-none">
                        {formatChartNumber(analytics.leadershipCount, isRtl)}
                      </span>
                      <span className="text-[10px] text-muted-foreground truncate">
                        {isRtl ? "مدیر و سرپرست فعال" : "Active Managers"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-[48px] h-[48px] shrink-0 esp-rgl-no-drag">
                  <LazyEChart
                    option={leadershipKpiRingOption}
                    height="100%"
                    empty={!analytics.hasData}
                  />
                </div>
              </div>

              <GenderRatioStrip
                femalePrimaryPct={analytics.femaleLeadershipRatio}
                malePrimaryPct={analytics.maleLeadershipRatio}
                femalePrimarySub={
                  isRtl
                    ? `مدیر (${formatChartNumber(analytics.femaleLeadership, true)})`
                    : `Leaders (${analytics.femaleLeadership})`
                }
                malePrimarySub={
                  isRtl
                    ? `مدیر (${formatChartNumber(analytics.maleLeadership, true)})`
                    : `Leaders (${analytics.maleLeadership})`
                }
                femaleSecondaryText={
                  isRtl
                    ? `${formatChartNumber(analytics.femaleTotalRatio, true, 1)}% کل (${formatChartNumber(analytics.femaleTotal, true)})`
                    : `${formatChartNumber(analytics.femaleTotalRatio, false, 1)}% All (${analytics.femaleTotal})`
                }
                maleSecondaryText={
                  isRtl
                    ? `${formatChartNumber(analytics.maleTotalRatio, true, 1)}% کل (${formatChartNumber(analytics.maleTotal, true)})`
                    : `${formatChartNumber(analytics.maleTotalRatio, false, 1)}% All (${analytics.maleTotal})`
                }
                tooltip={
                  isRtl
                    ? `مدیران و سرپرستان: خانم ${formatChartNumber(analytics.femaleLeadershipRatio, true, 1)}% (${formatChartNumber(analytics.femaleLeadership, true)}) • آقا ${formatChartNumber(analytics.maleLeadershipRatio, true, 1)}% (${formatChartNumber(analytics.maleLeadership, true)})\nکل کاربران: خانم ${formatChartNumber(analytics.femaleTotalRatio, true, 1)}% (${formatChartNumber(analytics.femaleTotal, true)}) • آقا ${formatChartNumber(analytics.maleTotalRatio, true, 1)}% (${formatChartNumber(analytics.maleTotal, true)})`
                    : `Leadership: Female ${formatChartNumber(analytics.femaleLeadershipRatio, false, 1)}% (${analytics.femaleLeadership}) • Male ${formatChartNumber(analytics.maleLeadershipRatio, false, 1)}% (${analytics.maleLeadership})\nAll Users: Female ${formatChartNumber(analytics.femaleTotalRatio, false, 1)}% (${analytics.femaleTotal}) • Male ${formatChartNumber(analytics.maleTotalRatio, false, 1)}% (${analytics.maleTotal})`
                }
              />
            </div>
          );

        case "kpi_insurance_stability":
          return (
            <div className="p-2.5 sm:p-3 h-full flex items-center justify-between gap-2.5">
              <div className="flex flex-col justify-between h-full min-w-0 flex-1 py-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-8 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25 shadow-2xs shrink-0">
                    <Briefcase className="size-4" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-foreground truncate">
                      {isRtl ? "پوشش بیمه و ثبات" : "Insurance & Stability"}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">
                      {isRtl ? "پرسنل تحت پوشش بیمه" : "Insured Active Staff"}
                    </div>
                  </div>
                </div>

                <div className="flex items-baseline gap-2 flex-wrap fa-num">
                  <span className="text-2xl font-bold text-foreground leading-none">
                    {formatChartNumber(analytics.insuranceCount, isRtl)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {formatChartNumber(analytics.deptMatrix.length, isRtl)}{" "}
                    {isRtl ? "واحد سازمانی" : "Depts"}
                  </span>
                </div>
              </div>

              <div className="w-[74px] h-[68px] shrink-0 esp-rgl-no-drag">
                <LazyEChart
                  option={insuranceKpiGaugeOption}
                  height="100%"
                  empty={!analytics.hasData}
                />
              </div>
            </div>
          );

        case "chart_department_comparison":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={deptTab === "chart" ? Layers : Users}
              title={
                deptTab === "chart"
                  ? isRtl
                    ? "مقایسه دپارتمان‌ها و ماندگاری"
                    : "Department Comparison & Retention"
                  : isRtl
                  ? "جدول تفصیلی دپارتمان‌ها"
                  : "Department Retention Matrix"
              }
              badge={`${formatChartNumber(processedDepts.length, isRtl)} ${isRtl ? "واحد" : "Units"}`}
              headerAction={
                <div className="flex items-center gap-1.5 esp-rgl-no-drag">
                  <div className="hidden lg:flex items-center gap-0.5 p-0.5 rounded-lg bg-muted/50">
                    {[
                      { id: "all", fa: "همه", en: "All" },
                      { id: "factory", fa: "کارخانه", en: "Factory" },
                      { id: "engineering", fa: "مهندسی", en: "Eng" },
                      { id: "admin", fa: "ستاد", en: "Admin" },
                      { id: "high_retention", fa: "۵۰٪+", en: "50%+" },
                    ].map((tab) => (
                      <Button
                        key={tab.id}
                        type="button"
                        size="xs"
                        variant={categoryFilter === tab.id ? "default" : "ghost"}
                        onClick={() =>
                          setCategoryFilter(
                            tab.id as
                              | "all"
                              | "factory"
                              | "engineering"
                              | "admin"
                              | "high_retention"
                          )
                        }
                        className="h-5 px-1.5 rounded-md text-[10px] font-semibold cursor-pointer"
                      >
                        {isRtl ? tab.fa : tab.en}
                      </Button>
                    ))}
                  </div>
                  <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-muted/60">
                    <Button
                      type="button"
                      size="xs"
                      variant={deptTab === "chart" ? "default" : "ghost"}
                      onClick={() => setDeptTab("chart")}
                      className="h-5 px-2 rounded-md text-[10px] font-semibold cursor-pointer"
                    >
                      {isRtl ? "نمودار" : "Chart"}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant={deptTab === "table" ? "default" : "ghost"}
                      onClick={() => setDeptTab("table")}
                      className="h-5 px-2 rounded-md text-[10px] font-semibold cursor-pointer"
                    >
                      {isRtl ? "جدول" : "Table"}
                    </Button>
                  </div>
                </div>
              }
              contentClassName={deptTab === "table" ? "p-0 overflow-hidden flex flex-col" : undefined}
            >
              {deptTab === "chart" ? (
                <LazyEChart
                  option={deptComboOption}
                  height="100%"
                  empty={!analytics.hasData || processedDepts.length === 0}
                />
              ) : (
                <div className="overflow-auto flex-1 min-h-0 custom-scrollbar">
                  <table className="w-full text-xs text-start border-collapse">
                    <thead className="bg-muted/80 backdrop-blur-xs sticky top-0 z-10 text-[10px] font-semibold text-muted-foreground border-b border-border/40">
                      <tr>
                        <th className="py-2 px-3 text-start w-8">#</th>
                        <th
                          className="py-2 px-3 text-start cursor-pointer hover:text-foreground select-none"
                          onClick={() => handleSort("nameFa")}
                        >
                          <div className="inline-flex items-center gap-1">
                            <span>{isRtl ? "دپارتمان سازمانی" : "Department"}</span>
                            {sortField === "nameFa" &&
                              (sortAsc ? (
                                <ChevronUp className="size-3" />
                              ) : (
                                <ChevronDown className="size-3" />
                              ))}
                          </div>
                        </th>
                        <th
                          className="py-2 px-2 text-center cursor-pointer hover:text-foreground select-none text-emerald-700 dark:text-emerald-400"
                          onClick={() => handleSort("active")}
                        >
                          <div className="inline-flex items-center gap-1 justify-center">
                            <span>{isRtl ? "شاغلین" : "Active"}</span>
                            {sortField === "active" &&
                              (sortAsc ? (
                                <ChevronUp className="size-3" />
                              ) : (
                                <ChevronDown className="size-3" />
                              ))}
                          </div>
                        </th>
                        <th
                          className="py-2 px-2 text-center cursor-pointer hover:text-foreground select-none text-rose-700 dark:text-rose-400"
                          onClick={() => handleSort("inactive")}
                        >
                          <div className="inline-flex items-center gap-1 justify-center">
                            <span>{isRtl ? "قطع همکاری" : "Separated"}</span>
                            {sortField === "inactive" &&
                              (sortAsc ? (
                                <ChevronUp className="size-3" />
                              ) : (
                                <ChevronDown className="size-3" />
                              ))}
                          </div>
                        </th>
                        <th
                          className="py-2 px-2 text-center cursor-pointer hover:text-foreground select-none"
                          onClick={() => handleSort("total")}
                        >
                          <div className="inline-flex items-center gap-1 justify-center">
                            <span>{isRtl ? "کل" : "Total"}</span>
                            {sortField === "total" &&
                              (sortAsc ? (
                                <ChevronUp className="size-3" />
                              ) : (
                                <ChevronDown className="size-3" />
                              ))}
                          </div>
                        </th>
                        <th
                          className="py-2 px-3 text-start cursor-pointer hover:text-foreground select-none w-44"
                          onClick={() => handleSort("retentionRate")}
                        >
                          <div className="inline-flex items-center gap-1">
                            <span>{isRtl ? "نرخ ماندگاری" : "Retention"}</span>
                            {sortField === "retentionRate" &&
                              (sortAsc ? (
                                <ChevronUp className="size-3" />
                              ) : (
                                <ChevronDown className="size-3" />
                              ))}
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {processedDepts.map((d, idx) => (
                        <tr key={d.nameFa} className="hover:bg-muted/40 transition-colors">
                          <td className="py-1.5 px-3 text-muted-foreground fa-num text-[10px]">
                            {formatChartNumber(idx + 1, isRtl)}
                          </td>
                          <td className="py-1.5 px-3 font-semibold text-foreground text-[11px]">
                            {isRtl ? d.nameFa : d.nameEn}
                          </td>
                          <td className="py-1.5 px-2 text-center font-bold text-emerald-600 dark:text-emerald-400 fa-num">
                            {formatChartNumber(d.active, isRtl)}
                          </td>
                          <td className="py-1.5 px-2 text-center font-semibold text-rose-600 dark:text-rose-400 fa-num">
                            {formatChartNumber(d.inactive, isRtl)}
                          </td>
                          <td className="py-1.5 px-2 text-center font-semibold text-foreground fa-num">
                            {formatChartNumber(d.total, isRtl)}
                          </td>
                          <td className="py-1.5 px-3">
                            <div className="flex items-center gap-2">
                              <Progress
                                value={d.retentionRate}
                                className={cn(
                                  "h-1.5 w-20 rounded-full bg-muted/60",
                                  d.retentionRate >= 60
                                    ? "[&>div]:bg-emerald-500"
                                    : d.retentionRate >= 45
                                    ? "[&>div]:bg-primary"
                                    : d.retentionRate >= 35
                                    ? "[&>div]:bg-amber-500"
                                    : "[&>div]:bg-rose-500"
                                )}
                              />
                              <span className="font-semibold fa-num text-[11px]">
                                {formatChartNumber(d.retentionRate, isRtl, 1)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </ChartCard>
          );

        case "chart_retention_gauge":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={
                retentionTab === "gauge"
                  ? Gauge
                  : retentionTab === "campus"
                  ? Building2
                  : TrendingUp
              }
              title={
                retentionTab === "gauge"
                  ? isRtl
                    ? "شاخص ماندگاری کل"
                    : "Retention Index"
                  : retentionTab === "campus"
                  ? isRtl
                    ? "تراز پردیس‌ها"
                    : "Campus Comparison"
                  : isRtl
                  ? "روند سوابق استخدامی"
                  : "Hiring Cohort Trend"
              }
              headerAction={
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-muted/60 esp-rgl-no-drag">
                  <Button
                    type="button"
                    size="xs"
                    variant={retentionTab === "gauge" ? "default" : "ghost"}
                    onClick={() => setRetentionTab("gauge")}
                    className="h-5 px-2 rounded-md text-[10px] font-semibold cursor-pointer"
                  >
                    {isRtl ? "ماندگاری" : "Retention"}
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={retentionTab === "campus" ? "default" : "ghost"}
                    onClick={() => setRetentionTab("campus")}
                    className="h-5 px-2 rounded-md text-[10px] font-semibold cursor-pointer"
                  >
                    {isRtl ? "پردیس‌ها" : "Campuses"}
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={retentionTab === "cohort" ? "default" : "ghost"}
                    onClick={() => setRetentionTab("cohort")}
                    className="h-5 px-2 rounded-md text-[10px] font-semibold cursor-pointer"
                  >
                    {isRtl ? "استخدام" : "Cohorts"}
                  </Button>
                </div>
              }
            >
              {retentionTab === "gauge" ? (
                <LazyEChart
                  option={retentionGaugeOption}
                  height="100%"
                  empty={!analytics.hasData}
                />
              ) : retentionTab === "campus" ? (
                <LazyEChart
                  option={campusBarOption}
                  height="100%"
                  empty={!analytics.hasData || analytics.locationData.length === 0}
                />
              ) : (
                <LazyEChart
                  option={cohortTrendOption}
                  height="100%"
                  empty={!analytics.hasData || analytics.cohortTrend.length === 0}
                  emptyLabel={
                    isRtl
                      ? "تاریخ استخدام کافی برای ترسیم روند ثبت نشده است"
                      : "Insufficient employment date records"
                  }
                />
              )}
            </ChartCard>
          );

        case "chart_education_pyramid":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={compositionTab === "education" ? GraduationCap : PieChartIcon}
              title={
                compositionTab === "education"
                  ? isRtl
                    ? "هرم تحصیلی شاغلین"
                    : "Education Competency"
                  : isRtl
                  ? "ترکیب انواع قرارداد"
                  : "Contract Distribution"
              }
              badge={`${formatChartNumber(analytics.activeCount, isRtl)} ${isRtl ? "نفر" : "pax"}`}
              headerAction={
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-muted/60 esp-rgl-no-drag">
                  <Button
                    type="button"
                    size="xs"
                    variant={compositionTab === "education" ? "default" : "ghost"}
                    onClick={() => setCompositionTab("education")}
                    className="h-5 px-2 rounded-md text-[10px] font-semibold cursor-pointer"
                  >
                    {isRtl ? "تحصیلات" : "Education"}
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={compositionTab === "contract" ? "default" : "ghost"}
                    onClick={() => setCompositionTab("contract")}
                    className="h-5 px-2 rounded-md text-[10px] font-semibold cursor-pointer"
                  >
                    {isRtl ? "قراردادها" : "Contracts"}
                  </Button>
                </div>
              }
              contentClassName={
                compositionTab === "education" ? "flex flex-col gap-1.5" : undefined
              }
            >
              {compositionTab === "education" ? (
                <>
                  <div className="grid grid-cols-5 gap-1.5 shrink-0">
                    {[
                      {
                        Icon: GraduationCap,
                        colorClass:
                          "bg-violet-500/[0.08] text-violet-700 dark:text-violet-300 border-violet-500/25",
                        iconBg:
                          "bg-gradient-to-br from-violet-500/25 to-purple-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30",
                        shortFa: "ارشد/دکتری",
                        shortEn: "MSc/PhD",
                      },
                      {
                        Icon: Award,
                        colorClass:
                          "bg-blue-500/[0.08] text-blue-700 dark:text-blue-300 border-blue-500/25",
                        iconBg:
                          "bg-gradient-to-br from-blue-500/25 to-indigo-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30",
                        shortFa: "کارشناسی",
                        shortEn: "BSc",
                      },
                      {
                        Icon: BookOpen,
                        colorClass:
                          "bg-sky-500/[0.08] text-sky-700 dark:text-sky-300 border-sky-500/25",
                        iconBg:
                          "bg-gradient-to-br from-sky-500/25 to-cyan-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30",
                        shortFa: "کاردانی",
                        shortEn: "Assoc",
                      },
                      {
                        Icon: ScrollText,
                        colorClass:
                          "bg-emerald-500/[0.08] text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
                        iconBg:
                          "bg-gradient-to-br from-emerald-500/25 to-teal-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30",
                        shortFa: "دیپلم",
                        shortEn: "Diploma",
                      },
                      {
                        Icon: Wrench,
                        colorClass:
                          "bg-amber-500/[0.08] text-amber-700 dark:text-amber-300 border-amber-500/25",
                        iconBg:
                          "bg-gradient-to-br from-amber-500/25 to-orange-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30",
                        shortFa: "مهارتی",
                        shortEn: "Vocational",
                      },
                    ].map((tier, idx) => {
                      const d = analytics.degreeData[idx];
                      const TierIcon = tier.Icon;
                      return (
                        <div
                          key={tier.shortEn}
                          title={
                            d
                              ? `${isRtl ? d.labelFa : d.labelEn}: ${formatChartNumber(d.count, isRtl)} (${formatChartNumber(d.share, isRtl, 1)}%)`
                              : undefined
                          }
                          className={cn(
                            "flex items-center justify-center gap-1.5 px-1.5 py-1 rounded-xl border text-[10px] fa-num min-w-0 select-none shadow-2xs",
                            tier.colorClass
                          )}
                        >
                          <div
                            className={cn(
                              "size-5 rounded-md border flex items-center justify-center shrink-0",
                              tier.iconBg
                            )}
                          >
                            <TierIcon className="size-3.5" strokeWidth={2.2} />
                          </div>
                          <span className="truncate hidden xl:inline font-semibold">
                            {isRtl ? tier.shortFa : tier.shortEn}
                          </span>
                          <span className="font-bold shrink-0">
                            {formatChartNumber(d?.share || 0, isRtl, 0)}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex-1 min-h-0">
                    <LazyEChart
                      option={degreeBarOption}
                      height="100%"
                      empty={!analytics.hasData}
                    />
                  </div>
                </>
              ) : (
                <LazyEChart
                  option={contractDonutOption}
                  height="100%"
                  empty={!analytics.hasData || analytics.contractData.length === 0}
                />
              )}
            </ChartCard>
          );
      }
    },
    [
      analytics,
      campusBarOption,
      campusKpiRingOption,
      categoryFilter,
      cohortTrendOption,
      compositionTab,
      contractDonutOption,
      degreeBarOption,
      deptComboOption,
      deptTab,
      handleSort,
      insuranceKpiGaugeOption,
      isRtl,
      leadershipKpiRingOption,
      processedDepts,
      retentionGaugeOption,
      retentionKpiRingOption,
      retentionTab,
      sortAsc,
      sortField,
    ]
  );

  return (
    <div className="flex flex-col w-full max-w-[1680px] mx-auto gap-2 p-0.5 sm:p-1 lg:h-[calc(100dvh-var(--header-height)-var(--footer-height)-2rem)] xl:h-[calc(100dvh-var(--header-height)-var(--footer-height)-2.25rem)] lg:overflow-hidden animate-in fade-in duration-150">
      {/* ── 1. Compact Single-Line Executive Header & Toolbar ── */}
      <div className="rounded-xl bg-card/85 backdrop-blur-xl border border-border/60 px-3 py-1.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <BarChart3 className="size-4" />
            </div>
            <h1 className="text-xs sm:text-sm font-bold text-foreground tracking-tight truncate">
              {isRtl
                ? "داشبورد تحلیلی سرمایه انسانی"
                : "Executive HR Analytics Cockpit"}
            </h1>
            <Badge
              variant="outline"
              className="text-[10px] h-5 px-1.5 bg-primary/10 text-primary border-primary/30 fa-num font-semibold shrink-0"
            >
              {formatChartNumber(analytics.totalHeadcount, isRtl)}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            <div className="relative w-36 sm:w-44">
              <Search className="absolute start-2 top-1/2 -translate-y-1/2 size-3 text-muted-foreground pointer-events-none" />
              <Input
                value={deptSearch}
                onChange={(e) => setDeptSearch(e.target.value)}
                placeholder={isRtl ? "جستجوی دپارتمان..." : "Search dept..."}
                className="h-7 text-[11px] ps-7 pe-6 rounded-lg bg-muted/40 border-border/50"
              />
              {deptSearch && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setDeptSearch("")}
                  className="absolute end-1 top-1/2 -translate-y-1/2 size-5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3" />
                </Button>
              )}
            </div>

            <DashboardToolbar
              isEditing={isEditing}
              isSaving={isSaving}
              canAddWidgets={availableToAdd.length > 0}
              onEdit={enterEditMode}
              onOpenLibrary={() => setLibraryOpen(true)}
              onSave={handleSave}
              onCancel={cancelEditMode}
              onReset={handleReset}
              labels={{
                editDashboard: tGrid("editDashboard"),
                addWidget: tGrid("addWidget"),
                saveLayout: tGrid("saveLayout"),
                cancelChanges: tGrid("cancelChanges"),
                resetLayout: tGrid("resetLayout"),
              }}
            />

            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/admin/org-chart")}
              className="h-7 px-2.5 rounded-lg border-border/60 text-[11px] font-semibold gap-1 cursor-pointer"
            >
              <Network className="size-3.5 text-primary" />
              <span className="hidden md:inline">
                {isRtl ? "چارت سازمانی" : "Org Chart"}
              </span>
            </Button>

            <Button
              variant="default"
              size="sm"
              onClick={() => router.push("/admin/users")}
              className="h-7 px-2.5 rounded-lg text-[11px] font-semibold gap-1 cursor-pointer"
            >
              <TableProperties className="size-3.5" />
              <span>{isRtl ? "جدول پرسنل" : "Personnel"}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ── 2. React Grid Layout Responsive Workspace ── */}
      <div ref={gridWrapperRef} className="flex-1 min-h-0 p-0.5 overflow-y-auto lg:overflow-hidden">
        <DashboardGrid
          layouts={layouts}
          activeWidgets={activeWidgets}
          isEditing={isEditing}
          isRtl={isRtl}
          rowHeight={dynamicRowHeight}
          margin={[10, 10]}
          onLayoutsChange={onLayoutsChange}
          onRemoveWidget={removeWidget}
          getWidgetTitle={getWidgetTitle}
          renderWidget={renderWidget}
          labels={{
            dragToMove: tGrid("dragToMove"),
            removeWidget: tGrid("removeWidget"),
          }}
        />
      </div>

      {/* ── 3. Add Widget Library Dialog ── */}
      <WidgetLibrary
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        availableWidgets={availableToAdd}
        onAddWidget={addWidget}
        getTitle={getWidgetTitle}
        getDescription={getWidgetDescription}
        getCategoryLabel={getCategoryLabel}
        labels={{
          libraryTitle: tGrid("libraryTitle"),
          libraryDescription: tGrid("libraryDescription"),
          addButton: tGrid("addButton"),
          allAddedEmpty: tGrid("allAddedEmpty"),
        }}
      />
    </div>
  );
}
