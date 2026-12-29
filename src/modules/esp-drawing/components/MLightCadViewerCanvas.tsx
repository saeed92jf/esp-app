"use client";

import React, { useEffect, useRef, useState } from "react";
import { SpinnerGap, WarningCircle } from "@phosphor-icons/react";

export interface MLightCadViewerCanvasProps {
  /** Local File object or same-origin DXF URL (never uploaded externally). */
  source: File | string;
  fileName?: string;
  className?: string;
  onReady?: () => void;
  onError?: (message: string) => void;
}

const DEFAULT_LATIN_CAD_FONTS = ["arial", "romans", "txt", "simplex", "amgdt"];
const LOCAL_FONT_ALIASES: Record<string, string> = {
  arial_0: "arial",
  calibri: "arial",
  isocpeur: "isocp",
  "arial.ttf": "arial",
  "calibri.ttf": "arial",
  "arial_0.ttf": "arial",
  "isocpeur.ttf": "isocp",
};

/**
 * Official `@mlightcad/cad-simple-viewer` (v1.9.0, MIT) WebGL/Three.js 2D CAD viewer host.
 * Configured for full AutoCAD-grade fidelity and 100% local asset loading:
 * - Local CAD font catalog (`/mlightcad/fonts/fonts.json`, SHX + WOFF, zero external CDN).
 * - Local MText renderer worker (`/mlightcad/mtext-renderer-worker.js`).
 * - High curve tessellation (`circleSides: 1000`), `lwdisplay: true`, `drawNoPlotLayers: true`,
 *   `convertAllLayouts: true`, and patched `@mlightcad/data-model` ACIS B-rep SAT wireframe.
 */
export function MLightCadViewerCanvas({
  source,
  fileName,
  className = "h-full w-full",
  onReady,
  onError,
}: MLightCadViewerCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    onReadyRef.current = onReady;
    onErrorRef.current = onError;
  }, [onReady, onError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let instance: { destroy?: () => void } | null = null;

    setStatus("loading");
    setErrorMsg(null);

    (async () => {
      try {
        const localBaseUrl = `${window.location.origin}/mlightcad`;
        const localFontsUrl = `${localBaseUrl}/fonts/`;

        const [viewerMod, mtextMod, threeMod] = await Promise.all([
          import("@mlightcad/cad-simple-viewer"),
          import("@mlightcad/mtext-renderer"),
          import("@mlightcad/three-renderer"),
        ]);

        if (cancelled) return;

        const docMgr = viewerMod.AcApDocManager.createInstance({
          container,
          autoResize: true,
          baseUrl: localBaseUrl,
          webworkerFileUrls: {
            mtextRender: `${localBaseUrl}/mtext-renderer-worker.js`,
          },
        });
        if (!docMgr) {
          throw new Error("Failed to create MLightCAD document manager");
        }
        instance = docMgr;

        // Override the default CJK ('modern': simsun/hztxt) font preset after createInstance
        // so both main thread and MText worker resolve local CAD fonts immediately with zero CDN calls.
        const fontMgr = mtextMod.FontManager.instance;
        fontMgr.baseUrl = localFontsUrl;
        fontMgr.setDefaultFonts(DEFAULT_LATIN_CAD_FONTS);
        fontMgr.setFontMapping(LOCAL_FONT_ALIASES);

        const mtextRenderer = threeMod.AcTrMTextRenderer.getInstance();
        mtextRenderer.setFontUrl(localFontsUrl);
        await mtextRenderer.setDefaultFonts(DEFAULT_LATIN_CAD_FONTS);

        if (cancelled) return;

        let buf: ArrayBuffer;
        let docName: string;

        if (typeof source === "string") {
          docName = fileName || source.split("?")[0].split("/").pop() || "drawing.dxf";
          const res = await fetch(source, { cache: "force-cache" });
          if (!res.ok) throw new Error(`HTTP ${res.status} while loading ${docName}`);
          buf = await res.arrayBuffer();
        } else {
          docName = source.name || fileName || "drawing.dxf";
          buf = await source.arrayBuffer();
        }

        if (cancelled) return;
        const ok = await docMgr.openDocument(docName, buf, {
          circleSides: 1000,
          drawNoPlotLayers: true,
          convertAllLayouts: true,
          openViewMode: viewerMod.AcApOpenViewMode.Extents,
          sysVars: {
            lwdisplay: true,
          },
        });
        if (!ok) throw new Error(`MLightCAD could not open ${docName}`);

        if (!cancelled) {
          setStatus("ready");
          onReadyRef.current?.();
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : "Failed to initialize MLightCAD viewer";
          setErrorMsg(msg);
          setStatus("error");
          onErrorRef.current?.(msg);
        }
      }
    })();

    return () => {
      cancelled = true;
      try {
        instance?.destroy?.();
      } catch {}
    };
  }, [source, fileName]);

  return (
    <div className={`relative overflow-hidden bg-[#070b14] ${className}`}>
      <div ref={containerRef} className="h-full w-full" />

      {status === "loading" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/80 text-muted-foreground backdrop-blur-[1px]">
          <SpinnerGap className="size-7 animate-spin text-sky-500" />
          <span className="text-xs">Initializing MLightCAD Viewer (MIT)...</span>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/95 p-6 text-center text-destructive">
          <WarningCircle className="size-7" />
          <p className="max-w-md text-xs font-medium">{errorMsg}</p>
        </div>
      )}
    </div>
  );
}
