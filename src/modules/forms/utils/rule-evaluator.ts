// src/modules/forms/utils/rule-evaluator.ts
// Safe, declarative rule engine & formula evaluator for ESP Forms.
// Never uses eval(), Function(), or arbitrary JavaScript.

import type {
  ConditionGroup,
  ConditionItem,
  FormFieldDef,
  FormRuleDef,
} from "../types/forms.types";

function toNumber(val: unknown): number {
  if (val === null || val === undefined || val === "" || typeof val === "boolean") {
    return 0;
  }
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  const cleaned = String(val).replace(/,/g, "").trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isEmpty(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === "string") return val.trim() === "";
  if (Array.isArray(val)) return val.length === 0;
  return false;
}

export function evaluateCondition(
  cond: ConditionItem,
  data: Record<string, unknown>,
  userCtx?: { role?: string; department_id?: string | null }
): boolean {
  const fieldKey = (cond.field || "").trim();
  const op = (cond.op || "equals").toLowerCase();
  const expected = cond.value;

  let actual: unknown;
  if (fieldKey === "$user.role") {
    actual = userCtx?.role;
  } else if (fieldKey === "$user.department") {
    actual = userCtx?.department_id;
  } else {
    actual = data[fieldKey];
  }

  switch (op) {
    case "is_empty":
      return isEmpty(actual);
    case "is_not_empty":
      return !isEmpty(actual);
    case "equals":
      return String(actual ?? "").trim().toLowerCase() === String(expected ?? "").trim().toLowerCase();
    case "not_equals":
      return String(actual ?? "").trim().toLowerCase() !== String(expected ?? "").trim().toLowerCase();
    case "contains": {
      const needle = String(expected ?? "").trim().toLowerCase();
      if (Array.isArray(actual)) {
        return actual.some((item) => String(item).trim().toLowerCase() === needle);
      }
      return String(actual ?? "").toLowerCase().includes(needle);
    }
    case "not_contains": {
      const needle = String(expected ?? "").trim().toLowerCase();
      if (Array.isArray(actual)) {
        return !actual.some((item) => String(item).trim().toLowerCase() === needle);
      }
      return !String(actual ?? "").toLowerCase().includes(needle);
    }
    case "in": {
      const items = Array.isArray(expected)
        ? expected
        : String(expected ?? "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
      const set = new Set(items.map((x) => String(x).toLowerCase()));
      if (Array.isArray(actual)) {
        return actual.some((x) => set.has(String(x).toLowerCase()));
      }
      return set.has(String(actual ?? "").trim().toLowerCase());
    }
    case "not_in": {
      const items = Array.isArray(expected)
        ? expected
        : String(expected ?? "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
      const set = new Set(items.map((x) => String(x).toLowerCase()));
      return !set.has(String(actual ?? "").trim().toLowerCase());
    }
    case "gt":
      return toNumber(actual) > toNumber(expected);
    case "gte":
      return toNumber(actual) >= toNumber(expected);
    case "lt":
      return toNumber(actual) < toNumber(expected);
    case "lte":
      return toNumber(actual) <= toNumber(expected);
    default:
      return false;
  }
}

export function evaluateConditionGroup(
  group: ConditionGroup | null | undefined,
  data: Record<string, unknown>,
  userCtx?: { role?: string; department_id?: string | null }
): boolean {
  if (!group) return true;
  if (group.field && !group.conditions) {
    return evaluateCondition(group as ConditionItem, data, userCtx);
  }
  const conditions = group.conditions || [];
  if (conditions.length === 0) return true;
  const logic = (group.logic || "AND").toUpperCase();
  if (logic === "OR") {
    return conditions.some((c) => evaluateCondition(c, data, userCtx));
  }
  return conditions.every((c) => evaluateCondition(c, data, userCtx));
}

/**
 * Safe recursive-descent arithmetic & aggregate evaluator (NO eval / Function).
 * Supports +, -, *, /, parentheses, numeric literals, field keys,
 * SUM(table.col), COUNT(table), MIN(...), MAX(...), ROUND(x, d), ABS(x).
 */
export function evaluateSafeFormula(formula: string, data: Record<string, unknown>): number {
  if (!formula || !formula.trim()) return 0;

  let expr = formula.trim();
  expr = expr.replace(/\bSUM\(\s*([A-Za-z0-9_]+)\.([A-Za-z0-9_]+)\s*\)/gi, (_, tblKey, colKey) => {
    const rows = data[tblKey];
    if (!Array.isArray(rows)) return "0";
    const total = rows.reduce((acc, row) => {
      if (row && typeof row === "object") {
        return acc + toNumber((row as Record<string, unknown>)[colKey]);
      }
      return acc;
    }, 0);
    return String(total);
  });

  expr = expr.replace(/\bCOUNT\(\s*([A-Za-z0-9_]+)\s*\)/gi, (_, tblKey) => {
    const rows = data[tblKey];
    return String(Array.isArray(rows) ? rows.length : 0);
  });

  // Tokenize safely
  const tokens: string[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ("+-*/(),".includes(ch)) {
      tokens.push(ch);
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        numStr += expr[i++];
      }
      tokens.push(numStr);
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let ident = "";
      while (i < expr.length && /[A-Za-z0-9_]/.test(expr[i])) {
        ident += expr[i++];
      }
      tokens.push(ident);
      continue;
    }
    return 0;
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let val = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      val = op === "+" ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (peek() === "*" || peek() === "/") {
      const op = consume();
      const right = parseFactor();
      val = op === "*" ? val * right : right === 0 ? 0 : val / right;
    }
    return val;
  }

  function parseFactor(): number {
    const t = peek();
    if (!t) return 0;
    if (t === "+") {
      consume();
      return parseFactor();
    }
    if (t === "-") {
      consume();
      return -parseFactor();
    }
    if (t === "(") {
      consume();
      const inner = parseExpression();
      if (peek() === ")") consume();
      return inner;
    }
    if (/^[0-9.]+$/.test(t)) {
      consume();
      return Number(t) || 0;
    }
    if (/^[A-Za-z_]/.test(t)) {
      consume();
      if (peek() === "(") {
        consume();
        const args: number[] = [];
        if (peek() !== ")") {
          args.push(parseExpression());
          while (peek() === ",") {
            consume();
            args.push(parseExpression());
          }
        }
        if (peek() === ")") consume();
        const fname = t.toUpperCase();
        if (fname === "ROUND" && args.length >= 1) {
          const factor = Math.pow(10, Math.max(0, Math.round(args[1] ?? 0)));
          return Math.round(args[0] * factor) / factor;
        }
        if (fname === "MIN" && args.length > 0) return Math.min(...args);
        if (fname === "MAX" && args.length > 0) return Math.max(...args);
        if (fname === "ABS" && args.length > 0) return Math.abs(args[0]);
        return 0;
      }
      return toNumber(data[t]);
    }
    return 0;
  }

  try {
    const res = parseExpression();
    return Number.isFinite(res) ? Math.round(res * 10000) / 10000 : 0;
  } catch {
    return 0;
  }
}

export function evaluateFormState(
  fields: FormFieldDef[],
  rules: FormRuleDef[],
  rawData: Record<string, unknown>,
  userCtx?: { role?: string; department_id?: string | null }
): {
  data: Record<string, unknown>;
  visibility: Record<string, boolean>;
  required: Record<string, boolean>;
  readonly: Record<string, boolean>;
} {
  const data = { ...rawData };
  const visibility: Record<string, boolean> = {};
  const required: Record<string, boolean> = {};
  const readonly: Record<string, boolean> = {};

  for (const f of fields) {
    let vis = !f.hidden_by_default;
    if (f.conditional_visibility) {
      vis = evaluateConditionGroup(f.conditional_visibility, data, userCtx);
    }
    visibility[f.field_key] = vis;

    let req = Boolean(f.required);
    if (f.conditional_required && evaluateConditionGroup(f.conditional_required, data, userCtx)) {
      req = true;
    }
    required[f.field_key] = req;
    readonly[f.field_key] = Boolean(f.readonly);
  }

  const sortedRules = [...rules].sort((a, b) => (a.priority || 0) - (b.priority || 0));
  for (const rule of sortedRules) {
    if (!rule.is_active) continue;
    const matched = evaluateConditionGroup(rule.trigger_conditions, data, userCtx);
    for (const act of rule.actions || []) {
      const target = act.target_field;
      if (!target) continue;
      if (act.action === "show") visibility[target] = matched;
      else if (act.action === "hide") visibility[target] = !matched;
      else if (act.action === "require" && matched) required[target] = true;
      else if (act.action === "optional" && matched) required[target] = false;
      else if ((act.action === "disable" || act.action === "readonly") && matched) readonly[target] = true;
      else if (act.action === "enable" && matched) readonly[target] = false;
      else if (act.action === "set_value" && matched) data[target] = act.value;
      else if (act.action === "calculate" && matched && act.formula) {
        data[target] = evaluateSafeFormula(act.formula, data);
      }
    }
  }

  for (const f of fields) {
    if (f.field_type === "calculated" && f.calculation_formula) {
      data[f.field_key] = evaluateSafeFormula(f.calculation_formula, data);
    }
  }

  return { data, visibility, required, readonly };
}
