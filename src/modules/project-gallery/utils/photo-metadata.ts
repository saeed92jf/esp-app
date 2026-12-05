// src/modules/project-gallery/utils/photo-metadata.ts

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

export function getFileExtension(filename: string, mimeType?: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot !== -1 && dot < filename.length - 1) {
    return filename.slice(dot + 1).toUpperCase();
  }
  if (mimeType && mimeType.includes("/")) {
    return mimeType.split("/")[1].toUpperCase();
  }
  return "IMG";
}
