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

