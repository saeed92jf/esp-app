// src/components/ui/interactions/HoverIcon.tsx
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

export type HoverIconVariant = "scale" | "nudge-end" | "nudge-up" | "tilt" | "none";

export interface HoverIconProps
  extends Omit<HTMLMotionProps<"span">, "children">,
    HoverEffectConfig {
  children: React.ReactNode;
  variant?: HoverIconVariant;
  /** Invert nudge direction for RTL layouts */
  rtl?: boolean;
}

/**
 * GPU-composited micro-interaction wrapper for Phosphor icons.
 */
export const HoverIcon = React.forwardRef<HTMLSpanElement, HoverIconProps>(
  function HoverIcon(
    {
      children,
      className,
      variant = "scale",
      rtl = false,
      intensity = "subtle",
      duration = ESP_DURATION.fast,
      easing = ESP_EASING.snappy,
      activation = "both",
      disabled = false,
      ...props
    },
    ref
  ) {
    const { allowMotion } = useInteractionCapabilities(disabled);
    const scaleCfg = ESP_INTENSITY_SCALE[intensity];
    const resolvedEase = resolveEasing(easing);

    const getHoverTarget = () => {
      if (!allowMotion || variant === "none") return undefined;
      switch (variant) {
        case "nudge-end":
          return { x: rtl ? -scaleCfg.iconNudgePx : scaleCfg.iconNudgePx };
        case "nudge-up":
          return { y: -scaleCfg.iconNudgePx };
        case "tilt":
          return { scale: scaleCfg.iconScale, rotate: rtl ? -8 : 8 };
        case "scale":
        default:
          return { scale: scaleCfg.iconScale };
      }
    };

    const target = getHoverTarget();
    const enableHover = activation === "hover" || activation === "both";
    const enableFocus = activation === "focus" || activation === "both";

    return (
      <motion.span
        ref={ref}
        whileHover={enableHover ? target : undefined}
        whileFocus={enableFocus ? target : undefined}
        animate={activation === "always" ? target : undefined}
        transition={{ duration, ease: resolvedEase }}
        className={cn("inline-flex items-center justify-center shrink-0 transform-gpu", className)}
        {...props}
      >
        {children}
      </motion.span>
    );
  }
);
