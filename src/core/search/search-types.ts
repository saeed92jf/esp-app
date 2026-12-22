// src/core/search/search-types.ts
// ─────────────────────────────────────────────────────────────────────────────
// Core types for ESP CORE Universal Smart Search (Global & Local)

export type SearchCategory =
  | "all"
  | "modules"
  | "projects"
  | "tasks"
  | "customers"
  | "assets"
  | "warehouse"
  | "coding"
  | "personnel"
  | "community"
  | "gallery"
  | "videos"
  | "dictionary"
  | "didYouKnow";

export type SearchScope = "global" | "local";

export type MatchTier =
  | "exact"
  | "normalizedExact"
  | "startsWith"
  | "word"
  | "phrase"
  | "partial"
  | "keyboardLayout"
  | "synonym"
  | "transliteration"
  | "fuzzy";

export interface KeyboardCorrectionResult {
  original: string;
  converted: string;
  direction: "en-to-fa" | "fa-to-en" | "none";
  confidence: number;
  changed: boolean;
}

export interface SearchFilterChip {
  id: string;
  key: string;
  value: string;
  label: string;
  labelFa?: string;
}

export interface ParsedSearchOperators {
  cleanQuery: string;
  requiredTerms: string[];
  orGroups: string[][];
  excludedTerms: string[];
  exactPhrases: string[];
  fields: Record<string, string[]>;
  comparisons: Array<{
    field: string;
    operator: ">" | "<" | ">=" | "<=" | "=";
    value: string;
  }>;
  hasOperators: boolean;
}

export interface SavedSearchEntry {
  id: string;
  name: string;
  query: string;
  category?: SearchCategory;
  filters: SearchFilterChip[];
  scope: SearchScope;
  createdAt: number;
  updatedAt: number;
}

export interface RecentSearchEntry {
  id: string;
  query: string;
  category?: SearchCategory;
  timestamp: number;
  userId?: string;
}

export interface SearchFieldConfig<T = unknown> {
  name: string;
  weight?: number;
  isIdentifier?: boolean;
  accessor: (item: T) => string | string[] | null | undefined;
}

export interface SearchRegistryEntry {
  id: string;
  entityType: SearchCategory;
  displayNameEn: string;
  displayNameFa: string;
  searchableFields: string[];
  fieldPriorities: Record<string, number>;
  synonyms?: string[];
  routePrefix: string;
  iconName: string;
  requiredRoles?: string[];
  requiredModuleKey?: string;
  availableFilters?: string[];
  enabled: boolean;
}

export interface SmartMatchResult {
  matched: boolean;
  score: number;
  tier: MatchTier | null;
  matchedTerms: string[];
  usedKeyboardCorrection?: KeyboardCorrectionResult;
  usedSynonym?: string;
  usedTransliteration?: string;
}
