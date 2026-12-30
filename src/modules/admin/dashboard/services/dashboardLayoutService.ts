import { getAuthorizedWidgetIds } from "../components/WidgetRegistry";
import type { SavedDashboardLayoutPayload } from "../types/dashboard.types";
import { sanitizeDashboardLayoutPayload } from "../utils/layoutUtils";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";

export const dashboardLayoutService = {
  async getLayout(
    dashboardId: string,
    userRole?: string
  ): Promise<SavedDashboardLayoutPayload> {
    const authorizedIds = getAuthorizedWidgetIds(userRole, dashboardId);
    try {
      const res = await fetch(
        `/api/admin/dashboard/layout?dashboardId=${encodeURIComponent(dashboardId)}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );
      if (res.ok) {
        const data = await res.json();
        return sanitizeDashboardLayoutPayload(data, dashboardId, authorizedIds);
      }
    } catch {
      // Fallback to sanitized defaults if network fails
    }
    return sanitizeDashboardLayoutPayload(null, dashboardId, authorizedIds);
  },

  async saveLayout(
    payload: SavedDashboardLayoutPayload,
    userRole?: string
  ): Promise<SavedDashboardLayoutPayload> {
    const authorizedIds = getAuthorizedWidgetIds(userRole, payload.dashboardId);
    const res = await fetchWithTimeout("/api/admin/dashboard/layout", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }, 20000);
    if (!res.ok) {
      throw new Error("Failed to save dashboard layout");
    }
    const data = await res.json();
    return sanitizeDashboardLayoutPayload(data, payload.dashboardId, authorizedIds);
  },

  async resetLayout(
    dashboardId: string,
    userRole?: string
  ): Promise<SavedDashboardLayoutPayload> {
    const authorizedIds = getAuthorizedWidgetIds(userRole, dashboardId);
    const res = await fetchWithTimeout(
      `/api/admin/dashboard/layout?dashboardId=${encodeURIComponent(dashboardId)}`,
      {
        method: "DELETE",
      },
      20000
    );
    if (!res.ok) {
      throw new Error("Failed to reset dashboard layout");
    }
    const data = await res.json();
    return sanitizeDashboardLayoutPayload(data, dashboardId, authorizedIds);
  },
};
