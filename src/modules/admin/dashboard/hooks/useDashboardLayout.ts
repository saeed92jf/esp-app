"use client";

import { useCallback, useEffect, useState } from "react";
import type { ResponsiveLayouts } from "react-grid-layout";
import {
  buildDefaultDashboardLayouts,
  getAuthorizedWidgetIds,
  getDefaultVisibleWidgetIds,
} from "../components/WidgetRegistry";
import { dashboardLayoutService } from "../services/dashboardLayoutService";
import {
  DASHBOARD_LAYOUT_VERSION,
  type AdminWidgetId,
  type DashboardBreakpoint,
} from "../types/dashboard.types";
import {
  addWidgetToLayouts,
  removeWidgetFromLayouts,
  sanitizeDashboardLayoutPayload,
} from "../utils/layoutUtils";

export function useDashboardLayout(
  dashboardId: string,
  userRole?: string
) {
  const authorizedIds = getAuthorizedWidgetIds(userRole, dashboardId);
  const initialVisible = getDefaultVisibleWidgetIds(authorizedIds, dashboardId);
  const initialLayouts = buildDefaultDashboardLayouts(initialVisible, dashboardId);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [savedLayouts, setSavedLayouts] =
    useState<ResponsiveLayouts<DashboardBreakpoint>>(initialLayouts);
  const [savedVisibleIds, setSavedVisibleIds] =
    useState<AdminWidgetId[]>(initialVisible);

  const [draftLayouts, setDraftLayouts] =
    useState<ResponsiveLayouts<DashboardBreakpoint>>(initialLayouts);
  const [draftVisibleIds, setDraftVisibleIds] =
    useState<AdminWidgetId[]>(initialVisible);

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    dashboardLayoutService
      .getLayout(dashboardId, userRole)
      .then((payload) => {
        if (!mounted) return;
        setSavedLayouts(payload.layouts);
        setSavedVisibleIds(payload.visibleWidgetIds);
        setDraftLayouts(payload.layouts);
        setDraftVisibleIds(payload.visibleWidgetIds);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [dashboardId, userRole]);

  const enterEditMode = useCallback(() => {
    setDraftLayouts(savedLayouts);
    setDraftVisibleIds(savedVisibleIds);
    setIsEditing(true);
  }, [savedLayouts, savedVisibleIds]);

  const cancelEditMode = useCallback(() => {
    setDraftLayouts(savedLayouts);
    setDraftVisibleIds(savedVisibleIds);
    setIsEditing(false);
  }, [savedLayouts, savedVisibleIds]);

  const onLayoutsChange = useCallback(
    (nextLayouts: ResponsiveLayouts<DashboardBreakpoint>) => {
      if (!isEditing) return;
      setDraftLayouts(nextLayouts);
    },
    [isEditing]
  );

  const addWidget = useCallback((widgetId: AdminWidgetId) => {
    setDraftVisibleIds((prevVis) => {
      if (prevVis.includes(widgetId)) return prevVis;
      setDraftLayouts((prevLay) => {
        const res = addWidgetToLayouts(prevLay, prevVis, widgetId, dashboardId);
        return res.layouts;
      });
      return [...prevVis, widgetId];
    });
  }, [dashboardId]);

  const removeWidget = useCallback((widgetId: AdminWidgetId) => {
    setDraftVisibleIds((prevVis) => {
      setDraftLayouts((prevLay) => {
        const res = removeWidgetFromLayouts(prevLay, prevVis, widgetId);
        return res.layouts;
      });
      return prevVis.filter((id) => id !== widgetId);
    });
  }, []);

  const saveLayout = useCallback(async () => {
    setIsSaving(true);
    try {
      const sanitized = sanitizeDashboardLayoutPayload(
        {
          dashboardId,
          layouts: draftLayouts,
          visibleWidgetIds: draftVisibleIds,
          updatedAt: new Date().toISOString(),
          version: DASHBOARD_LAYOUT_VERSION,
        },
        dashboardId,
        authorizedIds
      );
      const saved = await dashboardLayoutService.saveLayout(sanitized, userRole);
      setSavedLayouts(saved.layouts);
      setSavedVisibleIds(saved.visibleWidgetIds);
      setDraftLayouts(saved.layouts);
      setDraftVisibleIds(saved.visibleWidgetIds);
      setIsEditing(false);
      return true;
    } finally {
      setIsSaving(false);
    }
  }, [authorizedIds, dashboardId, draftLayouts, draftVisibleIds, userRole]);

  const resetLayout = useCallback(async () => {
    setIsSaving(true);
    try {
      const reset = await dashboardLayoutService.resetLayout(dashboardId, userRole);
      setSavedLayouts(reset.layouts);
      setSavedVisibleIds(reset.visibleWidgetIds);
      setDraftLayouts(reset.layouts);
      setDraftVisibleIds(reset.visibleWidgetIds);
      setIsEditing(false);
      return true;
    } finally {
      setIsSaving(false);
    }
  }, [dashboardId, userRole]);

  return {
    isEditing,
    isLoading,
    isSaving,
    layouts: isEditing ? draftLayouts : savedLayouts,
    visibleWidgetIds: isEditing ? draftVisibleIds : savedVisibleIds,
    enterEditMode,
    cancelEditMode,
    saveLayout,
    resetLayout,
    addWidget,
    removeWidget,
    onLayoutsChange,
  };
}
