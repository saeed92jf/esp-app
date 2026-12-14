// src/core/search/search-operators.ts
// ─────────────────────────────────────────────────────────────────────────────
// Optional Advanced Search Operator Parser
// Supports: AND, OR, NOT, "exact phrase", field:value, numeric/date comparisons

import type { ParsedSearchOperators } from "./search-types";
import { normalizeSearchText } from "./search-normalizer";

export function parseSearchOperators(rawQuery: string): ParsedSearchOperators {
  const trimmed = rawQuery.trim();
  const empty: ParsedSearchOperators = {
    cleanQuery: "",
    requiredTerms: [],
    orGroups: [],
    excludedTerms: [],
    exactPhrases: [],
    fields: {},
    comparisons: [],
    hasOperators: false,
  };
  if (!trimmed) return empty;

  let working = trimmed;
  const exactPhrases: string[] = [];
  const fields: Record<string, string[]> = {};
  const comparisons: ParsedSearchOperators["comparisons"] = [];
  const excludedTerms: string[] = [];
  let hasOperators = false;

  // 1. Extract quoted exact phrases "..."
  working = working.replace(/"([^"]+)"/g, (_, phrase: string) => {
    const clean = phrase.trim();
    if (clean) {
      exactPhrases.push(clean);
      hasOperators = true;
    }
    return " ";
  });

  // 2. Extract field:value and field>=value / field<=value / field>value / field<value
  working = working.replace(
    /\b([a-zA-Z_]+)(>=|<=|>|<|:)([^\s]+)/g,
    (_, rawField: string, op: string, rawVal: string) => {
      const field = rawField.toLowerCase();
      const val = rawVal.trim();
      if (!val) return " ";
      hasOperators = true;
      if (op === ":") {
        fields[field] = [...(fields[field] ?? []), val];
      } else {
        comparisons.push({
          field,
          operator: op as ">" | "<" | ">=" | "<=",
          value: val,
        });
      }
      return " ";
    }
  );

  // 3. Tokenize remaining boolean operators (AND / OR / NOT / -term)
  const rawTokens = working.split(/\s+/).filter(Boolean);
  const requiredTerms: string[] = [];
  const orGroups: string[][] = [];
  let negateNext = false;
  let pendingOr = false;

  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i];
    const upper = tok.toUpperCase();
    if (upper === "AND") {
      hasOperators = true;
      continue;
    }
    if (upper === "OR") {
      hasOperators = true;
      pendingOr = true;
      continue;
    }
    if (upper === "NOT") {
      hasOperators = true;
      negateNext = true;
      continue;
    }
    if (tok.startsWith("-") && tok.length > 1) {
      hasOperators = true;
      excludedTerms.push(tok.slice(1));
      continue;
    }

    if (negateNext) {
      excludedTerms.push(tok);
      negateNext = false;
      continue;
    }

    if (pendingOr && requiredTerms.length > 0) {
      const prev = requiredTerms.pop()!;
      orGroups.push([prev, tok]);
      pendingOr = false;
      continue;
    }

    requiredTerms.push(tok);
  }

  const cleanParts = [...requiredTerms, ...exactPhrases];
  const cleanQuery = normalizeSearchText(cleanParts.join(" "));

  return {
    cleanQuery,
    requiredTerms,
    orGroups,
    excludedTerms,
    exactPhrases,
    fields,
    comparisons,
    hasOperators,
  };
}
