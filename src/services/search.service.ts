// src/services/search.service.ts
import type { HttpClient } from "./core/http";
import type { Icon as LucideIcon } from "@phosphor-icons/react";
import { NAVIGATION } from "@/config/navigation";
import { NAV_SEARCH_SOURCE } from "@/lib/navigation-search";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SearchResult {
  href: string;
  title: string;
  section: string;
  type: "navigation" | "page" | "user" | "project" | "document";
  icon?: LucideIcon;
  /** متن خلاصه برای نتایج محتوا */
  excerpt?: string;
}

export interface SearchPayload {
  query: string;
  locale?: string;
  /** انواع محدود کردن جستجو */
  types?: SearchResult["type"][];
  limit?: number;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  query: string;
}

// ─── Interface ────────────────────────────────────────────────────────────────

export interface ISearchService {
  search(payload: SearchPayload): Promise<SearchResponse>;
  /** جستجوی سریع فقط در منو (برای header search) */
  searchNavigation(query: string, locale?: string): Promise<SearchResult[]>;
}

import { universalSearchService } from "@/modules/search/services/search.service";

// ─── Real ─────────────────────────────────────────────────────────────────────

export class RealSearchService implements ISearchService {
  constructor(private http: HttpClient) {}

  async search(payload: SearchPayload): Promise<SearchResponse> {
    try {
      const uniRes = await universalSearchService.search(
        payload.query || "",
        "all",
        payload.locale || "fa"
      );
      const results: SearchResult[] = uniRes.results.map((item) => ({
        href: item.href,
        title: payload.locale === "en" && item.titleEn ? item.titleEn : item.title,
        section: item.breadcrumbs[item.breadcrumbs.length - 1] || item.category,
        type: (item.category === "modules"
          ? "navigation"
          : item.category === "projects" || item.category === "tasks"
          ? "project"
          : item.category === "personnel"
          ? "user"
          : "document") as SearchResult["type"],
        excerpt: payload.locale === "en" && item.snippetEn ? item.snippetEn : item.snippet,
      }));

      const filtered = payload.types ? results.filter((r) => payload.types!.includes(r.type)) : results;
      return {
        results: filtered.slice(0, payload.limit || 20),
        total: filtered.length,
        query: payload.query,
      };
    } catch {
      const params = {
        q: payload.query,
        locale: payload.locale,
        limit: payload.limit,
      };
      return await this.http.get<SearchResponse>("/search", { params });
    }
  }

  async searchNavigation(
    query: string,
    locale = "fa",
  ): Promise<SearchResult[]> {
    const res = await this.search({
      query,
      locale,
      types: ["navigation"],
      limit: 10,
    });
    return res.results;
  }
}
