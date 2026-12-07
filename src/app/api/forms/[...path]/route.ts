// src/app/api/forms/[...path]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";

async function proxyFormsRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const subPath = path.map((seg) => encodeURIComponent(seg)).join("/");
    const incomingUrl = new URL(req.url);
    const targetUrl = new URL(`${BACKEND_API_URL}/forms/${subPath}`);
    incomingUrl.searchParams.forEach((value, key) => {
      targetUrl.searchParams.set(key, value);
    });

    const headers = new Headers();
    const authHeader = req.headers.get("authorization");
    if (authHeader) headers.set("Authorization", authHeader);
    const contentType = req.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);

    const method = req.method.toUpperCase();
    const body =
      method === "GET" || method === "HEAD" || method === "DELETE"
        ? undefined
        : await req.arrayBuffer();

    const upstream = await fetch(targetUrl.toString(), {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(90000),
    });

    if (upstream.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const upstreamContentType = upstream.headers.get("content-type") || "application/json";
    const disp = upstream.headers.get("content-disposition");
    const isBinary =
      upstreamContentType.startsWith("application/pdf") ||
      upstreamContentType.startsWith("application/octet-stream") ||
      upstreamContentType.startsWith("application/vnd.") ||
      upstreamContentType.startsWith("image/") ||
      Boolean(disp && (disp.includes("attachment") || disp.includes("inline")));

    if (isBinary) {
      const buf = await upstream.arrayBuffer();
      return new NextResponse(buf, {
        status: upstream.status,
        headers: {
          "Content-Type": upstreamContentType,
          ...(disp ? { "Content-Disposition": disp } : {}),
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstreamContentType,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Forms proxy error";
    return NextResponse.json({ detail: message }, { status: 502 });
  }
}

export const GET = proxyFormsRequest;
export const POST = proxyFormsRequest;
export const PUT = proxyFormsRequest;
export const PATCH = proxyFormsRequest;
export const DELETE = proxyFormsRequest;
