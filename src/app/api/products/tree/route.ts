import { NextResponse } from 'next/server';
import { loadCanonicalProductTree } from '@/lib/server/product-tree';

export const dynamic = 'force-dynamic';

export async function GET() {
  const tree = loadCanonicalProductTree();
  return NextResponse.json({
    source: 'canonical-product-tree',
    count: tree.length,
    items: tree,
  });
}
