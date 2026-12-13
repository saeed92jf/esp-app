"use client";

import React from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Database, ArrowSquareOut as ExternalLink, ArrowCounterClockwise as RotateCcw, SlidersHorizontal } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { OrgChartDensity, OrgChartLayoutDirection, OrgChartPreferences } from "./OrganizationalChartTypes";

export interface OrganizationalChartSettingsPanelProps {
  preferences: OrgChartPreferences;
  onUpdatePreferences: (patch: Partial<OrgChartPreferences>) => void;
  onResetDefaults: () => void;
  onOpenSourceEditor?: () => void;
  departmentsCount: number;
  rolesCount: number;
  labels: {
    title: string;
    sourceLocationLabel: string;
    sourceLocationDesc: string;
    openSourceEditorBtn: string;
    layoutTop: string;
    layoutBottom: string;
    layoutLeft: string;
    layoutRight: string;
    densityLabel: string;
    densityTight: string;
    densityBalanced: string;
    densitySpacious: string;
    compactMode: string;
    spreadMode: string;
    showDeptCodeLabel: string;
    showLocationLabel: string;
    hideVacantLabel: string;
    resetLayoutBtn: string;
  };
}

export function OrganizationalChartSettingsPanel({
  preferences,
  onUpdatePreferences,
  onResetDefaults,
  onOpenSourceEditor,
  departmentsCount,
  rolesCount,
  labels,
}: OrganizationalChartSettingsPanelProps) {
  const layouts: Array<{
    id: OrgChartLayoutDirection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "top", label: labels.layoutTop, icon: ArrowDown },
    { id: "bottom", label: labels.layoutBottom, icon: ArrowUp },
    { id: "left", label: labels.layoutLeft, icon: ArrowRight },
    { id: "right", label: labels.layoutRight, icon: ArrowLeft },
  ];

  const densities: Array<{ id: OrgChartDensity; label: string }> = [
    { id: "tight", label: labels.densityTight },
    { id: "balanced", label: labels.densityBalanced },
    { id: "spacious", label: labels.densitySpacious },
  ];

  return (
    <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-sm space-y-4 animate-in fade-in duration-150">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/40 flex-wrap">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-primary" />
          <span className="text-xs font-bold text-foreground">{labels.title}</span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onResetDefaults}
          className="h-7 px-2.5 rounded-lg text-[11px] text-muted-foreground hover:text-foreground gap-1 cursor-pointer"
        >
          <RotateCcw className="size-3" />
          <span>{labels.resetLayoutBtn}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* 1. Source Location & Editor Link */}
        <div className="lg:col-span-4 p-3 rounded-xl bg-muted/25 border border-border/50 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Database className="size-3.5 text-primary" />
              {labels.sourceLocationLabel}
            </span>
            <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0">
              {departmentsCount} / {rolesCount}
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {labels.sourceLocationDesc}
          </p>
          <div className="text-[10px] font-mono text-muted-foreground/80 bg-background/80 px-2 py-1 rounded-lg border border-border/40 truncate" dir="ltr">
            /api/admin/organization • organization_departments.json
          </div>
          {onOpenSourceEditor && (
            <Button
              type="button"
              size="xs"
              variant="default"
              onClick={onOpenSourceEditor}
              className="w-full h-8 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <ExternalLink className="size-3.5" />
              <span>{labels.openSourceEditorBtn}</span>
            </Button>
          )}
        </div>

        {/* 2. Layout Direction & Density */}
        <div className="lg:col-span-5 space-y-3">
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {labels.layoutTop} / {labels.layoutLeft}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {layouts.map((item) => {
                const Icon = item.icon;
                const active = preferences.layout === item.id;
                return (
                  <Button
                    key={item.id}
                    type="button"
                    size="xs"
                    variant={active ? "default" : "outline"}
                    onClick={() => onUpdatePreferences({ layout: item.id })}
                    className="h-8 px-2 rounded-xl text-[11px] font-medium gap-1 cursor-pointer justify-center"
                  >
                    <Icon className="size-3" />
                    <span className="truncate">{item.label}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground block">
                {labels.densityLabel}
              </span>
              <div className="flex items-center gap-1 p-0.5 bg-muted/30 border border-border/50 rounded-xl">
                {densities.map((d) => (
                  <Button
                    key={d.id}
                    type="button"
                    size="xs"
                    variant={preferences.density === d.id ? "default" : "ghost"}
                    onClick={() => onUpdatePreferences({ density: d.id })}
                    className="flex-1 h-7 rounded-lg text-[11px] font-medium cursor-pointer"
                  >
                    {d.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground block">
                {labels.compactMode} / {labels.spreadMode}
              </span>
              <div className="flex items-center gap-1 p-0.5 bg-muted/30 border border-border/50 rounded-xl">
                <Button
                  type="button"
                  size="xs"
                  variant={preferences.compact ? "default" : "ghost"}
                  onClick={() => onUpdatePreferences({ compact: true })}
                  className="flex-1 h-7 rounded-lg text-[11px] font-medium cursor-pointer"
                >
                  {labels.compactMode}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant={!preferences.compact ? "default" : "ghost"}
                  onClick={() => onUpdatePreferences({ compact: false })}
                  className="flex-1 h-7 rounded-lg text-[11px] font-medium cursor-pointer"
                >
                  {labels.spreadMode}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Node Display Toggles */}
        <div className="lg:col-span-3 space-y-2.5 p-3 rounded-xl bg-muted/15 border border-border/40">
          <div className="flex items-center gap-2">
            <Checkbox
              id="org-show-code"
              checked={preferences.showDeptCode}
              onCheckedChange={(c) => onUpdatePreferences({ showDeptCode: Boolean(c) })}
            />
            <Label htmlFor="org-show-code" className="text-xs font-medium cursor-pointer select-none">
              {labels.showDeptCodeLabel}
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="org-show-loc"
              checked={preferences.showLocation}
              onCheckedChange={(c) => onUpdatePreferences({ showLocation: Boolean(c) })}
            />
            <Label htmlFor="org-show-loc" className="text-xs font-medium cursor-pointer select-none">
              {labels.showLocationLabel}
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="org-hide-vacant"
              checked={preferences.hideVacant}
              onCheckedChange={(c) => onUpdatePreferences({ hideVacant: Boolean(c) })}
            />
            <Label htmlFor="org-hide-vacant" className="text-xs font-medium cursor-pointer select-none">
              {labels.hideVacantLabel}
            </Label>
          </div>
        </div>
      </div>
    </div>
  );
}
