"use client";

import React, { useEffect, useRef, useState } from "react";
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

const SIZE_BUCKET_THRESHOLD = 24;

function withSnappyAnimation(opt: EChartsOption, disableAnimation = false): EChartsOption {
  if (disableAnimation) {
    return {
      animation: false,
      animationDuration: 0,
      animationDurationUpdate: 0,
      ...opt,
    };
  }
  return {
    animationDuration: 260,
    animationDurationUpdate: 160,
    animationEasing: "cubicOut",
    ...opt,
  };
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

  const sizeRef = useRef<ChartContainerSize>({ width: 400, height: 240 });
  const canvasSizeRef = useRef<ChartContainerSize>({ width: 0, height: 0 });
  const hasDrawnRef = useRef(false);
  const lastOptionPropRef = useRef(option);

  const [resizeTick, setResizeTick] = useState(0);

  const { resolvedTheme } = useTheme();
  const locale = useLocale();
  const isRtl = locale === "fa";

  useEffect(() => {
    const el = containerRef.current;
    if (!el || empty) return;

    const chart = initEChart(el);
    chartRef.current = chart;
    hasDrawnRef.current = false;

    const measuredW = Math.round(el.clientWidth || 400);
    const measuredH = Math.round(el.clientHeight || 240);
    sizeRef.current = { width: measuredW, height: measuredH };
    canvasSizeRef.current = { width: measuredW, height: measuredH };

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
        if (!entry) return;
        const w = Math.round(entry.contentRect.width);
        const h = Math.round(entry.contentRect.height);
        if (w <= 0 || h <= 0) return;

        if (
          Math.abs(sizeRef.current.width - w) >= SIZE_BUCKET_THRESHOLD ||
          Math.abs(sizeRef.current.height - h) >= SIZE_BUCKET_THRESHOLD
        ) {
          sizeRef.current = { width: w, height: h };
          setResizeTick((t) => t + 1);
        }

        if (
          chartRef.current &&
          !chartRef.current.isDisposed() &&
          (canvasSizeRef.current.width !== w || canvasSizeRef.current.height !== h)
        ) {
          canvasSizeRef.current = { width: w, height: h };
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
      hasDrawnRef.current = false;
    };
  }, [empty]);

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
      const optionPropChanged = lastOptionPropRef.current !== option;
      const isResizeOnly = hasDrawnRef.current && !optionPropChanged;
      lastOptionPropRef.current = option;
      const nextOption = typeof option === "function" ? option(sizeRef.current) : option;
      chart.setOption(withSnappyAnimation(nextOption, isResizeOnly), {
        notMerge: !isResizeOnly,
        lazyUpdate: false,
      });
      hasDrawnRef.current = true;
    }
  }, [option, resizeTick, loading, empty, resolvedTheme]);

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
      dir="ltr"
      style={{ height, width: "100%" }}
      className={cn("select-none overflow-hidden", className)}
    />
  );
}
