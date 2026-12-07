"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface AnimatedSuccessCheckProps {
  /** Diameter of the checkmark in pixels (default: 88) */
  size?: number;
  /** Custom extra classes for outer container */
  className?: string;
  /** Color class for the stroke (default: emerald) */
  color?: string;
}

/**
 * AnimatedSuccessCheck
 *
 * Signature animated completion indicator:
 * 1. Outer circular ring draws smoothly clockwise.
 * 2. Bold checkmark strokes fluidly inside the ring.
 * 3. Subtle concentric ring wave and badge heartbeat pulse continuously after completion.
 */
export function AnimatedSuccessCheck({
  size = 88,
  className,
  color = "text-emerald-500 dark:text-emerald-400",
}: AnimatedSuccessCheckProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={cn(
        "relative flex items-center justify-center shrink-0 select-none",
        className
      )}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Success"
    >
      {/* 1. Ambient breathing glow after ring & check appear */}
      <motion.div
        initial={prefersReducedMotion ? { scale: 1, opacity: 0.24 } : { scale: 0.65, opacity: 0 }}
        animate={
          prefersReducedMotion
            ? { scale: 1, opacity: 0.24 }
            : { scale: [0.95, 1.18, 0.95], opacity: [0.2, 0.42, 0.2] }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0.2 }
            : { delay: 0.8, duration: 2.3, repeat: Infinity, ease: "easeInOut" }
        }
        className="absolute inset-0 rounded-full bg-emerald-500/30 dark:bg-emerald-400/25 blur-xl pointer-events-none"
      />

      {/* 2. Expanding outer pulse ring wave after draw-in */}
      {!prefersReducedMotion && (
        <motion.span
          aria-hidden="true"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: [0.92, 1.02, 1.44], opacity: [0, 0.55, 0] }}
          transition={{
            delay: 0.82,
            duration: 1.7,
            times: [0, 0.16, 1],
            repeat: Infinity,
            repeatDelay: 0.65,
            ease: "easeOut",
          }}
          className="absolute inset-1 rounded-full border-2 border-emerald-500/45 dark:border-emerald-400/40 pointer-events-none"
        />
      )}

      {/* 3. Entrance + gentle repeating pulse for the circular backing, ring, and checkmark */}
      <motion.div
        initial={prefersReducedMotion ? { scale: 1, opacity: 1 } : { scale: 0.82, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full h-full flex items-center justify-center"
      >
        <motion.div
          animate={prefersReducedMotion ? { scale: 1 } : { scale: [1, 1.055, 1] }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  delay: 0.82,
                  duration: 1.05,
                  repeat: Infinity,
                  repeatDelay: 1.3,
                  ease: "easeInOut",
                }
          }
          className="relative w-full h-full flex items-center justify-center"
        >
          {/* Soft circular backing */}
          <div className="absolute inset-1 rounded-full bg-emerald-500/12 dark:bg-emerald-500/15 border border-emerald-500/25 shadow-inner" />

          {/* Crisp SVG ring + big checkmark */}
          <svg
            width={size}
            height={size}
            viewBox="0 0 72 72"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={cn("relative z-10", color)}
          >
            {/* Outer Ring drawn clockwise from 12 o'clock */}
            <motion.circle
              cx="36"
              cy="36"
              r="30"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.6"
              strokeLinecap="round"
              style={{
                transformOrigin: "center",
                transform: "rotate(-90deg)",
              }}
              initial={prefersReducedMotion ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                pathLength: { duration: 0.48, ease: [0.16, 1, 0.3, 1] },
                opacity: { duration: 0.14 },
              }}
            />

            {/* Large Checkmark drawn right after ring sweeps */}
            <motion.path
              d="M21.5 37.5 L31.5 47.5 L50.5 25.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="4.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={prefersReducedMotion ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                pathLength: {
                  duration: 0.36,
                  delay: prefersReducedMotion ? 0 : 0.34,
                  ease: [0.16, 1, 0.3, 1],
                },
                opacity: {
                  duration: 0.1,
                  delay: prefersReducedMotion ? 0 : 0.34,
                },
              }}
            />
          </svg>
        </motion.div>
      </motion.div>
    </div>
  );
}
