// src/core/search/fuzzy-matcher.ts
// ─────────────────────────────────────────────────────────────────────────────
// Damerau-Levenshtein fuzzy matcher for typos, missing/extra/transposed chars

import { SEARCH_CONFIG } from "./search-config";
import { normalizeSearchText, tokenizeSearchText } from "./search-normalizer";

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

export function fuzzyTokenMatch(
  queryToken: string,
  targetToken: string,
  maxRatio = SEARCH_CONFIG.fuzzyMaxDistanceRatio
): { matched: boolean; similarity: number } {
  const q = normalizeSearchText(queryToken);
  const t = normalizeSearchText(targetToken);
  if (!q || !t) return { matched: false, similarity: 0 };
  if (q === t) return { matched: true, similarity: 1 };
  if (t.includes(q)) return { matched: true, similarity: 0.9 };
  if (q.length < SEARCH_CONFIG.fuzzyMinTokenLength) {
    return { matched: false, similarity: 0 };
  }

  const maxDist = Math.max(1, Math.floor(Math.max(q.length, t.length) * maxRatio));
  if (Math.abs(q.length - t.length) > maxDist + 2) {
    return { matched: false, similarity: 0 };
  }

  // Also compare against prefix slice of target for partial-word typing mistakes
  const distFull = damerauLevenshtein(q, t);
  const prefix = t.slice(0, Math.min(t.length, q.length + 1));
  const distPrefix = damerauLevenshtein(q, prefix);
  const bestDist = Math.min(distFull, distPrefix);
  const denom = Math.max(q.length, distFull <= distPrefix ? t.length : prefix.length);
  const similarity = denom > 0 ? Math.max(0, 1 - bestDist / denom) : 0;

  return {
    matched: bestDist <= maxDist && similarity >= 0.55,
    similarity,
  };
}

export function fuzzyTextMatch(
  query: string,
  targetText: string
): { matched: boolean; score: number; matchedTokens: string[] } {
  const qTokens = tokenizeSearchText(query);
  const tTokens = tokenizeSearchText(targetText);
  if (qTokens.length === 0 || tTokens.length === 0) {
    return { matched: false, score: 0, matchedTokens: [] };
  }

  let totalSim = 0;
  const matchedTokens: string[] = [];

  for (const qt of qTokens) {
    let bestSim = 0;
    let bestTarget = "";
    for (const tt of tTokens) {
      const res = fuzzyTokenMatch(qt, tt);
      if (res.matched && res.similarity > bestSim) {
        bestSim = res.similarity;
        bestTarget = tt;
      }
    }
    if (bestSim === 0) {
      return { matched: false, score: 0, matchedTokens: [] };
    }
    totalSim += bestSim;
    if (bestTarget) matchedTokens.push(bestTarget);
  }

  return {
    matched: true,
    score: totalSim / qTokens.length,
    matchedTokens,
  };
}
