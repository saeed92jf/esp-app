"use client";

import React from "react";
import { Info } from "@phosphor-icons/react";
import type { EntityPropertyRow } from "../types";

interface DrawingPropertiesPanelProps {
  properties: EntityPropertyRow[];
  isFa?: boolean;
}

export function DrawingPropertiesPanel({ properties, isFa = false }: DrawingPropertiesPanelProps) {
  if (!properties.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1.5 p-4 text-center text-muted-foreground">
        <Info className="size-5 opacity-50" />
        <p className="text-[11px]">
          {isFa ? "برای مشاهده مشخصات، یک المان را انتخاب کنید." : "Click any entity to inspect its properties."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto p-2 space-y-1">
      {properties.map((row) => (
        <div
          key={row.key}
          className="flex items-start justify-between gap-2 rounded border border-border/50 bg-muted/20 px-2 py-1 text-[11px]"
        >
          <span className="shrink-0 text-muted-foreground">{isFa ? row.labelFa : row.labelEn}</span>
          <span dir="ltr" className="truncate text-end font-mono font-medium text-foreground tabular-nums">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}
