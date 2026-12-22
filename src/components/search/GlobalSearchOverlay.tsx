'use client';

import * as React from 'react';
import { useLocale } from 'next-intl';
import { motion } from 'motion/react';
import { Keyboard, X, Sparkle } from '@phosphor-icons/react';
import { useRouter } from '@/i18n/navigation';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { GenericSearchBox } from '@/components/ui/generic-search-box';
import { ESP_EASING } from '@/lib/animations/hover-system';
import {
  addRecentSearch,
  detectKeyboardLayoutMistake,
  SEARCH_CONFIG,
} from '@/core/search';
import { useGlobalSearch } from './GlobalSearchContext';

export interface GlobalSearchOverlayProps {
  userId?: string;
  titleFa?: string;
  titleEn?: string;
  placeholderFa?: string;
  placeholderEn?: string;
  renderSearchBox?: (props: {
    value: string;
    onQueryChange: (q: string) => void;
    onSubmitSearch: (q: string) => void;
  }) => React.ReactNode;
}

export function GlobalSearchOverlay({
  userId,
  titleFa = 'جستجوی هوشمند ESP CORE',
  titleEn = 'ESP CORE Global Search',
  placeholderFa = 'جستجو',
  placeholderEn = 'Search',
  renderSearchBox,
}: GlobalSearchOverlayProps = {}) {
  const { isOpen, initialQuery, closeGlobalSearch } = useGlobalSearch();
  const locale = useLocale();
  const isFa = locale === 'fa';
  const router = useRouter();

  const [query, setQuery] = React.useState(initialQuery || '');

  React.useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery || '');
    }
  }, [isOpen, initialQuery]);

  const kbSuggestion = React.useMemo(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return null;
    const res = detectKeyboardLayoutMistake(trimmed);
    if (res.changed && res.confidence >= SEARCH_CONFIG.keyboardCorrectionMinConfidence) {
      return res;
    }
    return null;
  }, [query]);

  const handleSubmit = (submittedQuery: string) => {
    const trimmed = submittedQuery.trim();
    if (!trimmed) return;
    addRecentSearch(trimmed, userId, 'all');
    closeGlobalSearch();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeGlobalSearch()}>
      <DialogContent
        showCloseButton={false}
        className="w-[calc(100vw-24px)] max-w-[min(640px,calc(100vw-24px))] sm:max-w-[640px] p-0 overflow-visible rounded-[22px] sm:rounded-[26px] border border-border/60 bg-popover/95 backdrop-blur-xl shadow-[0_24px_64px_-16px_rgba(0,0,0,0.3)] top-[14%] translate-y-0"
      >
        <DialogTitle className="sr-only">
          {isFa ? titleFa : titleEn}
        </DialogTitle>

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: -8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.16, ease: ESP_EASING.standard }}
          className="w-full min-w-0 p-4 sm:p-5 space-y-3"
          dir={isFa ? 'rtl' : 'ltr'}
        >
          {/* Search Input + Close X */}
          <div className="flex items-center gap-2 w-full min-w-0">
            <div className="flex-1 min-w-0 w-0">
              {renderSearchBox ? (
                renderSearchBox({
                  value: query,
                  onQueryChange: setQuery,
                  onSubmitSearch: handleSubmit,
                })
              ) : (
                <GenericSearchBox<{ text: string; href: string }>
                  value={query}
                  historyKey="global-search-history"
                  className="w-full max-w-none"
                  placeholder={isFa ? placeholderFa : placeholderEn}
                  items={[]}
                  filterFn={() => []}
                  getItemKey={(item) => item.href}
                  onSelect={(item) => {
                    closeGlobalSearch();
                    router.push(item.href);
                  }}
                  renderItem={() => null}
                  onQueryChange={setQuery}
                  onSubmitSearch={handleSubmit}
                  compact
                  showClearButton
                  showAiModeButton={false}
                />
              )}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={closeGlobalSearch}
              aria-label={isFa ? 'بستن' : 'Close'}
              className="size-9 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </Button>
          </div>

          {/* Subtle Keyboard Layout Correction Hint */}
          {kbSuggestion && (
            <div className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
              <Keyboard className="size-3.5 text-primary shrink-0" weight="duotone" />
              <span>{isFa ? 'شاید منظورتان این بود:' : 'Did you mean:'}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setQuery(kbSuggestion.converted)}
                className="h-6 px-2 text-xs font-semibold text-primary hover:bg-primary/10 rounded-lg"
              >
                {kbSuggestion.converted}
              </Button>
            </div>
          )}

          {/* Simple Guide Footer */}
          <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Sparkle className="size-3.5 text-primary shrink-0" weight="duotone" />
              <span className="truncate">
                {isFa
                  ? 'برای جستجو Enter و برای بستن Esc بزنید'
                  : 'Press Enter to search · Esc to close'}
              </span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] shrink-0">
              <kbd className="rounded border border-border/70 bg-muted/50 px-1.5 py-0.5">Ctrl</kbd>
              <span>+</span>
              <kbd className="rounded border border-border/70 bg-muted/50 px-1.5 py-0.5">K</kbd>
            </span>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
