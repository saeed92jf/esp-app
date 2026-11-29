"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { WidgetHeader } from "./WidgetHeader";

export interface DashboardWidgetProps {
  title: string;
  isEditing: boolean;
  isRtl?: boolean;
  dragTooltip: string;
  removeTooltip: string;
  onRemove?: () => void;
  children: React.ReactNode;
}

export const DashboardWidget = React.memo(function DashboardWidget({
  title,
  isEditing,
  isRtl = false,
  dragTooltip,
  removeTooltip,
  onRemove,
  children,
}: DashboardWidgetProps) {
  return (
    <Card
      dir={isRtl ? "rtl" : "ltr"}
      className={cn(
        "h-full w-full p-0 gap-0 rounded-2xl border-border/60 bg-card/85 backdrop-blur-md shadow-xs overflow-hidden flex flex-col transition-shadow",
        isEditing &&
          "ring-1 ring-primary/35 border-primary/40 shadow-md"
      )}
    >
      <WidgetHeader
        title={title}
        isEditing={isEditing}
        dragTooltip={dragTooltip}
        removeTooltip={removeTooltip}
        onRemove={onRemove}
      />
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {children}
      </div>
    </Card>
  );
});
