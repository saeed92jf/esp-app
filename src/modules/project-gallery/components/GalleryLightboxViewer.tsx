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
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { withMediaAuth } from "../services/gallery.service";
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
        const metaLine = [p.project_title, category, techMeta].filter(Boolean).join(" • ");
        const tagsLine = p.tags.length > 0 ? p.tags.map((tag) => `#${tag}`).join(" ") : "";
        const desc = [metaLine, tagsLine, p.description].filter(Boolean).join("\n");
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
      open={activeIndex >= 0}
      close={onClose}
      index={activeIndex}
      slides={slides}
      on={{
        view: ({ index }) => onIndexChange(index),
      }}
      plugins={[Fullscreen, Zoom, Thumbnails, Slideshow, Captions]}
      zoom={{ maxZoomPixelRatio: 4, scrollToZoom: true }}
      captions={{ showToggle: true, descriptionTextAlign: isRtl ? "end" : "start" }}
      toolbar={{
        buttons: [
          ...(activePhoto?.can_edit
            ? [
                <Button
                  key="edit-photo"
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onEditPhoto(activePhoto)}
                  className="yarl__button text-white/90 hover:text-white"
                  title={t("actions.edit")}
                >
                  <Pencil className="size-4" />
                </Button>,
              ]
            : []),
          ...(activePhoto?.can_delete
            ? [
                <Button
                  key="delete-photo"
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onDeletePhoto(activePhoto)}
                  className="yarl__button text-white/90 hover:text-red-400"
                  title={t("actions.delete")}
                >
                  <Trash2 className="size-4" />
                </Button>,
              ]
            : []),
          "slideshow",
          "fullscreen",
          "zoom",
          "thumbnails",
          "close",
        ],
      }}
    />
  );
}
