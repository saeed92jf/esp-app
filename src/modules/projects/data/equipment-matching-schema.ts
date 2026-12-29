// src/modules/projects/data/equipment-matching-schema.ts
import type { ProjectCategory } from "../types/simplified-projects.types";

export interface MatchingFieldDef {
  key: string;
  labelEn: string;
  labelFa: string;
  weight: number; // Percentage weight (sums to ~100 per profile)
  type: "combobox" | "number" | "text";
  unit?: string;
  placeholderEn?: string;
  placeholderFa?: string;
  options?: { value: string; label: string }[];
  keywords?: string[]; // Extra synonym tokens
}

export interface MatchingProfile {
  id: string;
  category: ProjectCategory;
  labelEn: string;
  labelFa: string;
  fields: MatchingFieldDef[];
}

const COMMON_MATERIALS = [
  { value: "SS316L", label: "SS316L" },
  { value: "SS304L", label: "SS304L" },
  { value: "SS410", label: "SS410" },
  { value: "SS321", label: "SS321" },
  { value: "SS347", label: "SS347" },
  { value: "SS904L", label: "904L" },
  { value: "CS", label: "Carbon Steel (CS)" },
  { value: "Duplex", label: "Duplex (2205)" },
  { value: "Super Duplex", label: "Super Duplex (2507)" },
  { value: "Monel 400", label: "Monel 400" },
  { value: "Inconel", label: "Inconel 625 / 800" },
  { value: "Hastelloy", label: "Hastelloy" },
  { value: "Titanium", label: "Titanium" },
  { value: "PP", label: "PP / Polymer" },
];

const COMMON_PLANTS = [
  { value: "HDPE/LLDPE", label: "HDPE / LLDPE / PP" },
  { value: "CDU/VDU", label: "Refinery CDU / VDU" },
  { value: "Gas Sweetening", label: "Gas Sweetening / Amine" },
  { value: "Ethane Cracker", label: "Olefin / Ethane Cracker" },
  { value: "Ammonia/Urea", label: "Ammonia / Urea" },
  { value: "Methanol", label: "Methanol" },
  { value: "Dehydration", label: "Gas Dehydration (TEG)" },
  { value: "NGL", label: "NGL / Gas Recovery" },
  { value: "Hydrotreater", label: "Hydrotreater (HDT / HDS)" },
  { value: "Hydrocracker", label: "Hydrocracker (HCK)" },
  { value: "CCR/Reformer", label: "CCR / Reformer" },
  { value: "Water Treatment", label: "Water / Condensate" },
  { value: "Power Plant", label: "Power Plant" },
];

export const EQUIPMENT_MATCHING_PROFILES: MatchingProfile[] = [
  // ── 1A. COLUMN INT. — Trays ──
  {
    id: "col_trays",
    category: "COLUMN INT.",
    labelEn: "Trays",
    labelFa: "سینی‌ها (Trays)",
    fields: [
      {
        key: "trayType",
        labelEn: "Tray Type",
        labelFa: "نوع سینی",
        weight: 22,
        type: "combobox",
        options: [
          { value: "Valve", label: "Valve Tray" },
          { value: "Fixed Valve", label: "Fixed Valve Tray" },
          { value: "Sieve", label: "Sieve Tray" },
          { value: "Bubble Cap", label: "Bubble Cap Tray" },
          { value: "Chimney", label: "Chimney Tray" },
          { value: "Dual-Flow", label: "Dual-Flow Tray" },
          { value: "Baffle", label: "Baffle / Shower Deck" },
        ],
      },
      {
        key: "diameterMm",
        labelEn: "Column Diameter",
        labelFa: "قطر برج / سینی",
        weight: 18,
        type: "number",
        unit: "mm",
        placeholderEn: "e.g. 1600",
        placeholderFa: "مثلاً 1600",
      },
      {
        key: "valveType",
        labelEn: "Valve / Element",
        labelFa: "نوع ولو / المان",
        weight: 12,
        type: "combobox",
        options: [
          { value: "Moving Round", label: "Moving Round Valve" },
          { value: "Fixed Mini", label: "Fixed Mini Valve" },
          { value: "Fixed Std", label: "Fixed Standard Valve" },
          { value: "Caged", label: "Caged Valve" },
          { value: "Jet", label: "Jet / Directional" },
          { value: "Bubble Cap", label: "Bubble Cap (Standard)" },
        ],
      },
      {
        key: "passes",
        labelEn: "No. of Passes",
        labelFa: "تعداد پاس",
        weight: 10,
        type: "combobox",
        options: [
          { value: "1 Pass", label: "1 Pass" },
          { value: "2 Pass", label: "2 Pass" },
          { value: "3 Pass", label: "3 Pass" },
          { value: "4 Pass", label: "4 Pass" },
        ],
      },
      {
        key: "traySpacingMm",
        labelEn: "Tray Spacing",
        labelFa: "فاصله سینی‌ها",
        weight: 8,
        type: "number",
        unit: "mm",
        placeholderEn: "e.g. 600",
        placeholderFa: "مثلاً 600",
      },
      {
        key: "material",
        labelEn: "Material",
        labelFa: "متریال",
        weight: 12,
        type: "combobox",
        options: COMMON_MATERIALS,
      },
      {
        key: "downcomerType",
        labelEn: "Downcomer",
        labelFa: "نوع دان‌کامر",
        weight: 6,
        type: "combobox",
        options: [
          { value: "Straight", label: "Straight" },
          { value: "Sloped", label: "Sloped" },
          { value: "Multiple", label: "Multiple" },
          { value: "Truncated", label: "Truncated" },
          { value: "Pipe", label: "Pipe" },
        ],
      },
      {
        key: "plantUnit",
        labelEn: "Licensor / Plant",
        labelFa: "لایسنسور / نوع پلنت",
        weight: 8,
        type: "combobox",
        options: COMMON_PLANTS,
      },
      {
        key: "specialReq",
        labelEn: "Special Req.",
        labelFa: "شرایط ویژه",
        weight: 4,
        type: "combobox",
        options: [
          { value: "NACE MR0175", label: "NACE MR0175 / Sour" },
          { value: "Foaming", label: "Foaming Service" },
          { value: "High Pressure", label: "High Pressure" },
          { value: "Heavy Duty", label: "Heavy Duty" },
        ],
      },
    ],
  },

  // ── 1B. COLUMN INT. — Packings & Distributors ──
  {
    id: "col_packings",
    category: "COLUMN INT.",
    labelEn: "Packings & Distributors",
    labelFa: "پکینگ و دیستریبیوتر",
    fields: [
      {
        key: "equipmentType",
        labelEn: "Internal Type",
        labelFa: "نوع تجهیز",
        weight: 25,
        type: "combobox",
        options: [
          { value: "Structured Packing", label: "Structured Packing" },
          { value: "Random Packing", label: "Random Packing" },
          { value: "Liquid Distributor", label: "Liquid Distributor" },
          { value: "Support Grid", label: "Packing Support Grid" },
          { value: "Bed Limiter", label: "Hold-Down / Bed Limiter" },
          { value: "Collector", label: "Liquid Collector" },
          { value: "Feed Pipe", label: "Feed Pipe / Sparger" },
        ],
      },
      {
        key: "diameterMm",
        labelEn: "Column Diameter",
        labelFa: "قطر برج",
        weight: 18,
        type: "number",
        unit: "mm",
        placeholderEn: "e.g. 1200",
      },
      {
        key: "packingModel",
        labelEn: "Model / Distributor",
        labelFa: "مدل / سایز / نوع",
        weight: 15,
        type: "combobox",
        options: [
          { value: "250Y", label: "250Y Structured" },
          { value: "350Y", label: "350Y Structured" },
          { value: "500Y", label: "500Y Structured" },
          { value: "Pall Ring", label: "Pall Ring" },
          { value: "IMTP", label: "IMTP Ring" },
          { value: "Pan Distributor", label: "Pan / Orifice Distributor" },
          { value: "Trough Distributor", label: "Trough Distributor" },
          { value: "Pipe Distributor", label: "Pipe Distributor" },
        ],
      },
      {
        key: "bedHeightMm",
        labelEn: "Bed Height / Drip Pts",
        labelFa: "ارتفاع بستر / نقاط پاشش",
        weight: 10,
        type: "number",
        unit: "mm",
        placeholderEn: "e.g. 3000",
      },
      {
        key: "material",
        labelEn: "Material",
        labelFa: "متریال",
        weight: 15,
        type: "combobox",
        options: COMMON_MATERIALS,
      },
      {
        key: "plantUnit",
        labelEn: "Licensor / Plant",
        labelFa: "لایسنسور / یونیت",
        weight: 10,
        type: "combobox",
        options: COMMON_PLANTS,
      },
      {
        key: "standard",
        labelEn: "Standard / Spec",
        labelFa: "استاندارد",
        weight: 7,
        type: "text",
        placeholderEn: "e.g. ASME, DEP",
      },
    ],
  },

  // ── 2. SEPARATOR INT. ──
  {
    id: "sep_internals",
    category: "SEPARATOR INT.",
    labelEn: "Separator Internals",
    labelFa: "اینترنال تفکیک‌گر",
    fields: [
      {
        key: "equipmentType",
        labelEn: "Internal Type",
        labelFa: "نوع تجهیز",
        weight: 25,
        type: "combobox",
        options: [
          { value: "Demister Pad", label: "Demister Pad (Wire Mesh)" },
          { value: "Vane Pack", label: "Vane Pack" },
          { value: "Coalescer", label: "Coalescer" },
          { value: "Inlet Device", label: "Inlet Device / Schoepentoeter" },
          { value: "Cyclone", label: "Cyclone / Multi-Cyclone" },
          { value: "Weir", label: "Weir / Baffle Plate" },
        ],
      },
      {
        key: "diameterMm",
        labelEn: "Vessel ID",
        labelFa: "قطر داخلی وسل",
        weight: 18,
        type: "number",
        unit: "mm",
        placeholderEn: "e.g. 2000",
      },
      {
        key: "meshStyle",
        labelEn: "Mesh Style / Vane Profile",
        labelFa: "نوع بافت / پروفیل وین",
        weight: 15,
        type: "text",
        placeholderEn: "e.g. 144 kg/m3, Double Pocket",
      },
      {
        key: "padThicknessMm",
        labelEn: "Pad Thickness",
        labelFa: "ضخامت پد / پک",
        weight: 10,
        type: "number",
        unit: "mm",
        placeholderEn: "e.g. 150",
      },
      {
        key: "material",
        labelEn: "Material",
        labelFa: "متریال",
        weight: 14,
        type: "combobox",
        options: COMMON_MATERIALS,
      },
      {
        key: "phaseService",
        labelEn: "Phase / Service",
        labelFa: "فاز و سرویس",
        weight: 10,
        type: "combobox",
        options: [
          { value: "Gas-Liquid", label: "Gas-Liquid (KO Drum)" },
          { value: "Liquid-Liquid", label: "Liquid-Liquid (Oil/Water)" },
          { value: "3-Phase", label: "3-Phase Separator" },
          { value: "Slug Catcher", label: "Slug Catcher" },
        ],
      },
      {
        key: "specialReq",
        labelEn: "Design / NACE",
        labelFa: "شرایط طراحی / NACE",
        weight: 8,
        type: "text",
        placeholderEn: "e.g. NACE MR0175, 40 barg",
      },
    ],
  },

  // ── 3. FILTRATION ──
  {
    id: "filtration",
    category: "FILTRATION",
    labelEn: "Filtration",
    labelFa: "فیلتراسیون",
    fields: [
      {
        key: "equipmentType",
        labelEn: "Filter Type",
        labelFa: "نوع فیلتر",
        weight: 25,
        type: "combobox",
        options: [
          { value: "Wedge-Wire Screen", label: "Wedge-Wire / Slot Screen" },
          { value: "Basket Strainer", label: "Basket Strainer" },
          { value: "Cartridge", label: "Cartridge Filter" },
          { value: "Sand Bed", label: "Sand / Media Bed" },
          { value: "Hub Lateral", label: "Hub & Lateral System" },
          { value: "Scallop", label: "Scallop / Collector" },
          { value: "Filter Nozzle", label: "Filter Nozzle" },
        ],
      },
      {
        key: "diameterMm",
        labelEn: "Element Ø / Size",
        labelFa: "قطر / ابعاد المنت",
        weight: 18,
        type: "number",
        unit: "mm",
        placeholderEn: "e.g. 200",
      },
      {
        key: "slotSize",
        labelEn: "Slot / Micron",
        labelFa: "سایز اسلات / میکرون",
        weight: 18,
        type: "text",
        placeholderEn: "e.g. 0.25 mm / 5 µm",
      },
      {
        key: "flowDirection",
        labelEn: "Profile / Flow",
        labelFa: "پروفیل / جهت جریان",
        weight: 10,
        type: "combobox",
        options: [
          { value: "In-to-Out", label: "In-to-Out (FOTI)" },
          { value: "Out-to-In", label: "Out-to-In (FITO)" },
        ],
      },
      {
        key: "material",
        labelEn: "Material",
        labelFa: "متریال",
        weight: 14,
        type: "combobox",
        options: COMMON_MATERIALS,
      },
      {
        key: "connectionType",
        labelEn: "Connection",
        labelFa: "نوع اتصال",
        weight: 8,
        type: "combobox",
        options: [
          { value: "Flanged", label: "Flanged" },
          { value: "Threaded", label: "Threaded" },
          { value: "Welded", label: "Welded" },
        ],
      },
      {
        key: "fluidService",
        labelEn: "Fluid / ΔP",
        labelFa: "سیال / افت فشار",
        weight: 7,
        type: "text",
        placeholderEn: "e.g. Amine, Sea Water",
      },
    ],
  },

  // ── 4. REACTOR INT. ──
  {
    id: "reactor_internals",
    category: "REACTOR INT.",
    labelEn: "Reactor Internals",
    labelFa: "اینترنال راکتور",
    fields: [
      {
        key: "equipmentType",
        labelEn: "Internal Type",
        labelFa: "نوع اینترنال",
        weight: 25,
        type: "combobox",
        options: [
          { value: "Inlet Diffuser", label: "Inlet Diffuser" },
          { value: "Quench Box", label: "Quench Box" },
          { value: "Catalyst Support Grid", label: "Catalyst Support Grid" },
          { value: "Scallop", label: "Scallop" },
          { value: "Center Pipe", label: "Center Pipe" },
          { value: "Distributor Tray", label: "Distributor Tray" },
          { value: "Outer Basket", label: "Outer Basket" },
          { value: "Scale Basket", label: "Scale Basket" },
        ],
      },
      {
        key: "diameterMm",
        labelEn: "Reactor ID",
        labelFa: "قطر راکتور",
        weight: 16,
        type: "number",
        unit: "mm",
        placeholderEn: "e.g. 2800",
      },
      {
        key: "plantUnit",
        labelEn: "Process / Licensor",
        labelFa: "فرآیند / لایسنسور",
        weight: 18,
        type: "combobox",
        options: COMMON_PLANTS,
      },
      {
        key: "slotSize",
        labelEn: "Slot / Mesh Size",
        labelFa: "سایز اسلات / مش",
        weight: 12,
        type: "text",
        placeholderEn: "e.g. 0.5 mm",
      },
      {
        key: "material",
        labelEn: "Alloy / Material",
        labelFa: "متریال آلیاژی",
        weight: 15,
        type: "combobox",
        options: COMMON_MATERIALS,
      },
      {
        key: "designConditions",
        labelEn: "Pressure / Temp",
        labelFa: "فشار / دمای طراحی",
        weight: 8,
        type: "text",
        placeholderEn: "e.g. 80 barg / 420°C",
      },
      {
        key: "flowType",
        labelEn: "Flow Direction",
        labelFa: "جهت جریان",
        weight: 6,
        type: "combobox",
        options: [
          { value: "Axial Downflow", label: "Axial Downflow" },
          { value: "Radial", label: "Radial Flow" },
          { value: "Upflow", label: "Upflow" },
        ],
      },
    ],
  },

  // ── 5. SPECIAL ITEMS ──
  {
    id: "special_items",
    category: "SPECIAL ITEMS",
    labelEn: "Special Items",
    labelFa: "اقلام خاص",
    fields: [
      {
        key: "equipmentType",
        labelEn: "Item Type",
        labelFa: "نوع تجهیز",
        weight: 28,
        type: "combobox",
        options: [
          { value: "Static Mixer", label: "Static Mixer" },
          { value: "Sparger", label: "Sparger" },
          { value: "Injection Quill", label: "Injection Quill" },
          { value: "Flame Arrestor", label: "Flame Arrestor" },
          { value: "Custom Strainer", label: "Custom Strainer" },
        ],
      },
      {
        key: "diameterMm",
        labelEn: "Main Size / ID",
        labelFa: "ابعاد اصلی",
        weight: 18,
        type: "number",
        unit: "mm",
      },
      {
        key: "pressureClass",
        labelEn: "Class / Code",
        labelFa: "کلاس فشار / استاندارد",
        weight: 16,
        type: "combobox",
        options: [
          { value: "150#", label: "ASME 150#" },
          { value: "300#", label: "ASME 300#" },
          { value: "600#", label: "ASME 600#" },
          { value: "900#", label: "ASME 900#" },
          { value: "1500#", label: "ASME 1500#" },
        ],
      },
      {
        key: "material",
        labelEn: "Material",
        labelFa: "متریال",
        weight: 16,
        type: "combobox",
        options: COMMON_MATERIALS,
      },
      {
        key: "connectionType",
        labelEn: "End Connection",
        labelFa: "نوع اتصال",
        weight: 10,
        type: "combobox",
        options: [
          { value: "RF", label: "Flanged RF" },
          { value: "RTJ", label: "Flanged RTJ" },
          { value: "BW", label: "Butt Weld (BW)" },
          { value: "Threaded", label: "Threaded" },
        ],
      },
      {
        key: "plantUnit",
        labelEn: "Service / Unit",
        labelFa: "سرویس / یونیت",
        weight: 12,
        type: "combobox",
        options: COMMON_PLANTS,
      },
    ],
  },

  // ── 6. MISCELLANEOUS ──
  {
    id: "miscellaneous",
    category: "MISCELLANEOUS",
    labelEn: "Miscellaneous",
    labelFa: "متفرقه",
    fields: [
      {
        key: "equipmentType",
        labelEn: "Part Type",
        labelFa: "نوع قطعه",
        weight: 30,
        type: "combobox",
        options: [
          { value: "Piping Spool", label: "Piping Spool" },
          { value: "Support Ring", label: "Support Ring" },
          { value: "Bolts/Clamps", label: "Bolts / Clamps / Hardware" },
          { value: "Gasket", label: "Gasket" },
          { value: "Spare Parts", label: "Spare Parts" },
        ],
      },
      {
        key: "diameterMm",
        labelEn: "Size / Dimension",
        labelFa: "سایز / ابعاد",
        weight: 20,
        type: "number",
        unit: "mm",
      },
      {
        key: "material",
        labelEn: "Material / Grade",
        labelFa: "متریال و گرید",
        weight: 20,
        type: "combobox",
        options: COMMON_MATERIALS,
      },
      {
        key: "standard",
        labelEn: "Standard / Class",
        labelFa: "استاندارد / کلاس",
        weight: 15,
        type: "text",
        placeholderEn: "e.g. ASTM A193 B7",
      },
      {
        key: "relatedRef",
        labelEn: "Related Project / Tag",
        labelFa: "پروژه / تگ مرتبط",
        weight: 15,
        type: "text",
      },
    ],
  },

  // ── 7. PROCESSING PKG. ──
  {
    id: "processing_pkg",
    category: "PROCESSING PKG.",
    labelEn: "Processing Packages",
    labelFa: "پکیج‌های فرآیندی",
    fields: [
      {
        key: "equipmentType",
        labelEn: "Package Type",
        labelFa: "نوع پکیج",
        weight: 25,
        type: "combobox",
        options: [
          { value: "Water Treatment", label: "Water Treatment Package" },
          { value: "Filtration Skid", label: "Filtration Skid" },
          { value: "Chemical Injection", label: "Chemical Injection Package" },
          { value: "Fuel Gas", label: "Fuel Gas Conditioning" },
          { value: "Flare KO", label: "Flare KO Drum Package" },
          { value: "Condensate Polishing", label: "Condensate Polishing" },
        ],
      },
      {
        key: "capacity",
        labelEn: "Capacity / Flowrate",
        labelFa: "ظرفیت / دبی",
        weight: 20,
        type: "text",
        placeholderEn: "e.g. 50 m3/h, 10 MMSCFD",
      },
      {
        key: "designConditions",
        labelEn: "Pressure / Temp",
        labelFa: "فشار / دمای کاری",
        weight: 15,
        type: "text",
        placeholderEn: "e.g. 25 barg / 65°C",
      },
      {
        key: "plantUnit",
        labelEn: "Licensor / Plant",
        labelFa: "لایسنسور / نوع پلنت",
        weight: 15,
        type: "combobox",
        options: COMMON_PLANTS,
      },
      {
        key: "material",
        labelEn: "Main Material",
        labelFa: "متریال اصلی",
        weight: 12,
        type: "combobox",
        options: COMMON_MATERIALS,
      },
      {
        key: "controlScope",
        labelEn: "Control / Instrument",
        labelFa: "کنترل و ابزاردقیق",
        weight: 8,
        type: "combobox",
        options: [
          { value: "PLC/DCS", label: "Full PLC / DCS" },
          { value: "Local Panel", label: "Local Control Panel" },
          { value: "Manual", label: "Manual Operation" },
        ],
      },
      {
        key: "standard",
        labelEn: "Hazardous / Code",
        labelFa: "کلاس الکتریکی / استاندارد",
        weight: 5,
        type: "text",
        placeholderEn: "e.g. ATEX Zone 2, API",
      },
    ],
  },
];

export function getProfilesForCategory(category: ProjectCategory): MatchingProfile[] {
  const matches = EQUIPMENT_MATCHING_PROFILES.filter((p) => p.category === category);
  return matches.length > 0 ? matches : [EQUIPMENT_MATCHING_PROFILES[0]];
}

/**
 * Automatically extracts technical matching parameters directly from a project's
 * metadata, description, tags, and VDIS document titles.
 */
export function autoExtractMatchingParams(project: {
  name?: string;
  service?: string;
  description?: string;
  category?: string;
  tags?: Array<{ tagNo?: string; equipmentType?: string; service?: string; material?: string; notes?: string }>;
  vdis?: Array<{ title?: string; tagNo?: string }>;
}): { profileId: string; params: Record<string, string> } {
  const corpus = [
    project.name || "",
    project.service || "",
    project.description || "",
    ...(project.tags || []).map((t) => [t.tagNo, t.equipmentType, t.service, t.material, t.notes].filter(Boolean).join(" ")),
    ...(project.vdis || []).slice(0, 60).map((v) => v.title || ""),
  ]
    .join(" \n ")
    .replace(/[‐‑–—]/g, "-");

  const low = corpus.toLowerCase();
  const params: Record<string, string> = {};

  // Pick best sub-profile for COLUMN INT.
  let profileId = getProfilesForCategory((project.category as ProjectCategory) || "COLUMN INT.")[0].id;
  if (project.category === "COLUMN INT.") {
    const trayHits = (low.match(/\b(tray|trays|valve|sieve|bubble\s*cap|chimney|downcomer)\b/g) || []).length;
    const packHits = (low.match(/\b(packing|structured\s*packing|random\s*packing|distributor|bed\s*limiter|pall\s*ring|imtp)\b/g) || []).length;
    profileId = packHits > trayHits + 2 ? "col_packings" : "col_trays";
  }

  // 1. Material (prioritize explicit tag material first)
  const tagMat = (project.tags || []).map((t) => (t.material || "").trim()).find(Boolean) || "";
  const matSource = `${tagMat} ${corpus}`;
  if (/316\s*l?/i.test(matSource)) params.material = "SS316L";
  else if (/304\s*l?/i.test(matSource)) params.material = "SS304L";
  else if (/410\s*s?/i.test(matSource)) params.material = "SS410";
  else if (/321/i.test(matSource)) params.material = "SS321";
  else if (/347/i.test(matSource)) params.material = "SS347";
  else if (/904\s*l?/i.test(matSource)) params.material = "SS904L";
  else if (/super\s*duplex|2507/i.test(matSource)) params.material = "Super Duplex";
  else if (/duplex|2205/i.test(matSource)) params.material = "Duplex";
  else if (/monel/i.test(matSource)) params.material = "Monel 400";
  else if (/inconel|incoloy/i.test(matSource)) params.material = "Inconel";
  else if (/hastelloy/i.test(matSource)) params.material = "Hastelloy";
  else if (/titanium/i.test(matSource)) params.material = "Titanium";
  else if (/\bcs\b|carbon\s*steel|a516|a283|a36/i.test(matSource)) params.material = "CS";

  // 2. Plant / Unit / Licensor
  if (/hdpe|lldpe|polyethylene/i.test(low)) params.plantUnit = "HDPE/LLDPE";
  else if (/cdu|vdu|crude|vacuum\s*unit/i.test(low)) params.plantUnit = "CDU/VDU";
  else if (/amine|sweeten|sour\s*gas/i.test(low)) params.plantUnit = "Gas Sweetening";
  else if (/olefin|cracker|ethylene/i.test(low)) params.plantUnit = "Ethane Cracker";
  else if (/ammonia|urea/i.test(low)) params.plantUnit = "Ammonia/Urea";
  else if (/methanol/i.test(low)) params.plantUnit = "Methanol";
  else if (/dehydrat|teg/i.test(low)) params.plantUnit = "Dehydration";
  else if (/\bngl\b/i.test(low)) params.plantUnit = "NGL";
  else if (/hydrotreat|\bhdt\b|\bhds\b/i.test(low)) params.plantUnit = "Hydrotreater";
  else if (/hydrocrack|\bhck\b/i.test(low)) params.plantUnit = "Hydrocracker";
  else if (/\bccr\b|reformer/i.test(low)) params.plantUnit = "CCR/Reformer";
  else if (/water\s*treat|condensate/i.test(low)) params.plantUnit = "Water Treatment";
  else if (/power\s*plant/i.test(low)) params.plantUnit = "Power Plant";

  // 3. Tray / Packing / Equipment Sub-type
  if (profileId === "col_trays") {
    if (/fixed\s*valve|ffv|svg/i.test(low)) params.trayType = "Fixed Valve";
    else if (/bubble\s*cap/i.test(low)) params.trayType = "Bubble Cap";
    else if (/sieve/i.test(low)) params.trayType = "Sieve";
    else if (/chimney/i.test(low)) params.trayType = "Chimney";
    else if (/dual[\s-]*flow/i.test(low)) params.trayType = "Dual-Flow";
    else if (/baffle|shower/i.test(low)) params.trayType = "Baffle";
    else if (/valve|tray|trays/i.test(low)) params.trayType = "Valve";

    if (/moving\s*round|mfv/i.test(low)) params.valveType = "Moving Round";
    else if (/fixed\s*mini/i.test(low)) params.valveType = "Fixed Mini";
    else if (/fixed\s*st/i.test(low)) params.valveType = "Fixed Std";
    else if (/caged/i.test(low)) params.valveType = "Caged";
    else if (/bubble\s*cap/i.test(low)) params.valveType = "Bubble Cap";

    const passMatch = low.match(/\b([1-4])\s*[-]?\s*pass(?:es)?\b/);
    if (passMatch) params.passes = `${passMatch[1]} Pass`;

    const spacingMatch = low.match(/(?:spacing|ts)\s*[:=]?\s*(\d{3,4})\s*mm?/);
    if (spacingMatch) params.traySpacingMm = spacingMatch[1];

    if (/nace|mr\s*0175|iso\s*15156|sour/i.test(low)) params.specialReq = "NACE MR0175";
    else if (/foam/i.test(low)) params.specialReq = "Foaming";
  } else if (profileId === "col_packings") {
    if (/structured\s*packing/i.test(low)) params.equipmentType = "Structured Packing";
    else if (/random\s*packing/i.test(low)) params.equipmentType = "Random Packing";
    else if (/liquid\s*distributor|pipe\s*distributor|distributor/i.test(low)) params.equipmentType = "Liquid Distributor";
    else if (/support\s*grid|packing\s*support/i.test(low)) params.equipmentType = "Support Grid";
    else if (/bed\s*limiter|hold[\s-]*down/i.test(low)) params.equipmentType = "Bed Limiter";
    else if (/collector/i.test(low)) params.equipmentType = "Collector";
    else if (/sparger|feed\s*pipe/i.test(low)) params.equipmentType = "Feed Pipe";

    const modelMatch = corpus.match(/\b(250Y|350Y|500Y|Pall\s*Ring|IMTP)\b/i);
    if (modelMatch) params.packingModel = modelMatch[1];
  } else if (profileId === "sep_internals") {
    if (/demister|wire\s*mesh/i.test(low)) params.equipmentType = "Demister Pad";
    else if (/vane\s*pack|vane/i.test(low)) params.equipmentType = "Vane Pack";
    else if (/coalescer/i.test(low)) params.equipmentType = "Coalescer";
    else if (/schoepentoeter|inlet\s*device/i.test(low)) params.equipmentType = "Inlet Device";
    else if (/cyclone/i.test(low)) params.equipmentType = "Cyclone";
  } else if (profileId === "filtration") {
    if (/wedge[\s-]*wire|slot\s*screen/i.test(low)) params.equipmentType = "Wedge-Wire Screen";
    else if (/basket|strainer/i.test(low)) params.equipmentType = "Basket Strainer";
    else if (/cartridge/i.test(low)) params.equipmentType = "Cartridge";
    else if (/scallop/i.test(low)) params.equipmentType = "Scallop";
    else if (/lateral|hub/i.test(low)) params.equipmentType = "Hub Lateral";
  } else if (profileId === "reactor_internals") {
    if (/diffuser/i.test(low)) params.equipmentType = "Inlet Diffuser";
    else if (/quench/i.test(low)) params.equipmentType = "Quench Box";
    else if (/support\s*grid/i.test(low)) params.equipmentType = "Catalyst Support Grid";
    else if (/scallop/i.test(low)) params.equipmentType = "Scallop";
    else if (/center\s*pipe/i.test(low)) params.equipmentType = "Center Pipe";
  }

  // 4. Diameter extraction (e.g., "ID 1600", "Ø1600", "Dia: 1600 mm")
  const diaMatch = corpus.match(/(?:Ø|OD|ID|dia(?:meter)?)\s*[:=]?\s*(\d{3,5})\s*(?:mm)?/i);
  if (diaMatch) params.diameterMm = diaMatch[1];

  return { profileId, params };
}
