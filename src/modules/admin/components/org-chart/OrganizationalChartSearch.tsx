"use client";

import React from "react";
import { CaretDown as ChevronDown, CaretUp as ChevronUp, MagnifyingGlass as Search, X } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface OrganizationalChartSearchProps {
  query: string;
  onQueryChange: (val: string) => void;
  matchCount: number;
  activeMatchIndex: number;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  onClear: () => void;
  labels: {
    placeholder: string;
    clear: string;
    prev: string;
    next: string;
    matchCount: (current: number, total: number) => string;
    noMatches: string;
  };
}

export function OrganizationalChartSearch({
  query,
  onQueryChange,
  matchCount,
  activeMatchIndex,
  onPrevMatch,
  onNextMatch,
  onClear,
  labels,
}: OrganizationalChartSearchProps) {
  const hasQuery = query.trim().length > 0;

  return (
    <div className="flex items-center gap-2 flex-1 min-w-[260px] basis-[320px] max-w-full">
      <div className="relative flex-1 min-w-0">
        <Search className="size-4 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground/70 pointer-events-none" />
        <Input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={labels.placeholder}
          className="ps-9 pe-8 h-9 bg-background border-border/60 rounded-xl text-xs"
        />
        {hasQuery && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onClear}
            title={labels.clear}
            className="absolute end-1.5 top-1/2 -translate-y-1/2 size-6 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="size-3.5" />
          </Button>
        )}
      </div>

      {hasQuery && (
        <div className="flex items-center gap-1 shrink-0">
          <Badge
            variant={matchCount > 0 ? "secondary" : "outline"}
            className="text-[11px] h-7 px-2.5 rounded-lg font-medium fa-num"
          >
            {matchCount > 0
              ? labels.matchCount(activeMatchIndex + 1, matchCount)
              : labels.noMatches}
          </Badge>

          {matchCount > 1 && (
            <div className="flex items-center gap-0.5">
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                onClick={onPrevMatch}
                title={labels.prev}
                className="size-7 rounded-lg cursor-pointer"
              >
                <ChevronUp className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                onClick={onNextMatch}
                title={labels.next}
                className="size-7 rounded-lg cursor-pointer"
              >
                <ChevronDown className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
