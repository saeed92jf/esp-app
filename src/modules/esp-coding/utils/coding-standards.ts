// src/modules/esp-coding/utils/coding-standards.ts
import type { MaterialFormRecord } from "../types";
import { resolveOptionCodeUnit } from "./form-specs";

/**
 * Unified bilingual combo labels shared across ProductCodingView,
 * FormAndMaterialCodingView, and CodingWorkbench.
 */
export const CODING_COMBO_LABELS = {
  product: {
    productionCategory: { en: "Production Category", fa: "دسته تولید (Production Category)" },
    internalProduct: { en: "Internal Product", fa: "محصول داخلی (Internal Product)" },
    productType: { en: "Product Type", fa: "نوع محصول (Product Type)" },
    shape: { en: "Shape", fa: "شکل هندسی (Shape)" },
    type: { en: "Type", fa: "تیپ ساختار (Type)" },
    liftHoleSize: { en: "Lift / Hole Size", fa: "سایز سوراخ / لیفت (Lift / Hole Size)" },
    techSpec: { en: "Tech Spec / MTO", fa: "مشخصه فنی / MTO (Tech Spec)" },
  },
  form: {
    generalForm: { en: "General Form", fa: "فرم کلان (General Form)" },
    categoryForm: { en: "Category Form", fa: "دسته فرم (Category Form)" },
    subForm: { en: "Sub Form", fa: "زیرفرم (Sub Form)" },
  },
  material: {
    basicMaterial: { en: "Basic Material", fa: "متریال پایه (Basic Material)" },
    subMaterial: { en: "Sub Material", fa: "زیرگروه متریال (Sub Material)" },
    materialGroup: { en: "Material Group", fa: "گروه متریال (Material Group)" },
    specification: { en: "Specification (SPEC)", fa: "استاندارد (SPEC)" },
    grade: { en: "Grade", fa: "گرید (GRADE)" },
    class: { en: "Class", fa: "کلاس (CLASS)" },
  },
} as const;

/**
 * Normalizes a material's FORM string (which may be compound, e.g. "Plate, Sheet and Strip")
 * into individual lowercase tokens for accurate Form <-> Material linking.
 */
export function tokenizeMaterialForm(rawForm?: string | null): string[] {
  if (!rawForm) return [];
  const cleaned = rawForm
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\band\b/g, ",")
    .replace(/[&/]/g, ",");

  const rawTokens = cleaned
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t && t !== "--" && t !== "-");

  const expanded = new Set<string>();
  for (const tok of rawTokens) {
    expanded.add(tok);
    // Singular/plural & domain synonyms from Coding.xlsx
    if (tok.endsWith("s") && tok.length > 3) expanded.add(tok.slice(0, -1));
    if (tok.includes("forging")) {
      expanded.add("forging");
      expanded.add("forgings");
      expanded.add("flange");
    }
    if (tok.includes("fitting")) {
      expanded.add("fitting");
      expanded.add("fittings");
    }
    if (tok.includes("bolting") || tok.includes("bolt")) {
      expanded.add("bolting");
      expanded.add("bolt");
      expanded.add("stud");
      expanded.add("nut");
    }
    if (tok.includes("pipe")) {
      expanded.add("pipe");
    }
    if (tok.includes("tube")) {
      expanded.add("tube");
      expanded.add("tubes");
    }
    if (tok.includes("bar")) {
      expanded.add("bar");
      expanded.add("bars");
    }
    if (tok.includes("wire")) {
      expanded.add("wire");
      expanded.add("wire mesh");
    }
  }
  return Array.from(expanded);
}

/**
 * Checks whether a MaterialMaster/Combination `form` matches any token from a MaterialFormRecord.
 */
export function doesMaterialMatchFormTokens(
  materialFormStr: string | undefined | null,
  allowableFormTokens: string[]
): boolean {
  if (allowableFormTokens.length === 0) return true;
  const trimmed = (materialFormStr || "").trim();
  if (!trimmed || trimmed === "--" || trimmed === "-") return true;

  const matTokens = tokenizeMaterialForm(trimmed);
  if (matTokens.length === 0) return true;

  const allowExpanded = new Set<string>();
  for (const tok of allowableFormTokens) {
    tokenizeMaterialForm(tok).forEach((t) => allowExpanded.add(t));
  }

  for (const mt of matTokens) {
    if (allowExpanded.has(mt)) return true;
    for (const at of allowExpanded) {
      if (mt.includes(at) || at.includes(mt)) return true;
    }
  }
  return false;
}

export interface FlatFormValidationResult {
  isValid: boolean;
  suggestedSubForm?: string;
  messageFa?: string;
  messageEn?: string;
}

/**
 * Validates Flat Form dimensions against TBL_Material_Coding_New TitileDetailsForm rules:
 * - Plate:        Thickness >= 4.76 mm, Width > 250 mm
 * - Flat Bar:     Thickness >= 4.76 mm, Width <= 250 mm
 * - Sheet:        Thickness < 4.76 mm,  Width >= 610 mm
 * - Strip:        Thickness < 4.76 mm,  Width < 610 mm
 */
export function validateFlatFormDimensions(
  subForm: string,
  thkMm: number,
  widthMm: number
): FlatFormValidationResult {
  if (Number.isNaN(thkMm) || Number.isNaN(widthMm) || thkMm <= 0 || widthMm <= 0) {
    return {
      isValid: false,
      messageFa: "ضخامت و عرض باید مقادیر عددی مثبت باشند.",
      messageEn: "Thickness and width must be positive numbers.",
    };
  }

  const sf = subForm.trim().toLowerCase();
  if (sf === "plate") {
    if (thkMm < 4.76) {
      const sug = widthMm >= 610 ? "Sheet" : "Strip";
      return {
        isValid: false,
        suggestedSubForm: sug,
        messageFa: `طبق استاندارد، ضخامت کمتر از 4.76 mm باید «${sug}» انتخاب شود (نه Plate).`,
        messageEn: `Per standard, thickness < 4.76 mm should use "${sug}" instead of Plate.`,
      };
    }
    if (widthMm <= 250) {
      return {
        isValid: false,
        suggestedSubForm: "Flat Bar",
        messageFa: "طبق استاندارد، برای ضخامت ≥ 4.76 mm و عرض ≤ 250 mm باید «Flat Bar» انتخاب شود.",
        messageEn: 'Per standard, thickness ≥ 4.76 mm with width ≤ 250 mm should use "Flat Bar".',
      };
    }
  } else if (sf === "flat bar") {
    if (thkMm < 4.76) {
      const sug = widthMm >= 610 ? "Sheet" : "Strip";
      return {
        isValid: false,
        suggestedSubForm: sug,
        messageFa: `ضخامت کمتر از 4.76 mm در محدوده «${sug}» قرار می‌گیرد.`,
        messageEn: `Thickness < 4.76 mm falls under "${sug}".`,
      };
    }
    if (widthMm > 250) {
      return {
        isValid: false,
        suggestedSubForm: "Plate",
        messageFa: "برای عرض بیشتر از 250 mm و ضخامت ≥ 4.76 mm باید «Plate» انتخاب شود.",
        messageEn: 'Width > 250 mm with thickness ≥ 4.76 mm should use "Plate".',
      };
    }
  } else if (sf === "sheet") {
    if (thkMm >= 4.76) {
      const sug = widthMm > 250 ? "Plate" : "Flat Bar";
      return {
        isValid: false,
        suggestedSubForm: sug,
        messageFa: `ضخامت ≥ 4.76 mm باید با زیرفرم «${sug}» کدگذاری شود.`,
        messageEn: `Thickness ≥ 4.76 mm should be coded as "${sug}".`,
      };
    }
    if (widthMm < 610) {
      return {
        isValid: false,
        suggestedSubForm: "Strip",
        messageFa: "برای ضخامت < 4.76 mm و عرض < 610 mm باید «Strip» انتخاب شود.",
        messageEn: 'Thickness < 4.76 mm with width < 610 mm should use "Strip".',
      };
    }
  } else if (sf === "strip") {
    if (thkMm >= 4.76) {
      const sug = widthMm > 250 ? "Plate" : "Flat Bar";
      return {
        isValid: false,
        suggestedSubForm: sug,
        messageFa: `ضخامت ≥ 4.76 mm در محدوده «${sug}» قرار می‌گیرد.`,
        messageEn: `Thickness ≥ 4.76 mm falls under "${sug}".`,
      };
    }
    if (widthMm >= 610) {
      return {
        isValid: false,
        suggestedSubForm: "Sheet",
        messageFa: "برای عرض ≥ 610 mm و ضخامت < 4.76 mm باید «Sheet» انتخاب شود.",
        messageEn: 'Width ≥ 610 mm with thickness < 4.76 mm should use "Sheet".',
      };
    }
  }

  return { isValid: true };
}

const BASE62_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/**
 * Encodes a non-negative integer (0..61) into a single Base-62 character (0-9, A-Z, a-z).
 */
export function toBase62OneChar(value: number | string): string {
  const num = typeof value === "number" ? value : parseInt(String(value || "0").trim(), 10);
  if (Number.isNaN(num) || num <= 0) return "0";
  const clamped = Math.min(61, Math.round(num));
  return BASE62_ALPHABET[clamped];
}

/**
 * Encodes a non-negative integer into a fixed-width Base-62 string (0-9, A-Z, a-z).
 */
export function toBase62Fixed(value: number | string, width: number): string {
  const num = typeof value === "number" ? value : parseInt(String(value || "0").trim(), 10);
  const max = 62 ** width - 1;
  let n = Number.isNaN(num) || num <= 0 ? 0 : Math.min(max, Math.round(num));
  let out = "";
  for (let i = 0; i < width; i++) {
    out = BASE62_ALPHABET[n % 62] + out;
    n = Math.floor(n / 62);
  }
  return out;
}

/**
 * Encodes a permanent Product ID (0..238,327) into a fixed 3-character Base-62 string.
 */
export function toBase62ThreeChar(value: number | string): string {
  return toBase62Fixed(value, 3);
}

/**
 * Encodes a non-negative integer (0..14,776,335) into a fixed 4-character Base-62 string (0-9, A-Z, a-z).
 */
export function toBase62FourChar(value: number): string {
  return toBase62Fixed(value, 4);
}

/**
 * Decodes a single Base-62 character into its integer value (0..61), or -1 if invalid.
 */
export function fromBase62Char(ch: string): number {
  if (!ch || ch.length !== 1) return -1;
  return BASE62_ALPHABET.indexOf(ch);
}

/**
 * Decodes a Base-62 string into a non-negative integer, or -1 if invalid.
 */
export function fromBase62String(str: string): number {
  const s = (str || "").trim();
  if (!s) return -1;
  let val = 0;
  for (let i = 0; i < s.length; i++) {
    const d = BASE62_ALPHABET.indexOf(s[i]);
    if (d < 0) return -1;
    val = val * 62 + d;
  }
  return val;
}

/**
 * Unpacks a 4-character Base-62 dimension block back into discrete (u1, u2, u3) units (0..244).
 */
export function unpackDimsFromBase62(code4: string): { u1: number; u2: number; u3: number; packed: number } | null {
  const packed = fromBase62String(code4);
  if (packed < 0 || packed >= 245 ** 3) return null;
  const u3 = packed % 245;
  const q = Math.floor(packed / 245);
  const u2 = q % 245;
  const u1 = Math.floor(q / 245);
  return { u1, u2, u3, packed };
}

/**
 * Packs 3 discrete dimension units (each 0..244) into a single integer < 62^4
 * and encodes as a fixed 4-character Base-62 string.
 * (245^3 = 14,706,125 < 14,776,336 = 62^4)
 */
export function packDimsToBase62(d1Units: number, d2Units: number, d3Units: number): string {
  const u1 = Math.max(0, Math.min(244, Math.round(d1Units)));
  const u2 = Math.max(0, Math.min(244, Math.round(d2Units)));
  const u3 = Math.max(0, Math.min(244, Math.round(d3Units)));
  const packed = (u1 * 245 + u2) * 245 + u3;
  return toBase62FourChar(packed);
}

/**
 * Converts a raw dimension string into a clamped 0..244 integer unit.
 */
function parseDimUnit(raw: string, scaleDivisor = 1): number {
  const clean = (raw || "").trim();
  if (!clean) return 0;
  const numMatch = clean.match(/(\d+(?:\.\d+)?)/);
  if (numMatch) {
    return Math.max(0, Math.min(244, Math.round(parseFloat(numMatch[1]) / scaleDivisor)));
  }
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) % 245;
  }
  return hash;
}

export interface DimensionRangeValidation {
  isValid: boolean;
  warningsFa: string[];
  warningsEn: string[];
  hexBreakdown: string;
}

export function validateAndExplainFlatDimensions(
  thkStr: string,
  widthStr: string,
  lengthStr: string,
  isLengthMode = true
): DimensionRangeValidation {
  const warningsFa: string[] = [];
  const warningsEn: string[] = [];

  const t = parseFloat(thkStr);
  const w = parseFloat(widthStr);
  const l = parseFloat(lengthStr);

  if (Number.isNaN(t) || t < 0.5 || t > 122) {
    warningsFa.push("ضخامت مجاز بین 0.5 تا 122 mm است.");
    warningsEn.push("Thickness must be between 0.5 and 122 mm.");
  }
  if (Number.isNaN(w) || w < 20 || w > 4880) {
    warningsFa.push("عرض مجاز بین 20 تا 4880 mm است.");
    warningsEn.push("Width must be between 20 and 4880 mm.");
  }
  if (isLengthMode && (Number.isNaN(l) || l < 50 || l > 12200)) {
    warningsFa.push("طول مجاز بین 50 تا 12200 mm است.");
    warningsEn.push("Length must be between 50 and 12200 mm.");
  }

  const tUnits = Math.max(0, Math.min(244, Math.round((Number.isNaN(t) ? 10 : t) * 2)));
  const wUnits = Math.max(0, Math.min(244, Math.round((Number.isNaN(w) ? 1500 : w) / 20)));
  const lUnits = isLengthMode
    ? Math.max(0, Math.min(244, Math.round((Number.isNaN(l) ? 6000 : l) / 50)))
    : 0;

  const packed = (tUnits * 245 + wUnits) * 245 + lUnits;
  const b62 = toBase62FourChar(packed);

  const hexBreakdown = isLengthMode
    ? `(${tUnits}, ${wUnits}, ${lUnits}) → ${packed.toLocaleString("en-US")}₁₀ → ${b62}₆₂`
    : `(${tUnits}, ${wUnits}, Coil=0) → ${packed.toLocaleString("en-US")}₁₀ → ${b62}₆₂`;

  return {
    isValid: warningsFa.length === 0,
    warningsFa,
    warningsEn,
    hexBreakdown,
  };
}

const NPS_UNIT_MAP: Record<string, number> = {
  '1/2"': 4,
  '3/4"': 5,
  '1"': 6,
  '1.5"': 8,
  '2"': 10,
  '3"': 12,
  '4"': 14,
  '6"': 16,
  '8"': 18,
  '10"': 20,
  '12"': 22,
  '14"': 24,
  '16"': 26,
  '18"': 28,
  '20"': 30,
  '24"': 34,
};

export interface FormDimensionCodeParams {
  generalForm: string;
  categoryForm: string;
  subForm: string;
  thkValue: string;
  widthValue: string;
  lengthValue: string;
  isLengthMode: boolean;
  pitchTypeCode: string;
  holeSizeCode: string;
  pitchSizeCode: string;
  specDim1: string;
  specDim2: string;
  specDim3: string;
}

export function resolveFormDimensionUnits(params: FormDimensionCodeParams): [number, number, number] {
  const {
    generalForm: gf,
    categoryForm: cf,
    thkValue,
    widthValue,
    lengthValue,
    isLengthMode,
    pitchTypeCode,
    holeSizeCode,
    pitchSizeCode,
    specDim1,
    specDim2,
    specDim3,
  } = params;

  if (gf === "Flat Form") {
    if (cf === "Perforated Sheet") {
      const u1 = resolveOptionCodeUnit(specDim1) || parseInt(pitchTypeCode, 10) || 1;
      const u2 = resolveOptionCodeUnit(specDim2) || parseInt(holeSizeCode, 10) || 1;
      const u3 = resolveOptionCodeUnit(specDim3) || parseInt(pitchSizeCode, 10) || 1;
      return [u1, u2, u3];
    }
    const t = Math.max(0.5, Math.min(122, parseFloat(thkValue) || 10.0));
    const w = Math.max(20, Math.min(4880, parseFloat(widthValue) || 1500));
    const l = isLengthMode ? Math.max(50, Math.min(12200, parseFloat(lengthValue) || 6000)) : 0;
    return [Math.round(t * 2), Math.round(w / 20), Math.round(l / 50)];
  }

  if (gf === "Forge Form" && cf === "Standard Flange") {
    const nUnit = resolveOptionCodeUnit(specDim1) || NPS_UNIT_MAP[specDim1] || parseDimUnit(specDim1);
    const d2 = specDim2.toLowerCase();
    const tUnit = d2.includes("welding neck")
      ? 16
      : d2.includes("slip")
      ? 12
      : d2.includes("blind")
      ? 14
      : d2.includes("socket")
      ? 15
      : resolveOptionCodeUnit(specDim2) || 1;
    const cUnit = specDim3.includes("300")
      ? 13
      : specDim3.includes("600")
      ? 14
      : specDim3.includes("900")
      ? 15
      : specDim3.includes("1500")
      ? 16
      : specDim3.includes("2500")
      ? 21
      : resolveOptionCodeUnit(specDim3) || 12;
    return [nUnit, tUnit, cUnit];
  }

  if (gf === "Cylinder Form") {
    const u1 = resolveOptionCodeUnit(specDim1) || NPS_UNIT_MAP[specDim1] || parseDimUnit(specDim1);
    const u2 = resolveOptionCodeUnit(specDim2) || parseDimUnit(specDim2);
    const u3 = resolveOptionCodeUnit(specDim3, 50) || parseDimUnit(specDim3, 50);
    return [u1, u2, u3];
  }

  if (gf === "Fitting Form") {
    const u1 = resolveOptionCodeUnit(specDim1) || NPS_UNIT_MAP[specDim1] || parseDimUnit(specDim1);
    const u2 = resolveOptionCodeUnit(specDim2) || parseDimUnit(specDim2);
    const u3 = resolveOptionCodeUnit(specDim3) || parseDimUnit(specDim3);
    return [u1, u2, u3];
  }

  if (gf === "Connection Form") {
    return [
      resolveOptionCodeUnit(specDim1) || parseDimUnit(specDim1),
      resolveOptionCodeUnit(specDim2) || parseDimUnit(specDim2),
      resolveOptionCodeUnit(specDim3) || parseDimUnit(specDim3),
    ];
  }

  return [
    resolveOptionCodeUnit(specDim1, 0.5) || parseDimUnit(specDim1, 0.5),
    resolveOptionCodeUnit(specDim2, 20) || parseDimUnit(specDim2, 20),
    resolveOptionCodeUnit(specDim3, 50) || parseDimUnit(specDim3, 50),
  ];
}

export function explainFormDimensionBase62(params: FormDimensionCodeParams): {
  u1: number;
  u2: number;
  u3: number;
  packed: number;
  base62: string;
  formulaText: string;
} {
  const [raw1, raw2, raw3] = resolveFormDimensionUnits(params);
  const u1 = Math.max(0, Math.min(244, Math.round(raw1)));
  const u2 = Math.max(0, Math.min(244, Math.round(raw2)));
  const u3 = Math.max(0, Math.min(244, Math.round(raw3)));
  const packed = (u1 * 245 + u2) * 245 + u3;
  const base62 = toBase62FourChar(packed);
  return {
    u1,
    u2,
    u3,
    packed,
    base62,
    formulaText: `((${u1} × 245 + ${u2}) × 245 + ${u3}) = ${packed.toLocaleString("en-US")}₁₀ → ${base62}₆₂`,
  };
}

/**
 * Computes the compact 4-char Base-62 dimension code for all 9 General Forms.
 */
export function computeFormDimensionCode(params: FormDimensionCodeParams): string {
  const [u1, u2, u3] = resolveFormDimensionUnits(params);
  return packDimsToBase62(u1, u2, u3);
}

/**
 * Parses DefaultDetailForms (e.g., "10,1500,6000") from TBL_Material_Coding_New
 */
export function parseDefaultDetailForms(
  formRecord?: { defaultDetailForms?: string | null } | null
): string[] {
  const raw = formRecord?.defaultDetailForms || "";
  if (!raw.trim()) return [];
  return raw
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Normalizes a Material Code for forgiving reverse lookup (with/without hyphen & padding).
 */
export function normalizeMaterialCodeForLookup(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}
