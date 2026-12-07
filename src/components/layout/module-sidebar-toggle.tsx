"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useLocale } from "next-intl";
import { Sling as Hamburger } from "hamburger-react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface SidebarRectSnapshot {
  left: number;
  top: number;
  width: number;
  height: number;
  activeKey: string;
  timestamp: number;
  animUntil?: number;
}

// Preserves the last indicator geometry per module across route transitions
const LAST_SIDEBAR_RECTS = new Map<string, SidebarRectSnapshot>();

/**
 * Coordinates instant optimistic sidebar selection and in-content loading state
 * during Next.js App Router navigations so the sidebar animation plays at t=0ms
 * and the main content area swaps immediately to a loading skeleton.
 */
export function useModuleRouteTransition<T extends string>(
  resolvedActiveKey: T | null | undefined
) {
  const [pendingKey, setPendingKey] = useState<T | null>(null);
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

  const activeKey = (isPending && pendingKey ? pendingKey : resolvedActiveKey) ?? null;
  const isNavigating = Boolean(
    isPending && pendingKey && pendingKey !== resolvedActiveKey
  );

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
    "group relative z-10 flex items-center h-[42px] rounded-full outline-none cursor-pointer select-none transition-[width,color,background-color,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden shrink-0",
    isOpen ? "w-full" : "w-[42px]",
    isActive
      ? "bg-transparent text-white border border-transparent hover:bg-transparent hover:text-white"
      : "bg-foreground/[0.03] hover:bg-foreground/[0.08] text-foreground/70 hover:text-foreground border border-border/30 hover:border-border/60",
    extraClassName
  );
}

/**
 * Module sidebar <nav> container with a floating, elastic primary background indicator.
 * On item switch, the pill stretches slightly along the vertical axis as it departs
 * its circular/pill rest state and lands with a crisp short spring bounce.
 */
export function ModuleSidebarNav({
  navKey,
  activeKey,
  isOpen,
  className,
  children,
}: ModuleSidebarNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [hasIndicator, setHasIndicator] = useState(false);

  const xMV = useMotionValue(0);
  const yMV = useMotionValue(0);
  const wMV = useMotionValue(42);
  const hMV = useMotionValue(42);
  const scaleXMV = useMotionValue(1);
  const scaleYMV = useMotionValue(1);

  const prevActiveKeyRef = useRef<string | null>(null);
  const hasIndicatorRef = useRef(false);
  const activeSlideStopRef = useRef<Array<{ stop: () => void }>>([]);
  const isSlidingRef = useRef(false);
  const animUntilRef = useRef(0);

  const stopSlideAnimations = () => {
    for (const ctrl of activeSlideStopRef.current) {
      ctrl.stop();
    }
    activeSlideStopRef.current = [];
  };

  useLayoutEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;

    const normalizedKey = activeKey || null;
    if (!normalizedKey) {
      stopSlideAnimations();
      isSlidingRef.current = false;
      animUntilRef.current = 0;
      hasIndicatorRef.current = false;
      setHasIndicator(false);
      prevActiveKeyRef.current = null;
      return;
    }

    const measureActive = () => {
      const activeEl = navEl.querySelector<HTMLElement>(
        '[data-sidebar-active="true"]'
      );
      if (!activeEl) return null;

      const navRect = navEl.getBoundingClientRect();
      const itemRect = activeEl.getBoundingClientRect();
      return {
        el: activeEl,
        left: itemRect.left - navRect.left - navEl.clientLeft,
        top: itemRect.top - navRect.top - navEl.clientTop,
        width: itemRect.width,
        height: itemRect.height,
      };
    };

    const next = measureActive();
    if (!next) {
      hasIndicatorRef.current = false;
      setHasIndicator(false);
      return;
    }

    const wasVisible = hasIndicatorRef.current;
    hasIndicatorRef.current = true;
    setHasIndicator(true);

    const prevKeyInMemory = prevActiveKeyRef.current;
    const cached = LAST_SIDEBAR_RECTS.get(navKey);
    const isFreshCrossRouteSwitch =
      prevKeyInMemory === null &&
      cached !== undefined &&
      cached.activeKey !== normalizedKey &&
      Date.now() - cached.timestamp < 5000;
    const isResumingInFlight =
      prevKeyInMemory === null &&
      cached !== undefined &&
      cached.activeKey === normalizedKey &&
      cached.animUntil !== undefined &&
      Date.now() < cached.animUntil;

    let fromTop = next.top;
    let shouldElasticSlide = false;

    if (prevKeyInMemory !== null && prevKeyInMemory !== normalizedKey) {
      fromTop = wasVisible ? yMV.get() : next.top;
      shouldElasticSlide = true;
    } else if ((isFreshCrossRouteSwitch || isResumingInFlight) && cached) {
      xMV.set(cached.left);
      yMV.set(cached.top);
      wMV.set(cached.width);
      hMV.set(cached.height);
      fromTop = cached.top;
      shouldElasticSlide = true;
    }

    const absDy = Math.abs(next.top - fromTop);

    if (shouldElasticSlide && absDy > 2 && !prefersReducedMotion) {
      stopSlideAnimations();
      isSlidingRef.current = true;
      animUntilRef.current = Date.now() + 430;

      const isCollapsedCircle = next.width <= 54;
      const peakStretchY = isCollapsedCircle
        ? Math.min(1.42, 1.24 + absDy / 460)
        : Math.min(1.24, 1.14 + absDy / 620);
      const pinchScaleX = isCollapsedCircle
        ? Math.max(0.84, 1 - (peakStretchY - 1) * 0.45)
        : 0.96;

      const xAnim = animate(xMV, next.left, {
        duration: 0.24,
        ease: [0.22, 1, 0.36, 1],
      });
      const wAnim = animate(wMV, next.width, {
        duration: 0.26,
        ease: [0.22, 1, 0.36, 1],
      });
      const hAnim = animate(hMV, next.height, {
        duration: 0.22,
        ease: [0.22, 1, 0.36, 1],
      });
      const yAnim = animate(yMV, next.top, {
        type: "spring",
        stiffness: 380,
        damping: 20,
        mass: 0.72,
        onComplete: () => {
          isSlidingRef.current = false;
          animUntilRef.current = 0;
        },
      });
      const syAnim = animate(
        scaleYMV,
        [1, peakStretchY, isCollapsedCircle ? 0.9 : 0.94, 1.045, 1],
        {
          duration: 0.42,
          times: [0, 0.18, 0.58, 0.82, 1],
          ease: "easeOut",
        }
      );
      const sxAnim = animate(
        scaleXMV,
        [1, pinchScaleX, isCollapsedCircle ? 1.07 : 1.015, 0.985, 1],
        {
          duration: 0.42,
          times: [0, 0.18, 0.58, 0.82, 1],
          ease: "easeOut",
        }
      );

      activeSlideStopRef.current = [xAnim, wAnim, hAnim, yAnim, syAnim, sxAnim];
    } else {
      stopSlideAnimations();
      isSlidingRef.current = false;
      animUntilRef.current = 0;
      scaleXMV.set(1);
      scaleYMV.set(1);
      xMV.set(next.left);
      yMV.set(next.top);
      wMV.set(next.width);
      hMV.set(next.height);
    }

    prevActiveKeyRef.current = normalizedKey;
    LAST_SIDEBAR_RECTS.set(navKey, {
      left: next.left,
      top: next.top,
      width: next.width,
      height: next.height,
      activeKey: normalizedKey,
      timestamp: Date.now(),
      animUntil: animUntilRef.current || undefined,
    });

    let resizeRaf: number | null = null;
    const syncOnResize = () => {
      const updated = measureActive();
      if (!updated) return;
      xMV.set(updated.left);
      wMV.set(updated.width);
      hMV.set(updated.height);
      if (!isSlidingRef.current) {
        yMV.set(updated.top);
      }
      LAST_SIDEBAR_RECTS.set(navKey, {
        left: updated.left,
        top: isSlidingRef.current ? yMV.get() : updated.top,
        width: updated.width,
        height: updated.height,
        activeKey: normalizedKey,
        timestamp: Date.now(),
        animUntil: animUntilRef.current || undefined,
      });
    };

    const scheduleSyncOnResize = () => {
      if (resizeRaf !== null) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = null;
        syncOnResize();
      });
    };

    const observer = new ResizeObserver(scheduleSyncOnResize);
    observer.observe(navEl);
    observer.observe(next.el);

    return () => {
      if (resizeRaf !== null) {
        window.cancelAnimationFrame(resizeRaf);
      }
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navKey, activeKey, isOpen, prefersReducedMotion]);

  useLayoutEffect(() => {
    return () => {
      if (
        isSlidingRef.current &&
        prevActiveKeyRef.current &&
        Date.now() < animUntilRef.current
      ) {
        LAST_SIDEBAR_RECTS.set(navKey, {
          left: xMV.get(),
          top: yMV.get(),
          width: wMV.get(),
          height: hMV.get(),
          activeKey: prevActiveKeyRef.current,
          timestamp: Date.now(),
          animUntil: animUntilRef.current,
        });
      }
      stopSlideAnimations();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navKey]);

  const navClasses = className
    ? cn("relative", className)
    : cn(
        "relative flex flex-col gap-2.5 w-full ps-[5px] sm:ps-[11px] items-start transition-[padding] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
        isOpen ? "pe-3 sm:pe-4" : "pe-[5px] sm:pe-[11px]"
      );

  return (
    <nav ref={navRef} className={navClasses}>
      <motion.span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-0 rounded-full bg-primary border border-primary shadow-xs ring-1 ring-primary/30 will-change-transform",
          !hasIndicator && "opacity-0"
        )}
        style={{
          x: xMV,
          y: yMV,
          width: wMV,
          height: hMV,
          scaleX: scaleXMV,
          scaleY: scaleYMV,
          transformOrigin: "center center",
        }}
      />
      {children}
    </nav>
  );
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
