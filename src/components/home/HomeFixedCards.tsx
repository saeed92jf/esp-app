'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { motion, type Variants } from 'motion/react';
import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

export interface FixedHomeCardItem {
  id: string;
  href: string;
  titleEn: string;
  titleFa: string;
  subtitleEn: string;
  subtitleFa: string;
  icon: PhosphorIcon;
}

const defaultVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};

export function HomeFixedCards({
  cards,
  className,
  variants = defaultVariants,
}: {
  cards: FixedHomeCardItem[];
  className?: string;
  variants?: Variants;
}) {
  const locale = useLocale();
  const isFa = locale === 'fa';

  if (!cards || cards.length === 0) return null;

  return (
    <motion.div
      variants={variants}
      className={cn(
        'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5 w-full max-w-[820px] mx-auto mt-8 sm:mt-10',
        className
      )}
    >
      {cards.map((card) => {
        const CardIcon = card.icon;
        return (
          <Link
            key={card.id}
            href={card.href}
            onPointerEnter={(e: React.PointerEvent<HTMLAnchorElement>) => {
              const rect = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty('--ink-x', `${e.clientX - rect.left}px`);
              e.currentTarget.style.setProperty('--ink-y', `${e.clientY - rect.top}px`);
            }}
            onPointerLeave={(e: React.PointerEvent<HTMLAnchorElement>) => {
              const rect = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty('--ink-x', `${e.clientX - rect.left}px`);
              e.currentTarget.style.setProperty('--ink-y', `${e.clientY - rect.top}px`);
            }}
            className="group relative flex flex-col items-center justify-center text-center gap-2 rounded-2xl border border-border/65 bg-card/85 dark:bg-card/70 backdrop-blur-md px-3.5 py-4 overflow-hidden active:scale-[0.98] transition-transform duration-150 transform-gpu last:col-span-2 sm:last:col-span-1"
          >
            <span
              aria-hidden="true"
              style={{ left: 'var(--ink-x, 50%)', top: 'var(--ink-y, 50%)' }}
              className="pointer-events-none absolute w-[240%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/80 dark:bg-accent/60 scale-0 group-hover:scale-100 transition-transform duration-300 ease-out will-change-transform transform-gpu"
            />
            <CardIcon
              className="relative z-10 size-7 sm:size-8 shrink-0 text-slate-500 dark:text-slate-400"
              weight="duotone"
            />
            <div className="relative z-10 min-w-0 w-full space-y-0.5">
              <div className="text-[13px] sm:text-sm font-normal tracking-tight text-foreground truncate">
                {isFa ? card.titleFa : card.titleEn}
              </div>
              <div className="text-[11px] font-normal text-muted-foreground truncate">
                {isFa ? card.subtitleFa : card.subtitleEn}
              </div>
            </div>
          </Link>
        );
      })}
    </motion.div>
  );
}
