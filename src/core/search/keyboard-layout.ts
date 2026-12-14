// src/core/search/keyboard-layout.ts
// ─────────────────────────────────────────────────────────────────────────────
// Bidirectional Standard Persian (ISIRI 9147 / Windows) <-> US QWERTY Mapper

import type { KeyboardCorrectionResult } from "./search-types";
import { containsLatinChars, containsPersianChars } from "./search-normalizer";

const EN_TO_FA_MAP: Record<string, string> = {
  q: "ض",
  w: "ص",
  e: "ث",
  r: "ق",
  t: "ف",
  y: "غ",
  u: "ع",
  i: "ه",
  o: "خ",
  p: "ح",
  "[": "ج",
  "]": "چ",
  a: "ش",
  s: "س",
  d: "ی",
  f: "ب",
  g: "ل",
  h: "ا",
  j: "ت",
  k: "ن",
  l: "م",
  ";": "ک",
  "'": "گ",
  z: "ظ",
  x: "ط",
  c: "ز",
  v: "ر",
  b: "ذ",
  n: "د",
  m: "پ",
  ",": "و",
  ".": ".",
  "/": "/",
  H: "آ",
  M: "ئ",
  N: "د",
  C: "ژ",
};

const FA_TO_EN_MAP: Record<string, string> = {
  ض: "q",
  ص: "w",
  ث: "e",
  ق: "r",
  ف: "t",
  غ: "y",
  ع: "u",
  ه: "i",
  خ: "o",
  ح: "p",
  ج: "[",
  چ: "]",
  ش: "a",
  س: "s",
  ی: "d",
  ي: "d",
  ب: "f",
  ل: "g",
  ا: "h",
  آ: "H",
  ت: "j",
  ن: "k",
  م: "l",
  ک: ";",
  ك: ";",
  گ: "'",
  ظ: "z",
  ط: "x",
  ز: "c",
  ر: "v",
  ذ: "b",
  د: "n",
  پ: "m",
  و: ",",
  ژ: "C",
  ئ: "m",
};

/**
 * Valid short English engineering terms that must NOT be falsely flagged
 * as Persian keyboard mistakes unless a match is actually found in converted form.
 */
const VALID_EN_TECHNICAL_TOKENS = new Set([
  "esp",
  "api",
  "asme",
  "astm",
  "tema",
  "iso",
  "hse",
  "pdf",
  "dwg",
  "cad",
  "sku",
  "mto",
  "pfd",
  "pid",
  "pump",
  "tank",
  "tray",
  "flow",
  "bank",
  "task",
  "form",
  "forms",
  "user",
  "admin",
  "plant",
  "valve",
  "tower",
  "shell",
  "head",
  "steel",
  "alloy",
  "weld",
  "pipe",
  "hr",
  "qa",
  "qc",
  "it",
  "random",
  "packing",
  "structured",
  "demister",
  "ring",
  "gallery",
  "coding",
  "warehouse",
  "material",
  "assets",
  "personnel",
  "directory",
  "videos",
  "community",
  "dashboard",
  "settings",
  "profile",
  "report",
  "reports",
  "letter",
  "letters",
  "request",
  "requests",
]);

export function mapEnToFa(input: string): string {
  return Array.from(input)
    .map((ch) => EN_TO_FA_MAP[ch] ?? EN_TO_FA_MAP[ch.toLowerCase()] ?? ch)
    .join("");
}

export function mapFaToEn(input: string): string {
  return Array.from(input)
    .map((ch) => FA_TO_EN_MAP[ch] ?? ch)
    .join("");
}

/**
 * Estimates confidence that `input` was typed on the wrong keyboard layout.
 */
export function detectKeyboardLayoutMistake(
  input: string
): KeyboardCorrectionResult {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length < 2) {
    return {
      original: trimmed,
      converted: trimmed,
      direction: "none",
      confidence: 0,
      changed: false,
    };
  }

  const hasFa = containsPersianChars(trimmed);
  const hasEn = containsLatinChars(trimmed);

  // Mixed script containing ";" or "," strongly hints EN->FA mistake (e.g. "l,pv" or ";hvg")
  if (!hasFa && (hasEn || /[;,\[\]']/.test(trimmed))) {
    const converted = mapEnToFa(trimmed);
    if (converted === trimmed) {
      return {
        original: trimmed,
        converted: trimmed,
        direction: "none",
        confidence: 0,
        changed: false,
      };
    }

    const lower = trimmed.toLowerCase();
    const tokens = lower.split(/\s+/).filter(Boolean);
    const allValidTech = tokens.every((t) => VALID_EN_TECHNICAL_TOKENS.has(t));
    if (allValidTech) {
      return {
        original: trimmed,
        converted,
        direction: "en-to-fa",
        confidence: 0.15,
        changed: true,
      };
    }

    let confidence = 0.25;
    const hasEnPunctMistake = /[;,\]\[']/.test(trimmed);
    // Punctuation inside word like l,pv or ;hvg is a very strong EN->FA signal
    if (hasEnPunctMistake) confidence += 0.55;
    // No vowels in an English-looking word >= 3 chars (e.g., "slv", "l,pv", "plm")
    const noVowels = tokens.some(
      (t) => t.length >= 3 && !/[aeiouy]/i.test(t) && /[a-z]/i.test(t)
    );
    if (noVowels) confidence += 0.5;

    // Only boost for Persian vowels when there is already a strong EN->FA signal
    if ((hasEnPunctMistake || noVowels) && /[اوی]/.test(converted)) {
      confidence += 0.15;
    }

    return {
      original: trimmed,
      converted,
      direction: "en-to-fa",
      confidence: Math.min(1, confidence),
      changed: true,
    };
  }

  if (hasFa && !hasEn) {
    const converted = mapFaToEn(trimmed);
    if (converted === trimmed) {
      return {
        original: trimmed,
        converted: trimmed,
        direction: "none",
        confidence: 0,
        changed: false,
      };
    }

    let confidence = 0.4;
    // If converted English has standard vowels and readable consonant/vowel balance
    if (/[aeiou]/i.test(converted) && /^[a-z0-9\s\-_./]+$/i.test(converted)) {
      confidence += 0.3;
    }

    return {
      original: trimmed,
      converted,
      direction: "fa-to-en",
      confidence: Math.min(1, confidence),
      changed: true,
    };
  }

  return {
    original: trimmed,
    converted: trimmed,
    direction: "none",
    confidence: 0,
    changed: false,
  };
}
