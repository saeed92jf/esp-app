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

  // Sync card/carousel flags back to the central Product Gallery API (single source of truth)
  const backendRaw =
    process.env.BACKEND_API_URL ||
    process.env.ESP_CORE_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:8000';
  const backendBase = backendRaw.replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
  const authHeader = req.headers.get('authorization');
  const cookieHeader = req.headers.get('cookie');
  const forwardHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authHeader) forwardHeaders['Authorization'] = authHeader;
  if (cookieHeader) forwardHeaders['Cookie'] = cookieHeader;

  const galleryItems = (next.carouselImages || []).filter(
    (it) => it.source === 'gallery' && it.id && !it.id.startsWith(`${slug}-`),
  );
  if (authHeader || cookieHeader) {
    await Promise.allSettled(
      galleryItems.map((it) =>
        fetch(`${backendBase}/api/v1/projects/gallery/photos/${encodeURIComponent(it.id)}`, {
          method: 'PATCH',
          headers: forwardHeaders,
          body: JSON.stringify({
            product_slug: slug,
            show_on_card: it.id === next.cardImageId,
            show_in_carousel: true,
          }),
        }),
      ),
    );
  }

  return NextResponse.json({
    ok: true,
    slug,
    override: next,
  });
}
