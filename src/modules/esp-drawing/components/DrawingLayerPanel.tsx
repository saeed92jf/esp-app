"use client";

import React from "react";
import { Crosshair, Eye, EyeSlash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DrawingLayer } from "../types";

interface DrawingLayerPanelProps {
  layers: DrawingLayer[];
  onToggleLayer: (name: string) => void;
  onShowAll: () => void;
  onHideAll: () => void;
  onIsolate: (name: string) => void;
  isFa?: boolean;
}

export function DrawingLayerPanel({
  layers,
  onToggleLayer,
  onShowAll,
  onHideAll,
  onIsolate,
  isFa = false,
}: DrawingLayerPanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-1.5 border-b border-border px-3 py-2 shrink-0">
        <span className="text-xs font-semibold">
          {isFa ? `لایه‌ها (${layers.length})` : `Layers (${layers.length})`}
        </span>
        <div className="flex items-center gap-1">
          <Button type="button" variant="outline" size="xs" className="h-6 px-2 text-[10px]" onClick={onShowAll}>
            {isFa ? "همه" : "All"}
          </Button>
          <Button type="button" variant="outline" size="xs" className="h-6 px-2 text-[10px]" onClick={onHideAll}>
            {isFa ? "هیچ" : "None"}
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {layers.map((layer) => (
          <div
            key={layer.name}
            className={cn(
              "group flex items-center justify-between gap-1 rounded-md px-1.5 py-1 text-xs transition-colors hover:bg-muted/60",
              !layer.visible && "opacity-55"
            )}
          >
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="h-7 min-w-0 flex-1 justify-start gap-2 px-1.5 text-xs font-normal"
              onClick={() => onToggleLayer(layer.name)}
              title={isFa ? "نمایش / مخفی کردن لایه" : "Toggle layer visibility"}
            >
              {layer.visible ? (
                <Eye className="size-3.5 shrink-0 text-sky-500" />
              ) : (
                <EyeSlash className="size-3.5 shrink-0 text-muted-foreground" />
              )}
              <span
                className="size-2.5 shrink-0 rounded-full border border-border/60"
                style={{ backgroundColor: layer.colorHex }}
              />
              <span dir="ltr" className="truncate">
                {layer.name}
              </span>
            </Button>

            <div className="flex shrink-0 items-center gap-1">
              <span dir="ltr" className="min-w-[20px] text-end text-[10px] tabular-nums text-muted-foreground">
                {layer.entityCount}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="size-6 opacity-40 transition-opacity hover:opacity-100 group-hover:opacity-100"
                onClick={() => onIsolate(layer.name)}
                title={isFa ? "ایزوله کردن فقط این لایه" : "Isolate this layer only"}
                aria-label={`Isolate ${layer.name}`}
              >
                <Crosshair className="size-3" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
