"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Info, Ruler, SpinnerGap, Stack, WarningCircle, Wrench } from "@phosphor-icons/react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDrawingEngine } from "../hooks/useDrawingEngine";
import type {
  DrawingDocument,
  DrawingEntity,
  DrawingSource,
  EntityPropertyRow,
  MeasurementRecord,
} from "../types";
import { DrawingCanvas, type DrawingCanvasHandle } from "./DrawingCanvas";
import { DrawingDiagnosticsPanel } from "./DrawingDiagnosticsPanel";
import { DrawingLayerPanel } from "./DrawingLayerPanel";
import { DrawingMeasurePanel } from "./DrawingMeasurePanel";
import { DrawingPropertiesPanel } from "./DrawingPropertiesPanel";
import { DrawingStatusBar } from "./DrawingStatusBar";
import { DrawingToolbar } from "./DrawingToolbar";

export interface DrawingViewerProps {
  source?: DrawingSource | null;
  fileName?: string;
  showToolbar?: boolean;
  showLayers?: boolean;
  showProperties?: boolean;
  showMeasurements?: boolean;
  showStatusBar?: boolean;
  allowFullscreen?: boolean;
  allowOpenFile?: boolean;
  downloadUrl?: string;
  height?: string | number;
  onLoad?: (doc: DrawingDocument) => void;
  onError?: (error: string) => void;
  onEntitySelect?: (entity: DrawingEntity | null, props: EntityPropertyRow[]) => void;
  onMeasurement?: (record: MeasurementRecord) => void;
}

/**
 * Centralized reusable DWG/DXF Viewer & Measurement Engine component for ESP CORE.
 * Runs 100% locally in the browser using LibreDWG WASM + High-DPI Canvas2D.
 */
export function DrawingViewer({
  source,
  fileName,
  showToolbar = true,
  showLayers = true,
  showProperties = true,
  showMeasurements = true,
  showStatusBar = true,
  allowFullscreen = true,
  allowOpenFile = false,
  downloadUrl,
  height = "100%",
  onLoad,
  onError,
  onEntitySelect,
  onMeasurement,
}: DrawingViewerProps) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<DrawingCanvasHandle | null>(null);
  const [darkCanvas, setDarkCanvas] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sideTab, setSideTab] = useState<"layers" | "props" | "measure" | "diag">("layers");

  const {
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
  } = useDrawingEngine({
    onLoad,
    onError,
    onEntitySelect,
    onMeasurement,
  });

  useEffect(() => {
    if (!source) return;
    loadSource(source, fileName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, fileName]);

  useEffect(() => {
    if (selectedEntity && showProperties) {
      setSideTab("props");
    }
  }, [selectedEntity, showProperties]);

  useEffect(() => {
    if (activeTool.startsWith("measure-") && showMeasurements) {
      setSideTab("measure");
    }
  }, [activeTool, showMeasurements]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(window.document.fullscreenElement));
    window.document.addEventListener("fullscreenchange", onFs);
    return () => window.document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = async () => {
    if (!rootRef.current) return;
    if (window.document.fullscreenElement) {
      await window.document.exitFullscreen().catch(() => {});
    } else {
      await rootRef.current.requestFullscreen().catch(() => {});
    }
  };

  const layersKey = useMemo(
    () => layers.map((l) => `${l.name}:${l.visible ? 1 : 0}`).join("|"),
    [layers]
  );

  const hasSidebar = showLayers || showProperties || showMeasurements;

  return (
    <div
      ref={rootRef}
      style={{ height }}
      className="flex min-h-[380px] w-full flex-col overflow-hidden rounded-lg border border-border bg-background"
    >
      {showToolbar && (
        <DrawingToolbar
          activeTool={activeTool}
          onToolChange={setActiveTool}
          onZoomIn={() => canvasRef.current?.zoomIn()}
          onZoomOut={() => canvasRef.current?.zoomOut()}
          onFit={() => canvasRef.current?.fitToScreen()}
          onReset={() => canvasRef.current?.resetView()}
          onOpenFile={allowOpenFile ? (f) => loadSource(f, f.name) : undefined}
          downloadUrl={downloadUrl ?? (typeof source === "string" ? source : undefined)}
          downloadName={fileName ?? document?.metadata.fileName}
          darkCanvas={darkCanvas}
          onToggleTheme={() => setDarkCanvas((v) => !v)}
          showMeasurements={showMeasurements}
          allowFullscreen={allowFullscreen}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          isFa={isFa}
        />
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Main High-DPI Canvas2D Viewport */}
        <div
          className="relative min-w-0 flex-1"
          onDragOver={(e) => {
            if (allowOpenFile) e.preventDefault();
          }}
          onDrop={(e) => {
            if (!allowOpenFile) return;
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) loadSource(f, f.name);
          }}
        >
          {status === "loading" && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/80 text-muted-foreground backdrop-blur-[1px]">
              <SpinnerGap className="size-7 animate-spin text-sky-500" />
              <span className="text-xs">
                {isFa ? "در حال خواندن محلی نقشه CAD..." : "Loading CAD drawing locally..."}
              </span>
            </div>
          )}

          {status === "error" && (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-destructive">
              <WarningCircle className="size-8 opacity-80" />
              <p className="max-w-md text-xs font-medium">{error || "Failed to load drawing"}</p>
            </div>
          )}

          {status !== "error" && (
            <DrawingCanvas
              ref={canvasRef}
              document={document}
              layersKey={layersKey}
              activeTool={activeTool}
              selectedEntityId={selectedEntity?.id ?? null}
              measurements={measurements}
              displayUnit={displayUnit}
              precision={precision}
              darkCanvas={darkCanvas}
              onSelectEntity={selectEntity}
              onCursorMove={setCursorCoords}
              onZoomChange={setZoomPercent}
              onMeasureComplete={addMeasurement}
            />
          )}
        </div>

        {/* Side Panel: Layers / Properties / Measurements / Diagnostics */}
        {hasSidebar && (
          <div className="hidden w-96 shrink-0 flex-col border-s border-border bg-background md:flex lg:w-[400px]">
            <Tabs
              value={sideTab}
              onValueChange={(v) => setSideTab(v as "layers" | "props" | "measure" | "diag")}
              className="flex min-h-0 flex-1 flex-col"
            >
              <TabsList className="grid h-9 w-full grid-cols-4 rounded-none border-b border-border bg-muted/20 p-1">
                {showLayers && (
                  <TabsTrigger value="layers" className="h-7 gap-1 px-1 text-[10px]">
                    <Stack className="size-3.5" />
                    <span>{isFa ? "لایه" : "Layers"}</span>
                  </TabsTrigger>
                )}
                {showProperties && (
                  <TabsTrigger value="props" className="h-7 gap-1 px-1 text-[10px]">
                    <Info className="size-3.5" />
                    <span>{isFa ? "مشخصات" : "Props"}</span>
                  </TabsTrigger>
                )}
                {showMeasurements && (
                  <TabsTrigger value="measure" className="h-7 gap-1 px-1 text-[10px]">
                    <Ruler className="size-3.5" />
                    <span>{isFa ? "اندازه" : "Measure"}</span>
                  </TabsTrigger>
                )}
                <TabsTrigger value="diag" className="h-7 gap-1 px-1 text-[10px]">
                  <Wrench className="size-3.5" />
                  <span>{isFa ? "تشخیص" : "Diag"}</span>
                </TabsTrigger>
              </TabsList>

              {showLayers && (
                <TabsContent value="layers" className="mt-0 min-h-0 flex-1 data-[state=inactive]:hidden">
                  <DrawingLayerPanel
                    layers={layers}
                    onToggleLayer={toggleLayer}
                    onShowAll={() => setAllLayers(true)}
                    onHideAll={() => setAllLayers(false)}
                    onIsolate={isolateLayer}
                    isFa={isFa}
                  />
                </TabsContent>
              )}

              {showProperties && (
                <TabsContent value="props" className="mt-0 min-h-0 flex-1 data-[state=inactive]:hidden">
                  <DrawingPropertiesPanel properties={selectedProperties} isFa={isFa} />
                </TabsContent>
              )}

              {showMeasurements && (
                <TabsContent value="measure" className="mt-0 min-h-0 flex-1 data-[state=inactive]:hidden">
                  <DrawingMeasurePanel
                    measurements={measurements}
                    displayUnit={displayUnit}
                    onUnitChange={setDisplayUnit}
                    precision={precision}
                    onPrecisionChange={setPrecision}
                    onRemove={removeMeasurement}
                    onClearAll={clearMeasurements}
                    unitsConfirmed={document?.metadata.unitsConfirmed ?? true}
                    isFa={isFa}
                  />
                </TabsContent>
              )}

              <TabsContent value="diag" className="mt-0 min-h-0 flex-1 data-[state=inactive]:hidden">
                <DrawingDiagnosticsPanel
                  metadata={document?.metadata ?? null}
                  layers={layers}
                  onShowAllLayers={() => setAllLayers(true)}
                  isFa={isFa}
                />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>

      {showStatusBar && (
        <DrawingStatusBar
          metadata={document?.metadata ?? null}
          status={status}
          coords={cursorCoords}
          zoomPercent={zoomPercent}
          activeTool={activeTool}
          displayUnit={displayUnit}
          precision={precision}
          hasSelection={Boolean(selectedEntity)}
          isFa={isFa}
        />
      )}
    </div>
  );
}
