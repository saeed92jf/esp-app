// src/components/ui/interactions/MagneticElement.tsx
"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { cn } from "@/lib/utils";
import {
  ESP_INTENSITY_SCALE,
  useInteractionCapabilities,
  type HoverEffectConfig,
} from "@/lib/animations/hover-system";

export interface MagneticElementProps
  extends React.HTMLAttributes<HTMLDivElement>,
    HoverEffectConfig {
  children: React.ReactNode;
}

/**
 * React Bits-inspired subtle magnetic pull toward the pointer.
 * Uses MotionValue + useSpring (zero React re-renders on pointermove).
 * Clamped to enterprise-safe pixel offsets and disabled on touch/reduced-motion.
 */
export const MagneticElement = React.forwardRef<HTMLDivElement, MagneticElementProps>(
  function MagneticElement(
    {
      children,
      className,
      intensity = "subtle",
      disabled = false,
      onPointerMove,
      onPointerLeave,
      ...props
    },
    ref
  ) {
    const { allowPointerEffects } = useInteractionCapabilities(disabled);
    const maxPull = ESP_INTENSITY_SCALE[intensity].magnetPx;

    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const springCfg = { stiffness: 260, damping: 20, mass: 0.4 };
    const x = useSpring(rawX, springCfg);
    const y = useSpring(rawY, springCfg);

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (allowPointerEffects) {
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;
        rawX.set(relX * maxPull * 2);
        rawY.set(relY * maxPull * 2);
      }
      onPointerMove?.(e);
    };

    const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
      rawX.set(0);
      rawY.set(0);
      onPointerLeave?.(e);
    };

    return (
      <div
        ref={ref}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn("inline-flex", className)}
        {...props}
      >
        <motion.div style={allowPointerEffects ? { x, y } : undefined} className="inline-flex transform-gpu">
          {children}
        </motion.div>
      </div>
    );
  }
);
