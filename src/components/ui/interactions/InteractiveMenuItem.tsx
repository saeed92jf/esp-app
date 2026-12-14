// src/components/ui/interactions/InteractiveMenuItem.tsx
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import {
  useInteractionCapabilities,
  type HoverEffectConfig,
} from "@/lib/animations/hover-system";

export interface InteractiveMenuItemProps
  extends React.HTMLAttributes<HTMLDivElement>,
    HoverEffectConfig {
  children: React.ReactNode;
  active?: boolean;
  /** Optional subtle horizontal nudge of inner content on hover */
  nudge?: boolean;
  rtl?: boolean;
}

/**
 * Enterprise navigation & dropdown menu item interaction container.
 * Uses GPU-composited background fill + optional directional nudge.
 */
export const InteractiveMenuItem = React.forwardRef<HTMLDivElement, InteractiveMenuItemProps>(
  function InteractiveMenuItem(
    {
      children,
      className,
      active = false,
      nudge = false,
      rtl = false,
      activation = "both",
      disabled = false,
      ...props
    },
    ref
  ) {
    const { allowMotion } = useInteractionCapabilities(disabled);

    const nudgeClass =
      allowMotion && nudge
        ? rtl
          ? "hover:-translate-x-0.5 focus-visible:-translate-x-0.5"
          : "hover:translate-x-0.5 focus-visible:translate-x-0.5"
        : "";

    return (
      <div
        ref={ref}
        className={cn(
          "group relative flex items-center rounded-xl transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] transform-gpu",
          (activation === "hover" || activation === "both") &&
            "hover:bg-accent/90 hover:text-accent-foreground",
          (activation === "focus" || activation === "both") &&
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:bg-accent/90",
          active && "bg-primary/10 text-primary font-medium",
          nudgeClass,
          disabled && "pointer-events-none opacity-50",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
