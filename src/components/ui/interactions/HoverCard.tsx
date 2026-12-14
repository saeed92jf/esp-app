// src/components/ui/interactions/HoverCard.tsx
"use client";

import * as React from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";
import {
  ESP_DURATION,
  ESP_EASING,
  ESP_INTENSITY_SCALE,
  resolveEasing,
  useInteractionCapabilities,
  type HoverEffectConfig,
} from "@/lib/animations/hover-system";

export interface HoverCardProps
  extends Omit<HTMLMotionProps<"div">, "children">,
    HoverEffectConfig {
  children: React.ReactNode;
  /** Lift vertically on hover/focus (default: true) */
  lift?: boolean;
  /** Subtle scale on hover/focus (default: false) */
  scaleOnHover?: boolean;
}

/**
 * Enterprise-grade interactive card surface with GPU-composited lift/scale micro-interaction.
 * Note: Distinct from Radix HoverCard tooltip primitive (`@/components/ui/hover-card`).
 */
export const HoverCard = React.forwardRef<HTMLDivElement, HoverCardProps>(
  function HoverCard(
    {
      children,
      className,
      intensity = "subtle",
      duration = ESP_DURATION.fast,
      easing = ESP_EASING.standard,
      activation = "both",
      disabled = false,
      lift = true,
      scaleOnHover = false,
      ...props
    },
    ref
  ) {
    const { allowMotion } = useInteractionCapabilities(disabled);
    const scaleCfg = ESP_INTENSITY_SCALE[intensity];
    const resolvedEase = resolveEasing(easing);

    const activeState = allowMotion
      ? {
          y: lift ? scaleCfg.liftY : 0,
          scale: scaleOnHover ? scaleCfg.scale : 1,
        }
      : undefined;

    const enableHover = activation === "hover" || activation === "both";
    const enableFocus = activation === "focus" || activation === "both";

    return (
      <motion.div
        ref={ref}
        whileHover={enableHover ? activeState : undefined}
        whileFocus={enableFocus ? activeState : undefined}
        whileTap={allowMotion ? { scale: scaleCfg.pressScale } : undefined}
        animate={activation === "always" ? activeState : undefined}
        transition={{ duration, ease: resolvedEase }}
        className={cn(
          "transform-gpu transition-[border-color,box-shadow,background-color] duration-200",
          "hover:border-primary/35 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          className
        )}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);
