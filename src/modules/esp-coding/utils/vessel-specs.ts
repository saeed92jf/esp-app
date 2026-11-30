/**
 * Vessel Body (EPV) Engineering Input & Sub-Part Specifications
 * Derived from ESP IN-HOUSE SOFTWARE screenshots 50.png .. 62.png
 */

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
          { key: "baseRing", label: "Base Ring", fields: ["O.D. (mm)", "I.D. (mm)", "Thk. (mm)", "Qty."] },
          { key: "gussetPlate", label: "Gusset Plate", fields: ["Width (mm)", "Length (mm)", "Thk. (mm)", "Qty."] },
          { key: "topPlate", label: "Top Plate", fields: ["Width (mm)", "Length (mm)", "Thk. (mm)", "Qty."] },
          { key: "topRing", label: "Top Ring", fields: ["O.D. (mm)", "I.D. (mm)", "Thk. (mm)", "Qty."] },
          { key: "template", label: "Template", fields: ["O.D. (mm)", "I.D. (mm)", "Thk. (mm)", "Qty."] },
          { key: "gaugePlate", label: "Gauge Plate", fields: ["Width (mm)", "Length (mm)", "Thk. (mm)", "Qty."] },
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
          { key: "column", label: "Column", fields: ["Column Type", "Column Sub-Type", "Column Size", "Column Height (mm)", "Column Qty."] },
          { key: "basePlate", label: "Base Plate", fields: ["Base Plate Width (mm)", "Base Plate Length (mm)", "Base Plate Thk. (mm)", "Base Plate Qty."] },
          { key: "cover", label: "Cover", fields: ["Cover Plate Width (mm)", "Cover Plate Length (mm)", "Cover Plate Thk. (mm)", "Cover Plate Qty."] },
          { key: "reinforce", label: "Reinforce", fields: ["Reinforce Plate Width (mm)", "Reinforce Plate Length (mm)", "Reinforce Plate Thk. (mm)", "Reinforce Plate Qty."] },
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
          { key: "basePlate", label: "Base Plate", fields: ["Base Plate Width (mm)", "Base Plate Length (mm)", "Base Plate Thk. (mm)", "Base Plate Qty."] },
          { key: "gusset", label: "Gusset", fields: ["Gusset Width (mm)", "Gusset Length (mm)", "Gusset Thk. (mm)", "Gusset Qty."] },
          { key: "topPlate", label: "Top Plate", fields: ["Top Plate Width (mm)", "Top Plate Length (mm)", "Top Plate Thk. (mm)", "Top Plate Qty."] },
          { key: "reinforce", label: "Reinforce", fields: ["Reinforce Plate Width (mm)", "Reinforce Plate Length (mm)", "Reinforce Plate Thk. (mm)", "Reinforce Plate Qty."] },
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
          { key: "basePlate", label: "Base Plate", fields: ["Base Plate Width (mm)", "Base Plate Length (mm)", "Base Plate Thk. (mm)", "Base Plate Qty."] },
          { key: "wear", label: "Wear", fields: ["Wear Plate Width (mm)", "Wear Plate Length (mm)", "Wear Plate Thk. (mm)", "Wear Plate Qty."] },
          { key: "web", label: "Web", fields: ["Web Width (mm)", "Web Length (mm)", "Web Thk. (mm)", "Web Qty."] },
          { key: "rib", label: "Rib", fields: ["Rib Width (mm)", "Rib Length (mm)", "Rib Thk. (mm)", "Rib Qty."] },
        ],
      };
    }

    return { fields: [] };
  }

  return { fields: [] };
}
