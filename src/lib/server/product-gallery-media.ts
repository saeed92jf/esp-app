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
 * Loads the authoritative Gallery -> Product media map from `esp-core-api`
 * (`/api/v1/projects/gallery/product-media`), where photos are managed solely
 * inside the Gallery using `show_on_card` and `show_in_carousel`.
 */
export async function loadProductGalleryMediaMap(): Promise<
  Record<string, ESPProductMediaOverride>
> {
  const legacy = readLegacyMediaMap();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const url = `${resolveBackendBase()}/api/v1/projects/gallery/product-media`;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return legacy;
    const fromGallery = (await res.json()) as Record<
      string,
      ESPProductMediaOverride
    >;
    if (!fromGallery || typeof fromGallery !== 'object') return legacy;
    return {
      ...legacy,
      ...fromGallery,
    };
  } catch {
    return legacy;
  }
}

export async function loadProductGalleryMedia(
  slug: string,
): Promise<ESPProductMediaOverride | null> {
  const map = await loadProductGalleryMediaMap();
  return map[slug] ?? null;
}
