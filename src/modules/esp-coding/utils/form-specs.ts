/**
 * Engineering Form Dimension Specifications & Lookup Tables
 * Derived from ESP IN-HOUSE SOFTWARE Form Coding Workflows (Forms 1..9)
 */

export interface FormDimOption {
  value: string;
  code: string;
  meta?: string;
}

export interface FormDimFieldSpec {
  slot: 1 | 2 | 3;
  kind: "select" | "number";
  labelEn: string;
  labelFa: string;
  options?: FormDimOption[];
  defaultValue: string;
  min?: number;
  max?: number;
  rangeHint?: string;
  readout?: (d1: string, d2: string, d3: string) => string | null;
}

export const NPS_OPTIONS: FormDimOption[] = [
  { value: '1/8"', code: "01" },
  { value: '1/4"', code: "02" },
  { value: '3/8"', code: "03" },
  { value: '1/2"', code: "04" },
  { value: '3/4"', code: "05" },
  { value: '1"', code: "06" },
  { value: '1 1/4"', code: "07" },
  { value: '1 1/2"', code: "08" },
  { value: '2"', code: "09" },
  { value: '2 1/2"', code: "10" },
  { value: '3"', code: "11" },
  { value: '3 1/2"', code: "12" },
  { value: '4"', code: "13" },
  { value: '5"', code: "14" },
  { value: '6"', code: "15" },
  { value: '8"', code: "16" },
  { value: '10"', code: "17" },
  { value: '12"', code: "18" },
  { value: '14"', code: "19" },
  { value: '16"', code: "20" },
  { value: '18"', code: "21" },
  { value: '20"', code: "22" },
  { value: '24"', code: "23" },
];

export const PIPE_SCHEDULE_OPTIONS: FormDimOption[] = [
  { value: "5", code: "01" },
  { value: "10", code: "02" },
  { value: "20", code: "03" },
  { value: "30", code: "04" },
  { value: "STD", code: "05" },
  { value: "40", code: "06" },
  { value: "60", code: "07" },
  { value: "XS", code: "08" },
  { value: "80", code: "09" },
  { value: "100", code: "10" },
  { value: "120", code: "11" },
  { value: "140", code: "12" },
  { value: "160", code: "13" },
  { value: "XXS", code: "14" },
];

// ASME B36.10 / B36.19 nominal wall thickness (mm) for common NPS x Schedule
const PIPE_WALL_THK_MM: Record<string, Record<string, string>> = {
  '1/2"': { "5": "1.65", "10": "2.11", STD: "2.77", "40": "2.77", XS: "3.73", "80": "3.73", "160": "4.78", XXS: "7.47" },
  '3/4"': { "5": "1.65", "10": "2.11", STD: "2.87", "40": "2.87", XS: "3.91", "80": "3.91", "160": "5.56", XXS: "7.82" },
  '1"': { "5": "1.65", "10": "2.77", STD: "3.38", "40": "3.38", XS: "4.55", "80": "4.55", "160": "6.35", XXS: "9.09" },
  '1 1/4"': { "5": "1.65", "10": "2.77", STD: "3.56", "40": "3.56", XS: "4.85", "80": "4.85", "160": "6.35", XXS: "9.70" },
  '1 1/2"': { "5": "1.65", "10": "2.77", STD: "3.68", "40": "3.68", XS: "5.08", "80": "5.08", "160": "7.14", XXS: "10.15" },
  '2"': { "5": "1.65", "10": "2.77", STD: "3.91", "40": "3.91", XS: "5.54", "80": "5.54", "160": "8.74", XXS: "11.07" },
  '2 1/2"': { "5": "2.11", "10": "3.05", STD: "5.16", "40": "5.16", XS: "7.01", "80": "7.01", "160": "9.53", XXS: "14.02" },
  '3"': { "5": "2.11", "10": "3.05", STD: "5.49", "40": "5.49", XS: "7.62", "80": "7.62", "160": "11.13", XXS: "15.24" },
  '3 1/2"': { "5": "2.11", "10": "3.05", STD: "5.74", "40": "5.74", XS: "8.08", "80": "8.08" },
  '4"': { "5": "2.11", "10": "3.05", STD: "6.02", "40": "6.02", XS: "8.56", "80": "8.56", "120": "11.13", "160": "13.49", XXS: "17.12" },
  '5"': { "5": "2.77", "10": "3.40", STD: "6.55", "40": "6.55", XS: "9.53", "80": "9.53", "120": "12.70", "160": "15.88", XXS: "19.05" },
  '6"': { "5": "2.77", "10": "3.40", STD: "7.11", "40": "7.11", XS: "10.97", "80": "10.97", "120": "14.27", "160": "18.26", XXS: "21.95" },
  '8"': { "5": "2.77", "10": "3.76", "20": "6.35", "30": "7.04", STD: "8.18", "40": "8.18", "60": "10.31", XS: "12.70", "80": "12.70", "100": "15.09", "120": "18.26", "140": "20.62", "160": "23.01", XXS: "22.23" },
  '10"': { "5": "3.40", "10": "4.19", "20": "6.35", "30": "7.80", STD: "9.27", "40": "9.27", "60": "12.70", XS: "12.70", "80": "15.09", "100": "18.26", "120": "21.44", "140": "25.40", "160": "28.58", XXS: "25.40" },
  '12"': { "5": "3.96", "10": "4.57", "20": "6.35", "30": "8.38", STD: "9.53", "40": "10.31", "60": "14.27", XS: "12.70", "80": "17.48", "100": "21.44", "120": "25.40", "140": "28.58", "160": "33.32", XXS: "25.40" },
  '14"': { "5": "3.96", "10": "6.35", "20": "7.92", "30": "9.53", STD: "9.53", "40": "11.13", "60": "15.09", XS: "12.70", "80": "19.05" },
  '16"': { "5": "4.19", "10": "6.35", "20": "7.92", "30": "9.53", STD: "9.53", "40": "12.70", "60": "16.66", XS: "12.70", "80": "21.44" },
  '18"': { "5": "4.19", "10": "6.35", "20": "7.92", "30": "11.13", STD: "9.53", "40": "14.27", "60": "19.05", XS: "12.70", "80": "23.83" },
  '20"': { "5": "4.78", "10": "6.35", "20": "9.53", "30": "12.70", STD: "9.53", "40": "15.09", "60": "20.62", XS: "12.70", "80": "26.19" },
  '24"': { "5": "5.54", "10": "6.35", "20": "9.53", "30": "14.27", STD: "9.53", "40": "17.48", "60": "24.61", XS: "12.70", "80": "30.96" },
};

export function getPipeWallThicknessMm(nps: string, schedule: string): string | null {
  const row = PIPE_WALL_THK_MM[nps];
  if (!row) return null;
  const thk = row[schedule];
  return thk ? `Thk: ${thk} mm` : null;
}

export const TUBE_OD_OPTIONS: FormDimOption[] = [
  { value: '1/4" (6.35 mm)', code: "01" },
  { value: '3/8" (9.53 mm)', code: "02" },
  { value: '1/2" (12.70 mm)', code: "03" },
  { value: '5/8" (15.88 mm)', code: "04" },
  { value: '3/4" (19.05 mm)', code: "05" },
  { value: '7/8" (22.23 mm)', code: "06" },
  { value: '1" (25.40 mm)', code: "07" },
  { value: '1 1/4" (31.75 mm)', code: "08" },
  { value: '1 1/2" (38.10 mm)', code: "09" },
  { value: '2" (50.80 mm)', code: "10" },
];

export const BWG_OPTIONS: FormDimOption[] = [
  { value: "8", code: "01", meta: "4.191" },
  { value: "9", code: "02", meta: "3.759" },
  { value: "10", code: "03", meta: "3.404" },
  { value: "11", code: "04", meta: "3.048" },
  { value: "12", code: "05", meta: "2.769" },
  { value: "13", code: "06", meta: "2.413" },
  { value: "14", code: "07", meta: "2.108" },
  { value: "15", code: "08", meta: "1.829" },
  { value: "16", code: "09", meta: "1.651" },
  { value: "18", code: "10", meta: "1.245" },
  { value: "20", code: "11", meta: "0.889" },
];

export const FLANGE_TYPE_SCHEDULE_OPTIONS: FormDimOption[] = [
  { value: "Welding Neck (Sch. STD)", code: "16" },
  { value: "Welding Neck (Sch. XS)", code: "17" },
  { value: "Welding Neck (Sch. 40)", code: "18" },
  { value: "Welding Neck (Sch. 80)", code: "19" },
  { value: "Slip-On", code: "12" },
  { value: "Socket Weld", code: "15" },
  { value: "Lap Joint", code: "13" },
  { value: "Threaded", code: "11" },
  { value: "Blind", code: "14" },
];

export const FLANGE_CLASS_FACE_OPTIONS: FormDimOption[] = [
  { value: "150# (R.F.)", code: "12" },
  { value: "150# (F.F.)", code: "11" },
  { value: "300# (R.F.)", code: "13" },
  { value: "300# (R.T.J.)", code: "14" },
  { value: "600# (R.F.)", code: "15" },
  { value: "600# (R.T.J.)", code: "16" },
  { value: "900# (R.F.)", code: "17" },
  { value: "900# (R.T.J.)", code: "18" },
  { value: "1500# (R.F.)", code: "19" },
  { value: "1500# (R.T.J.)", code: "20" },
  { value: "2500# (R.T.J.)", code: "21" },
];

export const FORGED_CLASS_OPTIONS: FormDimOption[] = [
  { value: "2000#", code: "01" },
  { value: "3000#", code: "02" },
  { value: "6000#", code: "03" },
  { value: "9000#", code: "04" },
];

export const FORGED_TYPE_OPTIONS: FormDimOption[] = [
  { value: "Socket Welded", code: "01" },
  { value: "Threaded (NPT)", code: "02" },
  { value: "Butt Welded", code: "03" },
];

export const OLET_TYPE_OPTIONS: FormDimOption[] = [
  { value: "Weldolet", code: "01" },
  { value: "Sockolet", code: "02" },
  { value: "Threadolet", code: "03" },
  { value: "Latrolet", code: "04" },
  { value: "Elbolet", code: "05" },
];

export const GRAYLOC_CLASS_OPTIONS: FormDimOption[] = [
  { value: "150#", code: "01" },
  { value: "300#", code: "02" },
  { value: "600#", code: "03" },
  { value: "900#", code: "04" },
  { value: "1500#", code: "05" },
  { value: "2500#", code: "06" },
];

export const GRAYLOC_SIZE_OPTIONS: FormDimOption[] = [
  { value: "1-GR-5", code: "01" },
  { value: "1-GR-7", code: "02" },
  { value: "2-GR-14", code: "03" },
  { value: "3-GR-20", code: "04" },
  { value: "4-GR-31", code: "05" },
  { value: "6-GR-46", code: "06" },
  { value: "8-GR-62", code: "07" },
];

export const ELBOW_ANGLE_OPTIONS: FormDimOption[] = [
  { value: "45°", code: "01" },
  { value: "90°", code: "02" },
  { value: "180° (Return)", code: "03" },
];

export const PERFORATED_PITCH_TYPE_OPTIONS: FormDimOption[] = [
  { value: "Triangular Pitch", code: "01" },
  { value: "Straight Pitch", code: "02" },
  { value: "Staggered 45°", code: "03" },
];

export const PERFORATED_HOLE_SIZE_OPTIONS: FormDimOption[] = [
  { value: "0.5", code: "01" },
  { value: "0.8", code: "02" },
  { value: "1.0", code: "03" },
  { value: "1.5", code: "04" },
  { value: "2.0", code: "05" },
  { value: "3.0", code: "06" },
  { value: "4.0", code: "07" },
  { value: "5.0", code: "08" },
  { value: "6.0", code: "09" },
  { value: "8.0", code: "10" },
  { value: "10.0", code: "11" },
  { value: "12.0", code: "12" },
];

export const PERFORATED_PITCH_SIZE_OPTIONS: FormDimOption[] = [
  { value: "1", code: "01" },
  { value: "1.5", code: "02" },
  { value: "2", code: "03" },
  { value: "3", code: "04" },
  { value: "4", code: "05" },
  { value: "5", code: "06" },
  { value: "6", code: "07" },
  { value: "8", code: "08" },
  { value: "10", code: "09" },
  { value: "12", code: "10" },
  { value: "15", code: "11" },
  { value: "20", code: "12" },
];

export const FASTENER_STANDARD_OPTIONS: FormDimOption[] = [
  { value: "Full Threaded (DIN 933)", code: "01" },
  { value: "Partial Threaded (DIN 931)", code: "02" },
  { value: "Light (DIN 934)", code: "03" },
  { value: "ASME B18.2.1 (Square)", code: "04" },
  { value: "ASME B18.2.2 (Heavy Hex)", code: "05" },
  { value: "EN 15048", code: "06" },
  { value: "DIN 912", code: "07" },
  { value: "DIN 1", code: "08" },
];

export const FASTENER_SIZE_OPTIONS: FormDimOption[] = [
  { value: "M2", code: "01" },
  { value: "M4", code: "02" },
  { value: "M6", code: "03" },
  { value: "M8", code: "04" },
  { value: "M10", code: "05" },
  { value: "M12", code: "06" },
  { value: "M16", code: "07" },
  { value: "M20", code: "08" },
  { value: "M24", code: "09" },
  { value: "M27", code: "10" },
  { value: "M30", code: "11" },
  { value: "M36", code: "12" },
  { value: '1/2"', code: "13" },
  { value: '5/8"', code: "14" },
  { value: '3/4"', code: "15" },
  { value: '7/8"', code: "16" },
  { value: '1"', code: "17" },
  { value: '1 1/8"', code: "18" },
  { value: '1 1/4"', code: "19" },
];

export const GASKET_CLASS_OPTIONS: FormDimOption[] = [
  { value: "150", code: "01" },
  { value: "300", code: "02" },
  { value: "400", code: "03" },
  { value: "600", code: "04" },
  { value: "900", code: "05" },
  { value: "1500", code: "06" },
  { value: "2500", code: "07" },
];

export const GASKET_RING_TYPE_OPTIONS: FormDimOption[] = [
  { value: "Oval", code: "01" },
  { value: "Octagonal", code: "02" },
  { value: "Spiral Wound", code: "03" },
  { value: "Flat Ring", code: "04" },
];

export const ROPE_PACKING_TYPE_OPTIONS: FormDimOption[] = [
  { value: "Braided Fiber", code: "01" },
  { value: "PTFE", code: "02" },
  { value: "Graphite", code: "03" },
];

export const CASTING_END_CONN_OPTIONS: FormDimOption[] = [
  { value: "RF", code: "01" },
  { value: "FF", code: "02" },
  { value: "RTJ", code: "03" },
  { value: "BW", code: "04" },
  { value: "SW", code: "05" },
];

export const EXTRUSION_SHAPE_OPTIONS: FormDimOption[] = [
  { value: "Wedge Wire", code: "01" },
  { value: "Flat Wire", code: "02" },
  { value: "Round Wire", code: "03" },
];

export const EXTRUSION_TYPE_OPTIONS: FormDimOption[] = [
  { value: "50E", code: "01" },
  { value: "60E", code: "02" },
  { value: "75E", code: "03" },
  { value: "100E", code: "04" },
];

export const COIL_LENGTH_OPTIONS: FormDimOption[] = [
  { value: "Coil", code: "01" },
  { value: "Cut Length", code: "02" },
];

export const PROFILE_TYPE_STAHL_OPTIONS: FormDimOption[] = [
  { value: "IPE", code: "01" },
  { value: "IPN", code: "02" },
  { value: "HEA", code: "03" },
  { value: "HEB", code: "04" },
  { value: "HEM", code: "05" },
  { value: "UNP", code: "06" },
  { value: "UPN", code: "07" },
  { value: "L-Equal", code: "08" },
];

export const PROFILE_TYPE_AISC_OPTIONS: FormDimOption[] = [
  { value: "W-Shape", code: "01" },
  { value: "S-Shape", code: "02" },
  { value: "C-Shape", code: "03" },
  { value: "MC-Shape", code: "04" },
  { value: "L-Shape", code: "05" },
];

export const PROFILE_SIZE_OPTIONS: FormDimOption[] = [
  { value: "80", code: "01" },
  { value: "100", code: "02" },
  { value: "120", code: "03" },
  { value: "140", code: "04" },
  { value: "160", code: "05" },
  { value: "180", code: "06" },
  { value: "200", code: "07" },
  { value: "240", code: "08" },
  { value: "300", code: "09" },
  { value: "W12X26", code: "10" },
  { value: "W16X36", code: "11" },
  { value: "W24X55", code: "12" },
  { value: "W44X335", code: "13" },
];

export const MESH_NUMBER_OPTIONS: FormDimOption[] = [
  { value: "0.875", code: "01" },
  { value: "1.0", code: "02" },
  { value: "2.0", code: "03" },
  { value: "4.0", code: "04" },
  { value: "8.0", code: "05" },
  { value: "10", code: "06" },
  { value: "20", code: "07" },
  { value: "40", code: "08" },
  { value: "60", code: "09" },
  { value: "100", code: "10" },
];

export const MESH_DIA_OPTIONS: FormDimOption[] = [
  { value: "φ 0.5", code: "01" },
  { value: "φ 1.0", code: "02" },
  { value: "φ 1.6", code: "03" },
  { value: "φ 2.0", code: "04" },
  { value: "φ 3.2", code: "05" },
];

export const SPRAY_SHAPE_OPTIONS: FormDimOption[] = [
  { value: "Full Cone", code: "01" },
  { value: "Hollow Cone", code: "02" },
  { value: "Flat Fan", code: "03" },
];

export const SPRAY_ANGLE_OPTIONS: FormDimOption[] = [
  { value: "15°", code: "01" },
  { value: "30°", code: "02" },
  { value: "45°", code: "03" },
  { value: "60°", code: "04" },
  { value: "90°", code: "05" },
  { value: "120°", code: "06" },
];

const ALL_OPTION_GROUPS: FormDimOption[][] = [
  NPS_OPTIONS,
  PIPE_SCHEDULE_OPTIONS,
  TUBE_OD_OPTIONS,
  BWG_OPTIONS,
  FLANGE_TYPE_SCHEDULE_OPTIONS,
  FLANGE_CLASS_FACE_OPTIONS,
  FORGED_CLASS_OPTIONS,
  FORGED_TYPE_OPTIONS,
  OLET_TYPE_OPTIONS,
  GRAYLOC_CLASS_OPTIONS,
  GRAYLOC_SIZE_OPTIONS,
  ELBOW_ANGLE_OPTIONS,
  PERFORATED_PITCH_TYPE_OPTIONS,
  PERFORATED_HOLE_SIZE_OPTIONS,
  PERFORATED_PITCH_SIZE_OPTIONS,
  FASTENER_STANDARD_OPTIONS,
  FASTENER_SIZE_OPTIONS,
  GASKET_CLASS_OPTIONS,
  GASKET_RING_TYPE_OPTIONS,
  ROPE_PACKING_TYPE_OPTIONS,
  CASTING_END_CONN_OPTIONS,
  EXTRUSION_SHAPE_OPTIONS,
  EXTRUSION_TYPE_OPTIONS,
  COIL_LENGTH_OPTIONS,
  PROFILE_TYPE_STAHL_OPTIONS,
  PROFILE_TYPE_AISC_OPTIONS,
  PROFILE_SIZE_OPTIONS,
  MESH_NUMBER_OPTIONS,
  MESH_DIA_OPTIONS,
  SPRAY_SHAPE_OPTIONS,
  SPRAY_ANGLE_OPTIONS,
];

/**
 * Resolves a combo value or numeric string into an integer unit for Base-62 packing.
 */
export function resolveOptionCodeUnit(val: string, fallbackDivisor = 1): number {
  const trimmed = (val || "").trim();
  if (!trimmed) return 0;
  for (const grp of ALL_OPTION_GROUPS) {
    const found = grp.find((o) => o.value === trimmed || o.code === trimmed);
    if (found) return parseInt(found.code, 10) || 0;
  }
  const num = parseFloat(trimmed.replace(/[^\d.]/g, ""));
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(244, Math.round(num / fallbackDivisor)));
}

/**
 * Returns the exact 2 or 3 Form Dimension field specifications (combos / numeric inputs)
 * matching the ESP IN-HOUSE SOFTWARE desktop screenshots (1.png .. 40.png).
 */
export function getFormDimensionFields(
  generalForm: string,
  categoryForm: string,
  subForm: string
): FormDimFieldSpec[] {
  const gf = generalForm.trim();
  const cf = categoryForm.trim();
  const sf = subForm.trim();

  // 1. Flat Form
  if (gf === "Flat Form") {
    if (cf === "Perforated Sheet") {
      return [
        { slot: 1, kind: "select", labelEn: "Pitch Type", labelFa: "نوع گام", options: PERFORATED_PITCH_TYPE_OPTIONS, defaultValue: "Triangular Pitch" },
        { slot: 2, kind: "select", labelEn: "Hole Size (mm)", labelFa: "قطر سوراخ (mm)", options: PERFORATED_HOLE_SIZE_OPTIONS, defaultValue: "0.5" },
        { slot: 3, kind: "select", labelEn: "Pitch Size (mm)", labelFa: "گام سوراخ (mm)", options: PERFORATED_PITCH_SIZE_OPTIONS, defaultValue: "1" },
      ];
    }
    return [
      { slot: 1, kind: "number", labelEn: "Thickness (mm)", labelFa: "ضخامت (mm)", defaultValue: "10", min: 0.5, max: 122, rangeHint: "0.5–122 mm" },
      { slot: 2, kind: "number", labelEn: "Width (mm)", labelFa: "عرض (mm)", defaultValue: "1500", min: 20, max: 4880, rangeHint: "20–4880 mm" },
      { slot: 3, kind: "number", labelEn: "Length (mm)", labelFa: "طول (mm)", defaultValue: "6000", min: 50, max: 12200, rangeHint: "50–12200 mm" },
    ];
  }

  // 2. Forge Form
  if (gf === "Forge Form") {
    if (cf === "Standard Flange") {
      return [
        { slot: 1, kind: "select", labelEn: "NPS (inch)", labelFa: "سایز نامی (NPS)", options: NPS_OPTIONS, defaultValue: '1/2"' },
        { slot: 2, kind: "select", labelEn: "Type (Schedule)", labelFa: "نوع / رده فلنج", options: FLANGE_TYPE_SCHEDULE_OPTIONS, defaultValue: "Welding Neck (Sch. STD)" },
        { slot: 3, kind: "select", labelEn: "Class (Face)", labelFa: "کلاس فشار (Face)", options: FLANGE_CLASS_FACE_OPTIONS, defaultValue: "150# (R.F.)" },
      ];
    }
    if (cf === "Self Reinforce Flange") {
      return [
        { slot: 1, kind: "select", labelEn: "Nominal Size (inch)", labelFa: "سایز نامی (inch)", options: NPS_OPTIONS, defaultValue: '2"' },
        { slot: 2, kind: "select", labelEn: "Class (Face)", labelFa: "کلاس فشار (Face)", options: FLANGE_CLASS_FACE_OPTIONS, defaultValue: "150# (R.F.)" },
        { slot: 3, kind: "number", labelEn: "Total Height (mm)", labelFa: "ارتفاع کل (mm)", defaultValue: "800", min: 50, max: 3000, rangeHint: "50–3000 mm" },
      ];
    }
    if (cf === "Self Reinforce Neck") {
      if (sf.toLowerCase().includes("hub")) {
        return [
          { slot: 1, kind: "select", labelEn: "NPS (inch)", labelFa: "سایز نامی (NPS)", options: NPS_OPTIONS, defaultValue: '6"' },
          {
            slot: 2,
            kind: "select",
            labelEn: "Schedule",
            labelFa: "رده (Schedule)",
            options: PIPE_SCHEDULE_OPTIONS,
            defaultValue: "STD",
            readout: (d1, d2) => getPipeWallThicknessMm(d1, d2),
          },
          { slot: 3, kind: "number", labelEn: "Total Height (mm)", labelFa: "ارتفاع کل (mm)", defaultValue: "200", min: 20, max: 2000, rangeHint: "20–2000 mm" },
        ];
      }
      return [
        { slot: 1, kind: "select", labelEn: "Type", labelFa: "نوع اتصال", options: OLET_TYPE_OPTIONS, defaultValue: "Weldolet" },
        { slot: 2, kind: "select", labelEn: "Size (inch)", labelFa: "سایز (inch)", options: NPS_OPTIONS, defaultValue: '1/2"' },
        { slot: 3, kind: "select", labelEn: "Class (#)", labelFa: "کلاس (#)", options: FORGED_CLASS_OPTIONS, defaultValue: "3000#" },
      ];
    }
    if (cf === "Body Flange") {
      return [
        { slot: 1, kind: "number", labelEn: "Outside Dia (mm)", labelFa: "قطر خارجی (mm)", defaultValue: "1220", min: 20, max: 6000, rangeHint: "20–6000 mm" },
        { slot: 2, kind: "number", labelEn: "Inside Dia (mm)", labelFa: "قطر داخلی (mm)", defaultValue: "1050", min: 10, max: 5900, rangeHint: "10–5900 mm" },
        { slot: 3, kind: "number", labelEn: "Thickness (mm)", labelFa: "ضخامت (mm)", defaultValue: "20", min: 2, max: 500, rangeHint: "2–500 mm" },
      ];
    }
    if (cf === "Special Connection") {
      if (sf.toLowerCase().includes("grayloc")) {
        return [
          { slot: 1, kind: "select", labelEn: "Nominal Size (inch)", labelFa: "سایز نامی (inch)", options: NPS_OPTIONS, defaultValue: '1/2"' },
          { slot: 2, kind: "select", labelEn: "Class (#)", labelFa: "کلاس (#)", options: GRAYLOC_CLASS_OPTIONS, defaultValue: "600#" },
          { slot: 3, kind: "select", labelEn: "Gray Size", labelFa: "سایز Grayloc", options: GRAYLOC_SIZE_OPTIONS, defaultValue: "1-GR-5" },
        ];
      }
      return [
        { slot: 1, kind: "select", labelEn: "Nominal Pipe Size", labelFa: "سایز نامی لوله", options: NPS_OPTIONS, defaultValue: '1"' },
        {
          slot: 2,
          kind: "select",
          labelEn: "Schedule",
          labelFa: "رده (Schedule)",
          options: PIPE_SCHEDULE_OPTIONS,
          defaultValue: "STD",
          readout: (d1, d2) => getPipeWallThicknessMm(d1, d2),
        },
        { slot: 3, kind: "number", labelEn: "Length (mm)", labelFa: "طول (mm)", defaultValue: "100", min: 10, max: 3000, rangeHint: "10–3000 mm" },
      ];
    }
    // Forged Fitting / Special Forged Fitting
    return [
      { slot: 1, kind: "select", labelEn: "Type", labelFa: "نوع اتصال", options: FORGED_TYPE_OPTIONS, defaultValue: "Socket Welded" },
      { slot: 2, kind: "select", labelEn: "Size (inch)", labelFa: "سایز (inch)", options: NPS_OPTIONS, defaultValue: '1/8"' },
      { slot: 3, kind: "select", labelEn: "Class (#)", labelFa: "کلاس (#)", options: FORGED_CLASS_OPTIONS, defaultValue: "3000#" },
    ];
  }

  // 3. Cylinder Form
  if (gf === "Cylinder Form") {
    if (cf === "Tube" || cf === "U-Tube") {
      return [
        { slot: 1, kind: "select", labelEn: "Tube Size (inch / mm)", labelFa: "سایز تیوب", options: TUBE_OD_OPTIONS, defaultValue: '3/4" (19.05 mm)' },
        {
          slot: 2,
          kind: "select",
          labelEn: "BWG",
          labelFa: "ضخامت (BWG)",
          options: BWG_OPTIONS,
          defaultValue: "10",
          readout: (_d1, d2) => {
            const match = BWG_OPTIONS.find((b) => b.value === d2);
            return match?.meta ? `Thk: ${match.meta} mm` : null;
          },
        },
        {
          slot: 3,
          kind: "number",
          labelEn: cf === "U-Tube" ? "Radius (mm)" : "Length (mm)",
          labelFa: cf === "U-Tube" ? "شعاع خم (mm)" : "طول (mm)",
          defaultValue: "6000",
          min: 50,
          max: 12200,
          rangeHint: "50–12200 mm",
        },
      ];
    }
    return [
      { slot: 1, kind: "select", labelEn: "Nominal Pipe Size", labelFa: "سایز نامی لوله", options: NPS_OPTIONS, defaultValue: '6"' },
      {
        slot: 2,
        kind: "select",
        labelEn: "Schedule",
        labelFa: "رده (Schedule)",
        options: PIPE_SCHEDULE_OPTIONS,
        defaultValue: "STD",
        readout: (d1, d2) => getPipeWallThicknessMm(d1, d2),
      },
      { slot: 3, kind: "number", labelEn: "Length (mm)", labelFa: "طول (mm)", defaultValue: "6000", min: 50, max: 12200, rangeHint: "50–12200 mm" },
    ];
  }

  // 4. Fitting Form
  if (gf === "Fitting Form") {
    if (cf === "Reducer Elbow" || cf === "Tee" || cf === "Cross" || cf === "Reducer") {
      return [
        { slot: 1, kind: "select", labelEn: "Main Pipe Size (inch)", labelFa: "سایز اصلی (inch)", options: NPS_OPTIONS, defaultValue: '3 1/2"' },
        { slot: 2, kind: "select", labelEn: "Branch Pipe Size (inch)", labelFa: "سایز فرعی (inch)", options: NPS_OPTIONS, defaultValue: cf === "Tee" || cf === "Cross" ? '3 1/2"' : '2"' },
        {
          slot: 3,
          kind: "select",
          labelEn: "Schedule",
          labelFa: "رده (Schedule)",
          options: PIPE_SCHEDULE_OPTIONS,
          defaultValue: "5",
          readout: (d1, _d2, d3) => getPipeWallThicknessMm(d1, d3),
        },
      ];
    }
    if (cf === "Cap") {
      return [
        { slot: 1, kind: "select", labelEn: "Nominal Size (inch)", labelFa: "سایز نامی (inch)", options: NPS_OPTIONS, defaultValue: '1"' },
        {
          slot: 2,
          kind: "select",
          labelEn: "Schedule",
          labelFa: "رده (Schedule)",
          options: PIPE_SCHEDULE_OPTIONS,
          defaultValue: "5",
          readout: (d1, d2) => getPipeWallThicknessMm(d1, d2),
        },
        { slot: 3, kind: "number", labelEn: "Height (mm)", labelFa: "ارتفاع (mm)", defaultValue: "38", min: 10, max: 1000, rangeHint: "10–1000 mm" },
      ];
    }
    return [
      { slot: 1, kind: "select", labelEn: "Nominal Size (inch)", labelFa: "سایز نامی (inch)", options: NPS_OPTIONS, defaultValue: '1"' },
      {
        slot: 2,
        kind: "select",
        labelEn: "Schedule",
        labelFa: "رده (Schedule)",
        options: PIPE_SCHEDULE_OPTIONS,
        defaultValue: "5",
        readout: (d1, d2) => getPipeWallThicknessMm(d1, d2),
      },
      { slot: 3, kind: "select", labelEn: "Angle (°)", labelFa: "زاویه (°)", options: ELBOW_ANGLE_OPTIONS, defaultValue: cf === "Return" ? "180° (Return)" : "45°" },
    ];
  }

  // 5. Connection Form
  if (gf === "Connection Form") {
    if (cf.includes("Nut") || cf === "Pin") {
      return [
        { slot: 1, kind: "select", labelEn: "Standard", labelFa: "استاندارد", options: FASTENER_STANDARD_OPTIONS, defaultValue: cf.includes("Nut") ? "Light (DIN 934)" : "DIN 1" },
        { slot: 2, kind: "select", labelEn: "Size (Metric/Inch)", labelFa: "سایز (متریک/اینچ)", options: FASTENER_SIZE_OPTIONS, defaultValue: "M6" },
      ];
    }
    if (cf.includes("Washer")) {
      return [
        {
          slot: 1,
          kind: "select",
          labelEn: "Size (Metric)",
          labelFa: "سایز (متریک)",
          options: FASTENER_SIZE_OPTIONS.filter((o) => o.value.startsWith("M")),
          defaultValue: "M6",
          readout: (d1) => (d1 === "M6" ? "OD: 12-11.57 | ID: 6-6.62 | Thk: 1.8-1.4" : null),
        },
      ];
    }
    if (cf === "Gasket") {
      return [
        { slot: 1, kind: "select", labelEn: "Size (Inch)", labelFa: "سایز (اینچ)", options: NPS_OPTIONS, defaultValue: '1/2"' },
        { slot: 2, kind: "select", labelEn: "Class (#)", labelFa: "کلاس (#)", options: GASKET_CLASS_OPTIONS, defaultValue: "150" },
        { slot: 3, kind: "select", labelEn: "Ring Type", labelFa: "نوع رینگ", options: GASKET_RING_TYPE_OPTIONS, defaultValue: "Oval" },
      ];
    }
    if (cf === "Rope Packing") {
      const isRound = sf.toLowerCase().includes("round");
      return [
        { slot: 1, kind: "number", labelEn: isRound ? "Diameter (mm)" : "Section Width (mm)", labelFa: isRound ? "قطر (mm)" : "عرض مقطع (mm)", defaultValue: "10", min: 1, max: 100, rangeHint: "1–100 mm" },
        { slot: 2, kind: "number", labelEn: "Length (mm)", labelFa: "طول (mm)", defaultValue: "1000", min: 50, max: 12200, rangeHint: "50–12200 mm" },
        { slot: 3, kind: "select", labelEn: "Type", labelFa: "نوع", options: ROPE_PACKING_TYPE_OPTIONS, defaultValue: "Braided Fiber" },
      ];
    }
    return [
      { slot: 1, kind: "select", labelEn: "Standard", labelFa: "استاندارد", options: FASTENER_STANDARD_OPTIONS, defaultValue: "Full Threaded (DIN 933)" },
      { slot: 2, kind: "select", labelEn: "Size (Metric/Inch)", labelFa: "سایز (متریک/اینچ)", options: FASTENER_SIZE_OPTIONS, defaultValue: "M6" },
      { slot: 3, kind: "number", labelEn: "Length (mm)", labelFa: "طول (mm)", defaultValue: "80", min: 5, max: 1000, rangeHint: "5–1000 mm" },
    ];
  }

  // 6. Casting
  if (gf === "Casting") {
    return [
      { slot: 1, kind: "select", labelEn: "Nominal Pipe Size (NPS)", labelFa: "سایز نامی (NPS)", options: NPS_OPTIONS, defaultValue: '1/2"' },
      { slot: 2, kind: "select", labelEn: "Class (Psi)", labelFa: "کلاس فشار (Psi)", options: GASKET_CLASS_OPTIONS, defaultValue: "400" },
      { slot: 3, kind: "select", labelEn: "End Connection", labelFa: "نوع اتصال", options: CASTING_END_CONN_OPTIONS, defaultValue: "RF" },
    ];
  }

  // 7. Extrusion
  if (gf === "Extrusion") {
    if (cf === "Wire") {
      return [
        { slot: 1, kind: "select", labelEn: "Shape", labelFa: "شکل مقطع", options: EXTRUSION_SHAPE_OPTIONS, defaultValue: "Flat Wire" },
        { slot: 2, kind: "number", labelEn: "Diameter (mm)", labelFa: "قطر (mm)", defaultValue: "2", min: 0.1, max: 50, rangeHint: "0.1–50 mm" },
        { slot: 3, kind: "select", labelEn: "Delivery Form", labelFa: "حالت عرضه", options: COIL_LENGTH_OPTIONS, defaultValue: "Coil" },
      ];
    }
    return [
      { slot: 1, kind: "select", labelEn: "Shape", labelFa: "شکل مقطع", options: EXTRUSION_SHAPE_OPTIONS, defaultValue: "Wedge Wire" },
      { slot: 2, kind: "select", labelEn: "Type", labelFa: "تیپ", options: EXTRUSION_TYPE_OPTIONS, defaultValue: "50E" },
      { slot: 3, kind: "select", labelEn: "Delivery Form", labelFa: "حالت عرضه", options: COIL_LENGTH_OPTIONS, defaultValue: "Coil" },
    ];
  }

  // 8. Profile Form
  if (gf === "Profile Form") {
    const isAisc = cf === "AISC";
    return [
      { slot: 1, kind: "select", labelEn: "Type", labelFa: "نوع پروفیل", options: isAisc ? PROFILE_TYPE_AISC_OPTIONS : PROFILE_TYPE_STAHL_OPTIONS, defaultValue: isAisc ? "W-Shape" : "IPE" },
      { slot: 2, kind: "select", labelEn: "Size (mm)", labelFa: "سایز", options: PROFILE_SIZE_OPTIONS, defaultValue: isAisc ? "W44X335" : "80" },
      { slot: 3, kind: "number", labelEn: "Length (mm)", labelFa: "طول (mm)", defaultValue: "6000", min: 100, max: 12200, rangeHint: "100–12200 mm" },
    ];
  }

  // 9. Miscellaneous
  if (gf === "Miscellaneous") {
    if (cf === "Spray Nozzle") {
      return [
        { slot: 1, kind: "select", labelEn: "Size (inch)", labelFa: "سایز (inch)", options: NPS_OPTIONS, defaultValue: '1/8"' },
        { slot: 2, kind: "select", labelEn: "Shape", labelFa: "شکل پاشش", options: SPRAY_SHAPE_OPTIONS, defaultValue: "Full Cone" },
        { slot: 3, kind: "select", labelEn: "Angle (°)", labelFa: "زاویه پاشش (°)", options: SPRAY_ANGLE_OPTIONS, defaultValue: "15°" },
      ];
    }
    return [
      { slot: 1, kind: "select", labelEn: "Mesh Number 1", labelFa: "شماره مش ۱", options: MESH_NUMBER_OPTIONS, defaultValue: "0.875" },
      { slot: 2, kind: "select", labelEn: "Mesh Number 2", labelFa: "شماره مش ۲", options: MESH_NUMBER_OPTIONS, defaultValue: "0.875" },
      { slot: 3, kind: "select", labelEn: "Wire Dia.", labelFa: "قطر مفتول", options: MESH_DIA_OPTIONS, defaultValue: "φ 3.2" },
    ];
  }

  return [
    { slot: 1, kind: "number", labelEn: "Dim 1 (mm)", labelFa: "بعد اول (mm)", defaultValue: "10", min: 0.5, max: 122, rangeHint: "0.5–122 mm" },
    { slot: 2, kind: "number", labelEn: "Dim 2 (mm)", labelFa: "بعد دوم (mm)", defaultValue: "100", min: 1, max: 4880, rangeHint: "1–4880 mm" },
    { slot: 3, kind: "number", labelEn: "Dim 3 (mm)", labelFa: "بعد سوم (mm)", defaultValue: "1000", min: 1, max: 12200, rangeHint: "1–12200 mm" },
  ];
}
