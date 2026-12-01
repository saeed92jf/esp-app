// src/components/ui/highlight-match.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Robust Bilingual Text Highlighter for Search Queries

import React, { useMemo } from "react";
import { cn } from "@/lib/utils";

interface HighlightMatchProps {
  text: string;
  query: string;
  className?: string;
  highlightClassName?: string;
}

/**
 * Escapes regex special characters safely
 */
function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeCompare(str: string): string {
  return str
    .toLowerCase()
    .replace(/[ي]/g, "ی")
    .replace(/[ك]/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .replace(/[ة]/g, "ه")
    .replace(/\u200c/g, "")
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

/**
 * Builds a Persian/Arabic/Digit resilient regex pattern for a single token
 */
function buildBilingualPattern(token: string): string {
  const escaped = escapeRegExp(token.replace(/\u200c/g, ""));
  let pattern = escaped
    .replace(/[یي]/g, "[یي]")
    .replace(/[کك]/g, "[کك]")
    .replace(/[آأإا]/g, "[آأإا]")
    .replace(/[هة]/g, "[هة]");

  pattern = pattern.replace(/[0-9۰-۹٠-٩]/g, (ch) => {
    let digitIdx = ch.charCodeAt(0) - 48;
    if (digitIdx < 0 || digitIdx > 9) digitIdx = ch.charCodeAt(0) - 0x06f0;
    if (digitIdx < 0 || digitIdx > 9) digitIdx = ch.charCodeAt(0) - 0x0660;
    if (digitIdx >= 0 && digitIdx <= 9) {
      return `[${digitIdx}${PERSIAN_DIGITS[digitIdx]}${ARABIC_DIGITS[digitIdx]}]`;
    }
    return ch;
  });

  // Allow optional ZWNJ between consecutive letters in Persian text
  if (/[\u0600-\u06FF]/.test(token)) {
    pattern = pattern.replace(/([\u0600-\u06FF]|\[[^\]]+\])(?=[\u0600-\u06FF\[])/g, "$1\u200c?");
  }
  return pattern;
}

export function HighlightMatch({
  text,
  query,
  className,
  highlightClassName,
}: HighlightMatchProps) {
  const tokens = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    return trimmed
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
  }, [query]);

  const parts = useMemo(() => {
    if (!text) return [];
    if (tokens.length === 0) return [text];

    try {
      const patternString = `(${tokens.map(buildBilingualPattern).join("|")})`;
      const regex = new RegExp(patternString, "gi");
      return text.split(regex);
    } catch {
      return [text];
    }
  }, [text, tokens]);

  if (tokens.length === 0) {
    return <span className={className}>{text}</span>;
  }

  const normalizedTokens = tokens.map(normalizeCompare);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (!part) return null;
        const pNorm = normalizeCompare(part);
        const isMatch = normalizedTokens.some((tok) => tok && pNorm === tok);

        if (isMatch) {
          return (
            <mark
              key={index}
              className={cn(
                "rounded-xs bg-amber-300/70 dark:bg-amber-400/35 font-semibold text-foreground px-0.5 not-italic",
                highlightClassName
              )}
            >
              {part}
            </mark>
          );
        }

        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </span>
  );
}
