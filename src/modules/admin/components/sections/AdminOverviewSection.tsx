"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Link, useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import {
  UserCircle2,
  UserPlus,
  Mail,
  Phone,
  IdCard,
  Calendar,
  Building2,
  UserCheck,
  PhoneCall,
  GraduationCap,
  ShieldCheck,
  CreditCard,
  FolderKanban,
  Clock,
  CheckCircle2,
  PlusCircle,
  ExternalLink,
  BarChart2,
  Activity,
  KeyRound,
  Radar,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { formatPersonName, formatRoleName } from "@/lib/person-names";
import { resolveDegreeLabel, resolveStudyFieldLabel } from "@/config/profile-options";
import { getLocalizedDepartmentName, getLocalizedJobTitle } from "../AdminUsersTable";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { newTasksService, type NewTask } from "@/modules/tasks/services/new-tasks.service";
import { useAdmin } from "../../hooks/useAdmin";
import { AdminUserSearchAvatars } from "../AdminUserSearchAvatars";
import { AdminActivities, type ActivityHeatmapData } from "../AdminActivities";
import { ChartCard } from "../charts/ChartCard";
import { formatChartNumber } from "../charts/echarts-theme";
import { DashboardGrid } from "../../dashboard/components/DashboardGrid";
import { DashboardToolbar } from "../../dashboard/components/DashboardToolbar";
import { WidgetLibrary } from "../../dashboard/components/WidgetLibrary";
import { useDashboardLayout } from "../../dashboard/hooks/useDashboardLayout";
import { useDashboardWidgets } from "../../dashboard/hooks/useDashboardWidgets";
import type { AdminWidgetId, DashboardWidgetDefinition } from "../../dashboard/types/dashboard.types";
import {
  buildUserDailyActivityBarOption,
  buildUserModuleCoverageOption,
  buildUserPulseRadarOption,
  buildUserTaskCompletionGaugeOption,
  buildUserWorkFormatDonutOption,
} from "../../dashboard/utils/user-info-chart-options";

const LazyEChart = dynamic(
  () => import("../charts/BaseEChart").then((m) => m.BaseEChart),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[90px] rounded-xl bg-muted/30 animate-pulse" />
    ),
  }
);

const USER_INFO_DASHBOARD_ID = "admin-user-info";

export function AdminOverviewSection() {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { user: currentUser } = useAuth();
  const t = useTranslations("Admin");
  const tMenu = useTranslations("Menu");
  const tGrid = useTranslations("Admin.dashboardGrid");

  const {
    users,
    selectedUser,
    setSelectedUser,
    setUserToEdit,
    availableModules,
  } = useAdmin();

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [activityTab, setActivityTab] = useState<"heatmap" | "daily">("heatmap");
  const [accessTab, setAccessTab] = useState<"modules" | "workformat">("modules");
  const [allTasks, setAllTasks] = useState<NewTask[]>([]);
  const [heatmapData, setHeatmapData] = useState<ActivityHeatmapData | null>(null);
  const gridWrapperRef = useRef<HTMLDivElement | null>(null);
  const [dynamicRowHeight, setDynamicRowHeight] = useState<number>(48);

  useEffect(() => {
    const el = gridWrapperRef.current;
    if (!el) return;
    const updateHeight = () => {
      const h = el.clientHeight;
      if (h > 200) {
        const computed = Math.max(36, Math.floor((h - 9 * 10) / 10));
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
  } = useDashboardLayout(USER_INFO_DASHBOARD_ID, currentUser?.role);

  const { availableToAdd, activeWidgets } = useDashboardWidgets(
    visibleWidgetIds,
    currentUser?.role,
    USER_INFO_DASHBOARD_ID
  );

  useEffect(() => {
    let mounted = true;
    newTasksService
      .getTasks()
      .then((res) => {
        if (mounted) setAllTasks(res || []);
      })
      .catch(() => {
        if (mounted) setAllTasks([]);
      });
    return () => {
      mounted = false;
    };
  }, [selectedUser?.id]);

  useEffect(() => {
    let mounted = true;
    const uid = selectedUser?.id;
    if (!uid) {
      setHeatmapData(null);
      return;
    }
    fetch(`/api/admin/users/${encodeURIComponent(uid)}/activity-heatmap`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (mounted && d?.matrix) setHeatmapData(d);
      })
      .catch(() => {
        if (mounted) setHeatmapData(null);
      });
    return () => {
      mounted = false;
    };
  }, [selectedUser?.id]);

  const userTasks = useMemo(() => {
    if (!selectedUser) return [];
    const uid = (selectedUser.id || "").toLowerCase();
    const uname = (
      selectedUser.fullNameFa ||
      selectedUser.fullName ||
      selectedUser.name ||
      ""
    ).toLowerCase();
    const uemail = (selectedUser.email || "").toLowerCase();
    const uemailPrefix = uemail ? uemail.split("@")[0] : "";

    return allTasks.filter((task) => {
      const isAssignee = task.assignees?.some((a) => {
        const aid = (a.userId || "").toLowerCase();
        const aname = (a.name || "").toLowerCase();
        const aemail = (a.email || "").toLowerCase();
        return (
          (aid && (aid === uid || aid.includes(uid) || uid.includes(aid))) ||
          (aname && (aname.includes(uname) || uname.includes(aname))) ||
          (aemail && (aemail === uemail || aemail.startsWith(uemailPrefix)))
        );
      });
      const isCreator =
        task.created_by &&
        (task.created_by.toLowerCase() === uid ||
          (task.created_by_name && task.created_by_name.toLowerCase().includes(uname)));
      return isAssignee || isCreator;
    });
  }, [allTasks, selectedUser]);

  const taskStats = useMemo(() => {
    return {
      total: userTasks.length,
      todo: userTasks.filter((tk) => tk.status === "todo" || !tk.status).length,
      inProgress: userTasks.filter((tk) => tk.status === "in_progress").length,
      review: userTasks.filter((tk) => tk.status === "review").length,
      done: userTasks.filter((tk) => tk.status === "done").length,
    };
  }, [userTasks]);

  const moduleCoverage = useMemo(() => {
    const isAdmin = selectedUser?.role === "superadmin" || selectedUser?.role === "admin";
    let total = 0;
    let granted = 0;
    const grantedLabels: string[] = [];
    for (const mod of availableModules) {
      if (!mod.items || mod.items.length === 0) {
        total++;
        if (
          isAdmin ||
          selectedUser?.modulesAccess?.some((m) => m.moduleId === mod.id && m.hasAccess)
        ) {
          granted++;
          grantedLabels.push(tMenu(`sections.${mod.labelKey}` as never) || mod.labelKey);
        }
      } else {
        for (const item of mod.items) {
          total++;
          if (
            isAdmin ||
            selectedUser?.modulesAccess?.some((m) => m.moduleId === item.href && m.hasAccess)
          ) {
            granted++;
            grantedLabels.push(tMenu(`items.${item.labelKey}` as never) || item.labelKey);
          }
        }
      }
    }
    return { granted, total, grantedLabels };
  }, [availableModules, selectedUser, tMenu]);

  const profileCompletenessPct = useMemo(() => {
    if (!selectedUser) return 0;
    const fields = [
      selectedUser.nationalId,
      selectedUser.phone || selectedUser.mobile,
      selectedUser.email,
      selectedUser.department,
      selectedUser.jobTitle || selectedUser.jobPosition,
      selectedUser.education || selectedUser.educationDegree,
      selectedUser.employmentDate || selectedUser.joinedAt,
      selectedUser.shebaNumber || selectedUser.bankAccount,
      selectedUser.insuranceNumber,
      selectedUser.directManager || selectedUser.manager,
    ];
    const filled = fields.filter((v) => Boolean(v && String(v).trim() && v !== "-")).length;
    return Math.round((filled / fields.length) * 100);
  }, [selectedUser]);

  const pulseScores = useMemo(() => {
    const presencePct = heatmapData
      ? Math.min(100, Math.round((heatmapData.totalWeeklyHours / 44) * 100))
      : selectedUser?.isOnline || selectedUser?.status === "online"
      ? 65
      : 20;
    const taskPct =
      taskStats.total > 0 ? Math.round((taskStats.done / taskStats.total) * 100) : 50;
    const accessPct =
      moduleCoverage.total > 0
        ? Math.round((moduleCoverage.granted / moduleCoverage.total) * 100)
        : 0;
    const days = selectedUser?.daysInCompany || 365;
    const tenurePct = Math.min(100, Math.max(15, Math.round((days / 1095) * 100)));
    return {
      presencePct,
      taskPct,
      accessPct,
      profilePct: profileCompletenessPct,
      tenurePct,
    };
  }, [
    heatmapData,
    moduleCoverage.granted,
    moduleCoverage.total,
    profileCompletenessPct,
    selectedUser?.daysInCompany,
    selectedUser?.isOnline,
    selectedUser?.status,
    taskStats.done,
    taskStats.total,
  ]);

  const radarOption = useCallback(
    (size: { width: number; height: number }) =>
      buildUserPulseRadarOption(pulseScores, isDark, isRtl, size),
    [pulseScores, isDark, isRtl]
  );

  const dailyActivityOption = useCallback(
    (size: { width: number; height: number }) =>
      buildUserDailyActivityBarOption(heatmapData, isDark, isRtl, size),
    [heatmapData, isDark, isRtl]
  );

  const taskGaugeOption = useCallback(
    (size: { width: number; height: number }) =>
      buildUserTaskCompletionGaugeOption(taskStats.done, taskStats.total, isDark, isRtl, size),
    [taskStats.done, taskStats.total, isDark, isRtl]
  );

  const workFormatOption = useCallback(
    (size: { width: number; height: number }) =>
      buildUserWorkFormatDonutOption(selectedUser?.workingFormat, isDark, isRtl, size),
    [selectedUser?.workingFormat, isDark, isRtl]
  );

  const moduleCoverageOption = useMemo(
    () =>
      buildUserModuleCoverageOption(
        moduleCoverage.granted,
        moduleCoverage.total,
        isDark,
        isRtl
      ),
    [moduleCoverage.granted, moduleCoverage.total, isDark, isRtl]
  );

  const handleNavigateToUserAccess = useCallback(() => {
    setUserToEdit(selectedUser);
    if (selectedUser?.id) {
      router.push(`/admin/config?userId=${selectedUser.id}`);
    } else {
      router.push("/admin/config");
    }
  }, [router, selectedUser, setUserToEdit]);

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
      if (!selectedUser) return null;

      const displayName = formatPersonName(
        isRtl
          ? selectedUser.fullNameFa || selectedUser.name
          : selectedUser.fullName || selectedUser.name,
        locale
      );
      const isInactive =
        selectedUser.accountStatus === "inactive" ||
        selectedUser.employmentStatus === "قطع همکاری" ||
        selectedUser.status === "inactive";
      const isOnline =
        !isInactive && (selectedUser.isOnline || selectedUser.status === "online");
      const initials = displayName.trim().charAt(0) || "U";

      switch (id) {
        case "user_identity_dossier":
          return (
            <div className="h-full p-3 flex flex-col justify-between gap-2.5 overflow-y-auto custom-scrollbar">
              {/* Top Identity Header */}
              <div className="flex items-start gap-3 pb-2.5 border-b border-border/40">
                <div className="relative size-12 rounded-2xl shrink-0 bg-primary/10 border border-primary/25 flex items-center justify-center overflow-hidden">
                  {selectedUser.avatar ? (
                    <img
                      src={selectedUser.avatar}
                      alt={displayName}
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="text-base font-bold text-primary">{initials}</span>
                  )}
                  <span
                    className={cn(
                      "absolute bottom-0.5 end-0.5 size-2.5 rounded-full border-2 border-card",
                      isInactive
                        ? "bg-rose-500"
                        : isOnline
                        ? "bg-emerald-500"
                        : "bg-slate-400"
                    )}
                  />
                </div>

                <div className="flex flex-col min-w-0 flex-1 gap-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <h2 className="text-sm font-bold text-foreground truncate">
                      {displayName}
                    </h2>
                    <Badge
                      variant="outline"
                      className="text-[10px] h-5 px-1.5 bg-primary/10 text-primary border-primary/25 font-semibold shrink-0"
                    >
                      {formatRoleName(selectedUser.role, locale)}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground/90 truncate">
                      {getLocalizedJobTitle(
                        selectedUser.jobPosition || selectedUser.jobTitle,
                        selectedUser.department,
                        locale,
                        selectedUser.orgPositionId
                      )}
                    </span>
                    {selectedUser.orgPositionCode && (
                      <Badge
                        variant="secondary"
                        className="text-[9px] h-4 px-1.5 font-mono"
                      >
                        {selectedUser.orgPositionCode}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground truncate">
                    {selectedUser.email && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <Mail className="size-3 text-primary/70 shrink-0" />
                        <span className="truncate">{selectedUser.email}</span>
                      </span>
                    )}
                    {(selectedUser.phone || selectedUser.mobile) && (
                      <span className="inline-flex items-center gap-1 fa-num shrink-0">
                        <Phone className="size-3 text-primary/70 shrink-0" />
                        <span>{selectedUser.phone || selectedUser.mobile}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Compact 8-Field Key Facts Grid */}
              <div className="grid grid-cols-2 gap-1.5 text-[11px] flex-1 min-h-0 content-start">
                <div className="p-2 rounded-xl bg-muted/30 border border-border/40 flex flex-col gap-0.5">
                  <span className="text-[9.5px] text-muted-foreground flex items-center gap-1">
                    <Building2 className="size-3 text-primary/75" />
                    {isRtl ? "دپارتمان" : "Department"}
                  </span>
                  <span className="font-semibold truncate">
                    {getLocalizedDepartmentName(selectedUser.department, locale)}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-muted/30 border border-border/40 flex flex-col gap-0.5">
                  <span className="text-[9.5px] text-muted-foreground flex items-center gap-1">
                    <UserCheck className="size-3 text-primary/75" />
                    {isRtl ? "مدیر مستقیم" : "Manager"}
                  </span>
                  <span className="font-semibold truncate">
                    {selectedUser.directManager || selectedUser.manager
                      ? formatPersonName(
                          selectedUser.directManager || selectedUser.manager,
                          locale
                        )
                      : "-"}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-muted/30 border border-border/40 flex flex-col gap-0.5">
                  <span className="text-[9.5px] text-muted-foreground flex items-center gap-1">
                    <IdCard className="size-3 text-primary/75" />
                    {isRtl ? "کد ملی / پرسنلی" : "ID / Code"}
                  </span>
                  <span className="font-semibold fa-num truncate">
                    {selectedUser.nationalId || "-"}
                    {selectedUser.personnelCode ? ` • ${selectedUser.personnelCode}` : ""}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-muted/30 border border-border/40 flex flex-col gap-0.5">
                  <span className="text-[9.5px] text-muted-foreground flex items-center gap-1">
                    <Calendar className="size-3 text-primary/75" />
                    {isRtl ? "تاریخ استخدام" : "Hire Date"}
                  </span>
                  <span className="font-semibold fa-num truncate">
                    {selectedUser.employmentDate || selectedUser.joinedAt || "-"}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-muted/30 border border-border/40 flex flex-col gap-0.5">
                  <span className="text-[9.5px] text-muted-foreground flex items-center gap-1">
                    <GraduationCap className="size-3 text-primary/75" />
                    {isRtl ? "تحصیلات و رشته" : "Education"}
                  </span>
                  <span className="font-semibold truncate">
                    {(selectedUser.fieldOfStudy
                      ? resolveStudyFieldLabel(selectedUser.fieldOfStudy, locale)
                      : "") ||
                      (selectedUser.education || selectedUser.educationDegree
                        ? resolveDegreeLabel(
                            selectedUser.education || selectedUser.educationDegree || "",
                            locale
                          )
                        : "-")}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-muted/30 border border-border/40 flex flex-col gap-0.5">
                  <span className="text-[9.5px] text-muted-foreground flex items-center gap-1">
                    <PhoneCall className="size-3 text-primary/75" />
                    {isRtl ? "داخلی / محل" : "Ext / Site"}
                  </span>
                  <span className="font-semibold fa-num truncate">
                    {selectedUser.extensionNumber || "-"}{" "}
                    {selectedUser.workLocation
                      ? `• ${
                          isRtl
                            ? selectedUser.workLocation.toLowerCase().includes("office") ||
                              selectedUser.workLocation.includes("تهران")
                              ? "دفتر تهران"
                              : "کارخانه پرند"
                            : selectedUser.workLocation.includes("تهران") ||
                              selectedUser.workLocation.toLowerCase().includes("office")
                            ? "Tehran HQ"
                            : "Parand Plant"
                        }`
                      : ""}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-muted/30 border border-border/40 flex flex-col gap-0.5">
                  <span className="text-[9.5px] text-muted-foreground flex items-center gap-1">
                    <ShieldCheck className="size-3 text-primary/75" />
                    {isRtl ? "بیمه" : "Insurance"}
                  </span>
                  <span className="font-semibold fa-num truncate">
                    {selectedUser.insuranceNumber ||
                      (selectedUser.insuranceType === "none"
                        ? isRtl
                          ? "فاقد بیمه"
                          : "None"
                        : selectedUser.insuranceType
                        ? isRtl
                          ? "تکمیلی"
                          : "Complementary"
                        : "-")}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-muted/30 border border-border/40 flex flex-col gap-0.5">
                  <span className="text-[9.5px] text-muted-foreground flex items-center gap-1">
                    <CreditCard className="size-3 text-primary/75" />
                    {isRtl ? "حساب / شبا" : "Bank / Sheba"}
                  </span>
                  <span className="font-mono text-[10px] font-semibold fa-num truncate">
                    {selectedUser.shebaNumber || selectedUser.bankAccount || "-"}
                  </span>
                </div>
              </div>

              {/* Profile Completeness & Quick Action */}
              <div className="pt-2 border-t border-border/40 flex items-center justify-between gap-2 shrink-0">
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-muted-foreground font-medium">
                      {isRtl ? "تکمیل پرونده" : "Profile Completeness"}
                    </span>
                    <span className="font-bold text-primary fa-num">
                      {formatChartNumber(profileCompletenessPct, isRtl)}%
                    </span>
                  </div>
                  <Progress value={profileCompletenessPct} className="h-1.5" />
                </div>

                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={handleNavigateToUserAccess}
                  className="h-7 px-2.5 rounded-lg text-[10px] font-semibold gap-1 shrink-0 cursor-pointer"
                >
                  <Settings className="size-3 text-primary" />
                  <span>{isRtl ? "پیکربندی" : "Config"}</span>
                </Button>
              </div>
            </div>
          );

        case "user_pulse_radar":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={Radar}
              title={isRtl ? "رادار ۳۶۰ درجه عملکرد" : "360° Employee Pulse"}
              badge={`${formatChartNumber(
                Math.round(
                  (pulseScores.presencePct +
                    pulseScores.taskPct +
                    pulseScores.accessPct +
                    pulseScores.profilePct +
                    pulseScores.tenurePct) /
                    5
                ),
                isRtl
              )}%`}
            >
              <LazyEChart option={radarOption} height="100%" />
            </ChartCard>
          );

        case "user_activity_combo":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={activityTab === "heatmap" ? Activity : BarChart2}
              title={isRtl ? "فعالیت هفتگی" : "Weekly Activity"}
              badge={
                heatmapData
                  ? `${formatChartNumber(heatmapData.totalWeeklyHours, isRtl, 1)}h`
                  : undefined
              }
              headerAction={
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-muted/60 esp-rgl-no-drag">
                  <Button
                    type="button"
                    size="xs"
                    variant={activityTab === "heatmap" ? "default" : "ghost"}
                    onClick={() => setActivityTab("heatmap")}
                    className="h-5 px-2 rounded-md text-[10px] cursor-pointer"
                  >
                    {isRtl ? "هیت‌مپ" : "Heatmap"}
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={activityTab === "daily" ? "default" : "ghost"}
                    onClick={() => setActivityTab("daily")}
                    className="h-5 px-2 rounded-md text-[10px] cursor-pointer"
                  >
                    {isRtl ? "روزانه" : "Daily"}
                  </Button>
                </div>
              }
              contentClassName={activityTab === "heatmap" ? "p-1.5 overflow-hidden" : undefined}
            >
              {activityTab === "heatmap" ? (
                <div className="h-full overflow-hidden">
                  <AdminActivities selectedUser={selectedUser} />
                </div>
              ) : (
                <LazyEChart option={dailyActivityOption} height="100%" />
              )}
            </ChartCard>
          );

        case "user_tasks_cockpit":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={FolderKanban}
              title={isRtl ? "کاکپیت تسک‌ها و پیشرفت" : "Tasks & Completion"}
              badge={`${formatChartNumber(taskStats.done, isRtl)}/${formatChartNumber(
                taskStats.total,
                isRtl
              )}`}
              headerAction={
                <Link
                  href="/tasks"
                  className="p-1 rounded-md hover:bg-primary/15 text-primary transition-colors esp-rgl-no-drag"
                >
                  <ExternalLink className="size-3.5 rtl:rotate-180" />
                </Link>
              }
              contentClassName="p-2 flex items-stretch gap-2 overflow-hidden"
            >
              {/* Left: ECharts Completion Gauge + Status Counts */}
              <div className="w-36 sm:w-40 shrink-0 flex flex-col justify-between border-e border-border/40 pe-2">
                <div className="flex-1 min-h-0">
                  <LazyEChart option={taskGaugeOption} height="100%" />
                </div>
                <div className="grid grid-cols-2 gap-1 text-[9.5px] fa-num pt-1 border-t border-border/30">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    {isRtl ? `تکمیل: ${taskStats.done}` : `Done: ${taskStats.done}`}
                  </span>
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">
                    {isRtl ? `جاری: ${taskStats.inProgress}` : `Active: ${taskStats.inProgress}`}
                  </span>
                </div>
              </div>

              {/* Right: Compact Assigned Tasks List */}
              <div className="flex-1 min-w-0 overflow-y-auto space-y-1.5 custom-scrollbar pe-0.5">
                {userTasks.length > 0 ? (
                  userTasks.map((task) => (
                    <Link
                      key={task.id}
                      href={`/tasks/${task.id}`}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-muted/25 hover:bg-muted/50 border border-border/40 transition-colors esp-rgl-no-drag"
                    >
                      <span className="text-[11px] font-semibold text-foreground truncate">
                        {task.title}
                      </span>
                      {task.deadline && (
                        <span className="inline-flex items-center gap-1 text-[9.5px] text-muted-foreground fa-num shrink-0">
                          <Clock className="size-3" />
                          {task.deadline}
                        </span>
                      )}
                    </Link>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground gap-1">
                    <CheckCircle2 className="size-5 text-emerald-500 opacity-80" />
                    <span className="text-[11px] font-medium">
                      {isRtl ? "تسکی ثبت نشده است" : "No tasks assigned"}
                    </span>
                    <Link
                      href="/tasks?tab=create"
                      className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline esp-rgl-no-drag"
                    >
                      <PlusCircle className="size-3" />
                      <span>{isRtl ? "تعریف تسک" : "Create Task"}</span>
                    </Link>
                  </div>
                )}
              </div>
            </ChartCard>
          );

        case "user_access_workformat":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={KeyRound}
              title={
                accessTab === "modules"
                  ? isRtl
                    ? "دسترسی ماژول‌ها"
                    : "Module Access"
                  : isRtl
                  ? "فرمت حضور"
                  : "Work Format"
              }
              badge={`${formatChartNumber(moduleCoverage.granted, isRtl)}/${formatChartNumber(
                moduleCoverage.total,
                isRtl
              )}`}
              headerAction={
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-muted/60 esp-rgl-no-drag">
                  <Button
                    type="button"
                    size="xs"
                    variant={accessTab === "modules" ? "default" : "ghost"}
                    onClick={() => setAccessTab("modules")}
                    className="h-5 px-2 rounded-md text-[10px] cursor-pointer"
                  >
                    {isRtl ? "ماژول" : "Access"}
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={accessTab === "workformat" ? "default" : "ghost"}
                    onClick={() => setAccessTab("workformat")}
                    className="h-5 px-2 rounded-md text-[10px] cursor-pointer"
                  >
                    {isRtl ? "حضور" : "Format"}
                  </Button>
                </div>
              }
              contentClassName="p-2 flex flex-col gap-2 overflow-hidden"
            >
              {accessTab === "modules" ? (
                <>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="size-12 shrink-0">
                      <LazyEChart option={moduleCoverageOption} height={48} />
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-[11px] font-bold text-foreground">
                        {isRtl ? "ماژول‌های مجاز" : "Granted Modules"}
                      </span>
                      <span className="text-[10px] text-muted-foreground fa-num">
                        {formatChartNumber(moduleCoverage.granted, isRtl)}{" "}
                        {isRtl ? "از" : "of"}{" "}
                        {formatChartNumber(moduleCoverage.total, isRtl)}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={handleNavigateToUserAccess}
                      className="h-6 px-2 rounded-lg text-[10px] cursor-pointer esp-rgl-no-drag"
                    >
                      {isRtl ? "تنظیم" : "Edit"}
                    </Button>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto flex flex-wrap gap-1 content-start custom-scrollbar">
                    {moduleCoverage.grantedLabels.slice(0, 14).map((lbl) => (
                      <Badge
                        key={lbl}
                        variant="secondary"
                        className="text-[9.5px] h-5 px-2 font-medium"
                      >
                        {lbl}
                      </Badge>
                    ))}
                  </div>
                </>
              ) : (
                <LazyEChart option={workFormatOption} height="100%" />
              )}
            </ChartCard>
          );

        default:
          return null;
      }
    },
    [
      accessTab,
      activityTab,
      dailyActivityOption,
      handleNavigateToUserAccess,
      heatmapData,
      isRtl,
      locale,
      moduleCoverage.granted,
      moduleCoverage.grantedLabels,
      moduleCoverage.total,
      moduleCoverageOption,
      profileCompletenessPct,
      pulseScores,
      radarOption,
      selectedUser,
      taskGaugeOption,
      taskStats.done,
      taskStats.inProgress,
      taskStats.total,
      userTasks,
      workFormatOption,
    ]
  );

  return (
    <div className="flex flex-col w-full max-w-[1680px] mx-auto gap-2 lg:h-[calc(100dvh-var(--header-height)-var(--footer-height)-1.25rem)] lg:overflow-hidden animate-in fade-in duration-150">
      {/* Unified Search, Carousel & RGL Toolbar */}
      <AdminUserSearchAvatars
        users={users}
        selectedUser={selectedUser}
        setSelectedUser={setSelectedUser}
        rightSlot={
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
        }
      />

      {!selectedUser ? (
        <div className="w-full flex-1 flex flex-col items-center justify-center p-10 bg-card/70 rounded-2xl border border-border/50 text-center">
          <UserCircle2 className="size-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-sm font-bold text-foreground mb-1">
            {t("noResults")}
          </h3>
          <Button
            size="sm"
            onClick={() => router.push("/admin/config")}
            className="rounded-xl gap-1.5 mt-3 cursor-pointer"
          >
            <UserPlus className="size-3.5" />
            <span>{isRtl ? "افزودن کاربر جدید" : "Add New User"}</span>
          </Button>
        </div>
      ) : (
        <div ref={gridWrapperRef} className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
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
      )}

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
