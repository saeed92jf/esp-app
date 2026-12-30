'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crop,
  Image as ImageIcon,
  MagnifyingGlass,
  Plus,
  Star,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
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
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { getAuthToken } from '@/lib/auth/token-storage';
import { emitSyncEvent } from '@/lib/realtime-sync';
import { projectGalleryService, withMediaAuth } from '@/modules/project-gallery/services/gallery.service';
import { ImageCropRotateDialog } from '@/modules/project-gallery/components/ImageCropRotateDialog';
import type {
  GalleryCategory,
  GalleryPhoto,
} from '@/modules/project-gallery/types/gallery.types';
import type { ESPProductMediaOverride } from '../types';

function stripTokenFromUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  const qIdx = trimmed.indexOf('?');
  if (qIdx === -1) return trimmed;
  const hashIdx = trimmed.indexOf('#');
  const base = trimmed.slice(0, qIdx);
  const query = hashIdx === -1 ? trimmed.slice(qIdx + 1) : trimmed.slice(qIdx + 1, hashIdx);
  const hash = hashIdx === -1 ? '' : trimmed.slice(hashIdx);
  const params = new URLSearchParams(query);
  params.delete('token');
  const nextQuery = params.toString();
  return `${base}${nextQuery ? `?${nextQuery}` : ''}${hash}`;
}

function resolveDisplayUrl(rawUrl: string): string {
  const clean = stripTokenFromUrl(rawUrl);
  if (clean.includes('/api/projects/gallery/media/')) {
    return withMediaAuth(clean);
  }
  return clean;
}

function normalizeGalleryKey(id?: string | null, url?: string | null): string {
  if (url) {
    const stripped = url.trim().split('?')[0].split('#')[0].toLowerCase();
    const m = stripped.match(/\/api\/projects\/gallery\/(?:media|product-image)\/([^/]+)/);
    if (m?.[1]) return `gallery:${m[1]}`;
    return stripped;
  }
  return id ? `id:${id}` : '';
}

function extractGalleryPhotoId(item: {
  id: string;
  url: string;
  source: 'gallery' | 'product';
}): string | null {
  const stripped = (item.url || '').trim().split('?')[0].split('#')[0];
  let decoded = stripped;
  try {
    decoded = decodeURIComponent(stripped);
  } catch {
    decoded = stripped;
  }
  const m = decoded.match(/\/api\/projects\/gallery\/(?:media|product-image)\/([^/]+)/i);
  if (m?.[1]) return m[1];
  if (item.source === 'gallery' && item.id) return item.id;
  return null;
}

interface ProductGalleryPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productSlug: string;
  productName: string;
  defaultCategorySlug?: string;
  initialOverride: ESPProductMediaOverride | null;
  defaultImages: Array<{ id: string; url: string; alt: string }>;
  initialCarouselItems?: Array<{ id: string; url: string; alt: string; source: 'gallery' | 'product' }>;
  onSaved: (next: ESPProductMediaOverride) => void;
}

/**
 * Connects directly to the central ESP Product Gallery (`scope="product"`).
 * Strictly isolated from project portfolio / factory / asset photos.
 * Removing an image from a product carousel ONLY detaches the association
 * and NEVER deletes the asset from the central gallery.
 */
export function ProductGalleryPickerDialog({
  open,
  onOpenChange,
  productSlug,
  productName,
  defaultCategorySlug,
  initialOverride,
  defaultImages,
  initialCarouselItems,
  onSaved,
}: ProductGalleryPickerDialogProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';

  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const appliedDefaultCatRef = useRef(false);
  const wasOpenRef = useRef(false);

  const [cardImageId, setCardImageId] = useState<string | null>(null);
  const [cardImageUrl, setCardImageUrl] = useState<string | null>(null);
  const [heroImageId, setHeroImageId] = useState<string | null>(null);
  const [heroImageUrl, setHeroImageUrl] = useState<string | null>(null);
  const [carousel, setCarousel] = useState<
    Array<{ id: string; url: string; alt: string; source: 'gallery' | 'product' }>
  >([]);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    url: string;
    alt: string;
    source: 'gallery' | 'product';
    galleryPhotoId: string | null;
  } | null>(null);
  const [deletingFromGallery, setDeletingFromGallery] = useState(false);
  const [editingItem, setEditingItem] = useState<{
    id: string;
    url: string;
    alt: string;
    source: 'gallery' | 'product';
  } | null>(null);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      appliedDefaultCatRef.current = false;
      dragDepthRef.current = 0;
      setIsDragOver(false);
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    const seedItems = (
      initialCarouselItems ??
      (initialOverride?.explicitCarousel
        ? initialOverride.carouselImages ?? []
        : initialOverride?.carouselImages?.length
          ? initialOverride.carouselImages
          : defaultImages.map((im) => ({
              id: im.id,
              url: im.url,
              alt: im.alt,
              source: 'product' as const,
            })))
    ).map((im) => ({
      ...im,
      url: stripTokenFromUrl(im.url),
    }));

    const initCardUrl = stripTokenFromUrl(initialOverride?.cardImageUrl ?? seedItems[0]?.url) || null;
    const initCardId = initialOverride?.cardImageId ?? seedItems[0]?.id ?? null;
    const initCardKey = normalizeGalleryKey(initCardId, initCardUrl);
    const orderedSeed = [...seedItems];
    if (initCardKey) {
      const idx = orderedSeed.findIndex(
        (it) => it.id === initCardId || normalizeGalleryKey(it.id, it.url) === initCardKey,
      );
      if (idx > 0) {
        const [cardItem] = orderedSeed.splice(idx, 1);
        orderedSeed.unshift(cardItem);
      }
    }
    const initHeroUrl = stripTokenFromUrl(initialOverride?.heroImageUrl ?? orderedSeed[0]?.url) || null;
    setCardImageId(initCardId);
    setCardImageUrl(initCardUrl);
    setHeroImageId(initialOverride?.heroImageId ?? orderedSeed[0]?.id ?? null);
    setHeroImageUrl(initHeroUrl);
    setCarousel(orderedSeed);
  }, [open, initialOverride, defaultImages, initialCarouselItems]);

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
          page_size: 60,
        })
        .catch(() => ({ items: [], total: 0, page: 1, page_size: 60, has_more: false })),
    ])
      .then(([cats, res]) => {
        if (!active) return;
        setCategories(cats);
        setPhotos(res.items || []);
        if (!appliedDefaultCatRef.current && defaultCategorySlug && cats.length > 0) {
          appliedDefaultCatRef.current = true;
          const match = cats.find(
            (c) => c.slug === defaultCategorySlug || c.id === defaultCategorySlug,
          );
          if (match && match.id !== selectedCategoryId) {
            setSelectedCategoryId(match.id);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, selectedCategoryId, search, refreshTick, defaultCategorySlug]);

  const categoryOptions = useMemo<ComboboxOption[]>(() => {
    return [
      { value: 'all', label: isFa ? 'همه دسته‌های گالری محصول' : 'All Product Gallery Categories' },
      ...categories.map((c) => ({
        value: c.id,
        label: isFa ? c.name_fa || c.name_en : c.name_en,
        searchTerms: [c.name_en, c.name_fa, c.slug],
      })),
    ];
  }, [categories, isFa]);

  const addFromGallery = (photo: GalleryPhoto) => {
    const cleanUrl = stripTokenFromUrl(photo.preview_url || photo.original_url);
    const key = normalizeGalleryKey(photo.id, cleanUrl);
    setCarousel((prev) => {
      if (prev.some((c) => c.id === photo.id || normalizeGalleryKey(c.id, c.url) === key)) {
        return prev;
      }
      return [
        ...prev,
        { id: photo.id, url: cleanUrl, alt: photo.title || photo.original_filename, source: 'gallery' },
      ];
    });
    setCardImageId((prev) => prev ?? photo.id);
    setCardImageUrl((prev) => prev ?? cleanUrl);
    setHeroImageId((prev) => prev ?? photo.id);
    setHeroImageUrl((prev) => prev ?? cleanUrl);
  };

  const removeFromCarousel = (id: string, url?: string) => {
    // Only detaches from this product's carousel — NEVER deletes from Product Gallery
    const removeKey = normalizeGalleryKey(id, url);
    const nextCarousel = carousel.filter(
      (item) => item.id !== id && (!removeKey || normalizeGalleryKey(item.id, item.url) !== removeKey),
    );
    setCarousel(nextCarousel);
    const cardKey = normalizeGalleryKey(cardImageId, cardImageUrl);
    if (cardImageId === id || (removeKey && cardKey === removeKey)) {
      const fallback = nextCarousel[0];
      setCardImageId(fallback?.id ?? null);
      setCardImageUrl(fallback?.url ?? null);
    }
    const heroKey = normalizeGalleryKey(heroImageId, heroImageUrl);
    if (heroImageId === id || (removeKey && heroKey === removeKey)) {
      const fallback = nextCarousel[0];
      setHeroImageId(fallback?.id ?? null);
      setHeroImageUrl(fallback?.url ?? null);
    }
  };

  const handleDeleteFromProductOnly = () => {
    if (!deleteTarget) return;
    removeFromCarousel(deleteTarget.id, deleteTarget.url);
    setDeleteTarget(null);
    toast.success(
      isFa
        ? 'تصویر فقط از این محصول جدا شد (در گالری مرکزی باقی ماند)'
        : 'Image removed from product only (kept in Central Gallery)',
    );
  };

  const handleDeleteFromProductAndGallery = async () => {
    if (!deleteTarget || !deleteTarget.galleryPhotoId || deletingFromGallery) return;
    setDeletingFromGallery(true);
    try {
      await projectGalleryService.deletePhoto(deleteTarget.galleryPhotoId);
      removeFromCarousel(deleteTarget.id, deleteTarget.url);
      setRefreshTick((t) => t + 1);
      emitSyncEvent('gallery', { entityId: productSlug, action: 'delete' });
      emitSyncEvent('product-media', { entityId: productSlug, action: 'update' });
      toast.success(
        isFa
          ? 'تصویر از محصول و گالری مرکزی حذف شد'
          : 'Image deleted from product and Central Gallery',
      );
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : isFa
            ? 'خطا در حذف تصویر از گالری مرکزی'
            : 'Failed to delete image from Central Gallery',
      );
    } finally {
      setDeletingFromGallery(false);
    }
  };

  const handleApplyImageEdit = async (editedFile: File) => {
    if (!editingItem) return;
    const galleryPhotoId = extractGalleryPhotoId(editingItem);
    const cacheBust = Date.now();

    if (galleryPhotoId) {
      const updated = await projectGalleryService.replacePhoto(galleryPhotoId, editedFile);
      const nextUrl = `${stripTokenFromUrl(updated.preview_url || updated.original_url)}?v=${cacheBust}`;
      const matchKey = normalizeGalleryKey(editingItem.id, editingItem.url);
      setCarousel((prev) =>
        prev.map((it) =>
          it.id === editingItem.id || (matchKey && normalizeGalleryKey(it.id, it.url) === matchKey)
            ? { ...it, url: nextUrl }
            : it,
        ),
      );
      if (cardImageId === editingItem.id || normalizeGalleryKey(cardImageId, cardImageUrl) === matchKey) {
        setCardImageUrl(nextUrl);
      }
      if (heroImageId === editingItem.id || normalizeGalleryKey(heroImageId, heroImageUrl) === matchKey) {
        setHeroImageUrl(nextUrl);
      }
      setRefreshTick((t) => t + 1);
      emitSyncEvent('gallery', { entityId: productSlug, action: 'replace' });
      emitSyncEvent('product-media', { entityId: productSlug, action: 'update' });
      toast.success(
        isFa
          ? 'تصویر ویرایش و در گالری مرکزی جایگزین شد'
          : 'Image edited and replaced in Central Gallery',
      );
      return;
    }

    // Non-gallery static image: upload edited copy into Product Gallery and swap it in carousel
    const targetCategoryId =
      selectedCategoryId !== 'all'
        ? selectedCategoryId
        : categories.find((c) => c.slug === defaultCategorySlug)?.id || categories[0]?.id;
    if (!targetCategoryId) {
      throw new Error(
        isFa ? 'ابتدا یک دسته‌بندی گالری انتخاب کنید' : 'Select a gallery category first',
      );
    }
    const uploaded = await projectGalleryService.uploadPhotos({
      scope: 'product',
      category_id: targetCategoryId,
      title: editingItem.alt || productName,
      files: [editedFile],
    });
    const fresh = uploaded[0];
    if (!fresh) {
      throw new Error(isFa ? 'خطا در آپلود نسخه ویرایش‌شده' : 'Failed to upload edited image');
    }
    const freshUrl = stripTokenFromUrl(fresh.preview_url || fresh.original_url);
    const oldKey = normalizeGalleryKey(editingItem.id, editingItem.url);
    setCarousel((prev) =>
      prev.map((it) =>
        it.id === editingItem.id || (oldKey && normalizeGalleryKey(it.id, it.url) === oldKey)
          ? { id: fresh.id, url: freshUrl, alt: editingItem.alt || fresh.title, source: 'gallery' as const }
          : it,
      ),
    );
    if (cardImageId === editingItem.id || normalizeGalleryKey(cardImageId, cardImageUrl) === oldKey) {
      setCardImageId(fresh.id);
      setCardImageUrl(freshUrl);
    }
    if (heroImageId === editingItem.id || normalizeGalleryKey(heroImageId, heroImageUrl) === oldKey) {
      setHeroImageId(fresh.id);
      setHeroImageUrl(freshUrl);
    }
    setRefreshTick((t) => t + 1);
    emitSyncEvent('gallery', { entityId: productSlug, action: 'create' });
    toast.success(
      isFa
        ? 'نسخه ویرایش‌شده در گالری آپلود شد؛ برای اعمال نهایی ذخیره کنید'
        : 'Edited copy uploaded to gallery; click Save to apply',
    );
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= carousel.length) return;
    setCarousel((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleDirectUpload = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    const allFiles = Array.from(fileList);
    const files = allFiles.filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      toast.error(
        isFa ? 'لطفاً فقط فایل تصویری انتخاب یا رها کنید' : 'Please select or drop image files only',
      );
      return;
    }
    const targetCategoryId =
      selectedCategoryId !== 'all'
        ? selectedCategoryId
        : categories.find((c) => c.slug === defaultCategorySlug)?.id ||
          categories[0]?.id;
    if (!targetCategoryId) {
      toast.error(
        isFa ? 'ابتدا یک دسته‌بندی گالری انتخاب کنید' : 'Select a gallery category first',
      );
      return;
    }
    setUploading(true);
    try {
      const uploaded = await projectGalleryService.uploadPhotos({
        scope: 'product',
        category_id: targetCategoryId,
        title: productName,
        files,
      });
      if (uploaded.length > 0) {
        const addedItems = uploaded.map((photo) => ({
          id: photo.id,
          url: stripTokenFromUrl(photo.preview_url || photo.original_url),
          alt: photo.title || photo.original_filename,
          source: 'gallery' as const,
        }));
        setCarousel((prev) => {
          const next = [...prev];
          const existingKeys = new Set(prev.map((c) => normalizeGalleryKey(c.id, c.url)));
          for (const item of addedItems) {
            const k = normalizeGalleryKey(item.id, item.url);
            if (!existingKeys.has(k)) {
              existingKeys.add(k);
              next.push(item);
            }
          }
          return next;
        });
        setCardImageId((prev) => prev ?? addedItems[0].id);
        setCardImageUrl((prev) => prev ?? addedItems[0].url);
        setHeroImageId((prev) => prev ?? addedItems[0].id);
        setHeroImageUrl((prev) => prev ?? addedItems[0].url);
        setRefreshTick((t) => t + 1);
        emitSyncEvent('gallery', { entityId: productSlug, action: 'create' });
        toast.success(
          isFa
            ? `${uploaded.length} تصویر در گالری آپلود و به لیست اضافه شد؛ برای اعمال نهایی ذخیره کنید`
            : `${uploaded.length} image(s) uploaded to gallery and staged; click Save to apply`,
        );
      }
    } catch {
      toast.error(
        isFa ? 'خطا در آپلود تصویر به گالری' : 'Failed to upload image to gallery',
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const hasDraggedFiles = (e: React.DragEvent) =>
    Array.from(e.dataTransfer?.types || []).includes('Files');

  const handleDragEnter = (e: React.DragEvent) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    if (uploading) return;
    handleDirectUpload(e.dataTransfer.files);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const orderedForSave = carousel.map((it) => ({
        ...it,
        url: stripTokenFromUrl(it.url),
      }));
      const saveCardKey = normalizeGalleryKey(cardImageId, cardImageUrl);
      if (saveCardKey) {
        const cIdx = orderedForSave.findIndex(
          (it) => it.id === cardImageId || normalizeGalleryKey(it.id, it.url) === saveCardKey,
        );
        if (cIdx > 0) {
          const [cardItem] = orderedForSave.splice(cIdx, 1);
          orderedForSave.unshift(cardItem);
        }
      }
      const payload: ESPProductMediaOverride = {
        cardImageId,
        cardImageUrl: stripTokenFromUrl(cardImageUrl) || null,
        heroImageId,
        heroImageUrl: stripTokenFromUrl(heroImageUrl) || null,
        carouselImages: orderedForSave,
        explicitCarousel: true,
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
      const json = (await res.json()) as {
        override: ESPProductMediaOverride;
        syncStatus?: 'synced' | 'partial' | 'skipped_no_auth';
      };
      onSaved(json.override);
      emitSyncEvent('product-media', { entityId: productSlug, action: 'update' });
      emitSyncEvent('gallery', { entityId: productSlug, action: 'update' });
      if (json.syncStatus === 'partial' || json.syncStatus === 'skipped_no_auth') {
        toast.warning(
          isFa
            ? 'تغییرات روی محصول ذخیره شد اما همگام‌سازی کامل با گالری مرکزی انجام نشد'
            : 'Saved on product, but central gallery sync was incomplete',
        );
      } else {
        toast.success(
          isFa
            ? 'تصاویر محصول با گالری مرکزی سینک و ذخیره شد'
            : 'Product gallery associations saved',
        );
      }
      onOpenChange(false);
    } catch {
      toast.error(isFa ? 'خطا در ذخیره تصاویر محصول' : 'Failed to save product images');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[90vh] w-[94vw] max-w-[1160px] flex-col gap-0 overflow-hidden p-0 sm:max-w-[1160px]">
        <DialogHeader className="border-b border-border/70 px-5 py-4">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <ImageIcon className="h-5 w-5 text-primary" />
            <span>
              {isFa
                ? `مدیریت تصاویر گالری — ${productName}`
                : `Manage Product Gallery — ${productName}`}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isFa
              ? 'فقط تصاویر دسته Products از گالری مرکزی نمایش داده می‌شوند. حذف عکس از اسلایدر محصول، فایل اصلی را از گالری مرکزی پاک نمی‌کند.'
              : 'Showing assets strictly isolated to the Products gallery scope. Removing an image from a carousel only detaches it and never deletes the gallery asset.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left: Current Product Carousel */}
          <div className="flex flex-col border-b border-border/70 bg-muted/20 lg:col-span-5 lg:border-b-0 lg:border-e">
            <div className="border-b border-border/60 px-4 py-2.5 text-xs font-semibold text-foreground">
              {isFa
                ? `اسلایدر فعلی محصول (${carousel.length})`
                : `Assigned Carousel (${carousel.length})`}
            </div>
            <ScrollArea className="flex-1 p-3">
              {carousel.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                  {isFa
                    ? 'هنوز عکسی انتخاب نشده است. از گالری سمت مقابل اضافه کنید.'
                    : 'No images assigned yet. Select photos from the Product Gallery.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {carousel.map((item, idx) => {
                    const itemKey = normalizeGalleryKey(item.id, item.url);
                    const isCard =
                      cardImageId === item.id ||
                      Boolean(itemKey && itemKey === normalizeGalleryKey(cardImageId, cardImageUrl));
                    const isHero =
                      heroImageId === item.id ||
                      Boolean(itemKey && itemKey === normalizeGalleryKey(heroImageId, heroImageUrl));
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-2.5 rounded-lg border border-border/70 bg-background p-2"
                      >
                        <img
                          src={resolveDisplayUrl(item.url)}
                          alt={item.alt}
                          className="h-14 w-14 shrink-0 rounded border border-border/60 bg-white object-contain p-0.5"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="truncate text-xs font-medium text-foreground">
                            {item.alt}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant={isCard ? 'default' : 'outline'}
                              onClick={() => {
                                setCardImageId(item.id);
                                setCardImageUrl(item.url);
                                // Card image is always included and placed first (#1) in the carousel.
                                setCarousel((prev) => {
                                  const idx = prev.findIndex((c) => c.id === item.id);
                                  if (idx <= 0) return prev;
                                  const copy = [...prev];
                                  const [picked] = copy.splice(idx, 1);
                                  copy.unshift(picked);
                                  return copy;
                                });
                              }}
                              className={cn(
                                'h-5 gap-1 px-1.5 text-[10px]',
                              )}
                            >
                              <Star className="h-2.5 w-2.5" weight={isCard ? 'fill' : 'regular'} />
                              {isFa ? (isCard ? 'کارت (#۱)' : 'کارت') : (isCard ? 'Card (#1)' : 'Card')}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant={isHero ? 'default' : 'outline'}
                              onClick={() => {
                                setHeroImageId(item.id);
                                setHeroImageUrl(item.url);
                              }}
                              className={cn(
                                'h-5 px-1.5 text-[10px]',
                                isHero && 'bg-slate-800 text-white hover:bg-slate-700',
                              )}
                            >
                              {isFa ? 'هیرو' : 'Hero'}
                            </Button>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            disabled={idx === 0}
                            onClick={() => moveItem(idx, -1)}
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            disabled={idx === carousel.length - 1}
                            onClick={() => moveItem(idx, 1)}
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-primary hover:bg-primary/10"
                            title={isFa ? 'کراپ، چرخش و ویرایش تصویر' : 'Crop, rotate & edit image'}
                            onClick={() => setEditingItem(item)}
                          >
                            <Crop className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:bg-destructive/10"
                            title={isFa ? 'حذف تصویر' : 'Remove image'}
                            onClick={() =>
                              setDeleteTarget({
                                ...item,
                                galleryPhotoId: extractGalleryPhotoId(item),
                              })
                            }
                          >
                            <Trash className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Right: Central Product Gallery Browser (scope="product" only) */}
          <div
            data-file-drop-zone="true"
            className="relative flex flex-col overflow-hidden lg:col-span-7"
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {isDragOver && (
              <div className="pointer-events-none absolute inset-3 z-30 flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-primary bg-primary/10 text-center backdrop-blur-sm animate-in fade-in duration-150">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary shadow-sm">
                  <UploadSimple className="h-6 w-6" weight="bold" />
                </div>
                <div className="space-y-0.5 px-4">
                  <p className="text-sm font-semibold text-foreground">
                    {isFa
                      ? 'تصاویر را اینجا رها کنید'
                      : 'Drop images here to upload'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isFa
                      ? 'به‌صورت مستقیم در گالری آپلود و به اسلایدر محصول اضافه می‌شود'
                      : 'Uploaded directly to the gallery and added to this product carousel'}
                  </p>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2 border-b border-border/60 p-3 sm:flex-row sm:items-center">
              <div className="relative flex-1 min-w-0">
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
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleDirectUpload(e.target.files)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="h-8 shrink-0 gap-1.5 whitespace-nowrap rounded-lg text-xs"
              >
                {!uploading && <UploadSimple className="h-3.5 w-3.5" />}
                <span>
                  {uploading
                    ? isFa ? 'در حال آپلود...' : 'Uploading...'
                    : isFa ? 'آپلود مستقیم' : 'Upload'}
                </span>
              </Button>
            </div>

            <ScrollArea className="flex-1 p-3">
              <div
                onClick={() => !uploading && fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className="mb-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 bg-primary/5 px-3 py-2.5 text-center text-xs text-muted-foreground transition-colors hover:border-primary hover:bg-primary/10 hover:text-foreground"
              >
                <UploadSimple className="h-4 w-4 shrink-0 text-primary" />
                <span>
                  {isFa
                    ? 'تصاویر را اینجا بکشید و رها کنید یا برای انتخاب کلیک کنید'
                    : 'Drag & drop images here, or click to upload'}
                </span>
              </div>
              {loading ? (
                <div className="flex h-48 items-center justify-center text-xs text-muted-foreground">
                  {isFa ? 'در حال بارگذاری گالری محصولات...' : 'Loading Product Gallery...'}
                </div>
              ) : photos.length === 0 ? (
                <div className="rounded-lg border border-dashed p-10 text-center text-xs text-muted-foreground">
                  {isFa
                    ? 'تصویری در این دسته گالری محصول یافت نشد.'
                    : 'No product images found in this gallery category.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                  {photos.map((photo) => {
                    const photoKey = normalizeGalleryKey(photo.id, photo.preview_url || photo.original_url);
                    const added = carousel.some(
                      (c) => c.id === photo.id || (photoKey && normalizeGalleryKey(c.id, c.url) === photoKey),
                    );
                    const thumb = withMediaAuth(photo.thumb_url || photo.preview_url);
                    return (
                      <div
                        key={photo.id}
                        className={cn(
                          'group relative overflow-hidden rounded-lg border bg-white p-1.5 transition-all dark:bg-zinc-900',
                          added ? 'border-primary ring-1 ring-primary/30' : 'border-border/70',
                        )}
                      >
                        <img
                          src={thumb}
                          alt={photo.title || photo.original_filename}
                          loading="lazy"
                          className="h-24 w-full object-contain"
                        />
                        <div className="mt-1 truncate text-[10px] font-medium text-foreground">
                          {photo.title || photo.original_filename}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={added ? 'secondary' : 'outline'}
                          onClick={() =>
                            added ? removeFromCarousel(photo.id, photo.preview_url || photo.original_url) : addFromGallery(photo)
                          }
                          className="mt-1 h-6 w-full gap-1 text-[10px]"
                        >
                          {added ? (
                            <>
                              <Check className="h-3 w-3 text-primary" />
                              {isFa ? 'انتخاب‌شده' : 'Added'}
                            </>
                          ) : (
                            <>
                              <Plus className="h-3 w-3" />
                              {isFa ? 'افزودن به محصول' : 'Add to Product'}
                            </>
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>

        <DialogFooter className="mx-0 mb-0 flex items-center justify-between border-t border-border/70 px-5 py-3.5">
          <Badge variant="outline" className="text-[11px]">
            {isFa ? 'متصل به گالری مرکزی (scope: product)' : 'Synced with Central Gallery (scope: product)'}
          </Badge>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              size="sm"
              loading={saving}
              onClick={handleSave}
              className="gap-1.5"
            >
              {saving
                ? isFa
                  ? 'در حال ذخیره...'
                  : 'Saving...'
                : isFa
                  ? 'ذخیره تغییرات گالری'
                  : 'Save Gallery Changes'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Delete Scope Confirmation Dialog */}
    <Dialog
      open={Boolean(deleteTarget)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !deletingFromGallery) setDeleteTarget(null);
      }}
    >
      <DialogContent className="sm:max-w-md rounded-2xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="border-b border-border/70 px-5 py-4">
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Trash className="size-4.5 text-destructive" />
            <span>{isFa ? 'حذف تصویر' : 'Remove Image'}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {deleteTarget?.galleryPhotoId
              ? isFa
                ? 'آیا می‌خواهید این تصویر فقط از این محصول جدا شود یا از گالری مرکزی هم حذف گردد؟'
                : 'Do you want to remove this image from this product only, or delete it from the Central Gallery too?'
              : isFa
                ? 'این تصویر یک فایل استاتیک محصول است. از اسلایدر این محصول حذف شود؟'
                : 'This is a static product image. Remove it from this product carousel?'}
          </DialogDescription>
        </DialogHeader>

        {deleteTarget && (
          <div className="flex items-center gap-3 px-5 py-4">
            <img
              src={resolveDisplayUrl(deleteTarget.url)}
              alt={deleteTarget.alt}
              className="h-16 w-16 shrink-0 rounded-lg border border-border/70 bg-white object-contain p-1 dark:bg-zinc-900"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="truncate text-sm font-semibold text-foreground">{deleteTarget.alt}</p>
              <p className="text-xs text-muted-foreground">
                {deleteTarget.galleryPhotoId
                  ? isFa
                    ? 'متصل به گالری مرکزی محصولات'
                    : 'Linked to Central Product Gallery'
                  : isFa
                    ? 'فایل داخلی محصول'
                    : 'Static product file'}
              </p>
            </div>
          </div>
        )}

        <DialogFooter className="mx-0 mb-0 flex flex-col-reverse gap-2 border-t border-border/70 bg-muted/15 px-5 py-3.5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={deletingFromGallery}
            onClick={() => setDeleteTarget(null)}
          >
            {isFa ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={deletingFromGallery}
            onClick={handleDeleteFromProductOnly}
          >
            {isFa ? 'فقط از این محصول' : 'Product Only'}
          </Button>
          {deleteTarget?.galleryPhotoId && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              loading={deletingFromGallery}
              onClick={handleDeleteFromProductAndGallery}
            >
              {deletingFromGallery
                ? isFa
                  ? 'در حال حذف...'
                  : 'Deleting...'
                : isFa
                  ? 'حذف از محصول و گالری'
                  : 'Product & Gallery'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Crop / Rotate / Adjust Dialog */}
    <ImageCropRotateDialog
      open={Boolean(editingItem)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setEditingItem(null);
      }}
      imageUrl={editingItem ? resolveDisplayUrl(editingItem.url) : null}
      imageTitle={editingItem?.alt || productName}
      onApply={handleApplyImageEdit}
    />
    </>
  );
}
