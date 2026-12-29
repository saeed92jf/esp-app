"use client";

import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type {
  BoundingBox2D,
  DrawingDocument,
  DrawingEntity,
  DrawingTool,
  DrawingUnit,
  MeasurementRecord,
  Point2D,
} from "../types";
import {
  measureCircleRadius,
  measureClosedArea,
  measurePointDistance,
  measureThreePointAngle,
  sampleBulgeArc,
} from "../services/drawing-measurement.service";
import { aciToHex, cleanCadText, resolveDashPattern, resolveStrokeWidthPx } from "../utils/drawing-format";

export interface DrawingCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  fitToScreen: () => void;
  resetView: () => void;
}

interface DrawingCanvasProps {
  document: DrawingDocument | null;
  layersKey: string; // serialized visibility state to trigger repaint without recreating entities
  activeTool: DrawingTool;
  selectedEntityId: string | null;
  measurements: MeasurementRecord[];
  displayUnit: DrawingUnit;
  precision: number;
  darkCanvas: boolean;
  onSelectEntity: (id: string | null) => void;
  onCursorMove: (coords: Point2D) => void;
  onZoomChange: (zoomPercent: number) => void;
  onMeasureComplete: (record: MeasurementRecord) => void;
}

interface ViewTransform {
  cx: number; // world center X
  cy: number; // world center Y
  scale: number; // px per drawing unit
}

function pointToSegmentDist(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function hitTestEntity(ent: DrawingEntity, pt: Point2D, tol: number): number | null {
  if (!ent.visible) return null;
  if (ent.bbox) {
    if (
      pt.x < ent.bbox.minX - tol ||
      pt.x > ent.bbox.maxX + tol ||
      pt.y < ent.bbox.minY - tol ||
      pt.y > ent.bbox.maxY + tol
    ) {
      return null;
    }
  }

  if (ent.kind === "LINE" && ent.start && ent.end) {
    const d = pointToSegmentDist(pt, ent.start, ent.end);
    return d <= tol ? d : null;
  }

  if ((ent.kind === "POLYLINE" || ent.kind === "SPLINE") && ent.vertices && ent.vertices.length >= 2) {
    let best = Infinity;
    for (let i = 0; i < ent.vertices.length - 1; i++) {
      const segPts = sampleBulgeArc(ent.vertices[i], ent.vertices[i + 1], 10);
      for (let j = 0; j < segPts.length - 1; j++) {
        best = Math.min(best, pointToSegmentDist(pt, segPts[j], segPts[j + 1]));
      }
    }
    if (ent.closed && ent.vertices.length > 2) {
      const segPts = sampleBulgeArc(ent.vertices[ent.vertices.length - 1], ent.vertices[0], 10);
      for (let j = 0; j < segPts.length - 1; j++) {
        best = Math.min(best, pointToSegmentDist(pt, segPts[j], segPts[j + 1]));
      }
    }
    return best <= tol ? best : null;
  }

  if ((ent.kind === "CIRCLE" || ent.kind === "ARC") && ent.center && typeof ent.radius === "number") {
    const d = Math.abs(Math.hypot(pt.x - ent.center.x, pt.y - ent.center.y) - ent.radius);
    return d <= tol ? d : null;
  }

  if (ent.kind === "POINT" && ent.center) {
    const d = Math.hypot(pt.x - ent.center.x, pt.y - ent.center.y);
    return d <= tol ? d : null;
  }

  return null;
}

export const DrawingCanvas = React.forwardRef<DrawingCanvasHandle, DrawingCanvasProps>(
  function DrawingCanvas(
    {
      document,
      layersKey,
      activeTool,
      selectedEntityId,
      measurements,
      displayUnit,
      precision,
      darkCanvas,
      onSelectEntity,
      onCursorMove,
      onZoomChange,
      onMeasureComplete,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const viewRef = useRef<ViewTransform>({ cx: 0, cy: 0, scale: 1 });
    const baseScaleRef = useRef<number>(1);
    const dragRef = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
    const measurePtsRef = useRef<Point2D[]>([]);
    const hoverWorldRef = useRef<Point2D | null>(null);
    const [, setSizeTick] = useState(0);

    const screenToWorld = useCallback((sx: number, sy: number): Point2D => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const v = viewRef.current;
      return {
        x: v.cx + (sx - rect.width / 2) / v.scale,
        y: v.cy - (sy - rect.height / 2) / v.scale,
      };
    }, []);

    const worldToScreen = useCallback((wx: number, wy: number, w: number, h: number): Point2D => {
      const v = viewRef.current;
      return {
        x: (wx - v.cx) * v.scale + w / 2,
        y: h / 2 - (wy - v.cy) * v.scale,
      };
    }, []);

    const draw = useCallback(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width <= 0 || height <= 0) return;

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Background
      ctx.fillStyle = darkCanvas ? "#070b14" : "#ffffff";
      ctx.fillRect(0, 0, width, height);

      // Subtle CAD grid dots
      ctx.fillStyle = darkCanvas ? "rgba(148,163,184,0.11)" : "rgba(100,116,139,0.16)";
      const gridStep = 24;
      for (let gx = 12; gx < width; gx += gridStep) {
        for (let gy = 12; gy < height; gy += gridStep) {
          ctx.fillRect(gx, gy, 1, 1);
        }
      }

      if (!document) {
        ctx.restore();
        return;
      }

      const v = viewRef.current;

      // Render entities with crisp non-scaling AutoCAD lineweights
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (const ent of document.entities) {
        if (!ent.visible || ent.kind === "DIMENSION") continue;
        const isSelected = ent.id === selectedEntityId;
        const strokeColor = isSelected ? "#38bdf8" : aciToHex(ent.colorIndex, darkCanvas);
        const lw = isSelected ? 2.4 : resolveStrokeWidthPx(ent.lineweight, ent.layer);
        const dash = isSelected ? [] : resolveDashPattern(ent.layer, ent.lineType);

        ctx.strokeStyle = strokeColor;
        ctx.fillStyle = strokeColor;
        ctx.lineWidth = lw;
        ctx.setLineDash(dash);

        if (ent.kind === "LINE" && ent.start && ent.end) {
          const a = worldToScreen(ent.start.x, ent.start.y, width, height);
          const b = worldToScreen(ent.end.x, ent.end.y, width, height);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        } else if (ent.kind === "SOLID" && ent.vertices && ent.vertices.length >= 3) {
          // Filled AutoCAD dimension arrowheads / solid fills
          ctx.setLineDash([]);
          ctx.beginPath();
          const first = worldToScreen(ent.vertices[0].x, ent.vertices[0].y, width, height);
          ctx.moveTo(first.x, first.y);
          for (let i = 1; i < ent.vertices.length; i++) {
            const p = worldToScreen(ent.vertices[i].x, ent.vertices[i].y, width, height);
            ctx.lineTo(p.x, p.y);
          }
          ctx.closePath();
          ctx.fill();
        } else if (ent.kind === "HATCH" && ent.vertices && ent.vertices.length >= 3) {
          // Clipped 45° diagonal ISO section hatch
          ctx.save();
          ctx.setLineDash([]);
          ctx.beginPath();
          const first = worldToScreen(ent.vertices[0].x, ent.vertices[0].y, width, height);
          ctx.moveTo(first.x, first.y);
          let minSx = first.x,
            maxSx = first.x,
            minSy = first.y,
            maxSy = first.y;
          for (let i = 0; i < ent.vertices.length - 1; i++) {
            const pts = sampleBulgeArc(ent.vertices[i], ent.vertices[i + 1], 12);
            for (let j = 1; j < pts.length; j++) {
              const p = worldToScreen(pts[j].x, pts[j].y, width, height);
              ctx.lineTo(p.x, p.y);
              if (p.x < minSx) minSx = p.x;
              if (p.x > maxSx) maxSx = p.x;
              if (p.y < minSy) minSy = p.y;
              if (p.y > maxSy) maxSy = p.y;
            }
          }
          ctx.closePath();
          ctx.clip();
          ctx.strokeStyle = strokeColor;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 0.7;
          const span = Math.max(maxSx - minSx, maxSy - minSy);
          const step = Math.max(7, Math.min(18, span / 18));
          ctx.beginPath();
          for (let x = minSx - span; x <= maxSx + span; x += step) {
            ctx.moveTo(x, maxSy + 4);
            ctx.lineTo(x + (maxSy - minSy) + 8, minSy - 4);
          }
          ctx.stroke();
          ctx.restore();
        } else if ((ent.kind === "POLYLINE" || ent.kind === "SPLINE") && ent.vertices && ent.vertices.length >= 2) {
          ctx.beginPath();
          const first = worldToScreen(ent.vertices[0].x, ent.vertices[0].y, width, height);
          ctx.moveTo(first.x, first.y);
          for (let i = 0; i < ent.vertices.length - 1; i++) {
            const pts = sampleBulgeArc(ent.vertices[i], ent.vertices[i + 1], 14);
            for (let j = 1; j < pts.length; j++) {
              const p = worldToScreen(pts[j].x, pts[j].y, width, height);
              ctx.lineTo(p.x, p.y);
            }
          }
          if (ent.closed && ent.vertices.length > 2) {
            const pts = sampleBulgeArc(ent.vertices[ent.vertices.length - 1], ent.vertices[0], 14);
            for (let j = 1; j < pts.length; j++) {
              const p = worldToScreen(pts[j].x, pts[j].y, width, height);
              ctx.lineTo(p.x, p.y);
            }
            ctx.closePath();
          }
          ctx.stroke();
        } else if (ent.kind === "CIRCLE" && ent.center && typeof ent.radius === "number") {
          const c = worldToScreen(ent.center.x, ent.center.y, width, height);
          const rPx = ent.radius * v.scale;
          if (rPx >= 0.4) {
            ctx.beginPath();
            ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (
          ent.kind === "ARC" &&
          ent.center &&
          typeof ent.radius === "number" &&
          typeof ent.startAngle === "number" &&
          typeof ent.endAngle === "number"
        ) {
          const c = worldToScreen(ent.center.x, ent.center.y, width, height);
          const rPx = ent.radius * v.scale;
          if (rPx >= 0.4) {
            ctx.beginPath();
            // Canvas Y is inverted relative to CAD Y
            ctx.arc(c.x, c.y, rPx, -ent.startAngle, -ent.endAngle, true);
            ctx.stroke();
          }
        } else if (ent.kind === "POINT" && ent.center) {
          // Non-scaling CAD point marker (cross + dot) — stays visible at every zoom level
          const p = worldToScreen(ent.center.x, ent.center.y, width, height);
          const arm = isSelected ? 5 : 2.8;
          ctx.setLineDash([]);
          ctx.lineWidth = isSelected ? 1.8 : 0.9;
          ctx.beginPath();
          ctx.moveTo(p.x - arm, p.y);
          ctx.lineTo(p.x + arm, p.y);
          ctx.moveTo(p.x, p.y - arm);
          ctx.lineTo(p.x, p.y + arm);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(p.x, p.y, isSelected ? 2 : 1, 0, Math.PI * 2);
          ctx.fill();
        } else if ((ent.kind === "TEXT" || ent.kind === "MTEXT") && ent.center && ent.text) {
          // Never hide text when zooming out — clamp softly so labels remain readable at any zoom level
          const pxSize = Math.max(2.2, Math.min(180, (ent.textHeight || 2.5) * v.scale));
          const p = worldToScreen(ent.center.x, ent.center.y, width, height);
          const cleaned = cleanCadText(ent.text);
          if (cleaned) {
            ctx.setLineDash([]);
            ctx.save();
            ctx.translate(p.x, p.y);
            if (ent.rotation) ctx.rotate(-ent.rotation);
            ctx.font = `400 ${pxSize.toFixed(1)}px Arial, sans-serif`;
            ctx.textBaseline = "bottom";
            ctx.fillText(cleaned, 0, 0);
            ctx.restore();
          }
        }
      }

      // Draw completed measurement annotations
      ctx.setLineDash([]);
      for (const m of measurements) {
        if (!m.points.length) continue;
        const pts = m.points.map((p) => worldToScreen(p.x, p.y, width, height));
        ctx.strokeStyle = "#f59e0b";
        ctx.fillStyle = "#f59e0b";
        ctx.lineWidth = 1.4;

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        if (m.kind === "area" && pts.length > 2) ctx.closePath();
        ctx.stroke();

        for (const p of pts) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        const anchor = pts[Math.floor(pts.length / 2)];
        ctx.font = "600 11px ui-monospace, SFMono-Regular, monospace";
        const textW = ctx.measureText(m.label).width;
        ctx.fillStyle = darkCanvas ? "rgba(15,23,42,0.9)" : "rgba(255,255,255,0.95)";
        ctx.fillRect(anchor.x - textW / 2 - 5, anchor.y - 22, textW + 10, 17);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 1;
        ctx.strokeRect(anchor.x - textW / 2 - 5, anchor.y - 22, textW + 10, 17);
        ctx.fillStyle = "#f59e0b";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(m.label, anchor.x, anchor.y - 13.5);
        ctx.textAlign = "left";
      }

      // Draw active in-progress measurement rubber-band
      const mPts = measurePtsRef.current;
      const hover = hoverWorldRef.current;
      if (mPts.length > 0 && hover && activeTool.startsWith("measure-")) {
        const sPts = [...mPts, hover].map((p) => worldToScreen(p.x, p.y, width, height));
        ctx.strokeStyle = "#38bdf8";
        ctx.fillStyle = "#38bdf8";
        ctx.lineWidth = 1.25;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(sPts[0].x, sPts[0].y);
        for (let i = 1; i < sPts.length; i++) ctx.lineTo(sPts[i].x, sPts[i].y);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const p of sPts.slice(0, -1)) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }, [document, selectedEntityId, measurements, darkCanvas, activeTool, worldToScreen]);

    const fitBounds = useCallback(
      (bbox: BoundingBox2D) => {
        const container = containerRef.current;
        if (!container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w <= 0 || h <= 0) return;

        const bw = Math.max(bbox.maxX - bbox.minX, 1e-3);
        const bh = Math.max(bbox.maxY - bbox.minY, 1e-3);
        const pad = 0.88;
        const scale = Math.min((w * pad) / bw, (h * pad) / bh);
        viewRef.current = {
          cx: (bbox.minX + bbox.maxX) / 2,
          cy: (bbox.minY + bbox.maxY) / 2,
          scale,
        };
        baseScaleRef.current = scale;
        onZoomChange(100);
        draw();
      },
      [draw, onZoomChange]
    );

    useEffect(() => {
      if (document?.metadata.bounds) {
        fitBounds(document.metadata.bounds);
      }
    }, [document, fitBounds]);

    useEffect(() => {
      draw();
    }, [draw, layersKey]);

    useEffect(() => {
      measurePtsRef.current = [];
      draw();
    }, [activeTool, draw]);

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const ro = new ResizeObserver(() => {
        setSizeTick((t) => t + 1);
        draw();
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, [draw]);

    const zoomBy = useCallback(
      (factor: number, sx?: number, sy?: number) => {
        const container = containerRef.current;
        if (!container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        const px = sx ?? w / 2;
        const py = sy ?? h / 2;
        const before = screenToWorld(px, py);
        const nextScale = Math.max(baseScaleRef.current * 0.15, Math.min(baseScaleRef.current * 40, viewRef.current.scale * factor));
        viewRef.current.scale = nextScale;
        const after = screenToWorld(px, py);
        viewRef.current.cx += before.x - after.x;
        viewRef.current.cy += before.y - after.y;
        onZoomChange(Math.round((nextScale / baseScaleRef.current) * 100));
        draw();
      },
      [draw, onZoomChange, screenToWorld]
    );

    useImperativeHandle(ref, () => ({
      zoomIn: () => zoomBy(1.25),
      zoomOut: () => zoomBy(0.8),
      fitToScreen: () => {
        if (document?.metadata.bounds) fitBounds(document.metadata.bounds);
      },
      resetView: () => {
        if (document?.metadata.bounds) fitBounds(document.metadata.bounds);
      },
    }));

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const world = screenToWorld(sx, sy);

      // Middle mouse button or Pan tool starts panning
      if (e.button === 1 || activeTool === "pan") {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = { x: e.clientX, y: e.clientY, cx: viewRef.current.cx, cy: viewRef.current.cy };
        return;
      }

      if (e.button !== 0 || !document) return;

      // Measurement tools (all computed strictly in drawing coordinates)
      if (activeTool === "measure-distance") {
        measurePtsRef.current.push(world);
        if (measurePtsRef.current.length >= 2) {
          const [p1, p2] = measurePtsRef.current;
          measurePtsRef.current = [];
          onMeasureComplete(
            measurePointDistance(p1, p2, document.metadata.units, displayUnit, precision)
          );
        }
        draw();
        return;
      }

      if (activeTool === "measure-angle") {
        measurePtsRef.current.push(world);
        if (measurePtsRef.current.length >= 3) {
          const [p1, vertex, p2] = measurePtsRef.current;
          measurePtsRef.current = [];
          onMeasureComplete(measureThreePointAngle(vertex, p1, p2, precision));
        }
        draw();
        return;
      }

      if (activeTool === "measure-radius") {
        measurePtsRef.current.push(world);
        if (measurePtsRef.current.length >= 2) {
          const [center, edge] = measurePtsRef.current;
          measurePtsRef.current = [];
          onMeasureComplete(
            measureCircleRadius(center, edge, document.metadata.units, displayUnit, precision)
          );
        }
        draw();
        return;
      }

      if (activeTool === "measure-area") {
        measurePtsRef.current.push(world);
        draw();
        return;
      }

      // Select tool: start potential drag, else hit-test on click
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = { x: e.clientX, y: e.clientY, cx: viewRef.current.cx, cy: viewRef.current.cy };
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const world = screenToWorld(sx, sy);
      hoverWorldRef.current = world;
      onCursorMove(world);

      if (dragRef.current) {
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        viewRef.current.cx = dragRef.current.cx - dx / viewRef.current.scale;
        viewRef.current.cy = dragRef.current.cy + dy / viewRef.current.scale;
        draw();
        return;
      }

      if (activeTool.startsWith("measure-") && measurePtsRef.current.length > 0) {
        draw();
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!dragRef.current) return;
      const moved = Math.hypot(e.clientX - dragRef.current.x, e.clientY - dragRef.current.y);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      dragRef.current = null;

      // Click (not drag) in Select mode runs real drawing-space hit-testing
      if (moved < 4 && activeTool === "select" && document && e.button === 0) {
        const rect = e.currentTarget.getBoundingClientRect();
        const world = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        const tol = 7 / viewRef.current.scale;
        let bestId: string | null = null;
        let bestDist = Infinity;
        for (const ent of document.entities) {
          const d = hitTestEntity(ent, world, tol);
          if (d !== null && d < bestDist) {
            bestDist = d;
            bestId = ent.id;
          }
        }
        onSelectEntity(bestId);
      }
    };

    const handleDoubleClick = () => {
      if (activeTool === "measure-area" && measurePtsRef.current.length >= 3 && document) {
        const pts = [...measurePtsRef.current];
        measurePtsRef.current = [];
        onMeasureComplete(
          measureClosedArea(pts, document.metadata.units, displayUnit, precision)
        );
        draw();
        return;
      }
      if (document?.metadata.bounds) {
        fitBounds(document.metadata.bounds);
      }
    };

    const cursorClass =
      activeTool === "pan"
        ? "cursor-grab active:cursor-grabbing"
        : activeTool.startsWith("measure-")
          ? "cursor-crosshair"
          : "cursor-default";

    return (
      <div ref={containerRef} className="relative h-full w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onWheel={(e) => {
            e.preventDefault();
            const rect = e.currentTarget.getBoundingClientRect();
            zoomBy(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX - rect.left, e.clientY - rect.top);
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
          onDoubleClick={handleDoubleClick}
          className={`block h-full w-full touch-none ${cursorClass}`}
        />
      </div>
    );
  }
);
