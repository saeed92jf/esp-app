// src/modules/project-gallery/components/GalleryCategoryManagerDialog.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, Sliders as Settings2, Trash as Trash2 } from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { projectGalleryService } from "../services/gallery.service";
import type { GalleryCategory, GalleryScope } from "../types/gallery.types";

interface GalleryCategoryManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scope: GalleryScope;
  onChanged: () => void;
}

export function GalleryCategoryManagerDialog({
  open,
  onOpenChange,
  scope,
  onChanged,
}: GalleryCategoryManagerDialogProps) {
  const t = useTranslations("ProjectGallery");
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [nameEn, setNameEn] = useState("");
  const [nameFa, setNameFa] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const loadAll = async () => {
    try {
      const list = await projectGalleryService.listCategories(true, scope);
      setCategories(list);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("categories.loadError"));
    }
  };

  useEffect(() => {
    if (open) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, scope]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameFa.trim()) return;
    setIsSaving(true);
    try {
      await projectGalleryService.createCategory({
        name_en: nameEn.trim(),
        name_fa: nameFa.trim(),
        sort_order: categories.length + 1,
        scope,
      });
      setNameEn("");
      setNameFa("");
      await loadAll();
      onChanged();
      toast.success(t("categories.created"));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("categories.createError"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (cat: GalleryCategory) => {
    try {
      await projectGalleryService.deleteCategory(cat.id);
      await loadAll();
      onChanged();
      toast.success(t("categories.deleted"));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("categories.deleteError"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden bg-card border-border rounded-2xl">
        <DialogHeader className="p-4 sm:p-5 border-b border-border/70 bg-muted/20 text-start">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Settings2 className="size-4 text-primary" />
            <span>{t("categories.manageTitle")}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="p-4 sm:p-5 space-y-4 text-start">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
            <div className="sm:col-span-2 space-y-1">
              <Label className="text-[11px]">{t("categories.nameEn")}</Label>
              <Input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Packaging"
                dir="ltr"
                className="h-8 text-xs"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <Label className="text-[11px]">{t("categories.nameFa")}</Label>
              <Input
                value={nameFa}
                onChange={(e) => setNameFa(e.target.value)}
                placeholder="بسته‌بندی"
                className="h-8 text-xs"
              />
            </div>
            <Button type="submit" size="sm" loading={isSaving} className="h-8 text-xs gap-1">
              {!isSaving && <Plus className="size-3.5" />}
              <span>{t("actions.add")}</span>
            </Button>
          </form>

          <div className="max-h-64 overflow-y-auto divide-y divide-border/60 rounded-xl border border-border/70">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium truncate">{cat.name_fa}</span>
                  <span className="text-muted-foreground truncate" dir="ltr">({cat.name_en})</span>
                  {cat.is_system && (
                    <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                      {t("categories.systemBadge")}
                    </Badge>
                  )}
                </div>
                {!cat.is_system && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleDelete(cat)}
                    className="size-7 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
