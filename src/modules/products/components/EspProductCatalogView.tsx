'use client';

import { useMemo, useState } from 'react';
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
import { ESP_GALLERY_TREE } from '../data/catalog';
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
  productTree = ESP_GALLERY_TREE,
}: EspProductCatalogViewProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';
  const t = useTranslations('Products');

  // 4-level cascading filters matching the exact Product Gallery hierarchy
  const [search, setSearch] = useState('');
  const [selectedField, setSelectedField] = useState<string>(
    initialCategory !== 'all' ? initialCategory : 'all',
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedSubType, setSelectedSubType] = useState<string>('all');
  const [mediaMap] = useState(initialMediaMap);

  const treeBySlug = useMemo(() => {
    const m = new Map<string, GalleryTreeNode>();
    for (const n of productTree) m.set(n.slug, n);
    return m;
  }, [productTree]);

  const fieldNodes = useMemo(
    () => productTree.filter((n) => !n.parentId),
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

  const subTypeNodes = useMemo(() => {
    if (selectedType === 'all') {
      const typeIds = new Set(typeNodes.map((n) => n.id));
      return productTree.filter((n) => n.parentId && typeIds.has(n.parentId));
    }
    const typeNode = treeBySlug.get(selectedType);
    if (!typeNode) return [];
    return productTree.filter((n) => n.parentId === typeNode.id);
  }, [selectedType, typeNodes, productTree, treeBySlug]);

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
  const subTypeOptions = useMemo(
    () => toOptions(subTypeNodes, isFa ? 'همه زیرانواع' : 'All Sub Types'),
    [subTypeNodes, isFa],
  );

  const filtered = useMemo(() => {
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
      if (selectedSubType !== 'all' && p.gallerySubTypeId !== selectedSubType) {
        return false;
      }
      if (!q) return true;
      const fNode = p.galleryFieldId ? treeBySlug.get(p.galleryFieldId) : undefined;
      const cNode = p.galleryCategoryId ? treeBySlug.get(p.galleryCategoryId) : undefined;
      const tNode = p.galleryTypeId ? treeBySlug.get(p.galleryTypeId) : undefined;
      return [
        p.name.en,
        p.name.fa,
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
  }, [products, selectedField, selectedCategory, selectedType, selectedSubType, search, treeBySlug]);

  const hasFilters =
    Boolean(search) ||
    selectedField !== 'all' ||
    selectedCategory !== 'all' ||
    selectedType !== 'all' ||
    selectedSubType !== 'all';

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className={`mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 animate-in fade-in duration-150 ${isFa ? 'text-right' : 'text-left'}`}
    >
      {/* Header */}
      <section className="relative overflow-hidden rounded-xl border border-border/70 bg-card p-6 shadow-xs sm:p-7">
        <div className="absolute inset-y-0 start-0 w-1.5 bg-primary" />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-1.5 ps-3">
            <Badge variant="outline" className="border-primary/30 bg-primary/5 text-primary">
              {t('badge')}
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('heroTitle')}
            </h1>
            <p className="text-sm text-muted-foreground">{t('heroDescription')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-border/70 bg-muted/30 px-4 py-2 text-center">
              <div className="text-lg font-bold tabular-nums text-primary">{products.length}</div>
              <div className="text-[11px] text-muted-foreground">{t('stats.products')}</div>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/30 px-4 py-2 text-center">
              <div className="text-lg font-bold tabular-nums text-foreground">{categories.length}</div>
              <div className="text-[11px] text-muted-foreground">{t('stats.categories')}</div>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/30 px-4 py-2 text-center">
              <div className="text-lg font-bold tabular-nums text-foreground">{documents.length}</div>
              <div className="text-[11px] text-muted-foreground">{t('stats.documents')}</div>
            </div>
            <Button asChild variant="outline" className="h-10 rounded-lg">
              <Link href="/projects/gallery?scope=product" className="inline-flex items-center gap-2">
                <Images className="h-4 w-4 text-primary" />
                <span>{t('actions.productGallery')}</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Search + 4 Cascading Gallery Combobox Filters (Exact Reference Layout) */}
      <section className="space-y-4 rounded-xl border border-border/70 bg-card p-5 shadow-2xs">
        <div className="space-y-1.5">
          <Label htmlFor="esp-prod-search" className="text-xs font-semibold text-foreground">
            {isFa ? 'جستجو' : 'Search'}
          </Label>
          <div className="relative">
            <Icon
              name="Search"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="esp-prod-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFa ? 'نام محصول، کد یا کلمه کلیدی...' : 'Keywords or tag number...'}
              className="h-10 ps-9 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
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
                setSelectedSubType('all');
              }}
              placeholder={isFa ? 'همه حوزه‌ها' : 'All Fields'}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              {isFa ? 'دسته‌بندی' : 'Category'}
            </Label>
            <Combobox
              options={categoryOptions}
              value={selectedCategory}
              onChange={(v) => {
                setSelectedCategory(v || 'all');
                setSelectedType('all');
                setSelectedSubType('all');
              }}
              placeholder={isFa ? 'همه دسته‌ها' : 'All Categories'}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              {isFa ? 'نوع' : 'Type'}
            </Label>
            <Combobox
              options={typeOptions}
              value={selectedType}
              onChange={(v) => {
                setSelectedType(v || 'all');
                setSelectedSubType('all');
              }}
              placeholder={isFa ? 'همه انواع' : 'All Types'}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              {isFa ? 'زیرنوع' : 'Sub Type'}
            </Label>
            <Combobox
              options={subTypeOptions}
              value={selectedSubType}
              onChange={(v) => setSelectedSubType(v || 'all')}
              placeholder={isFa ? 'همه زیرانواع' : 'All Sub Types'}
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
          <span>{t('filters.showing', { filtered: filtered.length, total: products.length })}</span>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-primary"
              onClick={() => {
                setSearch('');
                setSelectedField('all');
                setSelectedCategory('all');
                setSelectedType('all');
                setSelectedSubType('all');
              }}
            >
              {t('actions.clearFilters')}
            </Button>
          )}
        </div>
      </section>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <Card className="border-dashed py-14 text-center">
          <CardContent className="space-y-3">
            <Icon name="Inventory" className="mx-auto h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground">{t('empty')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('');
                setSelectedField('all');
                setSelectedCategory('all');
                setSelectedType('all');
                setSelectedSubType('all');
              }}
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

            return (
              <Link
                key={product.id}
                href={`${BASE_ROUTE}/${product.categoryId}/${product.slug}`}
                className="group block h-full"
              >
                <Card className="flex h-full flex-col overflow-hidden rounded-lg border-border/70 bg-card transition-all duration-150 hover:border-primary/50 hover:shadow-md">
                  <div className="relative flex h-44 w-full items-center justify-center overflow-hidden border-b border-border/60 bg-white p-3 dark:bg-zinc-900">
                    {cardImg ? (
                      <img
                        src={cardImg}
                        alt={isFa && product.name.fa ? product.name.fa : product.name.en}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-muted-foreground/40">
                        <Icon name="Inventory" className="h-9 w-9" />
                        <span dir="ltr" className="font-mono text-[10px]">{product.code}</span>
                      </div>
                    )}
                    <Badge
                      dir="ltr"
                      variant="secondary"
                      className="absolute start-2.5 top-2.5 rounded-sm border border-border/60 bg-background/95 font-mono text-[10px] text-primary"
                    >
                      {product.code}
                    </Badge>
                    {docCount > 0 && (
                      <Badge
                        dir="ltr"
                        variant="outline"
                        className="absolute end-2.5 top-2.5 rounded-sm border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
                      >
                        {docCount} PDF
                      </Badge>
                    )}
                  </div>

                  <CardContent className="flex flex-1 flex-col gap-2 p-3.5 text-start">
                    <div className="truncate text-[11px] font-medium text-primary">
                      {node ? (isFa ? node.nameFa : node.nameEn) : product.categoryId}
                      {subNode ? ` / ${isFa ? subNode.nameFa : subNode.nameEn}` : ''}
                    </div>
                    <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
                      {isFa && product.name.fa ? product.name.fa : product.name.en}
                    </h2>
                    <p className="line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
                      {isFa && product.shortDescription.fa
                        ? product.shortDescription.fa
                        : product.shortDescription.en}
                    </p>
                    <div className="flex items-center justify-between border-t border-border/50 pt-2.5 text-xs font-medium text-primary">
                      <span>{t('actions.viewDetails')}</span>
                      <Icon name={isFa ? 'ChevronLeft' : 'ChevronRight'} className="h-4 w-4" />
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
