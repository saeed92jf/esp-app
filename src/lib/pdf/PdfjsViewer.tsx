"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowClockwise,
  ArrowsIn,
  ArrowsOut,
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  DownloadSimple,
  FilePdf,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Printer,
  Rows,
  SidebarSimple,
  SpinnerGap,
  Square,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface PdfjsViewerProps {
  /** PDF source as Blob, Uint8Array, or URL string. */
  file: Blob | Uint8Array | string | null;
  /** Filename used for Download button. */
  filename?: string;
  /** Whether a new PDF preview is currently being generated upstream. */
  isGenerating?: boolean;
  /** Upstream generation error message, if any. */
  generationError?: string | null;
  /** Last generation duration in ms (shown subtly in toolbar). */
  generationMs?: number | null;
  /** Localized direction for UI labels. */
  isFa?: boolean;
  /** Optional custom className on root container. */
  className?: string;
  /** Called when user clicks Download (defaults to downloading `file`). */
  onDownload?: () => void;
  /** Called when user clicks Print (defaults to printing `file`). */
  onPrint?: () => void;
  /** Called when user clicks Retry on an error state. */
  onRetry?: () => void;
  /** Default view mode. */
  defaultViewMode?: "continuous" | "single";
  /** Default zoom preset. */
  defaultZoomMode?: "fit-width" | "fit-page" | "custom";
  /** Initially show thumbnail sidebar. */
  defaultShowThumbnails?: boolean;
}

const ZOOM_STEPS = [0.5, 0.75, 0.9, 1, 1.15, 1.25, 1.5, 1.75, 2, 2.5];

export function downloadPdfBlob(blob: Blob, filename: string): void {
  const safeName = filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printPdfBlob(blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.src = url;

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    } finally {
      window.setTimeout(() => {
        iframe.remove();
        URL.revokeObjectURL(url);
      }, 60_000);
    }
  };

  document.body.appendChild(iframe);
}

interface CanvasPageProps {
  pdfDoc: any;
  pageNumber: number;
  width: number;
  rotate: number;
  devicePixelRatio: number;
  aspectRatio: number;
  forceRender: boolean;
  searchQuery: string;
  onVisible?: (pageNumber: number) => void;
  registerRef: (pageNumber: number, el: HTMLDivElement | null) => void;
}

const PdfCanvasPage = React.memo(function PdfCanvasPage({
  pdfDoc,
  pageNumber,
  width,
  rotate,
  devicePixelRatio,
  aspectRatio,
  forceRender,
  searchQuery,
  onVisible,
  registerRef,
}: CanvasPageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inView, setInView] = useState(forceRender);
  const [textSpans, setTextSpans] = useState<
    Array<{
      str: string;
      left: number;
      top: number;
      fontSize: number;
      matched: boolean;
    }>
  >([]);
  const [rendering, setRendering] = useState(false);

  const isRotatedQuarter = Math.abs(rotate % 180) === 90;
  const estHeight = Math.round(
    Math.max(width, 120) * (isRotatedQuarter ? 1 / aspectRatio : aspectRatio)
  );

  useEffect(() => {
    if (forceRender) {
      setInView(true);
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            onVisible?.(pageNumber);
          }
        }
      },
      { rootMargin: "320px 0px", threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [forceRender, onVisible, pageNumber]);

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      registerRef(pageNumber, node);
    },
    [pageNumber, registerRef]
  );

  useEffect(() => {
    if (!inView && !forceRender) return;
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas) return;

    let cancelled = false;
    let renderTask: any = null;

    (async () => {
      setRendering(true);
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const effectiveRotation = ((page.rotate || 0) + rotate) % 360;
        const baseVp = page.getViewport({ scale: 1, rotation: effectiveRotation });
        const targetWidth = Math.max(width, 120);
        const cssScale = targetWidth / baseVp.width;
        const viewport = page.getViewport({ scale: cssScale, rotation: effectiveRotation });
        const outputScale = Math.min(devicePixelRatio || 1, 2);

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(outputScale, 0, 0, outputScale, 0, 0);

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        await renderTask.promise;

        // Lightweight selectable text layer + search highlight overlay
        const textContent = await page.getTextContent();
        if (cancelled) return;

        const q = searchQuery.trim().toLowerCase();
        const spans: Array<{
          str: string;
          left: number;
          top: number;
          fontSize: number;
          matched: boolean;
        }> = [];

        for (const item of textContent.items as Array<any>) {
          if (!item || typeof item.str !== "string" || !item.str) continue;
          const tx = item.transform;
          if (!Array.isArray(tx) || tx.length < 6) continue;
          const [vx, vy] = viewport.convertToViewportPoint(tx[4], tx[5]);
          const fontSize = Math.max(
            6,
            Math.hypot(tx[0], tx[1]) * cssScale
          );
          spans.push({
            str: item.str,
            left: vx,
            top: vy - fontSize,
            fontSize,
            matched: q ? item.str.toLowerCase().includes(q) : false,
          });
        }
        setTextSpans(spans);
      } catch (err: any) {
        if (err?.name !== "RenderingCancelledException") {
          console.error("[PdfjsViewer] Page render failed:", err);
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel?.();
      } catch {
        // ignore cancel errors
      }
    };
  }, [pdfDoc, pageNumber, width, rotate, devicePixelRatio, inView, forceRender, searchQuery]);

  return (
    <div
      ref={setRefs}
      data-pdf-page={pageNumber}
      className="relative mx-auto my-3 bg-white shadow-md ring-1 ring-border/60 rounded-[2px] overflow-hidden select-text"
      style={{
        width: Math.max(width, 120),
        minHeight: Math.max(estHeight, 160),
      }}
    >
      <canvas ref={canvasRef} className="block" />
      {/* Selectable & searchable text layer */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-auto"
        aria-hidden={false}
      >
        {textSpans.map((sp, i) => (
          <span
            key={i}
            style={{
              position: "absolute",
              left: sp.left,
              top: sp.top,
              fontSize: sp.fontSize,
              lineHeight: 1,
              whiteSpace: "pre",
              color: "transparent",
              backgroundColor: sp.matched ? "rgba(252, 211, 77, 0.55)" : "transparent",
              borderRadius: sp.matched ? 2 : 0,
            }}
          >
            {sp.str}
          </span>
        ))}
      </div>
      {rendering && (
        <div className="absolute top-2 end-2 bg-background/80 rounded-full p-1 shadow-xs pointer-events-none">
          <SpinnerGap className="size-3.5 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
});

const PdfThumbnail = React.memo(function PdfThumbnail({
  pdfDoc,
  pageNumber,
  rotate,
  active,
  onSelect,
}: {
  pdfDoc: any;
  pageNumber: number;
  rotate: number;
  active: boolean;
  onSelect: (p: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas) return;
    let cancelled = false;
    let task: any = null;
    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const effectiveRotation = ((page.rotate || 0) + rotate) % 360;
        const baseVp = page.getViewport({ scale: 1, rotation: effectiveRotation });
        const vp = page.getViewport({ scale: 102 / baseVp.width, rotation: effectiveRotation });
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        task = page.render({ canvasContext: ctx, viewport: vp, canvas });
        await task.promise;
      } catch {
        // ignore thumbnail cancel errors
      }
    })();
    return () => {
      cancelled = true;
      try {
        task?.cancel?.();
      } catch {}
    };
  }, [pdfDoc, pageNumber, rotate]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(pageNumber)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(pageNumber);
        }
      }}
      className={cn(
        "cursor-pointer rounded-md p-1 transition-colors border text-center",
        active ? "border-primary bg-primary/10" : "border-transparent hover:bg-muted"
      )}
    >
      <div className="overflow-hidden rounded-[2px] bg-white shadow-xs flex justify-center">
        <canvas ref={canvasRef} className="block max-w-full" />
      </div>
      <div className="text-[10px] text-muted-foreground mt-1 tabular-nums">{pageNumber}</div>
    </div>
  );
});

/**
 * Professional native PDF viewer powered directly by Mozilla PDF.js (`pdfjs-dist`).
 * Uses local `/pdf.worker.min.mjs` — zero external CDN, zero iframe primary viewer.
 */
export function PdfjsViewer({
  file,
  filename = "document.pdf",
  isGenerating = false,
  generationError = null,
  generationMs = null,
  isFa = false,
  className,
  onDownload,
  onPrint,
  onRetry,
  defaultViewMode = "continuous",
  defaultZoomMode = "fit-width",
  defaultShowThumbnails = false,
}: PdfjsViewerProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const loadingTaskRef = useRef<any>(null);

  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>("1");
  const [scale, setScale] = useState<number>(1);
  const [zoomMode, setZoomMode] = useState<"fit-width" | "fit-page" | "custom">(
    defaultZoomMode
  );
  const [rotate, setRotate] = useState<number>(0);
  const [viewMode, setViewMode] = useState<"continuous" | "single">(defaultViewMode);
  const [showThumbnails, setShowThumbnails] = useState<boolean>(defaultShowThumbnails);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loadingDoc, setLoadingDoc] = useState<boolean>(false);
  const [loadProgress, setLoadProgress] = useState<number | null>(null);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(600);
  const [containerHeight, setContainerHeight] = useState<number>(720);
  const [pageAspectRatio, setPageAspectRatio] = useState<number>(1.414);
  const [pageBaseWidth, setPageBaseWidth] = useState<number>(595.28);

  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchMatchPages, setSearchMatchPages] = useState<number[]>([]);
  const [activeMatchIdx, setActiveMatchIdx] = useState<number>(0);

  const devicePixelRatio = useMemo(() => {
    if (typeof window === "undefined") return 1;
    return Math.min(window.devicePixelRatio || 1, 2);
  }, []);

  // Load PDF document via pdfjs-dist using local worker.
  useEffect(() => {
    if (!file) {
      setPdfDoc(null);
      setNumPages(0);
      setViewerError(null);
      return;
    }

    let cancelled = false;
    let objectUrlToRevoke: string | null = null;

    (async () => {
      setLoadingDoc(true);
      setViewerError(null);
      setLoadProgress(null);

      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        if (loadingTaskRef.current) {
          try {
            await loadingTaskRef.current.destroy();
          } catch {}
          loadingTaskRef.current = null;
        }

        let source: any;
        if (typeof file === "string") {
          // Route internal /api/media/ PDFs through extensionless /api/media/stream?k=<base64url>
          // so neither the URL nor response headers contain `.pdf` or `application/pdf`
          // (prevents download managers like IDM from hijacking inline previews with HTTP 204).
          let fetchUrl = file;
          if (fetchUrl.startsWith("/api/media/")) {
            const rel = decodeURIComponent(fetchUrl.split("?")[0].replace(/^\/api\/media\//, ""));
            const bytes = new TextEncoder().encode(rel);
            let bin = "";
            for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
            const key = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
            fetchUrl = `/api/media/stream?k=${key}`;
          } else if (
            fetchUrl.startsWith("/api/equipment/") &&
            !fetchUrl.includes("stream=1")
          ) {
            fetchUrl += (fetchUrl.includes("?") ? "&" : "?") + "stream=1";
          }
          const res = await fetch(fetchUrl, {
            cache: "no-store",
            headers: { Accept: "application/octet-stream, */*" },
          });
          if (!res.ok || res.status === 204) {
            throw new Error(`HTTP ${res.status} while loading PDF`);
          }
          const buf = await res.arrayBuffer();
          if (!buf.byteLength) {
            throw new Error("Empty PDF response received");
          }
          source = { data: new Uint8Array(buf) };
        } else if (file instanceof Blob) {
          const buf = await file.arrayBuffer();
          source = { data: new Uint8Array(buf) };
        } else {
          const copy = new Uint8Array(file.byteLength);
          copy.set(file);
          source = { data: copy };
        }

        if (cancelled) return;

        const task = pdfjsLib.getDocument({
          ...source,
          wasmUrl: "/pdfjs/wasm/",
          cMapUrl: "/pdfjs/cmaps/",
          cMapPacked: true,
          standardFontDataUrl: "/pdfjs/standard_fonts/",
        });
        loadingTaskRef.current = task;
        task.onProgress = (p: { loaded: number; total: number }) => {
          if (!cancelled && p.total > 0) {
            setLoadProgress(Math.min(100, Math.round((p.loaded / p.total) * 100)));
          }
        };

        const loadedDoc = await task.promise;
        if (cancelled) {
          try {
            await task.destroy();
          } catch {}
          return;
        }

        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setPageNumber((prev) => Math.max(1, Math.min(loadedDoc.numPages, prev || 1)));

        try {
          const firstPage = await loadedDoc.getPage(1);
          const vp = firstPage.getViewport({ scale: 1 });
          if (vp.width > 0 && vp.height > 0 && !cancelled) {
            setPageBaseWidth(vp.width);
            setPageAspectRatio(vp.height / vp.width);
          }
        } catch {}
      } catch (err: any) {
        if (!cancelled) {
          setViewerError(err?.message || "Failed to load PDF document");
        }
      } finally {
        if (!cancelled) {
          setLoadingDoc(false);
          setLoadProgress(null);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    };
  }, [file]);

  // Cleanup loading task on unmount.
  useEffect(() => {
    return () => {
      if (loadingTaskRef.current) {
        try {
          void loadingTaskRef.current.destroy();
        } catch {}
      }
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(Math.max(entry.contentRect.width - 32, 240));
        setContainerHeight(Math.max(entry.contentRect.height - 32, 240));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const handler = () => {
      setIsFullscreen(document.fullscreenElement === rootRef.current);
    };
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  useEffect(() => {
    setPageInput(String(pageNumber));
  }, [pageNumber]);

  const renderedPageWidth = useMemo(() => {
    const isRotatedQuarter = Math.abs(rotate % 180) === 90;
    const effectiveRatio = isRotatedQuarter ? 1 / pageAspectRatio : pageAspectRatio;
    if (zoomMode === "fit-width") return Math.floor(containerWidth);
    if (zoomMode === "fit-page") {
      return Math.floor(Math.min(containerWidth, containerHeight / effectiveRatio));
    }
    return Math.floor(pageBaseWidth * scale * 1.25);
  }, [zoomMode, containerWidth, containerHeight, pageAspectRatio, pageBaseWidth, rotate, scale]);

  const effectiveZoomPct = useMemo(() => {
    if (zoomMode === "custom") return Math.round(scale * 100);
    return Math.round((renderedPageWidth / (pageBaseWidth * 1.25)) * 100);
  }, [zoomMode, scale, renderedPageWidth, pageBaseWidth]);

  const registerPageRef = useCallback((p: number, el: HTMLDivElement | null) => {
    if (el) pageRefs.current.set(p, el);
    else pageRefs.current.delete(p);
  }, []);

  const jumpToPage = useCallback(
    (target: number) => {
      if (numPages <= 0) return;
      const clamped = Math.max(1, Math.min(numPages, target));
      setPageNumber(clamped);
      if (viewMode === "continuous") {
        pageRefs.current.get(clamped)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [numPages, viewMode]
  );

  // Full-text search across pages.
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !pdfDoc || numPages === 0) {
      setSearchMatchPages([]);
      setActiveMatchIdx(0);
      return;
    }

    let cancelled = false;
    (async () => {
      const matches: number[] = [];
      for (let i = 1; i <= numPages; i++) {
        if (cancelled) return;
        try {
          const page = await pdfDoc.getPage(i);
          const content = await page.getTextContent();
          const text = (content.items as Array<{ str?: string }>)
            .map((it) => it.str || "")
            .join(" ")
            .toLowerCase();
          if (text.includes(q)) matches.push(i);
        } catch {}
      }
      if (!cancelled) {
        setSearchMatchPages(matches);
        setActiveMatchIdx(0);
        if (matches.length > 0) jumpToPage(matches[0]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchQuery, pdfDoc, numPages, jumpToPage]);

  const handleZoomIn = () => {
    const cur = zoomMode === "custom" ? scale : effectiveZoomPct / 100;
    const next = ZOOM_STEPS.find((z) => z > cur + 0.01) ?? Math.min(4, cur + 0.25);
    setZoomMode("custom");
    setScale(next);
  };

  const handleZoomOut = () => {
    const cur = zoomMode === "custom" ? scale : effectiveZoomPct / 100;
    const next = [...ZOOM_STEPS].reverse().find((z) => z < cur - 0.01) ?? Math.max(0.4, cur - 0.25);
    setZoomMode("custom");
    setScale(next);
  };

  const zoomStateRef = useRef({ zoomMode, scale, effectiveZoomPct });
  useEffect(() => {
    zoomStateRef.current = { zoomMode, scale, effectiveZoomPct };
  }, [zoomMode, scale, effectiveZoomPct]);

  // Ctrl/Cmd + mouse wheel zooms PDF smoothly around the cursor position; plain wheel scrolls pages normally.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || !pdfDoc) return;

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      if (Math.abs(e.deltaY) < 0.01) return;
      e.preventDefault();

      const { zoomMode: curMode, scale: curScale, effectiveZoomPct: curPct } = zoomStateRef.current;
      const base = curMode === "custom" ? curScale : Math.max(0.4, curPct / 100);
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const next = Math.max(0.4, Math.min(4, Number((base * factor).toFixed(3))));
      if (Math.abs(next - base) < 0.001) return;

      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;
      const ratioX = (el.scrollLeft + cursorX) / Math.max(el.scrollWidth, 1);
      const ratioY = (el.scrollTop + cursorY) / Math.max(el.scrollHeight, 1);

      zoomStateRef.current = { zoomMode: "custom", scale: next, effectiveZoomPct: Math.round(next * 100) };
      setZoomMode("custom");
      setScale(next);

      window.requestAnimationFrame(() => {
        if (!viewportRef.current) return;
        viewportRef.current.scrollLeft = ratioX * viewportRef.current.scrollWidth - cursorX;
        viewportRef.current.scrollTop = ratioY * viewportRef.current.scrollHeight - cursorY;
      });
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [pdfDoc]);

  const handleFullscreen = async () => {
    const el = rootRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) await document.exitFullscreen();
      else await el.requestFullscreen();
    } catch {}
  };

  const handleDownload = () => {
    if (onDownload) {
      onDownload();
      return;
    }
    if (!file) return;
    if (typeof file === "string") {
      const a = document.createElement("a");
      a.href = file;
      a.download = filename;
      a.click();
      return;
    }
    const blob =
      file instanceof Blob
        ? file
        : new Blob([new Uint8Array(file)], { type: "application/pdf" });
    downloadPdfBlob(blob, filename);
  };

  const handlePrint = () => {
    if (onPrint) {
      onPrint();
      return;
    }
    if (!file) return;
    if (typeof file === "string") {
      window.open(file, "_blank", "noopener,noreferrer");
      return;
    }
    const blob =
      file instanceof Blob
        ? file
        : new Blob([new Uint8Array(file)], { type: "application/pdf" });
    printPdfBlob(blob);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
    const isTyping = targetTag === "input" || targetTag === "textarea";
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
      e.preventDefault();
      setSearchOpen(true);
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return;
    }
    if (isTyping) return;
    if (e.key === "PageDown") {
      e.preventDefault();
      jumpToPage(pageNumber + 1);
    } else if (e.key === "PageUp") {
      e.preventDefault();
      jumpToPage(pageNumber - 1);
    }
  };

  const handleSearchStep = (dir: 1 | -1) => {
    if (searchMatchPages.length === 0) return;
    const nextIdx = (activeMatchIdx + dir + searchMatchPages.length) % searchMatchPages.length;
    setActiveMatchIdx(nextIdx);
    jumpToPage(searchMatchPages[nextIdx]);
  };

  const pagesArray = useMemo(() => Array.from({ length: numPages }, (_, i) => i + 1), [numPages]);
  const visiblePages = useMemo(
    () => (viewMode === "single" ? [pageNumber] : pagesArray),
    [viewMode, pageNumber, pagesArray]
  );

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      dir="ltr"
      className={cn(
        "flex flex-col h-full min-h-[420px] rounded-xl border border-border bg-muted/40 overflow-hidden outline-none focus-visible:ring-1 focus-visible:ring-ring",
        className
      )}
    >
      {/* Native App Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-2 border-b border-border bg-background/95 backdrop-blur shrink-0">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={showThumbnails ? "secondary" : "ghost"}
            size="icon-xs"
            title={isFa ? "تصاویر بندانگشتی" : "Thumbnails"}
            onClick={() => setShowThumbnails((v) => !v)}
          >
            <SidebarSimple className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant={searchOpen ? "secondary" : "ghost"}
            size="icon-xs"
            title={isFa ? "جستجو در سند (Ctrl+F)" : "Search (Ctrl+F)"}
            onClick={() => {
              setSearchOpen((v) => {
                const next = !v;
                if (next) window.setTimeout(() => searchInputRef.current?.focus(), 40);
                return next;
              });
            }}
          >
            <MagnifyingGlass className="size-3.5" />
          </Button>

          <div className="w-px h-4 bg-border mx-1" />

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={pageNumber <= 1 || numPages === 0}
            title={isFa ? "صفحه قبل" : "Previous Page"}
            onClick={() => jumpToPage(pageNumber - 1)}
          >
            <CaretLeft className="size-3.5" />
          </Button>
          <div className="flex items-center gap-1 text-xs">
            <Input
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/[^\d]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const n = Number(pageInput);
                  if (n >= 1) jumpToPage(n);
                }
              }}
              onBlur={() => {
                const n = Number(pageInput);
                if (n >= 1 && n <= numPages) jumpToPage(n);
                else setPageInput(String(pageNumber));
              }}
              className="h-6 w-10 px-1 text-center text-xs tabular-nums"
              disabled={numPages === 0}
            />
            <span className="text-muted-foreground tabular-nums">/ {numPages || 0}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={pageNumber >= numPages || numPages === 0}
            title={isFa ? "صفحه بعد" : "Next Page"}
            onClick={() => jumpToPage(pageNumber + 1)}
          >
            <CaretRight className="size-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={isFa ? "کوچک‌نمایی" : "Zoom Out"}
            onClick={handleZoomOut}
          >
            <MagnifyingGlassMinus className="size-3.5" />
          </Button>
          <span className="text-[11px] font-medium tabular-nums min-w-[40px] text-center text-muted-foreground">
            {effectiveZoomPct}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={isFa ? "بزرگ‌نمایی" : "Zoom In"}
            onClick={handleZoomIn}
          >
            <MagnifyingGlassPlus className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant={zoomMode !== "custom" ? "secondary" : "ghost"}
            size="xs"
            className="h-6 px-2 text-[11px]"
            onClick={() => setZoomMode((p) => (p === "fit-width" ? "fit-page" : "fit-width"))}
          >
            {zoomMode === "fit-page" ? "Fit Page" : "Fit Width"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={
              viewMode === "continuous"
                ? isFa
                  ? "نمایش تک‌صفحه‌ای"
                  : "Single Page"
                : isFa
                ? "نمایش پیوسته"
                : "Continuous Scroll"
            }
            onClick={() => setViewMode((p) => (p === "continuous" ? "single" : "continuous"))}
          >
            {viewMode === "continuous" ? <Rows className="size-3.5" /> : <Square className="size-3.5" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={isFa ? "چرخش ۹۰ درجه" : "Rotate 90°"}
            onClick={() => setRotate((r) => (r + 90) % 360)}
          >
            <ArrowClockwise className="size-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-1">
          {isGenerating && (
            <Badge variant="secondary" className="h-6 gap-1 text-[10px] font-normal px-2">
              <SpinnerGap className="size-3 animate-spin" />
              {isFa ? "به‌روزرسانی..." : "Updating..."}
            </Badge>
          )}
          {!isGenerating && generationMs !== null && generationMs !== undefined && (
            <Badge variant="outline" className="h-6 font-sans text-xs tabular-nums px-2 hidden xl:inline-flex">
              {Math.round(generationMs)} ms
            </Badge>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            onClick={() => void handleFullscreen()}
          >
            {isFullscreen ? <ArrowsIn className="size-3.5" /> : <ArrowsOut className="size-3.5" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={!file}
            title={isFa ? "چاپ سند" : "Print"}
            onClick={handlePrint}
          >
            <Printer className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            disabled={!file}
            title={isFa ? "دانلود PDF" : "Download PDF"}
            onClick={handleDownload}
          >
            <DownloadSimple className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      {searchOpen && (
        <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-border bg-muted/40 shrink-0">
          <MagnifyingGlass className="size-3.5 text-muted-foreground shrink-0" />
          <Input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isFa ? "جستجو در متن PDF..." : "Search text in PDF..."}
            className="h-7 text-xs flex-1"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearchStep(e.shiftKey ? -1 : 1);
              else if (e.key === "Escape") setSearchOpen(false);
            }}
          />
          {searchQuery.trim() && (
            <span className="text-[11px] text-muted-foreground tabular-nums px-1">
              {searchMatchPages.length > 0
                ? `${activeMatchIdx + 1} / ${searchMatchPages.length}`
                : isFa
                ? "۰ نتیجه"
                : "0 matches"}
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={searchMatchPages.length === 0}
            onClick={() => handleSearchStep(-1)}
          >
            <CaretUp className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={searchMatchPages.length === 0}
            onClick={() => handleSearchStep(1)}
          >
            <CaretDown className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => {
              setSearchQuery("");
              setSearchOpen(false);
            }}
          >
            <X className="size-3.5" />
          </Button>
        </div>
      )}

      {/* Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {showThumbnails && pdfDoc && numPages > 0 && (
          <aside className="w-[132px] border-r border-border bg-background/80 overflow-y-auto p-2 space-y-2 shrink-0">
            {pagesArray.map((p) => (
              <PdfThumbnail
                key={p}
                pdfDoc={pdfDoc}
                pageNumber={p}
                rotate={rotate}
                active={p === pageNumber}
                onSelect={jumpToPage}
              />
            ))}
          </aside>
        )}

        <div
          ref={viewportRef}
          className="flex-1 overflow-auto p-4 bg-slate-200/70 dark:bg-slate-950/60"
        >
          {generationError || viewerError ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 p-6">
              <WarningCircle className="size-9 text-destructive/80" />
              <div className="space-y-1 max-w-sm">
                <p className="text-sm font-medium text-foreground">
                  {isFa ? "خطا در نمایش یا تولید PDF" : "Unable to render PDF preview"}
                </p>
                <p className="text-xs text-muted-foreground break-words">
                  {generationError || viewerError}
                </p>
              </div>
              {onRetry && (
                <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                  {isFa ? "تلاش مجدد" : "Retry"}
                </Button>
              )}
            </div>
          ) : !pdfDoc ? (
            <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center gap-2 p-6 text-muted-foreground">
              {loadingDoc || isGenerating ? (
                <>
                  <SpinnerGap className="size-7 animate-spin text-primary" />
                  <p className="text-xs">
                    {loadProgress !== null
                      ? `${isFa ? "در حال بارگذاری..." : "Loading PDF..."} ${loadProgress}%`
                      : isFa
                      ? "در حال تولید پیش‌نمایش PDF..."
                      : "Generating live PDF preview..."}
                  </p>
                </>
              ) : (
                <>
                  <FilePdf className="size-9 opacity-40" />
                  <p className="text-xs">
                    {isFa
                      ? "پیش‌نمایش PDF پس از انتخاب یا تکمیل فرم نمایش داده می‌شود."
                      : "Fill in the form to generate a live PDF preview."}
                  </p>
                </>
              )}
            </div>
          ) : (
            visiblePages.map((p) => (
              <PdfCanvasPage
                key={p}
                pdfDoc={pdfDoc}
                pageNumber={p}
                width={renderedPageWidth}
                rotate={rotate}
                devicePixelRatio={devicePixelRatio}
                aspectRatio={pageAspectRatio}
                forceRender={viewMode === "single" || numPages <= 4}
                searchQuery={searchQuery}
                onVisible={(vis) => {
                  if (viewMode === "continuous") setPageNumber(vis);
                }}
                registerRef={registerPageRef}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default PdfjsViewer;
