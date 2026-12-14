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
  DownloadSimple as Download,
  FilmStrip,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Pause,
  PencilSimple as Pencil,
  Play,
  Trash as Trash2,
  X,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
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

  const slides = useMemo(
    () =>
      photos.map((p) => {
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
    [photos, isRtl]
  );

  return (
    <Lightbox
      className="esp-gallery-lightbox"
      open={activeIndex >= 0}
      close={onClose}
      index={activeIndex}
      slides={slides}
      on={{
        view: ({ index }) => onIndexChange(index),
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
