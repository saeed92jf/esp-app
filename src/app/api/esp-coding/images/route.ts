import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface ImageOverrides {
  products: Record<string, string>;
  forms: Record<string, string>;
  materials: Record<string, string>;
}

const MIME_MAP: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

function resolveStoragePaths() {
  const prodDataRoot = "C:\\ESP_DATA\\live\\data";
  const baseDir = fs.existsSync(prodDataRoot)
    ? prodDataRoot
    : path.join(process.cwd(), "data");
  const imagesDir = path.join(baseDir, "coding-images");
  const manifestPath = path.join(baseDir, "coding-image-overrides.json");
  return { baseDir, imagesDir, manifestPath };
}

function readOverrides(manifestPath: string): ImageOverrides {
  try {
    if (!fs.existsSync(manifestPath)) {
      return { products: {}, forms: {}, materials: {} };
    }
    const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    return {
      products: parsed?.products && typeof parsed.products === "object" ? parsed.products : {},
      forms: parsed?.forms && typeof parsed.forms === "object" ? parsed.forms : {},
      materials: parsed?.materials && typeof parsed.materials === "object" ? parsed.materials : {},
    };
  } catch {
    return { products: {}, forms: {}, materials: {} };
  }
}

function writeOverrides(manifestPath: string, data: ImageOverrides) {
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(data, null, 2), "utf8");
}

export async function GET(req: NextRequest) {
  const { imagesDir, manifestPath } = resolveStoragePaths();
  const fileParam = req.nextUrl.searchParams.get("file");

  if (fileParam) {
    const safeName = path.basename(fileParam);
    const fullPath = path.join(imagesDir, safeName);
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }
    const ext = path.extname(safeName).toLowerCase();
    const contentType = MIME_MAP[ext] || "application/octet-stream";
    const buf = fs.readFileSync(fullPath);
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  return NextResponse.json({ overrides: readOverrides(manifestPath) });
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const targetType = String(formData.get("targetType") || "").trim();
    const targetKey = String(formData.get("targetKey") || "").trim();
    const file = formData.get("file");

    if ((targetType !== "product" && targetType !== "form" && targetType !== "material") || !targetKey) {
      return NextResponse.json({ error: "Invalid targetType or targetKey" }, { status: 400 });
    }
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be smaller than 5 MB" }, { status: 400 });
    }

    const ext = path.extname(file.name || ".png").toLowerCase() || ".png";
    if (!MIME_MAP[ext]) {
      return NextResponse.json({ error: "Unsupported image format" }, { status: 400 });
    }

    const { imagesDir, manifestPath } = resolveStoragePaths();
    fs.mkdirSync(imagesDir, { recursive: true });

    const safeKey = targetKey.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60);
    const filename = `${targetType}-${safeKey}-${Date.now()}${ext}`;
    const fullPath = path.join(imagesDir, filename);
    const arrayBuffer = await file.arrayBuffer();
    fs.writeFileSync(fullPath, Buffer.from(arrayBuffer));

    const url = `/api/esp-coding/images?file=${encodeURIComponent(filename)}`;
    const overrides = readOverrides(manifestPath);
    if (targetType === "product") {
      overrides.products[targetKey] = url;
    } else if (targetType === "form") {
      overrides.forms[targetKey] = url;
    } else {
      overrides.materials[targetKey] = url;
    }
    writeOverrides(manifestPath, overrides);

    return NextResponse.json({ ok: true, url, overrides }, { status: 201 });
  } catch (err: unknown) {
    console.error("POST /api/esp-coding/images error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save image" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const targetType = String(body?.targetType || "").trim();
    const targetKey = String(body?.targetKey || "").trim();
    if ((targetType !== "product" && targetType !== "form" && targetType !== "material") || !targetKey) {
      return NextResponse.json({ error: "Invalid targetType or targetKey" }, { status: 400 });
    }

    const { manifestPath } = resolveStoragePaths();
    const overrides = readOverrides(manifestPath);
    if (targetType === "product") {
      delete overrides.products[targetKey];
    } else if (targetType === "form") {
      delete overrides.forms[targetKey];
    } else {
      delete overrides.materials[targetKey];
    }
    writeOverrides(manifestPath, overrides);

    return NextResponse.json({ ok: true, overrides });
  } catch (err: unknown) {
    console.error("DELETE /api/esp-coding/images error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to reset image" },
      { status: 500 }
    );
  }
}
