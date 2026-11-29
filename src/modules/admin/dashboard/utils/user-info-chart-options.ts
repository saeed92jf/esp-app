import type { ChartContainerSize } from "../../components/charts/BaseEChart";
import type { EChartsOption } from "../../components/charts/echarts-registry";
import {
  ESP_CHART_PALETTE,
  ESP_SERIES_COLORS,
  formatChartNumber,
  getEChartsThemeTokens,
} from "../../components/charts/echarts-theme";
import type { ActivityHeatmapData } from "../../components/AdminActivities";

const DAYS_SHORT_FA = ["شنبه", "یک", "دو", "سه", "چهار", "پنج", "جمعه"];
const DAYS_SHORT_EN = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

export function buildUserPulseRadarOption(
  scores: {
    presencePct: number;
    taskPct: number;
    accessPct: number;
    profilePct: number;
    tenurePct: number;
  },
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const minDim = Math.min(size?.width || 320, size?.height || 220);
  const isCompact = minDim < 200;

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
    },
    radar: {
      radius: isCompact ? "58%" : "66%",
      center: ["50%", "53%"],
      indicator: [
        { name: isRtl ? "حضور" : "Presence", max: 100 },
        { name: isRtl ? "تسک‌ها" : "Tasks", max: 100 },
        { name: isRtl ? "دسترسی" : "Access", max: 100 },
        { name: isRtl ? "پروفایل" : "Profile", max: 100 },
        { name: isRtl ? "ثبات" : "Tenure", max: 100 },
      ],
      axisName: {
        color: t.textMuted,
        fontSize: isCompact ? 9 : 10,
        fontFamily: t.fontFamily,
      },
      splitArea: {
        areaStyle: {
          color: isDark
            ? ["rgba(37, 99, 235, 0.04)", "rgba(37, 99, 235, 0.08)"]
            : ["rgba(37, 99, 235, 0.03)", "rgba(37, 99, 235, 0.06)"],
        },
      },
      splitLine: { lineStyle: { color: t.splitLineColor } },
      axisLine: { lineStyle: { color: t.borderColor } },
    },
    series: [
      {
        type: "radar",
        data: [
          {
            value: [
              scores.presencePct,
              scores.taskPct,
              scores.accessPct,
              scores.profilePct,
              scores.tenurePct,
            ],
            name: isRtl ? "شاخص ۳۶۰ درجه" : "360° Pulse",
            symbol: "circle",
            symbolSize: isCompact ? 4 : 5,
            lineStyle: { width: 2, color: ESP_CHART_PALETTE.brandBlue },
            itemStyle: { color: ESP_CHART_PALETTE.brandBlue },
            areaStyle: {
              color: isDark ? "rgba(37, 99, 235, 0.32)" : "rgba(37, 99, 235, 0.22)",
            },
          },
        ],
      },
    ],
  };
}

export function buildUserDailyActivityBarOption(
  heatmap: ActivityHeatmapData | null,
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const isNarrow = (size?.width || 300) < 250;
  const dailyMinutes = [0, 0, 0, 0, 0, 0, 0];

  if (heatmap?.matrix) {
    for (const row of Object.values(heatmap.matrix)) {
      if (!row || typeof row !== "object") continue;
      const typedRow = row as Record<number, { isFuture?: boolean; minutes?: number } | undefined>;
      for (let d = 0; d < 7; d++) {
        const cell = typedRow[d];
        if (cell && !cell.isFuture && typeof cell.minutes === "number") {
          dailyMinutes[d] += cell.minutes;
        }
      }
    }
  }

  const dailyHours = dailyMinutes.map((m) => Number((m / 60).toFixed(1)));

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
      formatter: (params: unknown) => {
        const arr = Array.isArray(params) ? params : [params];
        const first = arr[0] as { name?: string; value?: number } | undefined;
        if (!first) return "";
        const val = Number(first.value || 0);
        return `<strong>${first.name}</strong>: ${formatChartNumber(val, isRtl, 1)} ${
          isRtl ? "ساعت" : "hrs"
        }`;
      },
    },
    grid: { top: 10, bottom: 16, left: 8, right: 8, containLabel: true },
    xAxis: {
      type: "category",
      data: isRtl ? DAYS_SHORT_FA : DAYS_SHORT_EN,
      axisLine: { lineStyle: { color: t.borderColor } },
      axisTick: { show: false },
      axisLabel: { color: t.textMuted, fontSize: isNarrow ? 9 : 10, hideOverlap: true },
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: t.splitLineColor, type: "dashed" } },
      axisLabel: {
        color: t.textMuted,
        fontSize: isNarrow ? 9 : 10,
        hideOverlap: true,
        formatter: (v: number) => `${formatChartNumber(v, isRtl, 1)}h`,
      },
    },
    series: [
      {
        name: isRtl ? "ساعات آنلاین" : "Online Hours",
        type: "bar",
        barMaxWidth: isNarrow ? 14 : 22,
        itemStyle: {
          color: ESP_CHART_PALETTE.brandBlue,
          borderRadius: [4, 4, 0, 0],
        },
        data: dailyHours,
      },
    ],
  };
}

export function buildUserTaskCompletionGaugeOption(
  doneCount: number,
  totalCount: number,
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const minDim = Math.min(size?.width || 160, size?.height || 140);
  const isTiny = minDim < 130;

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
          width: isTiny ? 7 : 10,
          roundCap: true,
          itemStyle: {
            color:
              pct >= 70
                ? ESP_CHART_PALETTE.emerald
                : pct >= 35
                ? ESP_CHART_PALETTE.brandBlue
                : ESP_CHART_PALETTE.amber,
          },
        },
        axisLine: {
          roundCap: true,
          lineStyle: { width: isTiny ? 7 : 10, color: [[1, t.emptyTrack]] },
        },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: {
          offsetCenter: [0, "28%"],
          fontSize: isTiny ? 8.5 : 10,
          color: t.textMuted,
          fontFamily: t.fontFamily,
        },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, "-6%"],
          fontSize: isTiny ? 15 : 19,
          fontWeight: "bold",
          fontFamily: t.fontFamily,
          color: t.textPrimary,
          formatter: (val: number) => `${formatChartNumber(val, isRtl)}%`,
        },
        data: [
          {
            value: pct,
            name: isRtl ? "تکمیل" : "Done",
          },
        ],
      },
    ],
  };
}

export function buildUserWorkFormatDonutOption(
  workingFormat: { office: number; factory: number; mission: number; leave: number } | undefined,
  isDark: boolean,
  isRtl: boolean,
  size?: ChartContainerSize
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const wf = workingFormat || { office: 25, factory: 25, mission: 25, leave: 25 };
  const isCompact = (size?.height || 180) < 165 || (size?.width || 240) < 220;

  const items = [
    { name: isRtl ? "دفتر مرکزی" : "Office", value: wf.office || 0 },
    { name: isRtl ? "کارخانه" : "Factory", value: wf.factory || 0 },
    { name: isRtl ? "ماموریت" : "Mission", value: wf.mission || 0 },
    { name: isRtl ? "مرخصی" : "Leave", value: wf.leave || 0 },
  ].filter((i) => i.value > 0);

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    color: ESP_SERIES_COLORS,
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
      formatter: "{b}: {c} ({d}%)",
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
        name: isRtl ? "فرمت حضور" : "Work Format",
        type: "pie",
        radius: isCompact ? ["44%", "70%"] : ["48%", "74%"],
        center: ["50%", "42%"],
        itemStyle: { borderRadius: 5, borderColor: t.cardBg, borderWidth: 2 },
        label: { show: false },
        data: items,
      },
    ],
  };
}

export function buildUserModuleCoverageOption(
  grantedCount: number,
  totalCount: number,
  isDark: boolean,
  isRtl: boolean
): EChartsOption {
  const t = getEChartsThemeTokens(isDark, isRtl);
  const restricted = Math.max(0, totalCount - grantedCount);

  return {
    backgroundColor: "transparent",
    textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
      formatter: "{b}: {c} ({d}%)",
    },
    series: [
      {
        type: "pie",
        radius: ["56%", "84%"],
        center: ["50%", "50%"],
        label: { show: false },
        itemStyle: { borderColor: t.cardBg, borderWidth: 1.5 },
        data: [
          {
            name: isRtl ? "مجاز" : "Granted",
            value: grantedCount,
            itemStyle: { color: ESP_CHART_PALETTE.brandBlue },
          },
          {
            name: isRtl ? "محدود" : "Restricted",
            value: restricted,
            itemStyle: { color: t.emptyTrack },
          },
        ].filter((d) => d.value > 0),
      },
    ],
  };
}
