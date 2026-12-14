"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import {
  MagnifyingGlassPlus,
  MagnifyingGlassMinus,
  SpinnerGap,
  WarningCircle,
  FilePdf,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PdfPreviewCanvasProps {
  url: string;
  fileName: string;
}

export function PdfPreviewCanvas({ url, fileName }: PdfPreviewCanvasProps) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch PDF bytes as octet-stream via fetch() so browser extensions like IDM never intercept it
  useEffect(() => {
    let cancelled = false;
    let loadedDoc: any = null;

    const loadPdf = async () => {
      setLoading(true);
      setError(null);
      setPdfDoc(null);
      setNumPages(0);
      try {
        const rawUrl = url.includes("?") ? `${url}&raw=1` : `${url}?raw=1`;
        const res = await fetch(rawUrl, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buffer = await res.arrayBuffer();

        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        loadedDoc = await loadingTask.promise;
        if (!cancelled) {
          setPdfDoc(loadedDoc);
          setNumPages(loadedDoc.numPages);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.message ||
              (isFa ? "خطا در رندر فایل PDF" : "Failed to render PDF document")
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPdf();
    return () => {
      cancelled = true;
      if (loadedDoc && typeof loadedDoc.destroy === "function") {
        loadedDoc.destroy().catch(() => {});
      }
    };
  }, [url, isFa]);

  // Render all pages cleanly onto HiDPI canvases
  useEffect(() => {
    const container = containerRef.current;
    if (!pdfDoc || !container) return;

    let cancelled = false;
    container.innerHTML = "";

    const renderPages = async () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        if (cancelled) break;
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale });

        const wrapper = document.createElement("div");
        wrapper.className =
          "bg-white rounded-md shadow-sm border border-border overflow-hidden shrink-0";
        wrapper.style.width = `${Math.floor(viewport.width)}px`;
        wrapper.style.height = `${Math.floor(viewport.height)}px`;

        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        canvas.style.display = "block";
        canvas.setAttribute("aria-label", `${fileName} - Page ${pageNum}`);

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          await page.render({ canvasContext: ctx, viewport }).promise;
        }

        wrapper.appendChild(canvas);
        if (!cancelled) {
          container.appendChild(wrapper);
        }
      }
    };

    renderPages().catch((err) => {
      if (!cancelled) setError(err?.message || "PDF render error");
    });

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, scale, fileName]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-10 gap-2 text-muted-foreground min-h-[420px]">
        <SpinnerGap className="size-6 animate-spin text-primary" />
        <span className="text-xs">
          {isFa ? "در حال رندر داخلی PDF..." : "Rendering PDF preview..."}
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-10 gap-2 text-center min-h-[420px]">
        <WarningCircle className="size-7 text-destructive" weight="duotone" />
        <p className="text-sm font-medium text-foreground">
          {isFa ? "خطا در نمایش PDF" : "Unable to Render PDF"}
        </p>
        <p className="text-xs text-muted-foreground">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full overflow-hidden">
      {/* PDF Toolbar */}
      <div className="px-3 py-1.5 border-b border-border bg-muted/20 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <FilePdf className="size-3.5 text-rose-500" weight="duotone" />
          <Badge variant="secondary" className="text-[11px] px-1.5 py-0">
            {isFa ? `${numPages} صفحه` : `${numPages} Page${numPages === 1 ? "" : "s"}`}
          </Badge>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={() => setScale((s) => Math.max(0.6, +(s - 0.2).toFixed(2)))}
            aria-label="Zoom Out"
          >
            <MagnifyingGlassMinus className="size-4" />
          </Button>
          <span className="text-xs text-muted-foreground w-11 text-center tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={() => setScale((s) => Math.min(2.5, +(s + 0.2).toFixed(2)))}
            aria-label="Zoom In"
          >
            <MagnifyingGlassPlus className="size-4" />
          </Button>
        </div>
      </div>

      {/* Rendered PDF Canvas Pages (full vertical + horizontal scroll for all pages & zoomed views) */}
      <div
        className="flex-1 min-h-0 w-full overflow-auto overscroll-contain bg-muted/30"
        style={{ scrollbarGutter: "stable both-edges" }}
      >
        <div
          ref={containerRef}
          className="p-4 flex flex-col gap-4 w-max min-w-full items-center"
        />
      </div>
    </div>
  );
}
