import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import { AUTH_TOKEN_KEY } from "@/services/core/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const targetUrl = new URL(`${BACKEND_API_URL}/customers/contacts`);
    for (const key of ["search", "customer_id", "company_autoid", "limit", "offset"]) {
      const val = searchParams.get(key);
      if (val !== null && val !== "") {
        targetUrl.searchParams.set(key, val);
      }
    }

    const headers = new Headers({ Accept: "application/json" });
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

    const res = await fetch(targetUrl.toString(), {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch company contacts";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
