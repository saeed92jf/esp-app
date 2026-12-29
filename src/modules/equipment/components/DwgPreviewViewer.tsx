"use client";

import React from "react";
import { MLightCadViewerCanvas } from "@/modules/esp-drawing";

interface DwgPreviewViewerProps {
  dwgUrl: string;
  dxfUrl?: string | null;
  dwgName: string;
  picUrl?: string | null;
  originalName?: string | null;
  isFa?: boolean;
}

/**
 * Winding Tools CAD viewer powered directly by the official MLightCAD
 * `@mlightcad/cad-simple-viewer` (v1.9.0, MIT) WebGL/Three.js engine,
 * loading pre-converted official ODA File Converter `.dxf` files locally.
 */
export function DwgPreviewViewer({ dwgUrl, dxfUrl, dwgName }: DwgPreviewViewerProps) {
  const isDwg = /\.dwg(\?|$)/i.test(dwgUrl);
  const viewerSource =
    dxfUrl ||
    (isDwg
      ? `/api/equipment/winding-tools/dwg-preview?path=${encodeURIComponent(dwgUrl)}&format=dxf`
      : dwgUrl);
  const displayName = dxfUrl || isDwg ? dwgName.replace(/\.dwg$/i, ".dxf") : dwgName;

  return (
    <div className="flex h-full min-h-[420px] w-full flex-col overflow-hidden rounded-lg border border-border">
      <MLightCadViewerCanvas
        source={viewerSource}
        fileName={displayName}
        className="h-full w-full"
      />
    </div>
  );
}
