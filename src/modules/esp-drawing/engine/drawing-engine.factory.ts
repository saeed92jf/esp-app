import type { IDrawingEngine } from "./drawing-engine.interface";
import { MLightCadAdapter } from "./mlightcad/mlightcad.adapter";

export type DrawingEngineKind = "mlightcad";

/**
 * Factory creating the sole official ESP Drawing Engine adapter (MLightCAD).
 * All other DXF parser/viewer engines have been removed per Rule 58.
 */
export function createDrawingEngine(_kind: DrawingEngineKind = "mlightcad"): IDrawingEngine {
  return new MLightCadAdapter();
}
