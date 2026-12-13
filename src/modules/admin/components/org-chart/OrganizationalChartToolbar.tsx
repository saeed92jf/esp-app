"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CaretDown as ChevronDown, CaretUp as ChevronUp, DownloadSimple as Download, FileCode as FileCode2, Image as ImageIcon, CrosshairSimple as LocateFixed, ArrowsOutSimple as Maximize2, ArrowsInSimple as Minimize2, MagnifyingGlassPlus as ZoomIn, MagnifyingGlassMinus as ZoomOut } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { OrgChartLayoutDirection, OrgChartStatusFilter } from "./OrganizationalChartTypes";

export interface OrganizationalChartToolbarProps {
  layout: OrgChartLayoutDirection;
  onLayoutChange: (layout: OrgChartLayoutDirection) => void;
  compact: boolean;
  onCompactToggle: () => void;
  selectedDepartmentId: string;
  onDepartmentChange: (deptId: string) => void;
  departmentOptions: ComboboxOption[];
  statusFilter: OrgChartStatusFilter;
  onStatusFilterChange: (status: OrgChartStatusFilter) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onCenter: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  isRtl?: boolean;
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
    exportPng: string;
    exportSvg: string;
    statusActiveOnly: string;
    statusAll: string;
    statusInactiveOnly: string;
  };
}

function ToolbarIconTooltip({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom" className="text-[11px] font-medium">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export function OrganizationalChartToolbar({
  layout,
  onLayoutChange,
  compact,
  onCompactToggle,
  selectedDepartmentId,
  onDepartmentChange,
  departmentOptions,
  statusFilter,
  onStatusFilterChange,
  onZoomIn,
  onZoomOut,
  onFit,
  onCenter,
  onExpandAll,
  onCollapseAll,
  onExportPng,
  onExportSvg,
  isRtl = false,
  labels,
}: OrganizationalChartToolbarProps) {
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <TooltipProvider delayDuration={150}>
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

        {/* Personnel Status Filter (Active Only / All / Inactive) */}
        <div className="flex items-center gap-0.5 p-0.5 bg-background border border-border/60 rounded-xl h-9">
          {(
            [
              { key: "active" as const, label: labels.statusActiveOnly, activeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
              { key: "all" as const, label: labels.statusAll, activeClass: "bg-primary/15 text-primary" },
              { key: "inactive" as const, label: labels.statusInactiveOnly, activeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300" },
            ]
          ).map((item) => {
            const isSelected = statusFilter === item.key;
            return (
              <Button
                key={item.key}
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onStatusFilterChange(item.key)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  isSelected
                    ? item.activeClass
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </Button>
            );
          })}
        </div>

        {/* Zoom & Viewport Controls */}
        <div className="flex items-center gap-0.5 p-0.5 bg-background border border-border/60 rounded-xl">
          <ToolbarIconTooltip label={labels.zoomIn}>
            <Button type="button" variant="ghost" size="icon-xs" onClick={onZoomIn} aria-label={labels.zoomIn} className="size-8 rounded-lg cursor-pointer">
              <ZoomIn className="size-3.5" />
            </Button>
          </ToolbarIconTooltip>
          <ToolbarIconTooltip label={labels.zoomOut}>
            <Button type="button" variant="ghost" size="icon-xs" onClick={onZoomOut} aria-label={labels.zoomOut} className="size-8 rounded-lg cursor-pointer">
              <ZoomOut className="size-3.5" />
            </Button>
          </ToolbarIconTooltip>
          <ToolbarIconTooltip label={labels.fitToScreen}>
            <Button type="button" variant="ghost" size="icon-xs" onClick={onFit} aria-label={labels.fitToScreen} className="size-8 rounded-lg cursor-pointer">
              <Maximize2 className="size-3.5" />
            </Button>
          </ToolbarIconTooltip>
          <ToolbarIconTooltip label={labels.centerChart}>
            <Button type="button" variant="ghost" size="icon-xs" onClick={onCenter} aria-label={labels.centerChart} className="size-8 rounded-lg cursor-pointer">
              <LocateFixed className="size-3.5" />
            </Button>
          </ToolbarIconTooltip>
        </div>

        {/* Expand / Collapse All */}
        <div className="flex items-center gap-0.5 p-0.5 bg-background border border-border/60 rounded-xl">
          <ToolbarIconTooltip label={labels.expandAll}>
            <Button type="button" variant="ghost" size="xs" onClick={onExpandAll} aria-label={labels.expandAll} className="h-8 px-2 rounded-lg text-xs font-medium gap-1 cursor-pointer">
              <ChevronDown className="size-3.5" />
              <span className="hidden 2xl:inline">{labels.expandAll}</span>
            </Button>
          </ToolbarIconTooltip>
          <ToolbarIconTooltip label={labels.collapseAll}>
            <Button type="button" variant="ghost" size="xs" onClick={onCollapseAll} aria-label={labels.collapseAll} className="h-8 px-2 rounded-lg text-xs font-medium gap-1 cursor-pointer">
              <ChevronUp className="size-3.5" />
              <span className="hidden 2xl:inline">{labels.collapseAll}</span>
            </Button>
          </ToolbarIconTooltip>
        </div>

        {/* 4 Layout Directions */}
        <div className="flex items-center gap-0.5 p-0.5 bg-background border border-border/60 rounded-xl">
          <ToolbarIconTooltip label={labels.layoutTop}>
            <Button type="button" variant={layout === "top" ? "default" : "ghost"} size="icon-xs" onClick={() => onLayoutChange("top")} aria-label={labels.layoutTop} className="size-8 rounded-lg cursor-pointer">
              <ArrowDown className="size-3.5" />
            </Button>
          </ToolbarIconTooltip>
          <ToolbarIconTooltip label={labels.layoutBottom}>
            <Button type="button" variant={layout === "bottom" ? "default" : "ghost"} size="icon-xs" onClick={() => onLayoutChange("bottom")} aria-label={labels.layoutBottom} className="size-8 rounded-lg cursor-pointer">
              <ArrowUp className="size-3.5" />
            </Button>
          </ToolbarIconTooltip>
          <ToolbarIconTooltip label={labels.layoutLeft}>
            <Button type="button" variant={layout === "left" ? "default" : "ghost"} size="icon-xs" onClick={() => onLayoutChange("left")} aria-label={labels.layoutLeft} className="size-8 rounded-lg cursor-pointer">
              <ArrowRight className="size-3.5" />
            </Button>
          </ToolbarIconTooltip>
          <ToolbarIconTooltip label={labels.layoutRight}>
            <Button type="button" variant={layout === "right" ? "default" : "ghost"} size="icon-xs" onClick={() => onLayoutChange("right")} aria-label={labels.layoutRight} className="size-8 rounded-lg cursor-pointer">
              <ArrowLeft className="size-3.5" />
            </Button>
          </ToolbarIconTooltip>
        </div>

        {/* Compact / Spread */}
        <ToolbarIconTooltip label={compact ? labels.compactMode : labels.spreadMode}>
          <Button
            type="button"
            variant={compact ? "secondary" : "outline"}
            size="xs"
            onClick={onCompactToggle}
            aria-label={compact ? labels.compactMode : labels.spreadMode}
            className="h-9 px-2.5 rounded-xl text-xs font-medium gap-1.5 cursor-pointer"
          >
            <Minimize2 className="size-3.5" />
            <span className="hidden sm:inline">{compact ? labels.compactMode : labels.spreadMode}</span>
          </Button>
        </ToolbarIconTooltip>

        {/* Unified Export PNG / SVG Popover */}
        <Popover open={exportOpen} onOpenChange={setExportOpen}>
          <ToolbarIconTooltip label={isRtl ? "خروجی / دانلود" : "Export / Download"}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="xs"
                aria-label={isRtl ? "خروجی / دانلود" : "Export / Download"}
                className="h-9 px-2.5 rounded-xl border-border/60 bg-background gap-1 cursor-pointer"
              >
                <Download className="size-3.5" />
                <ChevronDown className="size-3 opacity-60" />
              </Button>
            </PopoverTrigger>
          </ToolbarIconTooltip>
          <PopoverContent align={isRtl ? "start" : "end"} className="w-44 p-1.5 rounded-2xl">
            <div className="flex flex-col gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setExportOpen(false);
                  onExportPng();
                }}
                className="justify-start h-8 px-2.5 rounded-xl text-xs font-medium gap-2 cursor-pointer"
              >
                <ImageIcon className="size-3.5 text-primary" />
                <span>{labels.exportPng}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setExportOpen(false);
                  onExportSvg();
                }}
                className="justify-start h-8 px-2.5 rounded-xl text-xs font-medium gap-2 cursor-pointer"
              >
                <FileCode2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{labels.exportSvg}</span>
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </TooltipProvider>
  );
}
