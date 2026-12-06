"use client";

import React from "react";
import { useLocale } from "next-intl";
import { AnimatedHamburger } from "@/components/ui/animated-hamburger";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ModuleSidebarToggleProps {
  isOpen: boolean;
  onToggle: () => void;
  className?: string;
}

/**
 * Dedicated hamburger toggle for module-level sidebars (separate from AppHeader's global SideMenu).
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
        "bg-foreground/[0.04] hover:bg-foreground/[0.09] text-foreground/75 hover:text-foreground border border-border/40 hover:border-border/70",
        isOpen ? "w-full h-[42px]" : "w-[42px] h-[42px]",
        className
      )}
    >
      <div className="size-[42px] shrink-0 flex items-center justify-center">
        <AnimatedHamburger isOpen={isOpen} />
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
      <AnimatedHamburger isOpen={false} />
    </button>
  );
}
