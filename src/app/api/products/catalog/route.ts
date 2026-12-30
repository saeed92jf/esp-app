import { NextResponse } from 'next/server';
import { BACKEND_API_URL } from '@/lib/server/backend-config';
import { loadEspCatalogSnapshot } from '@/lib/server/product-catalog-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const base = BACKEND_API_URL.replace(/\/+$/, '');
    const [prodsRes, treeRes, docsRes] = await Promise.allSettled([
      fetch(`${base}/esp-catalog/products`, { cache: 'no-store', signal: AbortSignal.timeout(3000) }),
      fetch(`${base}/esp-catalog/categories`, { cache: 'no-store', signal: AbortSignal.timeout(3000) }),
      fetch(`${base}/esp-catalog/documents`, { cache: 'no-store', signal: AbortSignal.timeout(3000) }),
    ]);

    const fallback = loadEspCatalogSnapshot();
    const products =
      prodsRes.status === 'fulfilled' && prodsRes.value.ok
        ? await prodsRes.value.json()
        : fallback.products;
    const galleryTree =
      treeRes.status === 'fulfilled' && treeRes.value.ok
        ? await treeRes.value.json()
        : fallback.galleryTree;
    const documents =
      docsRes.status === 'fulfilled' && docsRes.value.ok
        ? await docsRes.value.json()
        : fallback.documents;

    return NextResponse.json(
      {
        categories: fallback.categories,
        products,
        documents,
        galleryTree,
        source:
          prodsRes.status === 'fulfilled' && prodsRes.value.ok ? 'postgresql' : 'json-fallback',
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      },
    );
  } catch (err) {
    console.error('[GET /api/products/catalog] error:', err);
    return NextResponse.json(
      { error: 'Failed to load live ESP product catalog' },
      { status: 500 },
    );
  }
}
