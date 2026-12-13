"use client";

import React from "react";
import { Plus, GridFour as LayoutGrid } from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AdminWidgetId, DashboardWidgetDefinition } from "../types/dashboard.types";

export interface WidgetLibraryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableWidgets: DashboardWidgetDefinition[];
  onAddWidget: (id: AdminWidgetId) => void;
  getTitle: (w: DashboardWidgetDefinition) => string;
  getDescription: (w: DashboardWidgetDefinition) => string;
  getCategoryLabel: (type: DashboardWidgetDefinition["type"]) => string;
  labels: {
    libraryTitle: string;
    libraryDescription: string;
    addButton: string;
    allAddedEmpty: string;
  };
}

export function WidgetLibrary({
  open,
  onOpenChange,
  availableWidgets,
  onAddWidget,
  getTitle,
  getDescription,
  getCategoryLabel,
  labels,
}: WidgetLibraryProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <LayoutGrid className="size-4 text-primary" />
            <span>{labels.libraryTitle}</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {labels.libraryDescription}
          </DialogDescription>
        </DialogHeader>

        {availableWidgets.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            {labels.allAddedEmpty}
          </div>
        ) : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto pe-1 custom-scrollbar">
            {availableWidgets.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/40 transition-colors"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground truncate">
                      {getTitle(w)}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] h-4 px-1.5 bg-primary/10 text-primary border-primary/25 font-semibold"
                    >
                      {getCategoryLabel(w.type)}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">
                    {getDescription(w)}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => onAddWidget(w.id)}
                  className="h-8 px-3 rounded-xl text-xs font-semibold gap-1 shrink-0 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>{labels.addButton}</span>
                </Button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
