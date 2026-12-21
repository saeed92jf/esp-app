"use client"

import * as React from "react"
import { ScrollArea as ScrollAreaPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

function ScrollArea({
  className,
  children,
  viewportRef,
  onViewportScroll,
  viewportClassName,
  showHorizontal = false,
  scrollbarTopOffset,
  scrollbarEdgeInset,
  type = "auto",
  ref,
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.Root> & {
  viewportRef?: React.Ref<HTMLDivElement>;
  onViewportScroll?: React.UIEventHandler<HTMLDivElement>;
  viewportClassName?: string;
  showHorizontal?: boolean;
  scrollbarTopOffset?: number;
  scrollbarEdgeInset?: number;
}) {
  const innerRootRef = React.useRef<HTMLDivElement>(null);
  const innerViewportRef = React.useRef<HTMLDivElement>(null);
  const [autoTopOffset, setAutoTopOffset] = React.useState(0);
  const [autoEdgeInset, setAutoEdgeInset] = React.useState(0);

  const handleRootRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      innerRootRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref && "current" in ref) {
        (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [ref]
  );

  const handleViewportRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      (innerViewportRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      if (typeof viewportRef === "function") {
        viewportRef(node);
      } else if (viewportRef && "current" in viewportRef) {
        (viewportRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [viewportRef]
  );

  React.useLayoutEffect(() => {
    if (typeof scrollbarTopOffset === "number") {
      setAutoTopOffset(scrollbarTopOffset);
      return;
    }
    const vp = innerViewportRef.current;
    if (!vp) return;

    const updateOffset = () => {
      const thead = vp.querySelector("thead");
      if (thead && window.getComputedStyle(thead).position === "sticky") {
        setAutoTopOffset(thead.offsetHeight);
      } else {
        setAutoTopOffset(0);
      }

      if (typeof scrollbarEdgeInset !== "number") {
        const rootEl = innerRootRef.current;
        const dialogEl = rootEl?.closest('[data-slot="dialog-content"], [role="dialog"]') as HTMLElement | null;
        const candidates = [rootEl, rootEl?.parentElement, dialogEl].filter(Boolean) as HTMLElement[];
        let maxRadius = 0;
        for (const el of candidates) {
          const cs = window.getComputedStyle(el);
          const radii = [
            parseFloat(cs.borderTopLeftRadius) || 0,
            parseFloat(cs.borderTopRightRadius) || 0,
            parseFloat(cs.borderBottomLeftRadius) || 0,
            parseFloat(cs.borderBottomRightRadius) || 0,
          ];
          maxRadius = Math.max(maxRadius, ...radii);
        }
        if (dialogEl && maxRadius < 12) maxRadius = 16;
        setAutoEdgeInset(maxRadius >= 8 ? Math.min(24, Math.max(12, Math.round(maxRadius * 0.85))) : 0);
      }
    };

    updateOffset();
    const thead = vp.querySelector("thead");
    const ro = typeof ResizeObserver !== "undefined" && thead ? new ResizeObserver(updateOffset) : null;
    if (ro && thead) ro.observe(thead);
    return () => ro?.disconnect();
  }, [scrollbarTopOffset, scrollbarEdgeInset, children]);

  const resolvedTopOffset = typeof scrollbarTopOffset === "number" ? scrollbarTopOffset : autoTopOffset;
  const resolvedEdgeInset = typeof scrollbarEdgeInset === "number" ? scrollbarEdgeInset : autoEdgeInset;

  const handleWheel = React.useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const root = innerRootRef.current;
      const vp = innerViewportRef.current;
      if (
        root &&
        vp &&
        vp.scrollHeight > vp.clientHeight &&
        root.contains(e.target as Node) &&
        !vp.contains(e.target as Node) &&
        e.deltaY !== 0
      ) {
        vp.scrollTop += e.deltaY;
      }
    },
    []
  );

  return (
    <ScrollAreaPrimitive.Root
      ref={handleRootRef}
      type={type}
      data-slot="scroll-area"
      className={cn("relative flex flex-col min-h-0", className)}
      onWheel={handleWheel}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        ref={handleViewportRef}
        onScroll={onViewportScroll}
        data-slot="scroll-area-viewport"
        className={cn(
          "size-full flex-1 min-h-0 max-h-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1",
          viewportClassName
        )}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar topOffset={resolvedTopOffset} edgeInset={resolvedEdgeInset} />
      {showHorizontal && <ScrollBar orientation="horizontal" edgeInset={resolvedEdgeInset} />}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  topOffset = 0,
  edgeInset = 0,
  style,
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar> & {
  topOffset?: number;
  edgeInset?: number;
}) {
  const resolvedTop = Math.max(topOffset, edgeInset);
  const resolvedBottom = edgeInset;
  const computedStyle: React.CSSProperties | undefined =
    orientation === "vertical" && (resolvedTop > 0 || resolvedBottom > 0)
      ? {
          top: `${resolvedTop}px`,
          bottom: `${resolvedBottom}px`,
          height: `calc(100% - ${resolvedTop + resolvedBottom}px)`,
          ...style,
        }
      : orientation === "horizontal" && edgeInset > 0
        ? {
            left: `${edgeInset}px`,
            right: `${edgeInset}px`,
            width: `calc(100% - ${edgeInset * 2}px)`,
            ...style,
          }
        : style;

  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      orientation={orientation}
      style={computedStyle}
      className={cn(
        "group/scrollbar z-40 flex touch-none p-0.5 rounded-full transition-[width,height,background-color] duration-150 ease-out select-none cursor-pointer hover:bg-muted/45",
        "data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:hover:h-4 data-[orientation=horizontal]:flex-col",
        "data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2.5 data-[orientation=vertical]:hover:w-4",
        edgeInset > 0 && "data-[orientation=vertical]:end-1 data-[orientation=horizontal]:bottom-1",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 rounded-full bg-muted-foreground/35 transition-[background-color,transform] duration-150 group-hover/scrollbar:bg-muted-foreground/75 active:bg-muted-foreground/90"
      />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  )
}

export { ScrollArea, ScrollBar }
