// src/components/ui/animated-hamburger.tsx
"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { cn } from "@/lib/utils";

export interface AnimatedHamburgerProps {
  /** Whether the menu is currently open */
  isOpen: boolean;
  /** Optional class name for the outer container */
  className?: string;
  /** Custom line/color class (default: "text-current") */
  lineClassName?: string;
}

const ROW_TOP_POSITIONS = ["top-[23%]", "top-1/2", "top-[77%]"] as const;

/**
 * Animated Side Menu Trigger Icon (100% GPU-composited CSS transforms):
 * - Closed: Three balanced vertical dots centered inside the trigger box.
 * - Open: Dots glide to the opening edge while three staggered rounded lines expand outward.
 */
export function AnimatedHamburger({
  isOpen,
  className,
  lineClassName,
}: AnimatedHamburgerProps) {
  let isRtl = true;
  try {
    const locale = useLocale();
    isRtl = locale === "fa";
  } catch {
    if (typeof document !== "undefined") {
      isRtl = document.documentElement.dir === "rtl";
    }
  }

  return (
    <div
      className={cn(
        "relative size-[20px] sm:size-[22px] select-none pointer-events-none",
        lineClassName,
        className
      )}
      aria-hidden="true"
    >
      {ROW_TOP_POSITIONS.map((topClass, idx) => (
        <span
          key={topClass}
          className={cn(
            "absolute inset-x-0 -translate-y-1/2 flex items-center justify-center",
            topClass
          )}
        >
          {/* Dot */}
          <span
            style={{
              transform: isOpen
                ? `translate3d(${isRtl ? 6.2 : -6.2}px, 0, 0) scale(0.86)`
                : "translate3d(0, 0, 0) scale(1)",
            }}
            className="size-[4px] sm:size-[4.3px] rounded-full bg-current will-change-transform transition-transform duration-[155ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />

          {/* Shooting horizontal line */}
          <span
            style={{
              transform: isOpen
                ? "translate3d(0, 0, 0) scaleX(1)"
                : `translate3d(${isRtl ? 3 : -3}px, 0, 0) scaleX(0)`,
              transitionDelay: `${isOpen ? idx * 18 : (2 - idx) * 12}ms`,
            }}
            className={cn(
              "absolute h-[2px] w-[44%] rounded-full bg-current will-change-[transform,opacity] transition-[transform,opacity] motion-reduce:transition-none",
              isRtl ? "right-[38%] origin-right" : "left-[38%] origin-left",
              isOpen
                ? "opacity-100 duration-[155ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                : "opacity-0 duration-[115ms] ease-out"
            )}
          />
        </span>
      ))}
    </div>
  );
}

// Keep export alias
export { AnimatedHamburger as CellNucleusMenuIcon };
