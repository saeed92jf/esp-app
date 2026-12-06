// src/modules/search/hooks/use-universal-search.ts
// ─────────────────────────────────────────────────────────────────────────────
// Universal Search Custom Hook (0ms Instant MiniSearch + Live SQLite FTS5 Backend)

"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { useLocale } from "next-intl";
import { universalSearchService } from "../services/search.service";
import type {
  SearchCategory,
  SearchResponse,
  SearchSuggestion,
} from "../types/search.types";

interface UseUniversalSearchOptions {
  initialQuery?: string;
  initialCategory?: SearchCategory;
}

export function useUniversalSearch(options: UseUniversalSearchOptions = {}) {
  const locale = useLocale();
  const [query, setQuery] = useState(options.initialQuery || "");
  const [category, setCategory] = useState<SearchCategory>(
    options.initialCategory || "all"
  );
  const [response, setResponse] = useState<SearchResponse>({
    results: [],
    total: 0,
    query: options.initialQuery || "",
    executionTime: 0.02,
    categoryCounts: { all: 0 },
    relatedSearches: [],
  });
  const [isSearching, setIsSearching] = useState(false);
  const [, startTransition] = useTransition();

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    abortRef.current?.abort();

    const trimmed = query.trim();
    if (!trimmed) {
      setResponse({
        results: [],
        total: 0,
        query: "",
        executionTime: 0.01,
        categoryCounts: { all: 0 },
        relatedSearches: [],
      });
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    debounceTimerRef.current = setTimeout(() => {
      const ac = new AbortController();
      abortRef.current = ac;
      universalSearchService
        .search(trimmed, category, locale, ac.signal)
        .then((res) => {
          if (ac.signal.aborted) return;
          startTransition(() => {
            setResponse(res);
            setIsSearching(false);
          });
        })
        .catch(() => {
          if (!ac.signal.aborted) setIsSearching(false);
        });
    }, 90);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      abortRef.current?.abort();
    };
  }, [query, category, locale]);

  return {
    query,
    setQuery,
    category,
    setCategory,
    response,
    isSearching,
    refresh: () => {
      const trimmed = query.trim();
      if (!trimmed) return;
      setIsSearching(true);
      universalSearchService
        .search(trimmed, category, locale)
        .then((res) => {
          startTransition(() => {
            setResponse(res);
            setIsSearching(false);
          });
        })
        .catch(() => setIsSearching(false));
    },
  };
}

export function useSearchSuggestions(query: string, delay = 85) {
  const locale = useLocale();
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [, startTransition] = useTransition();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    abortRef.current?.abort();

    const trimmed = query.trim();
    if (trimmed.length < 1) {
      setSuggestions([]);
      return;
    }

    // 1. 0ms Instant client MiniSearch suggestions immediately on keystroke
    const instant = universalSearchService.getInstantSuggestions(trimmed, locale);
    setSuggestions(instant);

    // 2. Fast background SQLite FTS5 + RapidFuzz DB enrichment (85ms debounce)
    timerRef.current = setTimeout(() => {
      const ac = new AbortController();
      abortRef.current = ac;
      universalSearchService
        .getSuggestions(trimmed, locale, ac.signal)
        .then((list) => {
          if (ac.signal.aborted) return;
          startTransition(() => {
            setSuggestions(list);
          });
        })
        .catch(() => {});
    }, delay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, [query, locale, delay]);

  return suggestions;
}
