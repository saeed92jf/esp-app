import type { ResponsiveLayouts } from "react-grid-layout";

export type DashboardBreakpoint = "lg" | "md" | "sm" | "xs" | "xxs";

export type AdminWidgetId =
  | "kpi_active_workforce"
  | "kpi_campus_split"
  | "kpi_leadership_balance"
  | "kpi_insurance_stability"
  | "chart_department_comparison"
  | "chart_retention_gauge"
  | "chart_campus_bar"
  | "chart_education_pyramid"
  | "chart_contract_donut"
  | "chart_cohort_trend"
  | "table_department_matrix"
  | "user_profile_card"
  | "user_personnel_specs"
  | "user_tasks_panel"
  | "user_online_heatmap"
  | "user_daily_activity_bar"
  | "user_task_completion_gauge"
  | "user_modules_access"
  | "user_work_format_donut";

export type DashboardWidgetCategory = "kpi" | "chart" | "table";

export interface BreakpointPosition {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DashboardWidgetDefinition {
  id: AdminWidgetId;
  type: DashboardWidgetCategory;
  titleKey: string;
  descriptionKey: string;
  minW: number;
  minH: number;
  maxW: number;
  maxH: number;
  defaultVisible: boolean;
  requiredRoles?: string[];
  defaultPositions: Record<DashboardBreakpoint, BreakpointPosition>;
}

export interface SavedDashboardLayoutPayload {
  dashboardId: string;
  layouts: ResponsiveLayouts<DashboardBreakpoint>;
  visibleWidgetIds: AdminWidgetId[];
  updatedAt: string;
  version: number;
}

export const DASHBOARD_BREAKPOINTS: Record<DashboardBreakpoint, number> = {
  lg: 1200,
  md: 996,
  sm: 768,
  xs: 480,
  xxs: 0,
};

export const DASHBOARD_COLS: Record<DashboardBreakpoint, number> = {
  lg: 12,
  md: 10,
  sm: 6,
  xs: 4,
  xxs: 2,
};

export const DASHBOARD_LAYOUT_VERSION = 1;
