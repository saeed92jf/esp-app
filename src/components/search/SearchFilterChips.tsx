// src/components/search/SearchFilterChips.tsx
"use client";

import * as React from "react";
import { X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SearchFilterChip } from "@/core/search/search-types";

interface SearchFilterChipsProps {
  chips: SearchFilterChip[];
  activeIds?: string[];
  onToggle?: (chip: SearchFilterChip) => void;
  onRemove?: (id: string) => void;
  onClearAll?: () => void;
  isFa?: boolean;
  className?: string;
}

export function SearchFilterChips({
  chips,
  activeIds,
  onToggle,
  onRemove,
  onClearAll,
  isFa = false,
  className,
}: SearchFilterChipsProps) {
  if (!chips || chips.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {chips.map((chip) => {
        const isActive = activeIds ? activeIds.includes(chip.id) : true;
        const label = isFa && chip.labelFa ? chip.labelFa : chip.label;

        return (
          <Button
            key={chip.id}
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => (onToggle ? onToggle(chip) : onRemove?.(chip.id))}
            className={cn(
              "h-7 rounded-full px-2.5 text-[11px] font-medium border transition-colors gap-1",
              isActive
                ? "bg-primary/12 text-primary border-primary/30 hover:bg-primary/20"
                : "bg-muted/40 text-muted-foreground border-border/60 hover:bg-muted/70 hover:text-foreground"
            )}
          >
            <span>{label}</span>
            {onRemove && isActive && (
              <X
                className="size-3 opacity-75 hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(chip.id);
                }}
              />
            )}
          </Button>
        );
      })}

      {onClearAll && (activeIds ? activeIds.length > 0 : chips.length > 1) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClearAll}
          className="h-7 rounded-full px-2 text-[11px] font-normal text-muted-foreground hover:text-destructive"
        >
          {isFa ? "پاک کردن فیلترها" : "Clear all"}
        </Button>
      )}
    </div>
  );
}
