"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ColumnDef, ColumnFiltersState, FilterFn } from "@tanstack/react-table";
import { useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import { Buildings as Building2, CheckSquare, CaretDown as ChevronDown, ClipboardText as ClipboardList, Copy, Database, DownloadSimple as Download, FileXls as FileSpreadsheet, FileText, Funnel as Filter, Folder as FolderKanban, Stack as Layers, ChatText as MessageSquareText, Ruler, PaperPlaneRight as Send, SlidersHorizontal, Wrench } from "@phosphor-icons/react";
import { AppHeader } from "@/components/layout/app-header";
import { smartMatchesStrings } from "@/core/search";
import {
  ModuleContentSkeleton,
  ModuleMobileSidebarTrigger,
  ModuleSidebarNav,
  ModuleSidebarToggle,
  getModuleSidebarItemClass,
  useModuleRouteTransition,
} from "@/components/layout/module-sidebar-toggle";
import { DataGrid, type DataGridColumnMeta } from "@/components/ui/data-grid";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { resolveEndUserLogo } from "../utils/end-user-logo";
import { parseRemarkBlocks } from "../utils/format-remark";
import { PROJECTS_SIDE_NAV_ITEMS, type ProjectNavKey } from "../config/projects-nav";
import { useProjectsShell } from "./projects-shell";

const PRODUCTION_BADGE_PALETTE = [
  "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
  "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
  "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
  "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/30",
];

function getOrientationBadgeClass(val: string): string {
  const norm = val.trim().toLowerCase();
  if (norm === "vertical") {
    return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
  }
  if (norm === "horizontal") {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
  }
  return "bg-muted text-muted-foreground border-border/50";
}

function getProductionBadgeClass(val: string): string {
  const norm = val.trim().toLowerCase();
  if (!norm || norm === "--" || norm === "-") {
    return "bg-muted text-muted-foreground border-border/50";
  }
  let hash = 0;
  for (let i = 0; i < norm.length; i++) {
    hash = (hash * 31 + norm.charCodeAt(i)) >>> 0;
  }
  return PRODUCTION_BADGE_PALETTE[hash % PRODUCTION_BADGE_PALETTE.length];
}

export interface EspFieldDef {
  id: number;
  name: string;
  columnNos: number[];
}

export type EspProjectRecord = Record<string, string | number>;

interface ExperienceApiResponse {
  fields?: EspFieldDef[];
  headers?: string[];
  fieldCounts?: Record<string, number>;
  uniqueOrientations?: string[];
  uniqueProductions?: string[];
  totalCount: number;
  filteredCount: number;
  hasMore: boolean;
  projects: EspProjectRecord[];
}

// Short-lived cache for instant, stutter-free tab revisits to ESP All Projects
let cachedDefaultExperience: { data: ExperienceApiResponse; timestamp: number } | null = null;
const EXP_CACHE_TTL_MS = 60_000;

function computeSelectableFieldNames(
  fields: EspFieldDef[],
  fieldCountsMap: Record<string, number>
): string[] {
  const counts = new Map<string, number>(Object.entries(fieldCountsMap));
  const hasCounts = counts.size > 0;
  const isNonZero = (name: string) => !hasCounts || (counts.get(name) || 0) > 0;
  const fieldByName = new Map(fields.map((f) => [f.name.toLowerCase(), f]));
  const assigned = new Set<string>();
  const names: string[] = [];
  for (const g of FIELD_GROUPS) {
    for (const fn of g.fieldNames) {
      const match = fieldByName.get(fn.toLowerCase());
      if (match) {
        assigned.add(match.name.toLowerCase());
        if (isNonZero(match.name)) names.push(match.name);
      }
    }
  }
  for (const f of fields) {
    if (
      !assigned.has(f.name.toLowerCase()) &&
      f.name &&
      f.name.toUpperCase() !== "NA" &&
      isNonZero(f.name)
    ) {
      names.push(f.name);
    }
  }
  return names;
}

interface FieldGroupDef {
  id: string;
  labelEn: string;
  labelFa: string;
  fieldNames: string[];
}

const FIELD_GROUPS: FieldGroupDef[] = [
  {
    id: "mass_transfer",
    labelEn: "Mass Transfer",
    labelFa: "انتقال جرم (Mass Transfer)",
    fieldNames: [
      "Tray",
      "Random Packing",
      "Structure Packing",
      "Pipe Distributor",
      "Deck Distributor",
      "Tangential Distributor",
      "Hardware",
      "Quenched Distributor Tray",
      "Packing Support",
    ],
  },
  {
    id: "separation",
    labelEn: "Separation",
    labelFa: "جداسازی (Separation)",
    fieldNames: [
      "Demister",
      "Vane Pack",
      "Vane Inlet",
      "Coalescer",
      "Defoamer",
      "Sand Jet",
      "Cyclone",
    ],
  },
  {
    id: "reactor",
    labelEn: "Reactor",
    labelFa: "راکتور (Reactor)",
    fieldNames: [
      "Support Grid",
      "Feed Diffuser",
      "Floating Grid",
      "Center Pipe",
      "Outlet Collector",
      "Reactor Inlet Pipe (Cover PL)",
      "Sampling Catalyst",
    ],
  },
  {
    id: "filtration",
    labelEn: "Filtration",
    labelFa: "فیلتراسیون (Filtration)",
    fieldNames: [
      "Cartridge Filter",
      "Basket Filter",
      "Filter Package",
      "Strainer",
      "Resin Trap",
      "Candle Filter",
      "Bag Filter",
      "Media Filter",
      "Coalescer Filter",
    ],
  },
  {
    id: "miscellaneous",
    labelEn: "Miscellaneous",
    labelFa: "سایر تجهیزات (Miscellaneous)",
    fieldNames: [
      "Static Mixer",
      "Burner",
      "Pre-Heater Package",
      "Silencer",
      "Scallop",
      "Outer Basket",
      "Spray Nozzle",
      "Double Pipe Exchanger",
      "Vessle Body",
      "Exchanger/Intercooler",
      "Regenerator",
      "Boiler/Reboiler",
      "Expander Ring",
      "Package",
      "Raw Material",
    ],
  },
];

// Essential columns chosen to fit cleanly without horizontal scroll on desktop
const ESSENTIAL_COLUMN_KEYS = [
  "ESP_Job_No",
  "Quotation_No",
  "Tag_No",
  "Orientation",
  "Service",
  "End_User",
  "Plant",
  "Production",
  "Vessel_Diameter",
];

const COLUMN_WIDTH_MAP: Record<string, number> = {
  ESP_Job_No: 96,
  Quotation_No: 115,
  Draw_No: 135,
  Tag_No: 105,
  Orientation: 88,
  Service: 170,
  Client: 135,
  End_User: 155,
  Plant: 145,
  Activity_Field: 120,
  Production: 130,
  Vessel_Diameter: 110,
};

const DOC_REF_KEYS = [
  { labelEn: "Quotation", labelFa: "پیشنهاد فنی/مالی", nameKey: "Quotation_Ref_Name", pathKey: "Quotation_Ref" },
  { labelEn: "General Drawing", labelFa: "نقشه عمومی", nameKey: "General_Drawing_Ref_Name", pathKey: "General_Drawing_Ref" },
  { labelEn: "Main Drawing", labelFa: "نقشه اصلی", nameKey: "Main_Drawing_Ref_Name", pathKey: "Main_Drawing_Ref" },
  { labelEn: "Hydraulic Calc", labelFa: "محاسبات هیدرولیک", nameKey: "Hydraulic_Calc_Ref_Name", pathKey: "Hydraulic_Calc_Ref" },
  { labelEn: "Mechanical Calc", labelFa: "محاسبات مکانیکی", nameKey: "Mechanical_Cal_Ref_Name", pathKey: "Mechanical_Cal_Ref" },
];

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  if (parts.length <= 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          <mark
            key={idx}
            className="bg-amber-300/75 dark:bg-amber-500/40 text-foreground rounded-[3px] px-0.5 font-semibold"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

export function EspExperienceView() {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isInShell } = useProjectsShell();

  const sideNavItems = PROJECTS_SIDE_NAV_ITEMS;
  const {
    activeKey: displaySideTab,
    isNavigating,
    handleLinkClick,
  } = useModuleRouteTransition<ProjectNavKey>("all");

  const initialCache = cachedDefaultExperience?.data ?? null;
  const [loading, setLoading] = useState(() => !initialCache);
  const [loadingMore, setLoadingMore] = useState(false);
  const [fields, setFields] = useState<EspFieldDef[]>(() => initialCache?.fields ?? []);
  const [headers, setHeaders] = useState<string[]>(() => initialCache?.headers ?? []);
  const [fieldCountsMap, setFieldCountsMap] = useState<Record<string, number>>(
    () => initialCache?.fieldCounts ?? {}
  );
  const [uniqueOrientations, setUniqueOrientations] = useState<string[]>(
    () => initialCache?.uniqueOrientations ?? []
  );
  const [uniqueProductions, setUniqueProductions] = useState<string[]>(
    () => initialCache?.uniqueProductions ?? []
  );
  const [projects, setProjects] = useState<EspProjectRecord[]>(() => initialCache?.projects ?? []);
  const [totalCount, setTotalCount] = useState(() => initialCache?.totalCount ?? 0);
  const [filteredCount, setFilteredCount] = useState(() => initialCache?.filteredCount ?? 0);
  const [hasMore, setHasMore] = useState(() => Boolean(initialCache?.hasMore));

  // Field Activity selection & single-open accordion state
  const [selectedFields, setSelectedFields] = useState<Set<string>>(() => {
    if (!initialCache?.fields?.length) return new Set();
    return new Set(
      computeSelectableFieldNames(initialCache.fields, initialCache.fieldCounts ?? {})
    );
  });
  const didInitAllFieldsRef = useRef(Boolean(initialCache?.fields?.length));
  const hasLoadedMetaRef = useRef(Boolean(initialCache?.fields?.length));
  const [openGroupId, setOpenGroupId] = useState<string | null>("mass_transfer");

  // Vessel Diameter / Tolerance filter
  const [diameterTarget, setDiameterTarget] = useState("");
  const [diameterTolerance, setDiameterTolerance] = useState("");

  // Column view mode: "essential" avoids horizontal scroll; "field" uses TBL_ESP_Fields Column_No
  const [columnMode, setColumnMode] = useState<"essential" | "field">("essential");

  // Selection & Modals
  const [selectedRows, setSelectedRows] = useState<EspProjectRecord[]>([]);
  const [detailRow, setDetailRow] = useState<EspProjectRecord | null>(null);
  const [detailTab, setDetailTab] = useState<string>("overview");
  const [endUserLogoUrl, setEndUserLogoUrl] = useState<string | null>(null);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const [sendModalOpen, setSendModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setDetailTab("overview");
    setEndUserLogoUrl(null);
    setLogoLoadError(false);
    if (!detailRow) return;

    resolveEndUserLogo(detailRow.End_User, detailRow.Plant).then((url) => {
      if (active) setEndUserLogoUrl(url);
    });

    return () => {
      active = false;
    };
  }, [detailRow]);
  const [searchQuery, setSearchQuery] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  // Filter loaded rows immediately across all 96 fields while server fetch runs
  const allFieldsGlobalFilterFn = useCallback<FilterFn<EspProjectRecord>>(
    (row, _columnId, filterValue) => {
      const q = String(filterValue || "").trim();
      if (!q) return true;
      const values = Object.values(row.original)
        .filter((v) => v !== null && v !== undefined)
        .map((v) => String(v));
      return smartMatchesStrings(q, values, { enableFuzzy: false });
    },
    []
  );

  // Count projects per Production field (precomputed on server across all 5,705 rows)
  const fieldCounts = useMemo(() => {
    return new Map<string, number>(Object.entries(fieldCountsMap));
  }, [fieldCountsMap]);

  // Group fields into tree sections + any ungrouped fields (hide 0-count fields)
  const groupedTree = useMemo(() => {
    const hasCounts = fieldCounts.size > 0;
    const isNonZero = (name: string) => !hasCounts || (fieldCounts.get(name) || 0) > 0;

    const fieldByName = new Map(fields.map((f) => [f.name.toLowerCase(), f]));
    const assigned = new Set<string>();
    const groups = FIELD_GROUPS.map((g) => {
      const items: EspFieldDef[] = [];
      for (const fn of g.fieldNames) {
        const match = fieldByName.get(fn.toLowerCase());
        if (match && isNonZero(match.name)) {
          items.push(match);
          assigned.add(match.name.toLowerCase());
        } else if (match) {
          assigned.add(match.name.toLowerCase());
        }
      }
      return { ...g, items };
    }).filter((g) => g.items.length > 0);

    const remaining = fields.filter(
      (f) =>
        !assigned.has(f.name.toLowerCase()) &&
        f.name &&
        f.name.toUpperCase() !== "NA" &&
        isNonZero(f.name)
    );
    if (remaining.length > 0) {
      groups.push({
        id: "other",
        labelEn: "Other Fields",
        labelFa: "سایر حوزه‌ها",
        fieldNames: remaining.map((r) => r.name),
        items: remaining,
      });
    }
    return groups;
  }, [fields, fieldCounts]);

  const allSelectableFieldNames = useMemo(
    () => groupedTree.flatMap((g) => g.items.map((it) => it.name)),
    [groupedTree]
  );

  // Check all Field Activity items by default when metadata first loads ("All" = all checked)
  useEffect(() => {
    if (!didInitAllFieldsRef.current && allSelectableFieldNames.length > 0) {
      didInitAllFieldsRef.current = true;
      setSelectedFields(new Set(allSelectableFieldNames));
    }
  }, [allSelectableFieldNames]);

  const isAllFieldsChecked =
    allSelectableFieldNames.length > 0 &&
    allSelectableFieldNames.every((name) => selectedFields.has(name));
  const isSomeFieldsChecked = selectedFields.size > 0 && !isAllFieldsChecked;

  const filterKey = useMemo(() => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedFields.size > 0 && !isAllFieldsChecked) {
      params.set("fields", Array.from(selectedFields).join(","));
    }
    if (diameterTarget.trim()) params.set("diameter", diameterTarget.trim());
    if (diameterTolerance.trim()) params.set("tol", diameterTolerance.trim());
    if (columnFilters.length > 0) params.set("colFilters", JSON.stringify(columnFilters));
    return params.toString();
  }, [searchQuery, selectedFields, isAllFieldsChecked, diameterTarget, diameterTolerance, columnFilters]);

  const buildQueryParams = useCallback(
    (offset: number, limit: number, includeMeta: boolean) => {
      const params = new URLSearchParams(filterKey);
      params.set("offset", String(offset));
      params.set("limit", String(limit));
      params.set("meta", includeMeta ? "1" : "0");
      return params.toString();
    },
    [filterKey]
  );

  // Server-side search, filter & initial 200-row pagination (single-flight, zero redundant re-fetches)
  const prevFilterKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const isInitialRun = prevFilterKeyRef.current === null;
    prevFilterKeyRef.current = filterKey;

    if (
      filterKey === "" &&
      cachedDefaultExperience &&
      Date.now() - cachedDefaultExperience.timestamp < EXP_CACHE_TTL_MS &&
      hasLoadedMetaRef.current
    ) {
      if (isInitialRun) {
        return;
      }
      const d = cachedDefaultExperience.data;
      setProjects(d.projects || []);
      setTotalCount(d.totalCount ?? 0);
      setFilteredCount(d.filteredCount ?? 0);
      setHasMore(Boolean(d.hasMore));
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const needMeta = !hasLoadedMetaRef.current;
    if (!isInitialRun || !cachedDefaultExperience) {
      setLoading(true);
    }

    const delayMs = isInitialRun ? 0 : 120;
    const timer = setTimeout(() => {
      const query = new URLSearchParams(filterKey);
      query.set("offset", "0");
      query.set("limit", "200");
      query.set("meta", needMeta ? "1" : "0");

      fetch(`/api/projects/all-projects?${query.toString()}`, {
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Load failed"))))
        .then((d: ExperienceApiResponse) => {
          if (d.fields) {
            hasLoadedMetaRef.current = true;
            setFields(d.fields);
          }
          if (d.headers) setHeaders(d.headers);
          if (d.fieldCounts) setFieldCountsMap(d.fieldCounts);
          if (d.uniqueOrientations) setUniqueOrientations(d.uniqueOrientations);
          if (d.uniqueProductions) setUniqueProductions(d.uniqueProductions);
          setProjects(d.projects || []);
          setTotalCount(d.totalCount ?? 0);
          setFilteredCount(d.filteredCount ?? 0);
          setHasMore(Boolean(d.hasMore));
          if (filterKey === "" && (d.fields || cachedDefaultExperience?.data.fields)) {
            cachedDefaultExperience = {
              data: {
                ...d,
                fields: d.fields ?? cachedDefaultExperience?.data.fields,
                headers: d.headers ?? cachedDefaultExperience?.data.headers,
                fieldCounts: d.fieldCounts ?? cachedDefaultExperience?.data.fieldCounts,
                uniqueOrientations:
                  d.uniqueOrientations ?? cachedDefaultExperience?.data.uniqueOrientations,
                uniqueProductions:
                  d.uniqueProductions ?? cachedDefaultExperience?.data.uniqueProductions,
              },
              timestamp: Date.now(),
            };
          }
        })
        .catch((err) => {
          if (err?.name === "AbortError") return;
          toast.error(
            isRtl
              ? "خطا در بارگذاری اطلاعات سوابق پروژه"
              : "Failed to load ESP All Projects data"
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, delayMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filterKey, isRtl]);

  const handleLoadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    fetch(`/api/projects/all-projects?${buildQueryParams(projects.length, 200, false)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Load failed"))))
      .then((d: ExperienceApiResponse) => {
        setProjects((prev) => [...prev, ...(d.projects || [])]);
        setFilteredCount(d.filteredCount ?? 0);
        setHasMore(Boolean(d.hasMore));
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [loadingMore, hasMore, buildQueryParams, projects.length]);

  const toggleField = useCallback((name: string) => {
    setSelectedFields((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }, []);

  const toggleGroup = useCallback((items: EspFieldDef[]) => {
    setSelectedFields((prev) => {
      const next = new Set(prev);
      const allSelected = items.every((it) => next.has(it.name));
      for (const it of items) {
        if (allSelected) next.delete(it.name);
        else next.add(it.name);
      }
      return next;
    });
  }, []);

  const filteredProjects = projects;

  // Active columns based on Essential mode vs TBL_ESP_Fields Column_No mapping
  const activeColumnKeys = useMemo(() => {
    if (columnMode === "essential" || headers.length === 0) {
      return ESSENTIAL_COLUMN_KEYS;
    }
    if (selectedFields.size === 0) {
      return ESSENTIAL_COLUMN_KEYS;
    }
    const colIndexSet = new Set<number>();
    for (const f of fields) {
      if (selectedFields.has(f.name)) {
        for (const cNo of f.columnNos) colIndexSet.add(cNo);
      }
    }
    if (colIndexSet.size === 0) return ESSENTIAL_COLUMN_KEYS;
    const keys: string[] = [];
    for (const idx of Array.from(colIndexSet).sort((a, b) => a - b)) {
      const key = headers[idx];
      if (key && key !== "ID") keys.push(key);
    }
    return keys.length > 0 ? keys : ESSENTIAL_COLUMN_KEYS;
  }, [columnMode, headers, fields, selectedFields]);

  const columns = useMemo<ColumnDef<EspProjectRecord, unknown>[]>(() => {
    return activeColumnKeys.map((key) => {
      const isPinned = key === "ESP_Job_No";
      const isSelectFilter = key === "Orientation" || key === "Production";
      const isNumeric = key === "Vessel_Diameter" || key === "ID";

      return {
        accessorKey: key,
        header: key.replace(/_/g, " "),
        size: key === "ESP_Job_No" && searchQuery.trim() ? 195 : COLUMN_WIDTH_MAP[key] ?? 135,
        minSize: 75,
        meta: {
          pinned: isPinned ? "start" : undefined,
          filterVariant: isSelectFilter ? "select" : isNumeric ? "number" : "text",
          filterOptions:
            key === "Orientation"
              ? uniqueOrientations
              : key === "Production"
              ? uniqueProductions
              : undefined,
          align: isNumeric ? "center" : "start",
        } satisfies DataGridColumnMeta,
        cell: ({ getValue, row, table }) => {
          const val = getValue();
          if (val === null || val === undefined || val === "") {
            return <span className="text-muted-foreground/40">—</span>;
          }
          const q = String(table.getState().globalFilter || "").trim();
          if (key === "ESP_Job_No") {
            let hiddenBadge: React.ReactNode = null;
            if (q) {
              const qLower = q.toLowerCase();
              const visibleSet = new Set(activeColumnKeys);
              const hasVisibleMatch = activeColumnKeys.some((colKey) => {
                const cv = row.original[colKey];
                return cv !== null && cv !== undefined && String(cv).toLowerCase().includes(qLower);
              });
              const hiddenMatches = Object.entries(row.original)
                .filter(
                  ([k, v]) =>
                    k !== "ID" &&
                    !visibleSet.has(k) &&
                    !k.endsWith("_Ref") &&
                    v !== null &&
                    v !== undefined &&
                    String(v).toLowerCase().includes(qLower)
                )
                .map(([k, v]) => ({ label: k.replace(/_/g, " "), value: String(v) }));

              if (!hasVisibleMatch && hiddenMatches.length > 0) {
                const tooltipText = hiddenMatches
                  .map((m) => `${m.label}: ${m.value}`)
                  .join(" | ");
                hiddenBadge = (
                  <span
                    title={
                      isRtl
                        ? `یافت‌شده در ستون مخفی: ${tooltipText}`
                        : `Found in hidden column: ${tooltipText}`
                    }
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[9.5px] font-medium whitespace-nowrap shrink-0"
                  >
                    {hiddenMatches[0].label}
                    {hiddenMatches.length > 1 ? ` +${hiddenMatches.length - 1}` : ""}
                  </span>
                );
              }
            }
            return (
              <div className="flex items-center gap-1 min-w-0">
                <span className="font-mono font-bold text-primary shrink-0">
                  <HighlightText text={String(val)} query={q} />
                </span>
                {hiddenBadge}
              </div>
            );
          }
          if (key === "Orientation") {
            const textVal = String(val).trim();
            if (!textVal || textVal === "--" || textVal === "-") {
              return <span className="text-muted-foreground/60">--</span>;
            }
            return (
              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded-md border text-[10.5px] font-semibold whitespace-nowrap",
                  getOrientationBadgeClass(textVal)
                )}
              >
                <HighlightText text={textVal} query={q} />
              </span>
            );
          }
          if (key === "Production") {
            const textVal = String(val).trim();
            if (!textVal || textVal === "--" || textVal === "-") {
              return <span className="text-muted-foreground/60">--</span>;
            }
            return (
              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded-md border text-[10.5px] font-semibold whitespace-nowrap",
                  getProductionBadgeClass(textVal)
                )}
              >
                <HighlightText text={textVal} query={q} />
              </span>
            );
          }
          return <HighlightText text={String(val)} query={q} />;
        },
      };
    });
  }, [activeColumnKeys, uniqueOrientations, uniqueProductions, searchQuery, isRtl]);

  const handleExportCsv = useCallback(async () => {
    let target = selectedRows;
    if (target.length === 0) {
      if (hasMore) {
        try {
          const res = await fetch(`/api/projects/all-projects?${buildQueryParams(0, 10000, false)}`);
          if (res.ok) {
            const d = (await res.json()) as ExperienceApiResponse;
            target = d.projects || [];
          }
        } catch {
          target = filteredProjects;
        }
      } else {
        target = filteredProjects;
      }
    }
    if (target.length === 0) {
      toast.error(isRtl ? "رکوردی برای خروجی وجود ندارد" : "No records to export");
      return;
    }
    const keys = activeColumnKeys;
    const escapeCsv = (v: unknown) => {
      const s = v === null || v === undefined ? "" : String(v);
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [
      keys.map(escapeCsv).join(","),
      ...target.map((row) => keys.map((k) => escapeCsv(row[k])).join(",")),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ESP_All_Projects_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      isRtl
        ? `${target.length.toLocaleString("fa-IR")} ردیف با موفقیت دانلود شد`
        : `Exported ${target.length.toLocaleString()} records`
    );
  }, [selectedRows, filteredProjects, hasMore, buildQueryParams, activeColumnKeys, isRtl]);

  const handleCopySummary = useCallback(() => {
    const target = selectedRows.length > 0 ? selectedRows : filteredProjects.slice(0, 50);
    const text = target
      .map(
        (r) =>
          `${r.ESP_Job_No || "-"} | ${r.Tag_No || "-"} | ${r.Production || "-"} | ${r.Service || "-"} | ${r.End_User || "-"} | D=${r.Vessel_Diameter || "-"}mm`
      )
      .join("\n");
    navigator.clipboard.writeText(text);
    toast.success(isRtl ? "لیست سوابق در کلیپ‌بورد کپی شد" : "Experience list copied to clipboard");
  }, [selectedRows, filteredProjects, isRtl]);

  const experienceWorkspace = (
    <div className="flex flex-col flex-1 min-h-0 w-full max-w-[1680px] mx-auto px-3 sm:px-4 py-2.5 gap-2.5 lg:h-[calc(100dvh-var(--header-height)-var(--footer-height)-0.5rem)] lg:max-h-[calc(100dvh-var(--header-height)-var(--footer-height)-0.5rem)] lg:overflow-hidden animate-in fade-in duration-150">
      {/* Compact Top Heading */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-card/85 border border-border/60 shadow-2xs shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-8 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
            <Database className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm sm:text-base font-bold text-foreground truncate">
                {isRtl ? "همه پروژه‌های شرکت" : "ESP All Projects"}
              </h1>
              <Badge variant="outline" className="text-[10px] h-5 px-2 font-semibold tabular-nums">
                {isRtl
                  ? `${filteredCount.toLocaleString("fa-IR")} از ${totalCount.toLocaleString("fa-IR")} پروژه`
                  : `${filteredCount.toLocaleString()} / ${totalCount.toLocaleString()} Projects`}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Mode Switch: Essential (No Horizontal Scroll) vs Field Columns */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-muted/60 border border-border/50">
            <Button
              type="button"
              size="xs"
              variant={columnMode === "essential" ? "default" : "ghost"}
              onClick={() => setColumnMode("essential")}
              className="h-7 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer"
            >
              {isRtl ? "نمای بدون اسکرول افقی" : "No-Scroll View"}
            </Button>
            <Button
              type="button"
              size="xs"
              variant={columnMode === "field" ? "default" : "ghost"}
              onClick={() => setColumnMode("field")}
              className="h-7 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer"
            >
              {isRtl ? "ستون‌های تخصصی فعالیت" : "Field Columns"}
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleExportCsv}
            className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Download className="size-3.5 text-primary" />
            <span>{isRtl ? "دریافت لیست سوابق" : "Take Experience List"}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => setSendModalOpen(true)}
            className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Send className="size-3.5" />
            <span>{isRtl ? "ارسال لیست سوابق" : "Send Experience List"}</span>
          </Button>
        </div>
      </div>

      {/* 2-Column Workspace: Left Field Activity Tree + Right Virtualized Project DataGrid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] gap-2.5 flex-1 min-h-0 lg:overflow-hidden">
        {/* Left Pane: Field Activity Tree */}
        <aside className="lg:col-span-3 xl:col-span-2 rounded-2xl border border-border/60 bg-card/85 shadow-2xs flex flex-col overflow-hidden min-h-0 h-full max-h-[420px] lg:max-h-none">
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-border/50 bg-muted/30">
              <div className="flex items-center gap-1.5">
                <CheckSquare className="size-3.5 text-primary" />
                <span className="text-xs font-bold text-foreground">
                  {isRtl ? "حوزه فعالیت (Field Activity)" : "Field Activity"}
                </span>
              </div>
              {selectedFields.size > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedFields(new Set())}
                  className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  {isRtl ? "پاک کردن" : "Clear"}
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5 custom-scrollbar">
              {/* All Fields Option */}
              <label
                className={cn(
                  "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors select-none",
                  isAllFieldsChecked
                    ? "bg-primary/10 border-primary/40 text-primary font-bold"
                    : "bg-background/60 border-border/40 text-foreground hover:bg-muted/50 font-semibold"
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Checkbox
                    checked={isAllFieldsChecked ? true : isSomeFieldsChecked ? "indeterminate" : false}
                    onCheckedChange={() =>
                      setSelectedFields(
                        isAllFieldsChecked ? new Set() : new Set(allSelectableFieldNames)
                      )
                    }
                    className="cursor-pointer"
                  />
                  <span className="truncate">{isRtl ? "همه فعالیت‌ها (All)" : "All Fields"}</span>
                </span>
                <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                  {isRtl ? totalCount.toLocaleString("fa-IR") : totalCount.toLocaleString()}
                </span>
              </label>

              {groupedTree.map((group) => {
                const isExpanded = openGroupId === group.id;
                const selectedInGroup = group.items.filter((it) => selectedFields.has(it.name)).length;
                const allSelected = selectedInGroup === group.items.length && group.items.length > 0;
                const hasCollapsedSelection = !isExpanded && selectedInGroup > 0;

                return (
                  <div
                    key={group.id}
                    className={cn(
                      "rounded-xl border transition-all duration-200 overflow-hidden",
                      hasCollapsedSelection
                        ? "border-primary/50 bg-primary/[0.06] ring-1 ring-primary/20"
                        : isExpanded
                        ? "border-border/60 bg-background/80 shadow-2xs"
                        : "border-border/40 bg-background/60"
                    )}
                  >
                    <div
                      className={cn(
                        "flex items-center justify-between px-2 py-1.5 transition-colors",
                        hasCollapsedSelection ? "bg-primary/10" : "bg-muted/30"
                      )}
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <Checkbox
                          checked={allSelected ? true : selectedInGroup > 0 ? "indeterminate" : false}
                          onCheckedChange={() => toggleGroup(group.items)}
                          className="cursor-pointer shrink-0"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setOpenGroupId((prev) => (prev === group.id ? null : group.id))
                          }
                          className="flex items-center gap-1.5 text-xs font-bold text-foreground truncate cursor-pointer flex-1 text-start py-0.5"
                        >
                          <ChevronDown
                            className={cn(
                              "size-3.5 text-muted-foreground shrink-0 transition-transform duration-200",
                              !isExpanded && "-rotate-90 rtl:rotate-90"
                            )}
                          />
                          <span
                            className={cn(
                              "truncate",
                              hasCollapsedSelection && "text-primary"
                            )}
                          >
                            {isRtl ? group.labelFa : group.labelEn}
                          </span>
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasCollapsedSelection && (
                          <span
                            className="size-2 rounded-full bg-primary animate-pulse shrink-0"
                            title={isRtl ? "دارای زیرمجموعه انتخاب‌شده" : "Has active selections"}
                          />
                        )}
                        {selectedInGroup > 0 && (
                          <Badge
                            variant={hasCollapsedSelection ? "default" : "secondary"}
                            className="text-[9.5px] h-4 px-1.5 tabular-nums"
                          >
                            {selectedInGroup}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div
                      className={cn(
                        "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
                        isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="p-1.5 space-y-0.5">
                          {group.items.map((item) => {
                            const checked = selectedFields.has(item.name);
                            const count = fieldCounts.get(item.name) || 0;
                            return (
                              <label
                                key={item.id}
                                className={cn(
                                  "flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-[11px] cursor-pointer transition-colors select-none",
                                  checked
                                    ? "bg-primary/10 text-primary font-semibold"
                                    : "text-foreground/90 hover:bg-muted/50"
                                )}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={() => toggleField(item.name)}
                                    className="cursor-pointer"
                                  />
                                  <span className="truncate">{item.name}</span>
                                </span>
                                <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                                  {count}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Pane: Project List DataGrid */}
          <section className="lg:col-span-9 xl:col-span-10 min-w-0 min-h-0 h-full flex flex-col">
            <DataGrid
              data={filteredProjects}
              columns={columns}
              height="100%"
              fitWidth={columnMode === "essential"}
              className="flex-1 min-h-[420px] lg:min-h-0"
              dir={isRtl ? "rtl" : "ltr"}
              loading={loading}
              globalFilterFn={allFieldsGlobalFilterFn}
              onGlobalFilterChange={setSearchQuery}
              onColumnFiltersChange={setColumnFilters}
              onEndReached={handleLoadMore}
              onRowClick={(row) => setDetailRow(row)}
              onSelectionChange={setSelectedRows}
              getRowId={(row, idx) => String(row.ID ?? idx)}
              toolbarProps={{
                searchPlaceholder: isRtl
                  ? "جستجو در شماره پروژه، تگ، مشتری، سرویس..."
                  : "Search Job No, Tag No, Service, Client...",
                alwaysShowReset: true,
                hasExternalActiveFilters: Boolean(
                  diameterTarget.trim() ||
                    diameterTolerance.trim() ||
                    (!isAllFieldsChecked && allSelectableFieldNames.length > 0)
                ),
                onResetFilters: () => {
                  setDiameterTarget("");
                  setDiameterTolerance("");
                  setSelectedFields(new Set(allSelectableFieldNames));
                },
                bulkActions: (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={handleExportCsv}
                      className="h-7 px-2 rounded-lg text-[11px] font-semibold gap-1 cursor-pointer"
                    >
                      <Download className="size-3 text-primary" />
                      <span>{isRtl ? "خروجی اکسل" : "Export"}</span>
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={handleCopySummary}
                      className="h-7 px-2 rounded-lg text-[11px] font-semibold gap-1 cursor-pointer"
                    >
                      <Copy className="size-3" />
                      <span>{isRtl ? "کپی" : "Copy"}</span>
                    </Button>
                  </div>
                ),
                extraFilters: (
                  <div className="flex items-center gap-1.5 flex-nowrap whitespace-nowrap shrink-0">
                    <span className="text-[11px] font-medium text-muted-foreground inline-flex items-center gap-1 shrink-0">
                      <SlidersHorizontal className="size-3" />
                      {isRtl ? "قطر مخزن ± تلورانس (mm):" : "Vessel Diameter ± Tol (mm):"}
                    </span>
                    <Input
                      type="number"
                      value={diameterTarget}
                      onChange={(e) => setDiameterTarget(e.target.value)}
                      placeholder="5000"
                      className="h-8 w-24 text-xs rounded-lg bg-background"
                    />
                    <span className="text-xs text-muted-foreground shrink-0">±</span>
                    <Input
                      type="number"
                      value={diameterTolerance}
                      onChange={(e) => setDiameterTolerance(e.target.value)}
                      placeholder="5000"
                      className="h-8 w-24 text-xs rounded-lg bg-background"
                    />
                  </div>
                ),
              }}
            />
          </section>
      </div>
    </div>
  );

  const experienceModals = (
    <>
      {/* Row Click Modal: Full Project Technical Dossier */}
      <Dialog open={Boolean(detailRow)} onOpenChange={(o) => !o && setDetailRow(null)}>
        <DialogContent
          dir={isRtl ? "rtl" : "ltr"}
          className="w-[95vw] max-w-4xl sm:max-w-4xl p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden"
        >
          {detailRow && (() => {
            const OVERVIEW_KEYS = new Set([
              "ESP_Job_No",
              "Quotation_No",
              "Draw_No",
              "Tag_No",
              "Orientation",
              "Service",
              "Client",
              "End_User",
              "Plant",
              "Activity_Field",
              "Production",
            ]);
            const isValidVal = (v: unknown) =>
              v !== null && v !== undefined && String(v).trim() !== "" && String(v).trim() !== "--";

            const overviewEntries = Array.from(OVERVIEW_KEYS)
              .filter((k) => isValidVal(detailRow[k]))
              .map((k) => [k, detailRow[k]] as [string, unknown]);

            const techSpecEntries = Object.entries(detailRow).filter(
              ([k, v]) =>
                isValidVal(v) &&
                !OVERVIEW_KEYS.has(k) &&
                k !== "Remark" &&
                !/^(id|.*_id)$/i.test(k) &&
                !k.endsWith("_Ref") &&
                !k.endsWith("_Ref_Name")
            );

            const docEntries = DOC_REF_KEYS.filter(
              (doc) => isValidVal(detailRow[doc.nameKey]) || isValidVal(detailRow[doc.pathKey])
            );

            const remarkText = isValidVal(detailRow.Remark) ? String(detailRow.Remark).trim() : "";
            const remarkBlocks = remarkText ? parseRemarkBlocks(remarkText) : [];

            const quickHighlights = [
              isValidVal(detailRow.Client) && {
                icon: Building2,
                label: isRtl ? "کارفرما" : "Client",
                value: String(detailRow.Client),
              },
              isValidVal(detailRow.Vessel_Diameter) && {
                icon: Ruler,
                label: isRtl ? "قطر تجهیز" : "Vessel Ø",
                value: `${String(detailRow.Vessel_Diameter)} mm`,
              },
              isValidVal(detailRow.Material) && {
                icon: Layers,
                label: isRtl ? "متریال" : "Material",
                value: String(detailRow.Material),
              },
              isValidVal(detailRow.Quotation_No) && {
                icon: ClipboardList,
                label: isRtl ? "شماره پیشنهاد" : "Quotation",
                value: String(detailRow.Quotation_No),
              },
            ].filter(Boolean) as Array<{ icon: React.ComponentType<{ className?: string; weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone" }>; label: string; value: string }>;

            return (
              <>
                <DialogHeader className="m-0 p-5 pb-4 border-b border-border/40 bg-gradient-to-b from-muted/35 to-muted/10">
                  <div className="flex items-center gap-4 pe-8">
                    {endUserLogoUrl && !logoLoadError ? (
                      <div
                        className="size-20 sm:size-24 rounded-2xl bg-white dark:bg-zinc-900 border border-border/80 p-2.5 flex items-center justify-center shrink-0 shadow-md ring-1 ring-black/5 dark:ring-white/10 overflow-hidden"
                        title={String(detailRow.End_User || detailRow.Plant || "")}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={endUserLogoUrl}
                          alt={String(detailRow.End_User || detailRow.Plant || "End User")}
                          className="max-h-full max-w-full object-contain select-none"
                          onError={() => setLogoLoadError(true)}
                        />
                      </div>
                    ) : (
                      <div className="size-12 sm:size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20 shadow-xs">
                        <FolderKanban className="size-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <DialogTitle className="text-base sm:text-lg font-bold text-foreground font-mono">
                          {String(detailRow.ESP_Job_No || "ESP Project")}
                        </DialogTitle>
                        {detailRow.Production && String(detailRow.Production).trim() !== "--" && (
                          <Badge
                            variant="outline"
                            className={cn("text-[11px] font-semibold", getProductionBadgeClass(String(detailRow.Production)))}
                          >
                            {String(detailRow.Production)}
                          </Badge>
                        )}
                        {detailRow.Orientation && String(detailRow.Orientation).trim() !== "--" && (
                          <Badge
                            variant="outline"
                            className={cn("text-[11px] font-semibold", getOrientationBadgeClass(String(detailRow.Orientation)))}
                          >
                            {String(detailRow.Orientation)}
                          </Badge>
                        )}
                        {detailRow.Tag_No && (
                          <Badge variant="outline" className="text-[11px] font-mono">
                            {String(detailRow.Tag_No)}
                          </Badge>
                        )}
                      </div>
                      <DialogDescription className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                        {[detailRow.Service, detailRow.End_User, detailRow.Plant]
                          .filter(Boolean)
                          .join(" • ")}
                      </DialogDescription>

                      {quickHighlights.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
                          {quickHighlights.map((item) => {
                            const Icon = item.icon;
                            return (
                              <div
                                key={item.label}
                                className="rounded-xl bg-background/80 border border-border/60 px-2.5 py-1.5 flex items-center gap-2 min-w-0"
                              >
                                <Icon className="size-3.5 text-primary shrink-0" />
                                <div className="min-w-0">
                                  <span className="text-[11px] font-normal text-muted-foreground block leading-tight">
                                    {item.label}
                                  </span>
                                  <span className="text-xs font-medium text-foreground truncate block mt-0.5">
                                    {item.value}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </DialogHeader>

                <Tabs value={detailTab} onValueChange={setDetailTab} className="w-full min-w-0 gap-0">
                  <div className="px-5 pt-2 bg-muted/10">
                    <TabsList>
                      <TabsTrigger value="overview">
                        <FolderKanban />
                        <span>{isRtl ? "اطلاعات کلی" : "Overview"}</span>
                      </TabsTrigger>
                      <TabsTrigger value="specs">
                        <Wrench />
                        <span>{isRtl ? "مشخصات فنی" : "Technical Specs"}</span>
                        <Badge variant="secondary" className={cn("text-[10px] px-1.5 py-0 h-4", isRtl && "fa-num")}>
                          {techSpecEntries.length}
                        </Badge>
                      </TabsTrigger>
                      <TabsTrigger value="doc">
                        <FileText />
                        <span>{isRtl ? "مستندات (Doc)" : "Doc"}</span>
                        {docEntries.length > 0 && (
                          <Badge variant="secondary" className={cn("text-[10px] px-1.5 py-0 h-4", isRtl && "fa-num")}>
                            {docEntries.length}
                          </Badge>
                        )}
                      </TabsTrigger>
                      <TabsTrigger value="remark">
                        <MessageSquareText />
                        <span>{isRtl ? "توضیحات (Remark)" : "Remark"}</span>
                        {remarkText && <span className="size-1.5 rounded-full bg-primary" />}
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <div className="p-5 h-[430px] max-h-[56vh] overflow-y-auto overflow-x-hidden custom-scrollbar min-w-0">
                    {/* Overview Tab */}
                    <TabsContent value="overview" className="mt-0 animate-in fade-in duration-150">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {overviewEntries.map(([k, v]) => (
                          <div
                            key={k}
                            className="group p-3 rounded-2xl bg-muted/20 border border-border/50 flex items-start justify-between gap-2 hover:border-primary/30 transition-colors"
                          >
                            <div className="min-w-0 flex-1 flex flex-col gap-1">
                              <span className="text-[11px] text-muted-foreground font-normal">
                                {k.replace(/_/g, " ")}
                              </span>
                              <span className="text-xs sm:text-[13px] font-medium text-foreground break-words">
                                <HighlightText text={String(v)} query={searchQuery} />
                              </span>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => {
                                navigator.clipboard?.writeText(String(v));
                                toast.success(isRtl ? `${k.replace(/_/g, " ")} کپی شد` : `${k.replace(/_/g, " ")} copied`);
                              }}
                              className="size-6 rounded-lg shrink-0 opacity-60 group-hover:opacity-100 hover:text-primary"
                              title={isRtl ? "کپی مقدار" : "Copy value"}
                            >
                              <Copy className="size-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    {/* Technical Specs Tab */}
                    <TabsContent value="specs" className="mt-0 animate-in fade-in duration-150">
                      {techSpecEntries.length === 0 ? (
                        <div className="h-full min-h-[280px] flex items-center justify-center text-xs text-muted-foreground">
                          {isRtl ? "مشخصات فنی تکمیلی برای این ردیف ثبت نشده است." : "No additional technical specifications recorded."}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {techSpecEntries.map(([k, v]) => (
                            <div
                              key={k}
                              className="group p-3 rounded-2xl bg-background border border-border/60 flex items-start justify-between gap-2 shadow-2xs hover:border-primary/35 transition-colors"
                            >
                              <div className="min-w-0 flex-1 flex flex-col gap-1">
                                <span className="text-[11px] text-muted-foreground font-normal">
                                  {k.replace(/_/g, " ")}
                                </span>
                                <span className="text-xs sm:text-[13px] font-medium text-foreground break-words">
                                  <HighlightText text={String(v)} query={searchQuery} />
                                </span>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => {
                                  navigator.clipboard?.writeText(String(v));
                                  toast.success(isRtl ? `${k.replace(/_/g, " ")} کپی شد` : `${k.replace(/_/g, " ")} copied`);
                                }}
                                className="size-6 rounded-lg shrink-0 opacity-60 group-hover:opacity-100 hover:text-primary"
                                title={isRtl ? "کپی مقدار" : "Copy value"}
                              >
                                <Copy className="size-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    {/* Doc Tab */}
                    <TabsContent value="doc" className="mt-0 animate-in fade-in duration-150">
                      {docEntries.length === 0 ? (
                        <div className="py-12 flex flex-col items-center justify-center gap-2 text-center rounded-2xl border border-dashed border-border/70 bg-muted/15 p-6">
                          <FileText className="size-8 text-muted-foreground/40" />
                          <p className="text-xs text-muted-foreground">
                            {isRtl ? "هیچ مستند یا نقشه مرجعی برای این پروژه ثبت نشده است." : "No engineering documents attached to this record."}
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {docEntries.map((doc) => {
                            const fileName = detailRow[doc.nameKey];
                            const filePath = detailRow[doc.pathKey];
                            const displayName = String(fileName || filePath || "");
                            const extMatch = displayName.match(/\.([a-zA-Z0-9]+)$/);
                            const ext = extMatch ? extMatch[1].toUpperCase() : "DOC";

                            return (
                              <div
                                key={doc.nameKey}
                                className="group rounded-2xl border border-border/60 bg-background hover:border-primary/40 hover:shadow-xs transition-all overflow-hidden flex flex-col"
                              >
                                <div className="px-3.5 py-2 bg-muted/25 border-b border-border/50 flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FileText className="size-3.5 text-primary shrink-0" />
                                    <span className="text-xs font-medium text-foreground truncate">
                                      {isRtl ? doc.labelFa : doc.labelEn}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <Badge
                                      variant="secondary"
                                      className="text-[10px] font-medium px-2 py-0 h-5 rounded-md bg-primary/10 text-primary border-0"
                                    >
                                      {ext}
                                    </Badge>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-xs"
                                      onClick={() => {
                                        navigator.clipboard?.writeText(String(filePath || fileName || ""));
                                        toast.success(isRtl ? "مسیر فایل کپی شد" : "Document reference copied");
                                      }}
                                      className="size-6 rounded-md text-muted-foreground hover:text-primary"
                                      title={isRtl ? "کپی مرجع فایل" : "Copy reference"}
                                    >
                                      <Copy className="size-3" />
                                    </Button>
                                  </div>
                                </div>
                                <div className="px-3.5 py-3 space-y-1 min-w-0 flex-1" dir="ltr">
                                  <p className="text-xs sm:text-[13px] font-medium text-foreground break-words [overflow-wrap:anywhere] leading-relaxed">
                                    {displayName}
                                  </p>
                                  {filePath && fileName && String(filePath) !== String(fileName) && (
                                    <p
                                      className="text-[11px] font-normal text-muted-foreground truncate"
                                      title={String(filePath)}
                                    >
                                      {String(filePath)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </TabsContent>

                    {/* Remark Tab */}
                    <TabsContent value="remark" className="mt-0 min-w-0 w-full animate-in fade-in duration-150">
                      {remarkBlocks.length === 0 ? (
                        <div className="h-full min-h-[280px] flex flex-col items-center justify-center gap-2 text-center rounded-2xl border border-dashed border-border/70 bg-muted/15 p-6">
                          <MessageSquareText className="size-8 text-muted-foreground/40" />
                          <p className="text-xs text-muted-foreground">
                            {isRtl ? "توضیحات یا یادداشتی برای این ردیف ثبت نشده است." : "No remarks recorded for this project."}
                          </p>
                        </div>
                      ) : (
                        <div className="relative min-w-0 w-full">
                          <div className="sticky top-0 z-20 flex justify-end pointer-events-none -mb-6">
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                navigator.clipboard?.writeText(remarkText);
                                toast.success(isRtl ? "متن توضیحات کپی شد" : "Remark copied");
                              }}
                              className="pointer-events-auto h-7 rounded-lg text-[11px] gap-1.5 bg-card/90 backdrop-blur-xs border-border/70 text-muted-foreground hover:text-primary shadow-xs"
                            >
                              <Copy className="size-3" />
                              <span>{isRtl ? "کپی متن" : "Copy"}</span>
                            </Button>
                          </div>

                          <div className="space-y-2.5 min-w-0 w-full px-3 sm:px-6 pt-1 pb-4 text-start" dir="ltr">
                            {remarkBlocks.map((block, idx) => {
                              if (block.type === "heading") {
                                return (
                                  <h4
                                    key={idx}
                                    className="text-xs sm:text-[13px] font-bold text-primary tracking-wide pt-3 first:pt-0 pb-1 border-b border-border/50 break-words [overflow-wrap:anywhere]"
                                  >
                                    <HighlightText text={block.text} query={searchQuery} />
                                  </h4>
                                );
                              }
                              if (block.type === "kv") {
                                return (
                                  <div
                                    key={idx}
                                    className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs sm:text-[13px] leading-6 min-w-0 break-words [overflow-wrap:anywhere]"
                                  >
                                    <span className="font-semibold text-muted-foreground shrink-0">
                                      {block.key}:
                                    </span>
                                    <span className="font-medium text-foreground break-words [overflow-wrap:anywhere]">
                                      <HighlightText text={block.value} query={searchQuery} />
                                    </span>
                                  </div>
                                );
                              }
                              if (block.type === "bullet") {
                                return (
                                  <div
                                    key={idx}
                                    className="flex items-start gap-2.5 ps-2 text-xs sm:text-[13px] leading-6 text-foreground/90 min-w-0"
                                  >
                                    <span className="size-1.5 rounded-full bg-primary/80 mt-2.5 shrink-0" />
                                    <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                                      <HighlightText text={block.text} query={searchQuery} />
                                    </span>
                                  </div>
                                );
                              }
                              return (
                                <p
                                  key={idx}
                                  className="text-xs sm:text-[13.5px] leading-7 text-foreground/90 break-words [overflow-wrap:anywhere]"
                                >
                                  <HighlightText text={block.text} query={searchQuery} />
                                </p>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </TabsContent>
                  </div>
                </Tabs>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Send Experience List Modal */}
      <Dialog open={sendModalOpen} onOpenChange={setSendModalOpen}>
        <DialogContent dir={isRtl ? "rtl" : "ltr"} className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="size-4 text-primary" />
              <span>{isRtl ? "ارسال لیست سوابق پروژه‌ها" : "Send Experience List"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isRtl
                ? `${(selectedRows.length > 0 ? selectedRows.length : filteredProjects.length).toLocaleString("fa-IR")} پروژه آماده اشتراک‌گذاری یا دریافت فایل اکسل است.`
                : `${(selectedRows.length > 0 ? selectedRows.length : filteredProjects.length).toLocaleString()} projects ready to export or copy.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopySummary}
              className="rounded-xl gap-1.5 cursor-pointer"
            >
              <Copy className="size-3.5" />
              <span>{isRtl ? "کپی خلاصه در کلیپ‌بورد" : "Copy Summary"}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                handleExportCsv();
                setSendModalOpen(false);
              }}
              className="rounded-xl gap-1.5 cursor-pointer"
            >
              <Download className="size-3.5" />
              <span>{isRtl ? "دانلود فایل Excel (CSV)" : "Download Excel (CSV)"}</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );

  if (isInShell) {
    return (
      <>
        {experienceWorkspace}
        {experienceModals}
      </>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-panel dark:bg-background font-sans w-full relative">
      <AppHeader
        tag="ESP Projects"
        onToggleMenu={() => setSidebarOpen((prev) => !prev)}
        isMenuOpen={sidebarOpen}
        logoHref="/"
      />

      <div className="flex flex-1 min-h-0 w-full relative">
        <ModuleMobileSidebarTrigger isOpen={sidebarOpen} onOpen={() => setSidebarOpen(true)} />
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={cn(
            "flex flex-col shrink-0 sticky top-[var(--header-height)] self-start max-h-[calc(100dvh-var(--header-height)-var(--footer-height))] bg-panel/95 max-md:backdrop-blur-xl md:bg-transparent z-30 transition-[width,transform,opacity] duration-150 ease-out overflow-y-auto overflow-x-hidden border-none py-6",
            "absolute md:sticky start-0 top-0 md:top-[var(--header-height)]",
            sidebarOpen
              ? "w-64 translate-x-0 opacity-100 shadow-xl md:shadow-none"
              : "max-md:-translate-x-full max-md:rtl:translate-x-full max-md:opacity-0 max-md:pointer-events-none md:translate-x-0 md:rtl:translate-x-0 md:opacity-100 md:pointer-events-auto w-[52px] sm:w-[64px]"
          )}
        >
          <TooltipProvider>
            <ModuleSidebarNav
              navKey="projects"
              activeKey={displaySideTab}
              isOpen={sidebarOpen}
            >
              <ModuleSidebarToggle isOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
              {sideNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = displaySideTab === item.id;
                const label = isRtl ? item.labelFa : item.labelEn;

                const btn = (
                  <Link
                    key={item.id}
                    href={item.href}
                    scroll={false}
                    data-sidebar-active={isActive ? "true" : undefined}
                    onMouseEnter={() => router.prefetch(item.href)}
                    onFocus={() => router.prefetch(item.href)}
                    onClick={(e) =>
                      handleLinkClick(
                        e,
                        item.id,
                        () => router.push(item.href, { scroll: false }),
                        () => {
                          if (typeof window !== "undefined" && window.innerWidth < 768) {
                            setSidebarOpen(false);
                          }
                        }
                      )
                    }
                    className={getModuleSidebarItemClass(sidebarOpen, isActive)}
                    aria-label={label}
                  >
                    <div className="size-[42px] shrink-0 flex items-center justify-center">
                      <Icon weight="duotone"
                        className={cn(
                          "size-5 shrink-0 transition-colors duration-150",
                          isActive ? "text-white" : "text-foreground/60 group-hover:text-foreground"
                        )}
                      />
                    </div>
                    <span
                      className={cn(
                        "inline-block text-sm whitespace-nowrap truncate overflow-hidden transition-[max-width,opacity,padding] duration-150 ease-out select-none",
                        isActive ? "font-semibold text-white" : "font-medium text-foreground/75 group-hover:text-foreground",
                        sidebarOpen
                          ? "opacity-100 max-w-[170px] pe-3 ps-1"
                          : "opacity-0 max-w-0 pe-0 ps-0 pointer-events-none"
                      )}
                    >
                      {label}
                    </span>
                  </Link>
                );

                if (!sidebarOpen) {
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>{btn}</TooltipTrigger>
                      <TooltipContent side={isRtl ? "left" : "right"} className="text-xs font-medium">
                        {label}
                      </TooltipContent>
                    </Tooltip>
                  );
                }
                return btn;
              })}
            </ModuleSidebarNav>
          </TooltipProvider>
        </aside>

        <main className="flex-1 min-w-0 min-h-[calc(100dvh-var(--header-height)-var(--footer-height))] w-full flex flex-col">
          {isNavigating ? (
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 flex-1">
              <ModuleContentSkeleton />
            </div>
          ) : (
            experienceWorkspace
          )}
        </main>
      </div>
      {experienceModals}
    </div>
  );
}
