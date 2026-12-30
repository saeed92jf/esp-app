import fs from 'fs';
import path from 'path';
import { resolveEspDataDir, resolveEspUploadsDir } from '@/lib/server/esp-data-dir';
import type { ESPProductAssets } from '@/modules/products/types';

const ASSETS_MAP_FILENAME = 'esp_product_assets_map.json';
export const EMPTY_PRODUCT_ASSETS: ESPProductAssets = { models3d: [], videos: [] };

export function readAllProductAssets(): Record<string, ESPProductAssets> {
  const fp = path.join(resolveEspDataDir(), ASSETS_MAP_FILENAME);
  if (!fs.existsSync(fp)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(fp, 'utf-8')) as Record<
      string,
      Partial<ESPProductAssets>
    >;
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(
      Object.entries(parsed).map(([k, v]) => [
        k,
        {
          models3d: Array.isArray(v?.models3d) ? v.models3d : [],
          videos: Array.isArray(v?.videos) ? v.videos : [],
        },
      ]),
    );
  } catch {
    return {};
  }
}

export function writeAllProductAssets(data: Record<string, ESPProductAssets>): void {
  const dir = resolveEspDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const fp = path.join(dir, ASSETS_MAP_FILENAME);
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), 'utf-8');
}

export function loadProductAssets(slug: string): ESPProductAssets {
  const all = readAllProductAssets();
  const entry = all[slug];
  if (!entry) return { models3d: [], videos: [] };
  return {
    models3d: Array.isArray(entry.models3d) ? entry.models3d : [],
    videos: Array.isArray(entry.videos) ? entry.videos : [],
  };
}

export function resolveProductAssetDir(slug: string, kind: 'model3d' | 'video'): string {
  return path.join(resolveEspUploadsDir(), 'product-assets', slug, kind);
}
