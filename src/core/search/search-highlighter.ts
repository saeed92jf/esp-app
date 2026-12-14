// src/core/search/search-highlighter.ts
// ─────────────────────────────────────────────────────────────────────────────
// Shared Highlighting Engine (Persian/Arabic/Digit/ZWNJ/Keyboard-Layout Safe)

import { detectKeyboardLayoutMistake } from "./keyboard-layout";
import { normalizeSearchText } from "./search-normalizer";

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildBilingualTokenPattern(token: string): string {
  const clean = token.replace(/[\u200c\u200d]/g, "");
  if (!clean) return "";

  let pattern = escapeRegExp(clean)
    .replace(/[یي]/g, "[یي]")
    .replace(/[کك]/g, "[کك]")
    .replace(/[آأإاٱ]/g, "[آأإاٱ]")
    .replace(/[هة]/g, "[هة]")
    .replace(/[0-9۰-۹٠-٩]/g, (ch) => {
      let digitIdx = ch.charCodeAt(0) - 48;
      if (digitIdx < 0 || digitIdx > 9) digitIdx = ch.charCodeAt(0) - 0x06f0;
      if (digitIdx < 0 || digitIdx > 9) digitIdx = ch.charCodeAt(0) - 0x0660;
      if (digitIdx >= 0 && digitIdx <= 9) {
        return `[${digitIdx}${PERSIAN_DIGITS[digitIdx]}${ARABIC_DIGITS[digitIdx]}]`;
      }
      return ch;
    });

  if (/[\u0600-\u06FF]/.test(clean)) {
    pattern = pattern.replace(
      /([\u0600-\u06FF]|\[[^\]]+\])(?=[\u0600-\u06FF\[])/g,
      "$1\u200c?"
    );
  }

  return pattern;
}

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

export function splitHighlightSegments(
  text: string,
  query: string,
  options: { includeKeyboardVariant?: boolean } = {}
): HighlightSegment[] {
  if (!text) return [];
  const trimmed = query.trim();
  if (!trimmed) return [{ text, highlighted: false }];

  const rawTokens = trimmed
    .replace(/"([^"]+)"/g, "$1")
    .split(/\s+/)
    .map((t) => t.replace(/^-/, "").trim())
    .filter((t) => t.length > 0 && !/^[a-zA-Z_]+(:|>=|<=|>|<)/.test(t));

  if (options.includeKeyboardVariant) {
    const kb = detectKeyboardLayoutMistake(trimmed);
    if (kb.changed && kb.converted) {
      for (const t of kb.converted.split(/\s+/)) {
        if (t.trim()) rawTokens.push(t.trim());
      }
    }
  }

  const patterns = rawTokens
    .map(buildBilingualTokenPattern)
    .filter(Boolean);

  if (patterns.length === 0) {
    return [{ text, highlighted: false }];
  }

  try {
    const regex = new RegExp(`(${patterns.join("|")})`, "gi");
    const parts = text.split(regex);
    const normalizedSet = new Set(
      rawTokens.map((t) => normalizeSearchText(t, { collapseZwnj: true })).filter(Boolean)
    );

    return parts
      .filter((p) => p.length > 0)
      .map((part) => {
        const normPart = normalizeSearchText(part, { collapseZwnj: true });
        const isHit =
          normalizedSet.has(normPart) ||
          Array.from(normalizedSet).some((nt) => nt === normPart);
        return { text: part, highlighted: isHit };
      });
  } catch {
    return [{ text, highlighted: false }];
  }
}
