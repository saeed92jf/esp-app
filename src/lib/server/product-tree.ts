import fs from 'fs';
import path from 'path';
import { resolveEspDataDir } from '@/lib/server/esp-data-dir';
import type { GalleryTreeNode } from '@/modules/products/types';

/**
 * Loads the canonical product tree hierarchy from the single shared live source
 * (`D:\ESP_DATA\live\data\product_tree.json` or `catalog/gallery-tree.json`).
 */
export function loadCanonicalProductTree(): GalleryTreeNode[] {
  const dataDir = resolveEspDataDir();
  const candidates = [
    path.join(dataDir, 'product_tree.json'),
    path.join(dataDir, 'catalog', 'gallery-tree.json'),
  ];
  for (const fp of candidates) {
    try {
      if (fs.existsSync(fp)) {
        const parsed = JSON.parse(fs.readFileSync(fp, 'utf-8'));
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as GalleryTreeNode[];
        }
      }
    } catch {
      // Try next candidate
    }
  }
  return [];
}
