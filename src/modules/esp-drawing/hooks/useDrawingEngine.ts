"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createDrawingEngine } from "../engine/drawing-engine.factory";
import type { IDrawingEngine } from "../engine/drawing-engine.interface";
import type {
  DrawingDocument,
  DrawingEntity,
  DrawingLayer,
  DrawingSource,
  DrawingStatus,
  DrawingTool,
  DrawingUnit,
  EntityPropertyRow,
  MeasurementRecord,
  Point2D,
} from "../types";

export interface UseDrawingEngineOptions {
  initialUnit?: DrawingUnit;
  onLoad?: (doc: DrawingDocument) => void;
  onError?: (message: string) => void;
  onEntitySelect?: (entity: DrawingEntity | null, props: EntityPropertyRow[]) => void;
  onMeasurement?: (record: MeasurementRecord) => void;
}

export function useDrawingEngine(options: UseDrawingEngineOptions = {}) {
  const engineRef = useRef<IDrawingEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = createDrawingEngine("mlightcad");
  }

  const [status, setStatus] = useState<DrawingStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [document, setDocument] = useState<DrawingDocument | null>(null);
  const [layers, setLayers] = useState<DrawingLayer[]>([]);
  const [activeTool, setActiveTool] = useState<DrawingTool>("select");
  const [selectedEntity, setSelectedEntity] = useState<DrawingEntity | null>(null);
  const [selectedProperties, setSelectedProperties] = useState<EntityPropertyRow[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>([]);
  const [displayUnit, setDisplayUnit] = useState<DrawingUnit>(options.initialUnit ?? "mm");
  const [precision, setPrecision] = useState<number>(2);
  const [cursorCoords, setCursorCoords] = useState<Point2D>({ x: 0, y: 0 });
  const [zoomPercent, setZoomPercent] = useState<number>(100);

  const loadSource = useCallback(
    async (source: DrawingSource, fileName?: string) => {
      const engine = engineRef.current!;
      setStatus("loading");
      setError(null);
      setSelectedEntity(null);
      setSelectedProperties([]);
      setMeasurements([]);

      try {
        await engine.initialize();
        const doc = await engine.loadFile(source, { fileName });
        setDocument(doc);
        setLayers([...doc.layers]);
        if (doc.metadata.units !== "unitless") {
          setDisplayUnit(doc.metadata.units);
        }
        setStatus("ready");
        options.onLoad?.(doc);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to load drawing";
        setError(msg);
        setStatus("error");
        options.onError?.(msg);
      }
    },
    [options]
  );

  const toggleLayer = useCallback((name: string) => {
    const engine = engineRef.current!;
    setLayers((prev) => {
      const target = prev.find((l) => l.name === name);
      if (!target) return prev;
      const nextVisible = !target.visible;
      engine.setLayerVisibility(name, nextVisible);
      return prev.map((l) => (l.name === name ? { ...l, visible: nextVisible } : l));
    });
  }, []);

  const setAllLayers = useCallback((visible: boolean) => {
    const engine = engineRef.current!;
    engine.setAllLayersVisibility(visible);
    setLayers((prev) => prev.map((l) => ({ ...l, visible })));
  }, []);

  const isolateLayer = useCallback((name: string) => {
    const engine = engineRef.current!;
    engine.isolateLayer(name);
    setLayers((prev) => prev.map((l) => ({ ...l, visible: l.name === name })));
  }, []);

  const selectEntity = useCallback(
    (entityId: string | null) => {
      const engine = engineRef.current!;
      const ent = engine.selectEntity(entityId);
      setSelectedEntity(ent);
      const props = ent ? engine.getEntityProperties(ent.id, displayUnit, precision) : [];
      setSelectedProperties(props);
      options.onEntitySelect?.(ent, props);
    },
    [displayUnit, precision, options]
  );

  // Refresh selected entity properties when unit or precision changes
  useEffect(() => {
    if (!selectedEntity || !engineRef.current) return;
    const props = engineRef.current.getEntityProperties(selectedEntity.id, displayUnit, precision);
    setSelectedProperties(props);
  }, [displayUnit, precision, selectedEntity]);

  const addMeasurement = useCallback(
    (record: MeasurementRecord) => {
      setMeasurements((prev) => [record, ...prev]);
      options.onMeasurement?.(record);
    },
    [options]
  );

  const removeMeasurement = useCallback((id: string) => {
    setMeasurements((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const clearMeasurements = useCallback(() => {
    setMeasurements([]);
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    return () => {
      engine?.dispose();
    };
  }, []);

  return {
    engine: engineRef.current,
    status,
    error,
    document,
    layers,
    activeTool,
    setActiveTool,
    selectedEntity,
    selectedProperties,
    selectEntity,
    measurements,
    addMeasurement,
    removeMeasurement,
    clearMeasurements,
    displayUnit,
    setDisplayUnit,
    precision,
    setPrecision,
    cursorCoords,
    setCursorCoords,
    zoomPercent,
    setZoomPercent,
    loadSource,
    toggleLayer,
    setAllLayers,
    isolateLayer,
  };
}
