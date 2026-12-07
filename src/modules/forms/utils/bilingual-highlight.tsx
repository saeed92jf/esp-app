"use client";

import React from "react";

const CHAR_EQUIV: Record<string, string> = {
  "ي": "ی",
  "ى": "ی",
  "ئ": "ی",
  "ك": "ک",
  "ة": "ه",
  "ۀ": "ه",
  "أ": "ا",
  "إ": "ا",
  "آ": "ا",
  "ؤ": "و",
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

function normalizeChar(ch: string): string {
  if (ch === "\u200c" || ch === "\u200d" || ch === "\u200e" || ch === "\u200f" || ch === "\ufeff") {
    return " ";
  }
  return (CHAR_EQUIV[ch] || ch).toLowerCase();
}

export function normalizeBilingualString(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    out += normalizeChar(text[i]);
  }
  return out;
}

interface HighlightedTextProps {
  text?: string | null;
  query: string;
  extraTerms?: string[];
  className?: string;
}

/**
 * Highlights matching raw & bilingual-expanded search terms inside text while
 * normalizing Arabic/Persian letters and Persian/English digits accurately.
 */
export function HighlightedText({
  text,
  query,
  extraTerms = [],
  className,
}: HighlightedTextProps) {
  if (!text) return null;
  const trimmedQ = query.trim();
  if (!trimmedQ && extraTerms.length === 0) {
    return <span className={className}>{text}</span>;
  }

  // Build deduplicated lowercase normalized terms sorted longest-first
  const rawTokens = trimmedQ
    .split(/\s+/)
    .map((t) => normalizeBilingualString(t.trim()))
    .filter((t) => t.length >= 1);

  const termSet = new Set<string>([...rawTokens]);
  for (const et of extraTerms) {
    const norm = normalizeBilingualString(String(et || "").trim());
    if (norm.length >= 2) termSet.add(norm);
  }
  const terms = Array.from(termSet).sort((a, b) => b.length - a.length);
  if (terms.length === 0) {
    return <span className={className}>{text}</span>;
  }

  // Map normalized characters back to original text indices (ignoring zero-width separators in compact match)
  const normChars: string[] = [];
  const origIndices: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const nc = normalizeChar(text[i]);
    if (text[i] === "\u200c" || text[i] === "\u200d") {
      normChars.push(" ");
    } else {
      normChars.push(nc);
    }
    origIndices.push(i);
  }
  const normText = normChars.join("");

  const ranges: Array<[number, number]> = [];
  for (const term of terms) {
    if (!term) continue;
    let startAt = 0;
    while (startAt < normText.length) {
      const idx = normText.indexOf(term, startAt);
      if (idx === -1) break;
      const origStart = origIndices[idx];
      const origEnd = origIndices[idx + term.length - 1] + 1;
      ranges.push([origStart, origEnd]);
      startAt = idx + term.length;
    }
  }

  if (ranges.length === 0) {
    return <span className={className}>{text}</span>;
  }

  // Merge overlapping match intervals
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (!last || r[0] > last[1]) {
      merged.push([r[0], r[1]]);
    } else {
      last[1] = Math.max(last[1], r[1]);
    }
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([s, e], i) => {
    if (s > cursor) {
      parts.push(<React.Fragment key={`t-${i}`}>{text.slice(cursor, s)}</React.Fragment>);
    }
    parts.push(
      <mark
        key={`m-${i}`}
        className="rounded-xs bg-amber-300/65 dark:bg-amber-500/35 text-foreground px-0.5 font-semibold"
      >
        {text.slice(s, e)}
      </mark>
    );
    cursor = e;
  });
  if (cursor < text.length) {
    parts.push(<React.Fragment key="tail">{text.slice(cursor)}</React.Fragment>);
  }

  return <span className={className}>{parts}</span>;
}
