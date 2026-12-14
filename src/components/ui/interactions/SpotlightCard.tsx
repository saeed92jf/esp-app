// src/components/ui/interactions/SpotlightCard.tsx
"use client";

import * as React from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import {
  ESP_INTENSITY_SCALE,
  useInteractionCapabilities,
  type HoverEffectConfig,
} from "@/lib/animations/hover-system";

export interface SpotlightCardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    HoverEffectConfig {
  children: React.ReactNode;
  /** Spotlight radius in pixels (default: 260) */
  radius?: number;
  /** RGB triplet for spotlight tint (defaults to ESP brand blue: "2, 132, 199") */
  spotlightRgb?: string;
}

/**
 * React Bits-inspired pointer-tracking radial spotlight card.
 * Uses MotionValues so pointer movement never triggers React re-renders.
 * Automatically disabled on touch devices and prefers-reduced-motion.
 */
export const SpotlightCard = React.forwardRef<HTMLDivElement, SpotlightCardProps>(
  function SpotlightCard(
    {
      children,
      className,
      intensity = "medium",
      activation = "hover",
      disabled = false,
      radius = 260,
      spotlightRgb = "2, 132, 199",
      onPointerMove,
      onPointerEnter,
      onPointerLeave,
      ...props
    },
    ref
  ) {
    const { allowPointerEffects } = useInteractionCapabilities(disabled);
    const alpha = ESP_INTENSITY_SCALE[intensity].spotlightAlpha;

    const mouseX = useMotionValue(-999);
    const mouseY = useMotionValue(-999);
    const opacity = useMotionValue(activation === "always" ? 1 : 0);

    const background = useMotionTemplate`radial-gradient(${radius}px circle at ${mouseX}px ${mouseY}px, rgba(${spotlightRgb}, ${alpha}), transparent 75%)`;

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (allowPointerEffects) {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseX.set(e.clientX - rect.left);
        mouseY.set(e.clientY - rect.top);
      }
      onPointerMove?.(e);
    };

    const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
      if (allowPointerEffects && (activation === "hover" || activation === "both" || activation === "always")) {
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
          "group relative overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground transition-colors duration-200 hover:border-primary/40",
          className
        )}
        {...props}
      >
        {allowPointerEffects && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300"
            style={{ background, opacity }}
          />
        )}
        <div className="relative z-10 h-full">{children}</div>
      </div>
    );
  }
);
