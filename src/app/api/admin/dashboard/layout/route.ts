import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import { getServerAdminUsers } from "@/lib/server/admin-store";
import { getAuthorizedWidgetIds } from "@/modules/admin/dashboard/components/WidgetRegistry";
import { sanitizeDashboardLayoutPayload } from "@/modules/admin/dashboard/utils/layoutUtils";
import type { SavedDashboardLayoutPayload } from "@/modules/admin/dashboard/types/dashboard.types";

export const dynamic = "force-dynamic";

const NO_CACHE_HEADERS = {
  "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

declare global {
  // eslint-disable-next-line no-var
  var __espAdminDashboardLayouts: Map<string, Record<string, SavedDashboardLayoutPayload>> | undefined;
}

function getLayoutMemoryStore() {
  if (!globalThis.__espAdminDashboardLayouts) {
    globalThis.__espAdminDashboardLayouts = new Map();
  }
  return globalThis.__espAdminDashboardLayouts;
}

function resolveAuthContext(req: NextRequest) {
  const headers: Record<string, string> = { Accept: "application/json" };

  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ") && authHeader.length > 10) {
    headers["Authorization"] = authHeader;
  } else {
    const cookieToken =
      req.cookies.get("esp-auth-token")?.value ||
      req.cookies.get("auth-token")?.value;
    if (cookieToken && cookieToken.trim().length > 0) {
      headers["Authorization"] = `Bearer ${cookieToken.trim()}`;
    }
  }

  const rawUserId =
    req.headers.get("x-user-id") ||
    req.nextUrl.searchParams.get("userId") ||
    req.cookies.get("esp-user-id")?.value ||
    req.cookies.get("esp_user_id")?.value ||
    "default";

  const userId = rawUserId.trim().toLowerCase() || "default";
  if (userId !== "guest" && userId !== "default") {
    headers["x-user-id"] = userId;
  }

  const userEmail =
    req.headers.get("x-user-email") ||
    req.cookies.get("esp-user-email")?.value ||
    "";
  if (userEmail && userEmail.trim().toLowerCase() !== "guest") {
    headers["x-user-email"] = userEmail.trim().toLowerCase();
  }

  // Resolve user role on server from admin-store (never trust client-submitted permissions)
  const { data: allUsers } = getServerAdminUsers();
  const matchedUser = allUsers.find(
    (u) =>
      u.id.toLowerCase() === userId ||
      (userEmail && u.email?.toLowerCase() === userEmail.trim().toLowerCase())
  );

  return {
    headers,
    userKey: matchedUser?.id || userId,
    userRole: matchedUser?.role || "admin",
  };
}

export async function GET(req: NextRequest) {
  const dashboardId = req.nextUrl.searchParams.get("dashboardId") || "admin-executive";
  const { headers, userKey, userRole } = resolveAuthContext(req);
  const authorizedIds = getAuthorizedWidgetIds(userRole, dashboardId);

  // 1. Try existing backend preferences API
  try {
    const remoteRes = await fetch(`${BACKEND_API_URL}/users/me/preferences`, {
      headers,
      signal: AbortSignal.timeout(3500),
    });
    if (remoteRes.ok) {
      const prefs = await remoteRes.json();
      const savedMap = prefs?.adminDashboardLayouts as Record<string, unknown> | undefined;
      if (savedMap && savedMap[dashboardId]) {
        const sanitized = sanitizeDashboardLayoutPayload(
          savedMap[dashboardId],
          dashboardId,
          authorizedIds
        );
        return NextResponse.json(sanitized, { headers: NO_CACHE_HEADERS });
      }
    }
  } catch {
    // Fallback to session/server memory store
  }

  // 2. Fallback to per-user server memory store
  const store = getLayoutMemoryStore();
  const userLayouts = store.get(userKey);
  const sanitized = sanitizeDashboardLayoutPayload(
    userLayouts?.[dashboardId],
    dashboardId,
    authorizedIds
  );
  return NextResponse.json(sanitized, { headers: NO_CACHE_HEADERS });
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const dashboardId =
      typeof body?.dashboardId === "string" && body.dashboardId.trim()
        ? body.dashboardId.trim()
        : "admin-executive";

    const { headers, userKey, userRole } = resolveAuthContext(req);
    const authorizedIds = getAuthorizedWidgetIds(userRole, dashboardId);

    // Server-side validation & sanitization (never trust client widget IDs or permissions)
    const sanitized = sanitizeDashboardLayoutPayload(body, dashboardId, authorizedIds);

    // 1. Persist to per-user server store
    const store = getLayoutMemoryStore();
    const existing = store.get(userKey) || {};
    existing[dashboardId] = sanitized;
    store.set(userKey, existing);

    // 2. Persist to existing ESP CORE backend user preferences
    try {
      let currentPrefs: Record<string, unknown> = {};
      const getRes = await fetch(`${BACKEND_API_URL}/users/me/preferences`, {
        headers,
        signal: AbortSignal.timeout(3000),
      });
      if (getRes.ok) {
        currentPrefs = (await getRes.json()) || {};
      }
      const prevDashboards =
        (currentPrefs.adminDashboardLayouts as Record<string, unknown>) || {};
      await fetch(`${BACKEND_API_URL}/users/me/preferences`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          adminDashboardLayouts: {
            ...prevDashboards,
            [dashboardId]: sanitized,
          },
        }),
        signal: AbortSignal.timeout(3500),
      });
    } catch {
      // Backend preferences endpoint optional in offline mode
    }

    return NextResponse.json(sanitized, { headers: NO_CACHE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Invalid dashboard layout payload" },
      { status: 400, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const dashboardId = req.nextUrl.searchParams.get("dashboardId") || "admin-executive";
  const { headers, userKey, userRole } = resolveAuthContext(req);
  const authorizedIds = getAuthorizedWidgetIds(userRole, dashboardId);

  const store = getLayoutMemoryStore();
  const existing = store.get(userKey);
  if (existing && existing[dashboardId]) {
    delete existing[dashboardId];
    store.set(userKey, existing);
  }

  try {
    const getRes = await fetch(`${BACKEND_API_URL}/users/me/preferences`, {
      headers,
      signal: AbortSignal.timeout(3000),
    });
    if (getRes.ok) {
      const currentPrefs = (await getRes.json()) || {};
      const prevDashboards = {
        ...((currentPrefs.adminDashboardLayouts as Record<string, unknown>) || {}),
      };
      delete prevDashboards[dashboardId];
      await fetch(`${BACKEND_API_URL}/users/me/preferences`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ adminDashboardLayouts: prevDashboards }),
        signal: AbortSignal.timeout(3500),
      });
    }
  } catch {
    // Ignore backend offline
  }

  const defaultPayload = sanitizeDashboardLayoutPayload(null, dashboardId, authorizedIds);
  return NextResponse.json(defaultPayload, { headers: NO_CACHE_HEADERS });
}
