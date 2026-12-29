"use client";

import React, { useRef } from "react";
import {
  Angle,
  ArrowsIn,
  ArrowsOut,
  ArrowsOutSimple,
  Circle,
  Cursor,
  DownloadSimple,
  FolderOpen,
  HandGrabbing,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Moon,
  Polygon,
  Ruler,
  Sun,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { DrawingTool } from "../types";

interface DrawingToolbarProps {
  activeTool: DrawingTool;
  onToolChange: (tool: DrawingTool) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onReset: () => void;
  onOpenFile?: (file: File) => void;
  downloadUrl?: string;
  downloadName?: string;
  darkCanvas: boolean;
  onToggleTheme: () => void;
  showMeasurements?: boolean;
  allowFullscreen?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  isFa?: boolean;
}

export function DrawingToolbar({
  activeTool,
  onToolChange,
  onZoomIn,
  onZoomOut,
  onFit,
  onOpenFile,
  downloadUrl,
  downloadName,
  darkCanvas,
  onToggleTheme,
  showMeasurements = true,
  allowFullscreen = true,
  isFullscreen = false,
  onToggleFullscreen,
  isFa = false,
}: DrawingToolbarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-border bg-muted/30 px-2.5 py-1.5 shrink-0">
      <div className="flex flex-wrap items-center gap-1">
        {onOpenFile && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept=".dwg,.dxf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onOpenFile(f);
                e.currentTarget.value = "";
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="h-7 gap-1 px-2 text-[11px]"
              onClick={() => inputRef.current?.click()}
            >
              <FolderOpen className="size-3.5" />
              <span>{isFa ? "باز کردن" : "Open"}</span>
            </Button>
          </>
        )}

        <Button
          type="button"
          variant={activeTool === "select" ? "default" : "ghost"}
          size="icon-xs"
          title={isFa ? "انتخاب المان" : "Select"}
          onClick={() => onToolChange("select")}
        >
          <Cursor className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant={activeTool === "pan" ? "default" : "ghost"}
          size="icon-xs"
          title={isFa ? "جابه‌جایی (Pan)" : "Pan"}
          onClick={() => onToolChange("pan")}
        >
          <HandGrabbing className="size-3.5" />
        </Button>

        {showMeasurements && (
          <>
            <div className="mx-0.5 h-4 w-px bg-border" />
            <Button
              type="button"
              variant={activeTool === "measure-distance" ? "default" : "ghost"}
              size="xs"
              className="h-7 gap-1 px-1.5 text-[11px]"
              title={isFa ? "اندازه‌گیری فاصله" : "Measure Distance"}
              onClick={() => onToolChange("measure-distance")}
            >
              <Ruler className="size-3.5" />
              <span className="hidden sm:inline">{isFa ? "فاصله" : "Dist"}</span>
            </Button>
            <Button
              type="button"
              variant={activeTool === "measure-angle" ? "default" : "ghost"}
              size="icon-xs"
              title={isFa ? "اندازه‌گیری زاویه (۳ نقطه)" : "Measure Angle (3 pts)"}
              onClick={() => onToolChange("measure-angle")}
            >
              <Angle className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant={activeTool === "measure-radius" ? "default" : "ghost"}
              size="icon-xs"
              title={isFa ? "اندازه‌گیری شعاع" : "Measure Radius"}
              onClick={() => onToolChange("measure-radius")}
            >
              <Circle className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant={activeTool === "measure-area" ? "default" : "ghost"}
              size="icon-xs"
              title={isFa ? "اندازه‌گیری مساحت (دبل‌کلیک برای بستن)" : "Measure Area (double-click to close)"}
              onClick={() => onToolChange("measure-area")}
            >
              <Polygon className="size-3.5" />
            </Button>
          </>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button type="button" variant="ghost" size="icon-xs" title="Zoom Out" onClick={onZoomOut}>
          <MagnifyingGlassMinus className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" title="Zoom In" onClick={onZoomIn}>
          <MagnifyingGlassPlus className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" title="Fit to Screen" onClick={onFit}>
          <ArrowsOutSimple className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          title={isFa ? "تغییر پس‌زمینه" : "Toggle Canvas Theme"}
          onClick={onToggleTheme}
        >
          {darkCanvas ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
        </Button>
        {allowFullscreen && onToggleFullscreen && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            onClick={onToggleFullscreen}
          >
            {isFullscreen ? <ArrowsIn className="size-3.5" /> : <ArrowsOut className="size-3.5" />}
          </Button>
        )}
        {downloadUrl && (
          <Button asChild variant="outline" size="xs" className="ms-1 h-7 gap-1 px-2 text-[11px]">
            <a href={downloadUrl} download={downloadName || "drawing.dwg"}>
              <DownloadSimple className="size-3.5" />
              <span>DWG</span>
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}
