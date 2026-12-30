import fs from 'fs';
import path from 'path';
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { resolveEspDataDir } from '@/lib/server/esp-data-dir';
import {
  extractGalleryPhotoIdFromUrl,
  loadProductGalleryMedia,
  stripMediaToken,
} from '@/lib/server/product-gallery-media';
import { AUTH_TOKEN_KEY } from '@/services/core/types';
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

function resolveBackendBase(): string {
  const raw =
    process.env.BACKEND_API_URL ||
    process.env.ESP_CORE_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:8000';
  return raw.replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
}

function resolveAuthHeader(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader) return authHeader;
  const cookieToken =
    req.cookies.get(AUTH_TOKEN_KEY)?.value ||
    req.cookies.get('esp_auth_token')?.value;
  return cookieToken ? `Bearer ${cookieToken}` : null;
}

function resolveGalleryPhotoId(
  id: string | null | undefined,
  url: string | null | undefined,
  source: string | undefined,
  slug: string,
): string | null {
  const fromUrl = extractGalleryPhotoIdFromUrl(url);
  if (fromUrl) return fromUrl;
  if (source === 'gallery' && id && !id.startsWith(`${slug}-`)) {
    return id;
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const override = await loadProductGalleryMedia(slug);
  return NextResponse.json(
    {
      slug,
      override,
    },
    {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    },
  );
}

/**
 * Updates product-to-gallery associations (cardImage, heroImage, carouselImages).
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

  const sanitizedCarousel = Array.isArray(body.carouselImages)
    ? body.carouselImages.map((it) => ({
        ...it,
        url: stripMediaToken(it.url) || it.url,
      }))
    : [];

  const sanitizedCardUrl = stripMediaToken(body.cardImageUrl);
  const sanitizedHeroUrl = stripMediaToken(body.heroImageUrl);
  const cardPhotoId = resolveGalleryPhotoId(
    body.cardImageId,
    sanitizedCardUrl,
    undefined,
    slug,
  );

  // Invariant: whenever a card image is set, it MUST be in the carousel and placed first (#1).
  if (sanitizedCardUrl || body.cardImageId) {
    const matchIdx = sanitizedCarousel.findIndex((it) => {
      if (body.cardImageId && it.id === body.cardImageId) return true;
      const itPid = resolveGalleryPhotoId(it.id, it.url, it.source, slug);
      if (cardPhotoId && itPid && itPid === cardPhotoId) return true;
      if (sanitizedCardUrl && it.url === sanitizedCardUrl) return true;
      return false;
    });
    if (matchIdx > 0) {
      const [cardItem] = sanitizedCarousel.splice(matchIdx, 1);
      sanitizedCarousel.unshift(cardItem);
    } else if (matchIdx === -1 && sanitizedCardUrl) {
      sanitizedCarousel.unshift({
        id: cardPhotoId || body.cardImageId || `${slug}-card`,
        url: sanitizedCardUrl,
        alt: slug,
        source: cardPhotoId ? 'gallery' : 'product',
      });
    }
  }

  // Sync card, carousel, ordering, AND detach removed photos in the central Product Gallery API
  const backendBase = resolveBackendBase();
  const bearerHeader = resolveAuthHeader(req);
  const map = readMap();
  const prevEntry = map[slug];

  let syncStatus: 'synced' | 'partial' | 'skipped_no_auth' = 'synced';
  const failedPatches: string[] = [];

  if (!bearerHeader) {
    syncStatus = 'skipped_no_auth';
  } else {
    const forwardHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: bearerHeader,
    };

    const previousPhotoIds = new Set<string>();
    if (prevEntry?.carouselImages) {
      for (const it of prevEntry.carouselImages) {
        const pid = resolveGalleryPhotoId(it.id, it.url, it.source, slug);
        if (pid) previousPhotoIds.add(pid);
      }
    }
    const prevCardPid = resolveGalleryPhotoId(
      prevEntry?.cardImageId,
      prevEntry?.cardImageUrl,
      undefined,
      slug,
    );
    if (prevCardPid) previousPhotoIds.add(prevCardPid);

    try {
      const existingRes = await fetch(
        `${backendBase}/api/v1/projects/gallery/product-media`,
        {
          cache: 'no-store',
          signal: AbortSignal.timeout(4000),
        },
      );
      if (existingRes.ok) {
        const existingMap = (await existingRes.json()) as Record<
          string,
          ESPProductMediaOverride
        >;
        const backendPrev = existingMap?.[slug];
        if (backendPrev?.carouselImages) {
          for (const it of backendPrev.carouselImages) {
            const pid = resolveGalleryPhotoId(it.id, it.url, it.source, slug);
            if (pid) previousPhotoIds.add(pid);
          }
        }
        const backendPrevCard = resolveGalleryPhotoId(
          backendPrev?.cardImageId,
          backendPrev?.cardImageUrl,
          undefined,
          slug,
        );
        if (backendPrevCard) previousPhotoIds.add(backendPrevCard);
      }
    } catch {
      // Proceed with local previous IDs if backend read times out
    }

    const activePhotoOrder = new Map<string, number>();
    sanitizedCarousel.forEach((it, idx) => {
      const pid = resolveGalleryPhotoId(it.id, it.url, it.source, slug);
      if (pid && !activePhotoOrder.has(pid)) {
        activePhotoOrder.set(pid, idx);
      }
    });

    const patchTasks: Array<{ photoId: string; payload: Record<string, unknown> }> = [];
    for (const [pid, sortIdx] of activePhotoOrder.entries()) {
      patchTasks.push({
        photoId: pid,
        payload: {
          product_slug: slug,
          show_on_card: pid === cardPhotoId,
          show_in_carousel: true,
          sort_order: sortIdx,
        },
      });
    }

    if (cardPhotoId && !activePhotoOrder.has(cardPhotoId)) {
      patchTasks.push({
        photoId: cardPhotoId,
        payload: {
          product_slug: slug,
          show_on_card: true,
        },
      });
    }

    for (const prevPid of previousPhotoIds) {
      if (!activePhotoOrder.has(prevPid) && prevPid !== cardPhotoId) {
        patchTasks.push({
          photoId: prevPid,
          payload: {
            show_on_card: false,
            show_in_carousel: false,
          },
        });
      }
    }

    const results = await Promise.allSettled(
      patchTasks.map(async (task) => {
        const patchRes = await fetch(
          `${backendBase}/api/v1/projects/gallery/photos/${encodeURIComponent(task.photoId)}`,
          {
            method: 'PATCH',
            headers: forwardHeaders,
            body: JSON.stringify(task.payload),
            signal: AbortSignal.timeout(8000),
          },
        );
        if (!patchRes.ok) {
          throw new Error(`${task.photoId}:${patchRes.status}`);
        }
      }),
    );

    results.forEach((result, idx) => {
      if (result.status === 'rejected') {
        failedPatches.push(patchTasks[idx].photoId);
      }
    });
    if (failedPatches.length > 0) {
      syncStatus = 'partial';
    }
  }

  const failedSet = new Set(failedPatches);
  const nowSec = Math.floor(Date.now() / 1000);
  const toPublishedUrl = (
    rawUrl: string | null,
    id: string | null | undefined,
    source: string | undefined,
  ): string | null => {
    if (!rawUrl) return null;
    if (!bearerHeader) return rawUrl;
    const pid = resolveGalleryPhotoId(id, rawUrl, source, slug);
    if (!pid || failedSet.has(pid)) return rawUrl;
    if (
      rawUrl.includes('/api/projects/gallery/media/') ||
      rawUrl.includes('/api/projects/gallery/product-image/')
    ) {
      return `/api/projects/gallery/product-image/${encodeURIComponent(pid)}/preview?v=${nowSec}`;
    }
    return rawUrl;
  };

  // Sanitize specImages overrides if supplied; otherwise preserve existing ones.
  const nextSpecImages =
    body.specImages && typeof body.specImages === 'object'
      ? Object.fromEntries(
          Object.entries(body.specImages).map(([key, val]) => [
            key,
            {
              ...val,
              url: val?.url ? stripMediaToken(val.url) || '' : '',
            },
          ]),
        )
      : prevEntry?.specImages;

  // Persist JSON override AFTER backend PATCHes so updatedAt is >= patched DB timestamps
  const next: ESPProductMediaOverride = {
    cardImageId: body.cardImageId ?? null,
    cardImageUrl: toPublishedUrl(sanitizedCardUrl, body.cardImageId, undefined),
    cardBgTone: body.cardBgTone ?? sanitizedCarousel[0]?.bgTone ?? null,
    heroImageId: body.heroImageId ?? null,
    heroImageUrl: toPublishedUrl(sanitizedHeroUrl, body.heroImageId, undefined),
    heroBgTone: body.heroBgTone ?? sanitizedCarousel[0]?.bgTone ?? null,
    carouselImages: sanitizedCarousel.map((it) => ({
      ...it,
      url: toPublishedUrl(it.url, it.id, it.source) || it.url,
    })),
    ...(nextSpecImages ? { specImages: nextSpecImages } : {}),
    explicitCarousel: Boolean(body.explicitCarousel),
    updatedAt: new Date().toISOString(),
  };

  map[slug] = next;
  writeMap(map);

  // Atomically persist to PostgreSQL (`esp_catalog.product_media_overrides`)
  if (bearerHeader) {
    try {
      await fetch(`${backendBase}/api/v1/esp-catalog/media/${encodeURIComponent(slug)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: bearerHeader,
        },
        body: JSON.stringify(next),
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      // Non-fatal during expand phase: JSON mirror remains written
    }
  }

  try {
    revalidatePath('/[locale]/esp-bank/product', 'page');
    revalidatePath('/[locale]/esp-bank/product/[category]/[slug]', 'page');
    revalidatePath('/[locale]/products', 'page');
    revalidatePath('/[locale]/products/[category]/[slug]', 'page');
  } catch {
    // ignore revalidation errors in non-standard runtimes
  }

  return NextResponse.json(
    {
      ok: true,
      slug,
      override: next,
      syncStatus,
      ...(failedPatches.length > 0 ? { failedPatches } : {}),
    },
    {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    },
  );
}
