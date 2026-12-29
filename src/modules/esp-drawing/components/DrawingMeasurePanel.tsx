"use client";

import React from "react";
import { Trash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import type { DrawingUnit, MeasurementRecord } from "../types";
import { formatNumber, UNIT_LABELS } from "../utils/drawing-units";

interface DrawingMeasurePanelProps {
  measurements: MeasurementRecord[];
  displayUnit: DrawingUnit;
  onUnitChange: (unit: DrawingUnit) => void;
  precision: number;
  onPrecisionChange: (p: number) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  unitsConfirmed: boolean;
  isFa?: boolean;
}

export function DrawingMeasurePanel({
  measurements,
  displayUnit,
  onUnitChange,
  precision,
  onPrecisionChange,
  onRemove,
  onClearAll,
  unitsConfirmed,
  isFa = false,
}: DrawingMeasurePanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-border p-2">
        {!unitsConfirmed && (
          <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1.5 text-[10px] text-amber-700 dark:text-amber-300">
            {isFa
              ? "واحد نقشه تعریف نشده است. لطفاً واحد را تایید کنید."
              : "Drawing units are undefined. Confirm unit before measuring."}
          </div>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          <Combobox
            fullWidth
            size="sm"
            value={displayUnit}
            options={(["mm", "cm", "m", "in", "ft"] as DrawingUnit[]).map((u) => ({
              value: u,
              label: isFa ? `${UNIT_LABELS[u].fa} (${u})` : `${UNIT_LABELS[u].en} (${u})`,
            }))}
            onChange={(v) => {
              if (v) onUnitChange(v as DrawingUnit);
            }}
          />
          <Combobox
            fullWidth
            size="sm"
            value={String(precision)}
            options={["0", "1", "2", "3", "4"].map((p) => ({
              value: p,
              label: isFa ? `${p} اعشار` : `${p} dec`,
            }))}
            onChange={(v) => {
              if (v) onPrecisionChange(Number(v));
            }}
          />
        </div>
        {measurements.length > 0 && (
          <Button type="button" variant="outline" size="xs" className="h-6 w-full gap-1 text-[10px]" onClick={onClearAll}>
            <Trash className="size-3" />
            <span>{isFa ? "پاک‌کردن همه اندازه‌ها" : "Clear All"}</span>
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {!measurements.length ? (
          <p className="py-4 text-center text-[11px] text-muted-foreground">
            {isFa
              ? "ابزار اندازه‌گیری را از نوار بالا انتخاب کنید."
              : "Select a measure tool from the toolbar."}
          </p>
        ) : (
          measurements.map((m) => (
            <div key={m.id} className="rounded-md border border-border bg-muted/20 p-2 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span dir="ltr" className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {m.label}
                </span>
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => onRemove(m.id)}>
                  <Trash className="size-3" />
                </Button>
              </div>
              {m.kind === "distance" && (m.dx != null || m.dy != null) && (
                <div dir="ltr" className="mt-0.5 text-[10px] font-mono text-muted-foreground tabular-nums">
                  ΔX: {formatNumber(m.dx ?? 0, m.precision)} • ΔY: {formatNumber(m.dy ?? 0, m.precision)}
                </div>
              )}
              {m.kind === "radius" && m.diameter != null && (
                <div dir="ltr" className="mt-0.5 text-[10px] font-mono text-muted-foreground tabular-nums">
                  Ø {formatNumber(m.diameter, m.precision)} {UNIT_LABELS[m.unit].symbol}
                </div>
              )}
              {m.kind === "area" && m.perimeter != null && (
                <div dir="ltr" className="mt-0.5 text-[10px] font-mono text-muted-foreground tabular-nums">
                  P: {formatNumber(m.perimeter, m.precision)} {UNIT_LABELS[m.unit].symbol}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
