// src/components/ui/interactions/GlareEffect.tsx
"use client";

import * as React from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import {
  ESP_INTENSITY_SCALE,
  useInteractionCapabilities,
  type HoverEffectConfig,
} from "@/lib/animations/hover-system";

export interface GlareEffectProps
  extends React.HTMLAttributes<HTMLDivElement>,
    HoverEffectConfig {
  children: React.ReactNode;
  /** Glare sheen size in percent (default: 55) */
  sizePercent?: number;
}

/**
 * React Bits-inspired specular glare sheen overlay on hover.
 * Zero React re-renders during pointer movement; disabled on touch & reduced-motion.
 */
export const GlareEffect = React.forwardRef<HTMLDivElement, GlareEffectProps>(
  function GlareEffect(
    {
      children,
      className,
      intensity = "subtle",
      activation = "hover",
      disabled = false,
      sizePercent = 55,
      onPointerMove,
      onPointerEnter,
      onPointerLeave,
      ...props
    },
    ref
  ) {
    const { allowPointerEffects } = useInteractionCapabilities(disabled);
    const alpha = ESP_INTENSITY_SCALE[intensity].glareAlpha;

    const pctX = useMotionValue(50);
    const pctY = useMotionValue(50);
    const opacity = useMotionValue(activation === "always" ? 1 : 0);

    const background = useMotionTemplate`radial-gradient(${sizePercent}% ${sizePercent}% at ${pctX}% ${pctY}%, rgba(255, 255, 255, ${alpha}), transparent 70%)`;

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (allowPointerEffects) {
        const rect = e.currentTarget.getBoundingClientRect();
        pctX.set(((e.clientX - rect.left) / rect.width) * 100);
        pctY.set(((e.clientY - rect.top) / rect.height) * 100);
      }
      onPointerMove?.(e);
    };

    const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
      if (allowPointerEffects && (activation === "hover" || activation === "both" || activation === "always")) {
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
        className={cn("relative overflow-hidden", className)}
        {...props}
      >
        {children}
        {allowPointerEffects && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300"
            style={{ background, opacity }}
          />
        )}
      </div>
    );
  }
);
