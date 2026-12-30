'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { subscribeSyncEvent } from '@/lib/realtime-sync';
import { useLocale, useTranslations } from 'next-intl';
import { Images } from '@phosphor-icons/react';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Combobox, type ComboboxOption } from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icon } from '@/components/ui/icons';
import { CopyCodeButton } from '@/components/ui/copy-code-button';
import { IndustryBadgeList } from './IndustryBadgeList';
import { PRODUCT_INDUSTRIES } from '../constants/industries';
import { cn } from '@/lib/utils';
import {
  detectSubjectTone,
  resolveImageBgClass,
  type SubjectTone,
} from '@/modules/project-gallery/utils/photo-metadata';
import type {
  ESPDocument,
  ESPProduct,
  ESPProductCategory,
  ESPProductMediaOverride,
  GalleryTreeNode,
} from '../types';

interface EspProductCatalogViewProps {
  categories: ESPProductCategory[];
  products: ESPProduct[];
  documents: ESPDocument[];
  initialCategory?: string;
  initialField?: string;
  initialType?: string;
  initialMediaMap?: Record<string, ESPProductMediaOverride>;
  productTree?: GalleryTreeNode[];
}

const BASE_ROUTE = '/esp-bank/product';

export function EspProductCatalogView({
  categories,
  products,
  documents,
  initialCategory = 'all',
  initialMediaMap = {},
  productTree = [],
}: EspProductCatalogViewProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';
  const t = useTranslations('Products');

  const storageKey = `esp-products-catalog-state:${initialCategory}`;
  const restoredScrollRef = useRef<number | null>(null);
  const didHydrateRef = useRef(false);

  // 3 cascading tree filters (+ conditional Generation combobox ONLY for Random Packing) + Industry tag pills
  const [search, setSearch] = useState('');
  const [selectedField, setSelectedField] = useState<string>(
    initialCategory !== 'all' ? initialCategory : 'all',
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedGeneration, setSelectedGeneration] = useState<string>('all');
  const [selectedIndustry, setSelectedIndustry] = useState<string>('all');
  const [mediaMap, setMediaMap] = useState(initialMediaMap);
  const [toneMap, setToneMap] = useState<Record<string, SubjectTone>>({});
  const isRandomPacking = selectedCategory === 'random-packing';

  // Restore saved Combobox filters & scroll position when navigating back from a product
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as {
          search?: string;
          selectedField?: string;
          selectedCategory?: string;
          selectedType?: string;
          selectedGeneration?: string;
          selectedIndustry?: string;
          scrollY?: number;
        };
        if (typeof saved.search === 'string') setSearch(saved.search);
        if (typeof saved.selectedField === 'string') setSelectedField(saved.selectedField);
        if (typeof saved.selectedCategory === 'string') setSelectedCategory(saved.selectedCategory);
        if (typeof saved.selectedType === 'string') setSelectedType(saved.selectedType);
        if (typeof saved.selectedGeneration === 'string') setSelectedGeneration(saved.selectedGeneration);
        if (typeof saved.selectedIndustry === 'string') setSelectedIndustry(saved.selectedIndustry);
        if (typeof saved.scrollY === 'number' && saved.scrollY > 0) {
          restoredScrollRef.current = saved.scrollY;
        }
      }
    } catch {}
    didHydrateRef.current = true;
  }, [storageKey]);

  // Persist active filters continuously
  useEffect(() => {
    if (!didHydrateRef.current) return;
    try {
      const prevRaw = sessionStorage.getItem(storageKey);
      const prev = prevRaw ? JSON.parse(prevRaw) : {};
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          ...prev,
          search,
          selectedField,
          selectedCategory,
          selectedType,
          selectedGeneration,
          selectedIndustry,
        }),
      );
    } catch {}
  }, [storageKey, search, selectedField, selectedCategory, selectedType, selectedGeneration, selectedIndustry]);

  // Restore scroll position after hydrated filters render the cards
  useEffect(() => {
    const targetY = restoredScrollRef.current;
    if (targetY == null || targetY <= 0) return;
    restoredScrollRef.current = null;
    const raf1 = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
      });
      return () => cancelAnimationFrame(raf2);
    });
    return () => cancelAnimationFrame(raf1);
  }, [selectedField, selectedCategory, selectedType, selectedGeneration, selectedIndustry, search]);

  // Persist scroll position continuously (rAF-throttled)
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        try {
          const prevRaw = sessionStorage.getItem(storageKey);
          const prev = prevRaw ? JSON.parse(prevRaw) : {};
          sessionStorage.setItem(
            storageKey,
            JSON.stringify({ ...prev, scrollY: window.scrollY }),
          );
        } catch {}
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [storageKey]);

  const saveScrollNow = () => {
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          search,
          selectedField,
          selectedCategory,
          selectedType,
          selectedGeneration,
          selectedIndustry,
          scrollY: window.scrollY,
        }),
      );
    } catch {}
  };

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

    // Always fetch latest merged media on mount (beats Next.js Router Cache on Back navigation)
    refreshMediaMap();

    const unsubscribe = subscribeSyncEvent(['product-media', 'catalog', 'gallery'], refreshMediaMap);
    const onPageShow = () => refreshMediaMap();
    const onFocus = () => refreshMediaMap();
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const treeBySlug = useMemo(() => {
    const m = new Map<string, GalleryTreeNode>();
    for (const n of productTree) m.set(n.slug, n);
    return m;
  }, [productTree]);

  const fieldNodes = useMemo(
    () =>
      productTree
        .filter((n) => !n.parentId)
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)),
    [productTree],
  );

  const categoryNodes = useMemo(() => {
    if (selectedField === 'all') {
      const topIds = new Set(fieldNodes.map((n) => n.id));
      return productTree.filter((n) => n.parentId && topIds.has(n.parentId));
    }
    const fieldNode = treeBySlug.get(selectedField);
    if (!fieldNode) return [];
    return productTree.filter((n) => n.parentId === fieldNode.id);
  }, [selectedField, fieldNodes, productTree, treeBySlug]);

  const typeNodes = useMemo(() => {
    if (selectedCategory === 'all') {
      const catIds = new Set(categoryNodes.map((n) => n.id));
      return productTree.filter((n) => n.parentId && catIds.has(n.parentId));
    }
    const catNode = treeBySlug.get(selectedCategory);
    if (!catNode) return [];
    return productTree.filter((n) => n.parentId === catNode.id);
  }, [selectedCategory, categoryNodes, productTree, treeBySlug]);

  const toOptions = (nodes: GalleryTreeNode[], allLabel: string): ComboboxOption[] => [
    { value: 'all', label: allLabel },
    ...nodes.map((n) => ({
      value: n.slug,
      label: isFa ? n.nameFa || n.nameEn : n.nameEn,
      searchTerms: [n.nameEn, n.nameFa, n.slug],
    })),
  ];

  const fieldOptions = useMemo(
    () => toOptions(fieldNodes, isFa ? 'همه حوزه‌ها' : 'All Fields'),
    [fieldNodes, isFa],
  );
  const categoryOptions = useMemo(
    () => toOptions(categoryNodes, isFa ? 'همه دسته‌ها' : 'All Categories'),
    [categoryNodes, isFa],
  );
  const typeOptions = useMemo(
    () => toOptions(typeNodes, isFa ? 'همه انواع' : 'All Types'),
    [typeNodes, isFa],
  );

  const generationOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: 'all', label: isFa ? 'همه نسل‌ها' : 'All Generations' },
      { value: '1st', label: isFa ? 'نسل ۱ (1st Gen)' : '1st Gen' },
      { value: '2nd', label: isFa ? 'نسل ۲ (2nd Gen)' : '2nd Gen' },
      { value: '3rd', label: isFa ? 'نسل ۳ (3rd Gen)' : '3rd Gen' },
      { value: '4th', label: isFa ? 'نسل ۴ (4th Gen)' : '4th Gen' },
    ],
    [isFa],
  );

  // Products matching Field / Category / Type / Generation / Search (used for live industry pill counts)
  const baseFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedField !== 'all' && p.galleryFieldId !== selectedField && p.categoryId !== selectedField) {
        return false;
      }
      if (selectedCategory !== 'all' && p.galleryCategoryId !== selectedCategory) {
        return false;
      }
      if (selectedType !== 'all' && p.galleryTypeId !== selectedType) {
        return false;
      }
      if (isRandomPacking && selectedGeneration !== 'all' && p.generation !== selectedGeneration) {
        return false;
      }
      if (!q) return true;
      const fNode = p.galleryFieldId ? treeBySlug.get(p.galleryFieldId) : undefined;
      const cNode = p.galleryCategoryId ? treeBySlug.get(p.galleryCategoryId) : undefined;
      const tNode = p.galleryTypeId ? treeBySlug.get(p.galleryTypeId) : undefined;
      return [
        p.name.en,
        p.name.fa,
        p.subtitle?.en,
        p.subtitle?.fa,
        p.generation ? `${p.generation} gen` : undefined,
        ...(p.equivalents || []),
        ...(p.applications || []),
        ...(p.applicationsFa || []),
        p.code,
        p.slug,
        p.shortDescription.en,
        p.shortDescription.fa,
        p.description.fa,
        fNode?.nameEn,
        fNode?.nameFa,
        cNode?.nameEn,
        cNode?.nameFa,
        tNode?.nameEn,
        tNode?.nameFa,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [products, selectedField, selectedCategory, selectedType, isRandomPacking, selectedGeneration, search, treeBySlug]);

  const industryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ind of PRODUCT_INDUSTRIES) counts[ind.id] = 0;
    for (const p of baseFiltered) {
      const apps = new Set((p.applications || []).map((a) => a.trim().toLowerCase()));
      for (const ind of PRODUCT_INDUSTRIES) {
        if (apps.has(ind.labelEn.toLowerCase())) counts[ind.id] += 1;
      }
    }
    return counts;
  }, [baseFiltered]);

  const filtered = useMemo(() => {
    if (selectedIndustry === 'all') return baseFiltered;
    const ind = PRODUCT_INDUSTRIES.find((x) => x.id === selectedIndustry);
    if (!ind) return baseFiltered;
    const target = ind.labelEn.toLowerCase();
    return baseFiltered.filter((p) =>
      (p.applications || []).some((a) => a.trim().toLowerCase() === target),
    );
  }, [baseFiltered, selectedIndustry]);

  const hasFilters =
    Boolean(search) ||
    selectedField !== 'all' ||
    selectedCategory !== 'all' ||
    selectedType !== 'all' ||
    (isRandomPacking && selectedGeneration !== 'all') ||
    selectedIndustry !== 'all';

  const clearAllFilters = () => {
    setSearch('');
    setSelectedField('all');
    setSelectedCategory('all');
    setSelectedType('all');
    setSelectedGeneration('all');
    setSelectedIndustry('all');
  };

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className={`mx-auto w-full max-w-[1440px] space-y-4 px-4 py-4 sm:px-6 lg:px-8 animate-in fade-in duration-150 ${isFa ? 'text-right' : 'text-left'}`}
    >
      {/* Sticky Compact Header + 4 Cascading Combobox Filters */}
      <div className="sticky top-[var(--header-height)] z-20 -mx-4 space-y-3 border-b border-border/60 bg-panel/95 px-4 pb-3 pt-2 backdrop-blur-md dark:bg-background/95 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <header className="flex flex-wrap items-center gap-3">
          <div className="flex shrink-0 items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {isFa ? 'محصولات' : 'ESP Product'}
            </h1>
            <Badge variant="outline" className="rounded-sm font-mono text-[11px] tabular-nums">
              {products.length}
            </Badge>
          </div>
          <div className="relative min-w-[200px] flex-1 max-w-md">
            <Icon
              name="Search"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="esp-prod-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFa ? 'نام محصول، کد یا کلمه کلیدی...' : 'Keywords or tag number...'}
              className="h-9 ps-9 text-sm"
            />
          </div>
          <Button asChild variant="outline" size="sm" className="ms-auto h-9 rounded-lg text-xs">
            <Link href="/projects/gallery?scope=product" className="inline-flex items-center gap-1.5">
              <Images className="h-3.5 w-3.5 text-primary" />
              <span>{t('actions.productGallery')}</span>
            </Link>
          </Button>
        </header>

        {/* Cascading Coding Combobox Filters (+ conditional Generation ONLY for Random Packing) & Industry Tags */}
        <section className="space-y-2.5 rounded-xl border border-border/70 bg-card p-3 shadow-2xs">
          <div
            className={cn(
              'grid grid-cols-1 gap-2.5 sm:grid-cols-2',
              isRandomPacking ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
            )}
          >
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-foreground">
                {isFa ? 'حوزه' : 'Field'}
              </Label>
              <Combobox
                options={fieldOptions}
                value={selectedField}
                onChange={(v) => {
                  setSelectedField(v || 'all');
                  setSelectedCategory('all');
                  setSelectedType('all');
                  setSelectedGeneration('all');
                }}
                placeholder={isFa ? 'همه حوزه‌ها' : 'All Fields'}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-foreground">
                {isFa ? 'دسته‌بندی' : 'Category'}
              </Label>
              <Combobox
                options={categoryOptions}
                value={selectedCategory}
                onChange={(v) => {
                  const next = v || 'all';
                  setSelectedCategory(next);
                  setSelectedType('all');
                  if (next !== 'random-packing') setSelectedGeneration('all');
                }}
                placeholder={isFa ? 'همه دسته‌ها' : 'All Categories'}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-foreground">
                {isFa ? 'نوع' : 'Type'}
              </Label>
              <Combobox
                options={typeOptions}
                value={selectedType}
                onChange={(v) => setSelectedType(v || 'all')}
                placeholder={isFa ? 'همه انواع' : 'All Types'}
              />
            </div>

            {isRandomPacking && (
              <div className="space-y-1 animate-in fade-in duration-150">
                <Label className="text-xs font-semibold text-foreground">
                  {isFa ? 'نسل (Generation)' : 'Generation'}
                </Label>
                <Combobox
                  options={generationOptions}
                  value={selectedGeneration}
                  onChange={(v) => setSelectedGeneration(v || 'all')}
                  placeholder={isFa ? 'همه نسل‌ها' : 'All Generations'}
                />
              </div>
            )}
          </div>

          {/* Sleek Canonical 12-Industry Tag Filter Row */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/50 pt-2.5">
            {PRODUCT_INDUSTRIES.map((ind) => {
              const IndIcon = ind.icon;
              const active = selectedIndustry === ind.id;
              const count = industryCounts[ind.id] || 0;
              return (
                <Button
                  key={ind.id}
                  type="button"
                  size="sm"
                  variant={active ? 'default' : 'outline'}
                  onClick={() => setSelectedIndustry(active ? 'all' : ind.id)}
                  className={cn(
                    'h-7 gap-1.5 rounded-full px-2.5 text-[11px] font-medium transition-colors',
                    active
                      ? 'shadow-xs'
                      : count === 0
                        ? 'border-border/50 text-muted-foreground/55 hover:text-foreground'
                        : 'border-border/70 bg-background/80 text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-foreground',
                  )}
                >
                  <IndIcon
                    weight={active ? 'fill' : 'duotone'}
                    className={cn('h-3.5 w-3.5 shrink-0', !active && 'text-primary/80')}
                  />
                  <span>{isFa ? ind.labelFa : ind.labelEn}</span>
                  <span
                    dir="ltr"
                    className={cn(
                      'rounded-full px-1.5 py-0 font-mono text-[10px] tabular-nums',
                      active
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {count}
                  </span>
                </Button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-0.5 text-xs text-muted-foreground">
            <span>{t('filters.showing', { filtered: filtered.length, total: products.length })}</span>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6.5 text-xs text-primary"
                onClick={clearAllFilters}
              >
                {t('actions.clearFilters')}
              </Button>
            )}
          </div>
        </section>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <Card className="border-dashed py-14 text-center">
          <CardContent className="space-y-3">
            <Icon name="Inventory" className="mx-auto h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground">{t('empty')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={clearAllFilters}
            >
              {t('actions.showAll')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => {
            const node = product.galleryFieldId ? treeBySlug.get(product.galleryFieldId) : undefined;
            const subNode = product.galleryCategoryId ? treeBySlug.get(product.galleryCategoryId) : undefined;
            const override = mediaMap[product.slug];
            const cardImg = override?.cardImageUrl || product.cardImage || product.images[0]?.src;
            const docCount = product.documentIds.length;
            const cardBgClass = resolveImageBgClass(
              override?.cardBgTone,
              cardImg ? toneMap[cardImg] : null,
            );

            return (
              <Link
                key={product.id}
                href={`${BASE_ROUTE}/${product.categoryId}/${product.slug}`}
                onClick={saveScrollNow}
                className="group block h-full"
              >
                <Card className="flex h-full flex-col gap-0 overflow-hidden rounded-2xl border-border/70 bg-card p-2 transition-all duration-150 hover:border-primary/50 hover:shadow-md">
                  <div
                    className={`relative flex h-44 w-full items-center justify-center overflow-hidden rounded-lg p-3 transition-colors duration-200 ${cardBgClass}`}
                  >
                    {cardImg ? (
                      <img
                        src={cardImg}
                        alt={isFa && product.name.fa ? product.name.fa : product.name.en}
                        loading="lazy"
                        onLoad={(e) => {
                          if (override?.cardBgTone) return;
                          const detected = detectSubjectTone(e.currentTarget, {
                            requireTransparency: true,
                          });
                          if (!detected) return;
                          setToneMap((prev) =>
                            prev[cardImg] === detected ? prev : { ...prev, [cardImg]: detected },
                          );
                        }}
                        className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-muted-foreground/40">
                        <Icon name="Inventory" className="h-9 w-9" />
                        <span dir="ltr" className="font-mono text-[10px]">{product.code}</span>
                      </div>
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
                          {product.code}
                        </Badge>
                        <CopyCodeButton code={product.code} />
                        {product.generation && (
                          <Badge
                            dir="ltr"
                            variant="outline"
                            className={
                              product.generation === '4th'
                                ? 'rounded-sm border-amber-500/35 bg-amber-500/10 text-[10px] font-semibold text-amber-700 dark:text-amber-300'
                                : product.generation === '3rd'
                                  ? 'rounded-sm border-emerald-500/35 bg-emerald-500/10 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300'
                                  : product.generation === '2nd'
                                    ? 'rounded-sm border-sky-500/35 bg-sky-500/10 text-[10px] font-semibold text-sky-700 dark:text-sky-300'
                                    : 'rounded-sm border-slate-500/35 bg-slate-500/10 text-[10px] font-semibold text-slate-600 dark:text-slate-300'
                            }
                          >
                            {product.generation} Gen
                          </Badge>
                        )}
                      </div>
                      {docCount > 0 && (
                        <Badge
                          dir="ltr"
                          variant="outline"
                          className="rounded-sm border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
                        >
                          {docCount} PDF
                        </Badge>
                      )}
                    </div>
                    <div className="truncate text-[11px] font-medium text-primary">
                      {node ? (isFa ? node.nameFa : node.nameEn) : product.categoryId}
                      {subNode ? ` / ${isFa ? subNode.nameFa : subNode.nameEn}` : ''}
                    </div>
                    <div className="space-y-0.5">
                      <h2 className="line-clamp-2 text-base font-black leading-snug text-foreground group-hover:text-primary">
                        {isFa && product.name.fa ? product.name.fa : product.name.en}
                      </h2>
                      {product.subtitle && (
                        <p className="truncate text-[11px] font-medium text-muted-foreground">
                          {isFa && product.subtitle.fa ? product.subtitle.fa : product.subtitle.en}
                        </p>
                      )}
                    </div>
                    <IndustryBadgeList
                      className="flex-1 content-start"
                      maxItems={1}
                      items={
                        isFa && product.applicationsFa?.length
                          ? product.applicationsFa
                          : product.applications?.length
                            ? product.applications
                            : (product.fieldIds || []).map((f) => f.replace(/-/g, ' '))
                      }
                    />
                    <div className="flex items-center border-t border-border/50 pt-2.5 text-xs font-medium text-primary">
                      <span>{t('actions.viewDetails')}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
