import { NextRequest, NextResponse } from "next/server";
import { batchUpdateServerAdminUsers } from "@/lib/server/admin-store";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import type { User } from "@/modules/admin/types/admin.types";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const items: Array<{ id: string; updates: Partial<User> }> = Array.isArray(body?.items)
      ? body.items
      : Array.isArray(body?.batch)
      ? body.batch
      : [];

    if (items.length === 0) {
      return NextResponse.json({ data: [], updatedCount: 0 });
    }

    const authHeader = req.headers.get("authorization");
    try {
      const remoteRes = await fetch(`${BACKEND_API_URL}/admin/users/batch`, {
        method: "PATCH",
        headers: {
          ...(authHeader ? { Authorization: authHeader } : {}),
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ items }),
        signal: AbortSignal.timeout(6000),
      });

      if (remoteRes.ok) {
        const remoteData = await remoteRes.json();
        batchUpdateServerAdminUsers(items);
        return NextResponse.json(remoteData);
      }
    } catch {
      // Fallback transparently to server store below
    }

    const { updatedUsers } = batchUpdateServerAdminUsers(items);
    return NextResponse.json({ data: updatedUsers, updatedCount: updatedUsers.length });
  } catch (err: any) {
    return NextResponse.json(
      { error_code: "INTERNAL_ERROR", message: err?.message || "Batch update failed" },
      { status: 500 }
    );
  }
}
