// src/components/search/SearchRecentItems.tsx
"use client";

import * as React from "react";
import { ClockCounterClockwise, Trash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RecentSearchEntry } from "@/core/search/search-types";

interface SearchRecentItemsProps {
  items: RecentSearchEntry[];
  onSelect: (query: string) => void;
  onClear: () => void;
  isFa?: boolean;
  className?: string;
}

export function SearchRecentItems({
  items,
  onSelect,
  onClear,
  isFa = false,
  className,
}: SearchRecentItemsProps) {
  if (!items || items.length === 0) return null;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
          <ClockCounterClockwise className="size-3.5" weight="duotone" />
          <span>{isFa ? "جستجوهای اخیر" : "Recent Searches"}</span>
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="h-6 px-2 text-[11px] font-normal text-muted-foreground hover:text-destructive gap-1"
        >
          <Trash className="size-3" />
          <span>{isFa ? "پاک کردن" : "Clear"}</span>
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {items.slice(0, 6).map((item) => (
          <Button
            key={item.id}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelect(item.query)}
            className="h-7 rounded-full px-3 text-xs font-normal border-border/60 bg-muted/30 hover:bg-accent"
          >
            <span className="truncate max-w-[160px]">{item.query}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
