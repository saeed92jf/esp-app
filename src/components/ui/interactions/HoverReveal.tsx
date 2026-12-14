// src/components/ui/interactions/HoverReveal.tsx
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import {
  useInteractionCapabilities,
  type HoverEffectConfig,
} from "@/lib/animations/hover-system";

export interface HoverRevealProps
  extends React.HTMLAttributes<HTMLDivElement>,
    HoverEffectConfig {
  children: React.ReactNode;
  /** Direction of reveal micro-translation */
  direction?: "up" | "down" | "none";
}

/**
 * Smoothly reveals secondary controls or metadata on parent `.group` hover or focus-within.
 * Uses pure GPU opacity + transform with zero layout shift.
 */
export const HoverReveal = React.forwardRef<HTMLDivElement, HoverRevealProps>(
  function HoverReveal(
    {
      children,
      className,
      direction = "up",
      activation = "both",
      disabled = false,
      ...props
    },
    ref
  ) {
    const { allowMotion, canHover } = useInteractionCapabilities(disabled);

    if (activation === "always" || !canHover || disabled) {
      return (
        <div ref={ref} className={cn("opacity-100", className)} {...props}>
          {children}
        </div>
      );
    }

    const translateClass =
      !allowMotion || direction === "none"
        ? ""
        : direction === "up"
          ? "translate-y-1 group-hover:translate-y-0 group-focus-within:translate-y-0"
          : "-translate-y-1 group-hover:translate-y-0 group-focus-within:translate-y-0";

    const visibilityClass =
      activation === "focus"
        ? "opacity-0 group-focus-within:opacity-100"
        : activation === "hover"
          ? "opacity-0 group-hover:opacity-100"
          : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100";

    return (
      <div
        ref={ref}
        className={cn(
          "transform-gpu transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          visibilityClass,
          translateClass,
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
