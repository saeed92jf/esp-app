import { BACKEND_API_URL } from '@/lib/server/backend-config';
import type { ESPProductAssets, ESPProductExtraMediaItem } from '@/modules/products/types';

export const EMPTY_PRODUCT_ASSETS: ESPProductAssets = { models3d: [], videos: [] };

export async function loadProductAssets(slug: string): Promise<ESPProductAssets> {
  if (!slug) return { models3d: [], videos: [] };
  try {
    const res = await fetch(`${BACKEND_API_URL}/projects/gallery/product-media`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return { models3d: [], videos: [] };
    const map = (await res.json()) as Record<
      string,
      {
        models3d?: ESPProductExtraMediaItem[];
        videos?: ESPProductExtraMediaItem[];
      }
    >;
    const entry = map?.[slug];
    return {
      models3d: Array.isArray(entry?.models3d) ? entry.models3d : [],
      videos: Array.isArray(entry?.videos) ? entry.videos : [],
    };
  } catch {
    return { models3d: [], videos: [] };
  }
}
