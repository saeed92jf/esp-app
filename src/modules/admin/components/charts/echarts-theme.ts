export const ESP_CHART_PALETTE = {
  brandBlue: "#2563eb",
  brandBlueLight: "#3b82f6",
  sky: "#0284c7",
  cyan: "#0ea5e9",
  emerald: "#10b981",
  amber: "#f59e0b",
  rose: "#f43f5e",
  indigo: "#6366f1",
  slate: "#64748b",
} as const;

export const ESP_SERIES_COLORS = [
  ESP_CHART_PALETTE.brandBlue,
  ESP_CHART_PALETTE.emerald,
  ESP_CHART_PALETTE.sky,
  ESP_CHART_PALETTE.amber,
  ESP_CHART_PALETTE.indigo,
  ESP_CHART_PALETTE.rose,
  ESP_CHART_PALETTE.cyan,
  ESP_CHART_PALETTE.slate,
];

export interface EChartsThemeTokens {
  isDark: boolean;
  isRtl: boolean;
  fontFamily: string;
  textPrimary: string;
  textMuted: string;
  borderColor: string;
  splitLineColor: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  cardBg: string;
  emptyTrack: string;
}

export function getEChartsThemeTokens(
  isDark: boolean,
  isRtl: boolean
): EChartsThemeTokens {
  return {
    isDark,
    isRtl,
    fontFamily: isRtl
      ? "'Shabnam', 'Inter', system-ui, sans-serif"
      : "'Inter', 'Shabnam', system-ui, sans-serif",
    textPrimary: isDark ? "#f1f5f9" : "#0f172a",
    textMuted: isDark ? "#94a3b8" : "#64748b",
    borderColor: isDark ? "rgba(148, 163, 184, 0.2)" : "rgba(15, 23, 42, 0.12)",
    splitLineColor: isDark ? "rgba(148, 163, 184, 0.12)" : "rgba(15, 23, 42, 0.08)",
    tooltipBg: isDark ? "rgba(15, 23, 42, 0.96)" : "rgba(255, 255, 255, 0.98)",
    tooltipBorder: isDark ? "rgba(148, 163, 184, 0.25)" : "rgba(15, 23, 42, 0.12)",
    tooltipText: isDark ? "#f8fafc" : "#0f172a",
    cardBg: isDark ? "#0f172a" : "#ffffff",
    emptyTrack: isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)",
  };
}

const NUMBER_FORMATTERS = new Map<string, Intl.NumberFormat>();

export function formatChartNumber(value: number, isRtl: boolean, decimals = 0): string {
  const locale = isRtl ? "fa-IR" : "en-US";
  const key = `${locale}:${decimals}`;
  let formatter = NUMBER_FORMATTERS.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    NUMBER_FORMATTERS.set(key, formatter);
  }
  return formatter.format(value);
}
