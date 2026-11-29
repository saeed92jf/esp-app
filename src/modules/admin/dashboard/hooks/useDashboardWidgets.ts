"use client";

import { useMemo } from "react";
import {
  getAuthorizedWidgetIds,
  getWidgetRegistryForDashboard,
} from "../components/WidgetRegistry";
import type { AdminWidgetId, DashboardWidgetDefinition } from "../types/dashboard.types";

export function useDashboardWidgets(
  visibleWidgetIds: AdminWidgetId[],
  userRole?: string,
  dashboardId: string = "admin-executive"
) {
  const registry = useMemo(
    () => getWidgetRegistryForDashboard(dashboardId),
    [dashboardId]
  );

  const authorizedIds = useMemo(
    () => getAuthorizedWidgetIds(userRole, dashboardId),
    [userRole, dashboardId]
  );

  const authorizedWidgets = useMemo<DashboardWidgetDefinition[]>(() => {
    return authorizedIds
      .map((id) => registry[id])
      .filter((w): w is DashboardWidgetDefinition => Boolean(w));
  }, [authorizedIds, registry]);

  const availableToAdd = useMemo<DashboardWidgetDefinition[]>(() => {
    const visibleSet = new Set(visibleWidgetIds);
    return authorizedWidgets.filter((w) => !visibleSet.has(w.id));
  }, [authorizedWidgets, visibleWidgetIds]);

  const activeWidgets = useMemo<DashboardWidgetDefinition[]>(() => {
    const authSet = new Set(authorizedIds);
    return visibleWidgetIds
      .filter((id) => authSet.has(id))
      .map((id) => registry[id])
      .filter((w): w is DashboardWidgetDefinition => Boolean(w));
  }, [authorizedIds, registry, visibleWidgetIds]);

  return {
    authorizedIds,
    authorizedWidgets,
    availableToAdd,
    activeWidgets,
  };
}
