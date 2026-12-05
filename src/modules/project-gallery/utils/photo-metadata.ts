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

