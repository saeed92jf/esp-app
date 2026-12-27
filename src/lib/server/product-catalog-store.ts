import fs from 'fs';
import path from 'path';
import { resolveEspDataDir } from '@/lib/server/esp-data-dir';
import type {
  ESPDocument,
  ESPProduct,
  ESPProductCategory,
  GalleryTreeNode,
} from '@/modules/products/types';

function readCatalogJson<T>(filename: string, fallback: T): T {
  const dataDir = resolveEspDataDir();
  const candidates = [
    path.join(dataDir, 'catalog', filename),
    path.join(dataDir, filename),
  ];
  for (const fp of candidates) {
    if (fs.existsSync(fp)) {
      try {
        return JSON.parse(fs.readFileSync(fp, 'utf-8')) as T;
      } catch (err) {
        console.error(`[ESP Catalog Store] Failed to parse ${fp}:`, err);
      }
    }
  }
  return fallback;
}

export function loadEspCategories(): ESPProductCategory[] {
  return readCatalogJson<ESPProductCategory[]>('categories.json', []);
}

export function loadEspGalleryTree(): GalleryTreeNode[] {
  return readCatalogJson<GalleryTreeNode[]>('gallery-tree.json', []);
}

export function loadEspProducts(): ESPProduct[] {
  return readCatalogJson<ESPProduct[]>('products.json', []).filter(
    (p) => p.status === 'published',
  );
}

export function loadEspDocuments(): ESPDocument[] {
  return readCatalogJson<ESPDocument[]>('documents.json', []).filter(
    (d) => d.published,
  );
}

export function loadEspCatalogSnapshot() {
  return {
    categories: loadEspCategories(),
    products: loadEspProducts(),
    documents: loadEspDocuments(),
    galleryTree: loadEspGalleryTree(),
  };
}

export function getLiveEspCategoryBySlug(
  slug: string,
  categories?: ESPProductCategory[],
): ESPProductCategory | undefined {
  const list = categories ?? loadEspCategories();
  return list.find((c) => c.slug === slug || c.id === slug);
}

export function getLiveEspProductBySlug(
  categorySlug: string,
  productSlug: string,
  products?: ESPProduct[],
): ESPProduct | undefined {
  const list = products ?? loadEspProducts();
  return list.find(
    (p) =>
      p.slug === productSlug &&
      (!categorySlug || p.categoryId === categorySlug),
  );
}

export function getLiveEspRelatedProducts(
  product: ESPProduct,
  products?: ESPProduct[],
): ESPProduct[] {
  const list = products ?? loadEspProducts();
  const seen = new Set<string>([product.id]);
  const result: ESPProduct[] = [];

  const pushUnique = (items: ESPProduct[]) => {
    for (const item of items) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        result.push(item);
      }
    }
  };

  // Tier 0: Explicitly curated related product IDs (highest priority)
  const curated = (product.relatedProductIds || [])
    .map((id) => list.find((p) => p.id === id))
    .filter((p): p is ESPProduct => Boolean(p));
  pushUnique(curated);

  // Tier 1: Same leaf Sub Type
  if (product.gallerySubTypeId) {
    pushUnique(
      list
        .filter((p) => p.gallerySubTypeId === product.gallerySubTypeId)
        .sort((a, b) => a.name.en.localeCompare(b.name.en)),
    );
  }

  // Tier 2: Same Type
  if (product.galleryTypeId) {
    pushUnique(
      list
        .filter((p) => p.galleryTypeId === product.galleryTypeId)
        .sort((a, b) => a.name.en.localeCompare(b.name.en)),
    );
  }

  // Tier 3: Same Category
  if (product.galleryCategoryId) {
    pushUnique(
      list
        .filter((p) => p.galleryCategoryId === product.galleryCategoryId)
        .sort((a, b) => a.name.en.localeCompare(b.name.en)),
    );
  }

  // Tier 4: Same Field / primary category
  if (product.galleryFieldId || product.categoryId) {
    pushUnique(
      list
        .filter(
          (p) =>
            (product.galleryFieldId && p.galleryFieldId === product.galleryFieldId) ||
            (product.categoryId && p.categoryId === product.categoryId),
        )
        .sort((a, b) => a.name.en.localeCompare(b.name.en)),
    );
  }

  // No artificial limit — return all accurately classified related products
  return result;
}

export function getLiveEspDocumentsForProduct(
  product: ESPProduct,
  documents?: ESPDocument[],
): ESPDocument[] {
  const list = documents ?? loadEspDocuments();
  return product.documentIds
    .map((id) => list.find((d) => d.id === id))
    .filter((d): d is ESPDocument => Boolean(d));
}
