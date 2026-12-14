// src/core/search/search-history.ts
// ─────────────────────────────────────────────────────────────────────────────
// User-Scoped Search Memory: Recent Searches & Saved Searches

import { SEARCH_CONFIG } from "./search-config";
import type { RecentSearchEntry, SavedSearchEntry, SearchFilterChip, SearchScope } from "./search-types";
import type { SearchCategory } from "@/modules/search/types/search.types";

function getUserScopeSuffix(userId?: string): string {
  const clean = (userId || "guest").trim().toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
  return clean || "guest";
}

function getRecentStorageKey(userId?: string): string {
  return `${SEARCH_CONFIG.storageKeys.recentPrefix}_${getUserScopeSuffix(userId)}`;
}

function getSavedStorageKey(userId?: string): string {
  return `${SEARCH_CONFIG.storageKeys.savedPrefix}_${getUserScopeSuffix(userId)}`;
}

export function loadRecentSearches(userId?: string): RecentSearchEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getRecentStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(
  query: string,
  userId?: string,
  category?: SearchCategory
): RecentSearchEntry[] {
  const trimmed = query.trim();
  if (!trimmed || typeof window === "undefined") return [];
  const current = loadRecentSearches(userId);
  const filtered = current.filter(
    (item) => item.query.toLowerCase() !== trimmed.toLowerCase()
  );
  const next: RecentSearchEntry[] = [
    {
      id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      query: trimmed,
      category,
      timestamp: Date.now(),
      userId,
    },
    ...filtered,
  ].slice(0, SEARCH_CONFIG.maxRecentSearches);

  try {
    localStorage.setItem(getRecentStorageKey(userId), JSON.stringify(next));
  } catch {}
  return next;
}

export function clearRecentSearches(userId?: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(getRecentStorageKey(userId));
  } catch {}
}

export function loadSavedSearches(userId?: string): SavedSearchEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getSavedStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSearchQuery(
  params: {
    name: string;
    query: string;
    category?: SearchCategory;
    filters?: SearchFilterChip[];
    scope?: SearchScope;
  },
  userId?: string
): SavedSearchEntry[] {
  if (typeof window === "undefined") return [];
  const current = loadSavedSearches(userId);
  const now = Date.now();
  const entry: SavedSearchEntry = {
    id: `sav_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: params.name.trim() || params.query.trim(),
    query: params.query.trim(),
    category: params.category,
    filters: params.filters ?? [],
    scope: params.scope ?? "global",
    createdAt: now,
    updatedAt: now,
  };
  const next = [entry, ...current].slice(0, SEARCH_CONFIG.maxSavedSearches);
  try {
    localStorage.setItem(getSavedStorageKey(userId), JSON.stringify(next));
  } catch {}
  return next;
}

export function renameSavedSearch(
  id: string,
  newName: string,
  userId?: string
): SavedSearchEntry[] {
  const current = loadSavedSearches(userId);
  const next = current.map((item) =>
    item.id === id ? { ...item, name: newName.trim() || item.name, updatedAt: Date.now() } : item
  );
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(getSavedStorageKey(userId), JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function deleteSavedSearch(id: string, userId?: string): SavedSearchEntry[] {
  const current = loadSavedSearches(userId);
  const next = current.filter((item) => item.id !== id);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(getSavedStorageKey(userId), JSON.stringify(next));
    } catch {}
  }
  return next;
}
