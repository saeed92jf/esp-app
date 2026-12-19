'use client';

import React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
  useQuickAccess,
  QUICK_ACCESS_MAX,
  ALL_SELECTABLE_ITEMS,
  normalizeHref,
} from '@/hooks/use-quick-access';
import { NAVIGATION, type NavColor } from '@/config/navigation';
import {
  SharedQuickAccessSection,
  type SharedQuickAccessItem,
} from './SharedQuickAccessSection';

interface QuickAccessSectionProps {
  className?: string;
  maxItems?: number;
  onEditModeChange?: (editing: boolean) => void;
  onHydrated?: () => void;
}

export function QuickAccessSection({
  className,
  maxItems = QUICK_ACCESS_MAX,
  onEditModeChange,
  onHydrated,
}: QuickAccessSectionProps) {
  const locale = useLocale();
  const isRtl = locale === 'fa';
  const tItems = useTranslations('Menu.items');

  const {
    items,
    hydrated,
    isFull,
    toggle,
    removeShortcut,
    moveEarlier,
    moveLater,
    reset,
    selectedHrefs,
  } = useQuickAccess();

  const resolveTitle = (item: SharedQuickAccessItem) => {
    let title = item.title || item.labelKey || '';
    try {
      if (item.labelKey) {
        title = isRtl
          ? item.titleFa || tItems(item.labelKey)
          : item.title || tItems(item.labelKey);
      } else {
        title = isRtl ? item.titleFa || item.title || '' : item.title || '';
      }
    } catch {}
    return title;
  };

  const resolveColor = (item: SharedQuickAccessItem): NavColor => {
    const group = NAVIGATION.find(
      (g) => g.href === item.href || g.items.some((i) => i.href === item.href)
    );
    return (item.color ?? group?.color ?? 'sky') as NavColor;
  };

  return (
    <SharedQuickAccessSection
      className={className}
      maxItems={maxItems}
      items={items}
      selectableItems={ALL_SELECTABLE_ITEMS}
      selectedHrefs={selectedHrefs}
      hydrated={hydrated}
      isFull={isFull}
      toggle={toggle}
      removeShortcut={removeShortcut}
      moveEarlier={moveEarlier}
      moveLater={moveLater}
      reset={reset}
      normalizeHref={normalizeHref}
      resolveTitle={resolveTitle}
      resolveColor={resolveColor}
      onEditModeChange={onEditModeChange}
      onHydrated={onHydrated}
    />
  );
}
