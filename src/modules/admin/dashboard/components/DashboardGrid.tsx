"use client";

import React, { useCallback, useMemo } from "react";
import {
  GridLayout,
  findOrGenerateResponsiveLayout,
  getBreakpointFromWidth,
  useContainerWidth,
  verticalCompactor,
  type Layout,
  type ResponsiveLayouts,
} from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { cn } from "@/lib/utils";
import {
  DASHBOARD_BREAKPOINTS,
  DASHBOARD_COLS,
  type AdminWidgetId,
  type DashboardBreakpoint,
  type DashboardWidgetDefinition,
} from "../types/dashboard.types";
import { DashboardWidget } from "./DashboardWidget";

export interface DashboardGridProps {
  layouts: ResponsiveLayouts<DashboardBreakpoint>;
  activeWidgets: DashboardWidgetDefinition[];
  isEditing: boolean;
  isRtl: boolean;
  rowHeight?: number;
  margin?: readonly [number, number];
  onLayoutsChange: (layouts: ResponsiveLayouts<DashboardBreakpoint>) => void;
  onRemoveWidget: (id: AdminWidgetId) => void;
  getWidgetTitle: (w: DashboardWidgetDefinition) => string;
  renderWidget: (id: AdminWidgetId) => React.ReactNode;
  labels: {
    dragToMove: string;
    removeWidget: string;
  };
}

export function DashboardGrid({
  layouts,
  activeWidgets,
  isEditing,
  isRtl,
  rowHeight = 56,
  margin = [12, 12],
  onLayoutsChange,
  onRemoveWidget,
  getWidgetTitle,
  renderWidget,
  labels,
}: DashboardGridProps) {
  const { width, containerRef, mounted } = useContainerWidth({
    measureBeforeMount: true,
  });

  const breakpoint = useMemo(
    () => getBreakpointFromWidth(DASHBOARD_BREAKPOINTS, width) as DashboardBreakpoint,
    [width]
  );
  const cols = DASHBOARD_COLS[breakpoint];

  const activeLayout = useMemo(() => {
    const bpLayout = layouts[breakpoint];
    if (bpLayout && bpLayout.length > 0) {
      return bpLayout;
    }
    return findOrGenerateResponsiveLayout(
      layouts,
      DASHBOARD_BREAKPOINTS,
      breakpoint,
      breakpoint,
      cols,
      verticalCompactor
    );
  }, [layouts, breakpoint, cols]);

  const gridConfig = useMemo(
    () => ({
      cols,
      rowHeight,
      margin: [margin[0], margin[1]] as [number, number],
      containerPadding: [0, 0] as [number, number],
    }),
    [cols, rowHeight, margin]
  );

  const dragConfig = useMemo(
    () => ({
      enabled: isEditing,
      handle: ".esp-rgl-drag-handle",
      cancel: "button, a, input, select, textarea, .esp-rgl-no-drag",
    }),
    [isEditing]
  );

  const resizeConfig = useMemo(
    () => ({
      enabled: isEditing,
      handles: ["se", "e", "s"] as Array<"se" | "e" | "s">,
    }),
    [isEditing]
  );

  const handleResizeStop = useCallback(() => {
    requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"));
    });
  }, []);

  const handleLayoutChange = useCallback(
    (nextBpLayout: Layout) => {
      if (!isEditing) return;
      onLayoutsChange({
        ...layouts,
        [breakpoint]: nextBpLayout,
      });
      handleResizeStop();
    },
    [isEditing, layouts, breakpoint, onLayoutsChange, handleResizeStop]
  );

  return (
    <div ref={containerRef} dir="ltr" className="w-full min-w-0">
      {mounted && width > 0 && (
        <GridLayout
          width={width}
          gridConfig={gridConfig}
          layout={activeLayout}
          compactor={verticalCompactor}
          dragConfig={dragConfig}
          resizeConfig={resizeConfig}
          onLayoutChange={handleLayoutChange}
          onResize={handleResizeStop}
          onResizeStop={handleResizeStop}
          className={cn("esp-rgl-grid", isEditing && "esp-rgl-editing")}
        >
          {activeWidgets.map((widget) => (
            <div key={widget.id} className="min-w-0 min-h-0">
              <DashboardWidget
                title={getWidgetTitle(widget)}
                isEditing={isEditing}
                isRtl={isRtl}
                dragTooltip={labels.dragToMove}
                removeTooltip={labels.removeWidget}
                onRemove={() => onRemoveWidget(widget.id)}
              >
                {renderWidget(widget.id)}
              </DashboardWidget>
            </div>
          ))}
        </GridLayout>
      )}
    </div>
  );
}
