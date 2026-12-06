/**
 * Vessel Body (EPV) Engineering Input & Sub-Part Specifications
 * Derived from ESP IN-HOUSE SOFTWARE screenshots 50.png .. 62.png
 */

import { toBase62Fixed, toBase62OneChar } from "./coding-standards";

export interface VesselFieldDef {
  key: string;
  labelEn: string;
  labelFa: string;
  kind: "number" | "select";
  defaultValue: string;
  options?: string[];
}

export interface VesselSubPartDef {
  key: string;
  label: string;
  fields: string[];
}

export interface VesselUiSpec {
  fields: VesselFieldDef[];
  flags?: string[];
  subParts?: VesselSubPartDef[];
}

const BOLT_SIZES = ["M2", "M6", "M8", "M10", "M12", "M16", "M20", "M24", "M27", "M30", "M36", "M42", "M48"];
const RING_SUBPART_FIELDS = ["O.D. (mm)", "I.D. (mm)", "Thk. (mm)", "Qty."];
const PLATE_SUBPART_FIELDS = ["Width (mm)", "Length (mm)", "Thk. (mm)", "Qty."];

export function isVesselBodyCategory(category: string | undefined | null): boolean {
  const c = (category || "").trim().toLowerCase();
  return c === "vessle body" || c === "vessel body";
}

/**
 * Returns true if a cascading value inside Vessel Body is only a generic label/placeholder
 * (e.g. "--", "Diameter", "Length") rather than a code-bearing structural variant.
 */
export function isVesselPlaceholderValue(val: string | undefined | null): boolean {
  const s = (val || "").trim().toLowerCase();
  return !s || s === "--" || s === "-" || s === "0" || s === "00" || s === "diameter" || s === "length";
}

export interface VesselMtoConsolidationResult {
  isVesselBody: boolean;
  /** True when `type` (Level 5) is pure MTO size/load/diameter band and folded to "00" in Product Code */
  isTypeMtoOnly: boolean;
  /** True when `liftHoleSize` (Level 6) is pure MTO profile size / NPS / CA / thickness and folded to "00" in Product Code */
  isLiftMtoOnly: boolean;
  /** True when `thk` (Level 7) is MTO-only and folded to "00" in Product Code */
  isThkMtoOnly: boolean;
  /** Full legacy 2-digit hyphenated code with MTO-only slots folded to 00 */
  consolidatedFullCode: string;
  /** Compact fixed Base-62 Base Product Code omitting dimension bloat & trailing zero slots */
  consolidatedCompactCode: string;
  /** Code tiles breakdown for AnimatedCodeTiles */
  segments: Array<{ code: string; label?: string; isEmpty?: boolean }>;
  /** MTO attributes preserved outside the Base Product Code so code count stays minimal */
  mtoAttributes: Array<{ labelEn: string; labelFa: string; value: string }>;
}

/**
 * Consolidates high-cardinality dimensional/size-band variants inside Vessel Body (08) & Support (06)
 * into clean Base Structural Product Codes, moving sizes/loads/diameter bands/ratings to MTO metadata.
 *
 * Reductions across Coding.xlsx (TBL_M_Production_Tree_Coding, 403 -> 74 Base Codes):
 * - Support -> Saddle: 80 diameter-band codes (500..4450-4500) -> 1 Base Code (Diameter -> MTO)
 * - Support -> Leg: 15 profile-size codes -> 2 Base Codes (L Profile / IPB Profile; Size -> MTO)
 * - Support -> Lug: 10 bolt-size combinations -> 2 Base Codes (Light / Heavy Duty; Bolt -> MTO)
 * - Body Flange: 89 NPS x Class codes -> 5 Base Codes (Type + Rating; NPS -> MTO)
 * - External Attachment: 112 rows -> 22 Base Codes (NPS / Max Load / NPS-Sch -> MTO)
 * - Internal Attachment: 73 rows -> 18 Base Codes (Size / Thickness / CA -> MTO)
 */
export function resolveVesselMtoConsolidation(params: {
  productionCategory: string;
  internalProduct: string;
  productType: string;
  shape: string;
  type: string;
  liftHoleSize: string;
  thk: string;
  codes: {
    prodCode: string;
    ipCode: string;
    ptCode: string;
    shapeCode: string;
    typeCode: string;
    liftCode: string;
    thkCode: string;
  };
}): VesselMtoConsolidationResult {
  const isVesselBody = isVesselBodyCategory(params.productionCategory);
  const ip = (params.internalProduct || "").trim();
  const pt = (params.productType || "").trim();
  const ptLower = pt.toLowerCase();

  const isTypeMtoOnly =
    isVesselBody &&
    ((ip === "Support" && pt === "Saddle") ||
      (ip === "External Attachment" &&
        (pt === "Nozzle Reinforcement Pad" ||
          ptLower.startsWith("lifting lug"))) ||
      (ip === "Internal Attachment" && pt === "Internal Flange"));

  const isLiftMtoOnly =
    isVesselBody &&
    ((ip === "Support" && (pt === "Leg" || pt === "Lug")) ||
      ip === "Body Flange" ||
      (ip === "External Attachment" &&
        (pt === "Manhole Davit" ||
          pt === "Manhole Hing" ||
          pt === "Handhole" ||
          pt === "Top Davit")) ||
      (ip === "Internal Attachment" &&
        (pt === "Support Ring" ||
          pt.startsWith("Nozzle Plate") ||
          pt.startsWith("Internal Ladder"))));

  const isThkMtoOnly = false;

  const pad2 = (v: string) => {
    const clean = (v || "").trim();
    if (!clean || clean === "--" || clean === "-") return "00";
    return clean.padStart(2, "0").slice(-2);
  };
  const sameAs = (a: string, b: string) =>
    Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

  const p2 = params.productionCategory ? pad2(params.codes.prodCode) : "00";
  const ip2 = params.internalProduct ? pad2(params.codes.ipCode) : "00";
  const pt2 = params.productType
    ? sameAs(params.productType, params.internalProduct)
      ? "00"
      : pad2(params.codes.ptCode)
    : "00";
  const sh2 = params.shape
    ? isVesselPlaceholderValue(params.shape) || sameAs(params.shape, params.productType)
      ? "00"
      : pad2(params.codes.shapeCode)
    : "00";
  const ty2 = isTypeMtoOnly || isVesselPlaceholderValue(params.type)
    ? "00"
    : params.type
    ? sameAs(params.type, params.shape)
      ? "00"
      : pad2(params.codes.typeCode)
    : "00";
  const lf2 = isLiftMtoOnly || isVesselPlaceholderValue(params.liftHoleSize)
    ? "00"
    : params.liftHoleSize
    ? sameAs(params.liftHoleSize, params.type)
      ? "00"
      : pad2(params.codes.liftCode)
    : "00";
  const tk2 = isThkMtoOnly || isVesselPlaceholderValue(params.thk) || params.thk === "MTO_Parameter"
    ? "00"
    : params.thk
    ? pad2(params.codes.thkCode)
    : "00";

  const consolidatedFullCode = `E-${p2}-${ip2}-${pt2}-${sh2}-${ty2}-${lf2}-${tk2}`.toUpperCase();

  // Compact Base-62 Base Product Code: fixed 8-slot or trimmed trailing-zero-free?
  // Omit pure zero placeholders after Product Type when no structural variant exists so base code stays concise (4-7 chars)
  const segments: Array<{ code: string; label?: string; isEmpty?: boolean }> = [
    { code: params.productionCategory ? "E" : "-", label: "ESP", isEmpty: !params.productionCategory },
    { code: params.productionCategory ? toBase62OneChar(p2) : "-", label: "Vessel", isEmpty: !params.productionCategory },
    { code: params.internalProduct ? toBase62OneChar(ip2) : "-", label: "Internal Product", isEmpty: !params.internalProduct },
    { code: params.productType ? toBase62OneChar(pt2) : "-", label: "Product Type", isEmpty: !params.productType },
  ];

  const hasShape = sh2 !== "00";
  const hasType = ty2 !== "00";
  const hasLift = lf2 !== "00";
  const hasThk = tk2 !== "00";

  if (hasShape) {
    segments.push({ code: toBase62OneChar(sh2), label: "Shape", isEmpty: false });
  }
  if (hasType || hasLift || hasThk) {
    const tyNum = parseInt(ty2, 10) || 0;
    segments.push({
      code: tyNum > 61 ? toBase62Fixed(ty2, 2) : toBase62OneChar(ty2),
      label: "Variant",
      isEmpty: false,
    });
  }
  if (hasLift || hasThk) {
    segments.push({ code: toBase62OneChar(lf2), label: "Spec Slot", isEmpty: false });
  }
  if (hasThk) {
    segments.push({ code: toBase62OneChar(tk2), label: "Config/Rating", isEmpty: false });
  }

  const consolidatedCompactCode = segments
    .filter((s) => !s.isEmpty)
    .map((s) => s.code)
    .join("");

  const mtoAttributes: Array<{ labelEn: string; labelFa: string; value: string }> = [];
  if (isTypeMtoOnly && params.type && !isVesselPlaceholderValue(params.type)) {
    mtoAttributes.push({
      labelEn: ip === "Support" && pt === "Saddle" ? "Vessel Diameter Band (MTO)" : "Size / Load (MTO)",
      labelFa: ip === "Support" && pt === "Saddle" ? "بازه قطر مخزن (MTO)" : "سایز / ظرفیت (MTO)",
      value: params.type,
    });
  }
  if (isLiftMtoOnly && params.liftHoleSize && !isVesselPlaceholderValue(params.liftHoleSize)) {
    mtoAttributes.push({
      labelEn: ip === "Support" && pt === "Leg" ? "Profile Size (MTO)" : ip === "Support" && pt === "Lug" ? "Bolt Size (MTO)" : "Nominal Size / Thk (MTO)",
      labelFa: ip === "Support" && pt === "Leg" ? "سایز پروفیل (MTO)" : ip === "Support" && pt === "Lug" ? "سایز پیچ (MTO)" : "سایز اسمی / ضخامت (MTO)",
      value: params.liftHoleSize,
    });
  }

  return {
    isVesselBody,
    isTypeMtoOnly,
    isLiftMtoOnly,
    isThkMtoOnly,
    consolidatedFullCode,
    consolidatedCompactCode,
    segments,
    mtoAttributes,
  };
}

/**
 * Matches a numeric vessel diameter (mm) to the closest Saddle MTO diameter band string (e.g. "1450-1500").
 */
export function matchSaddleDiameterBand(diameterMm: number, options: string[]): string | null {
  if (!Number.isFinite(diameterMm) || diameterMm <= 0 || options.length === 0) return null;
  for (const opt of options) {
    const m = opt.trim().match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const min = parseInt(m[1], 10);
      const max = parseInt(m[2], 10);
      if (diameterMm >= min && diameterMm <= max) return opt;
    } else if (/^\d+$/.test(opt.trim()) && diameterMm <= parseInt(opt.trim(), 10)) {
      return opt;
    }
  }
  return options[options.length - 1] || null;
}

export function getVesselUiSpec(internalProduct: string, productType: string): VesselUiSpec | null {
  const ip = internalProduct.trim();
  const pt = productType.trim();

  if (ip === "Cylinderical") {
    return {
      fields: [
        { key: "diameter", labelEn: "Diameter (mm)", labelFa: "قطر (mm)", kind: "number", defaultValue: "1500" },
        { key: "length", labelEn: "Length (mm)", labelFa: "طول (mm)", kind: "number", defaultValue: "3000" },
        { key: "thk", labelEn: "Thk. (mm)", labelFa: "ضخامت (mm)", kind: "number", defaultValue: "12" },
      ],
    };
  }

  if (ip === "Concentric Cone") {
    return {
      fields: [
        { key: "minDia", labelEn: "Min. Diameter (mm)", labelFa: "حداقل قطر (mm)", kind: "number", defaultValue: "800" },
        { key: "maxDia", labelEn: "Max. Diameter (mm)", labelFa: "حداکثر قطر (mm)", kind: "number", defaultValue: "1500" },
        { key: "length", labelEn: "Length (mm)", labelFa: "طول (mm)", kind: "number", defaultValue: "1200" },
        { key: "thkAf", labelEn: 'Thk. "A.F." (mm)', labelFa: 'ضخامت "A.F." (mm)', kind: "number", defaultValue: "12" },
      ],
      flags: ["Toriconical", "Small Dia.", "Large Dia."],
    };
  }

  if (ip === "E-Centric Cone") {
    return {
      fields: [
        { key: "minDia", labelEn: "Min. Diameter (mm)", labelFa: "حداقل قطر (mm)", kind: "number", defaultValue: "800" },
        { key: "maxDia", labelEn: "Max. Diameter (mm)", labelFa: "حداکثر قطر (mm)", kind: "number", defaultValue: "1500" },
        { key: "length", labelEn: "Length (mm)", labelFa: "طول (mm)", kind: "number", defaultValue: "1200" },
        { key: "thkAf", labelEn: 'Thk. "A.F." (mm)', labelFa: 'ضخامت "A.F." (mm)', kind: "number", defaultValue: "12" },
      ],
    };
  }

  if (ip === "Head") {
    return {
      fields: [
        { key: "diameter", labelEn: "Diameter (mm)", labelFa: "قطر (mm)", kind: "number", defaultValue: "1500" },
        { key: "sf", labelEn: "S.F. (mm)", labelFa: "لبه مستقیم S.F. (mm)", kind: "number", defaultValue: "40" },
        { key: "thkAf", labelEn: 'Thk. "A.F." (mm)', labelFa: 'ضخامت "A.F." (mm)', kind: "number", defaultValue: "12" },
      ],
    };
  }

  if (ip === "Body Flange") {
    return {
      fields: [
        { key: "diameter", labelEn: "Internal Diameter (mm)", labelFa: "قطر داخلی (mm)", kind: "number", defaultValue: "1200" },
      ],
    };
  }

  if (ip === "Support") {
    if (pt === "Skirt") {
      return {
        fields: [
          { key: "bcd", labelEn: "B.C.D. (mm)", labelFa: "قطر دایره پیچ B.C.D. (mm)", kind: "number", defaultValue: "1600" },
          { key: "boltQty", labelEn: "Anchor Bolt Qty.", labelFa: "تعداد انکربولت", kind: "number", defaultValue: "16" },
          { key: "boltSize", labelEn: "Anchor Bolt Size", labelFa: "سایز انکربولت", kind: "select", defaultValue: "M24", options: BOLT_SIZES },
        ],
        subParts: [
          { key: "topPart", label: "Top Part", fields: ["Width/Dia (mm)", "Length (mm)", "Thk. (mm)", "Qty."] },
          { key: "bottomPart", label: "Bottom Part", fields: ["Width/Dia (mm)", "Length (mm)", "Thk. (mm)", "Qty."] },
          { key: "baseRing", label: "Base Ring", fields: RING_SUBPART_FIELDS },
          { key: "gussetPlate", label: "Gusset Plate", fields: PLATE_SUBPART_FIELDS },
          { key: "topPlate", label: "Top Plate", fields: PLATE_SUBPART_FIELDS },
          { key: "topRing", label: "Top Ring", fields: RING_SUBPART_FIELDS },
          { key: "template", label: "Template", fields: RING_SUBPART_FIELDS },
          { key: "gaugePlate", label: "Gauge Plate", fields: PLATE_SUBPART_FIELDS },
        ],
      };
    }

    if (pt === "Leg") {
      return {
        fields: [
          { key: "diameter", labelEn: "Diameter (mm)", labelFa: "قطر (mm)", kind: "number", defaultValue: "1500" },
          { key: "testWeight", labelEn: "Test Weight (Kg)", labelFa: "وزن تست (Kg)", kind: "number", defaultValue: "5000" },
          { key: "legHeight", labelEn: "Leg Height To T.L. (mm)", labelFa: "ارتفاع پایه تا T.L. (mm)", kind: "number", defaultValue: "1200" },
          { key: "qty", labelEn: "Qty.", labelFa: "تعداد", kind: "number", defaultValue: "4" },
        ],
        subParts: [
          { key: "column", label: "Column", fields: ["Type", "Sub-Type", "Size", "Height (mm)", "Qty."] },
          { key: "basePlate", label: "Base Plate", fields: PLATE_SUBPART_FIELDS },
          { key: "cover", label: "Cover", fields: PLATE_SUBPART_FIELDS },
          { key: "reinforce", label: "Reinforce", fields: PLATE_SUBPART_FIELDS },
        ],
      };
    }

    if (pt === "Lug") {
      return {
        fields: [
          { key: "diameter", labelEn: "Diameter (mm)", labelFa: "قطر (mm)", kind: "number", defaultValue: "1500" },
          { key: "testWeight", labelEn: "Test Weight (Kg)", labelFa: "وزن تست (Kg)", kind: "number", defaultValue: "5000" },
          { key: "qty", labelEn: "Qty.", labelFa: "تعداد", kind: "number", defaultValue: "4" },
        ],
        subParts: [
          { key: "basePlate", label: "Base Plate", fields: PLATE_SUBPART_FIELDS },
          { key: "gusset", label: "Gusset", fields: PLATE_SUBPART_FIELDS },
          { key: "topPlate", label: "Top Plate", fields: PLATE_SUBPART_FIELDS },
          { key: "reinforce", label: "Reinforce", fields: PLATE_SUBPART_FIELDS },
        ],
      };
    }

    if (pt === "Saddle") {
      return {
        fields: [
          { key: "diameter", labelEn: "Diameter (mm)", labelFa: "قطر (mm)", kind: "number", defaultValue: "1500" },
          { key: "testWeight", labelEn: "Test Weight (Kg)", labelFa: "وزن تست (Kg)", kind: "number", defaultValue: "10000" },
        ],
        subParts: [
          { key: "basePlate", label: "Base Plate", fields: PLATE_SUBPART_FIELDS },
          { key: "wear", label: "Wear Plate", fields: PLATE_SUBPART_FIELDS },
          { key: "web", label: "Web", fields: PLATE_SUBPART_FIELDS },
          { key: "rib", label: "Rib", fields: PLATE_SUBPART_FIELDS },
        ],
      };
    }

    return { fields: [] };
  }

  return { fields: [] };
}
