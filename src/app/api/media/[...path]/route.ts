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
  ].filter(Boolean) as string[];

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return dir;
    } catch {}
  }

  return process.env.ESP_UPLOADS_DIR || (process.platform === "win32" ? "D:\\ESP_DATA\\live\\uploads" : "/data/uploads");
}

export async function GET(
  req: NextRequest,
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
  const isStreamMode = req.nextUrl.searchParams.get("stream") === "1";
  const contentType = isStreamMode
    ? "application/octet-stream"
    : MIME_TYPES[ext] || "application/octet-stream";

  const fileBuffer = fs.readFileSync(targetPath);
  const totalSize = fileBuffer.byteLength;
  const safeFileName = encodeURIComponent(path.basename(targetPath));

  const baseHeaders: Record<string, string> = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `inline; filename*=UTF-8''${safeFileName}`,
    "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
  };

  // Support HTTP Byte-Range requests (206 Partial Content) for streaming PDF/video viewers
  const rangeHeader = req.headers.get("range");
  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace(/^bytes=/, "").split("-");
    const start = startStr ? parseInt(startStr, 10) : 0;
    const end = endStr ? Math.min(parseInt(endStr, 10), totalSize - 1) : totalSize - 1;
    if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < totalSize) {
      const chunk = fileBuffer.subarray(start, end + 1);
      return new NextResponse(new Uint8Array(chunk), {
        status: 206,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Content-Length": String(chunk.byteLength),
        },
      });
    }
  }

  return new NextResponse(new Uint8Array(fileBuffer), {
    status: 200,
    headers: {
      ...baseHeaders,
      "Content-Length": String(totalSize),
    },
  });
}
