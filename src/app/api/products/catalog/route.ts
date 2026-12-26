import { NextResponse } from 'next/server';
import { loadEspCatalogSnapshot } from '@/lib/server/product-catalog-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = loadEspCatalogSnapshot();
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err) {
    console.error('[GET /api/products/catalog] error:', err);
    return NextResponse.json(
      { error: 'Failed to load live ESP product catalog' },
      { status: 500 },
    );
  }
}
