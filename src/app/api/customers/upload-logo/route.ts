// src/app/api/customers/upload-logo/route.ts
import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";

const MAX_LOGO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".svg",
  ".gif",
  ".avif",
  ".ico",
]);

const MIME_TO_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "image/x-icon": ".ico",
  "image/vnd.microsoft.icon": ".ico",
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

  return (
    process.env.ESP_UPLOADS_DIR ||
    (process.platform === "win32" ? "D:\\ESP_DATA\\live\\uploads" : "/data/uploads")
  );
}

function resolveLogoExtension(file: File): string | null {
  const rawExt = path.extname(file.name || "").toLowerCase();
  if (rawExt && ALLOWED_EXTENSIONS.has(rawExt)) {
    return rawExt === ".jpeg" ? ".jpg" : rawExt;
  }
  const mime = (file.type || "").toLowerCase().split(";")[0].trim();
  if (mime && MIME_TO_EXT[mime]) {
    return MIME_TO_EXT[mime];
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "Uploaded file is empty" }, { status: 400 });
    }

    if (file.size > MAX_LOGO_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Logo file must be under 5MB." },
        { status: 400 }
      );
    }

    const ext = resolveLogoExtension(file);
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported image format. Allowed: SVG, PNG, JPG, WEBP, GIF, AVIF, ICO." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Save strictly to external persistent uploads root (Rule 32)
    // served via rewrite /customers/* -> /api/media/customers/*
    const uploadsRoot = resolveUploadsDir();
    const uploadsDir = path.join(uploadsRoot, "customers", "logos");
    await fsp.mkdir(uploadsDir, { recursive: true });

    const safeName = `custom_${Date.now()}_${Math.random().toString(36).substring(2, 8)}${ext}`;
    const filePath = path.join(uploadsDir, safeName);

    await fsp.writeFile(filePath, buffer);

    const logoUrl = `/customers/logos/${safeName}`;
    return NextResponse.json(
      { url: logoUrl, fileName: safeName, size: file.size, ext },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("POST /api/customers/upload-logo error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to upload logo" },
      { status: 500 }
    );
  }
}

