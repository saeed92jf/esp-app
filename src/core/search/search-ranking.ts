// src/core/search/search-ranking.ts
// ─────────────────────────────────────────────────────────────────────────────
// 10-Tier Configurable Search Matching & Ranking Engine

import { MATCH_TIER_WEIGHTS, SEARCH_CONFIG } from "./search-config";
import { fuzzyTextMatch } from "./fuzzy-matcher";
import { detectKeyboardLayoutMistake } from "./keyboard-layout";
import { normalizeCompact, normalizeSearchText, tokenizeSearchText } from "./search-normalizer";
import { getSynonymsForQuery } from "./synonym-dictionary";
import { getTransliterationVariants } from "./transliteration";
import type { MatchTier, SmartMatchResult } from "./search-types";

export interface ScoreTextOptions {
  isIdentifier?: boolean;
  fieldWeight?: number;
  enableKeyboardCorrection?: boolean;
  enableSynonyms?: boolean;
  enableTransliteration?: boolean;
  enableFuzzy?: boolean;
}

function evaluateBasicTier(
  rawQuery: string,
  rawTarget: string
): { tier: MatchTier; bonus: number } | null {
  const qLower = rawQuery.trim().toLowerCase();
  const tLower = rawTarget.trim().toLowerCase();
  if (!qLower || !tLower) return null;

  if (tLower === qLower) {
    return { tier: "exact", bonus: 50 };
  }

  const nQ = normalizeSearchText(rawQuery);
  const nT = normalizeSearchText(rawTarget);
  if (!nQ || !nT) return null;

  if (nT === nQ || normalizeCompact(rawTarget) === normalizeCompact(rawQuery)) {
    return { tier: "normalizedExact", bonus: 40 };
  }

  if (nT.startsWith(nQ)) {
    return { tier: "startsWith", bonus: 30 };
  }

  const qTokens = tokenizeSearchText(nQ);
  const tTokens = tokenizeSearchText(nT);

  if (qTokens.length === 1 && tTokens.includes(qTokens[0])) {
    return { tier: "word", bonus: 25 };
  }

  if (qTokens.length > 1 && nT.includes(nQ)) {
    return { tier: "phrase", bonus: 25 };
  }

  if (qTokens.every((qt) => nT.includes(qt))) {
    return { tier: "partial", bonus: 15 };
  }

  const compactQ = nQ.replace(/\s+/g, "");
  const compactT = nT.replace(/\s+/g, "");
  if (compactQ.length >= 5 && compactT.includes(compactQ)) {
    return { tier: "partial", bonus: 10 };
  }

  return null;
}

export function scoreTextMatch(
  rawQuery: string,
  rawTarget: string,
  options: ScoreTextOptions = {}
): SmartMatchResult {
  const {
    isIdentifier = false,
    fieldWeight = 1,
    enableKeyboardCorrection = true,
    enableSynonyms = true,
    enableTransliteration = true,
    enableFuzzy = true,
  } = options;

  const trimmedQuery = rawQuery.trim();
  const trimmedTarget = rawTarget.trim();
  if (!trimmedQuery || !trimmedTarget) {
    return { matched: false, score: 0, tier: null, matchedTerms: [] };
  }

  const idMultiplier = isIdentifier ? 1.35 : 1;

  // Tiers 1-6: Exact, Normalized Exact, Starts-with, Word, Phrase, Partial
  const basic = evaluateBasicTier(trimmedQuery, trimmedTarget);
  if (basic) {
    return {
      matched: true,
      score: (MATCH_TIER_WEIGHTS[basic.tier] + basic.bonus) * fieldWeight * idMultiplier,
      tier: basic.tier,
      matchedTerms: tokenizeSearchText(trimmedQuery),
    };
  }

  // Tier 7: Bidirectional Keyboard Layout Correction (for all local/global searches)
  if (enableKeyboardCorrection) {
    const kb = detectKeyboardLayoutMistake(trimmedQuery);
    if (kb.changed && kb.converted) {
      const kbBasic = evaluateBasicTier(kb.converted, trimmedTarget);
      if (kbBasic) {
        return {
          matched: true,
          score: MATCH_TIER_WEIGHTS.keyboardLayout * fieldWeight,
          tier: "keyboardLayout",
          matchedTerms: tokenizeSearchText(kb.converted),
          usedKeyboardCorrection: kb,
        };
      }
    }
  }

  // Tier 8: Technical Synonym Match
  if (enableSynonyms) {
    const synonyms = getSynonymsForQuery(trimmedQuery);
    const nTarget = normalizeSearchText(trimmedTarget);
    for (const syn of synonyms) {
      if (nTarget.includes(syn)) {
        return {
          matched: true,
          score: MATCH_TIER_WEIGHTS.synonym * fieldWeight,
          tier: "synonym",
          matchedTerms: tokenizeSearchText(syn),
          usedSynonym: syn,
        };
      }
    }
  }

  // Tier 9: Transliteration Match
  if (enableTransliteration) {
    const trans = getTransliterationVariants(trimmedQuery);
    const nTarget = normalizeSearchText(trimmedTarget);
    for (const tr of trans) {
      if (tr.length >= 2 && nTarget.includes(tr)) {
        return {
          matched: true,
          score: MATCH_TIER_WEIGHTS.transliteration * fieldWeight,
          tier: "transliteration",
          matchedTerms: tokenizeSearchText(tr),
          usedTransliteration: tr,
        };
      }
    }
  }

  // Tier 10: Fuzzy Match (typos, transpositions, missing/extra chars)
  if (enableFuzzy) {
    const fuzzy = fuzzyTextMatch(trimmedQuery, trimmedTarget);
    if (fuzzy.matched) {
      return {
        matched: true,
        score: MATCH_TIER_WEIGHTS.fuzzy * fuzzy.score * fieldWeight,
        tier: "fuzzy",
        matchedTerms: fuzzy.matchedTokens,
      };
    }
  }

  return { matched: false, score: 0, tier: null, matchedTerms: [] };
}
