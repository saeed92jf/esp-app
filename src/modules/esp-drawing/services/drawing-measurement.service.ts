import type { DrawingUnit, MeasurementRecord, Point2D, PolylineVertex } from "../types";
import { convertArea, convertLength, formatArea, formatLength, formatNumber } from "../utils/drawing-units";

let seq = 0;
function nextMeasurementId(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

export function dist2D(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Exact arc length of a bulge segment between two polyline vertices.
 * AutoCAD bulge = tan(included_angle / 4).
 */
export function bulgeSegmentLength(a: PolylineVertex, b: PolylineVertex): number {
  const chord = dist2D(a, b);
  const bulge = a.bulge || 0;
  if (!bulge || Math.abs(bulge) < 1e-9 || chord < 1e-12) return chord;
  const theta = 4 * Math.atan(Math.abs(bulge));
  const r = chord / (2 * Math.sin(theta / 2));
  return r * theta;
}

export function computePolylineLength(vertices: PolylineVertex[], closed = false): number {
  if (vertices.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < vertices.length - 1; i++) {
    total += bulgeSegmentLength(vertices[i], vertices[i + 1]);
  }
  if (closed && vertices.length > 2) {
    total += bulgeSegmentLength(vertices[vertices.length - 1], vertices[0]);
  }
  return total;
}

/**
 * Exact polygon area using shoelace formula + circular segment corrections for bulge arcs.
 */
export function computePolygonArea(vertices: Point2D[] | PolylineVertex[]): number {
  if (vertices.length < 3) return 0;
  let sum = 0;
  let bulgeCorr = 0;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i] as PolylineVertex;
    const b = vertices[(i + 1) % vertices.length] as PolylineVertex;
    sum += a.x * b.y - b.x * a.y;
    const bulge = a.bulge || 0;
    if (bulge && Math.abs(bulge) > 1e-9) {
      const chord = dist2D(a, b);
      const theta = 4 * Math.atan(Math.abs(bulge));
      const r = chord / (2 * Math.sin(theta / 2));
      const segArea = 0.5 * r * r * (theta - Math.sin(theta));
      bulgeCorr += bulge > 0 ? segArea : -segArea;
    }
  }
  return Math.abs(sum * 0.5 + bulgeCorr);
}

/**
 * Computes distance between two points strictly in drawing coordinates.
 */
export function measurePointDistance(
  p1: Point2D,
  p2: Point2D,
  sourceUnit: DrawingUnit,
  targetUnit: DrawingUnit = sourceUnit,
  precision = 2,
  nativeDimensionValue?: number
): MeasurementRecord {
  const rawDist = dist2D(p1, p2);
  const value = convertLength(rawDist, sourceUnit, targetUnit);
  const dx = convertLength(Math.abs(p2.x - p1.x), sourceUnit, targetUnit);
  const dy = convertLength(Math.abs(p2.y - p1.y), sourceUnit, targetUnit);
  const discrepancy =
    nativeDimensionValue != null ? Number((value - nativeDimensionValue).toFixed(precision)) : undefined;

  return {
    id: nextMeasurementId("dist"),
    kind: "distance",
    points: [p1, p2],
    unit: targetUnit,
    precision,
    value,
    dx,
    dy,
    nativeDimensionValue,
    discrepancy,
    label: formatLength(value, targetUnit, precision),
    createdAt: Date.now(),
  };
}

/**
 * Computes included angle in degrees between rays (vertex -> p1) and (vertex -> p2).
 */
export function measureThreePointAngle(
  vertex: Point2D,
  p1: Point2D,
  p2: Point2D,
  precision = 2
): MeasurementRecord {
  const v1x = p1.x - vertex.x;
  const v1y = p1.y - vertex.y;
  const v2x = p2.x - vertex.x;
  const v2y = p2.y - vertex.y;
  const m1 = Math.hypot(v1x, v1y);
  const m2 = Math.hypot(v2x, v2y);
  let deg = 0;
  if (m1 > 1e-12 && m2 > 1e-12) {
    const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
    deg = (Math.acos(cos) * 180) / Math.PI;
  }
  return {
    id: nextMeasurementId("ang"),
    kind: "angle",
    points: [p1, vertex, p2],
    unit: "unitless",
    precision,
    value: deg,
    label: `${formatNumber(deg, precision)}°`,
    createdAt: Date.now(),
  };
}

export function measureCircleRadius(
  center: Point2D,
  edge: Point2D,
  sourceUnit: DrawingUnit,
  targetUnit: DrawingUnit = sourceUnit,
  precision = 2
): MeasurementRecord {
  const rawR = dist2D(center, edge);
  const value = convertLength(rawR, sourceUnit, targetUnit);
  const diameter = value * 2;
  return {
    id: nextMeasurementId("rad"),
    kind: "radius",
    points: [center, edge],
    unit: targetUnit,
    precision,
    value,
    diameter,
    label: `R ${formatLength(value, targetUnit, precision)}`,
    createdAt: Date.now(),
  };
}

export function measureClosedArea(
  points: Point2D[],
  sourceUnit: DrawingUnit,
  targetUnit: DrawingUnit = sourceUnit,
  precision = 2
): MeasurementRecord {
  const rawArea = computePolygonArea(points);
  const value = convertArea(rawArea, sourceUnit, targetUnit);
  const rawPerim = computePolylineLength(
    points.map((p) => ({ x: p.x, y: p.y })),
    true
  );
  const perimeter = convertLength(rawPerim, sourceUnit, targetUnit);
  return {
    id: nextMeasurementId("area"),
    kind: "area",
    points,
    unit: targetUnit,
    precision,
    value,
    perimeter,
    label: formatArea(value, targetUnit, precision),
    createdAt: Date.now(),
  };
}

/**
 * Converts a bulge segment into sampled polyline points for accurate Canvas2D arc rendering & hit-testing.
 */
export function sampleBulgeArc(
  a: PolylineVertex,
  b: PolylineVertex,
  segments = 16
): Point2D[] {
  const bulge = a.bulge || 0;
  if (!bulge || Math.abs(bulge) < 1e-6) return [a, b];

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const chord = Math.hypot(dx, dy);
  if (chord < 1e-10) return [a, b];

  const theta = 4 * Math.atan(bulge); // signed included angle
  const r = chord / (2 * Math.sin(Math.abs(theta) / 2));
  const halfChord = chord / 2;
  const d = Math.sqrt(Math.max(0, r * r - halfChord * halfChord));
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  // Unit perpendicular (left of a->b)
  const nx = -dy / chord;
  const ny = dx / chord;
  const sign = bulge > 0 ? 1 : -1;
  const s = Math.abs(theta) > Math.PI ? -sign : sign;
  const cx = mx + nx * d * s;
  const cy = my + ny * d * s;

  const startAng = Math.atan2(a.y - cy, a.x - cx);
  const steps = Math.max(6, Math.min(36, Math.ceil((Math.abs(theta) / (Math.PI * 2)) * segments * 2)));
  const pts: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const ang = startAng + (theta * i) / steps;
    pts.push({ x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) });
  }
  return pts;
}
