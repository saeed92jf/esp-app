// src/components/ui/interactions/AnimatedBorder.tsx
"use client";

import * as React from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import {
  ESP_INTENSITY_SCALE,
  useInteractionCapabilities,
  type HoverEffectConfig,
} from "@/lib/animations/hover-system";

export interface AnimatedBorderProps
  extends React.HTMLAttributes<HTMLDivElement>,
    HoverEffectConfig {
  children: React.ReactNode;
  /** Border accent RGB triplet (defaults to ESP brand blue: "2, 132, 199") */
  borderRgb?: string;
}

/**
 * Pointer-tracked perimeter border glow without continuous animation loops.
 * Respects touch devices, keyboard focus-within, and prefers-reduced-motion.
 */
export const AnimatedBorder = React.forwardRef<HTMLDivElement, AnimatedBorderProps>(
  function AnimatedBorder(
    {
      children,
      className,
      intensity = "medium",
      activation = "both",
      disabled = false,
      borderRgb = "2, 132, 199",
      onPointerMove,
      onPointerEnter,
      onPointerLeave,
      ...props
    },
    ref
  ) {
    const { allowPointerEffects } = useInteractionCapabilities(disabled);
    const alpha = ESP_INTENSITY_SCALE[intensity].borderAlpha;

    const mouseX = useMotionValue(-999);
    const mouseY = useMotionValue(-999);
    const opacity = useMotionValue(activation === "always" ? 1 : 0);

    const borderGradient = useMotionTemplate`radial-gradient(200px circle at ${mouseX}px ${mouseY}px, rgba(${borderRgb}, ${alpha}), transparent 70%)`;

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (allowPointerEffects) {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseX.set(e.clientX - rect.left);
        mouseY.set(e.clientY - rect.top);
      }
      onPointerMove?.(e);
    };

    const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
      if (allowPointerEffects) {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseX.set(e.clientX - rect.left);
        mouseY.set(e.clientY - rect.top);
        opacity.set(1);
      }
      onPointerEnter?.(e);
    };

    const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
      if (activation !== "always") {
        opacity.set(0);
      }
      onPointerLeave?.(e);
    };

    return (
      <div
        ref={ref}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        className={cn(
          "group relative rounded-2xl p-[1px] bg-border/70 transition-colors duration-200",
          (activation === "focus" || activation === "both") && "focus-within:bg-primary/60",
          className
        )}
        {...props}
      >
        {allowPointerEffects && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
            style={{ background: borderGradient, opacity }}
          />
        )}
        <div className="relative z-10 h-full w-full rounded-[calc(theme(borderRadius.2xl)-1px)] bg-card">
          {children}
        </div>
      </div>
    );
  }
);
