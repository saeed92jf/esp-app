// src/components/search/SearchEmptyState.tsx
"use client";

import * as React from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SearchEmptyStateProps {
  query?: string;
  suggestion?: string;
  onApplySuggestion?: (q: string) => void;
  isFa?: boolean;
  className?: string;
}

export function SearchEmptyState({
  query,
  suggestion,
  onApplySuggestion,
  isFa = false,
  className,
}: SearchEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-8 px-4 text-center space-y-2.5",
        className
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-muted/70 text-muted-foreground">
        <MagnifyingGlass className="size-5" weight="duotone" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">
          {query
            ? isFa
              ? `نتیجه‌ای برای «${query}» پیدا نشد`
              : `No results found for "${query}"`
            : isFa
              ? "عبارت مورد نظر را جستجو کنید"
              : "Type to search across ESP CORE"}
        </p>
        <p className="text-xs text-muted-foreground">
          {isFa
            ? "می‌توانید به فارسی، انگلیسی یا حتی با کد تجهیز جستجو کنید."
            : "Search in English, Persian, technical terms, or identifiers."}
        </p>
      </div>
      {suggestion && onApplySuggestion && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onApplySuggestion(suggestion)}
          className="rounded-full text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
        >
          <span>{isFa ? `جستجو برای: ${suggestion}` : `Try searching: ${suggestion}`}</span>
        </Button>
      )}
    </div>
  );
}
