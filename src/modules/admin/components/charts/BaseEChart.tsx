"use client";

import React, { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { useLocale } from "next-intl";
import type { ECharts } from "echarts/core";
import { cn } from "@/lib/utils";
import { ensureEChartsRegistered, echarts, type EChartsOption } from "./echarts-registry";

export interface BaseEChartProps {
  option: EChartsOption;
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

  const { resolvedTheme } = useTheme();
  const locale = useLocale();
  const isRtl = locale === "fa";

  // Initialize chart instance once (Canvas renderer) and attach ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el || empty) return;

    ensureEChartsRegistered();
    const chart = echarts.init(el, undefined, { renderer: "canvas" });
    chartRef.current = chart;

    const handleClick = (params: unknown) => {
      if (onClickRef.current && params && typeof params === "object") {
        onClickRef.current(params as Record<string, unknown>);
      }
    };
    chart.on("click", handleClick);

    let rafId = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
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

  // Smoothly update chart option & theme without recreating instance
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
      chart.setOption(option, { notMerge: true, lazyUpdate: true });
    }
  }, [option, loading, empty, resolvedTheme]);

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
      className={cn("select-none", className)}
    />
  );
}
