// src/app/api/users/me/preferences/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";

const NO_CACHE_HEADERS = {
  "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

const DEFAULT_PREFERENCES = {
  primaryColor: "blue",
  theme: "system",
  quickAccessHrefs: [
    "/ESP-Flow",
    "/tasks",
    "/projects",
    "/customers",
    "/dictionary",
    "/did-you-know",
  ],
  favoriteApps: [
    "/ESP-Flow",
    "/tasks",
    "/projects",
    "/customers",
    "/dictionary",
    "/did-you-know",
  ],
};

function resolveAuthHeaders(req: NextRequest): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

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

  const userId =
    req.headers.get("x-user-id") ||
    req.nextUrl.searchParams.get("userId") ||
    req.nextUrl.searchParams.get("user_id") ||
    req.cookies.get("esp-user-id")?.value ||
    req.cookies.get("esp_user_id")?.value;
  if (userId && userId.trim().toLowerCase() !== "guest") {
    headers["x-user-id"] = userId.trim().toLowerCase();
  }

  const userEmail =
    req.headers.get("x-user-email") ||
    req.nextUrl.searchParams.get("email") ||
    req.cookies.get("esp-user-email")?.value;
  if (userEmail && userEmail.trim().toLowerCase() !== "guest") {
    headers["x-user-email"] = userEmail.trim().toLowerCase();
  }

  return headers;
}

export async function GET(req: NextRequest) {
  try {
    const headers = resolveAuthHeaders(req);
    const search = req.nextUrl.search || "";
    try {
      const remoteRes = await fetch(`${BACKEND_API_URL}/users/me/preferences${search}`, {
        headers,
        signal: AbortSignal.timeout(4000),
      });

      if (remoteRes.ok) {
        const remoteData = await remoteRes.json();
        return NextResponse.json(remoteData, { headers: NO_CACHE_HEADERS });
      }
    } catch {
      // Backend temporarily unreachable
    }

    return NextResponse.json(DEFAULT_PREFERENCES, { headers: NO_CACHE_HEADERS });
  } catch (err: any) {
    return NextResponse.json(DEFAULT_PREFERENCES, { headers: NO_CACHE_HEADERS });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const headers = resolveAuthHeaders(req);
    headers["Content-Type"] = "application/json";

    const body = await req.json();
    const search = req.nextUrl.search || "";

    // Ensure userId is present in payload if known from headers
    if (!body.userId && headers["x-user-id"]) {
      body.userId = headers["x-user-id"];
    }

    try {
      const remoteRes = await fetch(`${BACKEND_API_URL}/users/me/preferences${search}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(4000),
      });

      if (remoteRes.ok) {
        const data = await remoteRes.json();
        return NextResponse.json(data, { headers: NO_CACHE_HEADERS });
      }
      return NextResponse.json(
        { error_code: "PREFERENCES_SAVE_FAILED", message: "Failed to persist preferences" },
        { status: remoteRes.status || 502, headers: NO_CACHE_HEADERS }
      );
    } catch {
      return NextResponse.json(
        { error_code: "SERVICE_UNAVAILABLE", message: "Backend preferences service unreachable" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }
  } catch (err: any) {
    return NextResponse.json(
      { error_code: "INTERNAL_ERROR", message: err?.message || "Invalid preferences payload" },
      { status: 400, headers: NO_CACHE_HEADERS }
    );
  }
}
