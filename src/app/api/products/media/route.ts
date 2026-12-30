import { NextResponse } from 'next/server';
import { loadProductGalleryMediaMap } from '@/lib/server/product-gallery-media';

export const dynamic = 'force-dynamic';

/**
 * Returns the authoritative merged product media map (comparing `updatedAt`
 * between `esp-core-api` and `esp_product_media_map.json`) with no caching
 * so catalog views always show fresh images after returning from a single page.
 */
export async function GET() {
  const mediaMap = await loadProductGalleryMediaMap();
  return NextResponse.json(mediaMap, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    },
  });
}
