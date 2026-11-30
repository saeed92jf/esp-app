// src/modules/esp-coding/utils/coding-standards.ts
import type { MaterialFormRecord } from "../types";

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

/**
 * Encodes a numeric value into a fixed 2-character Base-36 code (00..ZZ, 0..1295),
 * similar to hex color encoding, keeping dimension segments compact and fixed-length.
 */
function toBase36TwoChar(value: number, maxUnits = 1295): string {
  const clamped = Math.max(0, Math.min(maxUnits, Math.round(value)));
  return clamped.toString(36).toUpperCase().padStart(2, "0");
}

/**
 * Encodes a numeric or alphanumeric dimension string into a fixed 2-char Base-36 segment.
 */
function encodeDimToken(raw: string, scaleDivisor = 1): string {
  const clean = (raw || "").trim();
  if (!clean) return "00";
  const numMatch = clean.match(/(\d+(?:\.\d+)?)/);
  if (numMatch) {
    const num = parseFloat(numMatch[1]) / scaleDivisor;
    return toBase36TwoChar(num);
  }
  const alpha = clean.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (!alpha) return "00";
  return alpha.slice(0, 2).padStart(2, "0");
}

const NPS_CODE_MAP: Record<string, string> = {
  '1/2"': "04",
  '3/4"': "05",
  '1"': "06",
  '1.5"': "08",
  '2"': "10",
  '3"': "12",
  '4"': "14",
  '6"': "16",
  '8"': "18",
  '10"': "20",
  '12"': "22",
  '14"': "24",
  '16"': "26",
  '18"': "28",
  '20"': "30",
  '24"': "34",
};

/**
 * Computes the compact 2-char-per-dimension Base-36 segment of a Form Code for all 9 General Forms.
 * - Flat Form: Thk (0.1mm units -> 2d), Width (5mm units -> 2d), Length (20mm units -> 2d, or 'CC' for Coil)
 * - Perforated Sheet: PitchType (2d), HoleSize (2d), PitchSize (2d)
 * - Forge / Cylinder / Fitting / Connection / Other: 2d + 2d + 2d (total 6 chars)
 */
export function computeFormDimensionCode(params: {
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
}): string {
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
      return `${pitchTypeCode.padStart(2, "0")}${holeSizeCode.padStart(2, "0")}${pitchSizeCode.padStart(2, "0")}`;
    }
    const t = Math.max(0.1, Math.min(129.5, parseFloat(thkValue) || 10.0));
    const tCode = toBase36TwoChar(t * 10);
    const w = Math.max(10, Math.min(6475, parseInt(widthValue, 10) || 1500));
    const wCode = toBase36TwoChar(w / 5);
    if (!isLengthMode) {
      return `${tCode}${wCode}CC`;
    }
    const l = Math.max(10, Math.min(25900, parseInt(lengthValue, 10) || 6000));
    const lCode = toBase36TwoChar(l / 20);
    return `${tCode}${wCode}${lCode}`;
  }

  if (gf === "Forge Form" && cf === "Standard Flange") {
    const nCode = NPS_CODE_MAP[specDim1] || encodeDimToken(specDim1);
    const d2 = specDim2.toLowerCase();
    const tCode = d2.includes("welding neck")
      ? "16"
      : d2.includes("slip")
      ? "12"
      : d2.includes("blind")
      ? "14"
      : d2.includes("socket")
      ? "15"
      : "01";
    const cCode = specDim3.includes("300")
      ? "13"
      : specDim3.includes("600")
      ? "14"
      : specDim3.includes("900")
      ? "15"
      : specDim3.includes("1500")
      ? "16"
      : "12";
    return `${nCode}${tCode}${cCode}`;
  }

  if (gf === "Cylinder Form") {
    const d1 = NPS_CODE_MAP[specDim1] || encodeDimToken(specDim1);
    const d2 = encodeDimToken(specDim2);
    const d3 = encodeDimToken(specDim3, 20);
    return `${d1}${d2}${d3}`;
  }

  if (gf === "Fitting Form") {
    const d1 = NPS_CODE_MAP[specDim1] || encodeDimToken(specDim1);
    const d2 = encodeDimToken(specDim2);
    const d3 = encodeDimToken(specDim3);
    return `${d1}${d2}${d3}`;
  }

  if (gf === "Connection Form") {
    const d1 = encodeDimToken(specDim1);
    const d2 = encodeDimToken(specDim2);
    const d3 = encodeDimToken(specDim3);
    return `${d1}${d2}${d3}`;
  }

  // Casting, Extrusion, Profile Form, Miscellaneous, non-standard Forge Form
  const d1 = encodeDimToken(specDim1);
  const d2 = encodeDimToken(specDim2, 5);
  const d3 = encodeDimToken(specDim3, 20);
  return `${d1}${d2}${d3}`;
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
