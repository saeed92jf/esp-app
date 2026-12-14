"use client";

import React, { useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import DxfParser from "dxf-parser";
import {
  MagnifyingGlassPlus,
  MagnifyingGlassMinus,
  ArrowsOutSimple,
  Stack,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface DxfPreviewCanvasProps {
  dxfText: string;
  fileName: string;
}

const ACI_COLORS: Record<number, string> = {
  1: "#ef4444", // red
  2: "#facc15", // yellow
  3: "#22c55e", // green
  4: "#22d3ee", // cyan
  5: "#60a5fa", // blue
  6: "#e879f9", // magenta
  7: "#e2e8f0", // white/light gray
  8: "#94a3b8", // gray
  9: "#cbd5e1",
};

function layerColor(colorIdx: number | undefined): string {
  if (colorIdx && ACI_COLORS[colorIdx]) return ACI_COLORS[colorIdx];
  return "#38bdf8";
}

function arcToPath(
  cx: number,
  cy: number,
  r: number,
  startRad: number,
  endRad: number
): string {
  // SVG Y is inverted relative to CAD Y, so we negate Y coordinates
  const sx = cx + r * Math.cos(startRad);
  const sy = -(cy + r * Math.sin(startRad));
  const ex = cx + r * Math.cos(endRad);
  const ey = -(cy + r * Math.sin(endRad));
  let diff = endRad - startRad;
  while (diff < 0) diff += Math.PI * 2;
  const largeArc = diff > Math.PI ? 1 : 0;
  return `M ${sx} ${sy} A ${r} ${r} 0 ${largeArc} 0 ${ex} ${ey}`;
}

export function DxfPreviewCanvas({ dxfText, fileName }: DxfPreviewCanvasProps) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const parsed = useMemo(() => {
    const parser = new DxfParser();
    const dxf = parser.parseSync(dxfText);
    const entities = dxf?.entities ?? [];
    const layerMap = dxf?.tables?.layer?.layers ?? {};

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const bump = (x: number, y: number) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const sy = -y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    };

    const layerSet = new Set<string>();
    for (const ent of entities as any[]) {
      if (ent.layer) layerSet.add(ent.layer);
      if (ent.vertices) {
        for (const v of ent.vertices) bump(v.x, v.y);
      }
      if (ent.center && typeof ent.radius === "number") {
        bump(ent.center.x - ent.radius, ent.center.y - ent.radius);
        bump(ent.center.x + ent.radius, ent.center.y + ent.radius);
      }
      if (ent.startPoint) bump(ent.startPoint.x, ent.startPoint.y);
      if (ent.endPoint) bump(ent.endPoint.x, ent.endPoint.y);
      if (ent.position) bump(ent.position.x, ent.position.y);
    }

    if (!Number.isFinite(minX)) {
      minX = 0;
      minY = -100;
      maxX = 100;
      maxY = 0;
    }

    const w = Math.max(maxX - minX, 1);
    const h = Math.max(maxY - minY, 1);
    const pad = Math.max(w, h) * 0.08;

    return {
      entities: entities as any[],
      layers: Array.from(layerSet).sort(),
      layerMap,
      viewBox: { x: minX - pad, y: minY - pad, w: w + pad * 2, h: h + pad * 2 },
    };
  }, [dxfText]);

  const [hiddenLayers, setHiddenLayers] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const toggleLayer = (name: string) => {
    setHiddenLayers((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const { viewBox } = parsed;
  const strokeWidth = Math.max(viewBox.w, viewBox.h) * 0.0028;

  return (
    <div className="flex flex-col flex-1 min-h-[420px] bg-[#0b1220] text-slate-200">
      {/* CAD Toolbar */}
      <div className="px-3 py-2 border-b border-slate-800 bg-[#0f172a] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Stack className="size-3.5 text-sky-400 shrink-0" />
          <span className="text-[11px] text-slate-400 me-1">
            {isFa ? "لایه‌ها:" : "Layers:"}
          </span>
          {parsed.layers.map((layerName) => {
            const hidden = hiddenLayers.has(layerName);
            const clr = layerColor(parsed.layerMap[layerName]?.colorIndex);
            return (
              <Button
                key={layerName}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => toggleLayer(layerName)}
                className={cn(
                  "h-6 px-2 text-[11px] gap-1.5 rounded-md border",
                  hidden
                    ? "border-slate-700 text-slate-500 line-through hover:bg-slate-800"
                    : "border-slate-600/80 text-slate-200 bg-slate-800/70 hover:bg-slate-700"
                )}
              >
                <span
                  className="size-2 rounded-full shrink-0"
                  style={{ backgroundColor: hidden ? "#475569" : clr }}
                />
                {layerName}
              </Button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Badge variant="outline" className="border-slate-700 text-slate-300 text-[10px] me-1">
            {parsed.entities.length} {isFa ? "المان" : "Entities"}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-slate-300 hover:bg-slate-800 hover:text-white"
            onClick={() => setZoom((z) => Math.min(z * 1.25, 8))}
            aria-label="Zoom In"
          >
            <MagnifyingGlassPlus className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-slate-300 hover:bg-slate-800 hover:text-white"
            onClick={() => setZoom((z) => Math.max(z / 1.25, 0.25))}
            aria-label="Zoom Out"
          >
            <MagnifyingGlassMinus className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-slate-300 hover:bg-slate-800 hover:text-white"
            onClick={resetView}
            aria-label="Fit to View"
          >
            <ArrowsOutSimple className="size-4" />
          </Button>
        </div>
      </div>

      {/* Interactive Pan/Zoom Vector Viewport */}
      <div
        className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing select-none min-h-[370px]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(148,163,184,0.12) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
        onWheel={(e) => {
          e.preventDefault();
          setZoom((z) =>
            Math.max(0.25, Math.min(8, e.deltaY < 0 ? z * 1.12 : z / 1.12))
          );
        }}
        onMouseDown={(e) => {
          dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
        }}
        onMouseMove={(e) => {
          if (!dragRef.current) return;
          setPan({
            x: dragRef.current.px + (e.clientX - dragRef.current.x),
            y: dragRef.current.py + (e.clientY - dragRef.current.y),
          });
        }}
        onMouseUp={() => {
          dragRef.current = null;
        }}
        onMouseLeave={() => {
          dragRef.current = null;
        }}
      >
        <svg
          aria-label={fileName}
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
          className="w-full h-full"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center center",
          }}
        >
          {parsed.entities.map((ent, idx) => {
            const lname = ent.layer || "0";
            if (hiddenLayers.has(lname)) return null;
            const color =
              ent.color !== undefined
                ? layerColor(ent.colorIndex)
                : layerColor(parsed.layerMap[lname]?.colorIndex);

            if (ent.type === "LINE" && ent.vertices?.length >= 2) {
              const [a, b] = ent.vertices;
              return (
                <line
                  key={idx}
                  x1={a.x}
                  y1={-a.y}
                  x2={b.x}
                  y2={-b.y}
                  stroke={color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                />
              );
            }

            if (
              (ent.type === "LWPOLYLINE" || ent.type === "POLYLINE") &&
              ent.vertices?.length >= 2
            ) {
              const pts = ent.vertices.map((v: any) => `${v.x},${-v.y}`).join(" ");
              return ent.shape ? (
                <polygon
                  key={idx}
                  points={pts}
                  fill="none"
                  stroke={color}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="round"
                />
              ) : (
                <polyline
                  key={idx}
                  points={pts}
                  fill="none"
                  stroke={color}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="round"
                />
              );
            }

            if (ent.type === "CIRCLE" && ent.center) {
              return (
                <circle
                  key={idx}
                  cx={ent.center.x}
                  cy={-ent.center.y}
                  r={ent.radius}
                  fill="none"
                  stroke={color}
                  strokeWidth={strokeWidth}
                />
              );
            }

            if (ent.type === "ARC" && ent.center) {
              return (
                <path
                  key={idx}
                  d={arcToPath(
                    ent.center.x,
                    ent.center.y,
                    ent.radius,
                    ent.startAngle,
                    ent.endAngle
                  )}
                  fill="none"
                  stroke={color}
                  strokeWidth={strokeWidth}
                />
              );
            }

            if (
              (ent.type === "TEXT" || ent.type === "MTEXT") &&
              (ent.startPoint || ent.position)
            ) {
              const p = ent.startPoint || ent.position;
              const fontSize = ent.textHeight || strokeWidth * 5.2;
              const clean = String(ent.text || "").replace(/\\P/g, " ");
              return (
                <text
                  key={idx}
                  x={p.x}
                  y={-p.y}
                  fill={color}
                  fontSize={fontSize}
                  fontFamily="monospace"
                >
                  {clean}
                </text>
              );
            }

            return null;
          })}
        </svg>

        <div className="absolute bottom-2.5 end-3 text-[10px] text-slate-400 bg-slate-900/75 px-2 py-1 rounded border border-slate-700/70 pointer-events-none">
          {isFa
            ? `اسکرول: زوم (${Math.round(zoom * 100)}%) • درگ: جابه‌جایی`
            : `Scroll: Zoom (${Math.round(zoom * 100)}%) • Drag: Pan`}
        </div>
      </div>
    </div>
  );
}
