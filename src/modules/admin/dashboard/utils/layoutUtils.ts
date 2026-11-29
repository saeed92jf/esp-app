import type { Layout, LayoutItem, ResponsiveLayouts } from "react-grid-layout";
import {
  buildDefaultDashboardLayouts,
  getDefaultVisibleWidgetIds,
  getWidgetRegistryForDashboard,
} from "../components/WidgetRegistry";
import {
  DASHBOARD_COLS,
  DASHBOARD_LAYOUT_VERSION,
  type AdminWidgetId,
  type DashboardBreakpoint,
  type SavedDashboardLayoutPayload,
} from "../types/dashboard.types";

const BREAKPOINTS: DashboardBreakpoint[] = ["lg", "md", "sm", "xs", "xxs"];

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === "number" && Number.isFinite(val) ? Math.round(val) : fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeDashboardLayoutPayload(
  raw: unknown,
  dashboardId: string,
  authorizedIds: AdminWidgetId[]
): SavedDashboardLayoutPayload {
  const reg = getWidgetRegistryForDashboard(dashboardId);
  const authSet = new Set<string>(authorizedIds);
  const defaultVisible = getDefaultVisibleWidgetIds(authorizedIds, dashboardId);
  const defaultLayouts = buildDefaultDashboardLayouts(defaultVisible, dashboardId);

  if (!raw || typeof raw !== "object") {
    return {
      dashboardId,
      layouts: defaultLayouts,
      visibleWidgetIds: defaultVisible,
      updatedAt: new Date().toISOString(),
      version: DASHBOARD_LAYOUT_VERSION,
    };
  }

  const obj = raw as Record<string, unknown>;
  const rawVisible = Array.isArray(obj.visibleWidgetIds) ? obj.visibleWidgetIds : [];
  const visibleWidgetIds = Array.from(
    new Set(
      rawVisible.filter(
        (id): id is AdminWidgetId => typeof id === "string" && authSet.has(id)
      )
    )
  );

  // If saved visible list is empty or invalid, restore default visible widgets
  const effectiveVisible = visibleWidgetIds.length > 0 ? visibleWidgetIds : defaultVisible;
  const visibleSet = new Set<string>(effectiveVisible);
  const rawLayouts = (obj.layouts && typeof obj.layouts === "object"
    ? obj.layouts
    : {}) as Record<string, unknown>;

  const sanitizedLayouts: ResponsiveLayouts<DashboardBreakpoint> = {
    lg: [],
    md: [],
    sm: [],
    xs: [],
    xxs: [],
  };

  for (const bp of BREAKPOINTS) {
    const maxCols = DASHBOARD_COLS[bp];
    const bpItems = Array.isArray(rawLayouts[bp]) ? (rawLayouts[bp] as unknown[]) : [];
    const seen = new Set<string>();
    const cleanItems: LayoutItem[] = [];

    for (const item of bpItems) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const id = typeof rec.i === "string" ? rec.i : "";
      if (!id || !authSet.has(id) || !visibleSet.has(id) || seen.has(id)) continue;

      const def = reg[id as AdminWidgetId];
      if (!def) continue;

      seen.add(id);
      const fallbackPos = def.defaultPositions[bp];
      const minW = Math.min(def.minW, maxCols);
      const maxW = Math.min(def.maxW, maxCols);
      const w = clampInt(rec.w, minW, maxW, Math.min(fallbackPos.w, maxCols));
      const h = clampInt(rec.h, def.minH, def.maxH, fallbackPos.h);
      const x = clampInt(rec.x, 0, Math.max(0, maxCols - w), Math.min(fallbackPos.x, Math.max(0, maxCols - w)));
      const y = clampInt(rec.y, 0, 500, fallbackPos.y);

      cleanItems.push({
        i: def.id,
        x,
        y,
        w,
        h,
        minW,
        maxW,
        minH: def.minH,
        maxH: def.maxH,
      });
    }

    // Ensure every visible widget is present in every breakpoint
    for (const wid of effectiveVisible) {
      if (seen.has(wid)) continue;
      const def = reg[wid];
      if (!def) continue;
      const pos = def.defaultPositions[bp];
      const minW = Math.min(def.minW, maxCols);
      const maxW = Math.min(def.maxW, maxCols);
      const w = Math.min(pos.w, maxCols);
      cleanItems.push({
        i: def.id,
        x: Math.min(pos.x, Math.max(0, maxCols - w)),
        y: pos.y,
        w,
        h: pos.h,
        minW,
        maxW,
        minH: def.minH,
        maxH: def.maxH,
      });
    }

    sanitizedLayouts[bp] = cleanItems;
  }

  return {
    dashboardId,
    layouts: sanitizedLayouts,
    visibleWidgetIds: effectiveVisible,
    updatedAt:
      typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
    version: DASHBOARD_LAYOUT_VERSION,
  };
}

export function addWidgetToLayouts(
  layouts: ResponsiveLayouts<DashboardBreakpoint>,
  visibleWidgetIds: AdminWidgetId[],
  widgetId: AdminWidgetId,
  dashboardId: string = "admin-executive"
): {
  layouts: ResponsiveLayouts<DashboardBreakpoint>;
  visibleWidgetIds: AdminWidgetId[];
} {
  if (visibleWidgetIds.includes(widgetId)) {
    return { layouts, visibleWidgetIds };
  }
  const def = getWidgetRegistryForDashboard(dashboardId)[widgetId];
  if (!def) return { layouts, visibleWidgetIds };

  const nextVisible = [...visibleWidgetIds, widgetId];
  const nextLayouts: ResponsiveLayouts<DashboardBreakpoint> = {
    lg: [...(layouts.lg || [])],
    md: [...(layouts.md || [])],
    sm: [...(layouts.sm || [])],
    xs: [...(layouts.xs || [])],
    xxs: [...(layouts.xxs || [])],
  };

  for (const bp of BREAKPOINTS) {
    const items = (nextLayouts[bp] || []) as Layout;
    const maxY = items.reduce((acc, item) => Math.max(acc, item.y + item.h), 0);
    const maxCols = DASHBOARD_COLS[bp];
    const pos = def.defaultPositions[bp];
    const w = Math.min(pos.w, maxCols);
    nextLayouts[bp] = [
      ...items,
      {
        i: def.id,
        x: 0,
        y: maxY,
        w,
        h: pos.h,
        minW: Math.min(def.minW, maxCols),
        maxW: Math.min(def.maxW, maxCols),
        minH: def.minH,
        maxH: def.maxH,
      },
    ];
  }

  return { layouts: nextLayouts, visibleWidgetIds: nextVisible };
}

export function removeWidgetFromLayouts(
  layouts: ResponsiveLayouts<DashboardBreakpoint>,
  visibleWidgetIds: AdminWidgetId[],
  widgetId: AdminWidgetId
): {
  layouts: ResponsiveLayouts<DashboardBreakpoint>;
  visibleWidgetIds: AdminWidgetId[];
} {
  const nextVisible = visibleWidgetIds.filter((id) => id !== widgetId);
  const nextLayouts: ResponsiveLayouts<DashboardBreakpoint> = {
    lg: (layouts.lg || []).filter((item) => item.i !== widgetId),
    md: (layouts.md || []).filter((item) => item.i !== widgetId),
    sm: (layouts.sm || []).filter((item) => item.i !== widgetId),
    xs: (layouts.xs || []).filter((item) => item.i !== widgetId),
    xxs: (layouts.xxs || []).filter((item) => item.i !== widgetId),
  };
  return { layouts: nextLayouts, visibleWidgetIds: nextVisible };
}
