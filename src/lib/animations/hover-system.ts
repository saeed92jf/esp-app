// src/lib/animations/hover-system.ts
"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

export type HoverIntensity = "subtle" | "medium" | "strong";
export type HoverActivation = "hover" | "focus" | "both" | "always";

export interface HoverEffectConfig {
  intensity?: HoverIntensity;
  duration?: number;
  easing?: readonly [number, number, number, number] | string;
  activation?: HoverActivation;
  disabled?: boolean;
}

/**
 * Standardized easing curves aligned with ESP CORE's sharp, responsive UI.
 */
export const ESP_EASING = {
  /** Crisp deceleration for hover enter and UI reveals */
  standard: [0.22, 1, 0.36, 1] as const,
  /** Fast, tactile response for buttons and icons */
  snappy: [0.2, 0, 0, 1] as const,
  /** Silky deceleration for exit/collapse and gentle surfaces */
  smooth: [0.16, 1, 0.3, 1] as const,
  /** Quick exit */
  exit: [0.4, 0, 1, 1] as const,
} as const;

/**
 * Standardized durations (in seconds for Motion, ms helpers where needed).
 */
export const ESP_DURATION = {
  instant: 0.12,
  fast: 0.18,
  normal: 0.24,
  slow: 0.36,
} as const;

export const ESP_INTENSITY_SCALE: Record<
  HoverIntensity,
  {
    liftY: number;
    scale: number;
    pressScale: number;
    magnetPx: number;
    tiltDeg: number;
    spotlightAlpha: number;
    glareAlpha: number;
    borderAlpha: number;
    iconScale: number;
    iconNudgePx: number;
  }
> = {
  subtle: {
    liftY: -1.5,
    scale: 1.01,
    pressScale: 0.985,
    magnetPx: 4,
    tiltDeg: 2.5,
    spotlightAlpha: 0.1,
    glareAlpha: 0.08,
    borderAlpha: 0.35,
    iconScale: 1.06,
    iconNudgePx: 2,
  },
  medium: {
    liftY: -3,
    scale: 1.018,
    pressScale: 0.975,
    magnetPx: 7,
    tiltDeg: 4.5,
    spotlightAlpha: 0.16,
    glareAlpha: 0.14,
    borderAlpha: 0.55,
    iconScale: 1.12,
    iconNudgePx: 3,
  },
  strong: {
    liftY: -4.5,
    scale: 1.028,
    pressScale: 0.965,
    magnetPx: 10,
    tiltDeg: 6.5,
    spotlightAlpha: 0.22,
    glareAlpha: 0.2,
    borderAlpha: 0.75,
    iconScale: 1.18,
    iconNudgePx: 4,
  },
};

export interface InteractionCapabilities {
  prefersReducedMotion: boolean;
  canHover: boolean;
  /** True when pointer-tracking / 3D effects should run */
  allowPointerEffects: boolean;
  /** True when simple opacity/color transitions are allowed */
  allowMotion: boolean;
}

/**
 * Detects user motion preference and fine-pointer capability (desktop vs touch).
 * SSR-safe: defaults to reduced/safe until hydrated on client.
 */
export function useInteractionCapabilities(disabled = false): InteractionCapabilities {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const allowMotion = !disabled && !prefersReducedMotion;
  const allowPointerEffects = allowMotion && canHover;

  return {
    prefersReducedMotion,
    canHover,
    allowPointerEffects,
    allowMotion,
  };
}

/**
 * Resolves a Motion cubic-bezier easing tuple from config.
 */
export function resolveEasing(
  easing?: HoverEffectConfig["easing"],
  fallback: readonly [number, number, number, number] = ESP_EASING.standard
) {
  if (!easing) return fallback;
  return easing as [number, number, number, number];
}
