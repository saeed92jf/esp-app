import fs from 'fs';
import path from 'path';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { resolveEspDataDir } from '@/lib/server/esp-data-dir';
import { loadProductGalleryMedia } from '@/lib/server/product-gallery-media';
import {
  ESP_PRODUCTS,
  getEspCategoryBySlug,
  getEspDocumentsForProduct,
  getEspProductBySlug,
  getEspRelatedProducts,
} from '@/modules/products/data/catalog';
import { EspProductDetailView } from '@/modules/products/components/EspProductDetailView';
import type { ProductLifecycleData } from '@/modules/products/types';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return ESP_PRODUCTS.map((p) => ({
    category: p.categoryId,
    slug: p.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; category: string; slug: string }>;
}): Promise<Metadata> {
  const { category, slug } = await params;
  const product = getEspProductBySlug(category, slug);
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
  const product = getEspProductBySlug(category, slug);
  if (!product) notFound();

  const mediaOverride = await loadProductGalleryMedia(product.slug);

  return (
    <EspProductDetailView
      product={product}
      category={getEspCategoryBySlug(product.categoryId)}
      documents={getEspDocumentsForProduct(product)}
      relatedProducts={getEspRelatedProducts(product)}
      initialMediaOverride={mediaOverride}
      initialLifecycleData={loadLifecycle(product.slug)}
    />
  );
}
