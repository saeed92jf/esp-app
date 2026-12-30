// src/modules/project-gallery/components/GalleryEditPhotoDialog.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  CaretDown,
  CaretUp,
  Check,
  Cube,
  PencilSimple as Pencil,
  UploadSimple,
  VideoCamera,
} from "@phosphor-icons/react";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { projectGalleryService, withMediaAuth } from "../services/gallery.service";
import { BG_TONE_OPTIONS, buildCategoryTreeOptions } from "../utils/photo-metadata";
import type { GalleryCategory, GalleryPhoto, GalleryPhotoUpdateInput, GalleryScope } from "../types/gallery.types";

interface LiveProductRef {
  slug: string;
  code: string;
  name: { en: string; fa?: string };
}

interface GalleryEditPhotoDialogProps {
  photo: GalleryPhoto | null;
  categories: GalleryCategory[];
  onClose: () => void;
  onSave: (photoId: string, input: GalleryPhotoUpdateInput) => Promise<GalleryPhoto>;
  onReplacePhoto?: (photoId: string, file: File) => Promise<GalleryPhoto>;
}

export function GalleryEditPhotoDialog({
  photo,
  categories,
  onClose,
  onSave,
  onReplacePhoto,
}: GalleryEditPhotoDialogProps) {
  const t = useTranslations("ProjectGallery");
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedScope, setSelectedScope] = useState<GalleryScope>("project");
  const [scopeCategories, setScopeCategories] = useState<GalleryCategory[]>(categories);
  const [isLoadingCats, setIsLoadingCats] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [captureDate, setCaptureDate] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [bgTone, setBgTone] = useState("auto");
  const [productSlug, setProductSlug] = useState("");
  const [showOnCard, setShowOnCard] = useState(false);
  const [showInCarousel, setShowInCarousel] = useState(false);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const [replacementPreviewUrl, setReplacementPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  const [liveProducts, setLiveProducts] = useState<LiveProductRef[]>([]);
  const isProductScope = selectedScope === "product";
  const isImageItem = !photo || (photo.media_type ?? "image") === "image";
  const is3DItem = photo?.media_type === "model3d";
  const isVideoItem = photo?.media_type === "video";

  useEffect(() => {
    if (!photo) return;
    let cancelled = false;
    fetch("/api/products/catalog", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.products)) {
          setLiveProducts(data.products as LiveProductRef[]);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [photo]);

  const scopeOptions = useMemo(
    () => [
      { value: "project", label: t("nav.projects") },
      { value: "product", label: t("nav.products") },
      { value: "asset", label: t("nav.assets") },
      { value: "coding", label: t("nav.coding") },
      { value: "equipment", label: t("nav.equipment") },
    ],
    [t]
  );

  const productOptions = useMemo(
    () =>
      liveProducts.map((p) => ({
        value: p.slug,
        label: isRtl && p.name.fa ? `${p.name.fa} (${p.code})` : `${p.name.en} (${p.code})`,
        searchTerms: [p.name.en, p.name.fa || "", p.code, p.slug],
      })),
    [liveProducts, isRtl]
  );

  useEffect(() => {
    if (photo) {
      setTitle(photo.title);
      setDescription(photo.description || "");
      setSelectedScope(photo.scope);
      setScopeCategories(categories);
      setCategoryId(photo.category_id);
      setTagsRaw(photo.tags.join(", "));
      setCaptureDate(photo.capture_date ? photo.capture_date.slice(0, 10) : "");
      setSortOrder(String(photo.sort_order ?? 0));
      setBgTone(photo.bg_tone || "auto");
      setProductSlug(photo.product_slug || "");
      const isCard = Boolean(photo.show_on_card);
      setShowOnCard(isCard);
      setShowInCarousel(isCard || Boolean(photo.show_in_carousel));
      setShowMoreOptions(false);
      setReplacementFile(null);
      dragDepthRef.current = 0;
      setIsDragOver(false);
    }
  }, [photo, categories]);

  const handleScopeChange = async (nextScopeVal: string) => {
    const nextScope = (nextScopeVal || photo?.scope || "project") as GalleryScope;
    setSelectedScope(nextScope);
    if (nextScope !== "product") {
      setProductSlug("");
      setShowOnCard(false);
      setShowInCarousel(false);
    }
    if (photo && nextScope === photo.scope) {
      setScopeCategories(categories);
      setCategoryId(photo.category_id);
      return;
    }
    setIsLoadingCats(true);
    try {
      const list = await projectGalleryService.listCategories(false, nextScope);
      setScopeCategories(list);
      setCategoryId(list[0]?.id || "");
    } catch {
      toast.error(isRtl ? "خطا در دریافت دسته‌بندی‌های این بخش" : "Failed to load categories for this section");
    } finally {
      setIsLoadingCats(false);
    }
  };

  useEffect(() => {
    if (!replacementFile) {
      setReplacementPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(replacementFile);
    setReplacementPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [replacementFile]);

  const applyReplacementFile = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(isRtl ? "لطفاً یک فایل تصویری معتبر انتخاب کنید" : "Please select a valid image file");
      return;
    }
    setReplacementFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    applyReplacementFile(file);
  };

  const hasDraggedFiles = (e: React.DragEvent) =>
    Array.from(e.dataTransfer?.types || []).includes("Files");

  const handleDragEnter = (e: React.DragEvent) => {
    if (!onReplacePhoto || !hasDraggedFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!onReplacePhoto || !hasDraggedFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!onReplacePhoto || !hasDraggedFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!onReplacePhoto || !hasDraggedFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    applyReplacementFile(e.dataTransfer.files?.[0]);
  };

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
        scope: selectedScope,
        category_id: categoryId,
        tags: parsedTags,
        capture_date: captureDate ? `${captureDate}T00:00:00Z` : null,
        sort_order: Number(sortOrder) || 0,
        bg_tone: bgTone === "auto" ? "" : bgTone,
        ...(isProductScope
          ? {
              product_slug: productSlug || null,
              show_on_card: Boolean(productSlug) && showOnCard,
              show_in_carousel: Boolean(productSlug) && (showInCarousel || showOnCard),
            }
          : {}),
      });
      if (replacementFile && onReplacePhoto) {
        await onReplacePhoto(photo.id, replacementFile);
      }
      const movedScope = selectedScope !== photo.scope;
      const successTitle = replacementFile
        ? isRtl
          ? "اطلاعات ذخیره و تصویر جایگزین شد"
          : "Changes Saved & Image Replaced"
        : movedScope
          ? isRtl
            ? "تصویر به بخش جدید منتقل شد"
            : "Photo Moved Successfully"
          : isRtl
            ? "تغییرات با موفقیت ذخیره شد"
            : "Changes Saved Successfully";
      const successDesc = isRtl
        ? "تغییرات بلافاصله در گالری، محصولات و تمام تب‌های باز اعمال شد."
        : "Updates are now live across the Gallery, Products, and all open tabs.";
      setReplacementFile(null);
      onClose();
      toast.success(successTitle, { description: successDesc });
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
          <div className="p-4 sm:p-5 space-y-3.5 text-start max-h-[72vh] overflow-y-auto">
            {photo && (
              <div
                data-file-drop-zone="true"
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "relative flex items-center gap-3 rounded-xl border p-2.5 transition-colors",
                  isDragOver
                    ? "border-dashed border-primary bg-primary/10 ring-2 ring-primary/20"
                    : "border-border/70 bg-muted/20"
                )}
              >
                {isDragOver && (
                  <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-xl bg-primary/10 text-xs font-semibold text-primary backdrop-blur-[2px]">
                    <UploadSimple className="size-4" weight="bold" />
                    <span>{isRtl ? "تصویر جدید را اینجا رها کنید" : "Drop new image here"}</span>
                  </div>
                )}
                <div className="relative flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-white dark:bg-zinc-900">
                  {is3DItem && !replacementPreviewUrl ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 text-sky-300">
                      <Cube className="size-6" weight="duotone" />
                      <span className="font-mono text-[9px] font-bold">3D</span>
                    </div>
                  ) : isVideoItem && !replacementPreviewUrl ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 bg-slate-950 text-sky-300">
                      <VideoCamera className="size-6" weight="duotone" />
                      <span className="font-mono text-[9px] font-bold">VIDEO</span>
                    </div>
                  ) : (
                    <img
                      src={replacementPreviewUrl || withMediaAuth(photo.thumb_url)}
                      alt={title || photo.title}
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {replacementFile ? replacementFile.name : photo.original_filename}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {replacementFile
                      ? isRtl
                        ? "تصویر جدید آماده جایگزینی است (تمام اطلاعات و تنظیمات حفظ می‌شود)"
                        : "New image ready to replace (all metadata & settings are preserved)"
                      : `${photo.width}×${photo.height} · ${(photo.file_size / 1024).toFixed(0)} KB`}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    {onReplacePhoto && (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                      >
                        <ArrowsClockwise className="size-3.5" />
                        <span>{isRtl ? "جایگزین کردن عکس" : "Replace Image"}</span>
                      </Button>
                    )}
                    {replacementFile && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setReplacementFile(null)}
                        className="h-7 gap-1 rounded-lg px-2 text-[11px] text-muted-foreground"
                      >
                        <ArrowCounterClockwise className="size-3.5" />
                        <span>{isRtl ? "لغو جایگزینی" : "Undo"}</span>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t("fields.title")} *</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="h-9 text-xs" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{isRtl ? "بخش گالری" : "Gallery Section"}</Label>
                <Combobox
                  value={selectedScope}
                  onChange={handleScopeChange}
                  allowClear={false}
                  triggerClassName="h-9 text-xs"
                  options={scopeOptions}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{t("fields.category")}</Label>
                <Combobox
                  value={categoryId}
                  onChange={setCategoryId}
                  allowClear={false}
                  disabled={isLoadingCats}
                  triggerClassName="h-9 text-xs"
                  options={buildCategoryTreeOptions(scopeCategories, isRtl).map(({ category: c, pathLabel }) => ({
                    value: c.id,
                    label: pathLabel,
                  }))}
                />
              </div>
            </div>

            {isProductScope && (
              <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    {isRtl ? "محصول مرتبط" : "Linked Product"}
                  </Label>
                  <Combobox
                    value={productSlug}
                    onChange={(val) => {
                      setProductSlug(val);
                      if (!val) {
                        setShowOnCard(false);
                        setShowInCarousel(false);
                      }
                    }}
                    placeholder={
                      isRtl ? "انتخاب محصول..." : "Select a product..."
                    }
                    searchPlaceholder={
                      isRtl ? "جستجو در نام یا کد محصول..." : "Search product name or code..."
                    }
                    triggerClassName="h-9 text-xs bg-background"
                    options={productOptions}
                  />
                </div>

                <div className={cn("grid grid-cols-1 gap-2", isImageItem && "sm:grid-cols-2")}>
                  {isImageItem && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/80 px-3 py-2">
                      <Label
                        htmlFor="gallery-show-on-card"
                        className="cursor-pointer text-xs font-medium text-foreground"
                      >
                        {isRtl ? "تصویر کارت (اولین)" : "Card Image (#1)"}
                      </Label>
                      <Switch
                        id="gallery-show-on-card"
                        checked={showOnCard}
                        disabled={!productSlug}
                        onCheckedChange={(checked) => {
                          setShowOnCard(checked);
                          if (checked) {
                            setShowInCarousel(true);
                          }
                        }}
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/80 px-3 py-2">
                    <Label
                      htmlFor="gallery-show-in-carousel"
                      className="cursor-pointer text-xs font-medium text-foreground"
                    >
                      {isRtl ? "نمایش در کاروسل" : "Show in Carousel"}
                    </Label>
                    <Switch
                      id="gallery-show-in-carousel"
                      checked={showInCarousel}
                      disabled={!productSlug}
                      onCheckedChange={(checked) => {
                        setShowInCarousel(checked);
                        if (!checked && showOnCard) {
                          setShowOnCard(false);
                        }
                      }}
                    />
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {isRtl
                    ? "تصویر کارت همیشه در کاروسل و به عنوان اولین تصویر نمایش داده می‌شود."
                    : "Card image is always included and displayed first in the carousel."}
                </p>
              </div>
            )}

            <div className="pt-0.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowMoreOptions((prev) => !prev)}
                className="h-8 w-full justify-between rounded-lg border border-border/60 bg-muted/20 px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <span>{isRtl ? "تنظیمات بیشتر (تاریخ، برچسب، پس‌زمینه، توضیحات)" : "More Options (Date, Tags, Background, Notes)"}</span>
                {showMoreOptions ? (
                  <CaretUp className="size-3.5 shrink-0" />
                ) : (
                  <CaretDown className="size-3.5 shrink-0" />
                )}
              </Button>
            </div>

            {showMoreOptions && (
              <div className="space-y-3 rounded-xl border border-border/60 bg-muted/15 p-3 animate-in fade-in duration-150">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">{t("fields.captureDate")}</Label>
                    <Input
                      type="date"
                      value={captureDate}
                      onChange={(e) => setCaptureDate(e.target.value)}
                      className="h-9 text-xs bg-background"
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">{t("fields.sortOrder")}</Label>
                    <Input
                      type="number"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                      className="h-9 text-xs bg-background"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{t("fields.tags")}</Label>
                  <Input value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} className="h-9 text-xs bg-background" />
                </div>

                {isImageItem && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">{t("fields.cardBackground")}</Label>
                    <div className="flex items-center gap-1.5 flex-wrap">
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
                              "h-7 px-2 rounded-lg text-[11px] gap-1.5",
                              active && "ring-2 ring-primary/30"
                            )}
                          >
                            <span className={cn("size-3 rounded-full border border-border/80 shrink-0", opt.swatchClass)} />
                            <span>{t(`bgTones.${opt.labelKey}`)}</span>
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{t("fields.description")}</Label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    className="text-xs resize-none bg-background"
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/70 bg-muted/10 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} className="rounded-xl text-xs">
              {t("actions.cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSaving}
              className="rounded-xl text-xs gap-2 min-w-[116px] disabled:opacity-90 disabled:cursor-wait"
            >
              {isSaving ? (
                <span
                  aria-hidden="true"
                  className="inline-block size-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin"
                  style={{ animation: "spin 0.7s linear infinite" }}
                />
              ) : (
                <Check className="size-3.5" />
              )}
              <span>
                {isSaving ? (isRtl ? "در حال ذخیره..." : "Saving...") : t("actions.save")}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
