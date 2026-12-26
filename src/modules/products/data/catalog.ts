import categoriesRaw from './categories.json';
import galleryTreeRaw from './gallery-tree.json';
import productsRaw from './products.json';
import documentsRaw from './documents.json';
import type {
  ESPDocument,
  ESPProduct,
  ESPProductCategory,
  GalleryTreeNode,
} from '../types';

export const ESP_GALLERY_TREE: GalleryTreeNode[] =
  galleryTreeRaw as GalleryTreeNode[];

export const ESP_CATEGORIES: ESPProductCategory[] =
  categoriesRaw as ESPProductCategory[];

export const ESP_PRODUCTS: ESPProduct[] = (productsRaw as ESPProduct[]).filter(
  (p) => p.status === 'published',
);

export const ESP_DOCUMENTS: ESPDocument[] = (
  documentsRaw as ESPDocument[]
).filter((d) => d.published);

export function getEspCategoryBySlug(
  slug: string,
): ESPProductCategory | undefined {
  return ESP_CATEGORIES.find((c) => c.slug === slug || c.id === slug);
}

export function getEspProductBySlug(
  categorySlug: string,
  productSlug: string,
): ESPProduct | undefined {
  return ESP_PRODUCTS.find(
    (p) =>
      p.slug === productSlug &&
      (!categorySlug || p.categoryId === categorySlug),
  );
}

export function getEspRelatedProducts(product: ESPProduct): ESPProduct[] {
  return product.relatedProductIds
    .map((id) => ESP_PRODUCTS.find((p) => p.id === id))
    .filter((p): p is ESPProduct => Boolean(p));
}

export function getEspDocumentsForProduct(product: ESPProduct): ESPDocument[] {
  return product.documentIds
    .map((id) => ESP_DOCUMENTS.find((d) => d.id === id))
    .filter((d): d is ESPDocument => Boolean(d));
}

export function formatEspFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
