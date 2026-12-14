// src/components/ui/interactions/TiltCard.tsx
"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import {
  ESP_INTENSITY_SCALE,
  useInteractionCapabilities,
  type HoverEffectConfig,
} from "@/lib/animations/hover-system";

export interface TiltCardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    HoverEffectConfig {
  children: React.ReactNode;
  /** CSS perspective in px (default: 900) */
  perspective?: number;
}

/**
 * Subtle enterprise 3D tilt card using MotionValues + useSpring.
 * Zero React re-renders during pointer movement; disabled on touch & reduced-motion.
 */
export const TiltCard = React.forwardRef<HTMLDivElement, TiltCardProps>(
  function TiltCard(
    {
      children,
      className,
      intensity = "subtle",
      disabled = false,
      perspective = 900,
      onPointerMove,
      onPointerLeave,
      ...props
    },
    ref
  ) {
    const { allowPointerEffects } = useInteractionCapabilities(disabled);
    const maxDeg = ESP_INTENSITY_SCALE[intensity].tiltDeg;

    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const springCfg = { stiffness: 220, damping: 24, mass: 0.5 };
    const normX = useSpring(rawX, springCfg);
    const normY = useSpring(rawY, springCfg);

    const rotateY = useTransform(normX, [-0.5, 0.5], [-maxDeg, maxDeg]);
    const rotateX = useTransform(normY, [-0.5, 0.5], [maxDeg, -maxDeg]);

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (allowPointerEffects) {
        const rect = e.currentTarget.getBoundingClientRect();
        rawX.set((e.clientX - rect.left) / rect.width - 0.5);
        rawY.set((e.clientY - rect.top) / rect.height - 0.5);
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
        style={{ perspective }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn("relative", className)}
        {...props}
      >
        <motion.div
          style={allowPointerEffects ? { rotateX, rotateY, transformStyle: "preserve-3d" } : undefined}
          className="h-full w-full transform-gpu"
        >
          {children}
        </motion.div>
      </div>
    );
  }
);
