import fs from 'fs';
import path from 'path';
import { resolveEspDataDir } from '@/lib/server/esp-data-dir';
import type { ESPProductMediaOverride } from '@/modules/products/types';

function resolveBackendBase(): string {
  const raw =
    process.env.BACKEND_API_URL ||
    process.env.ESP_CORE_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:8000';
  return raw.replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
}

function readLegacyMediaMap(): Record<string, ESPProductMediaOverride> {
  try {
    const fp = path.join(resolveEspDataDir(), 'esp_product_media_map.json');
    if (fs.existsSync(fp)) {
      return JSON.parse(fs.readFileSync(fp, 'utf-8')) as Record<
        string,
        ESPProductMediaOverride
      >;
    }
  } catch {
    // ignore
  }
  return {};
}

/**
 * Removes short-lived `?token=...` query parameters so persisted URLs never
 * break after JWT expiry or leak tokens into JSON storage.
 */
export function stripMediaToken(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const qIdx = trimmed.indexOf('?');
  if (qIdx === -1) return trimmed;
  const hashIdx = trimmed.indexOf('#');
  const base = trimmed.slice(0, qIdx);
  const query = hashIdx === -1 ? trimmed.slice(qIdx + 1) : trimmed.slice(qIdx + 1, hashIdx);
  const hash = hashIdx === -1 ? '' : trimmed.slice(hashIdx);
  const params = new URLSearchParams(query);
  params.delete('token');
  const nextQuery = params.toString();
  return `${base}${nextQuery ? `?${nextQuery}` : ''}${hash}`;
}

export function extractGalleryPhotoIdFromUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const stripped = rawUrl.trim().split('?')[0].split('#')[0];
  let decoded = stripped;
  try {
    decoded = decodeURIComponent(stripped);
  } catch {
    decoded = stripped;
  }
  const match = decoded.match(/\/api\/projects\/gallery\/(?:media|product-image)\/([^/]+)/i);
  return match?.[1] || null;
}

export function sanitizeMediaOverride(
  entry: ESPProductMediaOverride | null | undefined,
): ESPProductMediaOverride | null {
  if (!entry || typeof entry !== 'object') return null;
  return {
    ...entry,
    cardImageUrl: stripMediaToken(entry.cardImageUrl),
    heroImageUrl: stripMediaToken(entry.heroImageUrl),
    carouselImages: Array.isArray(entry.carouselImages)
      ? entry.carouselImages.map((it) => ({
          ...it,
          url: stripMediaToken(it.url) || it.url,
        }))
      : [],
  };
}

function parseTimestampMs(raw?: string | null): number {
  if (!raw) return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Loads the authoritative merged Product media map from both `esp-core-api`
 * (`/api/v1/projects/gallery/product-media`) and `esp_product_media_map.json`.
 * Compares per-slug `updatedAt` timestamps so edits from the Product Single Page
 * never revert to older DB rows while newer Gallery edits still take precedence.
 */
export async function loadProductGalleryMediaMap(): Promise<
  Record<string, ESPProductMediaOverride>
> {
  const legacyRaw = readLegacyMediaMap();
  const baseMap: Record<string, ESPProductMediaOverride> = {};
  for (const [slug, entry] of Object.entries(legacyRaw)) {
    const clean = sanitizeMediaOverride(entry);
    if (clean) baseMap[slug] = clean;
  }

  // Prefer authoritative PostgreSQL overrides (`esp_catalog.product_media_overrides`)
  try {
    const pgUrl = `${resolveBackendBase()}/api/v1/esp-catalog/media`;
    const pgRes = await fetch(pgUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });
    if (pgRes.ok) {
      const pgData = (await pgRes.json()) as Record<string, ESPProductMediaOverride>;
      if (pgData && typeof pgData === 'object') {
        for (const [slug, pgEntryRaw] of Object.entries(pgData)) {
          const clean = sanitizeMediaOverride(pgEntryRaw);
          if (clean) baseMap[slug] = clean;
        }
      }
    }
  } catch {
    // Fallback to legacy JSON map when PostgreSQL API is unreachable
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const url = `${resolveBackendBase()}/api/v1/projects/gallery/product-media`;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return baseMap;
    const fromGallery = (await res.json()) as Record<
      string,
      ESPProductMediaOverride
    >;
    if (!fromGallery || typeof fromGallery !== 'object') return baseMap;

    const merged: Record<string, ESPProductMediaOverride> = { ...baseMap };
    for (const [slug, galleryEntryRaw] of Object.entries(fromGallery)) {
      const galleryEntry = sanitizeMediaOverride(galleryEntryRaw);
      if (!galleryEntry) continue;
      const legacyEntry = merged[slug];
      if (!legacyEntry) {
        merged[slug] = galleryEntry;
        continue;
      }
      const legacyTs = parseTimestampMs(legacyEntry.updatedAt);
      const galleryTs = parseTimestampMs(galleryEntry.updatedAt);
      const preservedSpecImages = legacyEntry.specImages ?? galleryEntry.specImages;
      if (legacyTs > 0 && (galleryTs === 0 || legacyTs >= galleryTs)) {
        merged[slug] = preservedSpecImages
          ? { ...legacyEntry, specImages: preservedSpecImages }
          : legacyEntry;
      } else {
        merged[slug] = preservedSpecImages
          ? { ...galleryEntry, specImages: preservedSpecImages }
          : galleryEntry;
      }
    }
    return merged;
  } catch {
    return baseMap;
  }
}

export async function loadProductGalleryMedia(
  slug: string,
): Promise<ESPProductMediaOverride | null> {
  const map = await loadProductGalleryMediaMap();
  return map[slug] ?? null;
}
