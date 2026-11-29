import { customersService } from "@/modules/customers/services/customers.service";
import type { CustomerOption } from "@/modules/customers/types/customers.types";

interface LogoIndexEntry {
  normNames: string[];
  abbrvs: string[];
  logoUrl: string;
}

const GENERIC_TOKENS = new Set([
  "petrochemical",
  "oil",
  "gas",
  "refinery",
  "energy",
  "polymer",
  "polymers",
  "chemical",
  "chemicals",
  "investment",
  "development",
  "engineering",
  "iran",
  "national",
  "iranian",
  "and",
  "of",
  "the",
  "for",
]);

let cachedIndexPromise: Promise<LogoIndexEntry[]> | null = null;

function extractParentheticalAbbrvs(raw: string): string[] {
  const matches = raw.match(/\(([^)]{2,15})\)/g);
  if (!matches) return [];
  return matches
    .map((m) => m.slice(1, -1).trim().toLowerCase())
    .filter((s) => s.length >= 2 && /^[a-z0-9-]+$/i.test(s));
}

export function normalizeEndUserName(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .replace(/[ي]/g, "ی")
    .replace(/[ك]/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .replace(/\([^)]*\)/g, " ")
    .replace(/&/g, " and ")
    .replace(/[\u200c\u200b\u2010-\u2015\-.,/_'"]+/g, " ")
    .replace(/\brefining\b/g, "refinery")
    .replace(/\bpetrochemicals\b/g, "petrochemical")
    .replace(
      /\b(company|co|industries|industry|industrial|complex|corp|corporation|inc|ltd|limited|llc|plc|group)\b/g,
      " "
    )
    .replace(/(شرکت|سهامی عام|سهامی خاص|مجتمع|صنایع)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function buildLogoIndex(): Promise<LogoIndexEntry[]> {
  const entries: LogoIndexEntry[] = [];

  const [customerOptions, plantsModule, holdingsModule] = await Promise.all([
    customersService.getCustomerOptions(undefined, 1000).catch((): CustomerOption[] => []),
    import("@/modules/customers/data/plants.data").catch(() => null),
    import("@/modules/customers/data/holdings.data").catch(() => null),
  ]);

  for (const c of customerOptions) {
    if (!c.logo_url) continue;
    const rawNames = [c.company_name_en, c.label].filter(Boolean) as string[];
    const normNames = Array.from(new Set(rawNames.map(normalizeEndUserName).filter(Boolean)));
    const abbrvs = rawNames.flatMap(extractParentheticalAbbrvs);
    if (normNames.length > 0) {
      entries.push({ normNames, abbrvs, logoUrl: c.logo_url });
    }
  }

  if (plantsModule?.IRANIAN_PLANTS) {
    for (const p of plantsModule.IRANIAN_PLANTS) {
      if (!p.logoUrl) continue;
      const rawNames = [p.complexNameEn, p.nameEn, p.complexNameFa, p.nameFa].filter(
        (v): v is string => Boolean(v)
      );
      const normNames = Array.from(new Set(rawNames.map(normalizeEndUserName).filter(Boolean)));
      const abbrvs = rawNames.flatMap(extractParentheticalAbbrvs);
      if (normNames.length > 0) {
        entries.push({ normNames, abbrvs, logoUrl: p.logoUrl });
      }
    }
  }

  if (holdingsModule?.IRANIAN_HOLDINGS) {
    for (const h of holdingsModule.IRANIAN_HOLDINGS) {
      if (!h.logoUrl) continue;
      const rawNames = [h.nameEn, h.nameFa].filter((v): v is string => Boolean(v));
      const normNames = Array.from(new Set(rawNames.map(normalizeEndUserName).filter(Boolean)));
      const abbrvs = [
        ...(h.companyAbbrv ? [h.companyAbbrv.toLowerCase()] : []),
        ...rawNames.flatMap(extractParentheticalAbbrvs),
      ];
      if (normNames.length > 0) {
        entries.push({ normNames, abbrvs, logoUrl: h.logoUrl });
      }
    }
  }

  return entries;
}

function getLogoIndex(): Promise<LogoIndexEntry[]> {
  if (!cachedIndexPromise) {
    cachedIndexPromise = buildLogoIndex();
  }
  return cachedIndexPromise;
}

function findBestLogoMatch(rawQuery: string, index: LogoIndexEntry[]): string | null {
  const trimmed = rawQuery.trim();
  if (!trimmed || trimmed === "-" || trimmed === "--") return null;

  const normQuery = normalizeEndUserName(trimmed);
  const queryAbbrvs = extractParentheticalAbbrvs(trimmed);
  const queryLower = trimmed.toLowerCase();

  // 1. Exact normalized name match
  if (normQuery) {
    for (const entry of index) {
      if (entry.normNames.includes(normQuery)) {
        return entry.logoUrl;
      }
    }
  }

  // 2. Abbreviation match (either whole query is an abbrv or parenthetical abbrv)
  const candidateAbbrvs = [
    ...(queryLower.length >= 2 && queryLower.length <= 12 && /^[a-z0-9-]+$/.test(queryLower)
      ? [queryLower]
      : []),
    ...queryAbbrvs,
  ];
  if (candidateAbbrvs.length > 0) {
    for (const entry of index) {
      if (entry.abbrvs.some((a) => candidateAbbrvs.includes(a))) {
        return entry.logoUrl;
      }
    }
  }

  // 3. Distinctive token overlap match
  if (!normQuery) return null;
  const queryTokens = normQuery.split(" ").filter((t) => t.length > 1);
  const distinctiveQuery = queryTokens.filter((t) => !GENERIC_TOKENS.has(t));
  if (distinctiveQuery.length === 0) return null;

  let bestUrl: string | null = null;
  let bestScore = 0;

  for (const entry of index) {
    for (const cand of entry.normNames) {
      const candTokens = cand.split(" ").filter((t) => t.length > 1);
      const distinctiveCand = candTokens.filter((t) => !GENERIC_TOKENS.has(t));
      if (distinctiveCand.length === 0) continue;

      const candSet = new Set(candTokens);
      const matchedDistinctive = distinctiveQuery.filter((t) => candSet.has(t));
      if (matchedDistinctive.length === 0) continue;

      // Require all distinctive query tokens to match, OR all distinctive candidate tokens to match
      const allQueryMatched = matchedDistinctive.length === distinctiveQuery.length;
      const querySet = new Set(queryTokens);
      const allCandMatched = distinctiveCand.every((t) => querySet.has(t));
      if (!allQueryMatched && !allCandMatched) continue;

      const unionSize = new Set([...queryTokens, ...candTokens]).size;
      const overlapCount = queryTokens.filter((t) => candSet.has(t)).length;
      const score = overlapCount / unionSize;

      if (score > bestScore && score >= 0.45) {
        bestScore = score;
        bestUrl = entry.logoUrl;
      }
    }
  }

  return bestUrl;
}

/**
 * Resolves a logo URL for an ESP project's End_User (with optional Plant fallback).
 */
export async function resolveEndUserLogo(
  endUser?: string | number | null,
  plant?: string | number | null
): Promise<string | null> {
  const index = await getLogoIndex();
  if (endUser) {
    const match = findBestLogoMatch(String(endUser), index);
    if (match) return match;
  }
  if (plant) {
    const match = findBestLogoMatch(String(plant), index);
    if (match) return match;
  }
  return null;
}
