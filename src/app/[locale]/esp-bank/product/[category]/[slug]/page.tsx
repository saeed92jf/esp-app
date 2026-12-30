import fs from 'fs';
import path from 'path';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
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

function loadLifecycle(slug: string): ProductLifecycleData | null {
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

  const [mediaMap, productAssets] = await Promise.all([
    loadProductGalleryMediaMap(),
    loadProductAssets(product.slug),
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
      initialLifecycleData={loadLifecycle(product.slug)}
    />
  );
}
