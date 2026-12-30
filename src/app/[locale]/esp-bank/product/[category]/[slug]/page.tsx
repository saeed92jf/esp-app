import fs from 'fs';
import path from 'path';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { BACKEND_API_URL } from '@/lib/server/backend-config';
import { resolveEspDataDir } from '@/lib/server/esp-data-dir';
import { loadProductAssets } from '@/lib/server/product-assets-store';
import { loadProductGalleryMediaMap } from '@/lib/server/product-gallery-media';
import {
  getLiveEspCategoryBySlug,
  getLiveEspDocumentsForProduct,
  getLiveEspProductBySlug,
  getLiveEspRelatedProducts,
  loadEspCatalogSnapshot,
} from '@/lib/server/product-catalog-store';
import { EspProductDetailView } from '@/modules/products/components/EspProductDetailView';
import type { ProductLifecycleData } from '@/modules/products/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; category: string; slug: string }>;
}): Promise<Metadata> {
  const { category, slug } = await params;
  const product = getLiveEspProductBySlug(category, slug);
  if (!product) return { title: 'Product Not Found | ESP' };
  return {
    title: `${product.name.en} (${product.code}) | ESP Products`,
    description: product.shortDescription.en,
  };
}

async function loadLifecycle(slug: string): Promise<ProductLifecycleData | null> {
  try {
    const base = BACKEND_API_URL.replace(/\/+$/, '');
    const pgRes = await fetch(
      `${base}/esp-stores/product-lifecycle/${encodeURIComponent(slug)}`,
      { cache: 'no-store', signal: AbortSignal.timeout(2500) },
    );
    if (pgRes.ok) {
      const pgData = (await pgRes.json()) as { lifecycle?: ProductLifecycleData };
      if (pgData?.lifecycle && Object.keys(pgData.lifecycle.entries || {}).length > 0) {
        return pgData.lifecycle;
      }
    }
  } catch {}
  try {
    const fp = path.join(resolveEspDataDir(), 'esp_product_lifecycle_map.json');
    if (fs.existsSync(fp)) {
      const m = JSON.parse(fs.readFileSync(fp, 'utf-8')) as Record<
        string,
        ProductLifecycleData
      >;
      return m[slug] ?? null;
    }
  } catch {}
  return null;
}

export default async function EspBankProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; category: string; slug: string }>;
}) {
  const { locale, category, slug } = await params;
  setRequestLocale(locale);
  const { categories, products, documents } = loadEspCatalogSnapshot();
  const product = getLiveEspProductBySlug(category, slug, products);
  if (!product) notFound();

  const [mediaMap, productAssets, lifecycleData] = await Promise.all([
    loadProductGalleryMediaMap(),
    loadProductAssets(product.slug),
    loadLifecycle(product.slug),
  ]);

  return (
    <EspProductDetailView
      product={product}
      category={getLiveEspCategoryBySlug(product.categoryId, categories)}
      documents={getLiveEspDocumentsForProduct(product, documents)}
      relatedProducts={getLiveEspRelatedProducts(product, products)}
      initialMediaOverride={mediaMap[product.slug] ?? null}
      initialMediaMap={mediaMap}
      initialAssets={productAssets}
      initialLifecycleData={lifecycleData}
    />
  );
}
