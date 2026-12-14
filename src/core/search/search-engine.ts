// src/core/search/search-engine.ts
// ─────────────────────────────────────────────────────────────────────────────
// Unified Smart Search Engine for Global & Local Contexts

import { detectKeyboardLayoutMistake } from "./keyboard-layout";
import { normalizeSearchText } from "./search-normalizer";
import { parseSearchOperators } from "./search-operators";
import { scoreTextMatch } from "./search-ranking";
import { getSynonymsForQuery } from "./synonym-dictionary";
import { getTransliterationVariants } from "./transliteration";
import type { SearchFieldConfig, SmartMatchResult } from "./search-types";

export interface SmartFilterOptions<T> {
  fields: Array<SearchFieldConfig<T>>;
  enableKeyboardCorrection?: boolean;
  enableSynonyms?: boolean;
  enableTransliteration?: boolean;
  enableFuzzy?: boolean;
  enableOperators?: boolean;
}

function extractFieldValues<T>(item: T, field: SearchFieldConfig<T>): string[] {
  const raw = field.accessor(item);
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter((v): v is string => typeof v === "string" && v.trim().length > 0);
  return typeof raw === "string" && raw.trim().length > 0 ? [raw] : [];
}

/**
 * Evaluates a single item against a query using all enabled search intelligence tiers.
 */
export function smartMatchItem<T>(
  item: T,
  rawQuery: string,
  options: SmartFilterOptions<T>
): SmartMatchResult {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return { matched: true, score: 1, tier: null, matchedTerms: [] };
  }

  const parsed =
    options.enableOperators !== false
      ? parseSearchOperators(trimmed)
      : {
          cleanQuery: normalizeSearchText(trimmed),
          requiredTerms: [trimmed],
          orGroups: [],
          excludedTerms: [],
          exactPhrases: [],
          fields: {},
          comparisons: [],
          hasOperators: false,
        };

  // Gather all field text for operator checks
  const allValuesByField = new Map<string, string[]>();
  const allCombinedParts: string[] = [];

  for (const field of options.fields) {
    const vals = extractFieldValues(item, field);
    allValuesByField.set(field.name.toLowerCase(), vals);
    allCombinedParts.push(...vals);
  }

  const combinedNormalized = normalizeSearchText(allCombinedParts.join(" "));

  // Check excluded terms (NOT / -term)
  for (const ex of parsed.excludedTerms) {
    const nEx = normalizeSearchText(ex);
    if (nEx && combinedNormalized.includes(nEx)) {
      return { matched: false, score: 0, tier: null, matchedTerms: [] };
    }
  }

  // Check field:value filters
  for (const [fieldKey, values] of Object.entries(parsed.fields)) {
    const targetVals = allValuesByField.get(fieldKey);
    if (!targetVals || targetVals.length === 0) {
      // Fallback: match against combined text if explicit field isn't registered
      if (!values.every((v) => combinedNormalized.includes(normalizeSearchText(v)))) {
        return { matched: false, score: 0, tier: null, matchedTerms: [] };
      }
    } else {
      const fieldNorm = normalizeSearchText(targetVals.join(" "));
      if (!values.every((v) => fieldNorm.includes(normalizeSearchText(v)))) {
        return { matched: false, score: 0, tier: null, matchedTerms: [] };
      }
    }
  }

  // Check exact phrases
  for (const phrase of parsed.exactPhrases) {
    const nPhrase = normalizeSearchText(phrase);
    if (nPhrase && !combinedNormalized.includes(nPhrase)) {
      return { matched: false, score: 0, tier: null, matchedTerms: [] };
    }
  }

  // Check OR groups
  for (const group of parsed.orGroups) {
    const anyHit = group.some((term) => {
      const nt = normalizeSearchText(term);
      return nt ? combinedNormalized.includes(nt) : false;
    });
    if (!anyHit) {
      return { matched: false, score: 0, tier: null, matchedTerms: [] };
    }
  }

  const effectiveQuery = parsed.hasOperators ? parsed.cleanQuery : trimmed;
  if (!effectiveQuery) {
    return {
      matched: true,
      score: 600,
      tier: "phrase",
      matchedTerms: [...parsed.exactPhrases],
    };
  }

  let bestResult: SmartMatchResult = {
    matched: false,
    score: 0,
    tier: null,
    matchedTerms: [],
  };

  for (const field of options.fields) {
    const vals = extractFieldValues(item, field);
    for (const val of vals) {
      const res = scoreTextMatch(effectiveQuery, val, {
        isIdentifier: field.isIdentifier,
        fieldWeight: field.weight ?? 1,
        enableKeyboardCorrection: options.enableKeyboardCorrection,
        enableSynonyms: options.enableSynonyms,
        enableTransliteration: options.enableTransliteration,
        enableFuzzy: options.enableFuzzy,
      });
      if (res.matched && res.score > bestResult.score) {
        bestResult = res;
      }
    }
  }

  return bestResult;
}

/**
 * Filters and ranks an array of items using the unified Smart Search engine.
 */
export function smartFilter<T>(
  items: T[],
  rawQuery: string,
  options: SmartFilterOptions<T>
): Array<{ item: T; match: SmartMatchResult }> {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return items.map((item) => ({
      item,
      match: { matched: true, score: 1, tier: null, matchedTerms: [] },
    }));
  }

  const hits: Array<{ item: T; match: SmartMatchResult }> = [];
  for (const item of items) {
    const match = smartMatchItem(item, trimmed, options);
    if (match.matched) {
      hits.push({ item, match });
    }
  }

  hits.sort((a, b) => b.match.score - a.match.score);
  return hits;
}

/**
 * Simple boolean helper for existing filter predicates (combines normalization,
 * bidirectional keyboard layout correction, synonyms, transliteration, and fuzzy).
 */
export function smartMatchesStrings(
  rawQuery: string,
  candidates: Array<string | null | undefined>,
  options?: { enableFuzzy?: boolean }
): boolean {
  const trimmed = rawQuery.trim();
  if (!trimmed) return true;
  for (const candidate of candidates) {
    if (!candidate) continue;
    const res = scoreTextMatch(trimmed, candidate, {
      enableFuzzy: options?.enableFuzzy ?? true,
    });
    if (res.matched) return true;
  }
  return false;
}

/**
 * Expands a query into normalized, keyboard-corrected, synonym, and transliteration variants.
 */
export function expandSearchQueries(rawQuery: string): {
  normalized: string;
  keyboardCorrected?: string;
  synonyms: string[];
  transliterations: string[];
} {
  const normalized = normalizeSearchText(rawQuery);
  const kb = detectKeyboardLayoutMistake(rawQuery);
  return {
    normalized,
    keyboardCorrected: kb.changed ? kb.converted : undefined,
    synonyms: getSynonymsForQuery(rawQuery).slice(0, 8),
    transliterations: getTransliterationVariants(rawQuery).slice(0, 6),
  };
}
