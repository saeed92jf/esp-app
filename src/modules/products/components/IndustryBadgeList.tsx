'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { resolveIndustryIcon } from '../constants/industries';

interface IndustryBadgeListProps {
  items: string[];
  className?: string;
  maxItems?: number;
}

export function IndustryBadgeList({
  items,
  className,
  maxItems = 3,
}: IndustryBadgeListProps) {
  if (!items || items.length === 0) return null;
  const shown = items.slice(0, maxItems);

  return (
    <div className={cn('flex flex-wrap items-center gap-x-2.5 gap-y-1', className)}>
      {shown.map((label, idx) => {
        const IconComp = resolveIndustryIcon(label);
        return (
          <span
            key={`${label}-${idx}`}
            className="inline-flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground"
          >
            <IconComp weight="duotone" className="h-3.5 w-3.5 shrink-0 text-primary/80" />
            <span className="truncate">{label}</span>
          </span>
        );
      })}
    </div>
  );
}
