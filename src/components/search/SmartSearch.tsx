// src/components/search/SmartSearch.tsx
"use client";

import * as React from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { useLocale } from "next-intl";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { detectKeyboardLayoutMistake } from "@/core/search/keyboard-layout";
import { SEARCH_CONFIG } from "@/core/search/search-config";

export interface SmartSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
  className?: string;
  inputClassName?: string;
  showKeyboardHint?: boolean;
  autoFocus?: boolean;
}

/**
 * Unified Local Search input with debounced input, clear button, RTL/LTR support,
 * and automatic bidirectional keyboard-layout mistake hint.
 */
export function SmartSearch({
  value,
  onChange,
  placeholder,
  debounceMs = SEARCH_CONFIG.localDebounceMs,
  className,
  inputClassName,
  showKeyboardHint = true,
  autoFocus = false,
}: SmartSearchProps) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const [localVal, setLocalVal] = React.useState(value);

  React.useEffect(() => {
    setLocalVal(value);
  }, [value]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (localVal !== value) {
        onChange(localVal);
      }
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [localVal, value, onChange, debounceMs]);

  const kbHint = React.useMemo(() => {
    if (!showKeyboardHint || localVal.trim().length < 2) return null;
    const res = detectKeyboardLayoutMistake(localVal);
    if (res.changed && res.confidence >= SEARCH_CONFIG.keyboardCorrectionMinConfidence) {
      return res;
    }
    return null;
  }, [localVal, showKeyboardHint]);

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="relative flex items-center">
        <MagnifyingGlass
          className="pointer-events-none absolute start-3 size-4 text-muted-foreground"
          weight="duotone"
        />
        <Input
          value={localVal}
          onChange={(e) => setLocalVal(e.target.value)}
          placeholder={placeholder ?? (isFa ? "جستجو..." : "Search...")}
          autoFocus={autoFocus}
          className={cn("ps-9 pe-8", inputClassName)}
        />
        {localVal && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              setLocalVal("");
              onChange("");
            }}
            aria-label={isFa ? "پاک کردن جستجو" : "Clear search"}
            className="absolute end-1 size-7 rounded-full text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </Button>
        )}
      </div>

      {kbHint && (
        <div className="flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
          <span>{isFa ? "احتمالاً منظورتان:" : "Did you mean:"}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setLocalVal(kbHint.converted);
              onChange(kbHint.converted);
            }}
            className="h-5 px-1.5 text-[11px] font-medium text-primary hover:bg-primary/10 rounded"
          >
            {kbHint.converted}
          </Button>
        </div>
      )}
    </div>
  );
}
