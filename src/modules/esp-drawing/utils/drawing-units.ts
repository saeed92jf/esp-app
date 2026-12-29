import type { DrawingUnit } from "../types";

/**
 * AutoCAD $INSUNITS header mapping (DXF/DWG standard).
 * Returns "unitless" when undefined so the viewer prompts the user instead of silently assuming mm.
 */
const INSUNITS_MAP: Record<number, DrawingUnit> = {
  1: "in",
  2: "ft",
  4: "mm",
  5: "cm",
  6: "m",
};

/** Scale factor to convert 1 drawing unit -> millimeters. */
const TO_MM_FACTOR: Record<DrawingUnit, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  in: 25.4,
  ft: 304.8,
  unitless: 1,
};

export const UNIT_LABELS: Record<DrawingUnit, { en: string; fa: string; symbol: string }> = {
  mm: { en: "Millimeter", fa: "میلی‌متر", symbol: "mm" },
  cm: { en: "Centimeter", fa: "سانتی‌متر", symbol: "cm" },
  m: { en: "Meter", fa: "متر", symbol: "m" },
  in: { en: "Inch", fa: "اینچ", symbol: "in" },
  ft: { en: "Foot", fa: "فوت", symbol: "ft" },
  unitless: { en: "Undefined", fa: "تعریف‌نشده", symbol: "units" },
};

export function parseInsUnits(raw: unknown): DrawingUnit {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return "unitless";
  return INSUNITS_MAP[n] ?? "unitless";
}

export function convertLength(value: number, from: DrawingUnit, to: DrawingUnit): number {
  if (!Number.isFinite(value)) return 0;
  if (from === to || from === "unitless" || to === "unitless") return value;
  const inMm = value * TO_MM_FACTOR[from];
  return inMm / TO_MM_FACTOR[to];
}

export function convertArea(value: number, from: DrawingUnit, to: DrawingUnit): number {
  if (!Number.isFinite(value)) return 0;
  if (from === to || from === "unitless" || to === "unitless") return value;
  const f = TO_MM_FACTOR[from] / TO_MM_FACTOR[to];
  return value * f * f;
}

export function formatNumber(value: number, precision = 2): string {
  if (!Number.isFinite(value)) return "—";
  const p = Math.max(0, Math.min(6, Math.round(precision)));
  return value.toFixed(p);
}

export function formatLength(value: number, unit: DrawingUnit, precision = 2): string {
  return `${formatNumber(value, precision)} ${UNIT_LABELS[unit].symbol}`;
}

export function formatArea(value: number, unit: DrawingUnit, precision = 2): string {
  const sym = UNIT_LABELS[unit].symbol;
  return `${formatNumber(value, precision)} ${sym === "units" ? "units²" : `${sym}²`}`;
}
