'use client';

import React from 'react';
import {
  Buildings,
  Drop,
  Factory,
  Flame,
  Flask,
  Leaf,
  Lightning,
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

interface IndustryBadgeListProps {
  items: string[];
  className?: string;
  maxItems?: number;
}

function getIndustryIcon(label: string) {
  const s = label.toLowerCase();
  if (s.includes('field') || s.includes('میادین') || s.includes('oil & gas fields')) {
    return Flame;
  }
  if (s.includes('refinery') || s.includes('پالایشگاه')) {
    return Factory;
  }
  if (s.includes('chemical') || s.includes('petrochemical') || s.includes('شیمیایی') || s.includes('پتروشیمی')) {
    return Flask;
  }
  if (s.includes('water') || s.includes('wastewater') || s.includes('آب') || s.includes('فاضلاب')) {
    return Drop;
  }
  if (s.includes('power') || s.includes('نیروگاه')) {
    return Lightning;
  }
  if (s.includes('food') || s.includes('غذایی') || s.includes('bio') || s.includes('env')) {
    return Leaf;
  }
  return Buildings;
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
        const IconComp = getIndustryIcon(label);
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
