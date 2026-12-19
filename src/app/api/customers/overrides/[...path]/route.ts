import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import { AUTH_TOKEN_KEY } from "@/services/core/types";

export const dynamic = "force-dynamic";

function extractAuthHeader(req: NextRequest): string | undefined {
  const h = req.headers.get("authorization");
  if (h) return h;
  const tok = req.cookies.get(AUTH_TOKEN_KEY)?.value || req.cookies.get("esp_auth_token")?.value;
  return tok ? `Bearer ${tok}` : undefined;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const subPath = path.join("/");
    const auth = extractAuthHeader(req);
    const res = await fetch(`${BACKEND_API_URL}/customers/overrides/${subPath}`, {
      headers: {
        Accept: "application/json",
        ...(auth ? { Authorization: auth } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => []);
    return NextResponse.json(data, { status: res.status });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch overrides";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const subPath = path.join("/");
    const body = await req.json();
    const auth = extractAuthHeader(req);
    const res = await fetch(`${BACKEND_API_URL}/customers/overrides/${subPath}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(auth ? { Authorization: auth } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save override";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
