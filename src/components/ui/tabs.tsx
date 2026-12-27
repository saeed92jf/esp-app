"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { cva, type VariantProps } from "class-variance-authority";
import { Tabs as TabsPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

function Tabs({
  className,
  orientation = "horizontal",
  dir,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  const locale = useLocale();
  const resolvedDir = dir ?? (locale === "fa" ? "rtl" : "ltr");

  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      dir={resolvedDir}
      className={cn(
        "group/tabs flex gap-2 data-horizontal:flex-col",
        className,
      )}
      {...props}
    />
  );
}

const tabsListVariants = cva(
  "group/tabs-list relative inline-flex w-full max-w-full items-center justify-start text-muted-foreground group-data-horizontal/tabs:h-11 group-data-horizontal/tabs:overflow-x-auto group-data-horizontal/tabs:overflow-y-hidden no-scrollbar group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col group-data-vertical/tabs:items-stretch",
  {
    variants: {
      variant: {
        line: "gap-1.5 sm:gap-2 rounded-none bg-transparent px-0 pb-0 group-data-horizontal/tabs:border-b group-data-horizontal/tabs:border-border/60 group-data-vertical/tabs:gap-1 group-data-vertical/tabs:border-e group-data-vertical/tabs:border-border/60",
        default:
          "gap-1.5 sm:gap-2 rounded-none bg-transparent px-0 pb-0 group-data-horizontal/tabs:border-b group-data-horizontal/tabs:border-border/60 group-data-vertical/tabs:gap-1 group-data-vertical/tabs:border-e group-data-vertical/tabs:border-border/60",
        pill: "w-fit gap-1 rounded-xl bg-muted/70 p-1 group-data-horizontal/tabs:h-9.5",
      },
    },
    defaultVariants: {
      variant: "line",
    },
  },
);

function TabsList({
  className,
  variant = "line",
  dir,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  const locale = useLocale();
  const resolvedDir = dir ?? (locale === "fa" ? "rtl" : "ltr");
  const listRef = React.useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = React.useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  const isLineMode = variant !== "pill";

  const updateIndicator = React.useCallback(() => {
    const el = listRef.current;
    if (!el || !isLineMode) return;
    const active = el.querySelector('[data-state="active"]') as HTMLElement | null;
    if (!active) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const nextLeft = active.offsetLeft;
    const nextWidth = active.offsetWidth;
    setIndicator((prev) =>
      prev.left === nextLeft && prev.width === nextWidth && prev.ready
        ? prev
        : { left: nextLeft, width: nextWidth, ready: nextWidth > 0 }
    );
  }, [isLineMode]);

  React.useLayoutEffect(() => {
    if (!isLineMode) return;
    updateIndicator();
    const raf = requestAnimationFrame(updateIndicator);

    const el = listRef.current;
    if (!el) return () => cancelAnimationFrame(raf);

    const mutationObserver = new MutationObserver(() => {
      updateIndicator();
    });
    mutationObserver.observe(el, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state"],
    });

    const resizeObserver = new ResizeObserver(() => {
      updateIndicator();
    });
    resizeObserver.observe(el);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(updateIndicator).catch(() => {});
    }

    return () => {
      cancelAnimationFrame(raf);
      mutationObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, [isLineMode, updateIndicator, resolvedDir, children]);

  return (
    <TabsPrimitive.List
      ref={listRef}
      dir={resolvedDir}
      data-slot="tabs-list"
      data-variant={isLineMode ? "line" : "pill"}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    >
      {children}
      {isLineMode && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-px h-[2.5px] rounded-full bg-primary transition-[left,width,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-vertical/tabs:hidden"
          style={{
            left: `${indicator.left}px`,
            width: `${indicator.width}px`,
            opacity: indicator.ready ? 1 : 0,
          }}
        />
      )}
    </TabsPrimitive.List>
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-[13px] sm:text-sm font-medium text-muted-foreground transition-colors cursor-pointer select-none outline-none focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        // Line / Default elevated tab style (subtle resting tint, distinct hover & active)
        "group-data-[variant=line]/tabs-list:h-full group-data-[variant=line]/tabs-list:rounded-t-lg group-data-[variant=line]/tabs-list:border-0 group-data-[variant=line]/tabs-list:bg-muted/45 dark:group-data-[variant=line]/tabs-list:bg-white/[0.04] group-data-[variant=line]/tabs-list:px-3 sm:group-data-[variant=line]/tabs-list:px-3.5 group-data-[variant=line]/tabs-list:pt-2 group-data-[variant=line]/tabs-list:pb-2.5 group-data-[variant=line]/tabs-list:shadow-none group-data-[variant=line]/tabs-list:hover:bg-muted/85 dark:group-data-[variant=line]/tabs-list:hover:bg-white/[0.08] group-data-[variant=line]/tabs-list:hover:text-foreground",
        "group-data-[variant=line]/tabs-list:data-[state=active]:bg-primary/[0.09] group-data-[variant=line]/tabs-list:data-[state=active]:text-primary group-data-[variant=line]/tabs-list:data-[state=active]:font-semibold group-data-[variant=line]/tabs-list:data-active:bg-primary/[0.09] group-data-[variant=line]/tabs-list:data-active:text-primary group-data-[variant=line]/tabs-list:data-active:font-semibold",
        "dark:group-data-[variant=line]/tabs-list:data-[state=active]:bg-primary/[0.15] dark:group-data-[variant=line]/tabs-list:data-[state=active]:text-primary dark:group-data-[variant=line]/tabs-list:data-active:bg-primary/[0.15] dark:group-data-[variant=line]/tabs-list:data-active:text-primary",
        // Optional pill variant
        "group-data-[variant=pill]/tabs-list:h-full group-data-[variant=pill]/tabs-list:rounded-lg group-data-[variant=pill]/tabs-list:px-3 group-data-[variant=pill]/tabs-list:py-1 group-data-[variant=pill]/tabs-list:hover:text-foreground group-data-[variant=pill]/tabs-list:data-active:bg-background group-data-[variant=pill]/tabs-list:data-active:text-foreground group-data-[variant=pill]/tabs-list:data-active:shadow-xs",
        // Vertical indicator fallback
        "group-data-vertical/tabs:after:absolute group-data-vertical/tabs:after:bg-primary group-data-vertical/tabs:after:opacity-0 group-data-vertical/tabs:after:transition-opacity group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-inset-e-px group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:group-data-vertical/tabs:data-[state=active]:after:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 text-start text-sm outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants };
