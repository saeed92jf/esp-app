"use client";

import React from "react";
import { PencilSimple as Pencil, Plus, ArrowCounterClockwise as RotateCcw, FloppyDisk as Save, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export interface DashboardToolbarProps {
  isEditing: boolean;
  isSaving: boolean;
  canAddWidgets: boolean;
  onEdit: () => void;
  onOpenLibrary: () => void;
  onSave: () => void;
  onCancel: () => void;
  onReset: () => void;
  labels: {
    editDashboard: string;
    addWidget: string;
    saveLayout: string;
    cancelChanges: string;
    resetLayout: string;
  };
}

export function DashboardToolbar({
  isEditing,
  isSaving,
  canAddWidgets,
  onEdit,
  onOpenLibrary,
  onSave,
  onCancel,
  onReset,
  labels,
}: DashboardToolbarProps) {
  if (!isEditing) {
    return (
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onEdit}
          className="h-7 px-2.5 rounded-lg border-border/60 text-[11px] font-semibold gap-1 cursor-pointer"
        >
          <Pencil className="size-3 text-primary" />
          <span>{labels.editDashboard}</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isSaving}
          onClick={onReset}
          title={labels.resetLayout}
          className="h-7 px-2 rounded-lg text-[11px] font-semibold text-muted-foreground hover:text-foreground gap-1 cursor-pointer"
        >
          <RotateCcw className="size-3" />
          <span className="hidden sm:inline">{labels.resetLayout}</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!canAddWidgets || isSaving}
        onClick={onOpenLibrary}
        className="h-8 px-2.5 rounded-xl border-primary/35 text-primary hover:bg-primary/10 text-xs font-semibold gap-1.5 cursor-pointer"
      >
        <Plus className="size-3.5" />
        <span>{labels.addWidget}</span>
      </Button>

      <Button
        type="button"
        variant="default"
        size="sm"
        disabled={isSaving}
        onClick={onSave}
        className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
      >
        <Save className="size-3.5" />
        <span>{labels.saveLayout}</span>
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isSaving}
        onClick={onCancel}
        className="h-8 px-2.5 rounded-xl border-border/60 text-xs font-semibold gap-1.5 cursor-pointer"
      >
        <X className="size-3.5" />
        <span>{labels.cancelChanges}</span>
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={isSaving}
        onClick={onReset}
        className="h-8 px-2.5 rounded-xl text-xs font-semibold text-muted-foreground hover:text-destructive gap-1.5 cursor-pointer"
      >
        <RotateCcw className="size-3.5" />
        <span>{labels.resetLayout}</span>
      </Button>
    </div>
  );
}
