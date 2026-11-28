"use client";

import React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  LocateFixed,
  Maximize2,
  Minimize2,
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
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onCenter: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  labels: {
    zoomIn: string;
    zoomOut: string;
    fitToScreen: string;
    centerChart: string;
    expandAll: string;
    collapseAll: string;
    layoutTop: string;
    layoutLeft: string;
    layoutRight: string;
    compactMode: string;
    spreadMode: string;
    filterDepartment: string;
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
  onZoomIn,
  onZoomOut,
  onFit,
  onCenter,
  onExpandAll,
  onCollapseAll,
  labels,
}: OrganizationalChartToolbarProps) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Department Filter */}
      <Combobox
        options={departmentOptions}
        value={selectedDepartmentId}
        onChange={(val) => onDepartmentChange(val || "all")}
        allowClear={false}
        size="sm"
        placeholder={labels.filterDepartment}
        searchPlaceholder={labels.filterDepartment}
        triggerClassName="w-48 sm:w-56 justify-between h-9 rounded-xl bg-background border-border/60 text-xs font-medium"
      />

      {/* Zoom & Viewport Controls */}
      <div className="flex items-center gap-1 p-0.5 bg-background border border-border/60 rounded-xl">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onZoomIn}
          title={labels.zoomIn}
          className="size-8 rounded-lg cursor-pointer"
        >
          <ZoomIn className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onZoomOut}
          title={labels.zoomOut}
          className="size-8 rounded-lg cursor-pointer"
        >
          <ZoomOut className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onFit}
          title={labels.fitToScreen}
          className="size-8 rounded-lg cursor-pointer"
        >
          <Maximize2 className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onCenter}
          title={labels.centerChart}
          className="size-8 rounded-lg cursor-pointer"
        >
          <LocateFixed className="size-3.5" />
        </Button>
      </div>

      {/* Expand / Collapse All */}
      <div className="flex items-center gap-1 p-0.5 bg-background border border-border/60 rounded-xl">
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onExpandAll}
          title={labels.expandAll}
          className="h-8 px-2.5 rounded-lg text-xs font-medium gap-1 cursor-pointer"
        >
          <ChevronDown className="size-3.5" />
          <span className="hidden xl:inline">{labels.expandAll}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onCollapseAll}
          title={labels.collapseAll}
          className="h-8 px-2.5 rounded-lg text-xs font-medium gap-1 cursor-pointer"
        >
          <ChevronUp className="size-3.5" />
          <span className="hidden xl:inline">{labels.collapseAll}</span>
        </Button>
      </div>

      {/* Layout Direction */}
      <div className="flex items-center gap-1 p-0.5 bg-background border border-border/60 rounded-xl">
        <Button
          type="button"
          variant={layout === "top" ? "default" : "ghost"}
          size="icon-xs"
          onClick={() => onLayoutChange("top")}
          title={labels.layoutTop}
          className="size-8 rounded-lg cursor-pointer"
        >
          <ArrowDown className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant={layout === "left" ? "default" : "ghost"}
          size="icon-xs"
          onClick={() => onLayoutChange("left")}
          title={labels.layoutLeft}
          className="size-8 rounded-lg cursor-pointer"
        >
          <ArrowRight className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant={layout === "right" ? "default" : "ghost"}
          size="icon-xs"
          onClick={() => onLayoutChange("right")}
          title={labels.layoutRight}
          className="size-8 rounded-lg cursor-pointer"
        >
          <ArrowLeft className="size-3.5" />
        </Button>
      </div>

      {/* Compact / Spread Toggle */}
      <Button
        type="button"
        variant={compact ? "secondary" : "outline"}
        size="xs"
        onClick={onCompactToggle}
        className="h-9 px-3 rounded-xl text-xs font-medium gap-1.5 cursor-pointer"
      >
        <Minimize2 className="size-3.5" />
        <span>{compact ? labels.compactMode : labels.spreadMode}</span>
      </Button>
    </div>
  );
}
