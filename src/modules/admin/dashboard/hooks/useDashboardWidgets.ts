"use client";

import { useMemo } from "react";
import {
  ADMIN_WIDGET_LIST,
  ADMIN_WIDGET_REGISTRY,
  getAuthorizedWidgetIds,
} from "../components/WidgetRegistry";
import type { AdminWidgetId, DashboardWidgetDefinition } from "../types/dashboard.types";

export function useDashboardWidgets(
  visibleWidgetIds: AdminWidgetId[],
  userRole?: string
) {
  const authorizedIds = useMemo(
    () => getAuthorizedWidgetIds(userRole),
    [userRole]
  );

  const authorizedWidgets = useMemo<DashboardWidgetDefinition[]>(() => {
    const authSet = new Set(authorizedIds);
    return ADMIN_WIDGET_LIST.filter((w) => authSet.has(w.id));
  }, [authorizedIds]);

  const availableToAdd = useMemo<DashboardWidgetDefinition[]>(() => {
    const visibleSet = new Set(visibleWidgetIds);
    return authorizedWidgets.filter((w) => !visibleSet.has(w.id));
  }, [authorizedWidgets, visibleWidgetIds]);

  const activeWidgets = useMemo<DashboardWidgetDefinition[]>(() => {
    const authSet = new Set(authorizedIds);
    return visibleWidgetIds
      .filter((id) => authSet.has(id))
      .map((id) => ADMIN_WIDGET_REGISTRY[id])
      .filter((w): w is DashboardWidgetDefinition => Boolean(w));
  }, [authorizedIds, visibleWidgetIds]);

  return {
    authorizedIds,
    authorizedWidgets,
    availableToAdd,
    activeWidgets,
  };
}
