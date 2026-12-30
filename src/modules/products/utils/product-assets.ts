import type { ProductAssetKind } from '../types';

export interface ProductAssetRule {
  kind: ProductAssetKind;
  extensions: string[];
  accept: string;
  maxBytes: number;
  maxLabelEn: string;
  maxLabelFa: string;
  mimeByExt: Record<string, string>;
}

export const PRODUCT_ASSET_RULES: Record<ProductAssetKind, ProductAssetRule> = {
  model3d: {
    kind: 'model3d',
    extensions: ['.glb', '.gltf'],
    accept: '.glb,.gltf,model/gltf-binary,model/gltf+json',
    maxBytes: 50 * 1024 * 1024, // 50 MB
    maxLabelEn: 'GLB / GLTF · Max 50 MB',
    maxLabelFa: 'فرمت GLB / GLTF · حداکثر ۵۰ مگابایت',
    mimeByExt: {
      '.glb': 'model/gltf-binary',
      '.gltf': 'model/gltf+json',
    },
  },
  video: {
    kind: 'video',
    extensions: ['.mp4', '.webm'],
    accept: '.mp4,.webm,video/mp4,video/webm',
    maxBytes: 100 * 1024 * 1024, // 100 MB
    maxLabelEn: 'MP4 / WEBM · Max 100 MB',
    maxLabelFa: 'فرمت MP4 / WEBM · حداکثر ۱۰۰ مگابایت',
    mimeByExt: {
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
    },
  },
};

export function getFileExtLower(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot === -1 ? '' : fileName.slice(dot).toLowerCase();
}

export function formatAssetSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

export function validateProductAssetFileClient(
  file: File,
  kind: ProductAssetKind,
  isFa: boolean,
): string | null {
  const rule = PRODUCT_ASSET_RULES[kind];
  const ext = getFileExtLower(file.name);
  if (!rule.extensions.includes(ext)) {
    const allowed = rule.extensions.map((e) => e.replace('.', '').toUpperCase()).join(', ');
    return isFa
      ? `پسوند فایل مجاز نیست. فرمت‌های مجاز: ${allowed}`
      : `Unsupported file extension. Allowed formats: ${allowed}`;
  }
  if (file.size <= 0) {
    return isFa ? 'فایل انتخاب‌شده خالی است.' : 'Selected file is empty.';
  }
  if (file.size > rule.maxBytes) {
    const maxMb = Math.round(rule.maxBytes / (1024 * 1024));
    return isFa
      ? `حجم فایل بیش از حد مجاز (${maxMb} مگابایت) است.`
      : `File size exceeds the ${maxMb} MB limit.`;
  }
  return null;
}

export function isValidProductSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,160}$/i.test(slug);
}
