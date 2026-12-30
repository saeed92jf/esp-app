// src/modules/search/services/search.service.ts
// ─────────────────────────────────────────────────────────────────────────────
// Hybrid Search Engine: Client-Side MiniSearch (0ms) + Backend SQLite FTS5/RapidFuzz DB

import MiniSearch from "minisearch";
import { getAuthToken } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { ALL_AUTO_MODULE_DOCS, normalizeSearchText } from "@/lib/navigation-search";
import {
  detectKeyboardLayoutMistake,
  getRegisteredSearchEntities,
  getSynonymsForQuery,
  getTransliterationVariants,
  parseSearchOperators,
} from "@/core/search";
import {
  ALL_SEARCH_ITEMS,
  SEARCH_SUGGESTIONS_LEXICON,
} from "../data/search-items";
import type {
  SearchCategory,
  SearchDbStats,
  SearchDocumentInput,
  SearchItem,
  SearchResponse,
  SearchSuggestion,
} from "../types/search.types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "/api/real";
const IS_FAKE_MODE = process.env.NEXT_PUBLIC_API_MODE === "fake";

const BILINGUAL_SYNONYMS: Record<string, string[]> = {
  vessel: ["مخزن", "مخازن", "تحت فشار", "پوسته", "عدسی", "asme"],
  tank: ["مخزن", "ذخیره", "اتمسفریک", "api 650", "کروی"],
  pressure: ["فشار", "طراحی", "عملیاتی", "تست"],
  heat: ["حرارت", "حرارتی", "مبدل", "دما"],
  exchanger: ["مبدل", "پوسته و لوله", "تیوب", "tema"],
  thickness: ["ضخامت", "محاسبه ضخامت", "پوسته", "شل", "کلاهک"],
  shell: ["پوسته", "شل", "استوانه", "ضخامت"],
  head: ["عدسی", "هد", "کلاهک"],
  material: ["متریال", "فولاد", "آلیاژ", "ورق"],
  coding: ["کدینگ", "کدگذاری", "کد محصول", "esp coding"],
  asset: ["اسست", "تجهیز", "تجهیزات", "ماشین آلات", "دارایی"],
  warehouse: ["ویرهاوس", "انبار", "انبارداری", "موجودی", "قطعات", "sku"],
  customer: ["مشتری", "کارفرما", "اطلس", "کلاینت"],
  customers: ["مشتریان", "کارفرمایان", "اطلس", "کلاینت ها"],
  gallery: ["گالری", "تصاویر", "عکس"],
  directory: ["دایرکتوری", "دفترچه تلفن", "پرسنل", "همکاران"],
  community: ["کامیونیتی", "تالار گفتگو", "انجمن", "پرسش و پاسخ"],
  project: ["پروژه", "پروژه‌ها", "طراحی"],
  task: ["تسک", "فعالیت", "وظیفه"],
  dictionary: ["واژه‌نامه", "دیکشنری", "اصطلاحات"],
  video: ["ویدیو", "فیلم", "آموزش", "آپارات"],
  مخزن: ["vessel", "tank", "pressure vessel", "asme"],
  مخازن: ["vessels", "tanks", "pressure vessels"],
  کدینگ: ["coding", "esp coding", "product code"],
  متریال: ["material", "esp material", "steel", "alloy"],
  اسست: ["asset", "assets", "equipment", "machinery"],
  تجهیزات: ["assets", "equipment", "machinery"],
  انبار: ["warehouse", "inventory", "stock", "sku"],
  مشتریان: ["customers", "clients", "atlas"],
  کارفرما: ["customer", "client", "atlas"],
  گالری: ["gallery", "photos", "images"],
  پرسنل: ["personnel", "directory", "staff", "contacts"],
  پروژه: ["project", "projects"],
  تسک: ["task", "tasks", "kanban"],
  وظایف: ["tasks", "todo"],
  ویدیو: ["video", "videos", "aparat"],
  دیتاشیت: ["datasheet", "datasheet ai", "pdf"],
};

const ALL_CATEGORIES: SearchCategory[] = [
  "all",
  "modules",
  "projects",
  "tasks",
  "customers",
  "assets",
  "warehouse",
  "coding",
  "personnel",
  "community",
  "gallery",
  "videos",
  "dictionary",
  "didYouKnow",
];

function emptyCategoryCounts(): Record<SearchCategory, number> {
  return ALL_CATEGORIES.reduce(
    (acc, k) => {
      acc[k] = 0;
      return acc;
    },
    {} as Record<SearchCategory, number>
  );
}

export function isPersianQuery(text: string): boolean {
  return /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

export function isEnglishQuery(text: string): boolean {
  return /[a-zA-Z]/.test(text) && !isPersianQuery(text);
}

interface IndexedLocalDoc {
  id: string;
  title: string;
  titleEn: string;
  keywordsText: string;
  snippet: string;
  snippetEn: string;
}

const LOCAL_ITEMS_BY_ID = new Map<string, SearchItem>();
let miniSearchInstance: MiniSearch<IndexedLocalDoc> | null = null;

function withZwnjVariants(raw: string): string {
  const spaced = normalizeSearchText(raw);
  const compact = normalizeSearchText((raw || "").replace(/[\u200C\u200D]/g, ""));
  return compact && compact !== spaced ? `${spaced} ${compact}` : spaced;
}

function getMiniSearch(): MiniSearch<IndexedLocalDoc> {
  if (miniSearchInstance) return miniSearchInstance;

  LOCAL_ITEMS_BY_ID.clear();
  for (const item of ALL_SEARCH_ITEMS) {
    LOCAL_ITEMS_BY_ID.set(item.id, item);
  }

  const docs: IndexedLocalDoc[] = ALL_SEARCH_ITEMS.map((item) => ({
    id: item.id,
    title: withZwnjVariants(item.title),
    titleEn: normalizeSearchText(item.titleEn || ""),
    keywordsText: withZwnjVariants(item.keywords.join(" ")),
    snippet: withZwnjVariants(item.snippet),
    snippetEn: normalizeSearchText(item.snippetEn || ""),
  }));

  const ms = new MiniSearch<IndexedLocalDoc>({
    fields: ["title", "titleEn", "keywordsText", "snippet", "snippetEn"],
    storeFields: ["id"],
    processTerm: (term) => {
      const n = normalizeSearchText(term);
      return n.length >= 1 ? n : null;
    },
    tokenize: (text) => normalizeSearchText(text).split(/\s+/).filter(Boolean),
    searchOptions: {
      boost: { title: 4.5, titleEn: 4.5, keywordsText: 3.0, snippet: 1.0, snippetEn: 1.0 },
      prefix: true,
      fuzzy: (term) => (term.length >= 4 ? 0.22 : false),
      combineWith: "AND",
    },
  });

  ms.addAll(docs);
  miniSearchInstance = ms;
  return ms;
}

function expandQueryTokens(tokens: string[]): string[] {
  const expanded = new Set<string>(tokens);
  for (const token of tokens) {
    for (const [key, syns] of Object.entries(BILINGUAL_SYNONYMS)) {
      const nk = normalizeSearchText(key);
      if (nk === token || (token.length >= 3 && nk.startsWith(token))) {
        for (const syn of syns) {
          for (const piece of normalizeSearchText(syn).split(/\s+/)) {
            if (piece) expanded.add(piece);
          }
        }
      }
    }
  }
  return Array.from(expanded);
}

// ── Automatic Navigation Module Sync to Search DB ─────────────────────────────

let moduleSyncAttempted = false;

export async function syncNavigationModulesToDb(): Promise<void> {
  if (IS_FAKE_MODE || moduleSyncAttempted || typeof window === "undefined") return;
  moduleSyncAttempted = true;

  try {
    const syncHash = `v2-${ALL_AUTO_MODULE_DOCS.map((m) => `${m.id}:${m.titleFa}:${m.titleEn}`).join("|").length}-${ALL_AUTO_MODULE_DOCS.length}`;
    const lastHash = sessionStorage.getItem("esp-search-modules-sync-hash");
    if (lastHash === syncHash) return;

    const res = await fetchWithTimeout(`${API_BASE}/search/sync-modules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modules: ALL_AUTO_MODULE_DOCS }),
    }, 20000);
    if (res.ok) {
      sessionStorage.setItem("esp-search-modules-sync-hash", syncHash);
    }
  } catch {
    // Silent: client MiniSearch & backend defaults still handle queries seamlessly
  }
}

// ── Small LRU Cache for Ultra-Fast Repeated Queries ──────────────────────────

class QueryCache<V> {
  private map = new Map<string, { val: V; exp: number }>();
  constructor(private readonly ttlMs: number, private readonly maxSize = 80) {}

  get(key: string): V | null {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (Date.now() > entry.exp) {
      this.map.delete(key);
      return null;
    }
    return entry.val;
  }

  set(key: string, val: V): void {
    if (this.map.size >= this.maxSize) {
      const firstKey = this.map.keys().next().value;
      if (firstKey) this.map.delete(firstKey);
    }
    this.map.set(key, { val, exp: Date.now() + this.ttlMs });
  }

  clear(): void {
    this.map.clear();
  }
}

const searchCache = new QueryCache<SearchResponse>(20_000, 60);
const suggestCache = new QueryCache<SearchSuggestion[]>(25_000, 100);

function buildAuthHeaders(json = true): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (json) headers["Content-Type"] = "application/json";
  const token = getAuthToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

export interface ISearchService {
  search(query: string, category?: SearchCategory, locale?: string, signal?: AbortSignal): Promise<SearchResponse>;
  getSuggestions(query: string, locale?: string, signal?: AbortSignal): Promise<SearchSuggestion[]>;
  getInstantSuggestions(query: string, locale?: string): SearchSuggestion[];
}

export class UniversalSearchService implements ISearchService {
  private searchLocalMiniSearch(rawQuery: string): SearchItem[] {
    const parsed = parseSearchOperators(rawQuery);
    const effectiveRaw = parsed.hasOperators ? parsed.cleanQuery || rawQuery : rawQuery;
    const normalizedQuery = normalizeSearchText(effectiveRaw);
    if (!normalizedQuery && !parsed.hasOperators) return [];

    const isEn = isEnglishQuery(effectiveRaw);
    const ms = getMiniSearch();

    // Primary AND prefix + fuzzy match
    let hits = normalizedQuery ? ms.search(normalizedQuery) : [];

    // Bidirectional keyboard-layout fallback (e.g. "slv" -> "سلام", "l,pv" -> "موتور")
    const kb = detectKeyboardLayoutMistake(effectiveRaw);
    if (hits.length < 3 && kb.changed && kb.converted) {
      const kbNorm = normalizeSearchText(kb.converted);
      if (kbNorm) {
        const kbHits = ms.search(kbNorm);
        const seen = new Set(hits.map((h) => h.id));
        for (const kh of kbHits) {
          if (!seen.has(kh.id)) {
            hits.push({ ...kh, score: kh.score * 0.85 });
          }
        }
      }
    }

    // Fallback to centralized synonyms + transliteration + bilingual expanded OR match
    if (hits.length < 6 && normalizedQuery) {
      const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
      const expanded = new Set([
        ...expandQueryTokens(tokens),
        ...getSynonymsForQuery(effectiveRaw),
        ...getTransliterationVariants(effectiveRaw),
      ]);
      const orQuery = Array.from(expanded).join(" ");
      if (orQuery) {
        const relaxedHits = ms.search(orQuery, { combineWith: "OR" });
        const seen = new Set(hits.map((h) => h.id));
        for (const rh of relaxedHits) {
          if (!seen.has(rh.id)) {
            hits.push({ ...rh, score: rh.score * 0.55 });
          }
        }
      }
    }

    const enabledCategories = new Set(
      getRegisteredSearchEntities({ onlyEnabled: true }).map((e) => e.entityType)
    );

    const out: SearchItem[] = [];
    for (const h of hits) {
      const item = LOCAL_ITEMS_BY_ID.get(String(h.id));
      if (!item) continue;
      if (!enabledCategories.has(item.category)) continue;

      const combined = normalizeSearchText(
        `${item.title} ${item.titleEn || ""} ${item.snippet} ${item.snippetEn || ""} ${item.keywords.join(" ")} ${item.metadata?.status || ""}`
      );

      // Respect excluded terms (NOT / -term)
      if (parsed.excludedTerms.some((ex) => combined.includes(normalizeSearchText(ex)))) {
        continue;
      }
      // Respect exact phrases "..."
      if (parsed.exactPhrases.some((ph) => !combined.includes(normalizeSearchText(ph)))) {
        continue;
      }

      let boostedScore = h.score * 12;
      const tFa = normalizeSearchText(item.title);
      const tEn = normalizeSearchText(item.titleEn || "");
      if (isEn && tEn.includes(normalizedQuery)) boostedScore += 180;
      if (!isEn && tFa.includes(normalizedQuery)) boostedScore += 180;
      if (item.category === "modules" || item.id.startsWith("mod-")) boostedScore += 95;

      out.push({ ...item, score: boostedScore });
    }
    return out.sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  /**
   * 0ms synchronous instant suggestions powered by in-memory MiniSearch + lexicon.
   */
  getInstantSuggestions(query: string, locale = "fa"): SearchSuggestion[] {
    const raw = query.trim();
    if (!raw) return [];

    const cacheKey = `${locale}::${raw}`;
    const cached = suggestCache.get(cacheKey);
    if (cached) return cached;

    const isEn = isEnglishQuery(raw) || (locale === "en" && !isPersianQuery(raw));
    const normQuery = normalizeSearchText(raw);
    const queryTokens = normQuery.split(/\s+/).filter(Boolean);

    const localHits = this.searchLocalMiniSearch(raw);
    const suggestions: SearchSuggestion[] = [];
    const seen = new Set<string>();

    // 1. Direct matched Modules & Knowledge Entities first
    for (const item of localHits.slice(0, 6)) {
      const text = isEn && item.titleEn ? item.titleEn : item.title;
      const key = `${item.href}::${normalizeSearchText(text)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      suggestions.push({
        id: item.id,
        text,
        category: item.category,
        categoryLabel: isEn ? item.badgeEn : item.badge,
        href: item.href,
        badge: item.badge,
        badgeEn: item.badgeEn,
        subtitle: isEn ? item.breadcrumbsEn : item.breadcrumbs,
        iconName: item.iconName,
        color: item.color,
        isDirect: true,
      });
      if (suggestions.length >= 6) break;
    }

    // 2. Natural query phrase completions from lexicon matching query language
    for (const phrase of SEARCH_SUGGESTIONS_LEXICON) {
      if (suggestions.length >= 8) break;
      const phraseIsEn = isEnglishQuery(phrase);
      if (isEn && !phraseIsEn) continue;
      if (!isEn && phraseIsEn) continue;

      const normPhrase = normalizeSearchText(phrase);
      if (!queryTokens.every((tok) => normPhrase.includes(tok))) continue;
      const key = `lex::${normPhrase}`;
      if (seen.has(key)) continue;
      seen.add(key);

      suggestions.push({
        text: phrase,
        isDirect: false,
      });
    }

    return suggestions.slice(0, 8);
  }

  /**
   * Hybrid Suggestions: Instant 0ms MiniSearch + Live SQLite FTS5 Backend Search DB.
   */
  async getSuggestions(
    query: string,
    locale = "fa",
    signal?: AbortSignal
  ): Promise<SearchSuggestion[]> {
    const raw = query.trim();
    if (!raw) return [];

    const cacheKey = `${locale}::${raw}`;
    const cached = suggestCache.get(cacheKey);
    if (cached) return cached;

    const localInstant = this.getInstantSuggestions(raw, locale);
    if (IS_FAKE_MODE) {
      suggestCache.set(cacheKey, localInstant);
      return localInstant;
    }

    syncNavigationModulesToDb();

    try {
      const url = `${API_BASE}/search/suggest?q=${encodeURIComponent(raw)}&locale=${encodeURIComponent(locale)}&limit=8`;
      const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
      if (!res.ok) return localInstant;

      const data = await res.json();
      const remoteList: SearchSuggestion[] = Array.isArray(data?.suggestions)
        ? data.suggestions
        : [];

      // Interleave remote direct entities (projects, customers, coding, assets, personnel, modules)
      // while preserving top instant module hits
      const merged: SearchSuggestion[] = [];
      const seen = new Set<string>();

      const pushUnique = (s: SearchSuggestion) => {
        const key = `${s.href || "lex"}::${normalizeSearchText(s.text)}`;
        if (seen.has(key)) return;
        seen.add(key);
        merged.push(s);
      };

      // First modules / custom direct matches from remote & local
      for (const item of remoteList) {
        if (item.category === "modules") pushUnique(item);
      }
      for (const item of localInstant) {
        if (item.isDirect && item.category === "modules") pushUnique(item);
      }
      for (const item of remoteList) {
        pushUnique(item);
      }
      for (const item of localInstant) {
        pushUnique(item);
      }

      const finalSuggestions = merged.slice(0, 8);
      suggestCache.set(cacheKey, finalSuggestions);
      return finalSuggestions;
    } catch {
      return localInstant;
    }
  }

  /**
   * Main Hybrid Search: Executes SQLite FTS5 + RapidFuzz DB query & merges local MiniSearch results.
   */
  async search(
    query: string,
    category: SearchCategory = "all",
    locale = "fa",
    signal?: AbortSignal
  ): Promise<SearchResponse> {
    const startTime = performance.now();
    const rawQuery = query.trim();

    if (!rawQuery) {
      return {
        results: [],
        total: 0,
        query: "",
        executionTime: 0.01,
        categoryCounts: emptyCategoryCounts(),
        relatedSearches: [],
      };
    }

    const cacheKey = `${locale}::${category}::${rawQuery}`;
    const cached = searchCache.get(cacheKey);
    if (cached) return cached;

    syncNavigationModulesToDb();

    const isEn = isEnglishQuery(rawQuery);
    const normalizedQuery = normalizeSearchText(rawQuery);
    const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
    const kb = detectKeyboardLayoutMistake(rawQuery);

    // Run ultra-fast client MiniSearch immediately
    const localItems = this.searchLocalMiniSearch(rawQuery);

    // Fetch live DB FTS5 + RapidFuzz results from FastAPI backend
    let remoteItems: SearchItem[] = [];
    let remoteDidYouMean: string | undefined;
    let usedKeyboardFallback = false;
    let keyboardCorrectionTarget: string | undefined;
    if (!IS_FAKE_MODE) {
      try {
        const url = `${API_BASE}/search?q=${encodeURIComponent(rawQuery)}&category=all&locale=${encodeURIComponent(locale)}&limit=80`;
        const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
        if (res.ok) {
          const payload = await res.json();
          if (Array.isArray(payload?.results)) {
            remoteItems = payload.results;
          }
          if (typeof payload?.didYouMean === "string" && payload.didYouMean.trim()) {
            remoteDidYouMean = payload.didYouMean.trim();
          }
        }
        // If primary query yielded few hits and keyboard layout conversion differs, check converted term
        if (
          remoteItems.length < 3 &&
          kb.changed &&
          kb.converted &&
          kb.converted.toLowerCase() !== rawQuery.toLowerCase()
        ) {
          const kbUrl = `${API_BASE}/search?q=${encodeURIComponent(kb.converted)}&category=all&locale=${encodeURIComponent(locale)}&limit=40`;
          const kbRes = await fetch(kbUrl, { signal, headers: { Accept: "application/json" } });
          if (kbRes.ok) {
            const kbPayload = await kbRes.json();
            if (Array.isArray(kbPayload?.results) && kbPayload.results.length > 0) {
              usedKeyboardFallback = true;
              keyboardCorrectionTarget =
                typeof kbPayload?.didYouMean === "string" && kbPayload.didYouMean.trim()
                  ? kbPayload.didYouMean.trim()
                  : kb.converted;
              remoteItems = [...remoteItems, ...kbPayload.results];
            }
          }
        }
      } catch {
        // Fallback smoothly to local MiniSearch results
      }
    }

    // Merge remote DB items & local MiniSearch items cleanly without duplicates
    const getDedupeKey = (item: SearchItem) => {
      if (item.category === "modules" && item.href) {
        return `modules::${item.href}`;
      }
      return item.id || (item.href ? `${item.sourceType || item.category}::${item.href}` : "");
    };
    const mergedMap = new Map<string, SearchItem>();
    for (const item of remoteItems) {
      mergedMap.set(getDedupeKey(item), item);
    }
    for (const item of localItems) {
      const dedupeKey = getDedupeKey(item);
      const existing = mergedMap.get(dedupeKey);
      if (!existing) {
        mergedMap.set(dedupeKey, item);
      } else {
        // Keep highest score & richest keywords/metadata
        if ((item.score || 0) > (existing.score || 0)) {
          existing.score = item.score;
        }
      }
    }

    const allScored = Array.from(mergedMap.values()).sort(
      (a, b) => (b.score || 0) - (a.score || 0)
    );

    const categoryCounts = emptyCategoryCounts();
    categoryCounts.all = allScored.length;
    for (const item of allScored) {
      const cat = (item.category || "modules") as SearchCategory;
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    }

    const filteredResults =
      category === "all"
        ? allScored
        : allScored.filter((item) => item.category === category);

    const relatedSearches = SEARCH_SUGGESTIONS_LEXICON.filter((p) => {
      const phraseIsEn = isEnglishQuery(p);
      if (isEn !== phraseIsEn) return false;
      const norm = normalizeSearchText(p);
      return norm !== normalizedQuery && queryTokens.some((tok) => norm.includes(tok));
    }).slice(0, 6);

    const elapsed = Number(Math.max(0.01, (performance.now() - startTime) / 1000).toFixed(2));
    const response: SearchResponse = {
      results: filteredResults,
      total: filteredResults.length,
      query: rawQuery,
      executionTime: elapsed,
      categoryCounts,
      relatedSearches,
      keyboardCorrection: usedKeyboardFallback
        ? { ...kb, converted: keyboardCorrectionTarget || kb.converted }
        : undefined,
      didYouMean: remoteDidYouMean,
    };

    searchCache.set(cacheKey, response);
    return response;
  }

  // ── Search Database Management (CRUD & Re-index) ──────────────────────────

  async getStats(): Promise<SearchDbStats | null> {
    if (IS_FAKE_MODE) return null;
    const res = await fetch(`${API_BASE}/search/stats`, {
      headers: buildAuthHeaders(false),
    });
    if (!res.ok) return null;
    return res.json();
  }

  async listDbItems(params?: {
    manualOnly?: boolean;
    category?: string;
    q?: string;
    limit?: number;
  }): Promise<{ items: SearchItem[]; total: number }> {
    if (IS_FAKE_MODE) return { items: [], total: 0 };
    const qs = new URLSearchParams();
    if (params?.manualOnly !== undefined) qs.set("manual_only", String(params.manualOnly));
    if (params?.category) qs.set("category", params.category);
    if (params?.q) qs.set("q", params.q);
    if (params?.limit) qs.set("limit", String(params.limit));

    const res = await fetch(`${API_BASE}/search/items?${qs.toString()}`, {
      headers: buildAuthHeaders(false),
    });
    if (!res.ok) throw new Error("Failed to load search DB items");
    return res.json();
  }

  async addDbItem(payload: SearchDocumentInput): Promise<SearchItem> {
    const res = await fetchWithTimeout(`${API_BASE}/search/items`, {
      method: "POST",
      headers: buildAuthHeaders(true),
      body: JSON.stringify(payload),
    }, 20000);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.detail || "Failed to add search item");
    }
    searchCache.clear();
    suggestCache.clear();
    const data = await res.json();
    return data.item;
  }

  async updateDbItem(docId: string, payload: SearchDocumentInput): Promise<SearchItem> {
    const res = await fetchWithTimeout(`${API_BASE}/search/items/${encodeURIComponent(docId)}`, {
      method: "PUT",
      headers: buildAuthHeaders(true),
      body: JSON.stringify(payload),
    }, 20000);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.detail || "Failed to update search item");
    }
    searchCache.clear();
    suggestCache.clear();
    const data = await res.json();
    return data.item;
  }

  async deleteDbItem(docId: string): Promise<void> {
    const res = await fetchWithTimeout(`${API_BASE}/search/items/${encodeURIComponent(docId)}`, {
      method: "DELETE",
      headers: buildAuthHeaders(false),
    }, 20000);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.detail || "Failed to delete search item");
    }
    searchCache.clear();
    suggestCache.clear();
  }

  async reindexDb(force = true): Promise<{ reindex: any; stats: SearchDbStats }> {
    moduleSyncAttempted = false;
    await syncNavigationModulesToDb();
    const res = await fetchWithTimeout(`${API_BASE}/search/reindex?force=${force}`, {
      method: "POST",
      headers: buildAuthHeaders(false),
    }, 90000);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.detail || "Failed to reindex search database");
    }
    searchCache.clear();
    suggestCache.clear();
    return res.json();
  }
}

export const universalSearchService = new UniversalSearchService();
