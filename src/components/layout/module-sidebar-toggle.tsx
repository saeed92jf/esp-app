"use client";

import React, {
  useCallback,
  useEffect,
  useState,
  useTransition,
} from "react";
import { useLocale } from "next-intl";
import { Sling as Hamburger } from "hamburger-react";
import { Link } from "@/i18n/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const NAV_SKELETON_DELAY_MS = 220;
const moduleSidebarMemory = new Map<string, boolean>();

/**
 * Preserves module sidebar open/collapsed state across Next.js sub-route
 * remounts without causing SSR hydration mismatches.
 */
export function useModuleSidebarState(navKey: string, defaultOpen = false) {
  const [sidebarOpen, setSidebarOpenState] = useState<boolean>(
    () => moduleSidebarMemory.get(navKey) ?? defaultOpen
  );

  const setSidebarOpen = useCallback(
    (value: React.SetStateAction<boolean>) => {
      setSidebarOpenState((prev) => {
        const next = typeof value === "function" ? value(prev) : value;
        moduleSidebarMemory.set(navKey, next);
        return next;
      });
    },
    [navKey]
  );

  return [sidebarOpen, setSidebarOpen] as const;
}

/**
 * Coordinates instant optimistic sidebar selection at t=0ms and delays skeleton
 * fallback during Next.js App Router navigations so prefetched or local switches
 * complete cleanly without flashing a full skeleton or lagging the main thread.
 */
export function useModuleRouteTransition<T extends string>(
  resolvedActiveKey: T | null | undefined
) {
  const [pendingKey, setPendingKey] = useState<T | null>(null);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isPending && pendingKey !== null) {
      setPendingKey(null);
    }
  }, [isPending, pendingKey]);

  useEffect(() => {
    if (pendingKey !== null && resolvedActiveKey === pendingKey) {
      setPendingKey(null);
    }
  }, [resolvedActiveKey, pendingKey]);

  const isTransitioning = Boolean(
    isPending && pendingKey && pendingKey !== resolvedActiveKey
  );

  useEffect(() => {
    if (!isTransitioning) {
      setShowSkeleton(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowSkeleton(true);
    }, NAV_SKELETON_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isTransitioning]);

  const activeKey = (isPending && pendingKey ? pendingKey : resolvedActiveKey) ?? null;
  const isNavigating = showSkeleton;

  const navigate = useCallback(
    (targetKey: T, performNavigation: () => void) => {
      if (targetKey === (pendingKey ?? resolvedActiveKey)) {
        return;
      }
      setPendingKey(targetKey);
      startTransition(() => {
        performNavigation();
      });
    },
    [pendingKey, resolvedActiveKey]
  );

  const handleLinkClick = useCallback(
    (
      e: React.MouseEvent,
      targetKey: T,
      performNavigation: () => void,
      onBeforeNavigate?: () => void
    ) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      e.preventDefault();
      onBeforeNavigate?.();
      navigate(targetKey, performNavigation);
    },
    [navigate]
  );

  return {
    activeKey,
    pendingKey,
    isNavigating,
    navigate,
    handleLinkClick,
  };
}

/**
 * Local in-content skeleton rendered inside <main> while navigating between
 * sidebar routes/tabs, keeping AppHeader and the module sidebar persistent.
 */
export function ModuleContentSkeleton({
  showHeading = true,
  className,
}: {
  showHeading?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "w-full space-y-5 animate-in fade-in duration-100",
        className
      )}
      aria-busy="true"
    >
      {showHeading && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/40">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-xl shrink-0" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48 sm:w-64 rounded-lg" />
              <Skeleton className="h-3.5 w-64 sm:w-80 rounded-md" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-24 rounded-xl" />
            <Skeleton className="h-9 w-28 rounded-xl" />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl hidden lg:block" />
      </div>

      <div className="rounded-3xl border border-border/40 bg-card/40 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-9 w-56 rounded-xl" />
          <Skeleton className="h-9 w-32 rounded-xl" />
        </div>
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export interface ModuleSidebarNavProps {
  navKey: string;
  activeKey?: string | null;
  isOpen: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Helper for consistent collapsible module sidebar item styling while leaving the
 * active fill to ModuleSidebarNav's floating elastic indicator pill.
 */
export function getModuleSidebarItemClass(
  isOpen: boolean,
  isActive: boolean,
  extraClassName?: string
) {
  return cn(
    "group relative z-10 flex items-center h-[42px] rounded-full outline-none cursor-pointer select-none transition-[width,color,background-color,border-color] duration-150 ease-out overflow-hidden shrink-0",
    isOpen ? "w-full" : "w-[42px]",
    isActive
      ? "bg-primary text-white border border-primary shadow-xs hover:bg-primary/95 hover:text-white"
      : "bg-foreground/[0.03] hover:bg-foreground/[0.08] text-foreground/70 hover:text-foreground border border-border/30 hover:border-border/60",
    extraClassName
  );
}

/**
 * Lightweight collapsible module sidebar <nav> container with zero-reflow pure CSS styling.
 */
export function ModuleSidebarNav({
  navKey: _navKey,
  activeKey: _activeKey,
  isOpen,
  className,
  children,
}: ModuleSidebarNavProps) {
  const navClasses = className
    ? cn("relative", className)
    : cn(
        "relative flex flex-col gap-2.5 w-full ps-[5px] sm:ps-[11px] items-start transition-[padding] duration-150 ease-out",
        isOpen ? "pe-3 sm:pe-4" : "pe-[5px] sm:pe-[11px]"
      );

  return <nav className={navClasses}>{children}</nav>;
}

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
            duration={0.18}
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
        duration={0.18}
        direction={isFa ? "right" : "left"}
        label={isFa ? "باز کردن منوی بخش" : "Open section menu"}
      />
    </div>
  );
}

export interface ModuleSidebarItem<T extends string = string> {
  id: T;
  label: string;
  href: string;
  icon: React.ComponentType<{
    className?: string;
    weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
  }>;
}

export interface ModuleSidebarProps<T extends string = string> {
  navKey: string;
  activeKey: T | null | undefined;
  items: ModuleSidebarItem<T>[];
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onCloseSidebar: () => void;
  onOpenSidebar: () => void;
  onSelectItem: (item: ModuleSidebarItem<T>, e: React.MouseEvent) => void;
  onPrefetchItem?: (item: ModuleSidebarItem<T>) => void;
}

/**
 * Global sticky, backgroundless, independently-scrollable collapsible module sidebar.
 * Shared across modular sections so positioning, scroll, and visual chrome never drift.
 */
export function ModuleSidebar<T extends string = string>({
  navKey,
  activeKey,
  items,
  sidebarOpen,
  onToggleSidebar,
  onCloseSidebar,
  onOpenSidebar,
  onSelectItem,
  onPrefetchItem,
}: ModuleSidebarProps<T>) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const tooltipSide = isFa ? "left" : "right";

  return (
    <>
      <ModuleMobileSidebarTrigger isOpen={sidebarOpen} onOpen={onOpenSidebar} />
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-20 md:hidden"
          onClick={onCloseSidebar}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "flex flex-col shrink-0 sticky top-[var(--header-height)] self-start max-h-[calc(100dvh-var(--header-height)-var(--footer-height))] bg-panel/95 max-md:backdrop-blur-xl md:bg-transparent z-30 transition-[width,transform,opacity] duration-150 ease-out overflow-y-auto overflow-x-hidden border-none py-6",
          "absolute md:sticky start-0 top-0 md:top-[var(--header-height)]",
          sidebarOpen
            ? "w-64 translate-x-0 opacity-100 shadow-xl md:shadow-none"
            : "max-md:-translate-x-full max-md:rtl:translate-x-full max-md:opacity-0 max-md:pointer-events-none md:translate-x-0 md:rtl:translate-x-0 rtl:md:translate-x-0 md:opacity-100 md:pointer-events-auto w-[52px] sm:w-[64px]"
        )}
      >
        <TooltipProvider delayDuration={150}>
          <ModuleSidebarNav navKey={navKey} activeKey={activeKey ?? undefined} isOpen={sidebarOpen}>
            <ModuleSidebarToggle isOpen={sidebarOpen} onToggle={onToggleSidebar} />
            {items.map((item) => {
              const isActive = activeKey === item.id;
              const Icon = item.icon;

              const buttonEl = (
                <Link
                  key={item.id}
                  href={item.href}
                  data-sidebar-active={isActive ? "true" : undefined}
                  onMouseEnter={() => onPrefetchItem?.(item)}
                  onFocus={() => onPrefetchItem?.(item)}
                  onClick={(e) => {
                    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
                      return;
                    }
                    e.preventDefault();
                    onSelectItem(item, e);
                  }}
                  className={getModuleSidebarItemClass(sidebarOpen, isActive)}
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                >
                  <div className="size-[42px] shrink-0 flex items-center justify-center">
                    <Icon
                      weight="duotone"
                      className={cn(
                        "size-5 shrink-0 transition-colors duration-150",
                        isActive ? "text-white" : "text-foreground/60 group-hover:text-foreground"
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      "inline-block text-sm whitespace-nowrap truncate overflow-hidden transition-[max-width,opacity,padding] duration-150 ease-out select-none",
                      isActive ? "font-semibold text-white" : "font-medium text-foreground/75 group-hover:text-foreground",
                      sidebarOpen
                        ? "opacity-100 max-w-[170px] pe-3 ps-1"
                        : "opacity-0 max-w-0 pe-0 ps-0 pointer-events-none"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              );

              if (!sidebarOpen) {
                return (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>{buttonEl}</TooltipTrigger>
                    <TooltipContent side={tooltipSide} className="text-xs font-medium">
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return buttonEl;
            })}
          </ModuleSidebarNav>
        </TooltipProvider>
      </aside>
    </>
  );
}
