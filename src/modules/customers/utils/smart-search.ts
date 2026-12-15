// Canonical shared engine lives in @/lib/smart-search (synced from shared-core/lib/smart-search.ts)
export {
  normalizeSearchText,
  convertEnToFaKeyboard,
  convertFaToEnKeyboard,
  buildSearchVariants,
  smartMatch,
  highlightText,
  type SearchVariants,
  type MatchResult,
} from "@/lib/smart-search";
