// src/modules/search/types/search.types.ts
// ─────────────────────────────────────────────────────────────────────────────
// Universal Search Types & Interfaces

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

export interface SearchItem {
  id: string;
  sourceType?: string;
  title: string;
  titleEn?: string;
  category: SearchCategory;
  href: string;
  snippet: string;
  snippetEn?: string;
  breadcrumbs: string[];
  breadcrumbsEn?: string[];
  iconName?: string;
  color?: string;
  badge?: string;
  badgeEn?: string;
  metadata?: {
    date?: string;
    standard?: string;
    duration?: string;
    author?: string;
    views?: string;
    categoryName?: string;
    status?: string;
    espNumber?: string;
    customSource?: string;
    avatar?: string;
    logo?: string;
    image?: string;
    ext?: string;
    personnelCode?: string;
    email?: string;
  };
  keywords: string[];
  isManual?: boolean;
  score?: number;
}

export interface SearchSuggestion {
  id?: string;
  text: string;
  category?: SearchCategory;
  categoryLabel?: string;
  href?: string;
  badge?: string;
  badgeEn?: string;
  subtitle?: string[];
  iconName?: string;
  color?: string;
  isDirect?: boolean;
}

export interface SearchStats {
  total: number;
  timeMs: number;
  query: string;
}

import type { KeyboardCorrectionResult } from "@/core/search/search-types";

export interface SearchResponse {
  results: SearchItem[];
  total: number;
  query: string;
  executionTime: number;
  categoryCounts: Partial<Record<SearchCategory, number>> & Record<string, number>;
  relatedSearches: string[];
  keyboardCorrection?: KeyboardCorrectionResult;
  didYouMean?: string;
}

export interface SearchSourceState {
  sourceKey: string;
  docCount: number;
  indexedAt: string;
}

export interface SearchDbStats {
  totalDocuments: number;
  manualDocuments: number;
  byCategory: Record<string, number>;
  bySource: Record<string, number>;
  sources: SearchSourceState[];
}

export interface SearchDocumentInput {
  id?: string;
  titleFa: string;
  titleEn?: string;
  href: string;
  category: SearchCategory | string;
  sourceType?: string;
  snippetFa?: string;
  snippetEn?: string;
  badgeFa?: string;
  badgeEn?: string;
  iconName?: string;
  color?: string;
  keywords: string[] | string;
  standard?: string;
  popularityBoost?: number;
  isActive?: boolean;
}
