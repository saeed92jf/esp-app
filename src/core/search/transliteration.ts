// src/core/search/transliteration.ts
// ─────────────────────────────────────────────────────────────────────────────
// Bidirectional Persian <-> English (Finglish & Technical) Transliteration

import { containsLatinChars, containsPersianChars, normalizeSearchText } from "./search-normalizer";

const TRANSLITERATION_PAIRS: ReadonlyArray<[string, string]> = [
  ["پمپ", "pump"],
  ["ولو", "valve"],
  ["مخزن", "makhzan"],
  ["برج", "borj"],
  ["سینی", "sini"],
  ["فیلتر", "filter"],
  ["متریال", "material"],
  ["کدینگ", "coding"],
  ["اسست", "asset"],
  ["تجهیزات", "tajhizat"],
  ["انبار", "anbar"],
  ["پروژه", "porozhe"],
  ["پروژه", "project"],
  ["وظایف", "vazayef"],
  ["تسک", "task"],
  ["پرسنل", "personel"],
  ["کاربر", "karbar"],
  ["مشتری", "moshtari"],
  ["کارفرما", "karfarma"],
  ["مهندسی", "mohandesi"],
  ["استاندارد", "standard"],
  ["دیتاشیت", "datasheet"],
  ["گالری", "gallery"],
  ["فلوچارت", "flowchart"],
  ["مناقصه", "monaghese"],
  ["قرارداد", "gharardad"],
  ["بازرسی", "bazresi"],
  ["جوشکاری", "jooshkari"],
  ["فولاد", "foolad"],
  ["آلیاژ", "aliazh"],
  ["فشار", "feshar"],
  ["حرارت", "hararat"],
  ["مبدل", "mobadel"],
  ["فرم", "form"],
  ["نامه", "nameh"],
  ["گزارش", "gozaresh"],
  ["سازمان", "sazman"],
  ["تامین", "tamin"],
  ["شرکت", "sherkat"],
  ["صنعتی", "sanati"],
  ["پتروشیمی", "petroshimi"],
  ["پالایشگاه", "palayeshgah"],
];

const FA_TO_LATIN_CHAR: Record<string, string> = {
  ا: "a",
  ب: "b",
  پ: "p",
  ت: "t",
  ث: "s",
  ج: "j",
  چ: "ch",
  ح: "h",
  خ: "kh",
  د: "d",
  ذ: "z",
  ر: "r",
  ز: "z",
  ژ: "zh",
  س: "s",
  ش: "sh",
  ص: "s",
  ض: "z",
  ط: "t",
  ظ: "z",
  ع: "a",
  غ: "gh",
  ف: "f",
  ق: "gh",
  ک: "k",
  گ: "g",
  ل: "l",
  م: "m",
  ن: "n",
  و: "o",
  ه: "h",
  ی: "i",
};

const PAIRS_FA_TO_EN = new Map<string, string[]>();
const PAIRS_EN_TO_FA = new Map<string, string[]>();

for (const [fa, en] of TRANSLITERATION_PAIRS) {
  const nFa = normalizeSearchText(fa);
  const nEn = normalizeSearchText(en);
  PAIRS_FA_TO_EN.set(nFa, [...(PAIRS_FA_TO_EN.get(nFa) ?? []), nEn]);
  PAIRS_EN_TO_FA.set(nEn, [...(PAIRS_EN_TO_FA.get(nEn) ?? []), nFa]);
}

export function phoneticPersianToLatin(input: string): string {
  const norm = normalizeSearchText(input);
  return Array.from(norm)
    .map((ch) => FA_TO_LATIN_CHAR[ch] ?? ch)
    .join("");
}

export function getTransliterationVariants(input: string): string[] {
  const norm = normalizeSearchText(input);
  if (!norm) return [];

  const variants = new Set<string>();
  const tokens = norm.split(" ").filter(Boolean);

  for (const token of tokens) {
    if (containsPersianChars(token)) {
      for (const v of PAIRS_FA_TO_EN.get(token) ?? []) variants.add(v);
      const phonetic = phoneticPersianToLatin(token);
      if (phonetic && phonetic !== token) variants.add(phonetic);
    } else if (containsLatinChars(token)) {
      for (const v of PAIRS_EN_TO_FA.get(token) ?? []) variants.add(v);
    }
  }

  return Array.from(variants);
}
