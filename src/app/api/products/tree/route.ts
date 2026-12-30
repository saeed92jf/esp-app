import { NextResponse } from 'next/server';
import { BACKEND_API_URL } from '@/lib/server/backend-config';
import { loadCanonicalProductTree } from '@/lib/server/product-tree';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const base = BACKEND_API_URL.replace(/\/+$/, '');
    const res = await fetch(`${base}/esp-catalog/categories`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const items = await res.json();
      if (Array.isArray(items) && items.length > 0) {
        return NextResponse.json({
          source: 'postgresql',
          count: items.length,
          items,
        });
      }
    }
  } catch {
    // Fallback to JSON file if PostgreSQL API is temporarily unreachable
  }
  const tree = loadCanonicalProductTree();
  return NextResponse.json({
    source: 'canonical-product-tree',
    count: tree.length,
    items: tree,
  });
}
