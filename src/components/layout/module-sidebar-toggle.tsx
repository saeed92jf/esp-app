"use client";

import React from "react";
import { useLocale } from "next-intl";
import { Sling as Hamburger } from "hamburger-react";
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
 * Dedicated Sling hamburger toggle for module-level sidebars (separate from AppHeader's global SideMenu).
 * Renders minimal icon-only without background, border, or text label.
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

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className={cn(
            "flex items-center justify-center size-[42px] shrink-0 bg-transparent border-0 shadow-none select-none transition-colors duration-200",
            isOpen
              ? "text-primary hover:text-primary/80"
              : "text-foreground/60 hover:text-foreground",
            className
          )}
        >
          <Hamburger
            toggled={isOpen}
            toggle={onToggle}
            size={18}
            rounded
            duration={0.3}
            direction={isFa ? "right" : "left"}
            label={label}
          />
        </div>
      </TooltipTrigger>
      <TooltipContent side={isFa ? "left" : "right"} className="text-xs font-medium">
        {label}
      </TooltipContent>
    </Tooltip>
  );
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
    <div
      className={cn(
        "md:hidden fixed top-[calc(var(--header-height)+10px)] start-3 z-20 size-9 rounded-full flex items-center justify-center bg-card/90 backdrop-blur-md border border-border/60 shadow-md text-foreground/80 hover:text-primary transition-colors",
        className
      )}
    >
      <Hamburger
        toggled={false}
        toggle={onOpen}
        size={16}
        rounded
        duration={0.3}
        direction={isFa ? "right" : "left"}
        label={isFa ? "باز کردن منوی بخش" : "Open section menu"}
      />
    </div>
  );
}
