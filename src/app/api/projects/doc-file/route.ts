// src/app/api/projects/doc-file/route.ts
// Safely streams real project reference PDFs/files by docNo
// Fast in-memory directory index + 60s cooldown when network share is offline
import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const SHARED_UPLOADS =
  process.env.ESP_UPLOADS_DIR || "\\\\S-jalilipc\\ESP_DATA\\live\\uploads";

const MIME_MAP: Record<string, string> = {
  ".pdf": "application/pdf",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".xls": "application/vnd.ms-excel",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".doc": "application/msword",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

interface CachedIndex {
  ts: number;
  files: { fullPath: string; lowerName: string; ext: string; scoreBoost: number }[];
}

const INDEX_CACHE = new Map<string, CachedIndex>();
const CACHE_TTL_MS = 5 * 60 * 1000;
let shareOfflineUntil = 0;

function getRootsForEsp(espNumber: string): string[] {
  const num = espNumber.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const digits = num.replace(/^ESP/i, "");
  const roots: string[] = [];
  if (Date.now() > shareOfflineUntil && SHARED_UPLOADS) {
    roots.push(path.join(SHARED_UPLOADS, "projects", num));
    if (digits) roots.push(path.join(SHARED_UPLOADS, "projects", `ESP ${digits}`));
  }
  if (digits) {
    roots.push(`E:\\ESP ${digits}`);
    roots.push(`E:\\ESP${digits}`);
  }
  return roots;
}

function buildIndex(espNumber: string): CachedIndex["files"] {
  const key = espNumber.trim().toUpperCase();
  const cached = INDEX_CACHE.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.files;
  }

  const files: CachedIndex["files"] = [];
  const roots = getRootsForEsp(key);

  const walk = (dir: string, depth: number) => {
    if (depth > 6) return;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full, depth + 1);
        continue;
      }
      const ext = path.extname(ent.name).toLowerCase();
      if (!MIME_MAP[ext]) continue;
      const lowerName = ent.name.toLowerCase();
      const lowerFull = full.toLowerCase();
      let scoreBoost = 0;
      if (ext === ".pdf") scoreBoost += 100;
      if (lowerFull.includes("last version")) scoreBoost += 40;
      if (lowerName.includes("revised")) scoreBoost += 10;
      if (full.startsWith("\\\\")) scoreBoost += 5; // prefer shared reference PC when online
      files.push({ fullPath: full, lowerName, ext, scoreBoost });
    }
  };

  for (const root of roots) {
    try {
      if (fs.existsSync(root)) {
        walk(root, 0);
      } else if (root.startsWith("\\\\")) {
        shareOfflineUntil = Date.now() + 60_000;
      }
    } catch {
      if (root.startsWith("\\\\")) {
        shareOfflineUntil = Date.now() + 60_000;
      }
    }
  }

  INDEX_CACHE.set(key, { ts: Date.now(), files });
  return files;
}

function findMatchingFile(espNumber: string, docNo: string): string | null {
  const cleanDoc = docNo.trim().toLowerCase();
  if (!cleanDoc || cleanDoc.length < 4) return null;
  const baseDoc = cleanDoc.replace(/-0?\d{1,2}$/, "");
  const norm = (s: string) => s.replace(/[.#\s_-]+/g, "");
  const normDoc = norm(cleanDoc);
  const files = buildIndex(espNumber);

  let best: { fullPath: string; score: number } | null = null;
  for (const f of files) {
    const exact = f.lowerName.includes(cleanDoc);
    const normMatch = !exact && normDoc.length >= 8 && norm(f.lowerName).includes(normDoc);
    const base = !exact && !normMatch && f.lowerName.includes(baseDoc);
    if (!exact && !normMatch && !base) continue;
    const score = f.scoreBoost + (exact ? 30 : normMatch ? 25 : 0);
    if (!best || score > best.score || (score === best.score && f.fullPath > best.fullPath)) {
      best = { fullPath: f.fullPath, score };
    }
  }
  return best?.fullPath || null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const espNumber = (searchParams.get("esp") || "").trim();
  const docNo = (searchParams.get("docNo") || "").trim();
  const download = searchParams.get("download") === "1";

  if (!espNumber || !docNo) {
    return NextResponse.json({ error: "Missing esp or docNo" }, { status: 400 });
  }
  if (docNo.includes("..") || docNo.includes("/") || docNo.includes("\\")) {
    return NextResponse.json({ error: "Invalid docNo" }, { status: 400 });
  }

  const found = findMatchingFile(espNumber, docNo);
  if (!found) {
    return NextResponse.json(
      { error: `Document file not found for ${docNo}` },
      { status: 404 }
    );
  }

  try {
    const ext = path.extname(found).toLowerCase();
    const mime = MIME_MAP[ext] || "application/octet-stream";
    const fileName = path.basename(found);
    const buffer = fs.readFileSync(found);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to read document" },
      { status: 500 }
    );
  }
}
