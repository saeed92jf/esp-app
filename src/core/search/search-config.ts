// src/core/search/search-config.ts
// ─────────────────────────────────────────────────────────────────────────────
// Centralized configuration for ESP CORE Smart Search

import type { MatchTier } from "./search-types";

export const SEARCH_CONFIG = {
  debounceMs: 90,
  localDebounceMs: 120,
  maxRecentSearches: 12,
  maxSavedSearches: 25,
  keyboardCorrectionMinConfidence: 0.55,
  fuzzyMaxDistanceRatio: 0.34,
  fuzzyMinTokenLength: 3,
  storageKeys: {
    recentPrefix: "esp_smart_search_recent",
    savedPrefix: "esp_smart_search_saved",
  },
} as const;

export const MATCH_TIER_WEIGHTS: Record<MatchTier, number> = {
  exact: 1000,
  normalizedExact: 900,
  startsWith: 780,
  word: 660,
  phrase: 600,
  partial: 480,
  keyboardLayout: 420,
  synonym: 360,
  transliteration: 300,
  fuzzy: 220,
};
