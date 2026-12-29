"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { Link } from "@/i18n/navigation";
import {
  ArrowLeft,
  ArrowSquareOut,
  Cube,
  Eye,
  Info,
  Pause,
  Play,
  Ruler,
  SlidersHorizontal,
  Stack,
  X,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { CopyCodeButton } from "@/components/ui/copy-code-button";
import { cn } from "@/lib/utils";
import {
  AUXILIARY_OPTIONS,
  BODY_FLANGE_OPTIONS,
  CATEGORY_OPTIONS,
  DEFAULT_CONFIG_BY_CATEGORY,
  FILTER_INTERNAL_OPTIONS,
  LEFT_HEAD_OPTIONS,
  ORIENTATION_OPTIONS,
  RIGHT_HEAD_OPTIONS,
  SHELL_OPTIONS,
  VESSEL_PRESETS,
  buildVesselCode,
  enforceEngineeringConstraints,
  isOptionAllowed,
  type AuxiliaryType,
  type BodyFlangePosition,
  type EquipmentCategory,
  type FilterInternalType,
  type LeftHeadType,
  type RightHeadType,
  type ShellType,
  type VesselConfig,
  type VesselOrientation,
  type ViewStyle,
} from "./types";

const Vessel3DCanvas = dynamic(() => import("./Vessel3DCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
      Loading 3D Engine...
    </div>
  ),
});

export function EquipmentTypeStudio() {
  const locale = useLocale();
  const isFa = locale === "fa";
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Avoid SSR/hydration theme flash (mirrors FactoryTwinDashboard pattern)
  const isDark = mounted ? resolvedTheme === "dark" : false;

  const [config, setConfig] = useState<VesselConfig>(DEFAULT_CONFIG_BY_CATEGORY.separator);
  const [constraintNotes, setConstraintNotes] = useState<string[]>([]);
  const [viewStyle, setViewStyle] = useState<ViewStyle>("solid");
  const [partGlass, setPartGlass] = useState({
    leftHead: false,
    shell: true, // Default shell to glass on startup for immediate interior wow!
    rightHead: false,
    support: false,
  });
  const [showSupports, setShowSupports] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);

  const applyConfig = (nextRaw: VesselConfig) => {
    const res = enforceEngineeringConstraints(nextRaw);
    setConfig(res.config);
    setConstraintNotes(isFa ? res.notesFa : res.notesEn);
  };

  const selectCategory = (cat: EquipmentCategory) => {
    const base = DEFAULT_CONFIG_BY_CATEGORY[cat];
    applyConfig(base);
    // Automatically show shell as glass for Filter/Tower/Reactor/Separator so internals shine!
    setPartGlass({
      leftHead: false,
      shell: cat !== "vessel",
      rightHead: false,
      support: false,
    });
  };

  const vesselCode = useMemo(() => buildVesselCode(config), [config]);
  const visiblePresets = useMemo(
    () => VESSEL_PRESETS.filter((p) => p.category === config.category || config.category === "vessel"),
    [config.category],
  );

  const hudGlass = isDark
    ? "bg-[#0d1513]/82 border-white/10 text-slate-100"
    : "bg-white/88 border-slate-200/90 text-slate-900 shadow-sm";

  return (
    <div
      dir={isFa ? "rtl" : "ltr"}
      className="relative flex-1 w-full min-h-0 animate-in fade-in duration-150"
    >
      {/* Full-bleed edge-to-edge 3D Canvas behind transparent Header & Footer */}
      <div
        className={cn(
          "fixed inset-0 z-0 h-dvh w-screen overflow-hidden border-0 rounded-none transition-colors duration-150",
          mounted ? (isDark ? "bg-[#090d11]" : "bg-[#f8fafc]") : "bg-background",
        )}
      >
        {mounted && (
          <Vessel3DCanvas
            config={config}
            viewStyle={viewStyle}
            partGlass={partGlass}
            showSupports={showSupports}
            showDimensions={showDimensions}
            autoRotate={autoRotate}
            isDark={isDark}
          />
        )}
      </div>

      {/* Top Floating Bar: Title + Equipment Categories + Quick View Controls (safe below global header) */}
      {mounted && (
      <div className="pointer-events-none fixed inset-x-4 top-[4.5rem] z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className={cn("inline-flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 backdrop-blur-xl", hudGlass)}>
            <Button asChild variant="ghost" size="icon" className="h-7 w-7 rounded-lg" title={isFa ? "بازگشت به بانک اطلاعات" : "Back to ESP Bank"}>
              <Link href="/esp-bank">
                <ArrowLeft className={cn("h-4 w-4", isFa && "rotate-180")} />
              </Link>
            </Button>
            <Cube className="h-4 w-4 text-sky-500" weight="duotone" />
            <span className="text-xs font-bold tracking-tight sm:text-sm">
              {isFa ? "تیپ تجهیزات" : "Equipment Type"}
            </span>
          </div>

          {/* Equipment Category Tabs (Tower / Reactor / Separator / Filter / Vessel) */}
          <div className={cn("inline-flex flex-wrap items-center gap-1 rounded-2xl border p-1 backdrop-blur-xl", hudGlass)}>
            {CATEGORY_OPTIONS.map((cat) => (
              <Button
                key={cat.value}
                type="button"
                size="sm"
                variant={config.category === cat.value ? "default" : "ghost"}
                onClick={() => selectCategory(cat.value)}
                className="h-7 rounded-xl px-2.5 text-[11px] font-medium"
              >
                {isFa ? cat.labelFa : cat.labelEn}
              </Button>
            ))}
          </div>
        </div>

        {/* View Mode Controls */}
        <div className={cn("pointer-events-auto inline-flex items-center gap-1 rounded-2xl border p-1 backdrop-blur-xl", hudGlass)}>
          {(["solid", "xray", "wireframe"] as ViewStyle[]).map((style) => (
            <Button
              key={style}
              type="button"
              size="sm"
              variant={viewStyle === style ? "default" : "ghost"}
              onClick={() => setViewStyle(style)}
              className="h-7 rounded-xl px-2.5 text-[11px] font-medium"
            >
              {style === "solid"
                ? isFa ? "صلب" : "Solid"
                : style === "xray"
                  ? isFa ? "شفاف" : "X-Ray"
                  : isFa ? "مش" : "Wire"}
            </Button>
          ))}
          <div className="mx-0.5 h-4 w-px bg-border/60" />
          <Button type="button" size="icon" variant={showSupports ? "secondary" : "ghost"} className="h-7 w-7 rounded-xl" title={isFa ? "ساپورت‌ها" : "Supports"} onClick={() => setShowSupports((v) => !v)}>
            <Stack className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="icon" variant={showDimensions ? "secondary" : "ghost"} className="h-7 w-7 rounded-xl" title={isFa ? "ابعاد" : "Dimensions"} onClick={() => setShowDimensions((v) => !v)}>
            <Ruler className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="icon" variant={autoRotate ? "secondary" : "ghost"} className="h-7 w-7 rounded-xl" title={isFa ? "چرخش خودکار" : "Auto Rotate"} onClick={() => setAutoRotate((v) => !v)}>
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </Button>
          {!panelOpen && (
            <Button type="button" size="sm" variant="outline" onClick={() => setPanelOpen(true)} className="h-7 gap-1 rounded-xl px-2.5 text-[11px]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{isFa ? "فیلترها" : "Controls"}</span>
            </Button>
          )}
        </div>
      </div>
      )}

      {/* Left Floating Configurator Panel */}
      {mounted && panelOpen && (
        <aside className={cn("fixed bottom-[4.75rem] start-4 top-[7.75rem] z-20 flex w-[276px] max-w-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto rounded-2xl border p-3 backdrop-blur-xl sm:w-[294px]", hudGlass)}>
          <div className="flex items-center justify-between border-b border-border/50 pb-1.5">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-500" />
              <span className="text-xs font-bold">{isFa ? "پیکربندی مهندسی" : "Engineering Config"}</span>
            </div>
            <Button type="button" size="icon" variant="ghost" className="h-6 w-6 rounded-lg" onClick={() => setPanelOpen(false)}>
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Engineering Constraint Alert (if any auto-correction fired) */}
          {constraintNotes.length > 0 && (
            <div className="flex items-start gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 text-[10.5px] leading-snug text-amber-700 dark:text-amber-300">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{constraintNotes[0]}</span>
            </div>
          )}

          {/* Presets */}
          {visiblePresets.length > 0 && (
            <div className="space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {isFa ? "تیپ‌های آماده" : "Presets"}
              </span>
              <div className="grid grid-cols-2 gap-1">
                {visiblePresets.slice(0, 6).map((preset) => (
                  <Button
                    key={preset.id}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => applyConfig(preset.config)}
                    className="h-7 justify-start truncate rounded-lg px-2 text-[10.5px]"
                  >
                    {isFa ? preset.labelFa : preset.labelEn}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Orientation */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isFa ? "جهت استقرار" : "Orientation"}
            </label>
            <Combobox
              size="sm"
              allowClear={false}
              value={config.orientation}
              onChange={(val) => val && applyConfig({ ...config, orientation: val as VesselOrientation })}
              options={ORIENTATION_OPTIONS.map((o) => ({
                value: o.value,
                label: isFa ? o.labelFa : o.labelEn,
                hint: o.standardRef,
                disabled: !isOptionAllowed(config, "orientation", o.value),
              }))}
            />
          </div>

          {/* Shell Type */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isFa ? "نوع پوسته (Shell)" : "Shell Type"}
            </label>
            <Combobox
              size="sm"
              allowClear={false}
              value={config.shell}
              onChange={(val) => val && applyConfig({ ...config, shell: val as ShellType })}
              options={SHELL_OPTIONS.map((o) => ({
                value: o.value,
                label: isFa ? o.labelFa : o.labelEn,
                hint: o.standardRef,
                disabled: !isOptionAllowed(config, "shell", o.value),
              }))}
            />
          </div>

          {/* Left / Top Head */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {config.orientation === "horizontal"
                ? isFa ? "عدسی چپ (Left Head)" : "Left Head"
                : isFa ? "عدسی بالا (Top Head)" : "Top Head"}
            </label>
            <Combobox
              size="sm"
              allowClear={false}
              value={config.leftHead}
              onChange={(val) => val && applyConfig({ ...config, leftHead: val as LeftHeadType })}
              options={LEFT_HEAD_OPTIONS.map((o) => ({
                value: o.value,
                label: isFa ? o.labelFa : o.labelEn,
                hint: o.standardRef,
                disabled: !isOptionAllowed(config, "leftHead", o.value),
              }))}
            />
          </div>

          {/* Right / Bottom Head */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {config.orientation === "horizontal"
                ? isFa ? "عدسی راست (Right Head)" : "Right Head"
                : isFa ? "عدسی پایین (Bottom Head)" : "Bottom Head"}
            </label>
            <Combobox
              size="sm"
              allowClear={false}
              value={config.rightHead}
              onChange={(val) => val && applyConfig({ ...config, rightHead: val as RightHeadType })}
              options={RIGHT_HEAD_OPTIONS.map((o) => ({
                value: o.value,
                label: isFa ? o.labelFa : o.labelEn,
                hint: o.standardRef,
                disabled: !isOptionAllowed(config, "rightHead", o.value),
              }))}
            />
          </div>

          {/* Horizontal Auxiliary (Boot / Double Boot / Sump / Stack) */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isFa ? "الحاقی (Boot / Sump / Stack)" : "Auxiliary (Boot / Sump / Stack)"}
            </label>
            <Combobox
              size="sm"
              allowClear={false}
              disabled={config.orientation === "vertical"}
              value={config.auxiliary}
              onChange={(val) => val && applyConfig({ ...config, auxiliary: val as AuxiliaryType })}
              options={AUXILIARY_OPTIONS.map((o) => ({
                value: o.value,
                label: isFa ? o.labelFa : o.labelEn,
                hint: o.standardRef,
                disabled: !isOptionAllowed(config, "auxiliary", o.value),
              }))}
            />
          </div>

          {/* Body Flange Position */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isFa ? "محل فلنج بدنه" : "Body Flange Position"}
            </label>
            <Combobox
              size="sm"
              allowClear={false}
              value={config.bodyFlange}
              onChange={(val) => val && applyConfig({ ...config, bodyFlange: val as BodyFlangePosition })}
              options={BODY_FLANGE_OPTIONS.map((o) => ({
                value: o.value,
                label: isFa ? o.labelFa : o.labelEn,
                hint: o.standardRef,
              }))}
            />
          </div>

          {/* Filter Internals (when Category = Filter) */}
          {config.category === "filter" && (
            <div className="space-y-1">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {isFa ? "نوع المان فیلتر" : "Filter Internal"}
              </label>
              <Combobox
                size="sm"
                allowClear={false}
                value={config.filterInternal}
                onChange={(val) => val && applyConfig({ ...config, filterInternal: val as FilterInternalType })}
                options={FILTER_INTERNAL_OPTIONS.map((o) => ({
                  value: o.value,
                  label: isFa ? o.labelFa : o.labelEn,
                  hint: o.standardRef,
                }))}
              />
            </div>
          )}

          {/* Per-Part Glass / X-Ray Controls */}
          <div className="space-y-1.5 rounded-xl border border-sky-500/20 bg-sky-500/5 p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                <Eye className="h-3 w-3" />
                {isFa ? "شیشه‌ای کردن هر بخش" : "Section Glass"}
              </span>
              {(partGlass.leftHead || partGlass.shell || partGlass.rightHead || partGlass.support) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPartGlass({ leftHead: false, shell: false, rightHead: false, support: false })}
                  className="h-5 px-1.5 text-[10px] text-muted-foreground hover:text-foreground"
                >
                  {isFa ? "صلب همه" : "Reset"}
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1">
              {([
                { key: "leftHead" as const, label: config.orientation === "horizontal" ? (isFa ? "عدسی چپ" : "Left Head") : (isFa ? "عدسی بالا" : "Top Head") },
                { key: "shell" as const, label: isFa ? "پوسته" : "Shell" },
                { key: "rightHead" as const, label: config.orientation === "horizontal" ? (isFa ? "عدسی راست" : "Right Head") : (isFa ? "عدسی پایین" : "Bottom Head") },
                { key: "support" as const, label: config.orientation === "horizontal" ? (isFa ? "سدل" : "Saddles") : (isFa ? "اسکرت" : "Skirt") },
              ]).map((item) => {
                const active = partGlass[item.key];
                return (
                  <Button
                    key={item.key}
                    type="button"
                    size="sm"
                    variant={active ? "default" : "outline"}
                    onClick={() => setPartGlass((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                    className={cn("h-6.5 justify-between gap-1 rounded-lg px-2 text-[10.5px]", active && "bg-sky-500 text-white hover:bg-sky-600")}
                  >
                    <span className="truncate">{item.label}</span>
                    <Eye className="h-3 w-3 shrink-0" weight={active ? "fill" : "regular"} />
                  </Button>
                );
              })}
            </div>
          </div>
        </aside>
      )}

      {/* Bottom Floating Code & Catalog Link Pill (safe above transparent global footer) */}
      {mounted && (
        <div className={cn("fixed bottom-[4.75rem] end-4 z-20 flex max-w-[calc(100%-2rem)] flex-wrap items-center gap-2 rounded-2xl border px-3 py-1.5 backdrop-blur-xl", hudGlass)}>
          <span className="text-[11px] font-medium text-muted-foreground">
            {isFa ? "کد تیپ:" : "Type Code:"}
          </span>
          <div dir="ltr" className="inline-flex items-center gap-1">
            <Badge className="rounded-md bg-sky-500/15 font-mono text-xs font-bold text-sky-600 hover:bg-sky-500/20 dark:text-sky-300">
              {vesselCode}
            </Badge>
            <CopyCodeButton code={vesselCode} className="h-6 w-6" />
          </div>
          <div className="hidden h-4 w-px bg-border/60 sm:block" />
          <Button asChild variant="outline" size="sm" className="h-7 gap-1 rounded-lg px-2.5 text-[11px]">
            <Link href="/esp-bank/product/vessel-body/vessel-body">
              <span>{isFa ? "کاتالوگ بدنه مخزن" : "Vessel Body Specs"}</span>
              <ArrowSquareOut className="h-3 w-3" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
