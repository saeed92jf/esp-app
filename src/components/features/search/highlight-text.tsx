// src/components/features/search/highlight-text.tsx
import { Fragment, type ReactNode } from "react";
import { splitHighlightSegments } from "@/core/search/search-highlighter";

/**
 * Wraps every matching occurrence of `query` inside `text` with a
 * theme-aware <mark> using the centralized bilingual search highlighter.
 */
export function highlightText(text: string, query: string): ReactNode {
  if (!query || query.trim().length < 2 || !text) return text;

  const segments = splitHighlightSegments(text, query, {
    includeKeyboardVariant: true,
  });

  return segments.map((seg, index) =>
    seg.highlighted ? (
      <mark key={index} className="bg-primary/20 text-foreground rounded px-0">
        {seg.text}
      </mark>
    ) : (
      <Fragment key={index}>{seg.text}</Fragment>
    )
  );
}
