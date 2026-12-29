/**
 * AutoCAD Color Index (ACI) palettes tuned separately for dark and light CAD viewports.
 */
const ACI_DARK: Record<number, string> = {
  1: "#f87171", // red
  2: "#facc15", // yellow
  3: "#4ade80", // green
  4: "#22d3ee", // cyan
  5: "#60a5fa", // blue
  6: "#e879f9", // magenta
  7: "#f1f5f9", // white
  8: "#94a3b8", // gray
  9: "#cbd5e1",
  82: "#4ade80",
  96: "#4ade80",
  140: "#38bdf8",
  251: "#94a3b8",
  252: "#cbd5e1",
  253: "#e2e8f0",
};

const ACI_LIGHT: Record<number, string> = {
  1: "#dc2626",
  2: "#a16207",
  3: "#15803d",
  4: "#0e7490",
  5: "#1d4ed8",
  6: "#a21caf",
  7: "#0f172a",
  8: "#64748b",
  9: "#475569",
  82: "#15803d",
  96: "#15803d",
  140: "#0284c7",
  251: "#64748b",
  252: "#475569",
  253: "#334155",
};

export function aciToHex(colorIndex: number | undefined, dark = true): string {
  const palette = dark ? ACI_DARK : ACI_LIGHT;
  if (colorIndex !== undefined && palette[colorIndex]) {
    return palette[colorIndex];
  }
  return dark ? "#e2e8f0" : "#0f172a";
}

export function cleanCadText(raw: string | undefined): string {
  if (!raw) return "";
  return String(raw)
    .replace(/\\P/g, " ")
    .replace(/\\S([^;^]*)\^([^;]*);/g, "$1/$2")
    .replace(/\\[A-Za-z][^;]*;/g, "")
    .replace(/%%[cC]/g, "Ø")
    .replace(/%%[dD]/g, "°")
    .replace(/%%[pP]/g, "±")
    .replace(/[{}]/g, "")
    .trim();
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

/**
 * Maps AutoCAD lineweight (hundredths of mm) + layer convention to crisp non-scaling pixel stroke width.
 */
export function resolveStrokeWidthPx(lineweight: number | undefined, layerName: string): number {
  const lw = typeof lineweight === "number" ? lineweight : -1;
  if (lw >= 50) return 1.8;
  if (lw >= 35) return 1.45;
  if (lw >= 25) return 1.15;
  if (lw > 0 && lw < 25) return 0.78;

  const l = (layerName || "").toLowerCase();
  if (
    l.includes("hatch") ||
    l.includes("center") ||
    l.includes("dim") ||
    l.includes("hidden") ||
    l.includes("defpoints")
  ) {
    return 0.72;
  }
  if (l.includes("title") || l.includes("cadre") || l.includes("border")) {
    return 1.1;
  }
  return 1.05;
}

export function resolveDashPattern(layerName: string, lineType?: string): number[] {
  const hint = `${layerName || ""} ${lineType || ""}`.toLowerCase();
  if (hint.includes("center")) return [10, 3, 2, 3];
  if (hint.includes("hidden") || hint.includes("dash")) return [5, 3];
  if (hint.includes("phantom")) return [12, 3, 2, 3, 2, 3];
  return [];
}
