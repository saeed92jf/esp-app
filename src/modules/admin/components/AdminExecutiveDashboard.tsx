"use client";

import React, { useCallback, useMemo, useState } from "react";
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
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import type { User } from "../types/admin.types";
import { ChartCard } from "./charts/ChartCard";
import { formatChartNumber } from "./charts/echarts-theme";
import { computeExecutiveAnalytics } from "./charts/executive-analytics";
import {
  buildCampusBarOption,
  buildCohortTrendOption,
  buildContractDonutOption,
  buildDegreeBarOption,
  buildDepartmentComparisonOption,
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
      <div className="w-full h-full min-h-[120px] rounded-xl bg-muted/30 animate-pulse" />
    ),
  }
);

const DASHBOARD_ID = "admin-executive";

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

  const deptComboOption = useMemo(
    () => buildDepartmentComparisonOption(processedDepts, isDark, isRtl),
    [processedDepts, isDark, isRtl]
  );

  const retentionGaugeOption = useMemo(
    () => buildRetentionGaugeOption(analytics.retentionRate, isDark, isRtl),
    [analytics.retentionRate, isDark, isRtl]
  );

  const degreeBarOption = useMemo(
    () => buildDegreeBarOption(analytics.degreeData, isDark, isRtl),
    [analytics.degreeData, isDark, isRtl]
  );

  const contractDonutOption = useMemo(
    () => buildContractDonutOption(analytics.contractData, isDark, isRtl),
    [analytics.contractData, isDark, isRtl]
  );

  const campusBarOption = useMemo(
    () => buildCampusBarOption(analytics.locationData, isDark, isRtl),
    [analytics.locationData, isDark, isRtl]
  );

  const cohortTrendOption = useMemo(
    () => buildCohortTrendOption(analytics.cohortTrend, isDark, isRtl),
    [analytics.cohortTrend, isDark, isRtl]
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
            <div className="p-3.5 h-full flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
                    <UserCheck className="size-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {isRtl ? "شاغلین فعال" : "Active Workforce"}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {isRtl ? "کل پرونده‌های فعال" : "Active Staff"}
                    </div>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="text-[10px] h-5 px-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25 fa-num font-semibold"
                >
                  {formatChartNumber(analytics.retentionRate, isRtl, 1)}%{" "}
                  {isRtl ? "ماندگاری" : "Retention"}
                </Badge>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground fa-num">
                  {formatChartNumber(analytics.activeCount, isRtl)}
                </span>
                <span className="text-[11px] text-muted-foreground fa-num">
                  {isRtl
                    ? `${formatChartNumber(analytics.inactiveCount, true)} قطع همکاری`
                    : `${formatChartNumber(analytics.inactiveCount, false)} separated`}
                </span>
              </div>
            </div>
          );

        case "kpi_campus_split":
          return (
            <div className="p-3.5 h-full flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-500/20">
                    <MapPin className="size-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {isRtl ? "توزیع محل خدمت" : "Campus Split"}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {isRtl ? "کارخانه پرند / دفتر تهران" : "Parand / Tehran"}
                    </div>
                  </div>
                </div>
                <Building2 className="size-4 text-muted-foreground/60" />
              </div>
              <div className="flex items-baseline justify-between gap-2 fa-num">
                <div className="text-sm font-bold text-foreground">
                  {formatChartNumber(analytics.locationData[0]?.active || 0, isRtl)}{" "}
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {isRtl ? "کارخانه" : "Plant"}
                  </span>
                </div>
                <div className="text-sm font-bold text-foreground">
                  {formatChartNumber(analytics.locationData[1]?.active || 0, isRtl)}{" "}
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {isRtl ? "تهران" : "HQ"}
                  </span>
                </div>
              </div>
            </div>
          );

        case "kpi_leadership_balance":
          return (
            <div className="p-3.5 h-full flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                    <ShieldCheck className="size-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {isRtl ? "کادر مدیریت و ترکیب" : "Leadership & Balance"}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {isRtl ? "مدیران و سرپرستان فعال" : "Active Managers & Leads"}
                    </div>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="text-[10px] h-5 px-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25 fa-num font-semibold"
                >
                  {formatChartNumber(analytics.leadershipRatio, isRtl, 1)}%
                </Badge>
              </div>
              <div className="flex items-baseline justify-between fa-num">
                <span className="text-2xl font-bold text-foreground">
                  {formatChartNumber(analytics.leadershipCount, isRtl)}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {formatChartNumber(analytics.maleActive, isRtl)} {isRtl ? "آقا" : "M"} /{" "}
                  {formatChartNumber(analytics.femaleActive, isRtl)} {isRtl ? "خانم" : "F"}
                </span>
              </div>
            </div>
          );

        case "kpi_insurance_stability":
          return (
            <div className="p-3.5 h-full flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                    <Briefcase className="size-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {isRtl ? "پوشش بیمه و ثبات" : "Insurance & Stability"}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {isRtl ? "پرسنل تحت پوشش بیمه" : "Insured Active Staff"}
                    </div>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="text-[10px] h-5 px-2 bg-primary/10 text-primary border-primary/25 fa-num font-semibold"
                >
                  {formatChartNumber(analytics.insuranceRatio, isRtl, 1)}%
                </Badge>
              </div>
              <div className="flex items-baseline justify-between fa-num">
                <span className="text-2xl font-bold text-foreground">
                  {formatChartNumber(analytics.insuranceCount, isRtl)}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {formatChartNumber(analytics.deptMatrix.length, isRtl)}{" "}
                  {isRtl ? "واحد سازمانی" : "Departments"}
                </span>
              </div>
            </div>
          );

        case "chart_department_comparison":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={Layers}
              title={
                isRtl
                  ? "مقایسه دپارتمان‌ها: شاغلین فعال، قطع همکاری و نرخ ماندگاری"
                  : "Department Comparison: Active, Separated & Retention %"
              }
              subtitle={
                isRtl
                  ? "۱۰ دپارتمان برتر بر اساس فیلتر انتخاب‌شده"
                  : "Top 10 departments matching active filter"
              }
              badge={`${formatChartNumber(processedDepts.length, isRtl)} ${isRtl ? "واحد" : "Units"}`}
              headerAction={
                <div className="hidden md:flex items-center gap-1 esp-rgl-no-drag">
                  {[
                    { id: "all", fa: "همه", en: "All" },
                    { id: "factory", fa: "کارخانه", en: "Factory" },
                    { id: "engineering", fa: "مهندسی", en: "Engineering" },
                    { id: "admin", fa: "ستاد", en: "Admin" },
                    { id: "high_retention", fa: "۵۰٪+", en: "50%+" },
                  ].map((tab) => (
                    <Button
                      key={tab.id}
                      type="button"
                      size="xs"
                      variant={categoryFilter === tab.id ? "default" : "outline"}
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
                      className="h-6 px-2 rounded-lg text-[10px] font-semibold cursor-pointer"
                    >
                      {isRtl ? tab.fa : tab.en}
                    </Button>
                  ))}
                </div>
              }
            >
              <LazyEChart
                option={deptComboOption}
                height="100%"
                empty={!analytics.hasData || processedDepts.length === 0}
              />
            </ChartCard>
          );

        case "chart_retention_gauge":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={Gauge}
              title={isRtl ? "شاخص ماندگاری کل" : "Retention Index"}
              subtitle={
                isRtl ? "وضعیت نگهداشت سرمایه انسانی" : "Overall workforce retention"
              }
            >
              <LazyEChart
                option={retentionGaugeOption}
                height="100%"
                empty={!analytics.hasData}
              />
            </ChartCard>
          );

        case "chart_campus_bar":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={Building2}
              title={isRtl ? "تراز پردیس‌ها" : "Campus Comparison"}
              subtitle={isRtl ? "کارخانه پرند و دفتر تهران" : "Parand Plant vs Tehran HQ"}
            >
              <LazyEChart
                option={campusBarOption}
                height="100%"
                empty={!analytics.hasData || analytics.locationData.length === 0}
              />
            </ChartCard>
          );

        case "chart_education_pyramid":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={GraduationCap}
              title={isRtl ? "هرم تحصیلی شاغلین" : "Education Competency"}
              subtitle={isRtl ? "توزیع مدارک تحصیلی پرسنل فعال" : "Active staff by degree"}
              badge={`${formatChartNumber(analytics.activeCount, isRtl)} ${isRtl ? "نفر" : "pax"}`}
            >
              <LazyEChart
                option={degreeBarOption}
                height="100%"
                empty={!analytics.hasData}
              />
            </ChartCard>
          );

        case "chart_contract_donut":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={PieChartIcon}
              title={isRtl ? "ترکیب انواع قرارداد" : "Contract Distribution"}
              subtitle={isRtl ? "سهم قراردادهای فعال پرسنل" : "Active contract share"}
            >
              <LazyEChart
                option={contractDonutOption}
                height="100%"
                empty={!analytics.hasData || analytics.contractData.length === 0}
              />
            </ChartCard>
          );

        case "chart_cohort_trend":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={TrendingUp}
              title={isRtl ? "روند سوابق استخدامی (سالانه)" : "Hiring Cohort Trend"}
              subtitle={
                isRtl
                  ? "پراکندگی سال ورود پرسنل فعال و منفصل"
                  : "Staff distribution by onboarding year"
              }
            >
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
            </ChartCard>
          );

        case "table_department_matrix":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={Users}
              title={isRtl ? "جدول تفصیلی دپارتمان‌ها" : "Department Retention Matrix"}
              subtitle={
                isRtl
                  ? "مرتب‌سازی بر اساس شاغلین فعال، قطع همکاری و نرخ ماندگاری"
                  : "Sortable breakdown of active headcount, separations, and retention"
              }
              badge={`${formatChartNumber(processedDepts.length, isRtl)} ${isRtl ? "دپارتمان" : "Depts"}`}
              contentClassName="p-0 overflow-hidden flex flex-col"
            >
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
                          {idx + 1}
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
            </ChartCard>
          );
      }
    },
    [
      analytics,
      campusBarOption,
      categoryFilter,
      cohortTrendOption,
      contractDonutOption,
      degreeBarOption,
      deptComboOption,
      handleSort,
      isRtl,
      processedDepts,
      retentionGaugeOption,
      sortAsc,
      sortField,
    ]
  );

  return (
    <div className="flex flex-col w-full max-w-[1680px] mx-auto gap-3 p-0.5 sm:p-1.5 animate-in fade-in duration-150">
      {/* ── 1. Executive Header & RGL Editing Toolbar ── */}
      <div className="relative overflow-hidden rounded-2xl bg-card/85 backdrop-blur-xl border border-border/60 px-4 py-3 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <BarChart3 className="size-5" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-bold text-foreground tracking-tight truncate">
                  {isRtl
                    ? "داشبورد تحلیلی سرمایه انسانی"
                    : "Executive HR Analytics Cockpit"}
                </h1>
                <Badge
                  variant="outline"
                  className="text-[10px] h-5 px-2 bg-primary/10 text-primary border-primary/30 fa-num font-semibold"
                >
                  {isRtl
                    ? `${formatChartNumber(analytics.totalHeadcount, true)} رکورد پرسنلی`
                    : `${formatChartNumber(analytics.totalHeadcount, false)} Records`}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {isRtl
                  ? "تحلیل زنده نرخ ماندگاری، توزیع دپارتمان‌ها، مدارک تحصیلی و ترکیب استخدامی با چیدمان منعطف"
                  : "Live workforce intelligence with customizable grid layout & Apache ECharts"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <div className="relative w-44 sm:w-52">
              <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
              <Input
                value={deptSearch}
                onChange={(e) => setDeptSearch(e.target.value)}
                placeholder={isRtl ? "جستجوی دپارتمان..." : "Search department..."}
                className="h-8 text-xs ps-8 pe-7 rounded-xl bg-muted/40 border-border/50"
              />
              {deptSearch && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setDeptSearch("")}
                  className="absolute end-1.5 top-1/2 -translate-y-1/2 size-5 text-muted-foreground hover:text-foreground cursor-pointer"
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
              className="h-8 px-3 rounded-xl border-border/60 text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Network className="size-3.5 text-primary" />
              <span className="hidden sm:inline">
                {isRtl ? "چارت سازمانی" : "Org Chart"}
              </span>
            </Button>

            <Button
              variant="default"
              size="sm"
              onClick={() => router.push("/admin/users")}
              className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <TableProperties className="size-3.5" />
              <span>{isRtl ? "جدول پرسنل" : "Personnel"}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ── 2. React Grid Layout Responsive Workspace ── */}
      <DashboardGrid
        layouts={layouts}
        activeWidgets={activeWidgets}
        isEditing={isEditing}
        isRtl={isRtl}
        onLayoutsChange={onLayoutsChange}
        onRemoveWidget={removeWidget}
        getWidgetTitle={getWidgetTitle}
        renderWidget={renderWidget}
        labels={{
          dragToMove: tGrid("dragToMove"),
          removeWidget: tGrid("removeWidget"),
        }}
      />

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
