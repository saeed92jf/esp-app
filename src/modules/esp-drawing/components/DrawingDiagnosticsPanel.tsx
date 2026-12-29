"use client";

import React from "react";
import { DownloadSimple, Eye, WarningCircle } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DrawingLayer, DrawingMetadata } from "../types";
import { formatBytes } from "../utils/drawing-format";

interface DrawingDiagnosticsPanelProps {
  metadata: DrawingMetadata | null;
  layers: DrawingLayer[];
  onShowAllLayers: () => void;
  isFa?: boolean;
}

export function DrawingDiagnosticsPanel({
  metadata,
  layers,
  onShowAllLayers,
  isFa = false,
}: DrawingDiagnosticsPanelProps) {
  if (!metadata) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-center text-[11px] text-muted-foreground">
        {isFa ? "هنوز نقشه‌ای بارگذاری نشده است." : "No drawing loaded yet."}
      </div>
    );
  }

  const unsupportedEntries = Object.entries(metadata.unsupportedEntityTypes || {}).sort(
    (a, b) => b[1] - a[1]
  );
  const typeEntries = Object.entries(metadata.entityCountsByType || {}).sort((a, b) => b[1] - a[1]);
  const skippedTotal = metadata.skippedEntityCount ?? unsupportedEntries.reduce((s, [, c]) => s + c, 0);
  const hasGaps = skippedTotal > 0 || (metadata.missingFonts?.length ?? 0) > 0 || (metadata.xrefs?.length ?? 0) > 0;

  const exportJson = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      metadata,
      layers,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${metadata.fileName.replace(/\.[^.]+$/, "")}-diagnostics.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-1.5 border-b border-border px-2.5 py-2 shrink-0">
        <span className="text-xs font-semibold">{isFa ? "گزارش تشخیصی" : "Diagnostics"}</span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="h-6 gap-1 px-1.5 text-[10px]"
            onClick={onShowAllLayers}
            title={isFa ? "نمایش همه لایه‌ها" : "Show All Layers"}
          >
            <Eye className="size-3" />
            <span>{isFa ? "همه" : "All"}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="h-6 gap-1 px-1.5 text-[10px]"
            onClick={exportJson}
          >
            <DownloadSimple className="size-3" />
            <span>JSON</span>
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2.5 text-[11px]">
        {hasGaps && (
          <div className="flex items-start gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-[10px] text-amber-700 dark:text-amber-300">
            <WarningCircle className="mt-0.5 size-3.5 shrink-0" />
            <span>
              {isFa
                ? `${skippedTotal} المان پشتیبانی‌نشده/ردشده شناسایی شد. برای دقت کامل از تب PDF وکتور استفاده کنید.`
                : `${skippedTotal} unsupported/skipped entities detected. Use the Exact CAD PDF tab for full fidelity.`}
            </span>
          </div>
        )}

        {/* File & Engine Summary */}
        <div className="rounded-md border border-border/70 bg-muted/20 p-2 space-y-1">
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">{isFa ? "موتور" : "Engine"}</span>
            <span dir="ltr" className="truncate font-mono text-[10px]">
              {metadata.engineName}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">{isFa ? "حجم / زمان" : "Size / Parse"}</span>
            <span dir="ltr" className="font-mono text-[10px] tabular-nums">
              {formatBytes(metadata.fileSizeBytes)} • {metadata.parseTimeMs}ms
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">{isFa ? "رندرشده / ردشده" : "Rendered / Skipped"}</span>
            <span dir="ltr" className="font-mono text-[10px] font-semibold tabular-nums">
              {metadata.renderedEntityCount ?? metadata.entityCount} / {skippedTotal}
            </span>
          </div>
        </div>

        {/* Entity Counts */}
        {typeEntries.length > 0 && (
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-muted-foreground">
              {isFa ? "تعداد المان به تفکیک نوع" : "Entities by Type"}
            </div>
            <div className="flex flex-wrap gap-1">
              {typeEntries.map(([t, c]) => (
                <Badge key={t} variant="secondary" dir="ltr" className="px-1.5 py-0 text-[9px] tabular-nums">
                  {t}: {c}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Unsupported Entities */}
        {unsupportedEntries.length > 0 && (
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
              {isFa ? "المان‌های پشتیبانی‌نشده" : "Unsupported / Skipped"}
            </div>
            <div className="flex flex-wrap gap-1">
              {unsupportedEntries.map(([t, c]) => (
                <Badge
                  key={t}
                  variant="outline"
                  dir="ltr"
                  className="border-amber-500/40 px-1.5 py-0 text-[9px] text-amber-700 dark:text-amber-300 tabular-nums"
                >
                  {t}: {c}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Layer State Summary */}
        <div className="space-y-1">
          <div className="text-[10px] font-semibold text-muted-foreground">
            {isFa ? `وضعیت لایه‌ها (${layers.length})` : `Layer States (${layers.length})`}
          </div>
          <div className="space-y-0.5">
            {layers.map((l) => (
              <div
                key={l.name}
                className="flex items-center justify-between gap-1 rounded border border-border/50 px-1.5 py-0.5 text-[10px]"
              >
                <span dir="ltr" className="truncate font-mono">
                  {l.name}
                </span>
                <div className="flex shrink-0 items-center gap-1 text-[9px] text-muted-foreground">
                  {l.off && <Badge variant="outline" className="h-3.5 px-1 text-[8px]">OFF</Badge>}
                  {l.frozen && <Badge variant="outline" className="h-3.5 px-1 text-[8px]">FRZ</Badge>}
                  {l.locked && <Badge variant="outline" className="h-3.5 px-1 text-[8px]">LCK</Badge>}
                  <span className="tabular-nums">{l.entityCount}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Missing Fonts / XRefs */}
        {(metadata.missingFonts?.length ?? 0) > 0 && (
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
              {isFa ? "فونت‌های ناموجود (SHX/TTF)" : "Missing / Substituted Fonts"}
            </div>
            <div className="text-[10px] font-mono text-muted-foreground break-words">
              {metadata.missingFonts!.join(", ")}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
