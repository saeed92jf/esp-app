"use client";

import React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Download,
  FileCode2,
  LocateFixed,
  Maximize,
  Maximize2,
  Minimize,
  Minimize2,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import type { OrgChartLayoutDirection } from "./OrganizationalChartTypes";

export interface OrganizationalChartToolbarProps {
  layout: OrgChartLayoutDirection;
  onLayoutChange: (layout: OrgChartLayoutDirection) => void;
  compact: boolean;
  onCompactToggle: () => void;
  selectedDepartmentId: string;
  onDepartmentChange: (deptId: string) => void;
  departmentOptions: ComboboxOption[];
  showSettings: boolean;
  onToggleSettings: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onCenter: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  labels: {
    zoomIn: string;
    zoomOut: string;
    fitToScreen: string;
    centerChart: string;
    expandAll: string;
    collapseAll: string;
    layoutTop: string;
    layoutBottom: string;
    layoutLeft: string;
    layoutRight: string;
    compactMode: string;
    spreadMode: string;
    filterDepartment: string;
    layoutSettingsBtn: string;
    exportPng: string;
    exportSvg: string;
    fullscreen: string;
    exitFullscreen: string;
  };
}

export function OrganizationalChartToolbar({
  layout,
  onLayoutChange,
  compact,
  onCompactToggle,
  selectedDepartmentId,
  onDepartmentChange,
  departmentOptions,
  showSettings,
  onToggleSettings,
  isFullscreen,
  onToggleFullscreen,
  onZoomIn,
  onZoomOut,
  onFit,
  onCenter,
  onExpandAll,
  onCollapseAll,
  onExportPng,
  onExportSvg,
  labels,
}: OrganizationalChartToolbarProps) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {/* Department Filter */}
      <Combobox
        options={departmentOptions}
        value={selectedDepartmentId}
        onChange={(val) => onDepartmentChange(val || "all")}
        allowClear={false}
        size="sm"
        placeholder={labels.filterDepartment}
        searchPlaceholder={labels.filterDepartment}
        triggerClassName="w-44 sm:w-52 justify-between h-9 rounded-xl bg-background border-border/60 text-xs font-medium"
      />

      {/* Zoom & Viewport Controls */}
      <div className="flex items-center gap-0.5 p-0.5 bg-background border border-border/60 rounded-xl">
        <Button type="button" variant="ghost" size="icon-xs" onClick={onZoomIn} title={labels.zoomIn} className="size-8 rounded-lg cursor-pointer">
          <ZoomIn className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" onClick={onZoomOut} title={labels.zoomOut} className="size-8 rounded-lg cursor-pointer">
          <ZoomOut className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" onClick={onFit} title={labels.fitToScreen} className="size-8 rounded-lg cursor-pointer">
          <Maximize2 className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" onClick={onCenter} title={labels.centerChart} className="size-8 rounded-lg cursor-pointer">
          <LocateFixed className="size-3.5" />
        </Button>
      </div>

      {/* Expand / Collapse All */}
      <div className="flex items-center gap-0.5 p-0.5 bg-background border border-border/60 rounded-xl">
        <Button type="button" variant="ghost" size="xs" onClick={onExpandAll} title={labels.expandAll} className="h-8 px-2 rounded-lg text-xs font-medium gap-1 cursor-pointer">
          <ChevronDown className="size-3.5" />
          <span className="hidden 2xl:inline">{labels.expandAll}</span>
        </Button>
        <Button type="button" variant="ghost" size="xs" onClick={onCollapseAll} title={labels.collapseAll} className="h-8 px-2 rounded-lg text-xs font-medium gap-1 cursor-pointer">
          <ChevronUp className="size-3.5" />
          <span className="hidden 2xl:inline">{labels.collapseAll}</span>
        </Button>
      </div>

      {/* 4 Layout Directions */}
      <div className="flex items-center gap-0.5 p-0.5 bg-background border border-border/60 rounded-xl">
        <Button type="button" variant={layout === "top" ? "default" : "ghost"} size="icon-xs" onClick={() => onLayoutChange("top")} title={labels.layoutTop} className="size-8 rounded-lg cursor-pointer">
          <ArrowDown className="size-3.5" />
        </Button>
        <Button type="button" variant={layout === "bottom" ? "default" : "ghost"} size="icon-xs" onClick={() => onLayoutChange("bottom")} title={labels.layoutBottom} className="size-8 rounded-lg cursor-pointer">
          <ArrowUp className="size-3.5" />
        </Button>
        <Button type="button" variant={layout === "left" ? "default" : "ghost"} size="icon-xs" onClick={() => onLayoutChange("left")} title={labels.layoutLeft} className="size-8 rounded-lg cursor-pointer">
          <ArrowRight className="size-3.5" />
        </Button>
        <Button type="button" variant={layout === "right" ? "default" : "ghost"} size="icon-xs" onClick={() => onLayoutChange("right")} title={labels.layoutRight} className="size-8 rounded-lg cursor-pointer">
          <ArrowLeft className="size-3.5" />
        </Button>
      </div>

      {/* Compact / Spread */}
      <Button
        type="button"
        variant={compact ? "secondary" : "outline"}
        size="xs"
        onClick={onCompactToggle}
        className="h-9 px-2.5 rounded-xl text-xs font-medium gap-1.5 cursor-pointer"
      >
        <Minimize2 className="size-3.5" />
        <span className="hidden sm:inline">{compact ? labels.compactMode : labels.spreadMode}</span>
      </Button>

      {/* Export PNG / SVG */}
      <div className="flex items-center gap-0.5 p-0.5 bg-background border border-border/60 rounded-xl">
        <Button type="button" variant="ghost" size="icon-xs" onClick={onExportPng} title={labels.exportPng} className="size-8 rounded-lg cursor-pointer">
          <Download className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" onClick={onExportSvg} title={labels.exportSvg} className="size-8 rounded-lg cursor-pointer">
          <FileCode2 className="size-3.5" />
        </Button>
      </div>

      {/* Fullscreen */}
      <Button
        type="button"
        variant="outline"
        size="icon-xs"
        onClick={onToggleFullscreen}
        title={isFullscreen ? labels.exitFullscreen : labels.fullscreen}
        className="size-9 rounded-xl cursor-pointer"
      >
        {isFullscreen ? <Minimize className="size-3.5" /> : <Maximize className="size-3.5" />}
      </Button>

      {/* Layout & Source Settings Panel Toggle */}
      <Button
        type="button"
        variant={showSettings ? "default" : "outline"}
        size="xs"
        onClick={onToggleSettings}
        className="h-9 px-3 rounded-xl text-xs font-medium gap-1.5 cursor-pointer"
      >
        <SlidersHorizontal className="size-3.5" />
        <span>{labels.layoutSettingsBtn}</span>
      </Button>
    </div>
  );
}
