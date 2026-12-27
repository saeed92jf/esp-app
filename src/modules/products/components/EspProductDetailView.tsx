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
import { CopyCodeButton } from '@/components/ui/copy-code-button';
import { cn } from '@/lib/utils';
import { subscribeSyncEvent } from '@/lib/realtime-sync';
import { formatEspFileSize } from '../data/catalog';
import {
  getLifecycleSectionItemKeys,
  getProductLifecycleSections,
} from '../data/lifecycle-schema';
import { EspPdfPreviewDialog } from './EspPdfPreviewDialog';
import { IndustryBadgeList } from './IndustryBadgeList';
import { ProductLifecycleSectionPanel } from './ProductLifecycleSectionPanel';
import type {
  ESPDocument,
  ESPProduct,
  ESPProductCategory,
  ESPProductMediaOverride,
  ProductLifecycleData,
} from '../types';

interface EspProductDetailViewProps {
  product: ESPProduct;
  category?: ESPProductCategory;
  documents: ESPDocument[];
  relatedProducts: ESPProduct[];
  initialMediaOverride: ESPProductMediaOverride | null;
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
  initialLifecycleData,
}: EspProductDetailViewProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';
  const t = useTranslations('Products');

  const [lifecycleData, setLifecycleData] = useState<ProductLifecycleData>(
    initialLifecycleData ?? { entries: {} },
  );
  const lifecycleSections = useMemo(
    () => getProductLifecycleSections(product),
    [product],
  );
  const [previewDoc, setPreviewDoc] = useState<ESPDocument | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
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

  useEffect(() => {
    return subscribeSyncEvent(['product-media', 'catalog'], () => {
      fetch('/api/projects/gallery/product-media', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && typeof data === 'object') {
            const next = (data as Record<string, ESPProductMediaOverride>)[product.slug] ?? null;
            setOverride(next);
            setActiveIdx(0);
          }
        })
        .catch(() => {});
    });
  }, [product.slug]);

  const defaultImages = useMemo(
    () =>
      product.images.map((im) => ({
        id: im.id,
        url: im.src,
        alt: im.alt || product.name.en,
      })),
    [product.images, product.name.en],
  );

  const carouselItems = useMemo(() => {
    if (override?.carouselImages && override.carouselImages.length > 0) {
      return override.carouselImages;
    }
    return defaultImages.map((im) => ({ ...im, source: 'product' as const }));
  }, [override, defaultImages]);

  const heroUrl =
    carouselItems[activeIdx]?.url ||
    override?.heroImageUrl ||
    carouselItems[0]?.url ||
    override?.cardImageUrl ||
    null;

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
        {/* Carousel + Gallery Manager */}
        <div className="space-y-3 lg:col-span-5">
          <div className="relative h-80 overflow-hidden rounded-lg border border-border/70 bg-white dark:bg-zinc-900 sm:h-96">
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
                    className="flex h-full w-full shrink-0 items-center justify-center p-4"
                  >
                    <img
                      src={item.url}
                      alt={item.alt || localizedName}
                      className="h-full w-full object-contain select-none"
                    />
                  </div>
                ))}
              </div>
            ) : heroUrl ? (
              <div className="flex h-full w-full items-center justify-center p-4">
                <img
                  src={heroUrl}
                  alt={localizedName}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground/40">
                <Icon name="Inventory" className="h-12 w-12" />
                <span className="font-mono text-xs">{product.code}</span>
              </div>
            )}
          </div>

          {carouselItems.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {carouselItems.map((im, idx) => (
                <Button
                  key={im.id}
                  type="button"
                  variant="outline"
                  onClick={() => setActiveIdx(idx)}
                  className={cn(
                    'h-16 w-16 overflow-hidden rounded-md p-1',
                    idx === activeIdx
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-border/70',
                  )}
                >
                  <img
                    src={im.url}
                    alt={im.alt}
                    className="h-full w-full object-contain"
                  />
                </Button>
              ))}
            </div>
          )}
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
            <h1 className="text-start text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {localizedName}
            </h1>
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
          {/* Specifications Table */}
          {product.specifications.length > 0 && (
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
          )}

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
                      <Card className="flex h-full flex-col overflow-hidden rounded-lg border-border/70 bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
                        <div className="flex h-40 items-center justify-center overflow-hidden border-b border-border/60 bg-white p-3 dark:bg-zinc-900">
                          {rel.cardImage ? (
                            <img
                              src={rel.cardImage}
                              alt={relName}
                              loading="lazy"
                              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <Icon name="Inventory" className="h-8 w-8 text-muted-foreground/30" />
                          )}
                        </div>
                        <CardContent className="flex flex-1 flex-col gap-2 p-3.5 text-start">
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
    </div>
  );
}
