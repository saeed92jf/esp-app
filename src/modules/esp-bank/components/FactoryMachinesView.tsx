// src/modules/esp-bank/components/FactoryMachinesView.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import {
  Factory,
  MagnifyingGlass as Search,
  SquaresFour as LayoutGrid,
  Table as TableIcon,
  ArrowCounterClockwise as RotateCcw,
  FilePdf,
  MapPin,
  CalendarBlank as Calendar,
  Wrench,
  CheckCircle,
  WarningCircle,
  UserCheck,
  Cube,
  Image as ImageIcon,
  ArrowSquareOut,
} from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { getAuthToken } from "@/lib/auth/token-storage";
import { formatLocaleNumber } from "@/lib/format-number";

export interface FactoryMachine {
  id: string;
  code: string;
  doc_no: string;
  category: string;
  category_id?: number | null;
  name_en: string;
  name_fa: string;
  model: string;
  weight: string;
  origin: string;
  manufacturer: string;
  operating_year: string;
  location_factory: string;
  scope: string;
  advantages: string;
  disadvantages: string;
  head_operation: string;
  operators: string[];
  size: string;
  supplier: string;
  image_url: string | null;
  is_cutout?: boolean;
  pdf_url: string | null;
}

interface FacetItem {
  name: string;
  count: number;
}

interface FactoryMachinesResponse {
  items: FactoryMachine[];
  total: number;
  total_all: number;
  categories: FacetItem[];
  locations: FacetItem[];
  origins: FacetItem[];
  manufacturers: FacetItem[];
}

const COMPARABLE_FIELDS = [
  { key: "location_factory", labelEn: "Hall / Location", labelFa: "محل / سالن" },
  { key: "operating_year", labelEn: "Year", labelFa: "سال بهره‌برداری" },
  { key: "origin", labelEn: "Origin", labelFa: "کشور سازنده" },
  { key: "size", labelEn: "Dimensions", labelFa: "ابعاد" },
  { key: "weight", labelEn: "Weight", labelFa: "وزن" },
  { key: "head_operation", labelEn: "Head of Operation", labelFa: "سرپرست عملیات" },
  { key: "supplier", labelEn: "Supplier", labelFa: "تأمین‌کننده" },
  { key: "operators", labelEn: "Operators", labelFa: "اپراتورها" },
  { key: "scope", labelEn: "Scope", labelFa: "کاربرد" },
] as const;

type ComparableFieldKey = (typeof COMPARABLE_FIELDS)[number]["key"];

interface MachineGroup {
  groupKey: string;
  primary: FactoryMachine;
  units: FactoryMachine[];
  count: number;
  diffFields: Array<(typeof COMPARABLE_FIELDS)[number]>;
  isIdentical: boolean;
  uniqueLocations: string[];
  uniquePdfUrls: Array<{ code: string; doc_no: string; url: string }>;
}

function normalizeComparableValue(m: FactoryMachine, key: ComparableFieldKey): string {
  if (key === "operators") {
    return [...(m.operators || [])]
      .map((s) => String(s).trim())
      .filter(Boolean)
      .sort()
      .join("، ");
  }
  return String(m[key] || "").trim();
}

const PERSIAN_CHAR_RE = /[\u0600-\u06FF]/;
function hasPersian(val: unknown): boolean {
  return PERSIAN_CHAR_RE.test(String(val ?? ""));
}

function formatMachineTitle(val: unknown): string {
  const s = String(val ?? "").trim();
  if (!s) return "";
  return s.replace(/\s*\(\s*(\d+)\s*\)\s*$/, " - $1");
}

/**
 * Repairs reversed parentheses typed backwards in RTL source data, e.g.
 * `مش)توری های سیمی(بافته` -> `مش (توری های سیمی) بافته`.
 */
function formatPersianText(val: unknown): string {
  const s = String(val ?? "");
  if (!s || !PERSIAN_CHAR_RE.test(s)) return s;
  let depth = 0;
  let hasReversed = false;
  for (const ch of s) {
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth < 0) {
        hasReversed = true;
        break;
      }
    }
  }
  if (!hasReversed) return s;
  return s
    .replace(/\)\s*([^()]+?)\s*\(/g, " ($1) ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function buildMachineGroups(items: FactoryMachine[]): MachineGroup[] {
  const map = new Map<string, FactoryMachine[]>();
  for (const m of items) {
    const key = [m.name_en, m.name_fa, m.category, m.model, m.manufacturer]
      .map((v) => String(v || "").trim().toLowerCase().replace(/\s+/g, " "))
      .join("||");
    const list = map.get(key);
    if (list) list.push(m);
    else map.set(key, [m]);
  }

  const groups: MachineGroup[] = [];
  for (const [groupKey, rawUnits] of map.entries()) {
    const units = [...rawUnits].sort((a, b) =>
      String(a.code || "").localeCompare(String(b.code || ""))
    );
    const primary = units.find((u) => Boolean(u.image_url)) || units[0];
    const diffFields =
      units.length <= 1
        ? []
        : COMPARABLE_FIELDS.filter((f) => {
            const vals = new Set(units.map((u) => normalizeComparableValue(u, f.key)));
            return vals.size > 1;
          });
    const uniqueLocations = Array.from(
      new Set(units.map((u) => String(u.location_factory || "").trim()).filter(Boolean))
    );
    const uniquePdfUrls = units
      .filter((u) => Boolean(u.pdf_url))
      .map((u) => ({ code: u.code, doc_no: u.doc_no, url: u.pdf_url! }));

    groups.push({
      groupKey,
      primary,
      units,
      count: units.length,
      diffFields,
      isIdentical: diffFields.length === 0,
      uniqueLocations,
      uniquePdfUrls,
    });
  }
  // Show machines with images first by default while preserving relative order
  groups.sort((a, b) => Number(Boolean(b.primary.image_url)) - Number(Boolean(a.primary.image_url)));
  return groups;
}

export function FactoryMachinesView({ titleOverride }: { titleOverride?: string }) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [machines, setMachines] = useState<FactoryMachine[]>([]);
  const [categories, setCategories] = useState<FacetItem[]>([]);
  const [locations, setLocations] = useState<FacetItem[]>([]);
  const [origins, setOrigins] = useState<FacetItem[]>([]);
  const [manufacturers, setManufacturers] = useState<FacetItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [originFilter, setOriginFilter] = useState("all");
  const [manufacturerFilter, setManufacturerFilter] = useState("all");
  const [onlyWithImage, setOnlyWithImage] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [animCycle, setAnimCycle] = useState(0);
  const [selectedGroup, setSelectedGroup] = useState<MachineGroup | null>(null);

  useEffect(() => {
    let active = true;
    const token = getAuthToken();
    fetch("/api/factory-machines", {
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Failed to load"))))
      .then((data: FactoryMachinesResponse) => {
        if (!active) return;
        setMachines(Array.isArray(data.items) ? data.items : []);
        setCategories(data.categories || []);
        setLocations(data.locations || []);
        setOrigins(data.origins || []);
        setManufacturers(data.manufacturers || []);
      })
      .catch(() => {
        if (active) setMachines([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return machines.filter((m) => {
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (locationFilter !== "all" && m.location_factory !== locationFilter) return false;
      if (originFilter !== "all" && m.origin !== originFilter) return false;
      if (manufacturerFilter !== "all" && m.manufacturer !== manufacturerFilter) return false;
      if (onlyWithImage && !m.image_url) return false;
      if (q) {
        const haystack = [
          m.code,
          m.doc_no,
          m.name_en,
          m.name_fa,
          m.category,
          m.model,
          m.manufacturer,
          m.origin,
          m.location_factory,
          m.scope,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [machines, search, categoryFilter, locationFilter, originFilter, manufacturerFilter, onlyWithImage]);

  const grouped = useMemo(() => buildMachineGroups(filtered), [filtered]);

  // Trigger fresh two-stage spring-bounce whenever filter selection changes
  useEffect(() => {
    setAnimCycle((c) => c + 1);
  }, [categoryFilter, locationFilter, originFilter, manufacturerFilter, onlyWithImage, viewMode]);

  const toFacetOptions = (items: FacetItem[], allLabel: string): ComboboxOption[] => [
    { value: "all", label: allLabel },
    ...items.map((it) => ({
      value: it.name,
      label: it.name,
      hint: formatLocaleNumber(it.count, isRtl),
    })),
  ];

  const categoryOptions = useMemo(
    () => toFacetOptions(categories, isRtl ? "همه دسته‌ها" : "All Categories"),
    [categories, isRtl]
  );
  const locationOptions = useMemo(
    () => toFacetOptions(locations, isRtl ? "همه سالن‌ها" : "All Halls"),
    [locations, isRtl]
  );
  const originOptions = useMemo(
    () => toFacetOptions(origins, isRtl ? "همه کشورها" : "All Origins"),
    [origins, isRtl]
  );
  const manufacturerOptions = useMemo(
    () => toFacetOptions(manufacturers, isRtl ? "همه سازندگان" : "All Manufacturers"),
    [manufacturers, isRtl]
  );

  const hasActiveFilter =
    Boolean(search.trim()) ||
    categoryFilter !== "all" ||
    locationFilter !== "all" ||
    originFilter !== "all" ||
    manufacturerFilter !== "all" ||
    onlyWithImage;

  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setLocationFilter("all");
    setOriginFilter("all");
    setManufacturerFilter("all");
    setOnlyWithImage(false);
  };

  return (
    <div className="space-y-4 w-full" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header & View Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Factory className="size-5" weight="duotone" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-foreground truncate">
              {titleOverride || (isRtl ? "ماشین‌آلات کارخانه" : "Factory Machines")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isRtl
                ? `${formatLocaleNumber(grouped.length, true)} گروه دستگاه (${formatLocaleNumber(filtered.length, true)} از مجموع ${formatLocaleNumber(machines.length, true)} دستگاه)`
                : `${grouped.length} machine groups (${filtered.length} of ${machines.length} total machines)`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant={onlyWithImage ? "default" : "outline"}
            size="sm"
            onClick={() => setOnlyWithImage((v) => !v)}
            className="h-9 px-3 rounded-xl text-xs font-semibold gap-1.5"
          >
            <ImageIcon className="size-4" />
            <span>{isRtl ? "دارای تصویر" : "With Image"}</span>
          </Button>
          <div className="inline-flex items-center p-1 rounded-xl bg-muted/70 border border-border/70">
            <Button
              type="button"
              variant={viewMode === "grid" ? "default" : "ghost"}
              size="icon-sm"
              onClick={() => setViewMode("grid")}
              className="size-7 rounded-lg"
              title={isRtl ? "نمای کارتی" : "Grid View"}
            >
              <LayoutGrid className="size-4" />
            </Button>
            <Button
              type="button"
              variant={viewMode === "table" ? "default" : "ghost"}
              size="icon-sm"
              onClick={() => setViewMode("table")}
              className="size-7 rounded-lg"
              title={isRtl ? "نمای جدولی" : "Table View"}
            >
              <TableIcon className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-3.5 rounded-2xl border border-border/80 bg-card shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="size-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRtl ? "جستجو بر اساس کد، نام دستگاه، مدل، سازنده..." : "Search code, name, model, manufacturer..."}
              className="ps-9 h-9 text-xs rounded-lg"
            />
          </div>

          <Combobox
            options={categoryOptions}
            value={categoryFilter}
            onChange={setCategoryFilter}
            placeholder={isRtl ? "دسته‌بندی" : "Category"}
            size="sm"
            className="h-9 text-xs"
          />

          <Combobox
            options={locationOptions}
            value={locationFilter}
            onChange={setLocationFilter}
            placeholder={isRtl ? "محل / سالن" : "Hall / Location"}
            size="sm"
            className="h-9 text-xs"
          />

          <Combobox
            options={originOptions}
            value={originFilter}
            onChange={setOriginFilter}
            placeholder={isRtl ? "کشور سازنده" : "Origin"}
            size="sm"
            className="h-9 text-xs"
          />

          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0">
              <Combobox
                options={manufacturerOptions}
                value={manufacturerFilter}
                onChange={setManufacturerFilter}
                placeholder={isRtl ? "سازنده" : "Manufacturer"}
                size="sm"
                className="h-9 text-xs"
              />
            </div>
            {hasActiveFilter && (
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={resetFilters}
                className="h-9 w-9 rounded-lg shrink-0"
                title={isRtl ? "پاک کردن فیلترها" : "Reset Filters"}
              >
                <RotateCcw className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="p-3 rounded-[20px] border border-border bg-card space-y-3">
              <Skeleton className="w-full h-44 rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center space-y-2">
          <Factory className="size-10 text-muted-foreground/50 mx-auto" />
          <p className="text-sm font-semibold text-foreground">
            {isRtl ? "دستگاهی با این فیلترها یافت نشد" : "No factory machines match these filters"}
          </p>
          {hasActiveFilter && (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="mt-2">
              {isRtl ? "نمایش همه دستگاه‌ها" : "Show All Machines"}
            </Button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        <div
          key={animCycle}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
        >
          {grouped.map((g) => {
            const m = g.primary;
            const primaryName = formatMachineTitle(isRtl ? m.name_fa || m.name_en : m.name_en || m.name_fa);
            const secondaryName = formatMachineTitle(isRtl ? m.name_en : m.name_fa);

            return (
              <div
                key={g.groupKey}
                onClick={() => setSelectedGroup(g)}
                className="group p-3 rounded-[20px] border border-border/80 bg-card hover:border-primary/50 hover:shadow-lg transition-all duration-150 animate-in fade-in flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-3">
                  {/* Concentric inner stage (radius 12px = outer 20px - 8px padding) */}
                  <div className="relative w-full h-44 rounded-xl border border-border/60 overflow-hidden flex items-center justify-center p-3 bg-muted/20">
                    <div
                      className={cn(
                        "absolute inset-0 pointer-events-none z-0",
                        "bg-[radial-gradient(circle_at_50%_45%,rgba(8,145,178,0.18),rgba(15,23,42,0.05)_68%,transparent_100%)]",
                        "dark:bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.18),rgba(15,23,42,0.72)_72%)]"
                      )}
                    >
                      <div className="absolute inset-0 opacity-25 bg-[linear-gradient(to_right,rgba(148,163,184,0.18)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.18)_1px,transparent_1px)] bg-[size:18px_18px]" />
                    </div>

                    {/* Top badges */}
                    <div className="absolute top-2 inset-x-2 z-20 flex items-center justify-between gap-1.5 pointer-events-none">
                      {g.count > 1 ? (
                        <Badge
                          variant="default"
                          className="text-[10px] font-sans font-bold tabular-nums bg-primary text-primary-foreground shadow-xs"
                        >
                          {isRtl
                            ? `${formatLocaleNumber(g.count, true)} دستگاه`
                            : `× ${g.count}`}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px] font-sans tabular-nums bg-background/85 backdrop-blur-xs border-border/70">
                          {m.code}
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-[10px] bg-background/85 backdrop-blur-xs">
                        {m.category}
                      </Badge>
                    </div>

                    {/* Machine image */}
                    {m.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.image_url}
                        alt={primaryName}
                        loading="lazy"
                        className="relative z-10 max-h-36 max-w-[88%] object-contain select-none drop-shadow-md transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div className="relative z-10 flex flex-col items-center gap-1 text-muted-foreground/50">
                        <Cube className="size-10" />
                        <span className="text-[10px] font-semibold uppercase tracking-wider">No Image</span>
                      </div>
                    )}
                  </div>

                  {/* Title & Subtitles */}
                  <div className="space-y-1 min-w-0">
                    <h3
                      dir={hasPersian(primaryName) ? "rtl" : "ltr"}
                      className={cn(
                        "text-xs sm:text-sm font-bold text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors",
                        hasPersian(primaryName) ? "text-right" : "text-left"
                      )}
                    >
                      {primaryName}
                    </h3>
                    {secondaryName && secondaryName !== primaryName && (
                      <p
                        dir={hasPersian(secondaryName) ? "rtl" : "ltr"}
                        className={cn(
                          "text-[11px] text-muted-foreground truncate",
                          hasPersian(secondaryName) ? "text-right" : "text-left"
                        )}
                      >
                        {secondaryName}
                      </p>
                    )}
                  </div>
                </div>

                {/* Compact Meta Footer */}
                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1 truncate min-w-0">
                    <MapPin className="size-3.5 shrink-0 text-primary/70" />
                    <span className="truncate">
                      {g.uniqueLocations.length > 0 ? g.uniqueLocations.join("، ") : "—"}
                    </span>
                  </span>
                  {g.count > 1 && !g.isIdentical ? (
                    <Badge
                      variant="outline"
                      className="text-[10px] h-5 px-1.5 shrink-0 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    >
                      {isRtl
                        ? `${formatLocaleNumber(g.diffFields.length, true)} تفاوت`
                        : `${g.diffFields.length} diff`}
                    </Badge>
                  ) : g.count > 1 && g.isIdentical ? (
                    <Badge
                      variant="outline"
                      className="text-[10px] h-5 px-1.5 shrink-0 border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    >
                      {isRtl ? "یکسان" : "Identical"}
                    </Badge>
                  ) : (
                    <span className="inline-flex items-center gap-1 shrink-0 font-sans tabular-nums">
                      {m.origin || m.operating_year || m.model || "—"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-border/80 bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">{isRtl ? "تصویر" : "Photo"}</TableHead>
                <TableHead className="w-24">{isRtl ? "تعداد / کد" : "Qty / Code"}</TableHead>
                <TableHead>{isRtl ? "نام دستگاه" : "Machine Name"}</TableHead>
                <TableHead>{isRtl ? "دسته‌بندی" : "Category"}</TableHead>
                <TableHead>{isRtl ? "مدل / سازنده" : "Model / Maker"}</TableHead>
                <TableHead>{isRtl ? "کشور" : "Origin"}</TableHead>
                <TableHead>{isRtl ? "سالن" : "Hall"}</TableHead>
                <TableHead className="w-20 text-center">{isRtl ? "سند" : "PDF"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {grouped.map((g) => {
                const m = g.primary;
                return (
                  <TableRow
                    key={g.groupKey}
                    onClick={() => setSelectedGroup(g)}
                    className="cursor-pointer hover:bg-muted/40"
                  >
                    <TableCell>
                      <div className="size-11 rounded-lg border border-border bg-muted/30 flex items-center justify-center overflow-hidden p-1">
                        {m.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.image_url} alt={m.name_en} className="max-h-full max-w-full object-contain" />
                        ) : (
                          <Cube className="size-4 text-muted-foreground/50" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-sans tabular-nums text-xs">
                      {g.count > 1 ? (
                        <div className="flex flex-col items-start gap-1">
                          <Badge variant="default" className="text-[10px] h-5 px-1.5 font-bold">
                            {isRtl ? `${formatLocaleNumber(g.count, true)} دستگاه` : `× ${g.count}`}
                          </Badge>
                          {!g.isIdentical && (
                            <span className="text-[10px] text-amber-700 dark:text-amber-300 font-medium">
                              {isRtl
                                ? `${formatLocaleNumber(g.diffFields.length, true)} تفاوت`
                                : `${g.diffFields.length} diff`}
                            </span>
                          )}
                        </div>
                      ) : (
                        m.code
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="min-w-0 max-w-xs">
                        <p className="text-xs font-semibold truncate">{isRtl ? m.name_fa || m.name_en : m.name_en || m.name_fa}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{isRtl ? m.name_en : m.name_fa}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[11px]">{m.category}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {[m.model, m.manufacturer].filter(Boolean).join(" • ") || "—"}
                    </TableCell>
                    <TableCell className="text-xs">{m.origin || "—"}</TableCell>
                    <TableCell className="text-xs">
                      {g.uniqueLocations.length > 0 ? g.uniqueLocations.join("، ") : "—"}
                    </TableCell>
                    <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                      {m.pdf_url ? (
                        <a
                          href={m.pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center size-8 rounded-lg border border-border hover:bg-muted text-primary"
                          title={m.doc_no}
                        >
                          <FilePdf className="size-4" />
                        </a>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Grouped Detail Modal */}
      <Dialog open={Boolean(selectedGroup)} onOpenChange={(open) => !open && setSelectedGroup(null)}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] p-0 overflow-hidden flex flex-col rounded-2xl" dir={isRtl ? "rtl" : "ltr"}>
          {selectedGroup && (() => {
            const selectedMachine = selectedGroup.primary;
            const hasDiffs = selectedGroup.count > 1 && !selectedGroup.isIdentical;
            const allSameMultiple = selectedGroup.count > 1 && selectedGroup.isIdentical;
            return (
            <ScrollArea className="max-h-[90vh] w-full">
            <div className="space-y-4 p-5">
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  {selectedGroup.count > 1 ? (
                    <Badge variant="default" className="font-sans tabular-nums text-xs font-bold">
                      {isRtl
                        ? `تعداد: ${formatLocaleNumber(selectedGroup.count, true)} دستگاه`
                        : `Qty: ${selectedGroup.count} Units`}
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="font-sans tabular-nums text-xs">{selectedMachine.code}</Badge>
                  )}
                  {selectedMachine.doc_no && (
                    <Badge variant="outline" className="font-sans tabular-nums text-xs">{selectedMachine.doc_no}</Badge>
                  )}
                  <Badge variant="outline" className="text-xs">{selectedMachine.category}</Badge>
                </div>
                <DialogTitle
                  dir={hasPersian(isRtl ? selectedMachine.name_fa || selectedMachine.name_en : selectedMachine.name_en || selectedMachine.name_fa) ? "rtl" : "ltr"}
                  className={cn(
                    "text-base sm:text-lg font-bold",
                    hasPersian(isRtl ? selectedMachine.name_fa || selectedMachine.name_en : selectedMachine.name_en || selectedMachine.name_fa) ? "text-right" : "text-left"
                  )}
                >
                  {formatMachineTitle(isRtl ? selectedMachine.name_fa || selectedMachine.name_en : selectedMachine.name_en || selectedMachine.name_fa)}
                </DialogTitle>
                <DialogDescription
                  dir={hasPersian(isRtl ? selectedMachine.name_en : selectedMachine.name_fa) ? "rtl" : "ltr"}
                  className={cn(
                    "text-xs",
                    hasPersian(isRtl ? selectedMachine.name_en : selectedMachine.name_fa) ? "text-right" : "text-left"
                  )}
                >
                  {formatMachineTitle(isRtl ? selectedMachine.name_en : selectedMachine.name_fa)}
                </DialogDescription>
              </DialogHeader>

              {/* Hero Stage (static background, fade-up bounce on machine image only) */}
              <div
                key={selectedGroup.groupKey}
                className="relative w-full h-56 rounded-xl border border-border/70 overflow-hidden flex items-center justify-center p-4 bg-muted/20"
              >
                <div
                  className="absolute inset-0 pointer-events-none z-0 bg-[radial-gradient(circle_at_50%_45%,rgba(8,145,178,0.22),rgba(15,23,42,0.06)_72%)] dark:bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.22),rgba(15,23,42,0.78)_75%)]"
                />
                {selectedMachine.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedMachine.image_url}
                    alt={selectedMachine.name_en}
                    className="esp-machine-popup-fadeup-bounce relative z-10 max-h-48 max-w-[85%] object-contain drop-shadow-xl"
                  />
                ) : (
                  <Cube className="size-14 text-muted-foreground/40 relative z-10 esp-machine-popup-fadeup-bounce" />
                )}
              </div>

              {/* All Identical Multiple Units Banner */}
              {allSameMultiple && (
                <div className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle className="size-4 shrink-0" />
                      <span>
                        {isRtl
                          ? `تمامی ${formatLocaleNumber(selectedGroup.count, true)} دستگاه از نظر مشخصات و محل استقرار کاملاً یکسان هستند.`
                          : `All ${selectedGroup.count} units share identical specifications and location.`}
                      </span>
                    </span>
                    <Badge variant="outline" className="text-[11px] font-bold border-emerald-500/40 text-emerald-800 dark:text-emerald-200">
                      {isRtl
                        ? `تعداد: ${formatLocaleNumber(selectedGroup.count, true)}`
                        : `Qty: ${selectedGroup.count}`}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedGroup.units.map((u) => (
                      <Badge key={u.id} variant="secondary" className="text-[10.5px] font-mono">
                        {u.code}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Differing Multiple Units Comparison Table */}
              {hasDiffs && (
                <div className="rounded-xl border border-amber-500/35 bg-card overflow-hidden">
                  <div className="px-3.5 py-2 bg-amber-500/10 border-b border-amber-500/25 flex items-start justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5 text-start leading-snug">
                      <WarningCircle className="size-4 shrink-0" />
                      <span>
                        {isRtl
                          ? `جدول مقایسه ${formatLocaleNumber(selectedGroup.count, true)} دستگاه (موارد متفاوت هایلایت شده‌اند)`
                          : `Unit Comparison Table (${selectedGroup.count} units — differing fields highlighted)`}
                      </span>
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] border-amber-500/40 text-amber-800 dark:text-amber-200 whitespace-normal break-words h-auto py-0.5 text-start leading-snug max-w-full"
                    >
                      {selectedGroup.diffFields.map((f) => (isRtl ? f.labelFa : f.labelEn)).join(" • ")}
                    </Badge>
                  </div>
                  <div className="w-full">
                    <Table className="w-full table-fixed">
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead className="text-[11px] text-start whitespace-normal break-words align-top w-[26%] sm:w-[22%]">
                            {isRtl ? "کد دستگاه" : "Code"}
                          </TableHead>
                          {selectedGroup.diffFields.map((f) => (
                            <TableHead
                              key={f.key}
                              className="text-[11px] text-start whitespace-normal break-words align-top text-amber-800 dark:text-amber-300 font-bold"
                            >
                              {isRtl ? f.labelFa : f.labelEn}
                            </TableHead>
                          ))}
                          <TableHead className="text-[11px] text-center whitespace-normal align-top w-14">
                            {isRtl ? "سند" : "PDF"}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedGroup.units.map((u) => (
                          <TableRow key={u.id} className="hover:bg-muted/25">
                            <TableCell className="text-[11px] sm:text-xs font-mono font-semibold text-start align-top whitespace-normal break-all">
                              <bdi dir="ltr">{u.code}</bdi>
                            </TableCell>
                            {selectedGroup.diffFields.map((f) => {
                              const val = normalizeComparableValue(u, f.key);
                              const valIsFa = hasPersian(val);
                              return (
                                <TableCell
                                  key={f.key}
                                  dir={val ? (valIsFa ? "rtl" : "ltr") : undefined}
                                  className={cn(
                                    "text-xs align-top bg-amber-500/[0.04] whitespace-normal break-words [overflow-wrap:anywhere] leading-relaxed",
                                    valIsFa ? "text-right" : "text-start"
                                  )}
                                >
                                  {val ? (
                                    <bdi>{val}</bdi>
                                  ) : (
                                    <span className="text-muted-foreground/50">—</span>
                                  )}
                                </TableCell>
                              );
                            })}
                            <TableCell className="text-center align-top">
                              {u.pdf_url ? (
                                <a
                                  href={u.pdf_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center justify-center size-7 rounded-lg border border-border hover:bg-muted text-primary"
                                  title={u.doc_no}
                                >
                                  <FilePdf className="size-3.5" />
                                </a>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Common Technical Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                {[
                  { label: isRtl ? "مدل" : "Model", value: selectedMachine.model, icon: Wrench },
                  { label: isRtl ? "سازنده" : "Manufacturer", value: selectedMachine.manufacturer, icon: Factory },
                  { label: isRtl ? "کشور سازنده" : "Origin", value: selectedMachine.origin, icon: MapPin },
                  { label: isRtl ? "سال بهره‌برداری" : "Operating Year", value: selectedMachine.operating_year, icon: Calendar },
                  {
                    label: isRtl ? "سالن کارخانه" : "Hall",
                    value: selectedGroup.uniqueLocations.length > 0 ? selectedGroup.uniqueLocations.join("، ") : "",
                    icon: MapPin,
                  },
                  { label: isRtl ? "ابعاد" : "Dimensions", value: selectedMachine.size, icon: Cube },
                  { label: isRtl ? "وزن" : "Weight", value: selectedMachine.weight, icon: Cube },
                  { label: isRtl ? "سرپرست عملیات" : "Head of Operation", value: selectedMachine.head_operation, icon: UserCheck },
                ].map((spec) => {
                  const valIsFa = hasPersian(spec.value);
                  return (
                  <div key={spec.label} className="p-2.5 rounded-xl border border-border/70 bg-muted/20 space-y-0.5 min-w-0 text-start">
                    <span className="text-[11px] text-muted-foreground block">{spec.label}</span>
                    <span
                      dir={spec.value ? (valIsFa ? "rtl" : "ltr") : undefined}
                      className={cn(
                        "font-semibold text-foreground block whitespace-normal break-words [overflow-wrap:anywhere] leading-snug",
                        valIsFa ? "text-right" : "text-start"
                      )}
                    >
                      {spec.value ? <bdi>{spec.value}</bdi> : "—"}
                    </span>
                  </div>
                  );
                })}
              </div>

              {selectedMachine.scope && (
                <div className="p-3 rounded-xl border border-border/70 bg-muted/15 space-y-1">
                  <span className="text-xs font-bold text-foreground block">{isRtl ? "کاربرد و محدوده عملیاتی" : "Operational Scope"}</span>
                  <p
                    dir={hasPersian(selectedMachine.scope) ? "rtl" : "ltr"}
                    className={cn(
                      "text-xs text-muted-foreground leading-relaxed whitespace-normal break-words",
                      hasPersian(selectedMachine.scope) ? "text-right" : "text-left"
                    )}
                  >
                    {formatPersianText(selectedMachine.scope)}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedMachine.advantages && (
                  <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-1">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle className="size-4" />
                      <span>{isRtl ? "مزایا" : "Advantages"}</span>
                    </span>
                    <p
                      dir={hasPersian(selectedMachine.advantages) ? "rtl" : "ltr"}
                      className={cn(
                        "text-xs text-muted-foreground leading-relaxed whitespace-normal break-words",
                        hasPersian(selectedMachine.advantages) ? "text-right" : "text-left"
                      )}
                    >
                      {formatPersianText(selectedMachine.advantages)}
                    </p>
                  </div>
                )}
                {selectedMachine.disadvantages && (
                  <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-1">
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <WarningCircle className="size-4" />
                      <span>{isRtl ? "معایب و نکات نگهداری" : "Disadvantages / Notes"}</span>
                    </span>
                    <p
                      dir={hasPersian(selectedMachine.disadvantages) ? "rtl" : "ltr"}
                      className={cn(
                        "text-xs text-muted-foreground leading-relaxed whitespace-normal break-words",
                        hasPersian(selectedMachine.disadvantages) ? "text-right" : "text-left"
                      )}
                    >
                      {formatPersianText(selectedMachine.disadvantages)}
                    </p>
                  </div>
                )}
              </div>

              {(selectedMachine.operators.length > 0 || selectedMachine.pdf_url) && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/70">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedMachine.operators.length > 0 && !selectedGroup.diffFields.some((f) => f.key === "operators") && (
                      <>
                        <span className="text-xs text-muted-foreground me-1">{isRtl ? "اپراتورها:" : "Operators:"}</span>
                        {selectedMachine.operators.map((op) => (
                          <Badge
                            key={op}
                            variant="secondary"
                            dir={hasPersian(op) ? "rtl" : "ltr"}
                            className="text-[11px]"
                          >
                            {op}
                          </Badge>
                        ))}
                      </>
                    )}
                  </div>
                  {selectedMachine.pdf_url && (
                    <Button asChild size="sm" variant="outline" className="rounded-xl gap-1.5">
                      <a href={selectedMachine.pdf_url} target="_blank" rel="noopener noreferrer">
                        <FilePdf className="size-4 text-rose-500" />
                        <span>{isRtl ? "مشاهده شناسنامه PDF" : "Open Machine PDF"}</span>
                        <ArrowSquareOut className="size-3.5" />
                      </a>
                    </Button>
                  )}
                </div>
              )}
            </div>
            </ScrollArea>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
