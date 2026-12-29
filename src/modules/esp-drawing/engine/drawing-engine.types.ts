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
  MeasurementRecord,
  Point2D,
} from "../types";

export interface LoadDrawingOptions {
  fileName?: string;
  unitOverride?: DrawingUnit;
}

export interface DrawingEngineCallbacks {
  onStatusChange?: (status: "idle" | "loading" | "ready" | "error", error?: string | null) => void;
  onDocumentLoaded?: (doc: DrawingDocument) => void;
  onSelectionChange?: (entity: DrawingEntity | null, props: EntityPropertyRow[]) => void;
  onCoordinatesChange?: (coords: Point2D) => void;
  onZoomChange?: (zoomPercent: number) => void;
  onMeasurement?: (record: MeasurementRecord) => void;
}

export type {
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
  MeasurementRecord,
  Point2D,
};
