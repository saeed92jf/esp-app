// src/core/search/synonym-dictionary.ts
// ─────────────────────────────────────────────────────────────────────────────
// Centralized Extensible Technical & Business Terminology Dictionary

import { normalizeSearchText } from "./search-normalizer";

const BASE_SYNONYM_GROUPS: ReadonlyArray<string[]> = [
  ["پمپ", "pump", "pumps", "پمپاژ"],
  ["ولو", "شیر", "شیرآلات", "valve", "valves"],
  ["مخزن", "مخازن", "تحت فشار", "vessel", "pressure vessel", "tank", "storage tank", "drum"],
  ["برج", "ستون", "tower", "column", "distillation"],
  ["سینی", "tray", "trays", "sieve tray", "valve tray"],
  ["مبدل حرارتی", "مبدل", "heat exchanger", "exchanger", "tema", "shell and tube"],
  ["فیلتر", "فیلتراسیون", "filter", "filtration", "strainer"],
  ["پوسته", "شل", "shell", "cylinder"],
  ["عدسی", "کلاهک", "هد", "head", "dish head", "torispherical", "ellipsoidal"],
  ["نازل", "nozzle", "flange", "فلنج"],
  ["ضخامت", "thickness", "wall thickness", "thk"],
  ["متریال", "مواد", "فولاد", "آلیاژ", "ورق", "material", "steel", "alloy", "plate", "astm", "asme ii"],
  ["کدینگ", "کدگذاری", "کد محصول", "coding", "esp coding", "sku", "part code"],
  ["تجهیزات", "ماشین آلات", "دارایی", "اموال", "اسست", "asset", "assets", "equipment", "machinery"],
  ["انبار", "انبارداری", "موجودی", "قطعات", "warehouse", "inventory", "stock", "store"],
  ["مشتری", "مشتریان", "کارفرما", "کارفرمایان", "کلاینت", "customer", "customers", "client", "clients"],
  ["لایسنسور", "لایسنسورها", "licensor", "licensors", "technology provider"],
  ["پلنت", "مجتمع", "پتروشیمی", "پالایشگاه", "plant", "plants", "petrochemical", "refinery"],
  ["مناقصه", "مناقصات", "پیشنهاد فنی", "tender", "tenders", "proposal", "rfq", "bid"],
  ["پروژه", "پروژه‌ها", "project", "projects", "job"],
  ["وظیفه", "وظایف", "تسک", "کارتابل", "task", "tasks", "todo", "kanban"],
  ["پرسنل", "کارکنان", "همکاران", "دفترچه تلفن", "personnel", "employee", "employees", "staff", "directory", "phonebook"],
  ["فرم", "فرم‌ها", "ایزو", "form", "forms", "iso", "iso 9001"],
  ["دستورالعمل", "استاندارد", "آیین‌نامه", "guideline", "guidelines", "standard", "standards", "procedure"],
  ["دیتاشیت", "datasheet", "datasheet ai", "spec sheet"],
  ["گالری", "تصاویر", "عکس", "gallery", "photos", "images"],
  ["ویدیو", "فیلم", "آموزش", "آپارات", "video", "videos", "aparat"],
  ["واژه‌نامه", "دیکشنری", "اصطلاحات", "dictionary", "glossary"],
  ["جامعه", "انجمن", "تالار گفتگو", "community", "forum"],
];

const dynamicIndex = new Map<string, Set<string>>();

function registerGroup(terms: string[]) {
  const normalized = terms.map((t) => normalizeSearchText(t)).filter(Boolean);
  for (const term of normalized) {
    let bucket = dynamicIndex.get(term);
    if (!bucket) {
      bucket = new Set<string>();
      dynamicIndex.set(term, bucket);
    }
    for (const peer of normalized) {
      if (peer !== term) bucket.add(peer);
    }
  }
}

for (const group of BASE_SYNONYM_GROUPS) {
  registerGroup(group);
}

/**
 * Allows modules to register additional domain synonyms, abbreviations, or aliases at runtime.
 */
export function registerModuleSynonyms(groups: string[][]): void {
  for (const group of groups) {
    registerGroup(group);
  }
}

export function getSynonymsForQuery(input: string): string[] {
  const norm = normalizeSearchText(input);
  if (!norm) return [];

  const results = new Set<string>();
  const direct = dynamicIndex.get(norm);
  if (direct) {
    for (const s of direct) results.add(s);
  }

  for (const token of norm.split(" ")) {
    if (token.length < 2) continue;
    const tokenHits = dynamicIndex.get(token);
    if (tokenHits) {
      for (const s of tokenHits) results.add(s);
    }
  }

  return Array.from(results);
}
