// src/components/search/SearchSavedItems.tsx
"use client";

import * as React from "react";
import { BookmarkSimple, Trash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SavedSearchEntry } from "@/core/search/search-types";

interface SearchSavedItemsProps {
  items: SavedSearchEntry[];
  onSelect: (entry: SavedSearchEntry) => void;
  onDelete: (id: string) => void;
  isFa?: boolean;
  className?: string;
}

export function SearchSavedItems({
  items,
  onSelect,
  onDelete,
  isFa = false,
  className,
}: SearchSavedItemsProps) {
  if (!items || items.length === 0) return null;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
          <BookmarkSimple className="size-3.5 text-primary" weight="duotone" />
          <span>{isFa ? "جستجوهای ذخیره‌شده" : "Saved Searches"}</span>
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {items.slice(0, 6).map((entry) => (
          <div
            key={entry.id}
            className="inline-flex items-center rounded-full border border-primary/25 bg-primary/8 pl-2.5 pr-1 rtl:pr-2.5 rtl:pl-1 h-7 gap-1"
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onSelect(entry)}
              className="h-6 px-1 text-xs font-medium text-primary hover:bg-transparent"
            >
              <span className="truncate max-w-[140px]">{entry.name}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onDelete(entry.id)}
              aria-label={isFa ? "حذف جستجوی ذخیره شده" : "Delete saved search"}
              className="size-5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            >
              <Trash className="size-3" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
