import type { ChartContainerSize } from "./BaseEChart";
import type { EChartsOption } from "./echarts-registry";
import {
  ESP_CHART_PALETTE,
  ESP_SERIES_COLORS,
  formatChartNumber,
  getEChartsThemeTokens,
} from "./echarts-theme";
import type {
  CohortPoint,
  DeptMetric,
  LabelCountShare,
  LocationMetric,
} from "./executive-analytics";

export interface KpiRingSegment {
  name: string;
  value: number;
  color: string;
}

export function buildKpiRingOption(
  params: {
    centerText: string;
    centerSubText?: string;
    segments: KpiRingSegment[];
  },
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const minDim = Math.min(size?.width || 72, size?.height || 72);
  const fontSize = Math.max(10, Math.min(14, Math.round(minDim * 0.155)));
  const subFontSize = Math.max(8.5, Math.min(10.5, Math.round(minDim * 0.11)));

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily },
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      padding: [4, 8],
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 10 },
      formatter: (p: { name?: string; value?: unknown; percent?: number }) => {
        const val = formatChartNumber(Number(p.value || 0), isRtl);
        const pct = formatChartNumber(Number(p.percent || 0), isRtl, 1);
        return `${p.name || ""}: <b>${val}</b> (${pct}%)`;
      },
    },
    title: {
      text: params.centerText,
      subtext: params.centerSubText,
      left: "center",
      top: params.centerSubText ? "30%" : "center",
      itemGap: 1,
      textStyle: {
        fontSize,
        fontWeight: 700,
        color: t.textPrimary,
        fontFamily: t.fontFamily,
      },
      subtextStyle: {
        fontSize: subFontSize,
        color: t.textMuted,
        fontFamily: t.fontFamily,
      },
    },
    series: [
      {
        type: "pie",
        radius: minDim >= 76 ? ["75%", "93%"] : ["76%", "93%"],
        center: ["50%", "50%"],
        startAngle: 90,
        avoidLabelOverlap: false,
        padAngle: params.segments.filter((s) => s.value > 0).length > 1 ? 2 : 0,
        itemStyle: {
          borderRadius: 3,
        },
        label: { show: false },
        emphasis: {
          scale: true,
          scaleSize: 3,
        },
        data: params.segments.map((s) => ({
          name: s.name,
          value: s.value,
          itemStyle: { color: s.color },
        })),
      },
    ],
  };
}

export function buildKpiArcGaugeOption(
  params: {
    value: number;
    label: string;
    color: string;
    count: number;
    total: number;
  },
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const rounded = Number(Math.max(0, Math.min(100, params.value)).toFixed(1));
  const minDim = Math.min(size?.width || 80, size?.height || 76);
  const strokeWidth = Math.max(5, Math.min(8, Math.round(minDim * 0.08)));
  const detailFontSize = Math.max(10, Math.min(14, Math.round(minDim * 0.155)));

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily },
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      padding: [4, 8],
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 10 },
      formatter: () => {
        const cnt = formatChartNumber(params.count, isRtl);
        const tot = formatChartNumber(params.total, isRtl);
        const pct = formatChartNumber(rounded, isRtl, 1);
        return `${params.label}: <b>${cnt}</b> / ${tot} (${pct}%)`;
      },
    },
    series: [
      {
        type: "gauge",
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: 100,
        radius: "96%",
        center: ["50%", "58%"],
        progress: {
          show: true,
          width: strokeWidth,
          roundCap: true,
          itemStyle: { color: params.color },
        },
        axisLine: {
          roundCap: true,
          lineStyle: { width: strokeWidth, color: [[1, t.emptyTrack]] },
        },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: { show: false },
        animationDuration: 260,
        animationDurationUpdate: 160,
        detail: {
          valueAnimation: false,
          offsetCenter: [0, "6%"],
          fontSize: detailFontSize,
          fontWeight: 700,
          fontFamily: t.fontFamily,
          color: t.textPrimary,
          formatter: (val: number) => `${formatChartNumber(val, isRtl, 1)}%`,
        },
        data: [{ value: rounded, name: params.label }],
      },
    ],
  };
}

export function buildDepartmentComparisonOption(
  depts: DeptMetric[],
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const w = size?.width || 600;
  const h = size?.height || 260;
  const isNarrow = w < 440;
  const isShort = h < 210;
  const maxItems = isNarrow ? 6 : 10;
  const topDepts = depts.slice(0, maxItems);
  const maxLabelLen = isNarrow ? 11 : 16;

  const categories = topDepts.map((d) => {
    const raw = isRtl ? d.nameFa : d.nameEn;
    return raw.length > maxLabelLen ? `${raw.slice(0, maxLabelLen - 1)}…` : raw;
  });

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      extraCssText: isRtl ? "direction: rtl; text-align: right;" : "direction: ltr; text-align: left;",
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
    },
    legend: {
      type: "scroll",
      top: 0,
      textStyle: { color: t.textMuted, fontFamily: t.fontFamily, fontSize: isNarrow ? 10 : 11 },
      itemWidth: 10,
      itemHeight: 10,
    },
    grid: {
      top: isShort ? 26 : 32,
      bottom: isShort ? 22 : 30,
      left: 8,
      right: 8,
      containLabel: true,
    },
    xAxis: {
      type: "category",
      inverse: isRtl,
      data: categories,
      axisLine: { lineStyle: { color: t.borderColor } },
      axisTick: { show: false },
      axisLabel: {
        color: t.textMuted,
        fontSize: isNarrow ? 9 : 10,
        interval: "auto",
        hideOverlap: true,
        rotate: isNarrow ? 25 : 15,
      },
    },
    yAxis: [
      {
        type: "value",
        position: isRtl ? "right" : "left",
        name: isNarrow || isShort ? "" : isRtl ? "نفرات" : "Headcount",
        nameTextStyle: { color: t.textMuted, fontSize: 10 },
        splitLine: { lineStyle: { color: t.splitLineColor, type: "dashed" } },
        axisLabel: {
          color: t.textMuted,
          fontSize: isNarrow ? 9 : 10,
          formatter: (val: number) => formatChartNumber(val, isRtl),
        },
      },
      {
        type: "value",
        position: isRtl ? "left" : "right",
        name: isNarrow || isShort ? "" : isRtl ? "ماندگاری ٪" : "Retention %",
        min: 0,
        max: 100,
        nameTextStyle: { color: t.textMuted, fontSize: 10 },
        splitLine: { show: false },
        axisLabel: {
          color: t.textMuted,
          fontSize: isNarrow ? 9 : 10,
          formatter: (val: number) => `${formatChartNumber(val, isRtl)}%`,
        },
      },
    ],
    series: [
      {
        name: isRtl ? "شاغل فعال" : "Active",
        type: "bar",
        stack: "headcount",
        barMaxWidth: isNarrow ? 18 : 26,
        itemStyle: { color: ESP_CHART_PALETTE.brandBlue },
        data: topDepts.map((d) => d.active),
      },
      {
        name: isRtl ? "قطع همکاری" : "Separated",
        type: "bar",
        stack: "headcount",
        barMaxWidth: isNarrow ? 18 : 26,
        itemStyle: { color: ESP_CHART_PALETTE.rose, borderRadius: [4, 4, 0, 0] },
        data: topDepts.map((d) => d.inactive),
      },
      {
        name: isRtl ? "نرخ ماندگاری (%)" : "Retention (%)",
        type: "line",
        yAxisIndex: 1,
        smooth: true,
        symbol: "circle",
        symbolSize: isNarrow ? 5 : 7,
        lineStyle: { width: 2, color: ESP_CHART_PALETTE.emerald },
        itemStyle: { color: ESP_CHART_PALETTE.emerald, borderWidth: 1.5, borderColor: t.cardBg },
        data: topDepts.map((d) => Number(d.retentionRate.toFixed(1))),
      },
    ],
  };
}

export function buildRetentionGaugeOption(
  retentionRate: number,
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const rounded = Number(retentionRate.toFixed(1));
  const minDim = Math.min(size?.width || 280, size?.height || 180);
  const isTiny = minDim < 165;

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily },
    series: [
      {
        type: "gauge",
        startAngle: 205,
        endAngle: -25,
        min: 0,
        max: 100,
        radius: "90%",
        center: ["50%", "60%"],
        progress: {
          show: true,
          width: isTiny ? 6 : 9,
          roundCap: true,
          itemStyle: {
            color:
              rounded >= 50
                ? ESP_CHART_PALETTE.emerald
                : rounded >= 35
                ? ESP_CHART_PALETTE.brandBlue
                : ESP_CHART_PALETTE.amber,
          },
        },
        axisLine: {
          roundCap: true,
          lineStyle: { width: isTiny ? 6 : 9, color: [[1, t.emptyTrack]] },
        },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: {
          offsetCenter: [0, "26%"],
          fontSize: isTiny ? 9 : 11,
          color: t.textMuted,
          fontFamily: t.fontFamily,
        },
        animationDuration: 260,
        animationDurationUpdate: 160,
        detail: {
          valueAnimation: false,
          offsetCenter: [0, "-6%"],
          fontSize: isTiny ? 14 : 19,
          fontWeight: "bold",
          fontFamily: t.fontFamily,
          color: t.textPrimary,
          formatter: (val: number) => `${formatChartNumber(val, isRtl, 1)}%`,
        },
        data: [
          {
            value: rounded,
            name: isRtl ? "نرخ ماندگاری کل" : "Overall Retention",
          },
        ],
      },
    ],
  };
}

const DEGREE_TIER_STYLES = [
  { start: "#7c3aed", end: "#a78bfa", glow: "rgba(139, 92, 246, 0.45)" }, // Master & PhD
  { start: "#1d4ed8", end: "#60a5fa", glow: "rgba(37, 99, 235, 0.45)" },  // Bachelor
  { start: "#0284c7", end: "#38bdf8", glow: "rgba(14, 165, 233, 0.45)" }, // Associate
  { start: "#059669", end: "#34d399", glow: "rgba(16, 185, 129, 0.45)" }, // Diploma
  { start: "#d97706", end: "#fbbf24", glow: "rgba(245, 158, 11, 0.45)" }, // Below Diploma
];

function formatCompactDegreeAxisLabel(rawLabel: string, isRtl: boolean, isNarrow: boolean): string {
  if (isRtl) {
    if (rawLabel.includes("ارشد")) return "ارشد و دکتری";
    if (rawLabel.includes("کارشناسی")) return "کارشناسی";
    if (rawLabel.includes("کاردانی")) return "کاردانی";
    if (rawLabel.includes("زیر دیپلم")) return "زیر دیپلم";
    if (rawLabel.includes("دیپلم")) return "دیپلم";
  }
  const stripped = rawLabel.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
  return isNarrow && stripped.length > 14 ? `${stripped.slice(0, 13)}…` : stripped;
}

export function buildDegreeBarOption(
  degreeData: LabelCountShare[],
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const ordered = [...degreeData].reverse();
  const orderedStyles = [...DEGREE_TIER_STYLES].slice(0, ordered.length).reverse();
  const isNarrow = (size?.width || 360) < 300;
  const trackColor = isDark ? "rgba(148, 163, 184, 0.11)" : "rgba(15, 23, 42, 0.055)";
  const valueGutter = isNarrow ? 64 : 82;

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      extraCssText: isRtl ? "direction: rtl; text-align: right;" : "direction: ltr; text-align: left;",
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
      formatter: (params: unknown) => {
        const list = Array.isArray(params) ? params : [params];
        const first = list[0] as { dataIndex?: number } | undefined;
        const idx = typeof first?.dataIndex === "number" ? first.dataIndex : -1;
        const item = ordered[idx];
        if (!item) return "";
        const label = isRtl ? item.labelFa : item.labelEn;
        const cnt = formatChartNumber(item.count, isRtl);
        const pct = formatChartNumber(item.share, isRtl, 1);
        return `<div style="font-weight:700;margin-bottom:2px;">${label}</div><div>${isRtl ? "تعداد" : "Count"}: <b>${cnt}</b> (${pct}%)</div>`;
      },
    },
    grid: {
      top: 10,
      bottom: 8,
      left: isRtl ? valueGutter : 10,
      right: isRtl ? 10 : valueGutter,
      containLabel: true,
    },
    xAxis: {
      type: "value",
      inverse: isRtl,
      min: 0,
      minInterval: 1,
      max: (val: { max: number }) => Math.max(1, Math.ceil(val.max * 1.05)),
      splitLine: { lineStyle: { color: t.splitLineColor, type: "dashed" } },
      axisLabel: {
        color: t.textMuted,
        fontSize: isNarrow ? 9 : 10,
        hideOverlap: true,
        formatter: (val: number) => formatChartNumber(val, isRtl),
      },
    },
    yAxis: {
      type: "category",
      position: isRtl ? "right" : "left",
      data: ordered.map((d) =>
        formatCompactDegreeAxisLabel(isRtl ? d.labelFa : d.labelEn, isRtl, isNarrow)
      ),
      axisLine: { lineStyle: { color: t.borderColor } },
      axisTick: { show: false },
      axisLabel: {
        color: t.textPrimary,
        fontSize: isNarrow ? 10 : 11,
        fontWeight: 600,
        margin: 10,
      },
    },
    series: [
      {
        name: isRtl ? "تعداد شاغلین" : "Active Staff",
        type: "bar",
        barMaxWidth: 16,
        showBackground: true,
        backgroundStyle: {
          color: trackColor,
          borderRadius: 999,
        },
        label: {
          show: true,
          position: isRtl ? "left" : "right",
          distance: 10,
          color: t.textPrimary,
          fontSize: isNarrow ? 9.5 : 10.5,
          fontWeight: 600,
          formatter: (params: { dataIndex?: number }) => {
            const item = typeof params.dataIndex === "number" ? ordered[params.dataIndex] : undefined;
            if (!item) return "";
            const cnt = formatChartNumber(item.count, isRtl);
            const pct = formatChartNumber(item.share, isRtl, 1);
            return `${cnt} (${pct}%)`;
          },
        },
        data: ordered.map((d, idx) => {
          const st = orderedStyles[idx] || DEGREE_TIER_STYLES[1];
          const hasValue = d.count > 0;
          return {
            value: d.count,
            itemStyle: {
              borderRadius: hasValue
                ? isRtl
                  ? [999, 4, 4, 999]
                  : [4, 999, 999, 4]
                : 0,
              color: {
                type: "linear",
                x: isRtl ? 1 : 0,
                y: 0,
                x2: isRtl ? 0 : 1,
                y2: 0,
                colorStops: [
                  { offset: 0, color: st.start },
                  { offset: 1, color: st.end },
                ],
              },
            },
          };
        }),
      },
      {
        name: "cap",
        type: "scatter",
        silent: true,
        symbolSize: isNarrow ? 10 : 12,
        z: 5,
        data: ordered.map((d, idx) => {
          const st = orderedStyles[idx] || DEGREE_TIER_STYLES[1];
          return {
            value: d.count,
            symbolSize: d.count > 0 ? (isNarrow ? 10 : 12) : 0,
            itemStyle: {
              color: st.end,
              borderColor: t.cardBg,
              borderWidth: 2,
              shadowBlur: 6,
              shadowColor: st.glow,
            },
          };
        }),
      },
    ],
  };
}

export function buildContractDonutOption(
  contractData: LabelCountShare[],
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const isCompact = (size?.height || 220) < 190 || (size?.width || 300) < 250;

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    color: ESP_SERIES_COLORS,
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      extraCssText: isRtl ? "direction: rtl; text-align: right;" : "direction: ltr; text-align: left;",
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
      formatter: (p: { name?: string; value?: unknown; percent?: number }) => {
        const val = formatChartNumber(Number(p.value || 0), isRtl);
        const pct = formatChartNumber(Number(p.percent || 0), isRtl, 1);
        return `${p.name || ""}: <b>${val}</b> (${pct}%)`;
      },
    },
    legend: {
      type: "scroll",
      bottom: 0,
      textStyle: { color: t.textMuted, fontFamily: t.fontFamily, fontSize: isCompact ? 9 : 10 },
      itemWidth: 9,
      itemHeight: 9,
    },
    series: [
      {
        name: isRtl ? "نوع قرارداد" : "Contract Type",
        type: "pie",
        radius: isCompact ? ["54%", "73%"] : ["57%", "76%"],
        center: ["50%", "42%"],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 5,
          borderColor: t.cardBg,
          borderWidth: 2,
        },
        label: { show: false },
        data: contractData.map((c) => ({
          name: isRtl ? c.labelFa : c.labelEn,
          value: c.count,
        })),
      },
    ],
  };
}

export function buildCampusBarOption(
  locationData: LocationMetric[],
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const isNarrow = (size?.width || 300) < 260;

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      extraCssText: isRtl ? "direction: rtl; text-align: right;" : "direction: ltr; text-align: left;",
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
    },
    legend: {
      type: "scroll",
      top: 0,
      textStyle: { color: t.textMuted, fontFamily: t.fontFamily, fontSize: isNarrow ? 9 : 10 },
      itemWidth: 9,
      itemHeight: 9,
    },
    grid: {
      top: 26,
      bottom: 10,
      left: 8,
      right: 8,
      containLabel: true,
    },
    xAxis: {
      type: "category",
      inverse: isRtl,
      data: locationData.map((l) => {
        const lbl = isRtl ? l.nameFa : l.nameEn;
        return isNarrow && lbl.length > 14 ? `${lbl.slice(0, 12)}…` : lbl;
      }),
      axisLine: { lineStyle: { color: t.borderColor } },
      axisTick: { show: false },
      axisLabel: { color: t.textPrimary, fontSize: isNarrow ? 9 : 10, hideOverlap: true },
    },
    yAxis: {
      type: "value",
      position: isRtl ? "right" : "left",
      splitLine: { lineStyle: { color: t.splitLineColor, type: "dashed" } },
      axisLabel: {
        color: t.textMuted,
        fontSize: isNarrow ? 9 : 10,
        hideOverlap: true,
        formatter: (val: number) => formatChartNumber(val, isRtl),
      },
    },
    series: [
      {
        name: isRtl ? "شاغل فعال" : "Active",
        type: "bar",
        barMaxWidth: 22,
        itemStyle: { color: ESP_CHART_PALETTE.brandBlue, borderRadius: [4, 4, 0, 0] },
        data: locationData.map((l) => l.active),
      },
      {
        name: isRtl ? "قطع همکاری" : "Separated",
        type: "bar",
        barMaxWidth: 22,
        itemStyle: { color: ESP_CHART_PALETTE.rose, borderRadius: [4, 4, 0, 0] },
        data: locationData.map((l) => l.inactive),
      },
    ],
  };
}

export function buildCohortTrendOption(
  cohortTrend: CohortPoint[],
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const isNarrow = (size?.width || 300) < 260;

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "axis",
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      extraCssText: isRtl ? "direction: rtl; text-align: right;" : "direction: ltr; text-align: left;",
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
    },
    legend: {
      type: "scroll",
      top: 0,
      textStyle: { color: t.textMuted, fontFamily: t.fontFamily, fontSize: isNarrow ? 9 : 10 },
      itemWidth: 9,
      itemHeight: 9,
    },
    grid: {
      top: 26,
      bottom: 12,
      left: 8,
      right: 12,
      containLabel: true,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: cohortTrend.map((c) => c.label),
      axisLine: { lineStyle: { color: t.borderColor } },
      axisLabel: { color: t.textMuted, fontSize: isNarrow ? 9 : 10, hideOverlap: true },
    },
    yAxis: {
      type: "value",
      position: isRtl ? "right" : "left",
      splitLine: { lineStyle: { color: t.splitLineColor, type: "dashed" } },
      axisLabel: {
        color: t.textMuted,
        fontSize: isNarrow ? 9 : 10,
        hideOverlap: true,
        formatter: (val: number) => formatChartNumber(val, isRtl),
      },
    },
    series: [
      {
        name: isRtl ? "همکاران فعال" : "Active Cohort",
        type: "line",
        smooth: true,
        symbol: "circle",
        symbolSize: 5,
        lineStyle: { width: 2, color: ESP_CHART_PALETTE.brandBlue },
        itemStyle: { color: ESP_CHART_PALETTE.brandBlue },
        areaStyle: {
          color: isDark ? "rgba(37, 99, 235, 0.22)" : "rgba(37, 99, 235, 0.14)",
        },
        data: cohortTrend.map((c) => c.active),
      },
      {
        name: isRtl ? "سوابق قطع همکاری" : "Separated Cohort",
        type: "line",
        smooth: true,
        symbol: "circle",
        symbolSize: 4,
        lineStyle: { width: 1.8, color: ESP_CHART_PALETTE.rose, type: "dashed" },
        itemStyle: { color: ESP_CHART_PALETTE.rose },
        data: cohortTrend.map((c) => c.inactive),
      },
    ],
  };
}
