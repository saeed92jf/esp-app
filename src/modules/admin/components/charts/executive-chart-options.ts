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

export function buildDepartmentComparisonOption(
  depts: DeptMetric[],
  isDark: boolean,
  isRtl: boolean
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const topDepts = depts.slice(0, 10);
  const categories = topDepts.map((d) => {
    const raw = isRtl ? d.nameFa : d.nameEn;
    return raw.length > 20 ? `${raw.slice(0, 18)}…` : raw;
  });

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 12 },
    },
    legend: {
      top: 0,
      textStyle: { color: t.textMuted, fontFamily: t.fontFamily, fontSize: 11 },
      itemWidth: 10,
      itemHeight: 10,
    },
    grid: {
      top: 34,
      bottom: 48,
      left: isRtl ? 46 : 42,
      right: isRtl ? 42 : 46,
      containLabel: true,
    },
    xAxis: {
      type: "category",
      data: categories,
      axisLine: { lineStyle: { color: t.borderColor } },
      axisTick: { show: false },
      axisLabel: {
        color: t.textMuted,
        fontSize: 10,
        interval: 0,
        rotate: 22,
      },
    },
    yAxis: [
      {
        type: "value",
        name: isRtl ? "نفرات" : "Headcount",
        nameTextStyle: { color: t.textMuted, fontSize: 10 },
        splitLine: { lineStyle: { color: t.splitLineColor, type: "dashed" } },
        axisLabel: {
          color: t.textMuted,
          fontSize: 10,
          formatter: (val: number) => formatChartNumber(val, isRtl),
        },
      },
      {
        type: "value",
        name: isRtl ? "ماندگاری ٪" : "Retention %",
        min: 0,
        max: 100,
        nameTextStyle: { color: t.textMuted, fontSize: 10 },
        splitLine: { show: false },
        axisLabel: {
          color: t.textMuted,
          fontSize: 10,
          formatter: (val: number) => `${formatChartNumber(val, isRtl)}%`,
        },
      },
    ],
    series: [
      {
        name: isRtl ? "شاغل فعال" : "Active",
        type: "bar",
        stack: "headcount",
        barMaxWidth: 26,
        itemStyle: { color: ESP_CHART_PALETTE.brandBlue, borderRadius: [0, 0, 0, 0] },
        data: topDepts.map((d) => d.active),
      },
      {
        name: isRtl ? "قطع همکاری" : "Separated",
        type: "bar",
        stack: "headcount",
        barMaxWidth: 26,
        itemStyle: { color: ESP_CHART_PALETTE.rose, borderRadius: [4, 4, 0, 0] },
        data: topDepts.map((d) => d.inactive),
      },
      {
        name: isRtl ? "نرخ ماندگاری (%)" : "Retention (%)",
        type: "line",
        yAxisIndex: 1,
        smooth: true,
        symbol: "circle",
        symbolSize: 7,
        lineStyle: { width: 2.5, color: ESP_CHART_PALETTE.emerald },
        itemStyle: { color: ESP_CHART_PALETTE.emerald, borderWidth: 2, borderColor: t.cardBg },
        data: topDepts.map((d) => Number(d.retentionRate.toFixed(1))),
      },
    ],
  };
}

export function buildRetentionGaugeOption(
  retentionRate: number,
  isDark: boolean,
  isRtl: boolean
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const rounded = Number(retentionRate.toFixed(1));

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
        radius: "92%",
        center: ["50%", "60%"],
        progress: {
          show: true,
          width: 14,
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
          lineStyle: { width: 14, color: [[1, t.emptyTrack]] },
        },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: {
          offsetCenter: [0, "24%"],
          fontSize: 11,
          color: t.textMuted,
          fontFamily: t.fontFamily,
        },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, "-6%"],
          fontSize: 24,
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

export function buildDegreeBarOption(
  degreeData: LabelCountShare[],
  isDark: boolean,
  isRtl: boolean
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const ordered = [...degreeData].reverse();

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 12 },
    },
    grid: {
      top: 10,
      bottom: 18,
      left: 12,
      right: 28,
      containLabel: true,
    },
    xAxis: {
      type: "value",
      splitLine: { lineStyle: { color: t.splitLineColor, type: "dashed" } },
      axisLabel: {
        color: t.textMuted,
        fontSize: 10,
        formatter: (val: number) => formatChartNumber(val, isRtl),
      },
    },
    yAxis: {
      type: "category",
      data: ordered.map((d) => (isRtl ? d.labelFa : d.labelEn)),
      axisLine: { lineStyle: { color: t.borderColor } },
      axisTick: { show: false },
      axisLabel: { color: t.textPrimary, fontSize: 11 },
    },
    series: [
      {
        name: isRtl ? "تعداد شاغلین" : "Active Staff",
        type: "bar",
        barMaxWidth: 18,
        itemStyle: {
          borderRadius: isRtl ? [6, 0, 0, 6] : [0, 6, 6, 0],
          color: ESP_CHART_PALETTE.brandBlue,
        },
        label: {
          show: true,
          position: isRtl ? "left" : "right",
          color: t.textMuted,
          fontSize: 10,
          formatter: (params: { value?: unknown }) =>
            formatChartNumber(Number(params.value || 0), isRtl),
        },
        data: ordered.map((d) => d.count),
      },
    ],
  };
}

export function buildContractDonutOption(
  contractData: LabelCountShare[],
  isDark: boolean,
  isRtl: boolean
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    color: ESP_SERIES_COLORS,
    tooltip: {
      trigger: "item",
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 12 },
      formatter: "{b}: {c} ({d}%)",
    },
    legend: {
      bottom: 0,
      textStyle: { color: t.textMuted, fontFamily: t.fontFamily, fontSize: 10 },
      itemWidth: 10,
      itemHeight: 10,
    },
    series: [
      {
        name: isRtl ? "نوع قرارداد" : "Contract Type",
        type: "pie",
        radius: ["50%", "76%"],
        center: ["50%", "44%"],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 6,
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
  isRtl: boolean
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 12 },
    },
    legend: {
      top: 0,
      textStyle: { color: t.textMuted, fontFamily: t.fontFamily, fontSize: 10 },
      itemWidth: 10,
      itemHeight: 10,
    },
    grid: {
      top: 30,
      bottom: 18,
      left: 12,
      right: 12,
      containLabel: true,
    },
    xAxis: {
      type: "category",
      data: locationData.map((l) => (isRtl ? l.nameFa : l.nameEn)),
      axisLine: { lineStyle: { color: t.borderColor } },
      axisTick: { show: false },
      axisLabel: { color: t.textPrimary, fontSize: 10 },
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: t.splitLineColor, type: "dashed" } },
      axisLabel: {
        color: t.textMuted,
        fontSize: 10,
        formatter: (val: number) => formatChartNumber(val, isRtl),
      },
    },
    series: [
      {
        name: isRtl ? "شاغل فعال" : "Active",
        type: "bar",
        barMaxWidth: 24,
        itemStyle: { color: ESP_CHART_PALETTE.brandBlue, borderRadius: [4, 4, 0, 0] },
        data: locationData.map((l) => l.active),
      },
      {
        name: isRtl ? "قطع همکاری" : "Separated",
        type: "bar",
        barMaxWidth: 24,
        itemStyle: { color: ESP_CHART_PALETTE.rose, borderRadius: [4, 4, 0, 0] },
        data: locationData.map((l) => l.inactive),
      },
    ],
  };
}

export function buildCohortTrendOption(
  cohortTrend: CohortPoint[],
  isDark: boolean,
  isRtl: boolean
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "axis",
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 12 },
    },
    legend: {
      top: 0,
      textStyle: { color: t.textMuted, fontFamily: t.fontFamily, fontSize: 10 },
      itemWidth: 10,
      itemHeight: 10,
    },
    grid: {
      top: 30,
      bottom: 20,
      left: 12,
      right: 16,
      containLabel: true,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: cohortTrend.map((c) => c.label),
      axisLine: { lineStyle: { color: t.borderColor } },
      axisLabel: { color: t.textMuted, fontSize: 10 },
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: t.splitLineColor, type: "dashed" } },
      axisLabel: {
        color: t.textMuted,
        fontSize: 10,
        formatter: (val: number) => formatChartNumber(val, isRtl),
      },
    },
    series: [
      {
        name: isRtl ? "همکاران فعال" : "Active Cohort",
        type: "line",
        smooth: true,
        symbol: "circle",
        symbolSize: 6,
        lineStyle: { width: 2.5, color: ESP_CHART_PALETTE.brandBlue },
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
        symbolSize: 5,
        lineStyle: { width: 2, color: ESP_CHART_PALETTE.rose, type: "dashed" },
        itemStyle: { color: ESP_CHART_PALETTE.rose },
        data: cohortTrend.map((c) => c.inactive),
      },
    ],
  };
}
