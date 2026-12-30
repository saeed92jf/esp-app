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
import { Camera, Cube, DownloadSimple as Download, Eye, Folder as FolderKanban, Link as LinkIcon, LinkBreak, PencilSimple as Pencil, Play, Star, Trash as Trash2, VideoCamera } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatLocaleNumber } from "@/lib/format-number";
import { projectGalleryService, withMediaAuth } from "../services/gallery.service";
import {
  BG_TONE_CLASS_MAP,
  CUTOUT_BG_BY_TONE,
  detectSubjectTone,
  formatFileSize,
  getFileExtension,
  type SubjectTone,
} from "../utils/photo-metadata";
import { toast } from "sonner";
import type { GalleryLayoutMode, GalleryPhoto, GalleryScope } from "../types/gallery.types";

interface AlbumPhotoItem extends Photo {
  meta: GalleryPhoto;
  globalIndex: number;
}

interface GalleryAlbumGridProps {
  scope?: GalleryScope;
  photos: GalleryPhoto[];
  layoutMode: GalleryLayoutMode;
  attachedInfoMap?: Map<string, { slug: string; isCard: boolean }>;
  onSelectPhoto: (index: number) => void;
  onEditPhoto: (photo: GalleryPhoto) => void;
  onDeletePhoto: (photo: GalleryPhoto) => void;
}

export function GalleryAlbumGrid({
  scope = "project",
  photos,
  layoutMode,
  attachedInfoMap,
  onSelectPhoto,
  onEditPhoto,
  onDeletePhoto,
}: GalleryAlbumGridProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const t = useTranslations("ProjectGallery");
  const [toneMap, setToneMap] = useState<Record<string, SubjectTone>>({});
  const [loadedIds, setLoadedIds] = useState<Record<string, boolean>>({});

  const markLoaded = useCallback((photoId: string) => {
    setLoadedIds((prev) => (prev[photoId] ? prev : { ...prev, [photoId]: true }));
  }, []);

  const handleDownload = useCallback(
    async (photo: GalleryPhoto) => {
      try {
        await projectGalleryService.downloadOriginalPhoto(photo);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : t("actions.downloadError"));
      }
    },
    [t]
  );

  const handleImageLoad = useCallback(
    (photoId: string, img: HTMLImageElement, isCutout: boolean) => {
      markLoaded(photoId);
      if (isCutout) {
        const tone = detectSubjectTone(img) ?? "medium";
        setToneMap((prev) => (prev[photoId] === tone ? prev : { ...prev, [photoId]: tone }));
      }
    },
    [markLoaded]
  );

  const toAlbumItems = useCallback(
    (itemsWithIndex: Array<{ photo: GalleryPhoto; globalIndex: number }>): AlbumPhotoItem[] =>
      itemsWithIndex.map(({ photo: p, globalIndex }) => ({
        src: withMediaAuth(p.thumb_url),
        width: Math.max(1, p.width),
        height: Math.max(1, p.height),
        alt: p.title,
        title: p.title,
        meta: p,
        globalIndex,
      })),
    []
  );

  const groupedPhotos = useMemo(() => {
    if (scope !== "project") {
      return [
        {
          key: "__all__",
          projectCode: "",
          projectTitle: "",
          items: photos.map((photo, globalIndex) => ({ photo, globalIndex })),
        },
      ];
    }

    const groupsMap = new Map<
      string,
      {
        key: string;
        projectCode: string;
        projectTitle: string;
        items: Array<{ photo: GalleryPhoto; globalIndex: number }>;
      }
    >();

    photos.forEach((photo, globalIndex) => {
      const key = photo.project_id || "__unassigned__";
      let group = groupsMap.get(key);
      if (!group) {
        group = {
          key,
          projectCode: photo.project_code || "",
          projectTitle: photo.project_title || "",
          items: [],
        };
        groupsMap.set(key, group);
      }
      group.items.push({ photo, globalIndex });
    });

    return Array.from(groupsMap.values());
  }, [photos, scope]);

  const renderPhoto = (
    _props: unknown,
    context: { photo: AlbumPhotoItem; index: number; width: number; height: number }
  ) => {
    const item = context.photo.meta;
    const categoryLabel = isRtl ? item.category_name_fa : item.category_name_en;
    const isModel3D = item.media_type === "model3d";
    const isVideo = item.media_type === "video";
    const isProductCutout =
      !isModel3D && !isVideo && (item.scope === "product" || item.scope === "asset") && item.mime_type === "image/png";
    const tone = toneMap[item.id] || "medium";
    const bgClass =
      item.bg_tone && BG_TONE_CLASS_MAP[item.bg_tone]
        ? BG_TONE_CLASS_MAP[item.bg_tone]
        : CUTOUT_BG_BY_TONE[tone];

    const isLoaded = isModel3D || isVideo || Boolean(loadedIds[item.id]);
    const isPriority = context.photo.globalIndex < 12;
    const ext = getFileExtension(item.original_filename, item.mime_type);

    return (
      <div
        key={item.id}
        onClick={() => onSelectPhoto(context.photo.globalIndex)}
        className={cn(
          "group relative w-full overflow-hidden rounded-xl border border-border/80 shadow-xs hover:shadow-md hover:border-primary/50 transition-all duration-300 cursor-pointer",
          isModel3D
            ? "bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950"
            : isVideo
              ? "bg-slate-950"
              : isProductCutout
                ? cn(bgClass, "p-3")
                : "bg-card"
        )}
        style={{ aspectRatio: isModel3D || isVideo ? "16 / 10" : `${context.photo.width} / ${context.photo.height}` }}
      >
        {isModel3D ? (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-4 text-sky-200">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-500/15 shadow-inner transition-transform duration-300 group-hover:scale-110">
              <Cube className="size-8 text-sky-300" weight="duotone" />
            </div>
            <p className="max-w-full truncate text-xs font-semibold text-white">{item.title}</p>
            <div className="flex items-center gap-1.5" dir="ltr">
              <Badge className="h-4 border border-sky-400/35 bg-sky-500/20 px-1.5 font-mono text-[9px] text-sky-200">
                3D · {ext}
              </Badge>
              <span className="font-mono text-[10px] text-slate-300/85 tabular-nums">
                {formatFileSize(item.file_size)}
              </span>
            </div>
          </div>
        ) : isVideo ? (
          <div className="relative size-full bg-black">
            <video
              src={withMediaAuth(item.original_url)}
              muted
              playsInline
              preload="metadata"
              className="size-full object-cover opacity-80 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-95"
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="flex size-11 items-center justify-center rounded-full border border-white/30 bg-slate-950/60 text-white shadow-lg backdrop-blur-md transition-transform duration-200 group-hover:scale-110">
                <Play className="size-5 ms-0.5" weight="fill" />
              </div>
            </div>
            <Badge className="pointer-events-none absolute start-2 top-2 h-4 gap-1 border border-white/20 bg-slate-950/70 px-1.5 font-mono text-[9px] text-white backdrop-blur-xs">
              <VideoCamera className="size-2.5 text-sky-300" weight="fill" />
              <span>{ext}</span>
            </Badge>
          </div>
        ) : (
          <>
            {!isLoaded && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-muted/65 pointer-events-none">
                <Skeleton className="absolute inset-0 rounded-none" />
                <Camera className="size-5 text-muted-foreground/35 relative z-10 animate-pulse" />
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={(el) => {
                if (el && el.complete && el.naturalWidth > 0 && !loadedIds[item.id]) {
                  handleImageLoad(item.id, el, isProductCutout);
                }
              }}
              src={context.photo.src}
              alt={item.title}
              loading={isPriority ? "eager" : "lazy"}
              fetchPriority={isPriority ? "high" : "auto"}
              decoding="async"
              onLoad={(e) => handleImageLoad(item.id, e.currentTarget, isProductCutout)}
              onError={() => markLoaded(item.id)}
              className={cn(
                "size-full block transition-all duration-300 group-hover:scale-[1.05]",
                isProductCutout ? "object-contain drop-shadow-sm" : "object-cover",
                isLoaded ? "opacity-100 blur-0" : "opacity-0 blur-[2px]"
              )}
            />
          </>
        )}

        {/* Always-visible Product Attachment Tag (Product Gallery only; fades out on hover) */}
        {scope === "product" && (() => {
          const info = attachedInfoMap?.get(item.id) || (item.product_slug ? { slug: item.product_slug, isCard: Boolean(item.show_on_card) } : null);
          const isLinked = Boolean(info);
          const isCard = Boolean(info?.isCard);
          return (
            <div
              title={
                isLinked
                  ? isRtl
                    ? `متصل به محصول: ${info?.slug}`
                    : `Linked to product: ${info?.slug}`
                  : isRtl
                    ? "به هیچ محصولی متصل نشده است"
                    : "Not attached to any product"
              }
              className={cn(
                "pointer-events-none absolute bottom-2 start-2 z-20 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-sm backdrop-blur-md transition-opacity duration-150 group-hover:opacity-0",
                isCard
                  ? "border-emerald-400/50 bg-emerald-600/90 text-white"
                  : isLinked
                    ? "border-sky-400/50 bg-sky-600/90 text-white"
                    : "border-amber-400/50 bg-amber-500/90 text-slate-950"
              )}
            >
              {isCard ? (
                <Star className="size-2.5 shrink-0" weight="fill" />
              ) : isLinked ? (
                <LinkIcon className="size-2.5 shrink-0" weight="bold" />
              ) : (
                <LinkBreak className="size-2.5 shrink-0" weight="bold" />
              )}
              <span>
                {isCard
                  ? isRtl ? "روی کارت" : "Card"
                  : isLinked
                    ? isRtl ? "متصل" : "Linked"
                    : isRtl ? "بدون محصول" : "Unlinked"}
              </span>
            </div>
          );
        })()}

        {/* Minimal Hover Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-2">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1 min-w-0">
              {item.project_code && (
                <Badge variant="secondary" className="text-[10px] py-0 px-1.5 bg-primary/85 text-white border-white/15 font-mono shrink-0" dir="ltr">
                  {item.project_code}
                </Badge>
              )}
              <Badge variant="secondary" className="text-[10px] py-0 px-1.5 bg-black/55 text-white border-white/15 backdrop-blur-xs truncate">
                {categoryLabel}
              </Badge>
            </div>
            <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onSelectPhoto(context.photo.globalIndex)}
                className="size-6 rounded-md bg-black/45 text-white hover:bg-black/70"
                title={t("actions.view")}
              >
                <Eye className="size-3" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => handleDownload(item)}
                className="size-6 rounded-md bg-black/45 text-white hover:bg-emerald-600/85"
                title={t("actions.download")}
              >
                <Download className="size-3" />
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

  const renderGroupContent = (itemsWithIndex: Array<{ photo: GalleryPhoto; globalIndex: number }>) => {
    if (layoutMode === "list") {
      return (
        <div className="divide-y divide-border/70 rounded-2xl border border-border/80 bg-card overflow-hidden">
          {itemsWithIndex.map(({ photo: item, globalIndex }) => {
            const categoryLabel = isRtl ? item.category_name_fa : item.category_name_en;
            const isModel3D = item.media_type === "model3d";
            const isVideo = item.media_type === "video";
            const isProductCutout =
              !isModel3D && !isVideo && (item.scope === "product" || item.scope === "asset") && item.mime_type === "image/png";
            const tone = toneMap[item.id] || "medium";
            const bgClass =
              item.bg_tone && BG_TONE_CLASS_MAP[item.bg_tone]
                ? BG_TONE_CLASS_MAP[item.bg_tone]
                : CUTOUT_BG_BY_TONE[tone];
            const ext = getFileExtension(item.original_filename, item.mime_type);

            return (
              <div
                key={item.id}
                onClick={() => onSelectPhoto(globalIndex)}
                className="flex items-center gap-3.5 p-3 hover:bg-muted/35 transition-colors cursor-pointer"
              >
                <div
                  className={cn(
                    "relative size-16 sm:size-20 rounded-xl border border-border/70 overflow-hidden shrink-0 flex items-center justify-center",
                    isModel3D
                      ? "bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 text-sky-300"
                      : isVideo
                        ? "bg-slate-950 text-sky-300"
                        : isProductCutout
                          ? cn(bgClass, "p-2")
                          : "bg-muted/30"
                  )}
                >
                  {isModel3D ? (
                    <div className="flex flex-col items-center gap-0.5">
                      <Cube className="size-7" weight="duotone" />
                      <span className="font-mono text-[9px] font-bold">3D</span>
                    </div>
                  ) : isVideo ? (
                    <div className="flex flex-col items-center gap-0.5">
                      <VideoCamera className="size-7" weight="duotone" />
                      <span className="font-mono text-[9px] font-bold">VIDEO</span>
                    </div>
                  ) : (
                    <>
                      {!loadedIds[item.id] && (
                        <Skeleton className="absolute inset-0 rounded-none" />
                      )}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={(el) => {
                          if (el && el.complete && el.naturalWidth > 0 && !loadedIds[item.id]) {
                            handleImageLoad(item.id, el, isProductCutout);
                          }
                        }}
                        src={withMediaAuth(item.thumb_url)}
                        alt={item.title}
                        loading={globalIndex < 12 ? "eager" : "lazy"}
                        decoding="async"
                        onLoad={(e) => handleImageLoad(item.id, e.currentTarget, isProductCutout)}
                        onError={() => markLoaded(item.id)}
                        className={cn(
                          "size-full block transition-opacity duration-200",
                          isProductCutout ? "object-contain" : "object-cover",
                          loadedIds[item.id] ? "opacity-100" : "opacity-0"
                        )}
                      />
                    </>
                  )}
                </div>

                <div className="flex-1 min-w-0 text-start space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs sm:text-sm font-semibold text-foreground truncate">{item.title}</p>
                    {item.project_code && (
                      <Badge variant="outline" className="text-[10px] py-0 px-2 font-mono" dir="ltr">
                        {item.project_code}
                      </Badge>
                    )}
                    <Badge variant="secondary" className="text-[10px] py-0 px-2">
                      {categoryLabel}
                    </Badge>
                    {scope === "product" && (() => {
                      const info = attachedInfoMap?.get(item.id) || (item.product_slug ? { slug: item.product_slug, isCard: Boolean(item.show_on_card) } : null);
                      const isLinked = Boolean(info);
                      const isCard = Boolean(info?.isCard);
                      return (
                        <Badge
                          variant="outline"
                          title={info?.slug || undefined}
                          className={cn(
                            "text-[10px] py-0 px-1.5 gap-1 font-medium",
                            isCard
                              ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                              : isLinked
                                ? "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300"
                                : "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                          )}
                        >
                          {isCard ? (
                            <Star className="size-2.5" weight="fill" />
                          ) : isLinked ? (
                            <LinkIcon className="size-2.5" weight="bold" />
                          ) : (
                            <LinkBreak className="size-2.5" weight="bold" />
                          )}
                          <span>
                            {isCard
                              ? isRtl ? "روی کارت محصول" : "Card Image"
                              : isLinked
                                ? isRtl ? "متصل به محصول" : "Linked"
                                : isRtl ? "بدون محصول" : "Unlinked"}
                          </span>
                        </Badge>
                      );
                    })()}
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
                        <span className="font-sans truncate max-w-[240px]">{item.project_title}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onSelectPhoto(globalIndex)}
                    className="size-8 rounded-lg"
                    title={t("actions.view")}
                  >
                    <Eye className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleDownload(item)}
                    className="size-8 rounded-lg hover:text-primary"
                    title={t("actions.download")}
                  >
                    <Download className="size-4" />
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

    const groupAlbumPhotos = toAlbumItems(itemsWithIndex);

    if (layoutMode === "columns") {
      return (
        <ColumnsPhotoAlbum
          photos={groupAlbumPhotos}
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
          photos={groupAlbumPhotos}
          targetRowHeight={170}
          spacing={10}
          render={{ photo: renderPhoto }}
        />
      );
    }

    return (
      <MasonryPhotoAlbum
        photos={groupAlbumPhotos}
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
  };

  if (scope !== "project") {
    return <>{renderGroupContent(groupedPhotos[0]?.items || [])}</>;
  }

  return (
    <div className="space-y-6">
      {groupedPhotos.map((group) => (
        <section key={group.key} className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/70">
            <div className="flex items-center gap-2 min-w-0">
              <FolderKanban className="size-4 text-primary shrink-0" />
              {group.projectCode && (
                <Badge variant="default" className="text-[11px] font-mono px-2.5 py-0.5 rounded-lg shrink-0" dir="ltr">
                  {group.projectCode}
                </Badge>
              )}
              {group.projectTitle && (
                <h2 className="text-xs sm:text-sm font-semibold text-foreground truncate">
                  {group.projectTitle}
                </h2>
              )}
            </div>
            <Badge variant="secondary" className={cn("text-[11px] rounded-lg shrink-0", isRtl && "fa-num")}>
              {formatLocaleNumber(group.items.length, isRtl)} {t("toolbar.photosCount")}
            </Badge>
          </div>
          {renderGroupContent(group.items)}
        </section>
      ))}
    </div>
  );
}

