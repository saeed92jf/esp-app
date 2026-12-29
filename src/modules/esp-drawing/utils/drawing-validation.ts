import type { DrawingFileFormat } from "../types";

export const MAX_DRAWING_FILE_BYTES = 80 * 1024 * 1024; // 80 MB hard safety guard

const DWG_VERSIONS: Record<string, string> = {
  AC1009: "AutoCAD R11/R12",
  AC1012: "AutoCAD R13",
  AC1014: "AutoCAD R14",
  AC1015: "AutoCAD 2000",
  AC1018: "AutoCAD 2004",
  AC1021: "AutoCAD 2007",
  AC1024: "AutoCAD 2010",
  AC1027: "AutoCAD 2013",
  AC1032: "AutoCAD 2018+",
};

export interface ValidationResult {
  valid: boolean;
  format?: DrawingFileFormat;
  errorEn?: string;
  errorFa?: string;
}

export function detectFormatFromName(fileName: string): DrawingFileFormat | null {
  const clean = (fileName || "").split("?")[0].trim().toLowerCase();
  if (clean.endsWith(".dwg")) return "dwg";
  if (clean.endsWith(".dxf")) return "dxf";
  return null;
}

export function sanitizeFileName(raw: string): string {
  return String(raw || "drawing")
    .replace(/[<>"'/\\|?*\x00-\x1f]/g, "_")
    .trim()
    .slice(0, 180);
}

export function validateDrawingFile(fileName: string, byteLength: number): ValidationResult {
  const format = detectFormatFromName(fileName);
  if (!format) {
    return {
      valid: false,
      errorEn: "Unsupported format. Only .dwg and .dxf files are supported.",
      errorFa: "فرمت فایل پشتیبانی نمی‌شود. فقط فایل‌های .dwg و .dxf مجاز هستند.",
    };
  }

  if (byteLength <= 0) {
    return {
      valid: false,
      errorEn: "The drawing file is empty.",
      errorFa: "فایل نقشه خالی است.",
    };
  }

  if (byteLength > MAX_DRAWING_FILE_BYTES) {
    return {
      valid: false,
      errorEn: "File exceeds the 80 MB local safety limit.",
      errorFa: "حجم فایل از حد مجاز ۸۰ مگابایت بیشتر است.",
    };
  }

  return { valid: true, format };
}

export function detectDwgVersion(buf: ArrayBuffer): { code: string; label: string } | null {
  if (buf.byteLength < 6) return null;
  const bytes = new Uint8Array(buf, 0, 6);
  const code = String.fromCharCode(...bytes);
  if (!code.startsWith("AC10")) return null;
  return {
    code,
    label: DWG_VERSIONS[code] || `AutoCAD (${code})`,
  };
}
