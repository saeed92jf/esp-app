// src/core/search/search-normalizer.ts
// ─────────────────────────────────────────────────────────────────────────────
// Single source of truth for Persian / Arabic / English / Digit normalization

const PERSIAN_DIGITS_MAP: Record<string, string> = {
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
};

const ARABIC_DIGITS_MAP: Record<string, string> = {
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

/**
 * Normalizes Persian, Arabic, and English text without mutating source data:
 * - Arabic Yeh (ي / ى) -> Persian Yeh (ی)
 * - Arabic Kaf (ك) -> Persian Kaf (ک)
 * - Alef variants (آ أ إ ٱ) -> ا
 * - Teh Marbuta (ة) -> ه
 * - Waw with Hamza (ؤ) -> و, Yeh with Hamza (ئ) -> ی
 * - Arabic/Persian diacritics (harakat) stripped
 * - Persian & Arabic digits -> ASCII 0-9
 * - Half-spaces (ZWNJ \u200c) -> space
 * - Punctuation normalized/collapsed, extra whitespace collapsed
 */
export function normalizeSearchText(
  input: string | null | undefined,
  options: { stripPunctuation?: boolean; collapseZwnj?: boolean } = {}
): string {
  if (!input) return "";

  const { stripPunctuation = true, collapseZwnj = false } = options;

  let out = String(input)
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ی")
    // Strip Arabic/Persian diacritics & tatweel
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    // Convert Persian & Arabic digits to ASCII
    .replace(/[۰-۹]/g, (ch) => PERSIAN_DIGITS_MAP[ch] ?? ch)
    .replace(/[٠-٩]/g, (ch) => ARABIC_DIGITS_MAP[ch] ?? ch);

  if (collapseZwnj) {
    out = out.replace(/[\u200c\u200d]/g, "");
  } else {
    out = out.replace(/[\u200c\u200d]/g, " ");
  }

  if (stripPunctuation) {
    out = out.replace(/[.,/#!$%^&*;:{}=\-_`~()\[\]"'«»؟،؛]/g, " ");
  }

  return out.replace(/\s+/g, " ").trim();
}

export function normalizeCompact(input: string | null | undefined): string {
  return normalizeSearchText(input, { stripPunctuation: true, collapseZwnj: true }).replace(
    /\s+/g,
    ""
  );
}

export function tokenizeSearchText(input: string | null | undefined): string[] {
  const normalized = normalizeSearchText(input);
  if (!normalized) return [];
  return normalized.split(" ").filter(Boolean);
}

export function containsPersianChars(text: string): boolean {
  return /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

export function containsLatinChars(text: string): boolean {
  return /[a-zA-Z]/.test(text);
}
