'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link, useRouter } from '@/i18n/navigation';
import {
  MagnifyingGlass,
  ArrowUpRight,
  ArrowUpLeft,
  Keyboard,
  SquaresFour,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { GenericSearchBox } from '@/components/ui/generic-search-box';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AppIcon } from '@/components/ui/app-icon';
import { IconGradients } from '@/components/ui/icon-gradients';
import { cn } from '@/lib/utils';
import { type NavColor, resolveNavIconGradient } from '@/config/navigation';
import { detectKeyboardLayoutMistake, SEARCH_CONFIG } from '@/core/search';
import { SearchEmptyState } from './SearchEmptyState';
import { SearchHighlight } from './SearchHighlight';

export interface GlobalSearchResultItem {
  id: string;
  title: string;
  titleFa?: string;
  description?: string;
  descriptionFa?: string;
  category: string;
  categoryLabel: string;
  categoryLabelFa?: string;
  href: string;
  icon?: PhosphorIcon | React.ComponentType<{ className?: string }>;
  color?: NavColor;
  keywords?: string[];
}

export interface SharedSearchResultsViewProps {
  items: GlobalSearchResultItem[];
  className?: string;
}

export function SharedSearchResultsView({
  items,
  className,
}: SharedSearchResultsViewProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const urlQuery = searchParams.get('q') || '';
  const urlCategory = searchParams.get('category') || 'all';

  const [query, setQuery] = useState(urlQuery);
  const [activeCategory, setActiveCategory] = useState(urlCategory);

  React.useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  React.useEffect(() => {
    setActiveCategory(urlCategory);
  }, [urlCategory]);

  const categories = useMemo(() => {
    const map = new Map<string, { key: string; label: string }>();
    for (const item of items) {
      if (!map.has(item.category)) {
        map.set(item.category, {
          key: item.category,
          label: isFa ? item.categoryLabelFa || item.categoryLabel : item.categoryLabel,
        });
      }
    }
    return [
      { key: 'all', label: isFa ? 'همه' : 'All' },
      ...Array.from(map.values()),
    ];
  }, [items, isFa]);

  const kbSuggestion = useMemo(() => {
    const trimmed = urlQuery.trim();
    if (trimmed.length < 2) return null;
    const res = detectKeyboardLayoutMistake(trimmed);
    if (res.changed && res.confidence >= SEARCH_CONFIG.keyboardCorrectionMinConfidence) {
      return res;
    }
    return null;
  }, [urlQuery]);

  const filteredItems = useMemo(() => {
    const q = urlQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.title,
        item.titleFa,
        item.description,
        item.descriptionFa,
        item.categoryLabel,
        item.categoryLabelFa,
        item.href,
        ...(item.keywords || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, urlQuery, activeCategory]);

  const handleSubmit = (submittedQuery: string) => {
    const trimmed = submittedQuery.trim();
    startTransition(() => {
      const params = new URLSearchParams();
      if (trimmed) params.set('q', trimmed);
      if (activeCategory !== 'all') params.set('category', activeCategory);
      router.push(`/search${params.toString() ? `?${params.toString()}` : ''}`);
    });
  };

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    startTransition(() => {
      const params = new URLSearchParams();
      if (urlQuery.trim()) params.set('q', urlQuery.trim());
      if (cat !== 'all') params.set('category', cat);
      router.push(`/search${params.toString() ? `?${params.toString()}` : ''}`);
    });
  };

  return (
    <div className={cn('w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6', className)}>
      <IconGradients />

      {/* Top Search Bar */}
      <div className="space-y-3">
        <GenericSearchBox<GlobalSearchResultItem>
          value={query}
          historyKey="global-search-history"
          className="w-full max-w-2xl"
          placeholder={isFa ? 'جستجو' : 'Search'}
          items={items}
          filterFn={(q, all) => {
            const lower = q.trim().toLowerCase();
            if (!lower) return all.slice(0, 6);
            return all
              .filter((item) =>
                [item.title, item.titleFa, item.categoryLabel, item.categoryLabelFa]
                  .filter(Boolean)
                  .join(' ')
                  .toLowerCase()
                  .includes(lower)
              )
              .slice(0, 8);
          }}
          getItemKey={(item) => item.id}
          onSelect={(item) => {
            startTransition(() => {
              router.push(item.href);
            });
          }}
          renderItem={(item, isSelected, onSelect) => (
            <button
              type="button"
              onClick={onSelect}
              className={cn(
                'w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-start rounded-lg transition-colors cursor-pointer',
                isSelected ? 'bg-accent text-foreground' : 'hover:bg-muted/60 text-foreground/90'
              )}
            >
              <span className="truncate font-medium">
                {isFa ? item.titleFa || item.title : item.title}
              </span>
              <span className="text-[10px] text-muted-foreground shrink-0">
                {isFa ? item.categoryLabelFa || item.categoryLabel : item.categoryLabel}
              </span>
            </button>
          )}
          onQueryChange={setQuery}
          onSubmitSearch={handleSubmit}
          compact
          showClearButton
          showAiModeButton={false}
        />

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.key;
            return (
              <Button
                key={cat.key}
                type="button"
                variant={isActive ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleCategoryChange(cat.key)}
                className="h-7 rounded-full px-3 text-xs"
              >
                {cat.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Keyboard layout suggestion */}
      {kbSuggestion && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Keyboard className="size-4 text-primary shrink-0" weight="duotone" />
          <span>{isFa ? 'آیا منظور شما این بود:' : 'Did you mean:'}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleSubmit(kbSuggestion.converted)}
            className="h-6 px-2 text-xs font-semibold text-primary hover:bg-primary/10 rounded-lg"
          >
            {kbSuggestion.converted}
          </Button>
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-2.5 text-xs text-muted-foreground fa-num">
        <div className="flex items-center gap-2">
          <MagnifyingGlass className="size-4 text-primary" weight="duotone" />
          <span>
            {urlQuery.trim()
              ? isFa
                ? `${filteredItems.length} نتیجه برای «${urlQuery}»`
                : `${filteredItems.length} results for "${urlQuery}"`
              : isFa
                ? `${filteredItems.length} مورد در دسترس`
                : `${filteredItems.length} available items`}
          </span>
        </div>
      </div>

      {/* Results List */}
      {filteredItems.length === 0 ? (
        <SearchEmptyState
          query={urlQuery}
          suggestion={kbSuggestion?.converted}
          onApplySuggestion={(s: string) => handleSubmit(s)}
          isFa={isFa}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredItems.map((item) => {
            const title = isFa ? item.titleFa || item.title : item.title;
            const desc = isFa ? item.descriptionFa || item.description : item.description;
            const catLabel = isFa ? item.categoryLabelFa || item.categoryLabel : item.categoryLabel;
            const Icon = item.icon || SquaresFour;
            const navGradient = resolveNavIconGradient(item.color || 'sky');

            return (
              <Link
                key={item.id}
                href={item.href}
                className="group flex items-start gap-3.5 p-4 rounded-2xl border border-border/60 bg-card/80 hover:bg-accent/50 hover:border-primary/30 transition-all duration-150"
              >
                <div className="size-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <AppIcon
                    icon={Icon as PhosphorIcon}
                    className={cn('size-5', navGradient)}
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                      <SearchHighlight text={title} query={urlQuery} />
                    </h3>
                    {isFa ? (
                      <ArrowUpLeft className="size-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
                    ) : (
                      <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
                    )}
                  </div>
                  {desc && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      <SearchHighlight text={desc} query={urlQuery} />
                    </p>
                  )}
                  <div className="pt-1 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] font-medium">
                      {catLabel}
                    </Badge>
                    <span className="text-[10px] font-mono text-muted-foreground/70 truncate">
                      {item.href}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
