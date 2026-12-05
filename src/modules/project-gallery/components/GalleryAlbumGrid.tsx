// src/modules/project-gallery/components/GalleryAlbumGrid.tsx
"use client";

import React, { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MasonryPhotoAlbum, RowsPhotoAlbum, type Photo } from "react-photo-album";
import "react-photo-album/masonry.css";
import "react-photo-album/rows.css";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { withMediaAuth } from "../services/gallery.service";
import type { GalleryLayoutMode, GalleryPhoto } from "../types/gallery.types";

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

    return (
      <div
        key={item.id}
        onClick={() => onSelectPhoto(context.index)}
        className={cn(
          "group relative w-full overflow-hidden rounded-2xl border border-border/80 shadow-xs hover:shadow-md hover:border-primary/40 transition-all duration-200 cursor-pointer",
          isProductCutout
            ? "bg-gradient-to-br from-white via-slate-50 to-slate-100/90 dark:from-slate-800/90 dark:via-slate-900 dark:to-slate-950 p-4 sm:p-5"
            : "bg-card"
        )}
        style={{ aspectRatio: `${context.photo.width} / ${context.photo.height}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={context.photo.src}
          alt={item.title}
          loading="lazy"
          decoding="async"
          className={cn(
            "size-full transition-transform duration-300 group-hover:scale-[1.04]",
            isProductCutout ? "object-contain drop-shadow-sm" : "object-cover"
          )}
        />

        {/* Minimal Hover Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-2.5">
          <div className="flex items-center justify-between gap-1.5">
            <Badge variant="secondary" className="text-[10px] py-0 px-2 bg-black/55 text-white border-white/15 backdrop-blur-xs">
              {categoryLabel}
            </Badge>
            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onSelectPhoto(context.index)}
                className="size-7 rounded-lg bg-black/45 text-white hover:bg-black/70"
                title={t("actions.view")}
              >
                <Eye className="size-3.5" />
              </Button>
              {item.can_edit && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onEditPhoto(item)}
                  className="size-7 rounded-lg bg-black/45 text-white hover:bg-black/70"
                  title={t("actions.edit")}
                >
                  <Pencil className="size-3.5" />
                </Button>
              )}
              {item.can_delete && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onDeletePhoto(item)}
                  className="size-7 rounded-lg bg-black/45 text-white hover:bg-destructive"
                  title={t("actions.delete")}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          </div>

          <div className="text-start">
            <p className="text-xs font-semibold text-white truncate">{item.title}</p>
            {item.project_title && (
              <p className="text-[10px] text-white/75 truncate">{item.project_title}</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (layoutMode === "grid") {
    return (
      <RowsPhotoAlbum
        photos={albumPhotos}
        targetRowHeight={240}
        spacing={12}
        render={{ photo: renderPhoto }}
      />
    );
  }

  return (
    <MasonryPhotoAlbum
      photos={albumPhotos}
      columns={(containerWidth) => {
        if (containerWidth < 640) return 1;
        if (containerWidth < 960) return 2;
        if (containerWidth < 1280) return 3;
        return 4;
      }}
      spacing={12}
      render={{ photo: renderPhoto }}
    />
  );
}
