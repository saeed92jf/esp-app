"use client";

import React from "react";
import { useLocale } from "next-intl";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Custom animated sidebar-rail icon (distinct from the header's global 3-line hamburger).
 * Automatically mirrors in RTL and smoothly animates the rail width & chevron direction.
 */
function AnimatedSidebarRailIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-[18px] rtl:-scale-x-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
    >
      {/* Outer panel frame */}
      <rect x="3" y="4" width="18" height="16" rx="3.5" className="opacity-85" />
      {/* Animated sidebar fill */}
      <rect
        x="4"
        y="5"
        height="14"
        rx="2"
        fill="currentColor"
        stroke="none"
        className="transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          width: isOpen ? 6.5 : 4,
          opacity: isOpen ? 0.28 : 0.14,
        }}
      />
      {/* Vertical sidebar divider line */}
      <line
        x1={8.5}
        x2={8.5}
        y1="4.5"
        y2="19.5"
        className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          transform: isOpen ? "translateX(2.5px)" : "translateX(0px)",
        }}
      />
      {/* Directional chevron that smoothly flips & slides between expand/collapse */}
      <path
        d="M14.2 9.5L16.7 12L14.2 14.5"
        className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] origin-[15.4px_12px]"
        style={{
          transform: isOpen ? "rotate(180deg) translateX(-0.8px)" : "rotate(0deg)",
        }}
      />
    </svg>
  );
}

interface ModuleSidebarToggleProps {
  isOpen: boolean;
  onToggle: () => void;
  className?: string;
}

/**
 * Dedicated sidebar-rail toggle for module-level sidebars (separate from AppHeader's global SideMenu).
 * Expects to be rendered inside a <TooltipProvider> within the module's <aside> <nav>.
 */
export function ModuleSidebarToggle({
  isOpen,
  onToggle,
  className,
}: ModuleSidebarToggleProps) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const label = isOpen
    ? isFa
      ? "بستن منوی بخش"
      : "Collapse menu"
    : isFa
      ? "منوی بخش"
      : "Section menu";

  const buttonEl = (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={isOpen}
      className={cn(
        "group relative flex items-center rounded-full outline-none cursor-pointer select-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden shrink-0",
        isOpen
          ? "w-full h-[42px] bg-primary/10 hover:bg-primary/15 text-primary border border-primary/25"
          : "w-[42px] h-[42px] bg-foreground/[0.04] hover:bg-foreground/[0.09] text-foreground/75 hover:text-foreground border border-border/40 hover:border-border/70",
        className
      )}
    >
      <div className="size-[42px] shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
        <AnimatedSidebarRailIcon isOpen={isOpen} />
      </div>
      <span
        className={cn(
          "inline-block text-xs font-medium whitespace-nowrap truncate overflow-hidden transition-all duration-300 select-none",
          isOpen
            ? "opacity-100 max-w-[170px] pe-3 ps-1"
            : "opacity-0 max-w-0 pe-0 ps-0 pointer-events-none"
        )}
      >
        {label}
      </span>
    </button>
  );

  if (!isOpen) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{buttonEl}</TooltipTrigger>
        <TooltipContent side={isFa ? "left" : "right"} className="text-xs font-medium">
          {label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return buttonEl;
}

/**
 * Compact mobile-only trigger to open a module's local sidebar when collapsed on <md screens.
 */
export function ModuleMobileSidebarTrigger({
  isOpen,
  onOpen,
  className,
}: {
  isOpen: boolean;
  onOpen: () => void;
  className?: string;
}) {
  const locale = useLocale();
  const isFa = locale === "fa";
  if (isOpen) return null;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={isFa ? "باز کردن منوی بخش" : "Open section menu"}
      className={cn(
        "md:hidden fixed top-[calc(var(--header-height)+10px)] start-3 z-20 size-9 rounded-full flex items-center justify-center bg-card/90 backdrop-blur-md border border-border/60 shadow-md text-foreground/80 hover:text-primary transition-colors cursor-pointer",
        className
      )}
    >
      <AnimatedSidebarRailIcon isOpen={false} />
    </button>
  );
}
