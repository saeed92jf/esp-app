'use client';

import React, { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Plus,
  ArrowCounterClockwise as RotateCcw,
  ArrowsOut as Expand,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { AppIcon } from '@/components/ui/app-icon';
import { IconGradients } from '@/components/ui/icon-gradients';
import { HoverIcon } from '@/components/ui/interactions';
import { cn } from '@/lib/utils';
import { type NavColor, resolveNavIconGradient } from '@/config/navigation';
import { GoogleShortcutTile } from './GoogleShortcutTile';

export const SHARED_QUICK_ACCESS_MAX = 5;

export interface SharedQuickAccessItem {
  id?: string;
  href: string;
  title?: string;
  titleFa?: string;
  labelKey?: string;
  icon?: PhosphorIcon | React.ComponentType<{ className?: string }>;
  color?: NavColor;
  badge?: string | number;
}

export interface SharedQuickAccessSectionProps {
  className?: string;
  maxItems?: number;
  items: SharedQuickAccessItem[];
  selectableItems: SharedQuickAccessItem[];
  selectedHrefs: string[];
  hydrated: boolean;
  isFull: boolean;
  toggle: (href: string) => void;
  removeShortcut: (href: string) => void;
  moveEarlier?: (href: string) => void;
  moveLater?: (href: string) => void;
  reset: () => void;
  normalizeHref?: (href: string) => string;
  resolveTitle?: (item: SharedQuickAccessItem) => string;
  resolveColor?: (item: SharedQuickAccessItem) => NavColor;
  onEditModeChange?: (editing: boolean) => void;
  onHydrated?: () => void;
}

const toolbarVariants = {
  hidden: {
    opacity: 0,
    height: 0,
    marginBottom: 0,
    transition: {
      opacity: { duration: 0.08, ease: 'easeIn' as const },
      height: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
      marginBottom: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
    },
  },
  visible: {
    opacity: 1,
    height: 'auto',
    marginBottom: 14,
    transition: {
      height: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
      opacity: { duration: 0.16, delay: 0.03, ease: 'easeOut' as const },
      marginBottom: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
    },
  },
};

const editGridVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.14,
      staggerChildren: 0.016,
      delayChildren: 0.01,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.1, ease: 'easeIn' as const },
  },
};

const cardItemVariants = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const },
  },
};

const normalRowVariants = {
  hidden: { opacity: 0, scale: 0.98 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] as const },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.08, ease: 'easeIn' as const },
  },
};

function defaultNormalizeHref(href: string): string {
  if (!href) return '';
  const cleaned = href.trim().toLowerCase().replace(/\/+$/, '');
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function SharedQuickAccessSection({
  className,
  maxItems = SHARED_QUICK_ACCESS_MAX,
  items,
  selectableItems,
  selectedHrefs,
  hydrated,
  isFull,
  toggle,
  removeShortcut,
  moveEarlier,
  moveLater,
  reset,
  normalizeHref = defaultNormalizeHref,
  resolveTitle,
  resolveColor,
  onEditModeChange,
  onHydrated,
}: SharedQuickAccessSectionProps) {
  const locale = useLocale();
  const isRtl = locale === 'fa';
  const t = useTranslations('Common');
  const tHome = useTranslations('Home');
  const [editMode, setEditMode] = useState(false);

  const handleToggleEditMode = () => {
    const next = !editMode;
    setEditMode(next);
    onEditModeChange?.(next);
  };

  React.useEffect(() => {
    if (hydrated) {
      onHydrated?.();
    }
  }, [hydrated, onHydrated]);

  const getTitle = (item: SharedQuickAccessItem) => {
    if (resolveTitle) return resolveTitle(item);
    return (isRtl ? item.titleFa || item.title : item.title) || item.labelKey || '';
  };

  const getColor = (item: SharedQuickAccessItem): NavColor => {
    if (resolveColor) return resolveColor(item);
    return item.color || 'sky';
  };

  const editHintText = t.has('quickAccess.editHint')
    ? t('quickAccess.editHint', { max: maxItems })
    : isRtl
      ? `برای شخصی‌سازی، تا حداکثر ${maxItems} میانبر انتخاب کنید`
      : `Select up to ${maxItems} shortcuts`;

  const selectedCountText = t.has('quickAccess.selectedCount')
    ? t('quickAccess.selectedCount', { count: selectedHrefs.length, max: maxItems })
    : `${selectedHrefs.length} / ${maxItems}`;

  const resetLabel = tHome.has('quickAccess.reset')
    ? tHome('quickAccess.reset')
    : isRtl
      ? 'پیش‌فرض'
      : 'Reset';

  const doneLabel = tHome.has('quickAccess.done')
    ? tHome('quickAccess.done')
    : isRtl
      ? 'تأیید'
      : 'Done';

  const expandLabel = tHome.has('quickAccess.expand')
    ? tHome('quickAccess.expand')
    : isRtl
      ? 'شخصی‌سازی'
      : 'Customize';

  return (
    <section
      aria-label="Quick Access Shortcuts"
      className={cn('w-full max-w-4xl mx-auto select-none mt-1 sm:mt-1.5', className)}
    >
      <IconGradients />
      <div className="flex flex-col items-center justify-center w-full">
        {/* EDIT MODE TOOLBAR */}
        <AnimatePresence initial={false}>
          {hydrated && editMode && (
            <motion.div
              key="edit-toolbar"
              variants={toolbarVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              className="w-full overflow-hidden"
            >
              <div className="w-full flex items-center justify-between gap-3 px-2 sm:px-4 pb-0.5">
                <div className="flex items-center gap-2 text-xs text-muted-foreground fa-num">
                  <span>{editHintText}</span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors',
                      isFull
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'bg-primary/10 text-primary'
                    )}
                  >
                    {selectedCountText}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={reset}
                    className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer rounded-lg"
                  >
                    <RotateCcw className="size-3" />
                    <span>{resetLabel}</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleToggleEditMode}
                    className="h-8 px-3.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:bg-primary/90 gap-1.5 cursor-pointer"
                  >
                    <Check className="size-3.5 stroke-[2.5]" />
                    <span>{doneLabel}</span>
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ITEMS DISPLAY AREA */}
        {!hydrated ? (
          <div className="w-full overflow-x-auto no-scrollbar py-1">
            <div className="flex flex-nowrap items-center justify-center min-w-max mx-auto gap-0">
              {Array.from({ length: maxItems }).map((_, i) => (
                <div
                  key={i}
                  className="w-[84px] sm:w-[104px] h-[96px] sm:h-[116px] p-3 sm:p-4 shrink-0"
                />
              ))}
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {editMode ? (
              <motion.div
                key="edit-grid"
                variants={editGridVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="w-full flex flex-col items-center gap-4"
              >
                {selectableItems.length === 0 ? (
                  <div className="py-4 px-4 text-center text-xs text-muted-foreground">
                    {isRtl
                      ? 'هنوز ماژولی برای افزودن به میانبرها ثبت نشده است.'
                      : 'No modules available to add as shortcuts yet.'}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full">
                    {selectableItems.map((item, index) => {
                      const title = getTitle(item);
                      const effectiveColor = getColor(item);
                      const navGradientClass = resolveNavIconGradient(effectiveColor);
                      const selectedIndex = selectedHrefs.findIndex(
                        (h) => normalizeHref(h) === normalizeHref(item.href)
                      );
                      const isItemSelected = selectedIndex !== -1;
                      const orderNumber = selectedIndex !== -1 ? selectedIndex + 1 : null;

                      return (
                        <motion.div key={item.href} variants={cardItemVariants} className="shrink-0">
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => toggle(item.href)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                toggle(item.href);
                              }
                            }}
                            style={
                              !isItemSelected
                                ? { animationDelay: `-${((index % 7) * 0.22).toFixed(2)}s` }
                                : undefined
                            }
                            className={cn(
                              'group relative flex flex-col items-center justify-start w-[84px] sm:w-[104px] h-[96px] sm:h-[116px] text-center rounded-[12px] sm:rounded-[14px] cursor-pointer transition-all duration-150 select-none overflow-hidden',
                              isItemSelected
                                ? 'border-2 border-primary bg-primary/[0.08] dark:bg-primary/[0.16] shadow-xs active:scale-95'
                                : 'animate-oscillate border-2 border-dashed border-border/90 dark:border-border/70 hover:border-primary/70 dark:hover:border-primary bg-muted/20 dark:bg-muted/30 hover:bg-muted/40 dark:hover:bg-muted/50 active:scale-95'
                            )}
                            title={title}
                          >
                            <span
                              className="absolute inset-0 rounded-[inherit] bg-accent opacity-0 transition-opacity duration-100 ease-out group-hover:opacity-100 group-hover:duration-0 pointer-events-none"
                              aria-hidden="true"
                            />

                            <AnimatePresence mode="wait" initial={false}>
                              {isItemSelected ? (
                                <motion.div
                                  key="badge-checked-numbered"
                                  initial={{ scale: 0.5, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.5, opacity: 0 }}
                                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                                  className="absolute top-1 end-1 sm:top-1.5 sm:end-1.5 h-5 sm:h-5.5 px-1.5 min-w-5 sm:min-w-5.5 rounded-full bg-primary text-primary-foreground flex items-center justify-center gap-1 shadow-xs z-20 pointer-events-none select-none"
                                >
                                  <Check className="size-2.5 sm:size-3 stroke-[2.8] shrink-0" />
                                  <span className="text-[10px] sm:text-[11px] font-bold font-mono leading-none pt-px">
                                    {orderNumber}
                                  </span>
                                </motion.div>
                              ) : (
                                <motion.div
                                  key="badge-plus"
                                  initial={{ scale: 0.5, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.5, opacity: 0 }}
                                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                                  className="absolute top-1 end-1 sm:top-1.5 sm:end-1.5 size-5 sm:size-5.5 rounded-full bg-background text-foreground/90 border border-border/80 group-hover:border-primary/70 dark:group-hover:border-primary group-hover:text-primary flex items-center justify-center shadow-xs z-20 transition-colors pointer-events-none"
                                >
                                  <Plus className="size-3 stroke-[2.2]" />
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <div className="relative z-10 flex flex-col items-center justify-start w-full h-full pt-3 sm:pt-4 pointer-events-none">
                              <div
                                className={cn(
                                  'flex size-10 sm:size-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 shadow-xs transition-colors',
                                  isItemSelected && 'bg-primary/10 dark:bg-primary/20'
                                )}
                              >
                                {item.icon ? (
                                  <AppIcon
                                    icon={item.icon as PhosphorIcon}
                                    className={cn('size-5 sm:size-6', navGradientClass)}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <span className="text-sm font-bold text-foreground/80">
                                    {title.charAt(0)}
                                  </span>
                                )}
                              </div>

                              <span
                                className={cn(
                                  'mt-2 sm:mt-3 text-[11px] sm:text-[12.5px] font-medium tracking-normal leading-tight block w-full max-w-[60px] sm:max-w-[76px] truncate text-center',
                                  isItemSelected
                                    ? 'text-foreground font-semibold'
                                    : 'text-foreground/80 font-medium'
                                )}
                              >
                                {title}
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="normal-row"
                variants={normalRowVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="w-full overflow-x-auto no-scrollbar py-1"
              >
                {items.length > 0 && (
                  <div className="flex flex-nowrap items-center justify-center min-w-max mx-auto gap-1 sm:gap-1.5">
                    {items.slice(0, maxItems).map((item, idx, visibleItems) => (
                      <GoogleShortcutTile
                        key={item.href}
                        href={item.href}
                        icon={item.icon}
                        color={getColor(item)}
                        title={getTitle(item)}
                        onEdit={handleToggleEditMode}
                        onRemove={removeShortcut}
                        onMoveEarlier={moveEarlier && idx > 0 ? () => moveEarlier(item.href) : undefined}
                        onMoveLater={
                          moveLater && idx < visibleItems.length - 1
                            ? () => moveLater(item.href)
                            : undefined
                        }
                        canMoveEarlier={idx > 0}
                        canMoveLater={idx < visibleItems.length - 1}
                      />
                    ))}
                  </div>
                )}

                {/* Customize / Expand Action Below Cards (Always visible, never hidden) */}
                <div className="mt-4 sm:mt-5 flex justify-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleToggleEditMode}
                    aria-label={expandLabel}
                    className="group h-auto gap-1.5 px-2 py-1 bg-transparent hover:bg-transparent dark:hover:bg-transparent text-xs font-normal text-muted-foreground hover:text-primary shadow-none"
                  >
                    <HoverIcon
                      intensity="medium"
                      variant="scale"
                      className="text-muted-foreground group-hover:text-primary transition-colors duration-200"
                    >
                      <Expand
                        weight="light"
                        className="size-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-115 group-hover:rotate-45"
                      />
                    </HoverIcon>
                    <span>{expandLabel}</span>
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </section>
  );
}
