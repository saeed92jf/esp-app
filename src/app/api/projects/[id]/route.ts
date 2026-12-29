// src/app/api/projects/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import {
  getServerProjectById,
  updateServerProject,
  deleteServerProject,
} from "@/lib/server/projects-tasks-store";

interface Context {
  params: Promise<{ id: string }>;
}

function resolveAuthHeader(req: NextRequest): string | null {
  const header = req.headers.get("authorization");
  if (header && header.trim()) return header.trim();
  const cookieToken =
    req.cookies.get("esp-auth-token")?.value ||
    req.cookies.get("auth_token")?.value ||
    req.cookies.get("access_token")?.value;
  if (cookieToken && cookieToken.trim() && cookieToken !== "undefined" && cookieToken !== "null") {
    return `Bearer ${decodeURIComponent(cookieToken.trim())}`;
  }
  return null;
}

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const authHeader = resolveAuthHeader(req);

    // Try FastAPI first
    try {
      const remoteRes = await fetch(`${BACKEND_API_URL}/projects/${id}`, {
        headers: {
          ...(authHeader ? { Authorization: authHeader } : {}),
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(20000),
      });

      if (remoteRes.ok) {
        const data = await remoteRes.json();
        return NextResponse.json(data);
      }
      if (remoteRes.status === 401 || remoteRes.status === 403 || remoteRes.status === 404) {
        const errData = await remoteRes.json().catch(() => ({}));
        return NextResponse.json(
          { error: errData?.detail || errData?.error?.message || `Project request failed (${remoteRes.status})` },
          { status: remoteRes.status }
        );
      }
    } catch {
      // Fallback only when backend unreachable
    }

    const project = getServerProjectById(id);
    if (!project) {
      return NextResponse.json({ error: `Project not found: ${id}` }, { status: 404 });
    }
    return NextResponse.json(project);
  } catch (err: any) {
    console.error("GET /api/projects/:id error:", err);
    return NextResponse.json({ error: err?.message || "Failed to fetch project" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const body = await req.json();
    const authHeader = resolveAuthHeader(req);

    // Try FastAPI first
    try {
      const remoteRes = await fetch(`${BACKEND_API_URL}/projects/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      });

      if (remoteRes.ok) {
        const data = await remoteRes.json();
        return NextResponse.json(data);
      }
      if (remoteRes.status === 401 || remoteRes.status === 403 || remoteRes.status === 404) {
        const errData = await remoteRes.json().catch(() => ({}));
        return NextResponse.json(
          { error: errData?.detail || errData?.error?.message || `Failed to update project (${remoteRes.status})` },
          { status: remoteRes.status }
        );
      }
    } catch {
      // Fallback only when backend unreachable
    }

    const updated = updateServerProject(id, body);
    if (!updated) {
      return NextResponse.json({ error: `Project not found: ${id}` }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (err: any) {
    console.error("PATCH /api/projects/:id error:", err);
    return NextResponse.json({ error: err?.message || "Failed to update project" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, ctx: Context) {
  return PATCH(req, ctx);
}

export async function DELETE(req: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const authHeader = resolveAuthHeader(req);

    // Try FastAPI first
    try {
      const remoteRes = await fetch(`${BACKEND_API_URL}/projects/${id}`, {
        method: "DELETE",
        headers: {
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        signal: AbortSignal.timeout(20000),
      });

      if (remoteRes.ok) {
        return NextResponse.json({ success: true, deleted_id: id });
      }
      if (remoteRes.status === 401 || remoteRes.status === 403 || remoteRes.status === 404) {
        const errData = await remoteRes.json().catch(() => ({}));
        return NextResponse.json(
          { error: errData?.detail || errData?.error?.message || `Failed to delete project (${remoteRes.status})` },
          { status: remoteRes.status }
        );
      }
    } catch {
      // Fallback only when backend unreachable
    }

    const success = deleteServerProject(id);
    if (!success) {
      return NextResponse.json({ error: `Project not found: ${id}` }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/projects/:id error:", err);
    return NextResponse.json({ error: err?.message || "Failed to delete project" }, { status: 500 });
  }
}
