// src/app/api/projects/gallery/[...path]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import { AUTH_TOKEN_KEY } from "@/services/core/types";

async function proxyGalleryRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const subPath = path.join("/");
    const incomingUrl = new URL(req.url);
    const targetUrl = new URL(`${BACKEND_API_URL}/projects/gallery/${subPath}`);
    incomingUrl.searchParams.forEach((value, key) => {
      targetUrl.searchParams.set(key, value);
    });

    const headers = new Headers();
    const authHeader = req.headers.get("authorization");
    if (authHeader) {
      headers.set("Authorization", authHeader);
    } else {
      const cookieToken =
        req.cookies.get(AUTH_TOKEN_KEY)?.value || req.cookies.get("esp_auth_token")?.value;
      if (cookieToken) {
        headers.set("Authorization", `Bearer ${cookieToken}`);
      }
    }
    const contentType = req.headers.get("content-type");
    if (contentType) {
      headers.set("Content-Type", contentType);
    }

    const method = req.method.toUpperCase();
    const body =
      method === "GET" || method === "HEAD" || method === "DELETE"
        ? undefined
        : await req.arrayBuffer();

    const upstream = await fetch(targetUrl.toString(), {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(60000),
    });

    if (upstream.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const upstreamContentType = upstream.headers.get("content-type") || "application/json";
    if (upstreamContentType.startsWith("image/") || upstream.headers.get("content-disposition")?.includes("attachment")) {
      const buf = await upstream.arrayBuffer();
      const disp = upstream.headers.get("content-disposition");
      return new NextResponse(buf, {
        status: upstream.status,
        headers: {
          "Content-Type": upstreamContentType,
          "Cache-Control": upstream.headers.get("cache-control") || "private, max-age=86400",
          ...(upstream.headers.get("etag") ? { ETag: upstream.headers.get("etag")! } : {}),
          ...(disp ? { "Content-Disposition": disp } : {}),
        },
      });
    }

    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstreamContentType,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gallery proxy error";
    return NextResponse.json({ detail: message }, { status: 502 });
  }
}

export const GET = proxyGalleryRequest;
export const POST = proxyGalleryRequest;
export const PATCH = proxyGalleryRequest;
export const DELETE = proxyGalleryRequest;
