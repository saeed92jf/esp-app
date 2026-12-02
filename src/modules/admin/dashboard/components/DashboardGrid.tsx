"use client";

import React, { useCallback } from "react";
import {
  ResponsiveGridLayout,
  useContainerWidth,
  verticalCompactor,
  type ResponsiveLayouts,
} from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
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
    initialWidth: 1200,
  });

  const handleResizeStop = useCallback(() => {
    requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"));
    });
  }, []);

  return (
    <div ref={containerRef} dir="ltr" className="w-full min-w-0">
      {mounted && (
        <ResponsiveGridLayout<DashboardBreakpoint>
          width={width}
          breakpoints={DASHBOARD_BREAKPOINTS}
          cols={DASHBOARD_COLS}
          layouts={layouts}
          rowHeight={rowHeight}
          margin={margin}
          containerPadding={[0, 0]}
          compactor={verticalCompactor}
          dragConfig={{
            enabled: isEditing,
            handle: ".esp-rgl-drag-handle",
            cancel: "button, a, input, select, textarea, .esp-rgl-no-drag",
          }}
          resizeConfig={{
            enabled: isEditing,
            handles: ["se", "e", "s"],
          }}
          onLayoutChange={(_current, allLayouts) => {
            if (!isEditing) return;
            onLayoutsChange(allLayouts);
            handleResizeStop();
          }}
          onResize={handleResizeStop}
          onResizeStop={handleResizeStop}
          className="esp-rgl-grid"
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
        </ResponsiveGridLayout>
      )}
    </div>
  );
}
