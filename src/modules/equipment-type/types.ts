export type EquipmentCategory = "vessel" | "tower" | "reactor" | "separator" | "filter";

export type VesselOrientation = "horizontal" | "vertical";

export type LeftHeadType =
  | "elliptical"
  | "torispherical"
  | "spherical"
  | "conical"
  | "weld_flat"
  | "bolted_flange_blind";

export type RightHeadType =
  | "elliptical"
  | "torispherical"
  | "spherical"
  | "conical"
  | "weld_flat"
  | "bolted_flange";

export type ShellType =
  | "cylinder"
  | "cone_large_end_cylinder"
  | "cone_small_end_cylinder"
  | "double_cone";

export type AuxiliaryType = "none" | "boot_single" | "boot_double" | "sump" | "stack";

export type BodyFlangePosition = "none" | "top" | "middle" | "bottom";

export type FilterInternalType = "basket" | "cartridge" | "media_bed";

export type ViewStyle = "solid" | "xray" | "wireframe";

export interface VesselConfig {
  category: EquipmentCategory;
  orientation: VesselOrientation;
  leftHead: LeftHeadType;
  shell: ShellType;
  rightHead: RightHeadType;
  auxiliary: AuxiliaryType;
  bodyFlange: BodyFlangePosition;
  filterInternal: FilterInternalType;
}

export interface OptionMeta<T extends string> {
  value: T;
  labelEn: string;
  labelFa: string;
  shortCode: string;
  espCode: string;
  standardRef: string;
}

export const CATEGORY_OPTIONS: OptionMeta<EquipmentCategory>[] = [
  { value: "vessel", labelEn: "Vessel / Drum", labelFa: "مخزن / درام", shortCode: "VD", espCode: "E08", standardRef: "ASME VIII" },
  { value: "tower", labelEn: "Tower / Column", labelFa: "برج (Tower)", shortCode: "TW", espCode: "E01", standardRef: "EPT" },
  { value: "reactor", labelEn: "Reactor", labelFa: "راکتور (Reactor)", shortCode: "RX", espCode: "E03", standardRef: "EPR" },
  { value: "separator", labelEn: "Separator", labelFa: "سپراتور (Separator)", shortCode: "SP", espCode: "E02", standardRef: "EPS" },
  { value: "filter", labelEn: "Filter", labelFa: "فیلتر (Filter)", shortCode: "FL", espCode: "E05", standardRef: "EPF" },
];

export const ORIENTATION_OPTIONS: OptionMeta<VesselOrientation>[] = [
  { value: "horizontal", labelEn: "Horizontal", labelFa: "افقی (Horizontal)", shortCode: "H", espCode: "E080604", standardRef: "Zick Saddles" },
  { value: "vertical", labelEn: "Vertical", labelFa: "عمودی (Vertical)", shortCode: "V", espCode: "E080601", standardRef: "Skirt Support" },
];

export const LEFT_HEAD_OPTIONS: OptionMeta<LeftHeadType>[] = [
  { value: "elliptical", labelEn: "Elliptical (2:1)", labelFa: "بیضی‌شکل 2:1", shortCode: "EL", espCode: "E080401", standardRef: "ASME UG-32(d)" },
  { value: "torispherical", labelEn: "Torispherical (F&D)", labelFa: "توری‌اسفریکال", shortCode: "TS", espCode: "E080403", standardRef: "ASME UG-32(e)" },
  { value: "spherical", labelEn: "Spherical (Hemispherical)", labelFa: "نیم‌کروی", shortCode: "SP", espCode: "E080402", standardRef: "ASME UG-32(f)" },
  { value: "conical", labelEn: "Conical", labelFa: "مخروطی", shortCode: "CN", espCode: "E080202", standardRef: "ASME UG-32(g)" },
  { value: "weld_flat", labelEn: "Weld Flat", labelFa: "تخت جوشی", shortCode: "WF", espCode: "E080404", standardRef: "ASME UG-34" },
  { value: "bolted_flange_blind", labelEn: "Bolted Flange + Blind", labelFa: "فلنج پیچ‌دار + کور", shortCode: "FB", espCode: "E080501", standardRef: "ASME B16.47" },
];

export const RIGHT_HEAD_OPTIONS: OptionMeta<RightHeadType>[] = [
  { value: "elliptical", labelEn: "Elliptical (2:1)", labelFa: "بیضی‌شکل 2:1", shortCode: "EL", espCode: "E080401", standardRef: "ASME UG-32(d)" },
  { value: "torispherical", labelEn: "Torispherical (F&D)", labelFa: "توری‌اسفریکال", shortCode: "TS", espCode: "E080403", standardRef: "ASME UG-32(e)" },
  { value: "spherical", labelEn: "Spherical (Hemispherical)", labelFa: "نیم‌کروی", shortCode: "SP", espCode: "E080402", standardRef: "ASME UG-32(f)" },
  { value: "conical", labelEn: "Conical", labelFa: "مخروطی", shortCode: "CN", espCode: "E080202", standardRef: "ASME UG-32(g)" },
  { value: "weld_flat", labelEn: "Weld Flat", labelFa: "تخت جوشی", shortCode: "WF", espCode: "E080404", standardRef: "ASME UG-34" },
  { value: "bolted_flange", labelEn: "Bolted Flange", labelFa: "فلنج پیچ‌دار", shortCode: "BF", espCode: "E080501", standardRef: "ASME B16.47" },
];

export const SHELL_OPTIONS: OptionMeta<ShellType>[] = [
  { value: "cylinder", labelEn: "Cylinder", labelFa: "استوانه یکدست", shortCode: "CYL", espCode: "E080101", standardRef: "ASME UG-27" },
  { value: "cone_large_end_cylinder", labelEn: "Large Cyl → Cone → Small Cyl", labelFa: "استوانه بزرگ ← مخروط ← کوچک", shortCode: "LCS", espCode: "E080202", standardRef: "ASME UG-32(g)" },
  { value: "cone_small_end_cylinder", labelEn: "Small Cyl → Cone → Large Cyl", labelFa: "استوانه کوچک ← مخروط ← بزرگ", shortCode: "SCL", espCode: "E080303", standardRef: "ASME UG-32(g)" },
  { value: "double_cone", labelEn: "Double-Cone Stepped Shell", labelFa: "دو مخروطی پله‌ای (Small-Large-Small)", shortCode: "DCN", espCode: "E080202", standardRef: "ASME UG-32(g)" },
];

export const AUXILIARY_OPTIONS: OptionMeta<AuxiliaryType>[] = [
  { value: "none", labelEn: "None", labelFa: "بدون الحاقی", shortCode: "N", espCode: "-", standardRef: "Standard" },
  { value: "boot_single", labelEn: "Single Boot", labelFa: "تک بوت (Single Boot)", shortCode: "B1", espCode: "E0807", standardRef: "Water Leg" },
  { value: "boot_double", labelEn: "Double Boot", labelFa: "دوبل بوت (Double Boot)", shortCode: "B2", espCode: "E0807", standardRef: "Dual Water Leg" },
  { value: "sump", labelEn: "Sump Drum", labelFa: "سامپ (Sump)", shortCode: "SM", espCode: "E0807", standardRef: "Liquid Sump" },
  { value: "stack", labelEn: "Vertical Stack", labelFa: "استک عمودی (Stack)", shortCode: "ST", espCode: "E0807", standardRef: "Vapor Riser" },
];

export const BODY_FLANGE_OPTIONS: OptionMeta<BodyFlangePosition>[] = [
  { value: "none", labelEn: "None (All Welded)", labelFa: "بدون فلنج بدنه (جوشی)", shortCode: "W", espCode: "-", standardRef: "Welded" },
  { value: "top", labelEn: "Top Body Flange", labelFa: "فلنج بدنه بالا", shortCode: "FT", espCode: "E080501", standardRef: "ASME B16.47" },
  { value: "middle", labelEn: "Middle Body Flange", labelFa: "فلنج بدنه وسط", shortCode: "FM", espCode: "E080501", standardRef: "ASME B16.47" },
  { value: "bottom", labelEn: "Bottom Body Flange", labelFa: "فلنج بدنه پایین", shortCode: "FB", espCode: "E080501", standardRef: "ASME B16.47" },
];

export const FILTER_INTERNAL_OPTIONS: OptionMeta<FilterInternalType>[] = [
  { value: "basket", labelEn: "Basket Strainer", labelFa: "بسکت (Basket)", shortCode: "BSK", espCode: "E0501", standardRef: "Perforated Basket" },
  { value: "cartridge", labelEn: "Cartridge Elements", labelFa: "کارتریج (Cartridge)", shortCode: "CRT", espCode: "E0502", standardRef: "Multi-Cartridge" },
  { value: "media_bed", labelEn: "Media Bed", labelFa: "بستر مدیا (Media Bed)", shortCode: "MED", espCode: "E0503", standardRef: "Granular Bed" },
];

export const DEFAULT_CONFIG_BY_CATEGORY: Record<EquipmentCategory, VesselConfig> = {
  vessel: {
    category: "vessel",
    orientation: "horizontal",
    leftHead: "elliptical",
    shell: "cylinder",
    rightHead: "elliptical",
    auxiliary: "none",
    bodyFlange: "none",
    filterInternal: "basket",
  },
  tower: {
    category: "tower",
    orientation: "vertical",
    leftHead: "elliptical",
    shell: "cone_large_end_cylinder",
    rightHead: "elliptical",
    auxiliary: "none",
    bodyFlange: "none",
    filterInternal: "basket",
  },
  reactor: {
    category: "reactor",
    orientation: "vertical",
    leftHead: "spherical",
    shell: "cylinder",
    rightHead: "spherical",
    auxiliary: "none",
    bodyFlange: "top",
    filterInternal: "basket",
  },
  separator: {
    category: "separator",
    orientation: "horizontal",
    leftHead: "elliptical",
    shell: "cylinder",
    rightHead: "elliptical",
    auxiliary: "boot_single",
    bodyFlange: "none",
    filterInternal: "basket",
  },
  filter: {
    category: "filter",
    orientation: "vertical",
    leftHead: "torispherical",
    shell: "cylinder",
    rightHead: "torispherical",
    auxiliary: "none",
    bodyFlange: "top",
    filterInternal: "cartridge",
  },
};

export interface VesselPreset {
  id: string;
  category: EquipmentCategory;
  labelEn: string;
  labelFa: string;
  config: VesselConfig;
}

export const VESSEL_PRESETS: VesselPreset[] = [
  {
    id: "sep-boot",
    category: "separator",
    labelEn: "3-Phase + Boot",
    labelFa: "سپراتور با بوت",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.separator, auxiliary: "boot_single" },
  },
  {
    id: "sep-sump",
    category: "separator",
    labelEn: "Drum + Sump",
    labelFa: "درام با سامپ",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.separator, auxiliary: "sump" },
  },
  {
    id: "sep-stack",
    category: "separator",
    labelEn: "Drum + Stack",
    labelFa: "درام با استک",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.separator, auxiliary: "stack" },
  },
  {
    id: "tower-double-cone",
    category: "tower",
    labelEn: "Double-Cone Tower",
    labelFa: "برج دو مخروطی",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.tower, shell: "double_cone" },
  },
  {
    id: "tower-stepped",
    category: "tower",
    labelEn: "Stepped Tower",
    labelFa: "برج پله‌ای",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.tower, shell: "cone_large_end_cylinder" },
  },
  {
    id: "filter-basket",
    category: "filter",
    labelEn: "Basket Filter",
    labelFa: "فیلتر بسکت",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.filter, filterInternal: "basket", bodyFlange: "top" },
  },
  {
    id: "filter-cartridge",
    category: "filter",
    labelEn: "Cartridge Filter",
    labelFa: "فیلتر کارتریج",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.filter, filterInternal: "cartridge", bodyFlange: "top" },
  },
  {
    id: "filter-media",
    category: "filter",
    labelEn: "Media Bed Filter",
    labelFa: "فیلتر بستر مدیا",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.filter, filterInternal: "media_bed", bodyFlange: "none" },
  },
  {
    id: "reactor-hp",
    category: "reactor",
    labelEn: "HP Sphere Reactor",
    labelFa: "راکتور فشار بالا",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.reactor },
  },
  {
    id: "vessel-double-boot",
    category: "vessel",
    labelEn: "Dual-Boot Drum",
    labelFa: "درام دوبل بوت",
    config: { ...DEFAULT_CONFIG_BY_CATEGORY.vessel, auxiliary: "boot_double" },
  },
];

/**
 * Enforces real ASME / process engineering constraints and returns the sanitized config
 * plus optional human-readable notes describing any automatic corrections made.
 */
export function enforceEngineeringConstraints(raw: VesselConfig): {
  config: VesselConfig;
  notesEn: string[];
  notesFa: string[];
} {
  const next: VesselConfig = { ...raw };
  const notesEn: string[] = [];
  const notesFa: string[] = [];

  // 1. Towers are always vertical
  if (next.category === "tower" && next.orientation !== "vertical") {
    next.orientation = "vertical";
    notesEn.push("Towers must be vertical for gravity-driven vapor-liquid flow.");
    notesFa.push("برج‌ها به‌دلیل جریان ثقلی بخار-مایع باید عمودی باشند.");
  }

  // 2. Reactors are vertical in standard process configuration
  if (next.category === "reactor" && next.orientation !== "vertical") {
    next.orientation = "vertical";
    notesEn.push("Packed/catalyst reactors are constrained to vertical orientation.");
    notesFa.push("راکتورهای کاتالیستی در حالت استاندارد عمودی تنظیم می‌شوند.");
  }

  // 3. Boot / Sump / Stack are only valid on horizontal vessels
  if (next.orientation === "vertical" && next.auxiliary !== "none") {
    next.auxiliary = "none";
    notesEn.push("Boot, Sump, and Stack auxiliaries apply only to horizontal vessels.");
    notesFa.push("الحاقی‌های Boot، Sump و Stack فقط روی مخازن افقی مجاز هستند.");
  }

  // 4. Double-cone stepped shell is only valid on vertical towers/columns
  if (next.orientation === "horizontal" && next.shell === "double_cone") {
    next.shell = "cone_large_end_cylinder";
    notesEn.push("Double-cone stepped shells are only valid on vertical vessels.");
    notesFa.push("پوسته دو مخروطی پله‌ای فقط روی تجهیزات عمودی مجاز است.");
  }

  // 5. Horizontal pressure vessels cannot sit on an open bottom bolted flange
  if (next.category === "tower" && next.leftHead === "weld_flat") {
    next.leftHead = "elliptical";
    notesEn.push("Flat heads are avoided on process towers; switched to 2:1 Elliptical.");
    notesFa.push("عدسی تخت برای برج فرآیندی مناسب نیست؛ به بیضی‌شکل 2:1 اصلاح شد.");
  }

  // 6. Media-bed filters require vertical gravity flow
  if (next.category === "filter" && next.filterInternal === "media_bed" && next.orientation !== "vertical") {
    next.orientation = "vertical";
    notesEn.push("Media-bed filters require vertical orientation.");
    notesFa.push("فیلتر بستر مدیا نیاز به حالت عمودی دارد.");
  }

  // 7. Bolted flange + blind or open bolted flange cannot combine with double-cone bottom skirt mismatch
  if (next.orientation === "vertical" && next.rightHead === "bolted_flange" && next.category === "tower") {
    next.rightHead = "elliptical";
    notesEn.push("Tall vertical towers require a closed bottom head inside the skirt.");
    notesFa.push("برج عمودی در داخل اسکرت نیاز به عدسی بسته دارد.");
  }

  return { config: next, notesEn, notesFa };
}

export function isOptionAllowed(
  cfg: VesselConfig,
  field: "orientation" | "shell" | "auxiliary" | "leftHead" | "rightHead",
  value: string,
): boolean {
  if (field === "orientation") {
    if (value === "horizontal" && (cfg.category === "tower" || cfg.category === "reactor")) return false;
    if (value === "horizontal" && cfg.category === "filter" && cfg.filterInternal === "media_bed") return false;
    return true;
  }
  if (field === "shell") {
    if (value === "double_cone" && cfg.orientation === "horizontal") return false;
    return true;
  }
  if (field === "auxiliary") {
    if (value !== "none" && cfg.orientation === "vertical") return false;
    return true;
  }
  if (field === "leftHead") {
    if (value === "weld_flat" && cfg.category === "tower") return false;
    return true;
  }
  if (field === "rightHead") {
    if (value === "bolted_flange" && cfg.category === "tower") return false;
    return true;
  }
  return true;
}

export function buildVesselCode(cfg: VesselConfig): string {
  const cat = CATEGORY_OPTIONS.find((x) => x.value === cfg.category)?.shortCode ?? "VD";
  const o = ORIENTATION_OPTIONS.find((x) => x.value === cfg.orientation)?.shortCode ?? "H";
  const l = LEFT_HEAD_OPTIONS.find((x) => x.value === cfg.leftHead)?.shortCode ?? "EL";
  const s = SHELL_OPTIONS.find((x) => x.value === cfg.shell)?.shortCode ?? "CYL";
  const r = RIGHT_HEAD_OPTIONS.find((x) => x.value === cfg.rightHead)?.shortCode ?? "EL";
  const aux = cfg.auxiliary !== "none" ? `-${AUXILIARY_OPTIONS.find((x) => x.value === cfg.auxiliary)?.shortCode}` : "";
  const flg = cfg.bodyFlange !== "none" ? `-${BODY_FLANGE_OPTIONS.find((x) => x.value === cfg.bodyFlange)?.shortCode}` : "";
  const flt = cfg.category === "filter" ? `-${FILTER_INTERNAL_OPTIONS.find((x) => x.value === cfg.filterInternal)?.shortCode}` : "";
  return `${cat}-${o}-${l}-${s}-${r}${aux}${flg}${flt}`;
}
