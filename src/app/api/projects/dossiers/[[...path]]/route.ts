import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import { resolveEspDataDir } from "@/lib/server/esp-data-dir";

interface DossiersPayload {
  generated_at?: string | null;
  total_dossiers?: number;
  dossiers?: Record<string, unknown>;
}

interface SummaryPayload {
  generated_at?: string | null;
  total_dossiers?: number;
  summary?: Record<string, unknown>;
}

let cachedSummary: { mtimeMs: number; data: SummaryPayload } | null = null;
let cachedFull: { mtimeMs: number; data: DossiersPayload } | null = null;

function readSummaryFromDisk(): SummaryPayload {
  const filePath = path.join(resolveEspDataDir(), "project_dossiers_summary.json");
  if (!fs.existsSync(filePath)) {
    return { generated_at: null, total_dossiers: 0, summary: {} };
  }
  const mtimeMs = fs.statSync(filePath).mtimeMs;
  if (cachedSummary && cachedSummary.mtimeMs === mtimeMs) {
    return cachedSummary.data;
  }
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8")) as SummaryPayload;
  cachedSummary = { mtimeMs, data: parsed };
  return parsed;
}

function readFullFromDisk(): DossiersPayload {
  const filePath = path.join(resolveEspDataDir(), "project_dossiers.json");
  if (!fs.existsSync(filePath)) {
    return { generated_at: null, total_dossiers: 0, dossiers: {} };
  }
  const mtimeMs = fs.statSync(filePath).mtimeMs;
  if (cachedFull && cachedFull.mtimeMs === mtimeMs) {
    return cachedFull.data;
  }
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8")) as DossiersPayload;
  cachedFull = { mtimeMs, data: parsed };
  return parsed;
}

function normalizeJobKey(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase();
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  try {
    const { path: segs = [] } = await context.params;
    const authHeader = req.headers.get("authorization");

    // Forward to FastAPI backend when authenticated with Bearer token
    if (authHeader && segs.length > 0) {
      try {
        const subPath = segs.map((s) => encodeURIComponent(s)).join("/");
        const remoteRes = await fetch(`${BACKEND_API_URL}/projects/dossiers/${subPath}`, {
          headers: {
            Authorization: authHeader,
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(4000),
        });
        if (remoteRes.ok) {
          return NextResponse.json(await remoteRes.json());
        }
      } catch {
        // Fall through to direct master data share read
      }
    }

    if (segs.length === 0 || segs[0] === "summary") {
      return NextResponse.json(readSummaryFromDisk());
    }

    // PostgreSQL-first lookup via esp-stores
    try {
      const base = BACKEND_API_URL.replace(/\/+$/, "");
      const pgRes = await fetch(
        `${base}/esp-stores/dossiers/${encodeURIComponent(decodeURIComponent(segs[0]))}`,
        { cache: "no-store", signal: AbortSignal.timeout(3000) }
      );
      if (pgRes.ok) {
        const pgPayload = await pgRes.json();
        if (pgPayload && pgPayload.found) {
          return NextResponse.json(pgPayload, {
            headers: { "X-Data-Source": "postgresql" },
          });
        }
      }
    } catch {
      // Fall through to direct master data share read
    }

    const key = normalizeJobKey(decodeURIComponent(segs[0]));
    const payload = readFullFromDisk();
    const dossiers = payload.dossiers || {};
    const dossier = dossiers[key] ?? null;

    return NextResponse.json({
      found: Boolean(dossier),
      job_no: key,
      generated_at: payload.generated_at ?? null,
      dossier,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load project dossiers";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
