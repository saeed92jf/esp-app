// src/components/ui/bidi-text.tsx
"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { hasPersianText, splitBidiSegments } from "@/lib/bidi";

interface BidiTextProps {
  text?: string | null;
  className?: string;
  as?: "span" | "p" | "div" | "h1" | "h2" | "h3" | "h4";
  /** Fallback direction when text contains no Persian characters. Defaults to inheriting. */
  fallbackDir?: "rtl" | "ltr";
}

/**
 * Renders text following Rule 57:
 * - Any text containing Persian characters defaults to `dir="rtl"` and `text-start` (right-aligned).
 * - Inline English terms, codes, numbers, paths, and parenthetical Latin tokens inside Persian
 *   are isolated with `<bdi dir="ltr">` so word order and punctuation never scramble.
 */
export function BidiText({
  text,
  className,
  as: Tag = "span",
  fallbackDir,
}: BidiTextProps) {
  if (!text) return null;

  const isPersian = hasPersianText(text);
  const dir = isPersian ? "rtl" : fallbackDir;

  if (!isPersian) {
    return (
      <Tag dir={dir} className={className}>
        {text}
      </Tag>
    );
  }

  const segments = splitBidiSegments(text);

  return (
    <Tag
      dir="rtl"
      className={cn("text-start", className)}
      style={{ unicodeBidi: "isolate" }}
    >
      {segments.map((seg, i) =>
        seg.dir === "ltr" ? (
          <bdi key={i} dir="ltr">
            {seg.text}
          </bdi>
        ) : (
          <React.Fragment key={i}>{seg.text}</React.Fragment>
        )
      )}
    </Tag>
  );
}
