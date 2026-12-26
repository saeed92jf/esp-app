import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { resolveEspDataDir } from "@/lib/server/esp-data-dir";
import { loadEspProducts } from "@/lib/server/product-catalog-store";
import { loadProductGalleryMediaMap } from "@/lib/server/product-gallery-media";

const OVERRIDES_FILE = "esp_coding_media_overrides.json";

interface CodingMediaOverride {
  imageUrl: string;
  source: "gallery" | "coding-docs";
  updatedAt: string;
}

type OverridesMap = Record<string, CodingMediaOverride>;

function getOverridesPath(): string {
  const dataDir = resolveEspDataDir();
  return path.join(dataDir, OVERRIDES_FILE);
}

function readOverrides(): OverridesMap {
  const filePath = getOverridesPath();
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf-8")) as OverridesMap;
    }
  } catch (err) {
    console.error("[CodingMedia] Error reading overrides:", err);
  }
  return {};
}

function writeOverrides(data: OverridesMap): void {
  const filePath = getOverridesPath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.tmp.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmp, filePath);
}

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
  return process.platform === "win32" ? "D:\\ESP_DATA\\live\\uploads" : "/data/uploads";
}

function scanImages(dir: string, urlPrefix: string, maxItems = 120): Array<{ name: string; url: string; folder: string }> {
  const results: Array<{ name: string; url: string; folder: string }> = [];
  if (!fs.existsSync(dir)) return results;

  const exts = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);
  const walk = (current: string, rel: string) => {
    if (results.length >= maxItems) return;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (results.length >= maxItems) return;
      const full = path.join(current, entry.name);
      const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(full, nextRel);
      } else if (exts.has(path.extname(entry.name).toLowerCase())) {
        results.push({
          name: entry.name,
          url: `${urlPrefix}/${nextRel.split("/").map(encodeURIComponent).join("/")}`,
          folder: rel || "root",
        });
      }
    }
  };
  walk(dir, "");
  return results;
}

export async function GET() {
  try {
    const overrides = readOverrides();
    const galleryMediaMap = await loadProductGalleryMediaMap();
    const uploadsDir = resolveUploadsDir();

    const products = (loadEspProducts() as unknown as Array<{
      id: string;
      slug: string;
      code: string;
      categoryId: string;
      name: { en: string; fa?: string };
      cardImage?: string | null;
      espCoding?: {
        productionCode?: string;
        productionCategory?: string;
        internalProduct?: string;
        productType?: string;
      };
    }>).map((p) => {
      const ov = overrides[p.code];
      const liveMedia = galleryMediaMap[p.slug];
      const defaultGalleryUrl =
        liveMedia?.cardImageUrl ||
        liveMedia?.heroImageUrl ||
        p.cardImage ||
        `/api/media/products/${p.slug}/main.webp`;
      return {
        id: p.id,
        slug: p.slug,
        code: p.code,
        categoryId: p.categoryId,
        nameEn: p.name.en,
        nameFa: p.name.fa || p.name.en,
        productionCategory: p.espCoding?.productionCategory || "",
        internalProduct: p.espCoding?.internalProduct || "",
        imageUrl: ov?.imageUrl || defaultGalleryUrl,
        defaultImageUrl: defaultGalleryUrl,
        source: ov?.source || "gallery",
        isOverridden: Boolean(ov),
        updatedAt: ov?.updatedAt || null,
      };
    });

    const codingDocsImages = [
      ...scanImages(path.join(uploadsDir, "coding-docs", "Production Form"), "/coding-docs/Production Form", 80),
    ];

    const galleryImages = products.map((p) => ({
      name: p.nameEn,
      url: p.defaultImageUrl,
      folder: p.categoryId,
    }));

    return NextResponse.json({
      products,
      codingDocsImages,
      galleryImages,
      overrideCount: Object.keys(overrides).length,
    });
  } catch (err: unknown) {
    console.error("GET /api/esp-coding/media error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load coding media" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, imageUrl, source, reset } = body as {
      code?: string;
      imageUrl?: string;
      source?: "gallery" | "coding-docs";
      reset?: boolean;
    };

    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Product code is required" }, { status: 400 });
    }

    const overrides = readOverrides();
    if (reset) {
      delete overrides[code];
    } else {
      if (!imageUrl || typeof imageUrl !== "string") {
        return NextResponse.json({ error: "imageUrl is required" }, { status: 400 });
      }
      overrides[code] = {
        imageUrl,
        source: source === "coding-docs" ? "coding-docs" : "gallery",
        updatedAt: new Date().toISOString(),
      };
    }

    writeOverrides(overrides);
    return NextResponse.json({ ok: true, code, override: overrides[code] || null });
  } catch (err: unknown) {
    console.error("POST /api/esp-coding/media error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update coding media" },
      { status: 500 }
    );
  }
}
