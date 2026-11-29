"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import {
  UserCircle2,
  UserPlus,
  Briefcase,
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
  Gauge,
  PieChart as PieChartIcon,
  KeyRound,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { formatPersonName } from "@/lib/person-names";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { newTasksService, type NewTask } from "@/modules/tasks/services/new-tasks.service";
import { useAdmin } from "../../hooks/useAdmin";
import { AdminUserSearchAvatars } from "../AdminUserSearchAvatars";
import { AdminProfileStats } from "../AdminProfileStats";
import { AdminActivities, type ActivityHeatmapData } from "../AdminActivities";
import { AdminHeatmapModules } from "../AdminHeatmapModules";
import { ChartCard } from "../charts/ChartCard";
import { ESP_CHART_PALETTE, formatChartNumber, getEChartsThemeTokens } from "../charts/echarts-theme";
import type { EChartsOption } from "../charts/echarts-registry";
import { DashboardGrid } from "../../dashboard/components/DashboardGrid";
import { DashboardToolbar } from "../../dashboard/components/DashboardToolbar";
import { WidgetLibrary } from "../../dashboard/components/WidgetLibrary";
import { useDashboardLayout } from "../../dashboard/hooks/useDashboardLayout";
import { useDashboardWidgets } from "../../dashboard/hooks/useDashboardWidgets";
import type { AdminWidgetId, DashboardWidgetDefinition } from "../../dashboard/types/dashboard.types";
import {
  buildUserDailyActivityBarOption,
  buildUserModuleCoverageOption,
  buildUserTaskCompletionGaugeOption,
  buildUserWorkFormatDonutOption,
} from "../../dashboard/utils/user-info-chart-options";

const LazyEChart = dynamic(
  () => import("../charts/BaseEChart").then((m) => m.BaseEChart),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[110px] rounded-xl bg-muted/30 animate-pulse" />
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
    handleToggleModuleAccess,
    handleToggleAllModulesAccess,
    handleUpdateUserRole,
  } = useAdmin();

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [allTasks, setAllTasks] = useState<NewTask[]>([]);
  const [heatmapData, setHeatmapData] = useState<ActivityHeatmapData | null>(null);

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

  // Load real tasks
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

  // Load real activity heatmap for daily bar chart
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
    for (const mod of availableModules) {
      if (!mod.items || mod.items.length === 0) {
        total++;
        if (
          isAdmin ||
          selectedUser?.modulesAccess?.some((m) => m.moduleId === mod.id && m.hasAccess)
        ) {
          granted++;
        }
      } else {
        for (const item of mod.items) {
          total++;
          if (
            isAdmin ||
            selectedUser?.modulesAccess?.some((m) => m.moduleId === item.href && m.hasAccess)
          ) {
            granted++;
          }
        }
      }
    }
    return { granted, total };
  }, [availableModules, selectedUser]);

  const dailyActivityOption = useMemo(
    () => buildUserDailyActivityBarOption(heatmapData, isDark, isRtl),
    [heatmapData, isDark, isRtl]
  );

  const taskGaugeOption = useMemo(
    () => buildUserTaskCompletionGaugeOption(taskStats.done, taskStats.total, isDark, isRtl),
    [taskStats.done, taskStats.total, isDark, isRtl]
  );

  const workFormatOption = useMemo(
    () => buildUserWorkFormatDonutOption(selectedUser?.workingFormat, isDark, isRtl),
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

      switch (id) {
        case "user_profile_card":
          return (
            <div className="h-full overflow-y-auto custom-scrollbar">
              <AdminProfileStats
                selectedUser={selectedUser}
                onUpdateRole={handleUpdateUserRole}
              />
            </div>
          );

        case "user_personnel_specs":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={Briefcase}
              title={
                isRtl
                  ? "مشخصات پرسنلی، تحصیلات و بیمه"
                  : "Personnel, Education & Insurance"
              }
              badge={selectedUser.personnelCode ? `${selectedUser.personnelCode}` : undefined}
              contentClassName="p-3 overflow-y-auto custom-scrollbar"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex flex-col gap-0.5 p-2 rounded-xl bg-muted/30 border border-border/40">
                  <span className="text-muted-foreground text-[10px] flex items-center gap-1">
                    <IdCard className="size-3 text-primary" />
                    {isRtl ? "کد ملی" : "National ID"}
                  </span>
                  <span className="font-bold fa-num truncate">
                    {selectedUser.nationalId || "-"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 p-2 rounded-xl bg-muted/30 border border-border/40">
                  <span className="text-muted-foreground text-[10px] flex items-center gap-1">
                    <Calendar className="size-3 text-primary" />
                    {isRtl ? "تاریخ استخدام" : "Hire Date"}
                  </span>
                  <span className="font-bold fa-num truncate">
                    {selectedUser.employmentDate || selectedUser.joinedAt || "-"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 p-2 rounded-xl bg-muted/30 border border-border/40">
                  <span className="text-muted-foreground text-[10px] flex items-center gap-1">
                    <Building2 className="size-3 text-primary" />
                    {isRtl ? "سمت / واحد" : "Position / Unit"}
                  </span>
                  <span className="font-bold truncate">
                    {selectedUser.jobPosition ||
                      selectedUser.jobTitle ||
                      selectedUser.department ||
                      "-"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 p-2 rounded-xl bg-muted/30 border border-border/40">
                  <span className="text-muted-foreground text-[10px] flex items-center gap-1">
                    <UserCheck className="size-3 text-primary" />
                    {isRtl ? "مدیر مستقیم" : "Direct Manager"}
                  </span>
                  <span className="font-bold truncate">
                    {selectedUser.directManager || selectedUser.manager
                      ? formatPersonName(
                          selectedUser.directManager || selectedUser.manager,
                          locale
                        )
                      : "-"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 p-2 rounded-xl bg-muted/30 border border-border/40">
                  <span className="text-muted-foreground text-[10px] flex items-center gap-1">
                    <PhoneCall className="size-3 text-primary" />
                    {isRtl ? "داخلی / محل" : "Ext / Location"}
                  </span>
                  <span className="font-bold fa-num truncate">
                    {selectedUser.extensionNumber || "-"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 p-2 rounded-xl bg-muted/30 border border-border/40">
                  <span className="text-muted-foreground text-[10px] flex items-center gap-1">
                    <GraduationCap className="size-3 text-primary" />
                    {isRtl ? "رشته / دانشگاه" : "Major / University"}
                  </span>
                  <span className="font-bold truncate">
                    {selectedUser.fieldOfStudy || selectedUser.education || "-"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 p-2 rounded-xl bg-muted/30 border border-border/40">
                  <span className="text-muted-foreground text-[10px] flex items-center gap-1">
                    <ShieldCheck className="size-3 text-primary" />
                    {isRtl ? "شماره بیمه" : "Insurance No"}
                  </span>
                  <span className="font-bold fa-num truncate">
                    {selectedUser.insuranceNumber || "-"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 p-2 rounded-xl bg-muted/30 border border-border/40">
                  <span className="text-muted-foreground text-[10px] flex items-center gap-1">
                    <CreditCard className="size-3 text-primary" />
                    {isRtl ? "حساب / شبا" : "Bank / Sheba"}
                  </span>
                  <span className="font-bold font-mono text-[11px] fa-num truncate">
                    {selectedUser.shebaNumber || selectedUser.bankAccount || "-"}
                  </span>
                </div>
              </div>
            </ChartCard>
          );

        case "user_tasks_panel": {
          const tokens = getEChartsThemeTokens(isDark, isRtl);
          const taskDonutOption: EChartsOption = {
            backgroundColor: "transparent",
            textStyle: { fontFamily: tokens.fontFamily },
            tooltip: {
              trigger: "item",
              backgroundColor: tokens.tooltipBg,
              borderColor: tokens.tooltipBorder,
              textStyle: { color: tokens.tooltipText, fontSize: 11 },
            },
            series: [
              {
                type: "pie",
                radius: ["55%", "85%"],
                center: ["50%", "50%"],
                label: { show: false },
                itemStyle: { borderColor: tokens.cardBg, borderWidth: 1.5 },
                data: [
                  {
                    name: isRtl ? "انجام‌شده" : "Done",
                    value: taskStats.done,
                    itemStyle: { color: ESP_CHART_PALETTE.emerald },
                  },
                  {
                    name: isRtl ? "در حال انجام" : "Active",
                    value: taskStats.inProgress,
                    itemStyle: { color: ESP_CHART_PALETTE.amber },
                  },
                  {
                    name: isRtl ? "بازبینی" : "Review",
                    value: taskStats.review,
                    itemStyle: { color: ESP_CHART_PALETTE.brandBlue },
                  },
                  {
                    name: isRtl ? "برای انجام" : "To Do",
                    value: taskStats.todo,
                    itemStyle: { color: ESP_CHART_PALETTE.slate },
                  },
                ].filter((d) => d.value > 0),
              },
            ],
          };

          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={FolderKanban}
              title={isRtl ? "تسک‌های محوله" : "Assigned Tasks"}
              badge={formatChartNumber(userTasks.length, isRtl)}
              headerAction={
                <Link
                  href="/tasks"
                  className="p-1 rounded-md hover:bg-primary/15 text-primary transition-colors esp-rgl-no-drag"
                >
                  <ExternalLink className="size-3.5 rtl:rotate-180" />
                </Link>
              }
              contentClassName="p-3 flex flex-col gap-2 overflow-hidden"
            >
              {userTasks.length > 0 && (
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-muted/30 border border-border/40 shrink-0">
                  <div className="size-12 shrink-0">
                    <LazyEChart option={taskDonutOption} height={48} />
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] flex-1 min-w-0 fa-num">
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold truncate">
                      {isRtl ? `تکمیل: ${taskStats.done}` : `Done: ${taskStats.done}`}
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 font-semibold truncate">
                      {isRtl ? `جاری: ${taskStats.inProgress}` : `Active: ${taskStats.inProgress}`}
                    </span>
                    <span className="text-primary font-semibold truncate">
                      {isRtl ? `بازبینی: ${taskStats.review}` : `Review: ${taskStats.review}`}
                    </span>
                    <span className="text-muted-foreground font-semibold truncate">
                      {isRtl ? `انتظار: ${taskStats.todo}` : `To Do: ${taskStats.todo}`}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 custom-scrollbar">
                {userTasks.length > 0 ? (
                  userTasks.map((task) => (
                    <Link
                      key={task.id}
                      href={`/tasks/${task.id}`}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-muted/20 hover:bg-muted/40 border border-border/40 transition-colors esp-rgl-no-drag"
                    >
                      <span className="text-[11px] font-semibold text-foreground truncate">
                        {task.title}
                      </span>
                      {task.deadline && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground fa-num shrink-0">
                          <Clock className="size-3" />
                          {task.deadline}
                        </span>
                      )}
                    </Link>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground gap-1.5 py-6">
                    <CheckCircle2 className="size-6 text-emerald-500 opacity-80" />
                    <span className="text-xs font-medium">
                      {isRtl ? "تسکی برای این کاربر ثبت نشده است." : "No tasks assigned."}
                    </span>
                    <Link
                      href="/tasks?tab=create"
                      className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline esp-rgl-no-drag"
                    >
                      <PlusCircle className="size-3" />
                      <span>{isRtl ? "تعریف تسک جدید" : "Create Task"}</span>
                    </Link>
                  </div>
                )}
              </div>
            </ChartCard>
          );
        }

        case "user_online_heatmap":
          return (
            <div className="h-full overflow-hidden">
              <AdminActivities selectedUser={selectedUser} />
            </div>
          );

        case "user_daily_activity_bar":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={BarChart2}
              title={isRtl ? "ساعات آنلاین روزانه" : "Daily Online Hours"}
              subtitle={isRtl ? "توزیع حضور آنلاین در هفته جاری" : "Weekly presence by day"}
              badge={
                heatmapData
                  ? `${formatChartNumber(heatmapData.totalWeeklyHours, isRtl, 1)}h`
                  : undefined
              }
            >
              <LazyEChart option={dailyActivityOption} height="100%" />
            </ChartCard>
          );

        case "user_task_completion_gauge":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={Gauge}
              title={isRtl ? "شاخص تکمیل تسک‌ها" : "Task Completion Gauge"}
              subtitle={
                isRtl
                  ? `${formatChartNumber(taskStats.done, true)} از ${formatChartNumber(taskStats.total, true)} تسک`
                  : `${taskStats.done} of ${taskStats.total} tasks`
              }
            >
              <LazyEChart option={taskGaugeOption} height="100%" />
            </ChartCard>
          );

        case "user_work_format_donut":
          return (
            <ChartCard
              className="h-full border-0 shadow-none rounded-none bg-transparent"
              icon={PieChartIcon}
              title={isRtl ? "ترکیب فرمت حضور" : "Work Format Split"}
              subtitle={isRtl ? "نسبت حضور دفتر، کارخانه و ماموریت" : "Office, factory & mission ratio"}
            >
              <LazyEChart option={workFormatOption} height="100%" />
            </ChartCard>
          );

        case "user_modules_access":
          return (
            <div className="h-full flex flex-col overflow-hidden">
              <div className="px-3 pt-2.5 pb-1 flex items-center justify-between gap-2 border-b border-border/30 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <KeyRound className="size-3.5 text-primary shrink-0" />
                  <span className="text-xs font-bold truncate">
                    {isRtl ? "پوشش دسترسی ماژول‌ها" : "Module Coverage"}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="size-8">
                    <LazyEChart option={moduleCoverageOption} height={32} />
                  </div>
                  <span className="text-[10px] font-bold fa-num text-primary">
                    {formatChartNumber(moduleCoverage.granted, isRtl)}/
                    {formatChartNumber(moduleCoverage.total, isRtl)}
                  </span>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                <AdminHeatmapModules
                  selectedUser={selectedUser}
                  availableModules={availableModules}
                  tMenu={tMenu}
                  handleToggleModuleAccess={handleToggleModuleAccess}
                  handleToggleAllModulesAccess={handleToggleAllModulesAccess}
                  onNavigateToAccess={handleNavigateToUserAccess}
                />
              </div>
            </div>
          );

        default:
          return null;
      }
    },
    [
      availableModules,
      dailyActivityOption,
      handleNavigateToUserAccess,
      handleToggleAllModulesAccess,
      handleToggleModuleAccess,
      handleUpdateUserRole,
      heatmapData,
      isDark,
      isRtl,
      locale,
      moduleCoverage.granted,
      moduleCoverage.total,
      moduleCoverageOption,
      selectedUser,
      tMenu,
      taskGaugeOption,
      taskStats.done,
      taskStats.inProgress,
      taskStats.review,
      taskStats.todo,
      taskStats.total,
      userTasks,
      workFormatOption,
    ]
  );

  return (
    <div className="flex flex-col w-full max-w-[1680px] mx-auto gap-2.5 animate-in fade-in duration-150">
      {/* Top Search & Avatars + RGL Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2">
        <div className="flex-1 min-w-0">
          <AdminUserSearchAvatars
            users={users}
            selectedUser={selectedUser}
            setSelectedUser={setSelectedUser}
          />
        </div>
        <div className="shrink-0 flex items-center justify-end">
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
        </div>
      </div>

      {!selectedUser ? (
        <div className="w-full flex flex-col items-center justify-center p-10 bg-card/70 rounded-2xl border border-border/50 text-center">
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
