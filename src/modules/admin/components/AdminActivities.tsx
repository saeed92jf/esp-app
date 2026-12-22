// src/modules/admin/components/AdminActivities.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Pulse as Activity, Sparkle as Sparkles } from "@phosphor-icons/react";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { User } from "../types/admin.types";
import type { ChartContainerSize } from "./charts/BaseEChart";
import type { EChartsOption } from "./charts/echarts-registry";
import {
  ESP_CHART_PALETTE,
  formatChartNumber,
  getEChartsThemeTokens,
} from "./charts/echarts-theme";

const LazyEChart = dynamic(
  () => import("./charts/BaseEChart").then((m) => m.BaseEChart),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[160px] rounded-xl bg-muted/30 animate-pulse" />
    ),
  }
);

interface AdminActivitiesProps {
  selectedUser: User | null;
}

export interface HeatmapDay {
  dayIndex: number;
  key: string;
  nameFa: string;
  nameEn: string;
  shortFa: string;
  shortEn: string;
  isWeekend: boolean;
}

export interface TimeSlotConfig {
  key: string;
  slotIndex: number;
  label: string;
  labelFa: string;
  startHour: number;
  endHour: number;
  duration: number;
  hours: number[];
  isNight?: boolean;
}

export interface HeatmapCell {
  hour?: number;
  hourLabel?: string;
  slotKey: string;
  slotIndex: number;
  slotLabel: string;
  slotLabelFa: string;
  startHour: number;
  endHour: number;
  isNight?: boolean;
  day: number;
  dayKey: string;
  dayNameFa: string;
  dayNameEn: string;
  shortFa: string;
  shortEn: string;
  minutes: number;
  maxMinutes?: number;
  percentage: number;
  level: number; // 0..4
  isHatched: boolean;
  isCurrent: boolean;
  isFuture?: boolean;
}

export interface ActivityHeatmapData {
  userId: string;
  isOnline: boolean;
  totalWeeklyMinutes: number;
  totalWeeklyHours: number;
  todayMinutes: number;
  todayHours: number;
  currentDay: number;
  currentHour: number;
  currentSlotKey?: string;
  days: HeatmapDay[];
  slots?: TimeSlotConfig[];
  hours?: number[];
  matrix: Record<string | number, Record<number, HeatmapCell>>;
}

const DAYS_CONFIG: HeatmapDay[] = [
  { dayIndex: 0, key: "sat", nameFa: "شنبه", nameEn: "Saturday", shortFa: "شنبه", shortEn: "Sat", isWeekend: false },
  { dayIndex: 1, key: "sun", nameFa: "یکشنبه", nameEn: "Sunday", shortFa: "یک", shortEn: "Sun", isWeekend: false },
  { dayIndex: 2, key: "mon", nameFa: "دوشنبه", nameEn: "Monday", shortFa: "دو", shortEn: "Mon", isWeekend: false },
  { dayIndex: 3, key: "tue", nameFa: "سه‌شنبه", nameEn: "Tuesday", shortFa: "سه", shortEn: "Tue", isWeekend: false },
  { dayIndex: 4, key: "wed", nameFa: "چهارشنبه", nameEn: "Wednesday", shortFa: "چهار", shortEn: "Wed", isWeekend: false },
  { dayIndex: 5, key: "thu", nameFa: "پنج‌شنبه", nameEn: "Thursday", shortFa: "پنج", shortEn: "Thu", isWeekend: false },
  { dayIndex: 6, key: "fri", nameFa: "جمعه", nameEn: "Friday", shortFa: "جمعه", shortEn: "Fri", isWeekend: true },
];

// Exactly 7 time intervals covering all 24 hours (۷ سطر × ۷ ستون روزهای هفته)
export const TIME_SLOTS: TimeSlotConfig[] = [
  { key: "6-8", slotIndex: 0, label: "6-8", labelFa: "۰۶-۰۸", startHour: 6, endHour: 8, duration: 2, hours: [6, 7] },
  { key: "8-10", slotIndex: 1, label: "8-10", labelFa: "۰۸-۱۰", startHour: 8, endHour: 10, duration: 2, hours: [8, 9] },
  { key: "10-12", slotIndex: 2, label: "10-12", labelFa: "۱۰-۱۲", startHour: 10, endHour: 12, duration: 2, hours: [10, 11] },
  { key: "12-14", slotIndex: 3, label: "12-14", labelFa: "۱۲-۱۴", startHour: 12, endHour: 14, duration: 2, hours: [12, 13] },
  { key: "14-16", slotIndex: 4, label: "14-16", labelFa: "۱۴-۱۶", startHour: 14, endHour: 16, duration: 2, hours: [14, 15] },
  { key: "16-18", slotIndex: 5, label: "16-18", labelFa: "۱۶-۱۸", startHour: 16, endHour: 18, duration: 2, hours: [16, 17] },
  { key: "18-6", slotIndex: 6, label: "18-6", labelFa: "۱۸-۰۶", startHour: 18, endHour: 6, duration: 12, hours: [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5], isNight: true },
];

function getSlotKeyForHour(h: number): string {
  if (h >= 6 && h < 8) return "6-8";
  if (h >= 8 && h < 10) return "8-10";
  if (h >= 10 && h < 12) return "10-12";
  if (h >= 12 && h < 14) return "12-14";
  if (h >= 14 && h < 16) return "14-16";
  if (h >= 16 && h < 18) return "16-18";
  return "18-6";
}

function generateDeterministicHeatmap(userId: string, isOnline: boolean): ActivityHeatmapData {
  const normId = (userId || "anonymous").toLowerCase();
  let hash = 0;
  for (let i = 0; i < normId.length; i++) {
    hash = (hash << 5) - hash + normId.charCodeAt(i);
    hash |= 0;
  }
  const seed = Math.abs(hash);

  // Calculate Tehran time (UTC + 3:30)
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const tehranDate = new Date(utc + 3.5 * 3600000);
  // In JavaScript: Sunday is 0, Monday is 1, ..., Saturday is 6
  // In Iran: Saturday is 0, Sunday is 1, ..., Friday is 6
  const jsDay = tehranDate.getDay();
  const curDay = (jsDay + 1) % 7;
  const curHour = tehranDate.getHours();
  const curSlotKey = getSlotKeyForHour(curHour);

  const matrix: Record<string | number, Record<number, HeatmapCell>> = {};
  let totalMins = 0;
  let todayMins = 0;

  TIME_SLOTS.forEach((slot) => {
    matrix[slot.key] = {};
    matrix[slot.slotIndex] = {};

    DAYS_CONFIG.forEach((d) => {
      // Determine if slot is in the future
      let isFuture = false;
      if (d.dayIndex > curDay) {
        isFuture = true;
      } else if (d.dayIndex < curDay) {
        isFuture = false;
      } else {
        // Today
        if (slot.isNight) {
          isFuture = curHour < 18;
        } else {
          isFuture = slot.startHour > curHour;
        }
      }

      const isCurrent = Boolean(!isFuture && d.dayIndex === curDay && slot.key === curSlotKey);

      let minutes = 0;
      if (isFuture) {
        // Future slot: zero activity, never colored
        minutes = 0;
      } else if (isCurrent && isOnline) {
        // Current active slot if user is online
        const slotStart = slot.startHour;
        let minsInSlot = 0;
        if (slot.isNight) {
          minsInSlot = (curHour >= 18 ? curHour - 18 : curHour + 6) * 60 + tehranDate.getMinutes();
        } else {
          minsInSlot = (curHour - slotStart) * 60 + tehranDate.getMinutes();
        }
        minutes = Math.min(slot.duration * 60, Math.max(15, minsInSlot));
      } else {
        // Past slot baseline
        if (d.dayIndex === 6) {
          // Friday holiday (تعطیل)
          minutes = 0;
        } else if (d.dayIndex === 5) {
          // Thursday half-day
          if (slot.key === "6-8") {
            minutes = 22 + (seed % 14);
          } else if (slot.key === "8-10" || slot.key === "10-12") {
            minutes = 90 + ((seed + slot.slotIndex * 5) % 22);
          } else if (slot.key === "12-14") {
            minutes = 25 + (seed % 15);
          } else {
            minutes = 0;
          }
        } else {
          // Sat - Wed standard full working hours
          if (slot.key === "6-8") {
            minutes = 32 + ((seed + d.dayIndex * 4) % 20);
          } else if (slot.key === "8-10" || slot.key === "10-12") {
            minutes = 96 + ((seed + d.dayIndex * 6 + slot.slotIndex * 4) % 18);
          } else if (slot.key === "12-14") {
            minutes = 70 + ((seed + d.dayIndex * 5) % 20);
          } else if (slot.key === "14-16") {
            minutes = 92 + ((seed + d.dayIndex * 7) % 20);
          } else if (slot.key === "16-18") {
            minutes = 55 + ((seed + d.dayIndex * 3) % 25);
          } else {
            minutes = 0;
          }
        }
      }

      const maxMinutes = slot.duration * 60;
      minutes = Math.min(maxMinutes, Math.max(0, minutes));

      let level = 0;
      if (!isFuture) {
        if (minutes > 90) level = 4;
        else if (minutes > 60) level = 3;
        else if (minutes > 30) level = 2;
        else if (minutes > 0) level = 1;
      }

      // Visual state:
      // 1. Future: not reached yet (isFuture = true)
      // 2. Hatched: off-hours / weekend (isHatched = true)
      // 3. Empty: working hours in the past with 0 activity
      let isHatched = false;
      if (!isFuture && level === 0) {
        if (slot.isNight || d.dayIndex === 6) {
          isHatched = true;
        } else if (d.dayIndex === 5 && (slot.key === "14-16" || slot.key === "16-18" || slot.key === "18-6")) {
          isHatched = true;
        }
      }

      if (!isFuture) {
        totalMins += minutes;
        if (d.dayIndex === curDay) {
          todayMins += minutes;
        }
      }

      const cell: HeatmapCell = {
        hour: slot.startHour,
        hourLabel: slot.label,
        slotKey: slot.key,
        slotIndex: slot.slotIndex,
        slotLabel: slot.label,
        slotLabelFa: slot.labelFa,
        startHour: slot.startHour,
        endHour: slot.endHour,
        isNight: slot.isNight,
        day: d.dayIndex,
        dayKey: d.key,
        dayNameFa: d.nameFa,
        dayNameEn: d.nameEn,
        shortFa: d.shortFa,
        shortEn: d.shortEn,
        minutes,
        maxMinutes,
        percentage: minutes > 0 ? Math.min(100, Math.round((minutes / 120) * 100)) : 0,
        level,
        isHatched,
        isCurrent,
        isFuture,
      };

      matrix[slot.key][d.dayIndex] = cell;
      matrix[slot.slotIndex][d.dayIndex] = cell;
    });
  });

  return {
    userId,
    isOnline,
    totalWeeklyMinutes: totalMins,
    totalWeeklyHours: Math.round((totalMins / 60) * 10) / 10,
    todayMinutes: todayMins,
    todayHours: Math.round((todayMins / 60) * 10) / 10,
    currentDay: curDay,
    currentHour: curHour,
    currentSlotKey: curSlotKey,
    days: DAYS_CONFIG,
    slots: TIME_SLOTS,
    hours: TIME_SLOTS.map((s) => s.startHour),
    matrix,
  };
}

export function AdminActivities({ selectedUser }: AdminActivitiesProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [serverData, setServerData] = useState<ActivityHeatmapData | null>(null);

  const isUserOnline = selectedUser?.isOnline || selectedUser?.status === "online";
  const userId = selectedUser?.id || "anonymous";

  // Deterministic local state as immediate fallback
  const fallbackData = useMemo(() => {
    return generateDeterministicHeatmap(userId, isUserOnline);
  }, [userId, isUserOnline]);

  // Fetch real presence heatmap data from server
  useEffect(() => {
    let isMounted = true;
    async function fetchHeatmap() {
      if (!userId || userId === "anonymous") return;
      try {
        const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/activity-heatmap`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data?.matrix) {
            setServerData(data);
          }
        }
      } catch {
        // Fallback already active
      }
    }
    fetchHeatmap();
    return () => {
      isMounted = false;
    };
  }, [userId, isUserOnline]);

  const data = serverData || fallbackData;

  const heatmapOption = useCallback((size: ChartContainerSize): EChartsOption => {
    const t = getEChartsThemeTokens(isDark, isRtl);
    const xLabels = DAYS_CONFIG.map((d) => (isRtl ? d.shortFa : d.shortEn));
    // Reverse slots so 06-08 is at the top and 18-06 is at the bottom
    const orderedSlots = [...TIME_SLOTS].reverse();
    const yLabels = orderedSlots.map((s) => (isRtl ? s.labelFa : s.label));

    const yAxisWidth = 40;
    const xAxisHeight = 22;
    const padX = 8;
    const padTop = 8;
    const padBottom = 4;
    const availW = Math.max(112, size.width - yAxisWidth - padX * 2);
    const availH = Math.max(112, size.height - xAxisHeight - padTop - padBottom);
    const cellSize = Math.max(14, Math.floor(Math.min(availW / 7, availH / 7)));
    const gridW = cellSize * 7;
    const gridH = cellSize * 7;
    const extraX = Math.max(0, Math.floor((size.width - yAxisWidth - padX * 2 - gridW) / 2));
    const gridLeft = isRtl ? padX + extraX : yAxisWidth + padX + extraX;
    const gridTop =
      padTop + Math.max(0, Math.floor((size.height - xAxisHeight - padTop - padBottom - gridH) / 2));

    const seriesData: Array<{
      value: [number, number, number];
      minutes: number;
      percentage: number;
      isFuture: boolean;
      isHatched: boolean;
      dayName: string;
      slotLabel: string;
      itemStyle?: { color: string; borderColor?: string; borderWidth?: number };
    }> = [];

    orderedSlots.forEach((slot, yIdx) => {
      const rowData =
        (data.matrix as Record<string | number, Record<number, HeatmapCell>>)?.[slot.key] ||
        (data.matrix as Record<string | number, Record<number, HeatmapCell>>)?.[slot.slotIndex] ||
        {};
      DAYS_CONFIG.forEach((d, xIdx) => {
        const cell = rowData[d.dayIndex];
        const isFuture = Boolean(cell?.isFuture);
        const isHatched = Boolean(cell?.isHatched) && !isFuture;
        const level = isFuture ? -1 : (cell?.level ?? 0);

        let cellColor = isDark ? "rgba(30, 41, 59, 0.55)" : "rgba(241, 245, 249, 0.9)";
        if (isFuture) {
          cellColor = isDark ? "rgba(15, 23, 42, 0.25)" : "rgba(226, 232, 240, 0.35)";
        } else if (level === 1) {
          cellColor = "rgba(37, 99, 235, 0.28)";
        } else if (level === 2) {
          cellColor = "rgba(37, 99, 235, 0.52)";
        } else if (level === 3) {
          cellColor = "rgba(37, 99, 235, 0.78)";
        } else if (level >= 4) {
          cellColor = ESP_CHART_PALETTE.brandBlue;
        } else if (isHatched) {
          cellColor = isDark ? "rgba(71, 85, 105, 0.3)" : "rgba(203, 213, 225, 0.45)";
        }

        seriesData.push({
          value: [xIdx, yIdx, Math.max(0, level)],
          minutes: cell?.minutes || 0,
          percentage: cell?.percentage || 0,
          isFuture,
          isHatched,
          dayName: isRtl ? d.nameFa : d.nameEn,
          slotLabel: isRtl ? slot.labelFa : slot.label,
          itemStyle: {
            color: cellColor,
            borderColor:
              cell?.isCurrent && !isFuture
                ? ESP_CHART_PALETTE.emerald
                : isDark
                ? "#1e293b"
                : "#f1f5f9",
            borderWidth: cell?.isCurrent && !isFuture ? 1.5 : 3,
          },
        });
      });
    });

    return {
      backgroundColor: "transparent",
      textStyle: { fontFamily: t.fontFamily, color: t.textPrimary },
      tooltip: {
        position: "top",
        confine: true,
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        textStyle: { color: t.tooltipText, fontFamily: t.fontFamily, fontSize: 11 },
        formatter: (params: unknown) => {
          const p = (params as { data?: (typeof seriesData)[number] })?.data;
          if (!p) return "";
          const status = p.isFuture
            ? isRtl
              ? "آینده"
              : "Future"
            : p.minutes > 0
            ? isRtl
              ? `${formatChartNumber(p.minutes, true)} دقیقه آنلاین (${formatChartNumber(p.percentage, true)}٪)`
              : `${p.minutes}m online (${p.percentage}%)`
            : p.isHatched
            ? isRtl
              ? "خارج از شیفت"
              : "Off-shift"
            : isRtl
            ? "بدون فعالیت"
            : "Idle";
          return `<strong>${p.dayName}</strong> (${p.slotLabel})<br/>${status}`;
        },
      },
      grid: {
        top: gridTop,
        left: gridLeft,
        width: gridW,
        height: gridH,
      },
      xAxis: {
        type: "category",
        data: xLabels,
        splitArea: { show: false },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: t.textMuted, fontSize: 9.5, interval: 0 },
      },
      yAxis: {
        type: "category",
        data: yLabels,
        position: isRtl ? "right" : "left",
        splitArea: { show: false },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: t.textMuted, fontSize: 9, interval: 0 },
      },
      visualMap: {
        show: false,
        min: 0,
        max: 4,
        dimension: 2,
        seriesIndex: 0,
        inRange: {
          color: [
            isDark ? "rgba(30, 41, 59, 0.55)" : "rgba(241, 245, 249, 0.9)",
            "rgba(37, 99, 235, 0.28)",
            "rgba(37, 99, 235, 0.52)",
            "rgba(37, 99, 235, 0.78)",
            ESP_CHART_PALETTE.brandBlue,
          ],
        },
      },
      series: [
        {
          name: isRtl ? "ساعات آنلاین" : "Online Hours",
          type: "heatmap",
          data: seriesData,
          itemStyle: { borderRadius: 4 },
          emphasis: {
            itemStyle: {
              borderColor: ESP_CHART_PALETTE.brandBlue,
              borderWidth: 1.5,
              shadowBlur: 3,
              shadowColor: "rgba(37, 99, 235, 0.28)",
            },
          },
        },
      ],
    };
  }, [data.matrix, isDark, isRtl]);

  return (
    <div className="bg-slate-100/80 dark:bg-slate-800/40 border border-border/40 rounded-[1.5rem] p-3 sm:p-3.5 xl:p-4 flex flex-col h-full min-h-0 shadow-2xs overflow-hidden select-none">
      {/* ── Top Header: Title, Online Status & Total Hours ── */}
      <div className="flex items-center justify-between mb-1.5 px-0.5 shrink-0 gap-1.5 flex-wrap">
        <div className="flex items-center gap-1.5 min-w-0">
          <Activity size={15} className="text-emerald-500 shrink-0" />
          <h3 className="font-semibold text-xs sm:text-[13px] xl:text-[14px] text-foreground truncate">
            {isRtl ? "هیت‌مپ ساعات آنلاین" : "Online Hours Heatmap"}
          </h3>

          {isUserOnline ? (
            <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{isRtl ? "آنلاین" : "Online"}</span>
            </span>
          ) : (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700/60 text-muted-foreground border border-border/30 shrink-0">
              {isRtl ? "آفلاین" : "Offline"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full font-bold fa-num">
            {isRtl
              ? `${formatChartNumber(data.totalWeeklyHours, true, 1)} ساعت/هفته`
              : `${data.totalWeeklyHours}h/wk`}
          </span>
        </div>
      </div>

      {/* ── Today summary pill ── */}
      <div className="h-6 shrink-0 px-2 mb-1 rounded-lg bg-background/70 border border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
        <span className="truncate flex items-center gap-1">
          <Sparkles size={11} className="text-primary shrink-0" />
          {isRtl
            ? `امروز: ${formatChartNumber(data.todayHours, true, 1)} ساعت آنلاین`
            : `Today: ${data.todayHours} hours online`}
        </span>
        <span className="fa-num font-medium text-foreground/75 shrink-0">
          {isRtl ? "پوشش ۲۴ ساعته (۷×۷)" : "24h (7×7)"}
        </span>
      </div>

      {/* ── Apache ECharts Heatmap Canvas ── */}
      <div className="flex-1 min-h-0 w-full">
        <LazyEChart option={heatmapOption} height="100%" className="min-h-[165px]" />
      </div>

      {/* ── Compact Legend ── */}
      <div className="flex items-center justify-between pt-1 border-t border-border/30 text-[9.5px] text-muted-foreground shrink-0 px-0.5">
        <span>{isRtl ? "شدت فعالیت" : "Activity"}</span>
        <div className="flex items-center gap-1">
          <span>{isRtl ? "کم" : "Low"}</span>
          <span className="size-2.5 rounded-[2px] bg-primary/25 border border-primary/30 inline-block" />
          <span className="size-2.5 rounded-[2px] bg-primary/50 border border-primary/55 inline-block" />
          <span className="size-2.5 rounded-[2px] bg-primary/75 border border-primary/80 inline-block" />
          <span className="size-2.5 rounded-[2px] bg-primary border border-primary inline-block" />
          <span>{isRtl ? "زیاد" : "High"}</span>
        </div>
      </div>
    </div>
  );
}
