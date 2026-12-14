// src/components/ui/interactions/HoverButton.tsx
"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ESP_DURATION,
  ESP_EASING,
  ESP_INTENSITY_SCALE,
  resolveEasing,
  useInteractionCapabilities,
  type HoverEffectConfig,
} from "@/lib/animations/hover-system";

export interface HoverButtonProps
  extends React.ComponentProps<typeof Button>,
    HoverEffectConfig {
  /** Subtle lift on hover (default: false for crisp inline alignment) */
  lift?: boolean;
}

/**
 * Wraps the design-system `<Button>` with tactile Motion hover & press micro-interactions.
 * Preserves all Button variants, box-border sizing, and accessibility semantics.
 */
export const HoverButton = React.forwardRef<HTMLButtonElement, HoverButtonProps>(
  function HoverButton(
    {
      children,
      className,
      intensity = "subtle",
      duration = ESP_DURATION.instant,
      easing = ESP_EASING.snappy,
      activation = "both",
      disabled = false,
      lift = false,
      ...buttonProps
    },
    ref
  ) {
    const isDisabled = Boolean(disabled);
    const { allowMotion } = useInteractionCapabilities(isDisabled);
    const scaleCfg = ESP_INTENSITY_SCALE[intensity];
    const resolvedEase = resolveEasing(easing);

    const activeState = allowMotion
      ? {
          y: lift ? scaleCfg.liftY * 0.6 : 0,
          scale: scaleCfg.scale,
        }
      : undefined;

    const enableHover = activation === "hover" || activation === "both";
    const enableFocus = activation === "focus" || activation === "both";

    return (
      <motion.span
        className="inline-flex transform-gpu"
        whileHover={enableHover ? activeState : undefined}
        whileFocus={enableFocus ? activeState : undefined}
        whileTap={allowMotion ? { scale: scaleCfg.pressScale } : undefined}
        transition={{ duration, ease: resolvedEase }}
      >
        <Button ref={ref} disabled={isDisabled} className={cn(className)} {...buttonProps}>
          {children}
        </Button>
      </motion.span>
    );
  }
);
