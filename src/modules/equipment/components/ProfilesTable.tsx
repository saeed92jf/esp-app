"use client";

import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowsDownUp,
  Columns,
  MagnifyingGlass,
  MagnifyingGlassPlus,
  SquaresFour,
  Table as TableIcon,
  X,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { ProfileSchematicSvg, type ProfileCategory } from "./ProfileSchematicSvg";

export interface ProfileRow {
  ref: string;
  rev: string;
  category: ProfileCategory;
  width: number | null;
  height: number | null;
  sectionArea: number | null;
  weightPerMeterBase: number | null;
  gravityCenterY: number | null;
  baseDensity: number;
  drawingPdf: string | null;
  drawingUrl: string | null;
  drawingPdfs?: Array<{ name: string; url: string; label?: string }> | null;
  dwgFile?: string | null;
  dwgUrl?: string | null;
  dxfFile?: string | null;
  dxfUrl?: string | null;
  svgUrl?: string | null;
  svgFile?: string | null;
  screenTypes?: string[];
  equivalents?: {
    johnson?: string;
    trislot?: string;
    proslot?: string;
    shengda?: string;
  } | null;
}

type ColumnKey = "ref" | "preview" | "category" | "rev" | "width" | "height" | "area" | "yg" | "weight" | "files";
type SortKey = "ref" | "category" | "width" | "height" | "area" | "yg" | "weight";

const DEFAULT_VISIBLE: Record<ColumnKey, boolean> = {
  ref: true,
  preview: true,
  category: true,
  rev: true,
  width: true,
  height: true,
  area: true,
  yg: true,
  weight: true,
  files: true,
};

function splitProfileRef(ref: string): { code: string; subtitle: string | null } {
  const m = /^(\S+)\s+(.+)$/.exec(ref.trim());
  if (!m) return { code: ref, subtitle: null };
  return { code: m[1], subtitle: m[2] };
}

export interface ProfilesTableProps<T extends ProfileRow = ProfileRow> {
  profiles: T[];
  isFa: boolean;
  categoryLabels: Record<string, { en: string; fa: string }>;
  activeDensity: number;
  calcWeight: (p: T) => string;
  onSelectProfile: (p: T) => void;
  onPreviewPdf: (p: T) => void;
}

export function ProfilesTable<T extends ProfileRow>({
  profiles,
  isFa,
  categoryLabels,
  activeDensity,
  calcWeight,
  onSelectProfile,
  onPreviewPdf,
}: ProfilesTableProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState<number | null>(null);
  const [isScrolledX, setIsScrolledX] = useState(false);

  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [onlySvg, setOnlySvg] = useState(false);
  const [onlyDwg, setOnlyDwg] = useState(false);
  const [onlyPdf, setOnlyPdf] = useState(false);
  const [onlyWire, setOnlyWire] = useState(false);
  const [onlyRod, setOnlyRod] = useState(false);

  const [sortKey, setSortKey] = useState<SortKey>("ref");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [visibleCols, setVisibleCols] = useState<Record<ColumnKey, boolean>>(DEFAULT_VISIBLE);

  useLayoutEffect(() => {
    const vp = scrollViewportRef.current;
    if (!vp) return;
    const onScroll = () => setIsScrolledX(Math.abs(vp.scrollLeft) > 2);
    onScroll();
    vp.addEventListener("scroll", onScroll, { passive: true });
    return () => vp.removeEventListener("scroll", onScroll);
  }, [viewMode]);

  useLayoutEffect(() => {
    const updateHeight = () => {
      const el = containerRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      const footerEl = document.querySelector("footer");
      const footerH = footerEl ? Math.ceil(footerEl.getBoundingClientRect().height) : 64;
      const available = Math.floor(window.innerHeight - top - footerH - 24);
      setTableHeight(Math.max(260, available));
    };
    updateHeight();
    const raf = window.requestAnimationFrame(updateHeight);
    const timer = window.setTimeout(updateHeight, 120);
    window.addEventListener("resize", updateHeight);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  const calcWeightNum = (p: T): number => {
    if (p.sectionArea != null) return (p.sectionArea * activeDensity) / 1000;
    if (p.weightPerMeterBase != null && p.baseDensity) {
      return (p.weightPerMeterBase * activeDensity) / p.baseDensity;
    }
    return -Infinity;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (onlySvg && !p.svgUrl) return false;
      if (onlyDwg && !p.dwgUrl) return false;
      if (onlyPdf && !((p.drawingPdfs && p.drawingPdfs.length > 0) || p.drawingUrl)) return false;
      if (onlyWire && !p.category.startsWith("wire-")) return false;
      if (onlyRod && !p.category.startsWith("rod-")) return false;
      if (!q) return true;
      return [
        p.ref,
        categoryLabels[p.category]?.en || "",
        categoryLabels[p.category]?.fa || "",
        ...(p.screenTypes || []),
        p.equivalents?.johnson || "",
        p.equivalents?.trislot || "",
        p.equivalents?.proslot || "",
        p.equivalents?.shengda || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [profiles, search, categoryFilter, onlySvg, onlyDwg, onlyPdf, onlyWire, onlyRod, categoryLabels]);

  const sorted = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    const cmpNum = (a: number | null | undefined, b: number | null | undefined) =>
      ((a ?? -Infinity) - (b ?? -Infinity)) * dir;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "category":
          return a.category.localeCompare(b.category) * dir;
        case "width":
          return cmpNum(a.width, b.width);
        case "height":
          return cmpNum(a.height, b.height);
        case "area":
          return cmpNum(a.sectionArea, b.sectionArea);
        case "yg":
          return cmpNum(a.gravityCenterY, b.gravityCenterY);
        case "weight":
          return cmpNum(calcWeightNum(a), calcWeightNum(b));
        case "ref":
        default:
          return a.ref.localeCompare(b.ref, undefined, { numeric: true }) * dir;
      }
    });
  }, [filtered, sortKey, sortDir, activeDensity]);

  const hasFilters =
    Boolean(search.trim()) || categoryFilter !== "all" || onlySvg || onlyDwg || onlyPdf || onlyWire || onlyRod;

  const resetAll = () => {
    setSearch("");
    setCategoryFilter("all");
    setOnlySvg(false);
    setOnlyDwg(false);
    setOnlyPdf(false);
    setOnlyWire(false);
    setOnlyRod(false);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowsDownUp className="size-3 opacity-40" />;
    return sortDir === "asc" ? (
      <ArrowUp className="size-3 text-primary" />
    ) : (
      <ArrowDown className="size-3 text-primary" />
    );
  };

  const colDefs: { key: ColumnKey; fa: string; en: string; locked?: boolean }[] = [
    { key: "ref", fa: "کد پروفیل", en: "Profile REF (Frozen)", locked: true },
    { key: "preview", fa: "پیش‌نمایش", en: "Preview" },
    { key: "category", fa: "دسته‌بندی", en: "Category" },
    { key: "rev", fa: "Rev", en: "Rev" },
    { key: "width", fa: "عرض (mm)", en: "W (mm)" },
    { key: "height", fa: "ارتفاع (mm)", en: "H (mm)" },
    { key: "area", fa: "مساحت (mm²)", en: "Area (mm²)" },
    { key: "yg", fa: "Yg", en: "Yg" },
    { key: "weight", fa: "وزن (kg/m)", en: "Weight (kg/m)" },
    { key: "files", fa: "فایل‌ها", en: "Files" },
  ];

  const REF_W = "w-[150px] min-w-[150px] max-w-[150px]";

  return (
    <div
      ref={containerRef}
      style={viewMode === "table" && tableHeight ? { height: `${tableHeight}px` } : undefined}
      className={cn(
        viewMode === "table"
          ? cn(
              "flex w-full min-w-0 max-w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs",
              !tableHeight && "h-[calc(100dvh-285px)] min-h-[260px]"
            )
          : "flex w-full min-w-0 max-w-full flex-col gap-3"
      )}
      dir={isFa ? "rtl" : "ltr"}
    >
      {/* Unified Slim Toolbar matching WindingToolsTable (sticky in Cards mode) */}
      <div
        className={cn(
          "shrink-0 px-3 py-2",
          viewMode === "table"
            ? "border-b border-border/70 bg-muted/20"
            : "sticky top-[72px] z-20 rounded-xl border border-border bg-card/95 shadow-xs backdrop-blur-md"
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-1 flex-wrap items-center gap-1.5 min-w-[200px]">
            <div className="relative w-48 sm:w-60">
              <MagnifyingGlass className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isFa ? "جستجو در پروفیل (150, C20...)" : "Search profile REF..."}
                className="h-7 rounded-lg ps-8 pe-7 text-xs"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            <div className="w-44">
              <Combobox
                fullWidth
                size="sm"
                className="h-7 text-xs"
                value={categoryFilter}
                options={Object.entries(categoryLabels).map(([value, lbl]) => ({
                  value,
                  label: isFa ? lbl.fa : lbl.en,
                }))}
                onChange={(v) => setCategoryFilter(v || "all")}
              />
            </div>

            {[
              { id: "svg", label: "SVG", active: onlySvg, toggle: () => setOnlySvg((v) => !v) },
              { id: "dwg", label: "DWG", active: onlyDwg, toggle: () => setOnlyDwg((v) => !v) },
              { id: "pdf", label: "PDF", active: onlyPdf, toggle: () => setOnlyPdf((v) => !v) },
              { id: "wire", label: isFa ? "وایر" : "Wire", active: onlyWire, toggle: () => setOnlyWire((v) => !v) },
              { id: "rod", label: isFa ? "راد" : "Rod", active: onlyRod, toggle: () => setOnlyRod((v) => !v) },
            ].map((pill) => (
              <Button
                key={pill.id}
                type="button"
                variant="outline"
                size="xs"
                role="switch"
                aria-checked={pill.active}
                onClick={pill.toggle}
                className={cn(
                  "h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-medium cursor-pointer",
                  pill.active
                    ? "border-primary/50 bg-primary/12 text-primary hover:bg-primary/15 hover:text-primary dark:bg-primary/20"
                    : "border-border/70 bg-background text-muted-foreground hover:border-border hover:text-foreground"
                )}
              >
                {pill.label}
              </Button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {sorted.length} / {profiles.length}
            </span>
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetAll}
                className="h-7 rounded-lg px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
              >
                {isFa ? "پاکسازی" : "Reset"}
              </Button>
            )}
            {viewMode === "cards" ? (
              <div className="flex items-center gap-1">
                <div className="w-36">
                  <Combobox
                    fullWidth
                    size="sm"
                    className="h-7 text-xs"
                    value={sortKey}
                    options={[
                      { value: "ref", label: isFa ? "کد پروفیل" : "Profile REF" },
                      { value: "category", label: isFa ? "دسته‌بندی" : "Category" },
                      { value: "width", label: isFa ? "عرض (mm)" : "Width (mm)" },
                      { value: "height", label: isFa ? "ارتفاع (mm)" : "Height (mm)" },
                      { value: "area", label: isFa ? "مساحت (mm²)" : "Area (mm²)" },
                      { value: "yg", label: "Yg" },
                      { value: "weight", label: isFa ? "وزن (kg/m)" : "Weight (kg/m)" },
                    ]}
                    onChange={(v) => {
                      if (v) setSortKey(v as SortKey);
                    }}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  className="size-7 rounded-lg cursor-pointer"
                  onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
                  title={
                    sortDir === "asc"
                      ? isFa
                        ? "مرتب‌سازی صعودی (کلیک برای نزولی)"
                        : "Ascending (click for descending)"
                      : isFa
                        ? "مرتب‌سازی نزولی (کلیک برای صعودی)"
                        : "Descending (click for ascending)"
                  }
                >
                  {sortDir === "asc" ? (
                    <ArrowUp className="size-3.5 text-primary" />
                  ) : (
                    <ArrowDown className="size-3.5 text-primary" />
                  )}
                </Button>
              </div>
            ) : (
              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="sm" className="h-7 gap-1.5 rounded-lg px-2.5 text-xs cursor-pointer">
                    <Columns className="size-3.5" />
                    <span>{isFa ? "ستون‌ها" : "Columns"}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-max min-w-[12.5rem] p-2" dir={isFa ? "rtl" : "ltr"}>
                  <div className="max-h-72 space-y-0.5 overflow-y-auto pe-1">
                    {colDefs.map((col) => (
                      <label
                        key={col.key}
                        className={cn(
                          "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs",
                          col.locked ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-muted"
                        )}
                      >
                        <Checkbox
                          disabled={col.locked}
                          checked={visibleCols[col.key]}
                          onCheckedChange={(checked) =>
                            setVisibleCols((prev) => ({ ...prev, [col.key]: Boolean(checked) }))
                          }
                        />
                        <span>{isFa ? col.fa : col.en}</span>
                      </label>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            )}
            <div
              role="group"
              aria-label={isFa ? "حالت نمایش پروفیل‌ها" : "Profiles view mode"}
              className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
            >
              <Button
                type="button"
                size="xs"
                variant={viewMode === "cards" ? "default" : "ghost"}
                onClick={() => setViewMode("cards")}
                className="h-6 gap-1 px-2 text-[11px]"
                aria-pressed={viewMode === "cards"}
              >
                <SquaresFour className="size-3.5" />
                <span>{isFa ? "کارتی" : "Cards"}</span>
              </Button>
              <Button
                type="button"
                size="xs"
                variant={viewMode === "table" ? "default" : "ghost"}
                onClick={() => setViewMode("table")}
                className="h-6 gap-1 px-2 text-[11px]"
                aria-pressed={viewMode === "table"}
              >
                <TableIcon className="size-3.5" />
                <span>{isFa ? "جدولی" : "Table"}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {viewMode === "cards" ? (
        sorted.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-2xl border border-border bg-card text-xs text-muted-foreground">
            {isFa ? "پروفیلی با فیلترهای انتخاب‌شده یافت نشد." : "No profiles match the current filters."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 animate-in fade-in duration-150">
              {sorted.map((p) => {
                const parts = splitProfileRef(p.ref);
                return (
                  <Card
                    key={p.ref}
                    className="group overflow-hidden border-border/70 transition-colors hover:border-cyan-500/60 hover:shadow-sm"
                  >
                    <div
                      role={p.svgUrl || p.drawingUrl ? "button" : undefined}
                      tabIndex={p.svgUrl || p.drawingUrl ? 0 : undefined}
                      onClick={() => {
                        if (p.svgUrl) onSelectProfile(p);
                        else if (p.drawingUrl) onPreviewPdf(p);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (p.svgUrl) onSelectProfile(p);
                          else if (p.drawingUrl) onPreviewPdf(p);
                        }
                      }}
                      className={cn(
                        "relative flex h-56 items-center justify-center border-b border-border/60 bg-white p-2.5 dark:bg-slate-950 sm:h-60",
                        (p.svgUrl || p.drawingUrl) && "cursor-pointer"
                      )}
                    >
                      {p.svgUrl ? (
                        <img
                          src={p.svgUrl}
                          alt={`${p.ref} vector CAD profile`}
                          loading="lazy"
                          className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03] dark:brightness-110 dark:contrast-105 dark:[filter:invert(0.92)_hue-rotate(180deg)]"
                        />
                      ) : (
                        <ProfileSchematicSvg
                          category={p.category}
                          profileRef={p.ref}
                          width={p.width}
                          height={p.height}
                          sectionArea={p.sectionArea}
                          gravityCenterY={p.gravityCenterY}
                          className="h-48 w-full"
                        />
                      )}
                      {(p.svgUrl || p.drawingUrl) && (
                        <div className="pointer-events-none absolute end-2 top-2 flex size-7 items-center justify-center rounded-md border border-slate-200/90 bg-white/90 text-slate-600 opacity-0 shadow-sm backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-100">
                          <MagnifyingGlassPlus className="size-3.5" />
                        </div>
                      )}
                    </div>
                    <CardHeader className="px-3.5 pb-1 pt-2">
                      <div className="flex items-start justify-between gap-2">
                        <div dir="ltr" className="min-w-0">
                          <CardTitle className="text-xl font-extrabold leading-none tracking-tight text-foreground">
                            {parts.code}
                          </CardTitle>
                          {parts.subtitle && (
                            <div className="mt-0.5 text-[10px] font-normal leading-tight text-muted-foreground">
                              {parts.subtitle}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-medium">
                            {isFa ? categoryLabels[p.category]?.fa : categoryLabels[p.category]?.en}
                          </Badge>
                          <Badge variant="secondary" className="px-1.5 py-0 text-[10px] tabular-nums">
                            Rev {p.rev}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2 px-3.5 pb-3 pt-0.5 text-xs">
                      <div className="grid grid-cols-4 divide-x divide-border/60 rounded-md border border-border/50 bg-muted/30 py-1.5 text-center rtl:divide-x-reverse">
                        <div className="px-1">
                          <div className="text-[10px] leading-tight text-muted-foreground">{isFa ? "عرض" : "W"}</div>
                          <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                            {p.width != null ? p.width : "—"}
                          </div>
                        </div>
                        <div className="px-1">
                          <div className="text-[10px] leading-tight text-muted-foreground">{isFa ? "ارتفاع" : "H"}</div>
                          <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                            {p.height != null ? p.height : "—"}
                          </div>
                        </div>
                        <div className="px-1">
                          <div className="text-[10px] leading-tight text-muted-foreground">{isFa ? "مساحت" : "Area"}</div>
                          <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                            {p.sectionArea != null ? p.sectionArea : "—"}
                          </div>
                        </div>
                        <div className="px-1">
                          <div className="text-[10px] leading-tight text-muted-foreground">Yg</div>
                          <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                            {p.gravityCenterY != null ? p.gravityCenterY : "—"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[11px] text-muted-foreground">
                          {isFa ? "وزن:" : "Weight:"}{" "}
                          <span dir="ltr" className="font-bold text-foreground tabular-nums">
                            {calcWeight(p)} kg/m
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )
      ) : (
        <ScrollArea
          dir={isFa ? "rtl" : "ltr"}
          showHorizontal={true}
          viewportRef={scrollViewportRef}
          className="flex-1 min-h-0"
        >
          <table className="w-full min-w-[920px] border-separate border-spacing-0 text-start text-xs [&_th]:border-b [&_th]:border-e [&_th]:border-border/50 [&_td]:border-b [&_td]:border-e [&_td]:border-border/40 [&_th:last-child]:border-e-0 [&_td:last-child]:border-e-0">
            <thead className="sticky top-0 z-20 bg-muted font-semibold text-muted-foreground">
              <tr>
                <th
                  className={cn(
                    "sticky start-0 z-30 box-border border-e border-border bg-muted px-3 py-2.5 text-start whitespace-nowrap",
                    isScrolledX &&
                      "after:pointer-events-none after:absolute after:inset-y-0 after:-end-3.5 after:w-3.5 after:bg-gradient-to-r after:from-slate-900/18 after:to-transparent rtl:after:bg-gradient-to-l dark:after:from-black/55",
                    REF_W
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort("ref")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    <span>{isFa ? "کد پروفیل" : "Profile REF"}</span>
                    {renderSortIcon("ref")}
                  </button>
                </th>
                {visibleCols.preview && (
                  <th className="w-24 px-2.5 py-2.5 text-center whitespace-nowrap">
                    {isFa ? "پیش‌نمایش" : "Preview"}
                  </th>
                )}
                {visibleCols.category && (
                  <th className="min-w-[140px] px-3 py-2.5 text-start whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort("category")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isFa ? "دسته‌بندی" : "Category"}</span>
                      {renderSortIcon("category")}
                    </button>
                  </th>
                )}
                {visibleCols.rev && (
                  <th className="w-16 px-2.5 py-2.5 text-center whitespace-nowrap">Rev</th>
                )}
                {visibleCols.width && (
                  <th className="w-24 px-2.5 py-2.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort("width")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isFa ? "عرض (mm)" : "W (mm)"}</span>
                      {renderSortIcon("width")}
                    </button>
                  </th>
                )}
                {visibleCols.height && (
                  <th className="w-24 px-2.5 py-2.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort("height")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isFa ? "ارتفاع (mm)" : "H (mm)"}</span>
                      {renderSortIcon("height")}
                    </button>
                  </th>
                )}
                {visibleCols.area && (
                  <th className="w-28 px-2.5 py-2.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort("area")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isFa ? "مساحت (mm²)" : "Area (mm²)"}</span>
                      {renderSortIcon("area")}
                    </button>
                  </th>
                )}
                {visibleCols.yg && (
                  <th className="w-20 px-2.5 py-2.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort("yg")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>Yg</span>
                      {renderSortIcon("yg")}
                    </button>
                  </th>
                )}
                {visibleCols.weight && (
                  <th className="w-28 px-2.5 py-2.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort("weight")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isFa ? "وزن (kg/m)" : "Weight (kg/m)"}</span>
                      {renderSortIcon("weight")}
                    </button>
                  </th>
                )}
                {visibleCols.files && (
                  <th className="w-32 px-2.5 py-2.5 text-center whitespace-nowrap">
                    {isFa ? "فایل‌ها" : "Files"}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={10} className="h-36 text-center text-xs text-muted-foreground">
                    {isFa ? "پروفیلی با فیلترهای انتخاب‌شده یافت نشد." : "No profiles match the current filters."}
                  </td>
                </tr>
              ) : (
                sorted.map((p) => {
                  const parts = splitProfileRef(p.ref);
                  const hasSvg = Boolean(p.svgUrl);
                  const hasDwg = Boolean(p.dwgUrl);
                  const hasPdf = Boolean((p.drawingPdfs && p.drawingPdfs.length > 0) || p.drawingUrl);

                  return (
                    <tr
                      key={p.ref}
                      onClick={() => onSelectProfile(p)}
                      className="group cursor-pointer bg-card transition-colors hover:bg-muted/40"
                    >
                      <td
                        dir="ltr"
                        className={cn(
                          "sticky start-0 z-10 box-border border-e border-border bg-card px-3 py-2 font-semibold text-primary transition-colors group-hover:bg-muted/40",
                          isScrolledX &&
                            "after:pointer-events-none after:absolute after:inset-y-0 after:-end-3.5 after:w-3.5 after:bg-gradient-to-r after:from-slate-900/14 after:to-transparent rtl:after:bg-gradient-to-l dark:after:from-black/50",
                          REF_W
                        )}
                      >
                        <div className="truncate font-bold">{parts.code}</div>
                        {parts.subtitle && (
                          <div className="truncate text-[10px] font-normal text-muted-foreground">{parts.subtitle}</div>
                        )}
                      </td>
                      {visibleCols.preview && (
                        <td className="px-2 py-1.5 text-center">
                          <div className="mx-auto flex h-11 w-20 items-center justify-center rounded-md border border-border/50 bg-white p-1 dark:bg-slate-950">
                            {p.svgUrl ? (
                              <img
                                src={p.svgUrl}
                                alt={`${p.ref} preview`}
                                loading="lazy"
                                className="h-full w-full object-contain dark:brightness-110 dark:contrast-105 dark:[filter:invert(0.92)_hue-rotate(180deg)]"
                              />
                            ) : (
                              <ProfileSchematicSvg
                                category={p.category}
                                profileRef={p.ref}
                                width={p.width}
                                height={p.height}
                                sectionArea={p.sectionArea}
                                gravityCenterY={p.gravityCenterY}
                                className="h-9 w-full"
                              />
                            )}
                          </div>
                        </td>
                      )}
                      {visibleCols.category && (
                        <td className="px-3 py-2">
                          <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-medium">
                            {isFa ? categoryLabels[p.category]?.fa : categoryLabels[p.category]?.en}
                          </Badge>
                        </td>
                      )}
                      {visibleCols.rev && (
                        <td className="px-2.5 py-2 text-center">
                          <Badge variant="secondary" className="px-1.5 py-0 text-[10px] tabular-nums">
                            {p.rev}
                          </Badge>
                        </td>
                      )}
                      {visibleCols.width && (
                        <td dir="ltr" className="px-2.5 py-2 text-center tabular-nums">
                          {p.width != null ? p.width : "—"}
                        </td>
                      )}
                      {visibleCols.height && (
                        <td dir="ltr" className="px-2.5 py-2 text-center tabular-nums">
                          {p.height != null ? p.height : "—"}
                        </td>
                      )}
                      {visibleCols.area && (
                        <td dir="ltr" className="px-2.5 py-2 text-center tabular-nums">
                          {p.sectionArea != null ? p.sectionArea : "—"}
                        </td>
                      )}
                      {visibleCols.yg && (
                        <td dir="ltr" className="px-2.5 py-2 text-center tabular-nums">
                          {p.gravityCenterY != null ? p.gravityCenterY : "—"}
                        </td>
                      )}
                      {visibleCols.weight && (
                        <td dir="ltr" className="px-2.5 py-2 text-center font-semibold tabular-nums text-foreground">
                          {calcWeight(p)}
                        </td>
                      )}
                      {visibleCols.files && (
                        <td className="px-2.5 py-2 text-center">
                          <div className="inline-flex items-center justify-center gap-1">
                            <span
                              title="SVG"
                              className={cn(
                                "inline-flex items-center rounded px-1 py-0.5 text-[10px] font-semibold",
                                hasSvg
                                  ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                                  : "bg-muted/50 text-muted-foreground/45"
                              )}
                            >
                              SVG
                            </span>
                            <span
                              title="DWG"
                              className={cn(
                                "inline-flex items-center rounded px-1 py-0.5 text-[10px] font-semibold",
                                hasDwg
                                  ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                                  : "bg-muted/50 text-muted-foreground/45"
                              )}
                            >
                              DWG
                            </span>
                            <span
                              title="PDF"
                              className={cn(
                                "inline-flex items-center rounded px-1 py-0.5 text-[10px] font-semibold",
                                hasPdf
                                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                  : "bg-muted/50 text-muted-foreground/45"
                              )}
                            >
                              PDF
                            </span>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </ScrollArea>
      )}
    </div>
  );
}
