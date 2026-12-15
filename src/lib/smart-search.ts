// src/modules/customers/utils/smart-search.ts
import React from "react";

// Standard Iranian Persian <-> English QWERTY keyboard map
const EN_TO_FA_MAP: Record<string, string> = {
  q: "ض", w: "ص", e: "ث", r: "ق", t: "ف", y: "غ", u: "ع", i: "ه", o: "خ", p: "ح", "[": "ج", "]": "چ",
  a: "ش", s: "س", d: "ی", f: "ب", g: "ل", h: "ا", j: "ت", k: "ن", l: "م", ";": "ک", "'": "گ",
  z: "ظ", x: "ط", c: "ز", v: "ر", b: "ذ", n: "د", m: "پ", ",": "و",
  H: "آ", C: "ژ",
};

const FA_TO_EN_MAP: Record<string, string> = {};
for (const [en, fa] of Object.entries(EN_TO_FA_MAP)) {
  if (!FA_TO_EN_MAP[fa]) {
    FA_TO_EN_MAP[fa] = en.toLowerCase();
  }
}
FA_TO_EN_MAP["آ"] = "h";
FA_TO_EN_MAP["ئ"] = "m";
FA_TO_EN_MAP["ي"] = "d";
FA_TO_EN_MAP["ك"] = ";";

/** Normalize Persian/Arabic characters, ZWNJ, punctuation, and lowercase. */
export function normalizeSearchText(text: string): string {
  if (!text) return "";
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // Arabic diacritics & tatweel
    .replace(/\u200c/g, " ")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/[أإآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function convertEnToFaKeyboard(input: string): string {
  let out = "";
  for (const ch of input) {
    out += EN_TO_FA_MAP[ch] ?? EN_TO_FA_MAP[ch.toLowerCase()] ?? ch;
  }
  return out;
}

export function convertFaToEnKeyboard(input: string): string {
  let out = "";
  for (const ch of input) {
    out += FA_TO_EN_MAP[ch] ?? ch;
  }
  return out;
}

export interface SearchVariants {
  raw: string;
  normalized: string;
  enToFa?: string;
  faToEn?: string;
  terms: string[];
  altTerms: string[];
  keyboardHint?: string;
}

/** Build normalized query + keyboard-flipped variants for bilingual search. */
export function buildSearchVariants(query: string): SearchVariants {
  const raw = (query || "").trim();
  const normalized = normalizeSearchText(raw);
  if (!raw) {
    return { raw: "", normalized: "", terms: [], altTerms: [] };
  }

  const hasLatin = /[a-zA-Z]/.test(raw);
  const hasPersian = /[\u0600-\u06FF]/.test(raw);

  const enToFa = hasLatin && !hasPersian ? normalizeSearchText(convertEnToFaKeyboard(raw)) : undefined;
  const faToEn = hasPersian && !hasLatin ? normalizeSearchText(convertFaToEnKeyboard(raw)) : undefined;

  const terms = normalized.split(" ").filter(Boolean);
  const altSource = enToFa || faToEn || "";
  const altTerms = altSource ? altSource.split(" ").filter(Boolean) : [];

  return {
    raw,
    normalized,
    enToFa,
    faToEn,
    terms,
    altTerms,
    keyboardHint: enToFa || faToEn,
  };
}

/** Fast bounded Levenshtein distance (returns maxDist + 1 early if exceeded). */
function boundedLevenshtein(a: string, b: string, maxDist: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb];
}

function matchesTokenList(term: string, normHaystack: string, tokens: string[]): boolean {
  if (!term) return true;
  // 1. Direct normalized substring match (fast path)
  if (normHaystack.includes(term)) return true;

  // 2. Fuzzy typo tolerance for words length >= 4
  if (term.length >= 4) {
    const maxDist = term.length >= 7 ? 2 : 1;
    for (const tok of tokens) {
      if (tok.length < 3) continue;
      if (Math.abs(tok.length - term.length) > maxDist) continue;
      if (boundedLevenshtein(term, tok, maxDist) <= maxDist) return true;
    }
  }
  return false;
}

export interface MatchResult {
  matched: boolean;
  viaKeyboard: boolean;
}

/** Match a haystack string against a query using normalization, keyboard fix & typo tolerance. */
export function smartMatch(haystack: string, variants: SearchVariants): MatchResult {
  if (!variants.normalized) return { matched: true, viaKeyboard: false };
  const normHay = normalizeSearchText(haystack);
  if (!normHay) return { matched: false, viaKeyboard: false };

  const tokens = normHay.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);

  // Direct / fuzzy match on primary terms
  if (variants.terms.every((t) => matchesTokenList(t, normHay, tokens))) {
    return { matched: true, viaKeyboard: false };
  }

  // Fallback: keyboard-converted terms (EN<->FA)
  if (
    variants.altTerms.length > 0 &&
    variants.altTerms.every((t) => matchesTokenList(t, normHay, tokens))
  ) {
    return { matched: true, viaKeyboard: true };
  }

  return { matched: false, viaKeyboard: false };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Highlight matched query terms (including Persian/Arabic normalization and keyboard-flipped terms)
 * inside text with a crisp <mark> badge.
 */
export function highlightText(text: string, query: string): React.ReactNode {
  if (!text || !query || !query.trim()) return text;
  const variants = buildSearchVariants(query);
  const allTerms = Array.from(
    new Set([...variants.terms, ...variants.altTerms].filter((t) => t.length >= 2))
  ).sort((a, b) => b.length - a.length);

  if (allTerms.length === 0) return text;

  // Build flexible Persian/Arabic regex patterns (ي/ی, ك/ک, آ/ا/أ/إ, ه/ة)
  const patterns = allTerms.map((term) => {
    let p = "";
    for (const ch of term) {
      if (ch === "ی" || ch === "ي") p += "[یي]";
      else if (ch === "ک" || ch === "ك") p += "[کك]";
      else if (ch === "ا" || ch === "آ" || ch === "أ" || ch === "إ") p += "[اآأإ]";
      else if (ch === "ه" || ch === "ة") p += "[هة]";
      else if (ch === " ") p += "[\\s\\u200c]+";
      else p += escapeRegExp(ch);
    }
    return p;
  });

  try {
    const union = patterns.join("|");
    const splitRegex = new RegExp(`(${union})`, "gi");
    const checkRegex = new RegExp(`^(?:${union})$`, "i");
    const parts = text.split(splitRegex);
    if (parts.length <= 1) return text;
    return parts.map((part, idx) =>
      checkRegex.test(part)
        ? React.createElement(
            "mark",
            {
              key: idx,
              className:
                "bg-amber-300/60 dark:bg-amber-400/30 text-foreground rounded-[3px] px-0.5 font-semibold",
            },
            part
          )
        : part
    );
  } catch {
    return text;
  }
}
