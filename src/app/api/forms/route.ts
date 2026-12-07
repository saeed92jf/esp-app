// src/app/api/forms/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";

async function proxyFormsRoot(req: NextRequest) {
  try {
    const incomingUrl = new URL(req.url);
    const targetUrl = new URL(`${BACKEND_API_URL}/forms`);
    incomingUrl.searchParams.forEach((value, key) => {
      targetUrl.searchParams.set(key, value);
    });

    const headers = new Headers();
    const authHeader = req.headers.get("authorization");
    if (authHeader) headers.set("Authorization", authHeader);
    const contentType = req.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);

    const method = req.method.toUpperCase();
    const body = method === "GET" || method === "HEAD" ? undefined : await req.arrayBuffer();

    const upstream = await fetch(targetUrl.toString(), {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(60000),
    });

    if (upstream.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/json",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Forms API proxy error";
    return NextResponse.json({ detail: message }, { status: 502 });
  }
}

export const GET = proxyFormsRoot;
export const POST = proxyFormsRoot;
