'use client';

import React, { useState } from 'react';
import { motion, useMotionTemplate, useMotionValue } from 'motion/react';
import { Link } from '@/i18n/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
  DotsThreeVertical as MoreVertical,
  ArrowRight,
  ArrowLeft,
  SlidersHorizontal,
  Trash as Trash2,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type NavColor, resolveNavIconGradient } from '@/config/navigation';
import { AppIcon } from '@/components/ui/app-icon';
import { Button } from '@/components/ui/button';
import { ESP_EASING, useInteractionCapabilities } from '@/lib/animations/hover-system';

export interface GoogleShortcutTileProps {
  href: string;
  icon?: PhosphorIcon | React.ComponentType<{ className?: string }>;
  color?: NavColor;
  title: string;
  onEdit?: () => void;
  onRemove?: (href: string) => void;
  onMoveEarlier?: () => void;
  onMoveLater?: () => void;
  canMoveEarlier?: boolean;
  canMoveLater?: boolean;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
}

export function GoogleShortcutTile({
  href,
  icon: Icon,
  color = 'sky',
  title,
  onEdit,
  onRemove,
  onMoveEarlier,
  onMoveLater,
  canMoveEarlier,
  canMoveLater,
  onClick,
  className,
}: GoogleShortcutTileProps) {
  const t = useTranslations('Home');
  const locale = useLocale();
  const isRtl = locale === 'fa';
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navGradientClass = resolveNavIconGradient(color);
  const { allowMotion, allowPointerEffects } = useInteractionCapabilities();

  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);
  const spotlightOpacity = useMotionValue(0);
  const spotlightBg = useMotionTemplate`radial-gradient(120px circle at ${mouseX}px ${mouseY}px, rgba(2, 132, 199, 0.14), transparent 75%)`;

  const editLabel = isRtl
    ? 'ویرایش و چیدمان'
    : t.has('quickAccess.editCards')
      ? t('quickAccess.editCards')
      : 'Edit & reorder';
  const deleteLabel = t.has('quickAccess.delete')
    ? t('quickAccess.delete')
    : isRtl
      ? 'حذف'
      : 'Remove';

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <Link
      href={href}
      onClick={handleClick}
      onPointerEnter={(e) => {
        if (!allowPointerEffects) return;
        const rect = e.currentTarget.getBoundingClientRect();
        mouseX.set(e.clientX - rect.left);
        mouseY.set(e.clientY - rect.top);
        spotlightOpacity.set(1);
      }}
      onPointerMove={(e) => {
        if (!allowPointerEffects) return;
        const rect = e.currentTarget.getBoundingClientRect();
        mouseX.set(e.clientX - rect.left);
        mouseY.set(e.clientY - rect.top);
      }}
      onPointerLeave={() => {
        spotlightOpacity.set(0);
      }}
      className={cn(
        'group relative flex flex-col items-center justify-start w-[84px] sm:w-[104px] h-[96px] sm:h-[116px] shrink-0 focus:outline-none text-center rounded-[12px] sm:rounded-[14px] overflow-visible hover:z-30 focus-visible:z-30 bg-transparent active:scale-95 [&:has(button:active)]:scale-100 transition-transform duration-150 transform-gpu cursor-pointer',
        isMenuOpen && 'z-30',
        className
      )}
    >
      {/* 3-dots More Actions Button */}
      {(onRemove || onEdit || onMoveEarlier || onMoveLater) && (
        <div
          className={cn(
            'absolute top-1 end-1 z-30 transition-opacity duration-100 ease-out',
            isMenuOpen
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
          )}
          onPointerDown={(e) => {
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <DropdownMenu modal={false} open={isMenuOpen} onOpenChange={setIsMenuOpen} dir={isRtl ? 'rtl' : 'ltr'}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={cn(
                  'size-6 rounded-full flex items-center justify-center transition-colors duration-150 outline-none cursor-pointer',
                  'bg-transparent text-slate-600 dark:text-slate-300 hover:text-foreground',
                  'hover:bg-black/10 dark:hover:bg-white/15',
                  isMenuOpen && 'bg-black/10 dark:bg-white/15 text-foreground'
                )}
                aria-label="Options"
                onPointerDown={(e) => {
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              >
                <MoreVertical weight="bold" className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align={isRtl ? 'start' : 'end'}
              side="bottom"
              sideOffset={4}
              className="w-40 p-1 rounded-xl shadow-lg border border-border/50 bg-popover z-50 text-xs data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-120 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-100"
              onClick={(e) => e.stopPropagation()}
            >
              {onMoveEarlier && canMoveEarlier && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onMoveEarlier();
                  }}
                  className="px-2.5 py-1.5 text-xs font-normal rounded-lg cursor-pointer transition-colors gap-2 w-full justify-start"
                >
                  {isRtl ? (
                    <ArrowRight weight="light" className="size-3.5 text-primary" />
                  ) : (
                    <ArrowLeft weight="light" className="size-3.5 text-primary" />
                  )}
                  <span>{isRtl ? 'انتقال به راست (جلو)' : 'Move earlier'}</span>
                </DropdownMenuItem>
              )}

              {onMoveLater && canMoveLater && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onMoveLater();
                  }}
                  className="px-2.5 py-1.5 text-xs font-normal rounded-lg cursor-pointer transition-colors gap-2 w-full justify-start"
                >
                  {isRtl ? (
                    <ArrowLeft weight="light" className="size-3.5 text-primary" />
                  ) : (
                    <ArrowRight weight="light" className="size-3.5 text-primary" />
                  )}
                  <span>{isRtl ? 'انتقال به چپ (عقب)' : 'Move later'}</span>
                </DropdownMenuItem>
              )}

              {onEdit && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onEdit();
                  }}
                  className="px-2.5 py-1.5 text-xs font-normal rounded-lg cursor-pointer transition-colors gap-2 w-full justify-start"
                >
                  <SlidersHorizontal weight="light" className="size-3.5 text-muted-foreground" />
                  <span>{editLabel}</span>
                </DropdownMenuItem>
              )}

              {onRemove && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onRemove(href);
                  }}
                  className="px-2.5 py-1.5 text-xs font-normal rounded-lg cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10 transition-colors gap-2 w-full justify-start"
                >
                  <Trash2 weight="light" className="size-3.5" />
                  <span>{deleteLabel}</span>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      {/* Content Container */}
      <motion.div
        whileHover={allowMotion ? { y: -2 } : undefined}
        animate={allowMotion && isMenuOpen ? { y: -2 } : undefined}
        transition={{ duration: 0.24, ease: ESP_EASING.smooth }}
        className="relative z-10 flex flex-col items-center justify-start w-full min-h-full pt-3 sm:pt-4 pb-2 px-1 rounded-[12px] sm:rounded-[14px] pointer-events-none transform-gpu"
      >
        <span
          className={cn(
            'absolute inset-0 rounded-[inherit] overflow-hidden border border-transparent group-hover:border-primary/20 transition-[border-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:duration-200 group-hover:shadow-sm pointer-events-none',
            isMenuOpen && 'border-primary/20 shadow-sm'
          )}
          aria-hidden="true"
        >
          <span
            className={cn(
              'absolute inset-0 rounded-[inherit] bg-accent/85 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:duration-200 will-change-[opacity]',
              isMenuOpen && 'opacity-100'
            )}
          />
          {allowPointerEffects && (
            <motion.span
              className="absolute inset-0 rounded-[inherit] transition-opacity duration-400"
              style={{ background: spotlightBg, opacity: spotlightOpacity }}
            />
          )}
        </span>

        {/* Google Circular Icon Bubble */}
        <div className="relative z-10 flex size-10 sm:size-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 shadow-xs shrink-0">
          {Icon && (
            <AppIcon
              icon={Icon as PhosphorIcon}
              className={cn('size-5 sm:size-6', navGradientClass)}
              aria-hidden="true"
            />
          )}
        </div>

        {/* Shortcut Title */}
        <span
          className={cn(
            'relative z-10 mt-2 sm:mt-3 text-[11px] sm:text-[12.5px] font-medium tracking-normal text-foreground/90 leading-tight block w-full max-w-[66px] sm:max-w-[80px] group-hover:max-w-[78px] sm:group-hover:max-w-[94px] truncate group-hover:whitespace-normal group-hover:overflow-visible group-hover:text-clip group-hover:break-words text-center',
            isMenuOpen && 'max-w-[78px] sm:max-w-[94px] whitespace-normal overflow-visible text-clip break-words'
          )}
          title={title}
        >
          {title}
        </span>
      </motion.div>
    </Link>
  );
}
