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
} from "./drawing-engine.types";

/**
 * Common contract implemented by every CAD engine adapter inside ESP CORE.
 * Business modules interact only with this contract and never import vendor CAD APIs.
 */
export interface IDrawingEngine {
  readonly id: string;
  readonly name: string;
  readonly license: string;
  readonly capabilities: EngineCapabilities;

  initialize(): Promise<void>;
  loadFile(source: DrawingSource, options?: LoadDrawingOptions): Promise<DrawingDocument>;
  unloadFile(): void;
  dispose(): void;

  // View commands
  zoomIn(): void;
  zoomOut(): void;
  zoomExtents(): void;
  fitToScreen(): void;
  setViewMode(mode: DrawingViewMode): void;
  setActiveTool(tool: DrawingTool): void;

  // Layer commands
  getLayers(): DrawingLayer[];
  setLayerVisibility(layerName: string, visible: boolean): void;
  setAllLayersVisibility(visible: boolean): void;
  isolateLayer(layerName: string): void;

  // Entity inspection
  getEntities(): DrawingEntity[];
  selectEntity(entityId: string | null): DrawingEntity | null;
  getEntityProperties(entityId: string, unit?: DrawingUnit, precision?: number): EntityPropertyRow[];
  clearSelection(): void;

  // Measurements (always computed in native drawing coordinates)
  measureDistance(p1: Point2D, p2: Point2D, unit?: DrawingUnit, precision?: number): MeasurementRecord;
  measureAngle(vertex: Point2D, p1: Point2D, p2: Point2D, precision?: number): MeasurementRecord;
  measureRadius(center: Point2D, edge: Point2D, unit?: DrawingUnit, precision?: number): MeasurementRecord;
  measureArea(points: Point2D[], unit?: DrawingUnit, precision?: number): MeasurementRecord;

  // Metadata & state
  getDrawingMetadata(): DrawingMetadata | null;
  getCurrentCoordinates(): Point2D;
}
