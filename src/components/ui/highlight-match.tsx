// src/components/ui/highlight-match.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Unified Bilingual Text Highlighter (delegates to @/core/search/search-highlighter)

import React, { useMemo } from "react";
import { cn } from "@/lib/utils";
import { splitHighlightSegments } from "@/core/search/search-highlighter";

interface HighlightMatchProps {
  text: string;
  query: string;
  className?: string;
  highlightClassName?: string;
  includeKeyboardVariant?: boolean;
}

export function HighlightMatch({
  text,
  query,
  className,
  highlightClassName,
  includeKeyboardVariant = true,
}: HighlightMatchProps) {
  const segments = useMemo(
    () => splitHighlightSegments(text, query, { includeKeyboardVariant }),
    [text, query, includeKeyboardVariant]
  );

  if (!text) return null;
  if (!query.trim()) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.highlighted ? (
          <mark
            key={idx}
            className={cn(
              "bg-primary/15 text-primary dark:bg-primary/25 dark:text-sky-300 font-semibold rounded-[2px] px-0.5 not-italic",
              highlightClassName
            )}
          >
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={idx}>{seg.text}</React.Fragment>
        )
      )}
    </span>
  );
}
