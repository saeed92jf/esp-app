'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import {
  Check,
  Crop,
  Image as ImageIcon,
  MagnifyingGlass,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Combobox, type ComboboxOption } from '@/components/ui/combobox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { fetchWithTimeout } from '@/lib/fetch-with-timeout';
import { getAuthToken } from '@/lib/auth/token-storage';
import { emitSyncEvent } from '@/lib/realtime-sync';
import {
  projectGalleryService,
  withMediaAuth,
} from '@/modules/project-gallery/services/gallery.service';
import { ImageCropRotateDialog } from '@/modules/project-gallery/components/ImageCropRotateDialog';
import { resolveImageBgClass } from '@/modules/project-gallery/utils/photo-metadata';
import type {
  GalleryCategory,
  GalleryPhoto,
} from '@/modules/project-gallery/types/gallery.types';
import type { ESPProductMediaOverride, ESPSpecImageOverride } from '../types';

function stripToken(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  const qIdx = trimmed.indexOf('?');
  if (qIdx === -1) return trimmed;
  const base = trimmed.slice(0, qIdx);
  const params = new URLSearchParams(trimmed.slice(qIdx + 1));
  params.delete('token');
  const qs = params.toString();
  return `${base}${qs ? `?${qs}` : ''}`;
}

function resolveDisplayUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  const clean = stripToken(rawUrl);
  if (clean.includes('/api/projects/gallery/media/')) {
    return withMediaAuth(clean);
  }
  return clean;
}

function extractGalleryPhotoId(rawUrl?: string | null, id?: string, source?: string): string | null {
  if (rawUrl) {
    const stripped = rawUrl.trim().split('?')[0].split('#')[0];
    let decoded = stripped;
    try {
      decoded = decodeURIComponent(stripped);
    } catch {
      decoded = stripped;
    }
    const m = decoded.match(/\/api\/projects\/gallery\/(?:media|product-image)\/([^/]+)/i);
    if (m?.[1]) return m[1];
  }
  if (source === 'gallery' && id) return id;
  return null;
}

export interface SpecImageTarget {
  specKey: string;
  label: string;
  current?: ESPSpecImageOverride | null;
}

interface SpecImagePickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productSlug: string;
  productName: string;
  defaultCategorySlug?: string;
  target: SpecImageTarget | null;
  currentOverride: ESPProductMediaOverride | null;
  onSaved: (next: ESPProductMediaOverride) => void;
}

export function SpecImagePickerDialog({
  open,
  onOpenChange,
  productSlug,
  productName,
  defaultCategorySlug,
  target,
  currentOverride,
  onSaved,
}: SpecImagePickerDialogProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';

  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [selected, setSelected] = useState<ESPSpecImageOverride | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingGallery, setDeletingGallery] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || !target) return;
    setSelected(target.current?.url ? { ...target.current } : null);
    setCropOpen(false);
    setDeleteConfirmOpen(false);
  }, [open, target]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    Promise.all([
      projectGalleryService.listCategories(false, 'product').catch(() => []),
      projectGalleryService
        .listPhotos({
          scope: 'product',
          category_id: selectedCategoryId !== 'all' ? selectedCategoryId : undefined,
          search: search.trim() || undefined,
          page: 1,
          page_size: 48,
        })
        .catch(() => ({ items: [], total: 0, page: 1, page_size: 48, has_more: false })),
    ])
      .then(([cats, res]) => {
        if (!active) return;
        setCategories(cats);
        setPhotos(res.items || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, selectedCategoryId, search, refreshTick]);

  const categoryOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: 'all', label: isFa ? 'همه دسته‌های گالری محصول' : 'All Product Gallery Categories' },
      ...categories.map((c) => ({
        value: c.id,
        label: isFa ? c.name_fa || c.name_en : c.name_en,
        searchTerms: [c.name_en, c.name_fa, c.slug],
      })),
    ],
    [categories, isFa],
  );

  const persistSpecImage = async (nextSpec: ESPSpecImageOverride) => {
    if (!target) return;
    setSaving(true);
    try {
      const nextSpecMap: Record<string, ESPSpecImageOverride> = {
        ...(currentOverride?.specImages ?? {}),
        [target.specKey]: {
          ...nextSpec,
          url: stripToken(nextSpec.url),
        },
      };
      const payload: ESPProductMediaOverride = {
        ...(currentOverride ?? {}),
        specImages: nextSpecMap,
      };
      const token = getAuthToken();
      const res = await fetchWithTimeout(
        `/api/products/${encodeURIComponent(productSlug)}/media`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        },
        25000,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { override: ESPProductMediaOverride };
      onSaved(json.override);
      emitSyncEvent('product-media', { entityId: productSlug, action: 'update' });
      toast.success(
        nextSpec.url
          ? isFa
            ? 'تصویر مشخصه فنی با موفقیت ذخیره شد'
            : 'Specification image saved'
          : isFa
            ? 'تصویر از این مشخصه فنی حذف شد'
            : 'Specification image removed',
      );
      onOpenChange(false);
    } catch {
      toast.error(isFa ? 'خطا در ذخیره تصویر مشخصه فنی' : 'Failed to save specification image');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !target) return;
    const file = Array.from(fileList).find((f) => f.type.startsWith('image/'));
    if (!file) {
      toast.error(isFa ? 'لطفاً یک فایل تصویری معتبر انتخاب کنید' : 'Please select a valid image file');
      return;
    }
    const targetCategoryId =
      selectedCategoryId !== 'all'
        ? selectedCategoryId
        : categories.find((c) => c.slug === defaultCategorySlug)?.id || categories[0]?.id;
    if (!targetCategoryId) {
      toast.error(isFa ? 'ابتدا یک دسته‌بندی گالری انتخاب کنید' : 'Select a gallery category first');
      return;
    }
    setUploading(true);
    try {
      const uploaded = await projectGalleryService.uploadPhotos({
        scope: 'product',
        category_id: targetCategoryId,
        title: `${productName} - ${target.label}`,
        files: [file],
      });
      const fresh = uploaded[0];
      if (fresh) {
        setSelected({
          id: fresh.id,
          url: stripToken(fresh.preview_url || fresh.original_url),
          alt: fresh.title || target.label,
          source: 'gallery',
          bgTone: fresh.bg_tone || null,
        });
        setRefreshTick((t) => t + 1);
        emitSyncEvent('gallery', { entityId: productSlug, action: 'create' });
        toast.success(
          isFa
            ? 'تصویر آپلود و انتخاب شد؛ برای ثبت نهایی ذخیره کنید'
            : 'Image uploaded & selected; click Save to apply',
        );
      }
    } catch {
      toast.error(isFa ? 'خطا در آپلود تصویر' : 'Failed to upload image');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleApplyCrop = async (editedFile: File) => {
    if (!selected || !target) return;
    const galleryPhotoId = extractGalleryPhotoId(selected.url, selected.id, selected.source);
    if (galleryPhotoId) {
      const updated = await projectGalleryService.replacePhoto(galleryPhotoId, editedFile);
      const nextUrl = `${stripToken(updated.preview_url || updated.original_url)}?v=${Date.now()}`;
      setSelected({
        ...selected,
        url: nextUrl,
      });
      setRefreshTick((t) => t + 1);
      emitSyncEvent('gallery', { entityId: productSlug, action: 'replace' });
      toast.success(
        isFa
          ? 'تصویر ویرایش و در گالری مرکزی جایگزین شد'
          : 'Image edited and replaced in Central Gallery',
      );
      return;
    }

    const targetCategoryId =
      selectedCategoryId !== 'all'
        ? selectedCategoryId
        : categories.find((c) => c.slug === defaultCategorySlug)?.id || categories[0]?.id;
    if (!targetCategoryId) {
      throw new Error(isFa ? 'ابتدا یک دسته‌بندی گالری انتخاب کنید' : 'Select a gallery category first');
    }
    const uploaded = await projectGalleryService.uploadPhotos({
      scope: 'product',
      category_id: targetCategoryId,
      title: `${productName} - ${target.label}`,
      files: [editedFile],
    });
    const fresh = uploaded[0];
    if (!fresh) throw new Error(isFa ? 'خطا در آپلود تصویر ویرایش‌شده' : 'Upload failed');
    setSelected({
      id: fresh.id,
      url: stripToken(fresh.preview_url || fresh.original_url),
      alt: target.label,
      source: 'gallery',
      bgTone: fresh.bg_tone || null,
    });
    setRefreshTick((t) => t + 1);
    emitSyncEvent('gallery', { entityId: productSlug, action: 'create' });
    toast.success(
      isFa
        ? 'نسخه ویرایش‌شده آپلود شد؛ برای ثبت نهایی ذخیره کنید'
        : 'Edited copy uploaded; click Save to apply',
    );
  };

  const selectedGalleryId = extractGalleryPhotoId(
    selected?.url,
    selected?.id,
    selected?.source,
  );

  const handleDeleteFromBoth = async () => {
    if (!selectedGalleryId || deletingGallery) return;
    setDeletingGallery(true);
    try {
      await projectGalleryService.deletePhoto(selectedGalleryId);
      setRefreshTick((t) => t + 1);
      emitSyncEvent('gallery', { entityId: productSlug, action: 'delete' });
      setDeleteConfirmOpen(false);
      await persistSpecImage({ url: '' });
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : isFa
            ? 'خطا در حذف تصویر از گالری مرکزی'
            : 'Failed to delete from Central Gallery',
      );
    } finally {
      setDeletingGallery(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex h-[86vh] w-[94vw] max-w-[960px] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[960px]">
          <DialogHeader className="border-b border-border/70 px-5 py-3.5 pe-12">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <ImageIcon className="size-4.5 text-primary" />
              <span className="truncate">
                {isFa
                  ? `تصویر مشخصه فنی — ${target?.label || ''}`
                  : `Specification Image — ${target?.label || ''}`}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {isFa
                ? 'از گالری مرکزی انتخاب کنید یا تصویر جدید آپلود/رها کنید. امکان کراپ و چرخش هم در دسترس است.'
                : 'Select from Central Gallery or upload/drop a new image. Crop, rotate, and delete options are included.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
            {/* Selected preview & controls */}
            <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/20 p-4 lg:col-span-4 lg:border-b-0 lg:border-e">
              <div
                className={cn(
                  'relative flex h-48 w-full items-center justify-center overflow-hidden rounded-xl border border-border/70 p-3',
                  selected?.url ? resolveImageBgClass(selected.bgTone, null) : 'bg-background',
                )}
              >
                {selected?.url ? (
                  <img
                    src={resolveDisplayUrl(selected.url)}
                    alt={selected.alt || target?.label || ''}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-muted-foreground/50">
                    <ImageIcon className="size-9" />
                    <span className="text-xs">{isFa ? 'بدون تصویر' : 'No image'}</span>
                  </div>
                )}
              </div>

              {selected?.url && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCropOpen(true)}
                    className="flex-1 gap-1.5 rounded-lg text-xs"
                  >
                    <Crop className="size-3.5 text-primary" />
                    <span>{isFa ? 'کراپ و چرخش' : 'Crop & Rotate'}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteConfirmOpen(true)}
                    className="gap-1.5 rounded-lg text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash className="size-3.5" />
                    <span>{isFa ? 'حذف' : 'Remove'}</span>
                  </Button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadFiles(e.target.files)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="gap-1.5 rounded-lg border-dashed text-xs"
              >
                {!uploading && <UploadSimple className="size-3.5 text-primary" />}
                <span>
                  {uploading
                    ? isFa
                      ? 'در حال آپلود...'
                      : 'Uploading...'
                    : isFa
                      ? 'آپلود تصویر جدید (یا Drag & Drop)'
                      : 'Upload New Image (or Drag & Drop)'}
                </span>
              </Button>
            </div>

            {/* Central Gallery Picker */}
            <div className="flex min-h-0 flex-col overflow-hidden lg:col-span-8">
              <div className="flex flex-col gap-2 border-b border-border/60 p-3 sm:flex-row sm:items-center">
                <div className="relative min-w-0 flex-1">
                  <MagnifyingGlass className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={isFa ? 'جستجو در گالری محصولات...' : 'Search Product Gallery...'}
                    className="h-8 rounded-lg ps-8 text-xs"
                  />
                </div>
                <div className="w-full shrink-0 sm:w-52">
                  <Combobox
                    size="sm"
                    options={categoryOptions}
                    value={selectedCategoryId}
                    onChange={setSelectedCategoryId}
                    placeholder={isFa ? 'دسته‌بندی گالری' : 'Gallery Category'}
                    triggerClassName="h-8 rounded-lg text-xs"
                  />
                </div>
              </div>

              <ScrollArea className="flex-1 p-3">
                {loading ? (
                  <div className="flex h-44 items-center justify-center text-xs text-muted-foreground">
                    {isFa ? 'در حال بارگذاری گالری...' : 'Loading gallery...'}
                  </div>
                ) : photos.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-10 text-center text-xs text-muted-foreground">
                    {isFa ? 'تصویری در این دسته یافت نشد.' : 'No images found in this category.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                    {photos.map((photo) => {
                      const cleanUrl = stripToken(photo.preview_url || photo.original_url);
                      const isPicked = Boolean(
                        selected && (selected.id === photo.id || stripToken(selected.url) === cleanUrl),
                      );
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() =>
                            setSelected({
                              id: photo.id,
                              url: cleanUrl,
                              alt: photo.title || photo.original_filename,
                              source: 'gallery',
                              bgTone: photo.bg_tone || null,
                            })
                          }
                          className={cn(
                            'group relative overflow-hidden rounded-xl border p-1.5 text-start transition-all',
                            isPicked
                              ? 'border-primary ring-2 ring-primary/25 bg-primary/5'
                              : 'border-border/70 bg-card hover:border-primary/50',
                          )}
                        >
                          <div
                            className={cn(
                              'flex h-20 w-full items-center justify-center overflow-hidden rounded-lg p-1',
                              resolveImageBgClass(photo.bg_tone, null),
                            )}
                          >
                            <img
                              src={withMediaAuth(photo.thumb_url || photo.preview_url)}
                              alt={photo.title || photo.original_filename}
                              loading="lazy"
                              className="h-full w-full object-contain"
                            />
                          </div>
                          <div className="mt-1 truncate text-[10px] font-medium text-foreground">
                            {photo.title || photo.original_filename}
                          </div>
                          {isPicked && (
                            <span className="absolute end-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                              <Check className="size-3" weight="bold" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          <DialogFooter className="mx-0 mb-0 flex items-center justify-end gap-2 border-t border-border/70 px-5 py-3.5">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              size="sm"
              loading={saving}
              disabled={!selected?.url}
              onClick={() => selected && persistSpecImage(selected)}
              className="gap-1.5"
            >
              {!saving && <Check className="size-3.5" />}
              <span>{saving ? (isFa ? 'در حال ذخیره...' : 'Saving...') : isFa ? 'ذخیره تصویر مشخصه' : 'Save Image'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation: spec only vs spec & gallery */}
      <Dialog
        open={deleteConfirmOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !deletingGallery) setDeleteConfirmOpen(false);
        }}
      >
        <DialogContent className="sm:max-w-md rounded-2xl p-0 gap-0 overflow-hidden">
          <DialogHeader className="border-b border-border/70 px-5 py-4">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <Trash className="size-4.5 text-destructive" />
              <span>{isFa ? 'حذف تصویر مشخصه فنی' : 'Remove Specification Image'}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {selectedGalleryId
                ? isFa
                  ? 'آیا می‌خواهید این تصویر فقط از این مشخصه فنی حذف شود یا از گالری مرکزی هم پاک گردد؟'
                  : 'Remove this image from this specification only, or delete it from the Central Gallery too?'
                : isFa
                  ? 'آیا از حذف این تصویر از مشخصه فنی مطمئن هستید؟'
                  : 'Remove this image from this specification?'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mx-0 mb-0 flex flex-col-reverse gap-2 border-t border-border/70 bg-muted/15 px-5 py-3.5 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              size="sm"
              disabled={deletingGallery}
              onClick={() => setDeleteConfirmOpen(false)}
            >
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={deletingGallery}
              onClick={() => {
                setDeleteConfirmOpen(false);
                persistSpecImage({ url: '' });
              }}
            >
              {isFa ? 'فقط از این مشخصه' : 'Specification Only'}
            </Button>
            {selectedGalleryId && (
              <Button
                variant="destructive"
                size="sm"
                loading={deletingGallery}
                onClick={handleDeleteFromBoth}
              >
                {isFa ? 'حذف از مشخصه و گالری' : 'Spec & Gallery'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ImageCropRotateDialog
        open={cropOpen}
        onOpenChange={setCropOpen}
        imageUrl={selected?.url ? resolveDisplayUrl(selected.url) : null}
        imageTitle={selected?.alt || target?.label || productName}
        onApply={handleApplyCrop}
      />
    </>
  );
}
