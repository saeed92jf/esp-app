import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";

async function proxy(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  try {
    const { path = [] } = await context.params;
    const subPath = path.length > 0 ? `/${path.map(encodeURIComponent).join("/")}` : "";
    const qs = req.nextUrl.search || "";
    const targetUrl = `${BACKEND_API_URL}/punch-laser-logs${subPath}${qs}`;

    const headers: Record<string, string> = { Accept: "application/json" };
    const auth = req.headers.get("authorization");
    if (auth) headers["Authorization"] = auth;
    const contentType = req.headers.get("content-type");
    if (contentType) headers["Content-Type"] = contentType;

    const init: RequestInit = { method: req.method, headers, cache: "no-store" };
    if (req.method !== "GET" && req.method !== "HEAD") {
      init.body = await req.text();
    }

    const res = await fetch(targetUrl, init);
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to reach punch-laser-logs API" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxy(req, ctx);
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxy(req, ctx);
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxy(req, ctx);
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxy(req, ctx);
}
