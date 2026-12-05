// src/modules/project-gallery/components/GalleryEditPhotoDialog.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Loader2, Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { BG_TONE_OPTIONS, buildCategoryTreeOptions } from "../utils/photo-metadata";
import type { GalleryCategory, GalleryPhoto, GalleryPhotoUpdateInput } from "../types/gallery.types";

interface GalleryEditPhotoDialogProps {
  photo: GalleryPhoto | null;
  categories: GalleryCategory[];
  onClose: () => void;
  onSave: (photoId: string, input: GalleryPhotoUpdateInput) => Promise<GalleryPhoto>;
}

export function GalleryEditPhotoDialog({
  photo,
  categories,
  onClose,
  onSave,
}: GalleryEditPhotoDialogProps) {
  const t = useTranslations("ProjectGallery");
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [captureDate, setCaptureDate] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [bgTone, setBgTone] = useState("auto");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (photo) {
      setTitle(photo.title);
      setDescription(photo.description || "");
      setCategoryId(photo.category_id);
      setTagsRaw(photo.tags.join(", "));
      setCaptureDate(photo.capture_date ? photo.capture_date.slice(0, 10) : "");
      setSortOrder(String(photo.sort_order ?? 0));
      setBgTone(photo.bg_tone || "auto");
    }
  }, [photo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo || !title.trim()) return;

    setIsSaving(true);
    try {
      const parsedTags = tagsRaw
        .split(/[,،]+/)
        .map((x) => x.trim())
        .filter(Boolean);
      await onSave(photo.id, {
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId,
        tags: parsedTags,
        capture_date: captureDate ? `${captureDate}T00:00:00Z` : null,
        sort_order: Number(sortOrder) || 0,
        bg_tone: bgTone === "auto" ? "" : bgTone,
      });
      toast.success(t("edit.success"));
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("edit.failed"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(photo)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden bg-card border-border rounded-2xl">
        <DialogHeader className="p-4 sm:p-5 border-b border-border/70 bg-muted/20 text-start">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Pencil className="size-4 text-primary" />
            <span>{t("edit.dialogTitle")}</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="p-4 sm:p-5 space-y-3.5 text-start">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t("fields.title")} *</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="h-9 text-xs" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{t("fields.category")}</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="w-full h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {buildCategoryTreeOptions(categories, isRtl).map(({ category: c, pathLabel }) => (
                      <SelectItem key={c.id} value={c.id} className="text-xs">
                        {pathLabel}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{t("fields.captureDate")}</Label>
                <Input
                  type="date"
                  value={captureDate}
                  onChange={(e) => setCaptureDate(e.target.value)}
                  className="h-9 text-xs"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-medium">{t("fields.tags")}</Label>
                <Input value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} className="h-9 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{t("fields.sortOrder")}</Label>
                <Input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="h-9 text-xs"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t("fields.cardBackground")}</Label>
              <div className="flex items-center gap-2 flex-wrap">
                {BG_TONE_OPTIONS.map((opt) => {
                  const active = bgTone === opt.id;
                  return (
                    <Button
                      key={opt.id}
                      type="button"
                      variant={active ? "default" : "outline"}
                      size="xs"
                      onClick={() => setBgTone(opt.id)}
                      className={cn(
                        "h-8 px-2.5 rounded-xl text-[11px] gap-1.5",
                        active && "ring-2 ring-primary/30"
                      )}
                    >
                      <span className={cn("size-3.5 rounded-full border border-border/80 shrink-0", opt.swatchClass)} />
                      <span>{t(`bgTones.${opt.labelKey}`)}</span>
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t("fields.description")}</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="text-xs resize-none"
              />
            </div>
          </div>

          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/70 bg-muted/10 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} className="rounded-xl text-xs">
              {t("actions.cancel")}
            </Button>
            <Button type="submit" size="sm" disabled={isSaving} className="rounded-xl text-xs gap-1.5">
              {isSaving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
              <span>{t("actions.save")}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
