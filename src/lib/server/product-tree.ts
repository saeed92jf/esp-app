import fs from 'fs';
import path from 'path';
import { resolveEspDataDir } from '@/lib/server/esp-data-dir';
import galleryTreeFallback from '@/modules/products/data/gallery-tree.json';
import type { GalleryTreeNode } from '@/modules/products/types';

/**
 * Loads the canonical product tree hierarchy from the single shared source
 * (`D:\ESP_DATA\live\data\product_tree.json` via `resolveEspDataDir()`),
 * falling back to the bundled snapshot only if the external file is missing.
 */
export function loadCanonicalProductTree(): GalleryTreeNode[] {
  try {
    const fp = path.join(resolveEspDataDir(), 'product_tree.json');
    if (fs.existsSync(fp)) {
      const parsed = JSON.parse(fs.readFileSync(fp, 'utf-8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as GalleryTreeNode[];
      }
    }
  } catch {
    // Fall back to bundled snapshot
  }
  return galleryTreeFallback as GalleryTreeNode[];
}
