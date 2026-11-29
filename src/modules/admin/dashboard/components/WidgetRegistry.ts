import type { ResponsiveLayouts } from "react-grid-layout";
import type {
  AdminWidgetId,
  DashboardBreakpoint,
  DashboardWidgetDefinition,
} from "../types/dashboard.types";

const ADMIN_ALLOWED_ROLES = [
  "superadmin",
  "admin",
  "dept_admin",
  "manager",
  "supervisor",
  "hr_manager",
];

export const EXECUTIVE_WIDGET_REGISTRY: Partial<Record<AdminWidgetId, DashboardWidgetDefinition>> = {
  kpi_active_workforce: {
    id: "kpi_active_workforce",
    type: "kpi",
    titleKey: "widgets.kpiActiveWorkforce.title",
    descriptionKey: "widgets.kpiActiveWorkforce.description",
    minW: 2,
    minH: 2,
    maxW: 6,
    maxH: 4,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 0, y: 0, w: 3, h: 2 },
      md: { x: 0, y: 0, w: 5, h: 2 },
      sm: { x: 0, y: 0, w: 3, h: 2 },
      xs: { x: 0, y: 0, w: 4, h: 2 },
      xxs: { x: 0, y: 0, w: 2, h: 2 },
    },
  },
  kpi_campus_split: {
    id: "kpi_campus_split",
    type: "kpi",
    titleKey: "widgets.kpiCampusSplit.title",
    descriptionKey: "widgets.kpiCampusSplit.description",
    minW: 2,
    minH: 2,
    maxW: 6,
    maxH: 4,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 3, y: 0, w: 3, h: 2 },
      md: { x: 5, y: 0, w: 5, h: 2 },
      sm: { x: 3, y: 0, w: 3, h: 2 },
      xs: { x: 0, y: 2, w: 4, h: 2 },
      xxs: { x: 0, y: 2, w: 2, h: 2 },
    },
  },
  kpi_leadership_balance: {
    id: "kpi_leadership_balance",
    type: "kpi",
    titleKey: "widgets.kpiLeadershipBalance.title",
    descriptionKey: "widgets.kpiLeadershipBalance.description",
    minW: 2,
    minH: 2,
    maxW: 6,
    maxH: 4,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 6, y: 0, w: 3, h: 2 },
      md: { x: 0, y: 2, w: 5, h: 2 },
      sm: { x: 0, y: 2, w: 3, h: 2 },
      xs: { x: 0, y: 4, w: 4, h: 2 },
      xxs: { x: 0, y: 4, w: 2, h: 2 },
    },
  },
  kpi_insurance_stability: {
    id: "kpi_insurance_stability",
    type: "kpi",
    titleKey: "widgets.kpiInsuranceStability.title",
    descriptionKey: "widgets.kpiInsuranceStability.description",
    minW: 2,
    minH: 2,
    maxW: 6,
    maxH: 4,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 9, y: 0, w: 3, h: 2 },
      md: { x: 5, y: 2, w: 5, h: 2 },
      sm: { x: 3, y: 2, w: 3, h: 2 },
      xs: { x: 0, y: 6, w: 4, h: 2 },
      xxs: { x: 0, y: 6, w: 2, h: 2 },
    },
  },
  chart_department_comparison: {
    id: "chart_department_comparison",
    type: "chart",
    titleKey: "widgets.chartDepartmentComparison.title",
    descriptionKey: "widgets.chartDepartmentComparison.description",
    minW: 5,
    minH: 6,
    maxW: 12,
    maxH: 10,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 0, y: 2, w: 8, h: 8 },
      md: { x: 0, y: 4, w: 10, h: 7 },
      sm: { x: 0, y: 4, w: 6, h: 7 },
      xs: { x: 0, y: 8, w: 4, h: 7 },
      xxs: { x: 0, y: 8, w: 2, h: 7 },
    },
  },
  chart_retention_gauge: {
    id: "chart_retention_gauge",
    type: "chart",
    titleKey: "widgets.chartRetentionGauge.title",
    descriptionKey: "widgets.chartRetentionGauge.description",
    minW: 3,
    minH: 4,
    maxW: 8,
    maxH: 7,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 8, y: 2, w: 4, h: 4 },
      md: { x: 0, y: 11, w: 5, h: 4 },
      sm: { x: 0, y: 11, w: 3, h: 4 },
      xs: { x: 0, y: 15, w: 4, h: 4 },
      xxs: { x: 0, y: 15, w: 2, h: 4 },
    },
  },
  chart_campus_bar: {
    id: "chart_campus_bar",
    type: "chart",
    titleKey: "widgets.chartCampusBar.title",
    descriptionKey: "widgets.chartCampusBar.description",
    minW: 3,
    minH: 4,
    maxW: 8,
    maxH: 7,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 8, y: 6, w: 4, h: 4 },
      md: { x: 5, y: 11, w: 5, h: 4 },
      sm: { x: 3, y: 11, w: 3, h: 4 },
      xs: { x: 0, y: 19, w: 4, h: 4 },
      xxs: { x: 0, y: 19, w: 2, h: 4 },
    },
  },
  chart_education_pyramid: {
    id: "chart_education_pyramid",
    type: "chart",
    titleKey: "widgets.chartEducationPyramid.title",
    descriptionKey: "widgets.chartEducationPyramid.description",
    minW: 4,
    minH: 5,
    maxW: 12,
    maxH: 9,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 0, y: 10, w: 4, h: 6 },
      md: { x: 0, y: 15, w: 5, h: 6 },
      sm: { x: 0, y: 15, w: 6, h: 6 },
      xs: { x: 0, y: 23, w: 4, h: 6 },
      xxs: { x: 0, y: 23, w: 2, h: 6 },
    },
  },
  chart_contract_donut: {
    id: "chart_contract_donut",
    type: "chart",
    titleKey: "widgets.chartContractDonut.title",
    descriptionKey: "widgets.chartContractDonut.description",
    minW: 4,
    minH: 5,
    maxW: 12,
    maxH: 9,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 4, y: 10, w: 4, h: 6 },
      md: { x: 5, y: 15, w: 5, h: 6 },
      sm: { x: 0, y: 21, w: 6, h: 6 },
      xs: { x: 0, y: 29, w: 4, h: 6 },
      xxs: { x: 0, y: 29, w: 2, h: 6 },
    },
  },
  chart_cohort_trend: {
    id: "chart_cohort_trend",
    type: "chart",
    titleKey: "widgets.chartCohortTrend.title",
    descriptionKey: "widgets.chartCohortTrend.description",
    minW: 4,
    minH: 5,
    maxW: 12,
    maxH: 9,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 8, y: 10, w: 4, h: 6 },
      md: { x: 0, y: 21, w: 10, h: 6 },
      sm: { x: 0, y: 27, w: 6, h: 6 },
      xs: { x: 0, y: 35, w: 4, h: 6 },
      xxs: { x: 0, y: 35, w: 2, h: 6 },
    },
  },
  table_department_matrix: {
    id: "table_department_matrix",
    type: "table",
    titleKey: "widgets.tableDepartmentMatrix.title",
    descriptionKey: "widgets.tableDepartmentMatrix.description",
    minW: 6,
    minH: 5,
    maxW: 12,
    maxH: 14,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 0, y: 16, w: 12, h: 7 },
      md: { x: 0, y: 27, w: 10, h: 7 },
      sm: { x: 0, y: 33, w: 6, h: 7 },
      xs: { x: 0, y: 41, w: 4, h: 7 },
      xxs: { x: 0, y: 41, w: 2, h: 7 },
    },
  },
};

export const USER_INFO_WIDGET_REGISTRY: Partial<Record<AdminWidgetId, DashboardWidgetDefinition>> = {
  user_profile_card: {
    id: "user_profile_card",
    type: "kpi",
    titleKey: "widgets.userProfileCard.title",
    descriptionKey: "widgets.userProfileCard.description",
    minW: 3,
    minH: 8,
    maxW: 6,
    maxH: 14,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 0, y: 0, w: 4, h: 10 },
      md: { x: 0, y: 0, w: 4, h: 10 },
      sm: { x: 0, y: 0, w: 6, h: 9 },
      xs: { x: 0, y: 0, w: 4, h: 9 },
      xxs: { x: 0, y: 0, w: 2, h: 9 },
    },
  },
  user_personnel_specs: {
    id: "user_personnel_specs",
    type: "table",
    titleKey: "widgets.userPersonnelSpecs.title",
    descriptionKey: "widgets.userPersonnelSpecs.description",
    minW: 3,
    minH: 5,
    maxW: 8,
    maxH: 10,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 4, y: 0, w: 4, h: 5 },
      md: { x: 4, y: 0, w: 6, h: 5 },
      sm: { x: 0, y: 9, w: 6, h: 5 },
      xs: { x: 0, y: 9, w: 4, h: 6 },
      xxs: { x: 0, y: 9, w: 2, h: 6 },
    },
  },
  user_tasks_panel: {
    id: "user_tasks_panel",
    type: "table",
    titleKey: "widgets.userTasksPanel.title",
    descriptionKey: "widgets.userTasksPanel.description",
    minW: 3,
    minH: 5,
    maxW: 8,
    maxH: 10,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 8, y: 0, w: 4, h: 5 },
      md: { x: 4, y: 5, w: 6, h: 5 },
      sm: { x: 0, y: 14, w: 6, h: 5 },
      xs: { x: 0, y: 15, w: 4, h: 5 },
      xxs: { x: 0, y: 15, w: 2, h: 5 },
    },
  },
  user_online_heatmap: {
    id: "user_online_heatmap",
    type: "chart",
    titleKey: "widgets.userOnlineHeatmap.title",
    descriptionKey: "widgets.userOnlineHeatmap.description",
    minW: 3,
    minH: 4,
    maxW: 8,
    maxH: 8,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 4, y: 5, w: 4, h: 5 },
      md: { x: 0, y: 10, w: 5, h: 5 },
      sm: { x: 0, y: 19, w: 6, h: 5 },
      xs: { x: 0, y: 20, w: 4, h: 5 },
      xxs: { x: 0, y: 20, w: 2, h: 5 },
    },
  },
  user_daily_activity_bar: {
    id: "user_daily_activity_bar",
    type: "chart",
    titleKey: "widgets.userDailyActivityBar.title",
    descriptionKey: "widgets.userDailyActivityBar.description",
    minW: 3,
    minH: 4,
    maxW: 8,
    maxH: 8,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 8, y: 5, w: 4, h: 5 },
      md: { x: 5, y: 10, w: 5, h: 5 },
      sm: { x: 0, y: 24, w: 6, h: 5 },
      xs: { x: 0, y: 25, w: 4, h: 5 },
      xxs: { x: 0, y: 25, w: 2, h: 5 },
    },
  },
  user_task_completion_gauge: {
    id: "user_task_completion_gauge",
    type: "chart",
    titleKey: "widgets.userTaskCompletionGauge.title",
    descriptionKey: "widgets.userTaskCompletionGauge.description",
    minW: 3,
    minH: 4,
    maxW: 8,
    maxH: 7,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 0, y: 10, w: 4, h: 5 },
      md: { x: 0, y: 15, w: 5, h: 5 },
      sm: { x: 0, y: 29, w: 6, h: 5 },
      xs: { x: 0, y: 30, w: 4, h: 5 },
      xxs: { x: 0, y: 30, w: 2, h: 5 },
    },
  },
  user_work_format_donut: {
    id: "user_work_format_donut",
    type: "chart",
    titleKey: "widgets.userWorkFormatDonut.title",
    descriptionKey: "widgets.userWorkFormatDonut.description",
    minW: 3,
    minH: 4,
    maxW: 8,
    maxH: 7,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 4, y: 10, w: 4, h: 5 },
      md: { x: 5, y: 15, w: 5, h: 5 },
      sm: { x: 0, y: 34, w: 6, h: 5 },
      xs: { x: 0, y: 35, w: 4, h: 5 },
      xxs: { x: 0, y: 35, w: 2, h: 5 },
    },
  },
  user_modules_access: {
    id: "user_modules_access",
    type: "chart",
    titleKey: "widgets.userModulesAccess.title",
    descriptionKey: "widgets.userModulesAccess.description",
    minW: 3,
    minH: 4,
    maxW: 8,
    maxH: 8,
    defaultVisible: true,
    requiredRoles: ADMIN_ALLOWED_ROLES,
    defaultPositions: {
      lg: { x: 8, y: 10, w: 4, h: 5 },
      md: { x: 0, y: 20, w: 10, h: 5 },
      sm: { x: 0, y: 39, w: 6, h: 5 },
      xs: { x: 0, y: 40, w: 4, h: 5 },
      xxs: { x: 0, y: 40, w: 2, h: 5 },
    },
  },
};

export const ADMIN_WIDGET_REGISTRY: Partial<Record<AdminWidgetId, DashboardWidgetDefinition>> = {
  ...EXECUTIVE_WIDGET_REGISTRY,
  ...USER_INFO_WIDGET_REGISTRY,
};

export function getWidgetRegistryForDashboard(
  dashboardId: string = "admin-executive"
): Partial<Record<AdminWidgetId, DashboardWidgetDefinition>> {
  if (dashboardId === "admin-user-info") {
    return USER_INFO_WIDGET_REGISTRY;
  }
  return EXECUTIVE_WIDGET_REGISTRY;
}

export const ADMIN_WIDGET_LIST: DashboardWidgetDefinition[] = Object.values(
  ADMIN_WIDGET_REGISTRY
).filter((w): w is DashboardWidgetDefinition => Boolean(w));

export function isWidgetAuthorized(
  widget: DashboardWidgetDefinition,
  userRole?: string
): boolean {
  if (!widget.requiredRoles || widget.requiredRoles.length === 0) return true;
  if (!userRole) return true;
  const norm = userRole.trim().toLowerCase();
  return widget.requiredRoles.includes(norm);
}

export function getAuthorizedWidgetIds(
  userRole?: string,
  dashboardId: string = "admin-executive"
): AdminWidgetId[] {
  const reg = getWidgetRegistryForDashboard(dashboardId);
  return Object.values(reg)
    .filter((w): w is DashboardWidgetDefinition => Boolean(w) && isWidgetAuthorized(w, userRole))
    .map((w) => w.id);
}

export function getDefaultVisibleWidgetIds(
  authorizedIds: AdminWidgetId[],
  dashboardId: string = "admin-executive"
): AdminWidgetId[] {
  const reg = getWidgetRegistryForDashboard(dashboardId);
  return authorizedIds.filter((id) => reg[id]?.defaultVisible);
}

export function buildDefaultDashboardLayouts(
  visibleIds: AdminWidgetId[],
  dashboardId: string = "admin-executive"
): ResponsiveLayouts<DashboardBreakpoint> {
  const reg = getWidgetRegistryForDashboard(dashboardId);
  const breakpoints: DashboardBreakpoint[] = ["lg", "md", "sm", "xs", "xxs"];
  const result: ResponsiveLayouts<DashboardBreakpoint> = {
    lg: [],
    md: [],
    sm: [],
    xs: [],
    xxs: [],
  };

  for (const bp of breakpoints) {
    result[bp] = visibleIds
      .map((id) => {
        const def = reg[id];
        if (!def) return null;
        const pos = def.defaultPositions[bp];
        return {
          i: def.id,
          x: pos.x,
          y: pos.y,
          w: pos.w,
          h: pos.h,
          minW: def.minW,
          minH: def.minH,
          maxW: def.maxW,
          maxH: def.maxH,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }

  return result;
}
