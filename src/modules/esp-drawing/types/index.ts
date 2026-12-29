export type DrawingUnit = "mm" | "cm" | "m" | "in" | "ft" | "unitless";

export type DrawingViewMode = "2d" | "3d";

export type DrawingTool =
  | "select"
  | "pan"
  | "measure-distance"
  | "measure-angle"
  | "measure-radius"
  | "measure-area";

export type DrawingFileFormat = "dwg" | "dxf";

export type DrawingStatus = "idle" | "loading" | "ready" | "error";

export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D extends Point2D {
  z?: number;
}

export interface BoundingBox2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface PolylineVertex {
  x: number;
  y: number;
  bulge?: number;
}

export interface DrawingLayer {
  name: string;
  colorIndex: number;
  colorHex: string;
  visible: boolean;
  off?: boolean;
  frozen?: boolean;
  locked?: boolean;
  lineType?: string;
  lineweight?: number;
  entityCount: number;
  renderedCount?: number;
  unsupportedCount?: number;
}

export type NormalizedEntityKind =
  | "LINE"
  | "POLYLINE"
  | "SOLID"
  | "HATCH"
  | "CIRCLE"
  | "ARC"
  | "ELLIPSE"
  | "SPLINE"
  | "TEXT"
  | "MTEXT"
  | "POINT"
  | "DIMENSION";

export interface DrawingEntity {
  id: string;
  handle?: string;
  kind: NormalizedEntityKind;
  nativeType: string;
  layer: string;
  colorIndex: number;
  colorHex: string;
  lineType?: string;
  lineweight?: number; // hundredths of mm (AutoCAD convention)
  visible: boolean;
  // Geometry (all in native drawing coordinates)
  start?: Point2D;
  end?: Point2D;
  center?: Point2D;
  radius?: number;
  startAngle?: number; // radians
  endAngle?: number; // radians
  vertices?: PolylineVertex[];
  closed?: boolean;
  text?: string;
  textHeight?: number;
  rotation?: number; // radians
  halign?: number;
  valign?: number;
  // Native dimension info (kept strictly separate from calculated geometry)
  dimensionMeasurement?: number;
  dimensionText?: string;
  // Derived engineering properties (computed in drawing coordinates)
  length?: number;
  area?: number;
  diameter?: number;
  bbox?: BoundingBox2D;
  // Origin metadata if expanded from a block
  sourceBlock?: string;
}

export interface DrawingMetadata {
  fileName: string;
  format: DrawingFileFormat;
  fileSizeBytes: number;
  versionCode?: string;
  versionLabel?: string;
  units: DrawingUnit;
  unitsConfirmed: boolean;
  entityCount: number;
  layerCount: number;
  blockCount: number;
  bounds: BoundingBox2D;
  parseTimeMs: number;
  engineName: string;
  engineLicense: string;
  warnings: string[];
  unsupportedEntityTypes: Record<string, number>;
  entityCountsByType?: Record<string, number>;
  renderedEntityCount?: number;
  skippedEntityCount?: number;
  failedEntityCount?: number;
  missingFonts?: string[];
  xrefs?: string[];
}

export interface DrawingDocument {
  metadata: DrawingMetadata;
  layers: DrawingLayer[];
  entities: DrawingEntity[];
}

export interface EntityPropertyRow {
  key: string;
  labelEn: string;
  labelFa: string;
  value: string;
  group: "general" | "geometry" | "dimension";
}

export type MeasurementKind = "distance" | "angle" | "radius" | "area";

export interface MeasurementRecord {
  id: string;
  kind: MeasurementKind;
  points: Point2D[];
  unit: DrawingUnit;
  precision: number;
  // Calculated geometric values (in current unit)
  value: number;
  dx?: number;
  dy?: number;
  diameter?: number;
  perimeter?: number;
  // Optional comparison with native CAD dimension text
  nativeDimensionValue?: number;
  discrepancy?: number;
  label: string;
  createdAt: number;
}

export interface EngineCapabilities {
  supportsDwg: boolean;
  supportsDxf: boolean;
  supports2D: boolean;
  supports3D: boolean;
  supportsLayers: boolean;
  supportsSelection: boolean;
  supportsMeasurements: boolean;
  localOnly: boolean;
}

export type DrawingSource = File | Blob | ArrayBuffer | string;
