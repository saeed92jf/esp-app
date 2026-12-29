import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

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

  return (
    process.env.ESP_UPLOADS_DIR ||
    (process.platform === "win32" ? "D:\\ESP_DATA\\live\\uploads" : "/data/uploads")
  );
}

/**
 * Extensionless binary stream endpoint for in-browser PDF.js rendering.
 * Because neither the URL nor response headers contain `.pdf` or `application/pdf`,
 * download managers (e.g. IDM) never hijack inline previews with HTTP 204.
 */
export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("k") || "";
  if (!key) {
    return NextResponse.json({ error: "Missing k parameter" }, { status: 400 });
  }

  let decoded = "";
  try {
    decoded = Buffer.from(key, "base64url").toString("utf-8");
  } catch {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  const relPath = decoded.replace(/^\/api\/media\//, "").replace(/^\/+/, "");
  const rootDir = path.resolve(resolveUploadsDir());
  const targetPath = path.resolve(rootDir, relPath);

  if (!targetPath.startsWith(rootDir + path.sep)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const buf = fs.readFileSync(targetPath);
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(buf.byteLength),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
