import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { resolveEspDataDir } from '@/lib/server/esp-data-dir';
import type { ESPProductMediaOverride } from '@/modules/products/types';

const MAP_FILENAME = 'esp_product_media_map.json';

function readMap(): Record<string, ESPProductMediaOverride> {
  const dir = resolveEspDataDir();
  const fp = path.join(dir, MAP_FILENAME);
  if (!fs.existsSync(fp)) return {};
  try {
    return JSON.parse(fs.readFileSync(fp, 'utf-8')) as Record<
      string,
      ESPProductMediaOverride
    >;
  } catch {
    return {};
  }
}

function writeMap(data: Record<string, ESPProductMediaOverride>): void {
  const dir = resolveEspDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const fp = path.join(dir, MAP_FILENAME);
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), 'utf-8');
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const map = readMap();
  return NextResponse.json({
    slug,
    override: map[slug] ?? null,
  });
}

/**
 * Updates product-to-gallery associations ONLY (cardImage, heroImage, carouselImages).
 * IMPORTANT: Removing an image from a product carousel NEVER deletes the underlying
 * photo file or record from the central Product Gallery (`project_gallery.db`).
 */
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!slug) {
    return NextResponse.json({ error: 'Missing product slug' }, { status: 400 });
  }

  let body: ESPProductMediaOverride;
  try {
    body = (await req.json()) as ESPProductMediaOverride;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const map = readMap();
  const next: ESPProductMediaOverride = {
    cardImageId: body.cardImageId ?? null,
    cardImageUrl: body.cardImageUrl ?? null,
    heroImageId: body.heroImageId ?? null,
    heroImageUrl: body.heroImageUrl ?? null,
    carouselImages: Array.isArray(body.carouselImages)
      ? body.carouselImages
      : [],
    updatedAt: new Date().toISOString(),
  };

  map[slug] = next;
  writeMap(map);

  return NextResponse.json({
    ok: true,
    slug,
    override: next,
  });
}
