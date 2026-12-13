"use client";

import React from "react";
import { DotsSixVertical as GripVertical, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface WidgetHeaderProps {
  title: string;
  isEditing: boolean;
  dragTooltip: string;
  removeTooltip: string;
  onRemove?: () => void;
}

export function WidgetHeader({
  title,
  isEditing,
  dragTooltip,
  removeTooltip,
  onRemove,
}: WidgetHeaderProps) {
  if (!isEditing) return null;

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex items-center justify-between gap-2 px-2.5 py-1 bg-primary/8 border-b border-primary/20 shrink-0 select-none">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="esp-rgl-drag-handle flex items-center gap-1.5 min-w-0 flex-1 cursor-grab active:cursor-grabbing text-primary">
              <GripVertical className="size-3.5 shrink-0" />
              <span className="text-[11px] font-bold truncate">{title}</span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-[11px]">
            {dragTooltip}
          </TooltipContent>
        </Tooltip>

        {onRemove && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove();
                }}
                aria-label={removeTooltip}
                className="esp-rgl-no-drag size-5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer shrink-0"
              >
                <X className="size-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-[11px]">
              {removeTooltip}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  );
}
