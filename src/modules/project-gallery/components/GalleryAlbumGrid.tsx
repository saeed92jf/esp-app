// src/modules/project-gallery/components/GalleryAlbumGrid.tsx
"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ColumnsPhotoAlbum,
  MasonryPhotoAlbum,
  RowsPhotoAlbum,
  type Photo,
} from "react-photo-album";
import "react-photo-album/masonry.css";
import "react-photo-album/rows.css";
import "react-photo-album/columns.css";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { withMediaAuth } from "../services/gallery.service";
import { BG_TONE_CLASS_MAP, formatFileSize, getFileExtension } from "../utils/photo-metadata";
import type { GalleryLayoutMode, GalleryPhoto } from "../types/gallery.types";

type SubjectTone = "bright" | "medium" | "dark";

interface AlbumPhotoItem extends Photo {
  meta: GalleryPhoto;
}

interface GalleryAlbumGridProps {
  photos: GalleryPhoto[];
  layoutMode: GalleryLayoutMode;
  onSelectPhoto: (index: number) => void;
  onEditPhoto: (photo: GalleryPhoto) => void;
  onDeletePhoto: (photo: GalleryPhoto) => void;
}

function detectSubjectTone(img: HTMLImageElement): SubjectTone {
  try {
    const size = 24;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return "medium";

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    let lumSum = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 35) continue; // ignore transparent background pixels
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      lumSum += lum;
      count++;
    }

    if (count === 0) return "medium";
    const avgLum = lumSum / count;
    if (avgLum >= 165) return "bright";
    if (avgLum <= 105) return "dark";
    return "medium";
  } catch {
    return "medium";
  }
}

const CUTOUT_BG_BY_TONE: Record<SubjectTone, string> = {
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

export function GalleryAlbumGrid({
  photos,
  layoutMode,
  onSelectPhoto,
  onEditPhoto,
  onDeletePhoto,
}: GalleryAlbumGridProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const t = useTranslations("ProjectGallery");
  const [toneMap, setToneMap] = useState<Record<string, SubjectTone>>({});

  const handleImageLoad = useCallback((photoId: string, img: HTMLImageElement) => {
    const tone = detectSubjectTone(img);
    setToneMap((prev) => (prev[photoId] === tone ? prev : { ...prev, [photoId]: tone }));
  }, []);

  const albumPhotos: AlbumPhotoItem[] = useMemo(
    () =>
      photos.map((p) => ({
        src: withMediaAuth(p.thumb_url),
        width: Math.max(1, p.width),
        height: Math.max(1, p.height),
        alt: p.title,
        title: p.title,
        meta: p,
      })),
    [photos]
  );

  const renderPhoto = (
    _props: unknown,
    context: { photo: AlbumPhotoItem; index: number; width: number; height: number }
  ) => {
    const item = context.photo.meta;
    const categoryLabel = isRtl ? item.category_name_fa : item.category_name_en;
    const isProductCutout =
      item.mime_type === "image/png" ||
      item.category_slug === "manufacturing" ||
      item.category_slug === "equipment";
    const tone = toneMap[item.id] || "medium";
    const bgClass =
      item.bg_tone && BG_TONE_CLASS_MAP[item.bg_tone]
        ? BG_TONE_CLASS_MAP[item.bg_tone]
        : CUTOUT_BG_BY_TONE[tone];

    return (
      <div
        key={item.id}
        onClick={() => onSelectPhoto(context.index)}
        className={cn(
          "group relative w-full overflow-hidden rounded-xl border border-border/80 shadow-xs hover:shadow-md hover:border-primary/50 transition-all duration-300 cursor-pointer",
          isProductCutout ? cn(bgClass, "p-3") : "bg-card"
        )}
        style={{ aspectRatio: `${context.photo.width} / ${context.photo.height}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={context.photo.src}
          alt={item.title}
          loading="lazy"
          decoding="async"
          onLoad={(e) => {
            if (isProductCutout) handleImageLoad(item.id, e.currentTarget);
          }}
          className={cn(
            "size-full transition-transform duration-300 group-hover:scale-[1.05]",
            isProductCutout ? "object-contain drop-shadow-sm" : "object-cover"
          )}
        />

        {/* Minimal Hover Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-2">
          <div className="flex items-center justify-between gap-1">
            <Badge variant="secondary" className="text-[10px] py-0 px-1.5 bg-black/55 text-white border-white/15 backdrop-blur-xs">
              {categoryLabel}
            </Badge>
            <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onSelectPhoto(context.index)}
                className="size-6 rounded-md bg-black/45 text-white hover:bg-black/70"
                title={t("actions.view")}
              >
                <Eye className="size-3" />
              </Button>
              {item.can_edit && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onEditPhoto(item)}
                  className="size-6 rounded-md bg-black/45 text-white hover:bg-black/70"
                  title={t("actions.edit")}
                >
                  <Pencil className="size-3" />
                </Button>
              )}
              {item.can_delete && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onDeletePhoto(item)}
                  className="size-6 rounded-md bg-black/45 text-white hover:bg-destructive"
                  title={t("actions.delete")}
                >
                  <Trash2 className="size-3" />
                </Button>
              )}
            </div>
          </div>

          <div className="text-start space-y-0.5">
            <p className="text-[11px] font-semibold text-white truncate">{item.title}</p>
            <p className="text-[9.5px] text-white/80 font-mono truncate" dir="ltr">
              {item.width}×{item.height} • {getFileExtension(item.original_filename, item.mime_type)} • {formatFileSize(item.file_size)}
            </p>
          </div>
        </div>
      </div>
    );
  };

  if (layoutMode === "list") {
    return (
      <div className="divide-y divide-border/70 rounded-2xl border border-border/80 bg-card overflow-hidden">
        {photos.map((item, idx) => {
          const categoryLabel = isRtl ? item.category_name_fa : item.category_name_en;
          const isProductCutout =
            item.mime_type === "image/png" ||
            item.category_slug === "manufacturing" ||
            item.category_slug === "equipment";
          const tone = toneMap[item.id] || "medium";
          const bgClass =
            item.bg_tone && BG_TONE_CLASS_MAP[item.bg_tone]
              ? BG_TONE_CLASS_MAP[item.bg_tone]
              : CUTOUT_BG_BY_TONE[tone];
          const ext = getFileExtension(item.original_filename, item.mime_type);

          return (
            <div
              key={item.id}
              onClick={() => onSelectPhoto(idx)}
              className="flex items-center gap-3.5 p-3 hover:bg-muted/35 transition-colors cursor-pointer"
            >
              <div
                className={cn(
                  "size-16 sm:size-20 rounded-xl border border-border/70 overflow-hidden shrink-0 flex items-center justify-center",
                  isProductCutout ? cn(bgClass, "p-2") : "bg-muted/30"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={withMediaAuth(item.thumb_url)}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  onLoad={(e) => {
                    if (isProductCutout) handleImageLoad(item.id, e.currentTarget);
                  }}
                  className={cn("size-full", isProductCutout ? "object-contain" : "object-cover")}
                />
              </div>

              <div className="flex-1 min-w-0 text-start space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs sm:text-sm font-semibold text-foreground truncate">{item.title}</p>
                  <Badge variant="secondary" className="text-[10px] py-0 px-2">
                    {categoryLabel}
                  </Badge>
                </div>

                <div className="flex items-center gap-2 flex-wrap text-[11px] text-muted-foreground font-mono" dir="ltr">
                  <span>{ext}</span>
                  <span>•</span>
                  <span>{item.width}×{item.height} px</span>
                  <span>•</span>
                  <span>{formatFileSize(item.file_size)}</span>
                  {item.project_title && (
                    <>
                      <span>•</span>
                      <span className="font-sans truncate max-w-[200px]">{item.project_title}</span>
                    </>
                  )}
                </div>

                {item.tags.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {item.tags.slice(0, 5).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-[10px] py-0 px-1.5 text-muted-foreground">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onSelectPhoto(idx)}
                  className="size-8 rounded-lg"
                  title={t("actions.view")}
                >
                  <Eye className="size-4" />
                </Button>
                {item.can_edit && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onEditPhoto(item)}
                    className="size-8 rounded-lg"
                    title={t("actions.edit")}
                  >
                    <Pencil className="size-4" />
                  </Button>
                )}
                {item.can_delete && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onDeletePhoto(item)}
                    className="size-8 rounded-lg text-muted-foreground hover:text-destructive"
                    title={t("actions.delete")}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (layoutMode === "columns") {
    return (
      <ColumnsPhotoAlbum
        photos={albumPhotos}
        columns={(containerWidth) => {
          if (containerWidth < 480) return 2;
          if (containerWidth < 768) return 3;
          if (containerWidth < 1024) return 4;
          if (containerWidth < 1280) return 5;
          return 6;
        }}
        spacing={10}
        render={{ photo: renderPhoto }}
      />
    );
  }

  if (layoutMode === "grid") {
    return (
      <RowsPhotoAlbum
        photos={albumPhotos}
        targetRowHeight={170}
        spacing={10}
        render={{ photo: renderPhoto }}
      />
    );
  }

  return (
    <MasonryPhotoAlbum
      photos={albumPhotos}
      columns={(containerWidth) => {
        if (containerWidth < 480) return 2;
        if (containerWidth < 768) return 3;
        if (containerWidth < 1024) return 4;
        if (containerWidth < 1280) return 5;
        return 6;
      }}
      spacing={10}
      render={{ photo: renderPhoto }}
    />
  );
}

