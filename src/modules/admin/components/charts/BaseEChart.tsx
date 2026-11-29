"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { useLocale } from "next-intl";
import type { ECharts } from "echarts/core";
import { cn } from "@/lib/utils";
import { initEChart, type EChartsOption } from "./echarts-registry";

export interface ChartContainerSize {
  width: number;
  height: number;
}

export interface BaseEChartProps {
  option: EChartsOption | ((size: ChartContainerSize) => EChartsOption);
  height?: number | string;
  className?: string;
  loading?: boolean;
  empty?: boolean;
  emptyLabel?: string;
  onChartClick?: (params: Record<string, unknown>) => void;
}

export function BaseEChart({
  option,
  height = 240,
  className,
  loading = false,
  empty = false,
  emptyLabel,
  onChartClick,
}: BaseEChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<ECharts | null>(null);
  const onClickRef = useRef(onChartClick);
  onClickRef.current = onChartClick;

  const [size, setSize] = useState<ChartContainerSize>({ width: 400, height: 240 });

  const { resolvedTheme } = useTheme();
  const locale = useLocale();
  const isRtl = locale === "fa";

  useEffect(() => {
    const el = containerRef.current;
    if (!el || empty) return;

    const chart = initEChart(el);
    chartRef.current = chart;
    setSize({ width: el.clientWidth || 400, height: el.clientHeight || 240 });

    const handleClick = (params: unknown) => {
      if (onClickRef.current && params && typeof params === "object") {
        onClickRef.current(params as Record<string, unknown>);
      }
    };
    chart.on("click", handleClick);

    let rafId = 0;
    const observer = new ResizeObserver((entries) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const entry = entries[0];
        if (entry) {
          const w = Math.round(entry.contentRect.width);
          const h = Math.round(entry.contentRect.height);
          setSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
        }
        if (chartRef.current && !chartRef.current.isDisposed()) {
          chartRef.current.resize();
        }
      });
    });
    observer.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      chart.off("click", handleClick);
      chart.dispose();
      chartRef.current = null;
    };
  }, [empty]);

  const resolvedOption = useMemo(
    () => (typeof option === "function" ? option(size) : option),
    [option, size]
  );

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || chart.isDisposed() || empty) return;

    if (loading) {
      chart.showLoading("default", {
        text: "",
        color: "#2563eb",
        maskColor:
          resolvedTheme === "dark"
            ? "rgba(15, 23, 42, 0.45)"
            : "rgba(255, 255, 255, 0.55)",
      });
    } else {
      chart.hideLoading();
      chart.setOption(resolvedOption, { notMerge: true, lazyUpdate: true });
    }
  }, [resolvedOption, loading, empty, resolvedTheme]);

  if (empty) {
    return (
      <div
        style={{ height }}
        className={cn(
          "w-full flex items-center justify-center text-xs text-muted-foreground rounded-xl bg-muted/20 border border-dashed border-border/50",
          className
        )}
      >
        {emptyLabel || (isRtl ? "داده‌ای برای نمایش وجود ندارد" : "No data available")}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      dir={isRtl ? "rtl" : "ltr"}
      style={{ height, width: "100%" }}
      className={cn("select-none overflow-hidden", className)}
    />
  );
}
