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
  ref,
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.Root> & {
  viewportRef?: React.Ref<HTMLDivElement>;
  onViewportScroll?: React.UIEventHandler<HTMLDivElement>;
  viewportClassName?: string;
  showHorizontal?: boolean;
  scrollbarTopOffset?: number;
}) {
  const innerRootRef = React.useRef<HTMLDivElement>(null);
  const innerViewportRef = React.useRef<HTMLDivElement>(null);
  const [autoTopOffset, setAutoTopOffset] = React.useState(0);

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
    };

    updateOffset();
    const thead = vp.querySelector("thead");
    const ro = typeof ResizeObserver !== "undefined" && thead ? new ResizeObserver(updateOffset) : null;
    if (ro && thead) ro.observe(thead);
    return () => ro?.disconnect();
  }, [scrollbarTopOffset, children]);

  const resolvedTopOffset = typeof scrollbarTopOffset === "number" ? scrollbarTopOffset : autoTopOffset;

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
      <ScrollBar topOffset={resolvedTopOffset} />
      {showHorizontal && <ScrollBar orientation="horizontal" />}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  topOffset = 0,
  style,
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar> & {
  topOffset?: number;
}) {
  const verticalStyle =
    orientation === "vertical" && topOffset > 0
      ? { top: `${topOffset}px`, height: `calc(100% - ${topOffset}px)`, ...style }
      : style;

  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      orientation={orientation}
      style={verticalStyle}
      className={cn(
        "group/scrollbar z-20 flex touch-none p-px transition-[width,height,background-color] duration-150 ease-out select-none",
        "data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:hover:h-2.5 data-[orientation=horizontal]:flex-col data-[orientation=horizontal]:border-t data-[orientation=horizontal]:border-t-transparent",
        "data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5 data-[orientation=vertical]:hover:w-2.5 data-[orientation=vertical]:border-s data-[orientation=vertical]:border-s-transparent",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 rounded-full bg-border/80 transition-colors duration-150 group-hover/scrollbar:bg-muted-foreground/50 dark:group-hover/scrollbar:bg-muted-foreground/60"
      />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  )
}

export { ScrollArea, ScrollBar }
