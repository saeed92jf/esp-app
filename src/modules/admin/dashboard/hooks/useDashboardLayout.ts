"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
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
  type SavedDashboardLayoutPayload,
} from "../types/dashboard.types";
import {
  addWidgetToLayouts,
  removeWidgetFromLayouts,
  sanitizeDashboardLayoutPayload,
} from "../utils/layoutUtils";

const LAYOUT_CACHE_PREFIX = "esp_dashboard_layout_v1:";

function readCachedLayout(
  cacheKey: string,
  dashboardId: string,
  authorizedIds: AdminWidgetId[]
): SavedDashboardLayoutPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return sanitizeDashboardLayoutPayload(parsed, dashboardId, authorizedIds);
  } catch {
    return null;
  }
}

function writeCachedLayout(cacheKey: string, payload: SavedDashboardLayoutPayload) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(cacheKey, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function useDashboardLayout(
  dashboardId: string,
  userRole?: string
) {
  const authorizedIds = getAuthorizedWidgetIds(userRole, dashboardId);
  const initialVisible = getDefaultVisibleWidgetIds(authorizedIds, dashboardId);
  const initialLayouts = buildDefaultDashboardLayouts(initialVisible, dashboardId);
  const cacheKey = `${LAYOUT_CACHE_PREFIX}${dashboardId}:${userRole || "default"}`;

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

  // Hydrate immediately from sessionStorage before paint when available
  useLayoutEffect(() => {
    const cached = readCachedLayout(cacheKey, dashboardId, authorizedIds);
    if (cached) {
      setSavedLayouts(cached.layouts);
      setSavedVisibleIds(cached.visibleWidgetIds);
      setDraftLayouts(cached.layouts);
      setDraftVisibleIds(cached.visibleWidgetIds);
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  useEffect(() => {
    let mounted = true;
    const hasCached = Boolean(readCachedLayout(cacheKey, dashboardId, authorizedIds));
    if (!hasCached) setIsLoading(true);
    dashboardLayoutService
      .getLayout(dashboardId, userRole)
      .then((payload) => {
        if (!mounted) return;
        writeCachedLayout(cacheKey, payload);
        const nextLayStr = JSON.stringify(payload.layouts);
        const nextVisStr = JSON.stringify(payload.visibleWidgetIds);
        setSavedLayouts((prev) =>
          JSON.stringify(prev) === nextLayStr ? prev : payload.layouts
        );
        setSavedVisibleIds((prev) =>
          JSON.stringify(prev) === nextVisStr ? prev : payload.visibleWidgetIds
        );
        setDraftLayouts((prev) =>
          JSON.stringify(prev) === nextLayStr ? prev : payload.layouts
        );
        setDraftVisibleIds((prev) =>
          JSON.stringify(prev) === nextVisStr ? prev : payload.visibleWidgetIds
        );
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboardId, userRole, cacheKey]);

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
      writeCachedLayout(cacheKey, saved);
      setSavedLayouts(saved.layouts);
      setSavedVisibleIds(saved.visibleWidgetIds);
      setDraftLayouts(saved.layouts);
      setDraftVisibleIds(saved.visibleWidgetIds);
      setIsEditing(false);
      return true;
    } finally {
      setIsSaving(false);
    }
  }, [authorizedIds, cacheKey, dashboardId, draftLayouts, draftVisibleIds, userRole]);

  const resetLayout = useCallback(async () => {
    setIsSaving(true);
    try {
      const reset = await dashboardLayoutService.resetLayout(dashboardId, userRole);
      writeCachedLayout(cacheKey, reset);
      setSavedLayouts(reset.layouts);
      setSavedVisibleIds(reset.visibleWidgetIds);
      setDraftLayouts(reset.layouts);
      setDraftVisibleIds(reset.visibleWidgetIds);
      setIsEditing(false);
      return true;
    } finally {
      setIsSaving(false);
    }
  }, [cacheKey, dashboardId, userRole]);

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
