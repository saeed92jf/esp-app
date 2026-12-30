'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Icon } from '@/components/ui/icons';
import {
  CaretLeft,
  CaretRight,
  Cube,
  Images,
  MagnifyingGlassPlus,
  PencilSimple,
  Star,
  UploadSimple,
  VideoCamera,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAuth } from '@/modules/auth/hooks/use-auth';
import { Combobox } from '@/components/ui/combobox';
import { CopyCodeButton } from '@/components/ui/copy-code-button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DynamicToolModel3DViewer } from '@/modules/equipment/components/DynamicToolModel3DViewer';
import { ProductGalleryPickerDialog } from './ProductGalleryPickerDialog';
import { ProductMediaAssetDialog } from './ProductMediaAssetDialog';
import {
  SpecImagePickerDialog,
  type SpecImageTarget,
} from './SpecImagePickerDialog';
import { formatAssetSize, PRODUCT_ASSET_RULES } from '../utils/product-assets';
import { cn } from '@/lib/utils';
import { fetchWithTimeout } from '@/lib/fetch-with-timeout';
import { getAuthToken } from '@/lib/auth/token-storage';
import { emitSyncEvent, subscribeSyncEvent } from '@/lib/realtime-sync';
import { formatEspFileSize } from '../data/catalog';
import {
  getLifecycleSectionItemKeys,
  getProductLifecycleSections,
} from '../data/lifecycle-schema';
import { EspPdfPreviewDialog } from './EspPdfPreviewDialog';
import { IndustryBadgeList } from './IndustryBadgeList';
import { ProductLifecycleSectionPanel } from './ProductLifecycleSectionPanel';
import {
  GalleryImageLightbox,
  type SimpleLightboxSlide,
} from '@/modules/project-gallery/components/GalleryLightboxViewer';
import {
  detectSubjectTone,
  resolveImageBgClass,
  type SubjectTone,
} from '@/modules/project-gallery/utils/photo-metadata';
import type {
  ESPDocument,
  ESPProduct,
  ESPProductAssets,
  ESPProductCategory,
  ESPProductMediaOverride,
  ProductAssetKind,
  ProductLifecycleData,
} from '../types';

interface EspProductDetailViewProps {
  product: ESPProduct;
  category?: ESPProductCategory;
  documents: ESPDocument[];
  relatedProducts: ESPProduct[];
  initialMediaOverride: ESPProductMediaOverride | null;
  initialMediaMap?: Record<string, ESPProductMediaOverride>;
  initialAssets?: ESPProductAssets | null;
  initialLifecycleData?: ProductLifecycleData | null;
}

const BASE_ROUTE = '/esp-bank/product';

const DOC_TYPE_FA: Record<string, string> = {
  catalogue: 'کاتالوگ',
  datasheet: 'دیتاشیت',
  brochure: 'بروشور',
  certificate: 'گواهینامه',
};

export function EspProductDetailView({
  product,
  category,
  documents,
  relatedProducts,
  initialMediaOverride,
  initialMediaMap = {},
  initialAssets,
  initialLifecycleData,
}: EspProductDetailViewProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';
  const t = useTranslations('Products');
  const { user } = useAuth();
  const isAdmin = Boolean(
    user?.role &&
      ['admin', 'super_admin', 'superadmin', 'owner'].includes(
        user.role.toLowerCase(),
      ),
  );
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false);
  const [assetDialogKind, setAssetDialogKind] = useState<ProductAssetKind | null>(null);
  const [specImageTarget, setSpecImageTarget] = useState<SpecImageTarget | null>(null);
  const [mediaTab, setMediaTab] = useState<'photos' | 'model3d' | 'video'>('photos');
  const [assets, setAssets] = useState<ESPProductAssets>(
    initialAssets ?? { models3d: [], videos: [] },
  );
  const [active3DIdx, setActive3DIdx] = useState(0);
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);

  const [lifecycleData, setLifecycleData] = useState<ProductLifecycleData>(
    initialLifecycleData ?? { entries: {} },
  );
  const lifecycleSections = useMemo(
    () => getProductLifecycleSections(product),
    [product],
  );
  const [previewDoc, setPreviewDoc] = useState<ESPDocument | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedSpecVariants, setSelectedSpecVariants] = useState<Record<string, string>>({});
  const [lightboxState, setLightboxState] = useState<{
    slides: SimpleLightboxSlide[];
    index: number;
    syncCarousel: boolean;
  } | null>(null);
  const [toneMap, setToneMap] = useState<Record<string, SubjectTone>>({});
  const thumbStripRef = useRef<HTMLDivElement>(null);
  const thumbBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const relatedScrollRef = useRef<HTMLDivElement>(null);
  const relatedPausedRef = useRef(false);

  const slideRelated = (dir: 'prev' | 'next') => {
    const el = relatedScrollRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.75, 280);
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    if (dir === 'next') {
      if (isFa) {
        if (Math.abs(el.scrollLeft) >= maxScroll - 8) {
          el.scrollTo({ left: 0, behavior: 'smooth' });
          return;
        }
        el.scrollBy({ left: -step, behavior: 'smooth' });
      } else {
        if (el.scrollLeft >= maxScroll - 8) {
          el.scrollTo({ left: 0, behavior: 'smooth' });
          return;
        }
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    } else {
      if (isFa) {
        if (Math.abs(el.scrollLeft) <= 8) {
          el.scrollTo({ left: -maxScroll, behavior: 'smooth' });
          return;
        }
        el.scrollBy({ left: step, behavior: 'smooth' });
      } else {
        if (el.scrollLeft <= 8) {
          el.scrollTo({ left: maxScroll, behavior: 'smooth' });
          return;
        }
        el.scrollBy({ left: -step, behavior: 'smooth' });
      }
    }
  };

  useEffect(() => {
    if (relatedProducts.length <= 1) return;
    const timer = window.setInterval(() => {
      if (!relatedPausedRef.current) slideRelated('next');
    }, 3800);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [relatedProducts.length, isFa]);

  const [override, setOverride] = useState<ESPProductMediaOverride | null>(initialMediaOverride);
  const [mediaMap, setMediaMap] = useState<Record<string, ESPProductMediaOverride>>(initialMediaMap);

  useEffect(() => {
    setOverride(initialMediaOverride);
  }, [initialMediaOverride]);

  useEffect(() => {
    setMediaMap(initialMediaMap);
  }, [initialMediaMap]);

  useEffect(() => {
    let active = true;
    const refreshMediaMap = () => {
      fetch('/api/products/media', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data && typeof data === 'object') {
            setMediaMap(data as Record<string, ESPProductMediaOverride>);
          }
        })
        .catch(() => {});
    };

    refreshMediaMap();
    const unsub = subscribeSyncEvent(['product-media', 'catalog', 'gallery'], refreshMediaMap);
    const onPageShow = () => refreshMediaMap();
    const onFocus = () => refreshMediaMap();
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      unsub();
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    if (initialAssets) setAssets(initialAssets);
  }, [initialAssets]);

  useEffect(() => {
    if (assets.models3d.length === 0) setActive3DIdx(0);
    else if (active3DIdx >= assets.models3d.length) setActive3DIdx(assets.models3d.length - 1);
  }, [assets.models3d.length, active3DIdx]);

  useEffect(() => {
    if (assets.videos.length === 0) setActiveVideoIdx(0);
    else if (activeVideoIdx >= assets.videos.length) setActiveVideoIdx(assets.videos.length - 1);
  }, [assets.videos.length, activeVideoIdx]);

  useEffect(() => {
    return subscribeSyncEvent(
      ['product-media', 'catalog'],
      () => {
        fetch(`/api/products/${encodeURIComponent(product.slug)}/media`, {
          cache: 'no-store',
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data && typeof data === 'object' && 'override' in data) {
              setOverride((data as { override: ESPProductMediaOverride | null }).override ?? null);
            }
          })
          .catch(() => {});
        fetch(`/api/products/${encodeURIComponent(product.slug)}/assets`, {
          cache: 'no-store',
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data && typeof data === 'object' && 'assets' in data) {
              setAssets((data as { assets: ESPProductAssets }).assets);
            }
          })
          .catch(() => {});
      },
      { ignoreSelf: true },
    );
  }, [product.slug]);

  const defaultImages = useMemo(() => {
    const out: Array<{ id: string; url: string; alt: string }> = [];
    const seen = new Set<string>();
    const push = (id: string, url: string | undefined | null, alt: string) => {
      const clean = (url || '').trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      out.push({ id, url: clean, alt: alt || product.name.en });
    };
    product.images.forEach((im) => push(im.id, im.src, im.alt || product.name.en));
    product.specifications.forEach((spec, idx) => {
      if (spec.image) {
        push(
          `${product.slug}-spec-${idx}`,
          spec.image,
          isFa && spec.labelFa ? spec.labelFa : spec.label,
        );
      }
    });
    return out;
  }, [product.images, product.specifications, product.name.en, product.slug, isFa]);

  const normalizeMediaKey = (raw?: string | null) => {
    if (!raw) return '';
    const stripped = raw.trim().split('?')[0].split('#')[0];
    let decoded = stripped;
    try {
      decoded = decodeURIComponent(stripped);
    } catch {
      decoded = stripped;
    }
    const lower = decoded.toLowerCase();
    const galleryMatch = lower.match(
      /\/api\/projects\/gallery\/(?:media|product-image)\/([^/]+)/,
    );
    if (galleryMatch?.[1]) return `gallery:${galleryMatch[1]}`;
    return lower;
  };

  const carouselItems = useMemo(() => {
    const out: Array<{ id: string; url: string; alt: string; source: 'gallery' | 'product'; bgTone?: string | null }> = [];
    const seen = new Set<string>();
    const push = (item: { id: string; url: string; alt: string; source: 'gallery' | 'product'; bgTone?: string | null }) => {
      const key = normalizeMediaKey(item.url);
      if (!key || seen.has(key)) return;
      seen.add(key);
      out.push(item);
    };
    if (override?.explicitCarousel) {
      (override.carouselImages ?? []).forEach(push);
    } else {
      if (override?.carouselImages && override.carouselImages.length > 0) {
        override.carouselImages.forEach(push);
      }
      defaultImages.forEach((im) => push({ ...im, source: 'product' as const }));
    }

    // Invariant: card cover image MUST always appear in the carousel and sit at index 0.
    const preferredCardUrl = override?.cardImageUrl || product.cardImage;
    const preferredCardKey = normalizeMediaKey(preferredCardUrl);
    if (preferredCardKey) {
      const cardIdx = out.findIndex((it) => normalizeMediaKey(it.url) === preferredCardKey);
      if (cardIdx > 0) {
        const [cardItem] = out.splice(cardIdx, 1);
        out.unshift(cardItem);
      } else if (cardIdx === -1 && preferredCardUrl) {
        out.unshift({
          id: override?.cardImageId || `${product.slug}-card`,
          url: preferredCardUrl,
          alt: product.name.en,
          source: preferredCardUrl.includes('/api/projects/gallery/') ? 'gallery' : 'product',
          bgTone: override?.cardBgTone ?? null,
        });
      }
    }
    return out;
  }, [override, defaultImages, product.cardImage, product.slug, product.name.en]);

  useEffect(() => {
    if (carouselItems.length === 0) {
      setActiveIdx(0);
    } else if (activeIdx >= carouselItems.length) {
      setActiveIdx(carouselItems.length - 1);
    }
  }, [carouselItems.length, activeIdx]);

  const activeCarouselItem = carouselItems[activeIdx] || carouselItems[0] || null;
  const activeCardKey = normalizeMediaKey(override?.cardImageUrl || product.cardImage || carouselItems[0]?.url);
  const isCurrentSlideCardImage = Boolean(
    activeCarouselItem && normalizeMediaKey(activeCarouselItem.url) === activeCardKey,
  );
  const [settingCardImage, setSettingCardImage] = useState(false);

  const handleSetCurrentAsCardImage = async () => {
    if (!activeCarouselItem || settingCardImage) return;
    setSettingCardImage(true);
    try {
      const cleanUrl = (raw?: string | null) => {
        if (!raw) return null;
        const qIdx = raw.indexOf('?');
        if (qIdx === -1) return raw;
        const base = raw.slice(0, qIdx);
        const params = new URLSearchParams(raw.slice(qIdx + 1));
        params.delete('token');
        const nextQuery = params.toString();
        return `${base}${nextQuery ? `?${nextQuery}` : ''}`;
      };
      const selectedKey = normalizeMediaKey(activeCarouselItem.url);
      const baseList = override?.explicitCarousel
        ? (override.carouselImages ?? carouselItems)
        : carouselItems;
      const reordered = [
        activeCarouselItem,
        ...baseList.filter(
          (it) => it.id !== activeCarouselItem.id && normalizeMediaKey(it.url) !== selectedKey,
        ),
      ];
      const nextPayload: ESPProductMediaOverride = {
        cardImageId: activeCarouselItem.id,
        cardImageUrl: cleanUrl(activeCarouselItem.url),
        heroImageId: activeCarouselItem.id,
        heroImageUrl: cleanUrl(activeCarouselItem.url),
        carouselImages: reordered.map((it) => ({
          ...it,
          url: cleanUrl(it.url) || it.url,
        })),
        explicitCarousel: Boolean(override?.explicitCarousel),
      };
      const token = getAuthToken();
      const res = await fetchWithTimeout(
        `/api/products/${encodeURIComponent(product.slug)}/media`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(nextPayload),
        },
        25000,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        override: ESPProductMediaOverride;
        syncStatus?: 'synced' | 'partial' | 'skipped_no_auth';
      };
      setOverride(json.override);
      setActiveIdx(0);
      emitSyncEvent('product-media', { entityId: product.slug, action: 'update' });
      emitSyncEvent('gallery', { entityId: product.slug, action: 'update' });
      if (json.syncStatus === 'partial' || json.syncStatus === 'skipped_no_auth') {
        toast.warning(
          isFa
            ? 'عکس روی کارت ذخیره شد اما همگام‌سازی کامل با گالری مرکزی انجام نشد'
            : 'Card image saved, but central gallery sync was incomplete',
        );
      } else {
        toast.success(
          isFa
            ? 'این تصویر به‌عنوان عکس روی کارت تنظیم شد'
            : 'Set as card cover image',
        );
      }
    } catch {
      toast.error(
        isFa ? 'خطا در ثبت عکس روی کارت' : 'Failed to update card cover image',
      );
    } finally {
      setSettingCardImage(false);
    }
  };

  const goToSlide = (nextIdx: number) => {
    if (carouselItems.length === 0) return;
    const wrapped = (nextIdx + carouselItems.length) % carouselItems.length;
    setActiveIdx(wrapped);
    const btn = thumbBtnRefs.current[wrapped];
    if (btn) {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const scrollThumbStrip = (dir: 'prev' | 'next') => {
    const el = thumbStripRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.7, 220);
    el.scrollBy({
      left: dir === 'next' ? (isFa ? -step : step) : (isFa ? step : -step),
      behavior: 'smooth',
    });
  };

  const localizedName = isFa && product.name.fa ? product.name.fa : product.name.en;
  const localizedDescription =
    isFa && product.description.fa
      ? product.description.fa
      : product.description.en;
  const localizedFeatures =
    isFa && product.featuresFa && product.featuresFa.length > 0
      ? product.featuresFa
      : product.features;
  const localizedApplications =
    isFa && product.applicationsFa && product.applicationsFa.length > 0
      ? product.applicationsFa
      : product.applications;

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className={cn(
        'mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 animate-in fade-in duration-150',
        isFa ? 'text-right' : 'text-left',
      )}
    >
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link href={BASE_ROUTE} className="hover:text-primary">
          {t('detail.breadcrumbProducts')}
        </Link>
        <span>/</span>
        {category && (
          <>
            <Link
              href={`${BASE_ROUTE}?category=${encodeURIComponent(category.slug)}`}
              className="hover:text-primary"
            >
              {isFa ? category.nameFa : category.nameEn}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="font-medium text-foreground">{localizedName}</span>
      </nav>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Media Showcase: Photos / 3D / Video */}
        <div className="space-y-2.5 lg:col-span-5">
          {/* Media Mode Tabs */}
          {(isAdmin || assets.models3d.length > 0 || assets.videos.length > 0) && (
            <div className="flex items-center gap-1 rounded-xl border border-border/60 bg-muted/40 p-1">
              <Button
                type="button"
                size="sm"
                variant={mediaTab === 'photos' ? 'default' : 'ghost'}
                onClick={() => setMediaTab('photos')}
                className={cn(
                  'h-7 flex-1 gap-1.5 rounded-lg text-xs font-medium',
                  mediaTab !== 'photos' && 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Images className="h-3.5 w-3.5" />
                <span>{isFa ? 'تصاویر' : 'Photos'}</span>
                {carouselItems.length > 0 && (
                  <span dir="ltr" className="font-mono text-[10px] opacity-80 tabular-nums">
                    {carouselItems.length}
                  </span>
                )}
              </Button>
              {(isAdmin || assets.models3d.length > 0) && (
                <Button
                  type="button"
                  size="sm"
                  variant={mediaTab === 'model3d' ? 'default' : 'ghost'}
                  onClick={() => setMediaTab('model3d')}
                  className={cn(
                    'h-7 flex-1 gap-1.5 rounded-lg text-xs font-medium',
                    mediaTab !== 'model3d' && 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Cube className="h-3.5 w-3.5" />
                  <span>{isFa ? 'سه‌بعدی' : '3D'}</span>
                  {assets.models3d.length > 0 && (
                    <span dir="ltr" className="font-mono text-[10px] opacity-80 tabular-nums">
                      {assets.models3d.length}
                    </span>
                  )}
                </Button>
              )}
              {(isAdmin || assets.videos.length > 0) && (
                <Button
                  type="button"
                  size="sm"
                  variant={mediaTab === 'video' ? 'default' : 'ghost'}
                  onClick={() => setMediaTab('video')}
                  className={cn(
                    'h-7 flex-1 gap-1.5 rounded-lg text-xs font-medium',
                    mediaTab !== 'video' && 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <VideoCamera className="h-3.5 w-3.5" />
                  <span>{isFa ? 'ویدیو' : 'Video'}</span>
                  {assets.videos.length > 0 && (
                    <span dir="ltr" className="font-mono text-[10px] opacity-80 tabular-nums">
                      {assets.videos.length}
                    </span>
                  )}
                </Button>
              )}
            </div>
          )}

          {/* PHOTOS TAB */}
          {mediaTab === 'photos' && (
            <>
              <div
                className={cn(
                  'group relative h-80 overflow-hidden rounded-xl border border-border/70 transition-colors duration-200 sm:h-96',
                  resolveImageBgClass(
                    activeCarouselItem?.bgTone ?? (isCurrentSlideCardImage ? override?.cardBgTone : null),
                    activeCarouselItem?.url ? toneMap[activeCarouselItem.url] : null,
                  ),
                )}
              >
                {carouselItems.length > 0 ? (
                  <div
                    className="flex h-full w-full transition-transform duration-500 ease-out will-change-transform"
                    style={{
                      transform: `translateX(${isFa ? activeIdx * 100 : -activeIdx * 100}%)`,
                    }}
                  >
                    {carouselItems.map((item, idx) => (
                      <div
                        key={`${item.id || item.url}-${idx}`}
                        className="flex h-full w-full shrink-0 cursor-zoom-in items-center justify-center px-5 pb-14 pt-6"
                        onClick={() =>
                          setLightboxState({
                            slides: carouselItems.map((it) => ({
                              src: it.url,
                              alt: it.alt || localizedName,
                              title: it.alt || localizedName,
                              description: product.code ? `${localizedName} • ${product.code}` : localizedName,
                            })),
                            index: idx,
                            syncCarousel: true,
                          })
                        }
                      >
                        <img
                          src={item.url}
                          alt={item.alt || localizedName}
                          onLoad={(e) => {
                            if (item.bgTone) return;
                            const detected = detectSubjectTone(e.currentTarget, {
                              requireTransparency: true,
                            });
                            if (!detected) return;
                            setToneMap((prev) =>
                              prev[item.url] === detected ? prev : { ...prev, [item.url]: detected },
                            );
                          }}
                          className="h-full w-full object-contain select-none"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground/40">
                    <Icon name="Inventory" className="h-12 w-12" />
                    <span className="font-mono text-xs">{product.code}</span>
                  </div>
                )}

                {isAdmin && activeCarouselItem && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={settingCardImage}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetCurrentAsCardImage();
                    }}
                    title={
                      isCurrentSlideCardImage
                        ? isFa ? 'عکس فعلی روی کارت محصول' : 'Current card cover image'
                        : isFa ? 'انتخاب این تصویر به‌عنوان عکس روی کارت' : 'Set this image as card cover'
                    }
                    className={cn(
                      'absolute end-2.5 top-2.5 z-10 h-7 gap-1.5 rounded-full border px-2.5 text-[11px] font-medium shadow-sm backdrop-blur-sm transition-all',
                      isCurrentSlideCardImage
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-300'
                        : 'border-border/70 bg-background/85 text-foreground/80 hover:border-amber-500/50 hover:bg-background hover:text-amber-600 dark:hover:text-amber-300',
                    )}
                  >
                    {!settingCardImage && (
                      <Star
                        className={cn('h-3.5 w-3.5', isCurrentSlideCardImage && 'text-amber-500')}
                        weight={isCurrentSlideCardImage ? 'fill' : 'regular'}
                      />
                    )}
                    <span>
                      {isCurrentSlideCardImage
                        ? isFa ? 'روی کارت' : 'Card Cover'
                        : isFa ? 'تنظیم روی کارت' : 'Set as Card'}
                    </span>
                  </Button>
                )}

                {carouselItems.length > 1 && (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={isFa ? 'تصویر قبلی' : 'Previous image'}
                      onClick={() => goToSlide(activeIdx - 1)}
                      className="absolute start-2.5 top-1/2 z-10 h-8 w-8 -translate-y-1/2 rounded-full border border-border/60 bg-background/85 shadow-sm backdrop-blur-sm hover:bg-background"
                    >
                      {isFa ? <CaretRight className="h-4 w-4" /> : <CaretLeft className="h-4 w-4" />}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={isFa ? 'تصویر بعدی' : 'Next image'}
                      onClick={() => goToSlide(activeIdx + 1)}
                      className="absolute end-2.5 top-1/2 z-10 h-8 w-8 -translate-y-1/2 rounded-full border border-border/60 bg-background/85 shadow-sm backdrop-blur-sm hover:bg-background"
                    >
                      {isFa ? <CaretLeft className="h-4 w-4" /> : <CaretRight className="h-4 w-4" />}
                    </Button>
                  </>
                )}

                {/* Sleek in-box bottom caption bar + hover-reveal Edit icon */}
                {(activeCarouselItem || isAdmin) && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-2 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent px-3 pb-2.5 pt-10">
                    {activeCarouselItem ? (
                      <div className="pointer-events-auto flex max-w-[82%] min-w-0 items-center gap-2 rounded-full border border-white/15 bg-slate-950/55 px-3 py-1.5 text-white shadow-lg backdrop-blur-md">
                        <span className="min-w-0 truncate text-xs font-semibold tracking-tight">
                          {activeCarouselItem.alt || localizedName}
                        </span>
                        {carouselItems.length > 1 && (
                          <span
                            dir="ltr"
                            className="shrink-0 rounded-full bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90 tabular-nums"
                          >
                            {activeIdx + 1}/{carouselItems.length}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div />
                    )}

                    {isAdmin && (
                      <Button
                        type="button"
                        size="icon"
                        variant="secondary"
                        aria-label={isFa ? 'مدیریت تصاویر' : 'Manage Images'}
                        title={isFa ? 'مدیریت تصاویر' : 'Manage Images'}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMediaDialogOpen(true);
                        }}
                        className={cn(
                          'pointer-events-auto h-8 w-8 shrink-0 rounded-full border border-white/25 bg-slate-950/65 text-white shadow-lg backdrop-blur-md transition-all duration-150 hover:border-primary hover:bg-primary hover:text-primary-foreground',
                          activeCarouselItem
                            ? 'opacity-100 sm:opacity-0 sm:scale-95 sm:group-hover:opacity-100 sm:group-hover:scale-100 focus-visible:opacity-100 focus-visible:scale-100'
                            : 'opacity-100',
                        )}
                      >
                        <PencilSimple className="h-3.5 w-3.5" weight="bold" />
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {carouselItems.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={isFa ? 'اسکرول به قبل' : 'Scroll thumbnails left'}
                    onClick={() => scrollThumbStrip('prev')}
                    className="h-14 w-7 shrink-0 rounded-md p-0"
                  >
                    {isFa ? <CaretRight className="h-3.5 w-3.5" /> : <CaretLeft className="h-3.5 w-3.5" />}
                  </Button>
                  <div
                    ref={thumbStripRef}
                    className="flex min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-x-auto scroll-smooth py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {carouselItems.map((im, idx) => (
                      <Button
                        key={`${im.id}-${idx}`}
                        ref={(el) => {
                          thumbBtnRefs.current[idx] = el;
                        }}
                        type="button"
                        variant="outline"
                        title={im.alt}
                        onClick={() => goToSlide(idx)}
                        className={cn(
                          'h-14 w-14 shrink-0 overflow-hidden rounded-md p-1 transition-all',
                          resolveImageBgClass(im.bgTone, toneMap[im.url]),
                          idx === activeIdx
                            ? 'border-primary ring-2 ring-primary/25'
                            : 'border-border/70 opacity-75 hover:opacity-100',
                        )}
                      >
                        <img
                          src={im.url}
                          alt={im.alt}
                          onLoad={(e) => {
                            if (im.bgTone) return;
                            const detected = detectSubjectTone(e.currentTarget, {
                              requireTransparency: true,
                            });
                            if (!detected) return;
                            setToneMap((prev) =>
                              prev[im.url] === detected ? prev : { ...prev, [im.url]: detected },
                            );
                          }}
                          className="h-full w-full object-contain"
                        />
                      </Button>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={isFa ? 'اسکرول به بعد' : 'Scroll thumbnails right'}
                    onClick={() => scrollThumbStrip('next')}
                    className="h-14 w-7 shrink-0 rounded-md p-0"
                  >
                    {isFa ? <CaretLeft className="h-3.5 w-3.5" /> : <CaretRight className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              )}
            </>
          )}

          {/* 3D TAB */}
          {mediaTab === 'model3d' && (() => {
            const activeModel = assets.models3d[active3DIdx] || assets.models3d[0] || null;
            return (
              <div className="space-y-2.5 animate-in fade-in duration-150">
                <div className="group relative flex h-80 flex-col overflow-hidden rounded-xl border border-border/70 bg-muted/20 sm:h-96">
                  {activeModel ? (
                    <>
                      <div className="relative min-h-0 flex-1">
                        <DynamicToolModel3DViewer
                          url={activeModel.url}
                          isFa={isFa}
                          className="h-full w-full rounded-none border-0"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-slate-950/90 px-3 py-2 text-white">
                        <div className="flex min-w-0 items-center gap-2">
                          <Cube className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                          <span className="truncate text-xs font-semibold">
                            {activeModel.title}
                          </span>
                          <span dir="ltr" className="shrink-0 font-mono text-[10px] text-white/70 tabular-nums">
                            {formatAssetSize(activeModel.sizeBytes)}
                          </span>
                        </div>
                        {isAdmin && (
                          <Button
                            type="button"
                            size="icon"
                            variant="secondary"
                            aria-label={isFa ? 'مدیریت مدل‌های سه‌بعدی' : 'Manage 3D Models'}
                            title={isFa ? 'مدیریت مدل‌های سه‌بعدی' : 'Manage 3D Models'}
                            onClick={() => setAssetDialogKind('model3d')}
                            className="h-7 w-7 shrink-0 rounded-full border border-white/20 bg-white/10 text-white opacity-100 transition-all hover:border-primary hover:bg-primary sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                          >
                            <PencilSimple className="h-3.5 w-3.5" weight="bold" />
                          </Button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                      <Cube className="h-10 w-10 text-muted-foreground/45" />
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-foreground">
                          {isFa ? 'مدل سه‌بعدی ثبت نشده است' : 'No 3D Model Uploaded'}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {isFa
                            ? PRODUCT_ASSET_RULES.model3d.maxLabelFa
                            : PRODUCT_ASSET_RULES.model3d.maxLabelEn}
                        </p>
                      </div>
                      {isAdmin && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setAssetDialogKind('model3d')}
                          className="gap-1.5"
                        >
                          <UploadSimple className="h-3.5 w-3.5" />
                          <span>{isFa ? 'آپلود مدل سه‌بعدی' : 'Upload 3D Model'}</span>
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {assets.models3d.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {assets.models3d.map((m, idx) => (
                      <Button
                        key={m.id}
                        type="button"
                        size="sm"
                        variant={idx === active3DIdx ? 'default' : 'outline'}
                        onClick={() => setActive3DIdx(idx)}
                        className="h-7 gap-1.5 rounded-lg text-[11px]"
                      >
                        <Cube className="h-3 w-3" />
                        <span className="max-w-[160px] truncate">{m.title}</span>
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* VIDEO TAB */}
          {mediaTab === 'video' && (() => {
            const activeVideo = assets.videos[activeVideoIdx] || assets.videos[0] || null;
            return (
              <div className="space-y-2.5 animate-in fade-in duration-150">
                <div className="group relative h-80 overflow-hidden rounded-xl border border-border/70 bg-black sm:h-96">
                  {activeVideo ? (
                    <>
                      <video
                        key={activeVideo.id}
                        src={activeVideo.url}
                        controls
                        playsInline
                        preload="metadata"
                        className="h-full w-full bg-black object-contain"
                      />
                      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 bg-gradient-to-b from-slate-950/75 via-slate-950/25 to-transparent px-3 pb-6 pt-2.5">
                        <div className="flex max-w-[82%] min-w-0 items-center gap-2 rounded-full border border-white/15 bg-slate-950/60 px-3 py-1 text-white backdrop-blur-md">
                          <VideoCamera className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                          <span className="truncate text-xs font-semibold">{activeVideo.title}</span>
                          <span dir="ltr" className="shrink-0 font-mono text-[10px] text-white/75 tabular-nums">
                            {formatAssetSize(activeVideo.sizeBytes)}
                          </span>
                        </div>
                        {isAdmin && (
                          <Button
                            type="button"
                            size="icon"
                            variant="secondary"
                            aria-label={isFa ? 'مدیریت ویدیوها' : 'Manage Videos'}
                            title={isFa ? 'مدیریت ویدیوها' : 'Manage Videos'}
                            onClick={() => setAssetDialogKind('video')}
                            className="pointer-events-auto h-8 w-8 shrink-0 rounded-full border border-white/25 bg-slate-950/65 text-white shadow-lg backdrop-blur-md opacity-100 transition-all duration-150 hover:border-primary hover:bg-primary hover:text-primary-foreground sm:opacity-0 sm:scale-95 sm:group-hover:opacity-100 sm:group-hover:scale-100 focus-visible:opacity-100 focus-visible:scale-100"
                          >
                            <PencilSimple className="h-3.5 w-3.5" weight="bold" />
                          </Button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 bg-muted/20 p-6 text-center">
                      <VideoCamera className="h-10 w-10 text-muted-foreground/45" />
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-foreground">
                          {isFa ? 'ویدیویی ثبت نشده است' : 'No Video Uploaded'}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {isFa
                            ? PRODUCT_ASSET_RULES.video.maxLabelFa
                            : PRODUCT_ASSET_RULES.video.maxLabelEn}
                        </p>
                      </div>
                      {isAdmin && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setAssetDialogKind('video')}
                          className="gap-1.5"
                        >
                          <UploadSimple className="h-3.5 w-3.5" />
                          <span>{isFa ? 'آپلود ویدیو' : 'Upload Video'}</span>
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {assets.videos.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {assets.videos.map((v, idx) => (
                      <Button
                        key={v.id}
                        type="button"
                        size="sm"
                        variant={idx === activeVideoIdx ? 'default' : 'outline'}
                        onClick={() => setActiveVideoIdx(idx)}
                        className="h-7 gap-1.5 rounded-lg text-[11px]"
                      >
                        <VideoCamera className="h-3 w-3" />
                        <span className="max-w-[160px] truncate">{v.title}</span>
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Info & Documents */}
        <div className="space-y-5 lg:col-span-7">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1">
                <Link
                  href={`/engineering/esp-coding/decoding?code=${encodeURIComponent(product.code)}`}
                  title={isFa ? 'رمزگشایی در سیستم کدگذاری ESP' : 'Decode in ESP Coding'}
                >
                  <Badge
                    dir="ltr"
                    className="cursor-pointer rounded-sm font-mono text-xs transition-opacity hover:opacity-85"
                  >
                    {product.code}
                  </Badge>
                </Link>
                <CopyCodeButton code={product.code} className="h-6 w-6" />
              </div>
              {category && (
                <Badge variant="outline" className="rounded-sm text-xs">
                  {isFa ? category.nameFa : category.nameEn}
                </Badge>
              )}
              {product.generation && (
                <Badge
                  dir="ltr"
                  variant="outline"
                  className={cn(
                    'rounded-sm text-xs font-semibold',
                    product.generation === '4th'
                      ? 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      : product.generation === '3rd'
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : product.generation === '2nd'
                          ? 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                          : 'border-slate-500/35 bg-slate-500/10 text-slate-600 dark:text-slate-300',
                  )}
                >
                  {product.generation} Generation
                </Badge>
              )}
              {product.espCoding && (
                <Link
                  href={`/engineering/esp-coding/decoding?code=${encodeURIComponent(product.espCoding.baseCode)}`}
                  className="inline-flex"
                >
                  <Badge
                    dir="ltr"
                    variant="secondary"
                    className="cursor-pointer rounded-sm text-[11px] font-normal hover:bg-secondary/80"
                  >
                    {product.espCoding.productionCategory} /{' '}
                    {product.espCoding.internalProduct} /{' '}
                    {product.espCoding.productType}
                  </Badge>
                </Link>
              )}
              {(product.fieldIds || []).map((fid) => (
                <Badge key={fid} variant="secondary" className="rounded-sm text-[11px]">
                  {fid.replace(/-/g, ' ')}
                </Badge>
              ))}
            </div>
            <div className="space-y-1">
              <h1 className="text-start text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {localizedName}
              </h1>
              {product.subtitle && (
                <p className="text-start text-sm font-medium text-muted-foreground">
                  {isFa && product.subtitle.fa ? product.subtitle.fa : product.subtitle.en}
                </p>
              )}
              {product.equivalents && product.equivalents.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {isFa ? 'معادل سازندگان معتبر:' : 'Equivalents:'}
                  </span>
                  {product.equivalents.map((eq) => (
                    <Badge key={eq} dir="ltr" variant="secondary" className="rounded-sm text-[10.5px] font-normal">
                      {eq}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <p className="whitespace-pre-line text-start text-sm leading-relaxed text-muted-foreground sm:text-base">
              {localizedDescription}
            </p>
            {localizedApplications.length > 0 && (
              <IndustryBadgeList
                maxItems={99}
                items={localizedApplications}
                className="pt-1"
              />
            )}
          </div>

          {(product.materials.length > 0 || product.standards.length > 0) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {product.materials.length > 0 && (
                <div className="rounded-lg border border-border/70 bg-muted/30 p-3.5">
                  <div className="mb-1.5 text-xs font-semibold text-foreground">
                    {isFa ? 'متریال‌های قابل ساخت' : 'Materials'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {product.materials.map((m) => (
                      <Badge key={m} variant="secondary" className="text-[11px]">
                        {m}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {product.standards.length > 0 && (
                <div className="rounded-lg border border-border/70 bg-muted/30 p-3.5">
                  <div className="mb-1.5 text-xs font-semibold text-foreground">
                    {isFa ? 'استانداردها' : 'Standards'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {product.standards.map((s) => (
                      <Badge key={s} variant="outline" className="font-mono text-[11px]">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Documents with IDM-proof PDF Preview */}
          <Card className="border-border/70">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Icon name="Documents" className="h-4 w-4 text-primary" />
                {t('detail.documentsTitle')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {documents.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t('detail.noDocuments')}</p>
              ) : (
                documents.map((doc) => {
                  const dlHref = doc.localUrl
                    ? `/api/media/${doc.localUrl.replace(/^\/+/, '').replace(/^api\/media\//, '')}`
                    : doc.originalUrl;
                  return (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/70 bg-muted/20 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-foreground">
                          {doc.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          <span className={isFa ? '' : 'uppercase'}>
                            {isFa ? (DOC_TYPE_FA[doc.type] || doc.type) : doc.type}
                          </span>{' '}
                          • PDF •{' '}
                          <span dir="ltr" className="inline-block tabular-nums">
                            {formatEspFileSize(doc.fileSize)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {doc.localUrl && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setPreviewDoc(doc)}
                            className="h-8 text-xs"
                          >
                            {isFa ? 'پیش‌نمایش' : 'Preview'}
                          </Button>
                        )}
                        <Button asChild size="sm" className="h-8 text-xs">
                          <a href={dlHref} download>
                            {t('actions.download')}
                          </a>
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={BASE_ROUTE}>{t('actions.backToCatalog')}</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Product Sections Tabs */}
      <Tabs defaultValue="overview" className="w-full space-y-4">
        <TabsList variant="line" className="w-full">
          <TabsTrigger value="overview">
            {t('lifecycle.tabs.overview')}
          </TabsTrigger>
          {lifecycleSections.map((section) => {
            const keys = getLifecycleSectionItemKeys(section);

            return (
              <TabsTrigger key={section.id} value={section.id}>
                <span>{isFa ? section.labelFa : section.labelEn}</span>
                {section.groups.length > 0 && (
                  <Badge
                    variant="secondary"
                    className="ms-1 px-1.5 py-0 font-mono text-[10px] tabular-nums"
                  >
                    {keys.length}
                  </Badge>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent
          value="overview"
          className="space-y-6 animate-in fade-in duration-150"
        >
          {/* Specifications — Modern Industrial Grouped Cards (or compact table for ungrouped items) */}
          {product.specifications.length > 0 && (() => {
            const groupOrder: string[] = [];
            const groupMap = new Map<string, typeof product.specifications>();
            for (const spec of product.specifications) {
              const g = (spec.group || 'General').trim();
              if (!groupMap.has(g)) {
                groupMap.set(g, []);
                groupOrder.push(g);
              }
              groupMap.get(g)!.push(spec);
            }
            const INDUSTRIAL_ACCENTS = [
              { dot: 'bg-sky-500', badge: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20', code: 'text-sky-700 dark:text-sky-300 bg-sky-500/8 border-sky-500/20' },
              { dot: 'bg-cyan-500', badge: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20', code: 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/8 border-cyan-500/20' },
              { dot: 'bg-emerald-500', badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20', code: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/8 border-emerald-500/20' },
              { dot: 'bg-amber-500', badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20', code: 'text-amber-700 dark:text-amber-300 bg-amber-500/8 border-amber-500/20' },
              { dot: 'bg-violet-500', badge: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20', code: 'text-violet-700 dark:text-violet-300 bg-violet-500/8 border-violet-500/20' },
              { dot: 'bg-indigo-500', badge: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20', code: 'text-indigo-700 dark:text-indigo-300 bg-indigo-500/8 border-indigo-500/20' },
              { dot: 'bg-teal-500', badge: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20', code: 'text-teal-700 dark:text-teal-300 bg-teal-500/8 border-teal-500/20' },
              { dot: 'bg-orange-500', badge: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20', code: 'text-orange-700 dark:text-orange-300 bg-orange-500/8 border-orange-500/20' },
              { dot: 'bg-rose-500', badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20', code: 'text-rose-700 dark:text-rose-300 bg-rose-500/8 border-rose-500/20' },
              { dot: 'bg-slate-500', badge: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20', code: 'text-slate-700 dark:text-slate-300 bg-slate-500/8 border-slate-500/20' },
            ];

            const hasRichSpecs = product.specifications.some(
              (s) => (s.variants && s.variants.length > 0) || Boolean(s.image),
            );
            if (groupOrder.length > 1 || hasRichSpecs) {
              return (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-foreground">
                      {isFa ? 'مشخصات فنی و کدینگ دسته‌بندی‌شده' : 'Technical Specifications & Coding'}
                    </h2>
                    <Badge variant="outline" className="text-xs font-mono tabular-nums">
                      {groupOrder.length} {isFa ? 'گروه' : 'groups'} • {product.specifications.length} {isFa ? 'ردیف' : 'items'}
                    </Badge>
                  </div>
                  <div className={cn('grid grid-cols-1 gap-3', groupOrder.length > 1 && 'md:grid-cols-2')}>
                    {groupOrder.map((gName, gIdx) => {
                      const items = groupMap.get(gName) || [];
                      const accent = INDUSTRIAL_ACCENTS[gIdx % INDUSTRIAL_ACCENTS.length];
                      return (
                        <Card key={gName} className="flex h-full flex-col overflow-hidden border-border/60 bg-card/90 shadow-none">
                          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/50 px-4 py-2.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`size-2 shrink-0 rounded-full ${accent.dot}`} />
                              <CardTitle className="truncate text-sm font-semibold text-foreground">
                                {gName}
                              </CardTitle>
                            </div>
                            <span className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${accent.badge}`}>
                              {items.length}
                            </span>
                          </CardHeader>
                          <CardContent className="flex-1 divide-y divide-border/35 px-4 py-1">
                            {items.map((spec, i) => {
                              const rowKey = `${gName}::${i}`;
                              const hasVariants = Boolean(spec.variants && spec.variants.length > 0);
                              const defaultVariantCode = hasVariants ? spec.variants![0].code : '';
                              const selectedCode = hasVariants
                                ? (selectedSpecVariants[rowKey] || defaultVariantCode)
                                : '';
                              const baseCode = isFa && spec.valueFa ? spec.valueFa : spec.value;
                              const displayCode = selectedCode || baseCode;

                              const specLabel = isFa && spec.labelFa ? spec.labelFa : spec.label;
                              const specKey = `${gName}::${spec.label}`;
                              const specImgOverride = override?.specImages?.[specKey];
                              const effectiveSpecImg = specImgOverride ? specImgOverride.url : spec.image;
                              const effectiveSpecBgTone = specImgOverride?.bgTone ?? null;
                              const thumbButton = effectiveSpecImg ? (
                                <div className="group/spec relative shrink-0">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    title={isFa ? 'مشاهده تصویر بزرگ' : 'View larger image'}
                                    onClick={() =>
                                      setLightboxState({
                                        slides: [
                                          {
                                            src: effectiveSpecImg,
                                            alt: specLabel,
                                            title: specLabel,
                                            description: displayCode ? `${localizedName} • ${displayCode}` : localizedName,
                                          },
                                        ],
                                        index: 0,
                                        syncCarousel: false,
                                      })
                                    }
                                    className={cn(
                                      'group/thumb relative h-11 w-11 shrink-0 overflow-hidden rounded-md border-border/70 p-0.5 transition-colors hover:border-primary',
                                      resolveImageBgClass(effectiveSpecBgTone, toneMap[effectiveSpecImg]),
                                    )}
                                  >
                                    <img
                                      src={effectiveSpecImg}
                                      alt={specLabel}
                                      onLoad={(e) => {
                                        if (effectiveSpecBgTone) return;
                                        const detected = detectSubjectTone(e.currentTarget, {
                                          requireTransparency: true,
                                        });
                                        if (!detected) return;
                                        setToneMap((prev) =>
                                          prev[effectiveSpecImg] === detected
                                            ? prev
                                            : { ...prev, [effectiveSpecImg]: detected },
                                        );
                                      }}
                                      className="h-full w-full object-contain"
                                    />
                                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 text-white transition-colors group-hover/thumb:bg-black/35">
                                      <MagnifyingGlassPlus className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover/thumb:opacity-100" />
                                    </span>
                                  </Button>
                                  {isAdmin && (
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="secondary"
                                      aria-label={isFa ? 'ویرایش تصویر مشخصه' : 'Edit specification image'}
                                      title={isFa ? 'ویرایش / تعویض / کراپ تصویر مشخصه' : 'Edit / replace / crop spec image'}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSpecImageTarget({
                                          specKey,
                                          label: specLabel,
                                          current: specImgOverride ?? {
                                            url: effectiveSpecImg,
                                            alt: specLabel,
                                            source: effectiveSpecImg.includes('/api/projects/gallery/') ? 'gallery' : 'product',
                                            bgTone: effectiveSpecBgTone,
                                          },
                                        });
                                      }}
                                      className="absolute -end-1.5 -top-1.5 z-10 h-5 w-5 rounded-full border border-border/80 bg-background/95 p-0 text-foreground shadow-sm opacity-100 sm:opacity-0 sm:group-hover/spec:opacity-100 focus-visible:opacity-100 hover:bg-primary hover:text-primary-foreground"
                                    >
                                      <PencilSimple className="h-2.5 w-2.5" weight="bold" />
                                    </Button>
                                  )}
                                </div>
                              ) : isAdmin ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  aria-label={isFa ? 'افزودن تصویر مشخصه' : 'Add specification image'}
                                  title={isFa ? 'تعیین تصویر برای این مشخصه فنی' : 'Assign image to this specification'}
                                  onClick={() =>
                                    setSpecImageTarget({
                                      specKey,
                                      label: specLabel,
                                      current: null,
                                    })
                                  }
                                  className="h-9 w-9 shrink-0 rounded-md border-dashed border-border/80 text-muted-foreground/60 transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary"
                                >
                                  <Images className="h-3.5 w-3.5" />
                                </Button>
                              ) : null;

                              if (hasVariants && spec.variants) {
                                return (
                                  <div key={`${gName}-${spec.label}-${i}`} className="flex items-start gap-2.5 py-2.5">
                                    {thumbButton}
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                      <span className="block min-w-0 text-xs font-medium leading-relaxed text-foreground/85">
                                        {specLabel}
                                      </span>
                                      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                                        <div className="min-w-0 flex-1">
                                          <Combobox
                                            dir="ltr"
                                            size="xs"
                                            allowClear={false}
                                            value={selectedCode}
                                            onChange={(val) => {
                                              if (!val) return;
                                              setSelectedSpecVariants((prev) => ({
                                                ...prev,
                                                [rowKey]: val,
                                              }));
                                            }}
                                            placeholder={
                                              isFa
                                                ? `انتخاب حالت (${spec.variants.length} مورد)...`
                                                : `Select variant (${spec.variants.length})...`
                                            }
                                            searchPlaceholder={isFa ? 'جستجوی سایز یا کد...' : 'Search size or code...'}
                                            emptyText={isFa ? 'موردی یافت نشد' : 'No variant found'}
                                            options={spec.variants.map((v) => ({
                                              value: v.code,
                                              label: isFa && v.labelFa ? v.labelFa : v.label,
                                              hint: v.code,
                                              searchTerms: [v.code, v.label, v.labelFa || ''],
                                            }))}
                                            triggerClassName="h-7 bg-background/80 text-[11px]"
                                          />
                                        </div>
                                        <div dir="ltr" className="inline-flex shrink-0 items-center gap-1">
                                          <span
                                            className={cn(
                                              'inline-flex h-7 items-center rounded-md border px-2 font-mono text-[11px] font-semibold tabular-nums transition-colors',
                                              accent.code,
                                            )}
                                          >
                                            {displayCode}
                                          </span>
                                          <CopyCodeButton code={displayCode} className="h-7 w-7 shrink-0" />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={`${gName}-${spec.label}-${i}`}
                                  className="flex items-center gap-2.5 py-2.5"
                                >
                                  {thumbButton}
                                  <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                                    <span className="min-w-0 text-xs font-medium leading-relaxed text-foreground/85">
                                      {specLabel}
                                    </span>
                                    <div dir="ltr" className="inline-flex shrink-0 items-center gap-1 self-start sm:self-auto">
                                      <span
                                        className={cn(
                                          'inline-flex h-7 items-center rounded-md border px-2 font-mono text-[11px] font-semibold tabular-nums transition-colors',
                                          accent.code,
                                        )}
                                      >
                                        {displayCode}
                                      </span>
                                      <CopyCodeButton code={displayCode} className="h-7 w-7 shrink-0" />
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              );
            }

            return (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold">
                    {isFa ? 'مشخصات فنی' : 'Technical Specifications'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table dir={isFa ? 'rtl' : 'ltr'}>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-start">{isFa ? 'پارامتر' : 'Parameter'}</TableHead>
                        <TableHead className="text-start">{isFa ? 'مقدار' : 'Value'}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {product.specifications.map((spec, i) => (
                        <TableRow key={`${spec.label}-${i}`}>
                          <TableCell className="text-start font-medium">
                            {isFa && spec.labelFa ? spec.labelFa : spec.label}
                          </TableCell>
                          <TableCell className="text-start tabular-nums">
                            {isFa && spec.valueFa ? spec.valueFa : spec.value}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            );
          })()}

          {/* Features & Applications */}
          {(localizedFeatures.length > 0 || localizedApplications.length > 0) && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {localizedFeatures.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-start text-base font-semibold">
                      {isFa ? 'ویژگی‌ها و مزایا' : 'Features & Advantages'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1.5 text-start text-sm text-muted-foreground">
                      {localizedFeatures.map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
              {localizedApplications.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-start text-base font-semibold">
                      {isFa ? 'کاربردهای صنعتی' : 'Industrial Applications'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1.5 text-start text-sm text-muted-foreground">
                      {localizedApplications.map((a, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Related Products Carousel */}
          {relatedProducts.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-start text-lg font-bold text-foreground">
                    {t('detail.relatedTitle')}
                  </h2>
                  <Badge variant="secondary" className="rounded-sm font-mono text-[11px] tabular-nums">
                    {relatedProducts.length}
                  </Badge>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={() => slideRelated('prev')}
                    aria-label={isFa ? 'قبلی' : 'Previous'}
                  >
                    <Icon name={isFa ? 'ChevronRight' : 'ChevronLeft'} className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={() => slideRelated('next')}
                    aria-label={isFa ? 'بعدی' : 'Next'}
                  >
                    <Icon name={isFa ? 'ChevronLeft' : 'ChevronRight'} className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div
                ref={relatedScrollRef}
                onMouseEnter={() => { relatedPausedRef.current = true; }}
                onMouseLeave={() => { relatedPausedRef.current = false; }}
                className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-1.5 py-3 -mx-1.5 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {relatedProducts.map((rel) => {
                  const relName = isFa && rel.name.fa ? rel.name.fa : rel.name.en;
                  const relDocCount = rel.documentIds?.length || 0;
                  const relOverride = mediaMap[rel.slug];
                  const relCardImg =
                    relOverride?.cardImageUrl || rel.cardImage || rel.images?.[0]?.src;
                  const relBgClass = resolveImageBgClass(
                    relOverride?.cardBgTone,
                    relCardImg ? toneMap[relCardImg] : null,
                  );
                  const relIndustries =
                    isFa && rel.applicationsFa?.length
                      ? rel.applicationsFa
                      : rel.applications?.length
                        ? rel.applications
                        : (rel.fieldIds || []).map((f) => f.replace(/-/g, ' '));
                  return (
                    <Link
                      key={rel.id}
                      href={`${BASE_ROUTE}/${rel.categoryId}/${rel.slug}`}
                      className="group block w-[270px] shrink-0 snap-start sm:w-[290px]"
                    >
                      <Card className="flex h-full flex-col gap-0 overflow-hidden rounded-2xl border-border/70 bg-card p-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
                        <div
                          className={cn(
                            'flex h-40 items-center justify-center overflow-hidden rounded-lg p-3 transition-colors duration-200',
                            relBgClass,
                          )}
                        >
                          {relCardImg ? (
                            <img
                              src={relCardImg}
                              alt={relName}
                              loading="lazy"
                              onLoad={(e) => {
                                if (relOverride?.cardBgTone) return;
                                const detected = detectSubjectTone(e.currentTarget, {
                                  requireTransparency: true,
                                });
                                if (!detected) return;
                                setToneMap((prev) =>
                                  prev[relCardImg] === detected
                                    ? prev
                                    : { ...prev, [relCardImg]: detected },
                                );
                              }}
                              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <Icon name="Inventory" className="h-8 w-8 text-muted-foreground/30" />
                          )}
                        </div>
                        <CardContent className="flex flex-1 flex-col gap-2 px-1.5 pb-1.5 pt-3 text-start">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="inline-flex items-center gap-0.5">
                              <Badge
                                dir="ltr"
                                variant="secondary"
                                className="rounded-sm border border-border/60 bg-muted/60 font-mono text-[10px] text-primary"
                              >
                                {rel.code}
                              </Badge>
                              <CopyCodeButton code={rel.code} />
                            </div>
                            {relDocCount > 0 && (
                              <Badge
                                dir="ltr"
                                variant="outline"
                                className="rounded-sm border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
                              >
                                {relDocCount} PDF
                              </Badge>
                            )}
                          </div>
                          {rel.espCoding && (
                            <div className="truncate text-[11px] font-medium text-primary">
                              {rel.espCoding.productionCategory} / {rel.espCoding.internalProduct}
                            </div>
                          )}
                          <div className="line-clamp-2 text-base font-semibold leading-snug text-foreground group-hover:text-primary">
                            {relName}
                          </div>
                          <IndustryBadgeList className="flex-1 content-start" maxItems={1} items={relIndustries} />
                          <div className="flex items-center border-t border-border/50 pt-2.5 text-xs font-medium text-primary">
                            <span>{t('actions.viewDetails')}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </TabsContent>

        {lifecycleSections.map((section) => (
          <TabsContent key={section.id} value={section.id}>
            <ProductLifecycleSectionPanel
              productSlug={product.slug}
              section={section}
              lifecycleData={lifecycleData}
              onUpdated={setLifecycleData}
            />
          </TabsContent>
        ))}
      </Tabs>

      <EspPdfPreviewDialog
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      {isAdmin && (
        <>
          <ProductGalleryPickerDialog
            open={mediaDialogOpen}
            onOpenChange={setMediaDialogOpen}
            productSlug={product.slug}
            productName={localizedName}
            defaultCategorySlug={
              product.gallerySubTypeId ||
              product.galleryTypeId ||
              product.galleryCategoryId ||
              product.galleryFieldId ||
              undefined
            }
            initialOverride={override}
            defaultImages={defaultImages}
            initialCarouselItems={carouselItems}
            onSaved={(next) => {
              setOverride(next);
              setActiveIdx((prev) => {
                const len = next.carouselImages?.length ?? 0;
                return len === 0 ? 0 : Math.min(prev, len - 1);
              });
            }}
          />
          {assetDialogKind && (
            <ProductMediaAssetDialog
              open={Boolean(assetDialogKind)}
              onOpenChange={(open) => {
                if (!open) setAssetDialogKind(null);
              }}
              productSlug={product.slug}
              productName={localizedName}
              kind={assetDialogKind}
              assets={assets}
              onChanged={(nextAssets) => {
                setAssets(nextAssets);
                if (assetDialogKind === 'model3d' && nextAssets.models3d.length > 0) {
                  setActive3DIdx(nextAssets.models3d.length - 1);
                } else if (assetDialogKind === 'video' && nextAssets.videos.length > 0) {
                  setActiveVideoIdx(nextAssets.videos.length - 1);
                }
              }}
            />
          )}
          <SpecImagePickerDialog
            open={Boolean(specImageTarget)}
            onOpenChange={(nextOpen) => {
              if (!nextOpen) setSpecImageTarget(null);
            }}
            productSlug={product.slug}
            productName={localizedName}
            defaultCategorySlug={
              product.gallerySubTypeId ||
              product.galleryTypeId ||
              product.galleryCategoryId ||
              product.galleryFieldId ||
              undefined
            }
            target={specImageTarget}
            currentOverride={override}
            onSaved={(next) => {
              setOverride(next);
            }}
          />
        </>
      )}

      <GalleryImageLightbox
        open={Boolean(lightboxState)}
        slides={lightboxState?.slides ?? []}
        index={lightboxState?.index ?? 0}
        onClose={() => setLightboxState(null)}
        onIndexChange={(nextIdx) => {
          setLightboxState((prev) => (prev ? { ...prev, index: nextIdx } : prev));
          if (lightboxState?.syncCarousel) {
            setActiveIdx(nextIdx);
          }
        }}
      />
    </div>
  );
}
