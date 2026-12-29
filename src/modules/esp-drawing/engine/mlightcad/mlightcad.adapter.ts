import type { IDrawingEngine } from "../drawing-engine.interface";
import type {
  DrawingDocument,
  DrawingEntity,
  DrawingLayer,
  DrawingMetadata,
  DrawingSource,
  DrawingTool,
  DrawingUnit,
  DrawingViewMode,
  EngineCapabilities,
  EntityPropertyRow,
  LoadDrawingOptions,
  MeasurementRecord,
  Point2D,
} from "../drawing-engine.types";
import type { BoundingBox2D, PolylineVertex } from "../../types";
import { resolveDrawingSource } from "../../services/drawing-file.service";
import {
  computePolygonArea,
  computePolylineLength,
  dist2D,
  measureCircleRadius,
  measureClosedArea,
  measurePointDistance,
  measureThreePointAngle,
} from "../../services/drawing-measurement.service";
import { buildEntityPropertyRows } from "../../services/drawing-metadata.service";
import { aciToHex, cleanCadText } from "../../utils/drawing-format";
import { parseInsUnits } from "../../utils/drawing-units";
import { detectDwgVersion } from "../../utils/drawing-validation";
import { loadLibreDwgWasm } from "./mlightcad.loader";
import type { RawDwgBlockRecord, RawDwgDatabase, RawDwgEntity } from "./mlightcad.types";

interface Transform2D {
  ox: number;
  oy: number;
  sx: number;
  sy: number;
  rot: number;
}

function applyTransform(x: number, y: number, t: Transform2D): Point2D {
  const px = x * t.sx;
  const py = y * t.sy;
  if (!t.rot) return { x: px + t.ox, y: py + t.oy };
  const c = Math.cos(t.rot);
  const s = Math.sin(t.rot);
  return { x: px * c - py * s + t.ox, y: px * s + py * c + t.oy };
}

function entityBBox(e: DrawingEntity): BoundingBox2D | undefined {
  const xs: number[] = [];
  const ys: number[] = [];
  if (e.start) {
    xs.push(e.start.x);
    ys.push(e.start.y);
  }
  if (e.end) {
    xs.push(e.end.x);
    ys.push(e.end.y);
  }
  if (e.center && typeof e.radius === "number" && e.radius < 1e6) {
    xs.push(e.center.x - e.radius, e.center.x + e.radius);
    ys.push(e.center.y - e.radius, e.center.y + e.radius);
  } else if (e.center) {
    xs.push(e.center.x);
    ys.push(e.center.y);
  }
  if (e.vertices?.length) {
    for (const v of e.vertices) {
      xs.push(v.x);
      ys.push(v.y);
    }
  }
  if (!xs.length || !ys.length) return undefined;
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

function computeRobustBounds(entities: DrawingEntity[]): BoundingBox2D {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const e of entities) {
    if (!e.bbox) continue;
    xs.push(e.bbox.minX, e.bbox.maxX);
    ys.push(e.bbox.minY, e.bbox.maxY);
  }
  if (!xs.length || !ys.length) {
    return { minX: 0, minY: 0, maxX: 100, maxY: 100 };
  }
  xs.sort((a, b) => a - b);
  ys.sort((a, b) => a - b);
  const lo = Math.floor(xs.length * 0.01);
  const hi = Math.max(lo, Math.ceil(xs.length * 0.99) - 1);
  let minX = xs[0];
  let maxX = xs[xs.length - 1];
  let minY = ys[0];
  let maxY = ys[ys.length - 1];
  const rX = xs[hi] - xs[lo];
  const rY = ys[hi] - ys[lo];
  if (rX > 0 && maxX - minX > rX * 6) {
    minX = xs[lo];
    maxX = xs[hi];
  }
  if (rY > 0 && maxY - minY > rY * 6) {
    minY = ys[lo];
    maxY = ys[hi];
  }
  return { minX, minY, maxX, maxY };
}

/**
 * ESP CORE adapter for `@mlightcad/libredwg-web` (GPL-3.0).
 * Runs 100% locally in the browser using WebAssembly with zero external uploads.
 */
export class MLightCadAdapter implements IDrawingEngine {
  readonly id = "mlightcad-libredwg-wasm";
  readonly name = "LibreDWG WASM (MLightCAD)";
  readonly license = "GPL-3.0";
  readonly capabilities: EngineCapabilities = {
    supportsDwg: true,
    supportsDxf: true,
    supports2D: true,
    supports3D: false,
    supportsLayers: true,
    supportsSelection: true,
    supportsMeasurements: true,
    localOnly: true,
  };

  private doc: DrawingDocument | null = null;
  private selectedEntityId: string | null = null;
  private cursorCoords: Point2D = { x: 0, y: 0 };
  private disposed = false;

  async initialize(): Promise<void> {
    if (this.disposed) this.disposed = false;
    await loadLibreDwgWasm("/libredwg/wasm");
  }

  async loadFile(source: DrawingSource, options?: LoadDrawingOptions): Promise<DrawingDocument> {
    const t0 = performance.now();
    const resolved = await resolveDrawingSource(source, options?.fileName || "drawing.dwg");
    const warnings: string[] = [];
    const unsupported: Record<string, number> = {};

    const lib = await loadLibreDwgWasm("/libredwg/wasm");
    const fileType = resolved.format === "dxf" ? lib.dxfFileType : lib.dwgFileType;
    const versionInfo = resolved.format === "dwg" ? detectDwgVersion(resolved.buffer) : null;

    let rawDb: RawDwgDatabase;
    const ptr = lib.instance.dwg_read_data(resolved.buffer, fileType);
    if (!ptr) {
      throw new Error(`Could not decode ${resolved.format.toUpperCase()} file locally.`);
    }

    try {
      rawDb = lib.instance.convert(ptr);
    } finally {
      try {
        lib.instance.dwg_free(ptr);
      } catch {
        // Ignore WASM free warnings
      }
    }

    const layerTable = new Map<string, { colorIndex: number; visible: boolean; frozen?: boolean; lineType?: string; lineweight?: number }>();
    for (const l of rawDb.tables?.LAYER?.entries ?? []) {
      const name = (l.name || "0").trim();
      layerTable.set(name, {
        colorIndex: typeof l.colorIndex === "number" ? Math.abs(l.colorIndex) : 7,
        visible: !l.off && !l.frozen,
        frozen: Boolean(l.frozen),
        lineType: l.lineType || undefined,
        lineweight: typeof l.lineweight === "number" ? l.lineweight : undefined,
      });
    }

    const blocks = new Map<string, RawDwgBlockRecord>();
    for (const b of rawDb.tables?.BLOCK_RECORD?.entries ?? []) {
      if (b.name && Array.isArray(b.entities) && b.entities.length > 0) {
        blocks.set(b.name, b);
      }
    }

    const entities: DrawingEntity[] = [];
    let counter = 0;

    const visit = (
      rawEnts: RawDwgEntity[],
      t: Transform2D,
      parentLayer: string | undefined,
      parentColor: number | undefined,
      sourceBlock: string | undefined,
      depth: number
    ) => {
      if (depth > 3) return;
      for (const e of rawEnts) {
        if (!e || e.isVisible === false) continue;
        const type = String(e.type || "").toUpperCase();
        const layer = e.layer && e.layer !== "0" ? e.layer : parentLayer || e.layer || "0";
        const lInfo = layerTable.get(layer);
        const rawColor =
          e.colorIndex !== undefined && e.colorIndex !== 256 && e.colorIndex !== 0
            ? Math.abs(e.colorIndex)
            : parentColor !== undefined
              ? parentColor
              : lInfo?.colorIndex ?? 7;

        // Expand INSERT & DIMENSION anonymous blocks
        if ((type === "INSERT" || type === "DIMENSION") && e.name && blocks.has(e.name)) {
          const blk = blocks.get(e.name)!;
          const isDim = type === "DIMENSION";
          const pos = isDim ? { x: 0, y: 0 } : e.position || { x: 0, y: 0 };
          const bsx = isDim ? 1 : e.xScale ?? 1;
          const bsy = isDim ? 1 : e.yScale ?? 1;
          const brot = isDim ? 0 : e.rotation || 0;
          const nextT: Transform2D = {
            ox: t.ox + (pos.x || 0) * t.sx,
            oy: t.oy + (pos.y || 0) * t.sy,
            sx: t.sx * bsx,
            sy: t.sy * bsy,
            rot: t.rot + brot,
          };
          if (isDim && typeof e.measurement === "number") {
            // Keep metadata record for dimension inspection
            counter += 1;
            const dimEnt: DrawingEntity = {
              id: `dim-${counter}`,
              handle: e.handle,
              kind: "DIMENSION",
              nativeType: "DIMENSION",
              layer,
              colorIndex: rawColor,
              colorHex: aciToHex(rawColor, true),
              lineweight: e.lineweight,
              visible: lInfo?.visible ?? true,
              dimensionMeasurement: e.measurement,
              dimensionText: cleanCadText(e.text),
              text: cleanCadText(e.text) || undefined,
              sourceBlock: e.name,
            };
            entities.push(dimEnt);
          }
          visit(blk.entities || [], nextT, layer, rawColor, e.name, depth + 1);
          continue;
        }

        const scaleMag = Math.max(Math.abs(t.sx), Math.abs(t.sy));
        const base = {
          id: `ent-${++counter}`,
          handle: e.handle,
          nativeType: type,
          layer,
          colorIndex: rawColor,
          colorHex: aciToHex(rawColor, true),
          lineType: e.lineType || lInfo?.lineType || undefined,
          lineweight: typeof e.lineweight === "number" && e.lineweight > 0 ? e.lineweight : lInfo?.lineweight,
          visible: lInfo?.visible ?? true,
          sourceBlock,
        };

        let normalized: DrawingEntity | null = null;

        if (type === "LINE" && e.startPoint && e.endPoint) {
          const start = applyTransform(e.startPoint.x, e.startPoint.y, t);
          const end = applyTransform(e.endPoint.x, e.endPoint.y, t);
          normalized = {
            ...base,
            kind: "LINE",
            start,
            end,
            length: dist2D(start, end),
          };
        } else if (type === "LWPOLYLINE" || type === "POLYLINE") {
          const verts: PolylineVertex[] = (e.vertices || [])
            .filter((v) => Number.isFinite(v.x) && Number.isFinite(v.y))
            .map((v) => {
              const p = applyTransform(v.x, v.y, t);
              return { x: p.x, y: p.y, bulge: v.bulge || 0 };
            });
          if (verts.length >= 2) {
            const closed = Boolean(e.closed || (typeof e.flag === "number" && (e.flag & 1) === 1));
            normalized = {
              ...base,
              kind: "POLYLINE",
              vertices: verts,
              closed,
              length: computePolylineLength(verts, closed),
              area: closed && verts.length >= 3 ? computePolygonArea(verts) : undefined,
            };
          }
        } else if (type === "CIRCLE" && e.center && typeof e.radius === "number") {
          const center = applyTransform(e.center.x, e.center.y, t);
          const radius = e.radius * scaleMag;
          normalized = {
            ...base,
            kind: "CIRCLE",
            center,
            radius,
            diameter: radius * 2,
            length: 2 * Math.PI * radius,
            area: Math.PI * radius * radius,
          };
        } else if (type === "ARC" && e.center && typeof e.radius === "number") {
          const center = applyTransform(e.center.x, e.center.y, t);
          const radius = e.radius * scaleMag;
          const startAngle = (e.startAngle || 0) + t.rot;
          const endAngle = (e.endAngle || 0) + t.rot;
          let sweep = endAngle - startAngle;
          while (sweep < 0) sweep += Math.PI * 2;
          normalized = {
            ...base,
            kind: "ARC",
            center,
            radius,
            diameter: radius * 2,
            startAngle,
            endAngle,
            length: radius * sweep,
          };
        } else if (type === "SPLINE" && Array.isArray(e.controlPoints) && e.controlPoints.length >= 2) {
          const verts: PolylineVertex[] = e.controlPoints
            .filter((v) => Number.isFinite(v.x) && Number.isFinite(v.y))
            .map((v) => {
              const p = applyTransform(v.x, v.y, t);
              return { x: p.x, y: p.y, bulge: 0 };
            });
          if (verts.length >= 2) {
            normalized = {
              ...base,
              kind: "SPLINE",
              vertices: verts,
              length: computePolylineLength(verts, false),
            };
          }
        } else if (type === "POINT" && (e.position || e.startPoint)) {
          const rp = e.position || e.startPoint!;
          if (Number.isFinite(rp.x) && Number.isFinite(rp.y)) {
            normalized = {
              ...base,
              kind: "POINT",
              center: applyTransform(rp.x, rp.y, t),
            };
          }
        } else if ((type === "TEXT" || type === "MTEXT") && (e.startPoint || e.position)) {
          const rp = e.startPoint || e.position!;
          const text = cleanCadText(e.text);
          if (text) {
            normalized = {
              ...base,
              kind: type === "MTEXT" ? "MTEXT" : "TEXT",
              center: applyTransform(rp.x, rp.y, t),
              text,
              textHeight: (e.textHeight || 2.5) * scaleMag,
              rotation: (e.rotation || 0) + t.rot,
              halign: e.halign,
              valign: e.valign,
            };
          }
        } else if (type === "HATCH" || type === "SOLID" || type === "3DSOLID" || type === "VIEWPORT" || type === "LEADER") {
          unsupported[type] = (unsupported[type] || 0) + 1;
        } else if (type) {
          unsupported[type] = (unsupported[type] || 0) + 1;
        }

        if (normalized) {
          normalized.bbox = entityBBox(normalized);
          entities.push(normalized);
        }
      }
    };

    visit(rawDb.entities || [], { ox: 0, oy: 0, sx: 1, sy: 1, rot: 0 }, undefined, undefined, undefined, 0);

    // Count entities per layer
    const counts = new Map<string, number>();
    for (const ent of entities) {
      counts.set(ent.layer, (counts.get(ent.layer) || 0) + 1);
      if (!layerTable.has(ent.layer)) {
        layerTable.set(ent.layer, { colorIndex: ent.colorIndex, visible: true });
      }
    }

    const layers: DrawingLayer[] = Array.from(layerTable.entries())
      .map(([name, info]) => ({
        name,
        colorIndex: info.colorIndex,
        colorHex: aciToHex(info.colorIndex, true),
        visible: info.visible,
        frozen: info.frozen,
        lineType: info.lineType,
        lineweight: info.lineweight,
        entityCount: counts.get(name) || 0,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const detectedUnits = parseInsUnits(rawDb.header?.INSUNITS);
    const units: DrawingUnit = options?.unitOverride ?? detectedUnits;
    const unitsConfirmed = Boolean(options?.unitOverride) || detectedUnits !== "unitless";
    if (!unitsConfirmed) {
      warnings.push("Drawing units ($INSUNITS) are undefined. Please confirm units before measuring.");
    }

    const bounds = computeRobustBounds(entities);
    const metadata: DrawingMetadata = {
      fileName: resolved.fileName,
      format: resolved.format,
      fileSizeBytes: resolved.byteLength,
      versionCode: versionInfo?.code,
      versionLabel: versionInfo?.label,
      units,
      unitsConfirmed,
      entityCount: entities.length,
      layerCount: layers.length,
      blockCount: blocks.size,
      bounds,
      parseTimeMs: Math.round(performance.now() - t0),
      engineName: this.name,
      engineLicense: this.license,
      warnings,
      unsupportedEntityTypes: unsupported,
    };

    this.doc = { metadata, layers, entities };
    this.selectedEntityId = null;
    return this.doc;
  }

  unloadFile(): void {
    this.doc = null;
    this.selectedEntityId = null;
  }

  dispose(): void {
    this.unloadFile();
    this.disposed = true;
  }

  zoomIn(): void {}
  zoomOut(): void {}
  zoomExtents(): void {}
  fitToScreen(): void {}
  setViewMode(_mode: DrawingViewMode): void {}
  setActiveTool(_tool: DrawingTool): void {}

  getLayers(): DrawingLayer[] {
    return this.doc?.layers ?? [];
  }

  setLayerVisibility(layerName: string, visible: boolean): void {
    if (!this.doc) return;
    for (const l of this.doc.layers) {
      if (l.name === layerName) l.visible = visible;
    }
    for (const e of this.doc.entities) {
      if (e.layer === layerName) e.visible = visible;
    }
  }

  setAllLayersVisibility(visible: boolean): void {
    if (!this.doc) return;
    for (const l of this.doc.layers) l.visible = visible;
    for (const e of this.doc.entities) e.visible = visible;
  }

  isolateLayer(layerName: string): void {
    if (!this.doc) return;
    for (const l of this.doc.layers) {
      l.visible = l.name === layerName;
    }
    for (const e of this.doc.entities) {
      e.visible = e.layer === layerName;
    }
  }

  getEntities(): DrawingEntity[] {
    return this.doc?.entities ?? [];
  }

  selectEntity(entityId: string | null): DrawingEntity | null {
    this.selectedEntityId = entityId;
    if (!entityId || !this.doc) return null;
    return this.doc.entities.find((e) => e.id === entityId) ?? null;
  }

  getEntityProperties(entityId: string, unit?: DrawingUnit, precision = 2): EntityPropertyRow[] {
    if (!this.doc) return [];
    const ent = this.doc.entities.find((e) => e.id === entityId);
    if (!ent) return [];
    const srcUnit = this.doc.metadata.units;
    return buildEntityPropertyRows(ent, srcUnit, unit ?? srcUnit, precision);
  }

  clearSelection(): void {
    this.selectedEntityId = null;
  }

  measureDistance(p1: Point2D, p2: Point2D, unit?: DrawingUnit, precision = 2): MeasurementRecord {
    const srcUnit = this.doc?.metadata.units ?? "unitless";
    return measurePointDistance(p1, p2, srcUnit, unit ?? srcUnit, precision);
  }

  measureAngle(vertex: Point2D, p1: Point2D, p2: Point2D, precision = 2): MeasurementRecord {
    return measureThreePointAngle(vertex, p1, p2, precision);
  }

  measureRadius(center: Point2D, edge: Point2D, unit?: DrawingUnit, precision = 2): MeasurementRecord {
    const srcUnit = this.doc?.metadata.units ?? "unitless";
    return measureCircleRadius(center, edge, srcUnit, unit ?? srcUnit, precision);
  }

  measureArea(points: Point2D[], unit?: DrawingUnit, precision = 2): MeasurementRecord {
    const srcUnit = this.doc?.metadata.units ?? "unitless";
    return measureClosedArea(points, srcUnit, unit ?? srcUnit, precision);
  }

  getDrawingMetadata(): DrawingMetadata | null {
    return this.doc?.metadata ?? null;
  }

  getCurrentCoordinates(): Point2D {
    return this.cursorCoords;
  }
}
