import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

const MIME_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
  ".dwg": "application/acad",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".xls": "application/vnd.ms-excel",
  ".json": "application/json",
};

function resolveUploadsDir(): string {
  const candidates = [
    process.env.ESP_UPLOADS_DIR,
    "/data/uploads",
    "D:\\ESP_DATA\\live\\uploads",
    "\\\\S-jalilipc\\ESP_DATA\\live\\uploads",
    "\\\\S-jalilipc\\esp_data2\\live\\uploads",
  ].filter(Boolean) as string[];

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return dir;
    } catch {}
  }

  return process.env.ESP_UPLOADS_DIR || (process.platform === "win32" ? "D:\\ESP_DATA\\live\\uploads" : "/data/uploads");
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments = [] } = await context.params;
  if (!segments.length) {
    return NextResponse.json({ error: "Missing media path" }, { status: 400 });
  }

  const rootDir = path.resolve(resolveUploadsDir());
  const requestedPath = path.resolve(rootDir, ...segments.map((s) => decodeURIComponent(s)));

  // Prevent path traversal outside uploads root
  if (!requestedPath.startsWith(rootDir + path.sep)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let targetPath = requestedPath;
  if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
    const reqExt = path.extname(requestedPath).toLowerCase();
    if ([".png", ".jpg", ".jpeg", ".gif", ".ico", ".bmp"].includes(reqExt)) {
      const stem = requestedPath.slice(0, -reqExt.length);
      for (const fallbackExt of [".webp", ".svg"]) {
        const candidate = `${stem}${fallbackExt}`;
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          targetPath = candidate;
          break;
        }
      }
    }
  }

  if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const ext = path.extname(targetPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const fileBuffer = fs.readFileSync(targetPath);

  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
