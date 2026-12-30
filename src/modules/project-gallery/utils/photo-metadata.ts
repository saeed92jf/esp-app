// src/modules/project-gallery/utils/photo-metadata.ts

import type { GalleryCategory } from "../types/gallery.types";

export interface CategoryTreeOption {
  category: GalleryCategory;
  depth: number;
  pathLabel: string;
}

/** Flatten a category list into depth-first tree order with breadcrumb path labels. */
export function buildCategoryTreeOptions(
  categories: GalleryCategory[],
  isRtl: boolean
): CategoryTreeOption[] {
  const byId = new Map<string, GalleryCategory>();
  const childrenMap = new Map<string, GalleryCategory[]>();

  for (const c of categories) {
    byId.set(c.id, c);
  }
  for (const c of categories) {
    const pid = c.parent_id && byId.has(c.parent_id) ? c.parent_id : "__root__";
    const list = childrenMap.get(pid) || [];
    list.push(c);
    childrenMap.set(pid, list);
  }

  const result: CategoryTreeOption[] = [];
  const visit = (parentKey: string, depth: number, prefix: string[]) => {
    const nodes = childrenMap.get(parentKey) || [];
    for (const node of nodes) {
      const label = isRtl ? node.name_fa : node.name_en;
      const pathParts = [...prefix, label];
      result.push({
        category: node,
        depth,
        pathLabel: pathParts.join(" › "),
      });
      visit(node.id, depth + 1, pathParts);
    }
  };

  visit("__root__", 0, []);
  return result;
}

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

export interface BgToneOption {
  id: string;
  labelKey: string;
  swatchClass: string;
  cardClass: string;
}

export const BG_TONE_OPTIONS: BgToneOption[] = [
  {
    id: "auto",
    labelKey: "auto",
    swatchClass: "bg-gradient-to-br from-white via-slate-300 to-slate-800",
    cardClass: "",
  },
  {
    id: "light-white",
    labelKey: "lightWhite",
    swatchClass: "bg-white border-border",
    cardClass: "bg-gradient-to-br from-white via-zinc-50 to-slate-100 dark:from-slate-100 dark:via-slate-200 dark:to-slate-300",
  },
  {
    id: "light-slate",
    labelKey: "lightSlate",
    swatchClass: "bg-slate-200",
    cardClass: "bg-gradient-to-br from-slate-100 via-slate-200/80 to-slate-300/70 dark:from-slate-700/90 dark:via-slate-800/95 dark:to-slate-900",
  },
  {
    id: "light-sky",
    labelKey: "lightSky",
    swatchClass: "bg-sky-100",
    cardClass: "bg-gradient-to-br from-sky-50 via-blue-50/80 to-slate-100 dark:from-sky-950/80 dark:via-slate-900 dark:to-slate-950",
  },
  {
    id: "dark-slate",
    labelKey: "darkSlate",
    swatchClass: "bg-slate-700",
    cardClass: "bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 dark:from-slate-800 dark:via-slate-900 dark:to-black",
  },
  {
    id: "dark-charcoal",
    labelKey: "darkCharcoal",
    swatchClass: "bg-zinc-800",
    cardClass: "bg-gradient-to-br from-zinc-800 via-neutral-900 to-zinc-950",
  },
  {
    id: "dark-obsidian",
    labelKey: "darkObsidian",
    swatchClass: "bg-slate-950",
    cardClass: "bg-gradient-to-br from-slate-900 via-slate-950 to-black",
  },
];

export const BG_TONE_CLASS_MAP: Record<string, string> = Object.fromEntries(
  BG_TONE_OPTIONS.filter((o) => o.cardClass).map((o) => [o.id, o.cardClass])
);

export type SubjectTone = "bright" | "medium" | "dark";

export const CUTOUT_BG_BY_TONE: Record<SubjectTone, string> = {
  // Bright/white subjects -> darker slate studio backdrop so edges pop in both light & dark mode
  bright:
    "bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 dark:from-slate-800 dark:via-slate-900 dark:to-black",
  // Metallic/medium subjects -> cool subtle slate-blue studio backdrop
  medium:
    "bg-gradient-to-br from-slate-100 via-sky-50/70 to-slate-200/85 dark:from-slate-800/90 dark:via-slate-900 dark:to-slate-950",
  // Dark subjects (carbon/graphite) -> crisp bright backdrop in light mode, elevated slate in dark mode
  dark:
    "bg-gradient-to-br from-white via-zinc-50 to-slate-100 dark:from-slate-700/90 dark:via-slate-800/95 dark:to-slate-900",
};

export const DEFAULT_IMAGE_BG_CLASS = "bg-white dark:bg-zinc-900";

/**
 * Inspects an HTMLImageElement on a tiny 24x24 canvas.
 * - For transparent cutouts, averages opaque pixel luminance to pick a contrasting backdrop
 *   (bright/white subjects -> "bright" => dark slate backdrop).
 * - If `requireTransparency` is true and the image has no meaningful transparency (e.g. a JPG photo),
 *   returns null so the default clean card surface is kept unless Gallery `bg_tone` is explicitly set.
 */
export function detectSubjectTone(
  img: HTMLImageElement,
  options?: { requireTransparency?: boolean }
): SubjectTone | null {
  try {
    const size = 24;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return options?.requireTransparency ? null : "medium";

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const totalPixels = size * size;
    let transparentCount = 0;
    let lumSum = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 35) {
        transparentCount++;
        continue;
      }
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      lumSum += lum;
      count++;
    }

    if (options?.requireTransparency && transparentCount / totalPixels < 0.04) {
      return null;
    }

    if (count === 0) return "medium";
    const avgLum = lumSum / count;
    if (avgLum >= 165) return "bright";
    if (avgLum <= 105) return "dark";
    return "medium";
  } catch {
    return options?.requireTransparency ? null : "medium";
  }
}

/**
 * Single source of truth for resolving an image container background class across
 * both Gallery and Products.
 * Priority: explicit Gallery `bg_tone` -> auto-detected subject tone -> clean default.
 */
export function resolveImageBgClass(
  explicitBgTone?: string | null,
  detectedTone?: SubjectTone | null
): string {
  if (explicitBgTone && BG_TONE_CLASS_MAP[explicitBgTone]) {
    return BG_TONE_CLASS_MAP[explicitBgTone];
  }
  if (detectedTone && CUTOUT_BG_BY_TONE[detectedTone]) {
    return CUTOUT_BG_BY_TONE[detectedTone];
  }
  return DEFAULT_IMAGE_BG_CLASS;
}


