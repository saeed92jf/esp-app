// src/modules/project-gallery/components/GalleryLightboxViewer.tsx
"use client";

import React, { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import Lightbox from "yet-another-react-lightbox";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import Slideshow from "yet-another-react-lightbox/plugins/slideshow";
import Captions from "yet-another-react-lightbox/plugins/captions";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import "yet-another-react-lightbox/plugins/captions.css";
import "./GalleryLightboxViewer.css";
import {
  ArrowsInSimple,
  ArrowsOutSimple,
  CaretLeft,
  CaretRight,
  ClosedCaptioning,
  Cube,
  DownloadSimple as Download,
  FilmStrip,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Pause,
  PencilSimple as Pencil,
  Play,
  Trash as Trash2,
  VideoCamera,
  X,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DynamicToolModel3DViewer } from "@/modules/equipment/components/DynamicToolModel3DViewer";
import { projectGalleryService, withMediaAuth } from "../services/gallery.service";
import { toast } from "sonner";
import { formatFileSize, getFileExtension } from "../utils/photo-metadata";
import type { GalleryPhoto } from "../types/gallery.types";

interface GalleryLightboxViewerProps {
  photos: GalleryPhoto[];
  activeIndex: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
  onEditPhoto: (photo: GalleryPhoto) => void;
  onDeletePhoto: (photo: GalleryPhoto) => void;
}

export function GalleryLightboxViewer({
  photos,
  activeIndex,
  onClose,
  onIndexChange,
  onEditPhoto,
  onDeletePhoto,
}: GalleryLightboxViewerProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const t = useTranslations("ProjectGallery");

  const activePhoto = activeIndex >= 0 && activeIndex < photos.length ? photos[activeIndex] : null;
  const activeIs3D = activePhoto?.media_type === "model3d";
  const activeIsVideo = activePhoto?.media_type === "video";
  const activeIsExtra = Boolean(activePhoto && (activeIs3D || activeIsVideo));

  const imageEntries = useMemo(
    () =>
      photos
        .map((p, globalIdx) => ({ photo: p, globalIdx }))
        .filter((e) => (e.photo.media_type ?? "image") === "image"),
    [photos]
  );

  const activeImageSlideIndex = useMemo(() => {
    if (activeIndex < 0 || activeIsExtra) return -1;
    return imageEntries.findIndex((e) => e.globalIdx === activeIndex);
  }, [activeIndex, activeIsExtra, imageEntries]);

  const slides = useMemo(
    () =>
      imageEntries.map(({ photo: p }) => {
        const category = isRtl ? p.category_name_fa : p.category_name_en;
        const ext = getFileExtension(p.original_filename, p.mime_type);
        const techMeta = `${p.width}×${p.height} px • ${ext} • ${formatFileSize(p.file_size)}`;
        const metaLine = [p.project_code, p.project_title, category, techMeta].filter(Boolean).join(" • ");
        const desc = [metaLine, p.description].filter(Boolean).join("\n");
        return {
          src: withMediaAuth(p.preview_url),
          width: p.width,
          height: p.height,
          alt: p.title,
          title: p.title,
          description: desc,
        };
      }),
    [imageEntries, isRtl]
  );

  if (activePhoto && activeIsExtra) {
    const ext = getFileExtension(activePhoto.original_filename, activePhoto.mime_type);
    const categoryLabel = isRtl ? activePhoto.category_name_fa : activePhoto.category_name_en;
    const goPrev = () => onIndexChange((activeIndex - 1 + photos.length) % photos.length);
    const goNext = () => onIndexChange((activeIndex + 1) % photos.length);

    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="flex h-[88vh] w-[95vw] max-w-5xl flex-col gap-0 overflow-hidden rounded-2xl border-border bg-card p-0">
          <DialogHeader className="flex flex-row items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5 pe-12">
            <div className="flex min-w-0 items-center gap-2.5">
              {activeIs3D ? (
                <Cube className="size-5 shrink-0 text-sky-500" weight="duotone" />
              ) : (
                <VideoCamera className="size-5 shrink-0 text-sky-500" weight="duotone" />
              )}
              <DialogTitle className="truncate text-sm sm:text-base font-bold">
                {activePhoto.title}
              </DialogTitle>
              <Badge variant="secondary" className="hidden sm:inline-flex shrink-0 text-[10px]">
                {categoryLabel}
              </Badge>
              <Badge variant="outline" dir="ltr" className="shrink-0 font-mono text-[10px]">
                {ext} • {formatFileSize(activePhoto.file_size)}
              </Badge>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {photos.length > 1 && (
                <>
                  <Button type="button" variant="ghost" size="icon" className="size-8" onClick={goPrev} title={isRtl ? "قبلی" : "Previous"}>
                    {isRtl ? <CaretRight className="size-4" /> : <CaretLeft className="size-4" />}
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="size-8" onClick={goNext} title={isRtl ? "بعدی" : "Next"}>
                    {isRtl ? <CaretLeft className="size-4" /> : <CaretRight className="size-4" />}
                  </Button>
                </>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 hover:text-emerald-600"
                title={t("actions.download")}
                onClick={() =>
                  projectGalleryService.downloadOriginalPhoto(activePhoto).catch((err: unknown) => {
                    toast.error(err instanceof Error ? err.message : t("actions.downloadError"));
                  })
                }
              >
                <Download className="size-4" />
              </Button>
              {activePhoto.can_edit && (
                <Button type="button" variant="ghost" size="icon" className="size-8" title={t("actions.edit")} onClick={() => onEditPhoto(activePhoto)}>
                  <Pencil className="size-4" />
                </Button>
              )}
              {activePhoto.can_delete && (
                <Button type="button" variant="ghost" size="icon" className="size-8 hover:text-destructive" title={t("actions.delete")} onClick={() => onDeletePhoto(activePhoto)}>
                  <Trash2 className="size-4" />
                </Button>
              )}
            </div>
          </DialogHeader>
          <div className="relative min-h-0 flex-1 overflow-hidden bg-slate-950">
            {activeIs3D ? (
              <DynamicToolModel3DViewer
                url={withMediaAuth(activePhoto.original_url)}
                isFa={isRtl}
                className="h-full w-full rounded-none border-0"
              />
            ) : (
              <video
                key={activePhoto.id}
                src={withMediaAuth(activePhoto.original_url)}
                controls
                autoPlay
                playsInline
                className="h-full w-full bg-black object-contain"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Lightbox
      className="esp-gallery-lightbox"
      open={activeImageSlideIndex >= 0}
      close={onClose}
      index={Math.max(0, activeImageSlideIndex)}
      slides={slides}
      on={{
        view: ({ index }) => {
          const entry = imageEntries[index];
          if (entry) onIndexChange(entry.globalIdx);
        },
      }}
      plugins={[Fullscreen, Zoom, Thumbnails, Slideshow, Captions]}
      zoom={{ maxZoomPixelRatio: 4, scrollToZoom: true }}
      thumbnails={{
        position: "bottom",
        width: 84,
        height: 58,
        border: 2,
        borderRadius: 12,
        padding: 2,
        gap: 10,
        vignette: true,
        showToggle: true,
      }}
      captions={{ showToggle: true, descriptionTextAlign: isRtl ? "end" : "start" }}
      render={{
        iconPrev: () => <CaretLeft className="size-5" weight="bold" />,
        iconNext: () => <CaretRight className="size-5" weight="bold" />,
        iconClose: () => <X className="size-4.5" weight="bold" />,
        iconZoomIn: () => <MagnifyingGlassPlus className="size-4.5" />,
        iconZoomOut: () => <MagnifyingGlassMinus className="size-4.5" />,
        iconEnterFullscreen: () => <ArrowsOutSimple className="size-4.5" />,
        iconExitFullscreen: () => <ArrowsInSimple className="size-4.5" />,
        iconSlideshowPlay: () => <Play className="size-4.5" weight="fill" />,
        iconSlideshowPause: () => <Pause className="size-4.5" weight="fill" />,
        iconThumbnailsVisible: () => <FilmStrip className="size-4.5" weight="fill" />,
        iconThumbnailsHidden: () => <FilmStrip className="size-4.5" />,
        iconCaptionsVisible: () => <ClosedCaptioning className="size-4.5" weight="fill" />,
        iconCaptionsHidden: () => <ClosedCaptioning className="size-4.5" />,
      }}
      toolbar={{
        buttons: [
          ...(activePhoto
            ? [
                <Button
                  key="download-photo"
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    projectGalleryService.downloadOriginalPhoto(activePhoto).catch((err: unknown) => {
                      toast.error(err instanceof Error ? err.message : t("actions.downloadError"));
                    })
                  }
                  className="yarl__button hover:!text-emerald-300"
                  title={t("actions.download")}
                >
                  <Download className="size-4.5" />
                </Button>,
              ]
            : []),
          ...(activePhoto?.can_edit
            ? [
                <Button
                  key="edit-photo"
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onEditPhoto(activePhoto)}
                  className="yarl__button"
                  title={t("actions.edit")}
                >
                  <Pencil className="size-4.5" />
                </Button>,
              ]
            : []),
          ...(activePhoto?.can_delete
            ? [
                <Button
                  key="delete-photo"
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onDeletePhoto(activePhoto)}
                  className="yarl__button hover:!text-red-400"
                  title={t("actions.delete")}
                >
                  <Trash2 className="size-4.5" />
                </Button>,
              ]
            : []),
          "slideshow",
          "fullscreen",
          "zoom",
          "thumbnails",
          "captions",
          "close",
        ],
      }}
    />
  );
}

export interface SimpleLightboxSlide {
  src: string;
  alt?: string;
  title?: string;
  description?: string;
}

interface GalleryImageLightboxProps {
  open: boolean;
  slides: SimpleLightboxSlide[];
  index: number;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
}

/**
 * Reusable Gallery-grade lightbox (`yet-another-react-lightbox` with Fullscreen,
 * Zoom, Thumbnails, Slideshow, and Captions) for Product single pages and any
 * module that needs the exact same viewing experience as the Central Gallery.
 */
export function GalleryImageLightbox({
  open,
  slides,
  index,
  onClose,
  onIndexChange,
}: GalleryImageLightboxProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const hasMultiple = slides.length > 1;

  return (
    <Lightbox
      className="esp-gallery-lightbox"
      open={open && slides.length > 0}
      close={onClose}
      index={Math.max(0, Math.min(index, Math.max(0, slides.length - 1)))}
      slides={slides}
      on={{
        view: ({ index: nextIdx }) => {
          onIndexChange?.(nextIdx);
        },
      }}
      plugins={
        hasMultiple
          ? [Fullscreen, Zoom, Thumbnails, Slideshow, Captions]
          : [Fullscreen, Zoom, Captions]
      }
      zoom={{ maxZoomPixelRatio: 4, scrollToZoom: true }}
      thumbnails={
        hasMultiple
          ? {
              position: "bottom",
              width: 84,
              height: 58,
              border: 2,
              borderRadius: 12,
              padding: 2,
              gap: 10,
              vignette: true,
              showToggle: true,
            }
          : undefined
      }
      captions={{ showToggle: true, descriptionTextAlign: isRtl ? "end" : "start" }}
      render={{
        iconPrev: () => <CaretLeft className="size-5" weight="bold" />,
        iconNext: () => <CaretRight className="size-5" weight="bold" />,
        iconClose: () => <X className="size-4.5" weight="bold" />,
        iconZoomIn: () => <MagnifyingGlassPlus className="size-4.5" />,
        iconZoomOut: () => <MagnifyingGlassMinus className="size-4.5" />,
        iconEnterFullscreen: () => <ArrowsOutSimple className="size-4.5" />,
        iconExitFullscreen: () => <ArrowsInSimple className="size-4.5" />,
        iconSlideshowPlay: () => <Play className="size-4.5" weight="fill" />,
        iconSlideshowPause: () => <Pause className="size-4.5" weight="fill" />,
        iconThumbnailsVisible: () => <FilmStrip className="size-4.5" weight="fill" />,
        iconThumbnailsHidden: () => <FilmStrip className="size-4.5" />,
        iconCaptionsVisible: () => <ClosedCaptioning className="size-4.5" weight="fill" />,
        iconCaptionsHidden: () => <ClosedCaptioning className="size-4.5" />,
      }}
      toolbar={{
        buttons: hasMultiple
          ? ["slideshow", "fullscreen", "zoom", "thumbnails", "captions", "close"]
          : ["fullscreen", "zoom", "captions", "close"],
      }}
    />
  );
}
