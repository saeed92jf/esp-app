"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import type { DrawingMetadata, DrawingStatus, DrawingTool, DrawingUnit, Point2D } from "../types";
import { formatNumber, UNIT_LABELS } from "../utils/drawing-units";

interface DrawingStatusBarProps {
  metadata: DrawingMetadata | null;
  status: DrawingStatus;
  coords: Point2D;
  zoomPercent: number;
  activeTool: DrawingTool;
  displayUnit: DrawingUnit;
  precision: number;
  hasSelection: boolean;
  isFa?: boolean;
}

export function DrawingStatusBar({
  metadata,
  status,
  coords,
  zoomPercent,
  activeTool,
  displayUnit,
  precision,
  hasSelection,
  isFa = false,
}: DrawingStatusBarProps) {
  return (
    <div
      dir="ltr"
      className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/25 px-3 py-1 text-[10px] text-muted-foreground shrink-0"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-mono tabular-nums text-foreground">
          X: {formatNumber(coords.x, precision)} &nbsp; Y: {formatNumber(coords.y, precision)}
        </span>
        <Badge variant="outline" className="h-4 px-1.5 text-[9px] font-medium">
          {UNIT_LABELS[displayUnit].symbol}
        </Badge>
        <span className="tabular-nums">{zoomPercent}%</span>
        <span className="capitalize">{activeTool.replace("-", " ")}</span>
        {hasSelection && (
          <Badge variant="secondary" className="h-4 px-1.5 text-[9px]">
            {isFa ? "۱ انتخاب‌شده" : "1 selected"}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2">
        {metadata && (
          <>
            <span className="hidden truncate max-w-[200px] font-mono md:inline">
              {metadata.fileName}
            </span>
            <span className="hidden sm:inline tabular-nums">
              {metadata.entityCount} ent • {metadata.layerCount} layers • {metadata.parseTimeMs}ms
            </span>
            {metadata.versionLabel && (
              <Badge variant="outline" className="hidden h-4 px-1.5 text-[9px] sm:inline-flex">
                {metadata.versionLabel}
              </Badge>
            )}
          </>
        )}
        <span className="uppercase">{status}</span>
      </div>
    </div>
  );
}
