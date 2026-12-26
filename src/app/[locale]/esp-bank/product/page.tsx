import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { loadProductGalleryMediaMap } from '@/lib/server/product-gallery-media';
import { loadCanonicalProductTree } from '@/lib/server/product-tree';
import {
  ESP_CATEGORIES,
  ESP_DOCUMENTS,
  ESP_PRODUCTS,
} from '@/modules/products/data/catalog';
import { EspProductCatalogView } from '@/modules/products/components/EspProductCatalogView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ESP Products | Euroslot Pars',
  description:
    'Industrial product catalog of Euroslot Pars (ESP): mass transfer internals, reactor internals, separation equipment, and sand control screens.',
};

export default async function EspBankProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; field?: string; type?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const [mediaMap, productTree] = await Promise.all([
    loadProductGalleryMediaMap(),
    Promise.resolve(loadCanonicalProductTree()),
  ]);

  return (
    <EspProductCatalogView
      categories={ESP_CATEGORIES}
      products={ESP_PRODUCTS}
      documents={ESP_DOCUMENTS}
      initialCategory={sp?.category || 'all'}
      initialField={sp?.field || 'all'}
      initialType={sp?.type || 'all'}
      initialMediaMap={mediaMap}
      productTree={productTree}
    />
  );
}
