"use client";

import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowsDownUp,
  Columns,
  Cube,
  FilePdf,
  Funnel,
  Image as ImageIcon,
  MagnifyingGlass,
  MagnifyingGlassPlus,
  Shapes,
  SquaresFour,
  Table as TableIcon,
  X,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WindingAssemblySchematic } from "./ProfileSchematicSvg";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export interface ToolAssetLink {
  name: string;
  url: string;
  ext: string;
}

export interface ToolModel3D {
  name: string;
  kind: "ou" | "tt";
  url: string;
  sizeKb: number;
  srcSizeKb: number;
}

export interface WindingToolRow {
  id: string;
  no: number;
  tool: string;
  tt: string | null;
  recommendedWire: string;
  rods: string;
  numberOfRods: number | null;
  diaExternal: number | null;
  diaInternal: number | null;
  heightOfWire: number | null;
  heightOfRod: number | null;
  pitchOfRods?: number | null;
  existing: string | null;
  qty: number | null;
  status: string;
  ttExisting: string | null;
  ttQty: number | null;
  ttStatus: string | null;
  machineNo?: number | string | null;
  remarks: string | null;
  toolDocs?: ToolAssetLink[];
  toolPhotos?: ToolAssetLink[];
  ttDocs?: ToolAssetLink[];
  ttPhotos?: ToolAssetLink[];
  models3d?: ToolModel3D[];
  blockPic?: ToolAssetLink | null;
}

type ColumnKey =
  | "tool"
  | "tt"
  | "no"
  | "wire"
  | "rods"
  | "noRods"
  | "od"
  | "id"
  | "wireH"
  | "rodH"
  | "pitch"
  | "files"
  | "existing"
  | "qty"
  | "status"
  | "ttExisting"
  | "ttQty"
  | "ttStatus"
  | "machine"
  | "remarks";

type SortKey =
  | "no"
  | "tool"
  | "tt"
  | "wire"
  | "rods"
  | "noRods"
  | "od"
  | "id"
  | "wireH"
  | "rodH"
  | "pitch"
  | "qty"
  | "ttQty"
  | "machine";

const DEFAULT_VISIBLE: Record<ColumnKey, boolean> = {
  tool: true,
  tt: true,
  no: true,
  wire: true,
  rods: true,
  noRods: true,
  od: true,
  id: true,
  wireH: true,
  rodH: true,
  pitch: true,
  files: true,
  existing: true,
  qty: true,
  status: true,
  ttExisting: true,
  ttQty: true,
  ttStatus: true,
  machine: true,
  remarks: true,
};

function getStatusBadgeClass(status: string): string {
  const s = (status || "").toLowerCase();
  if (s === "ok") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }
  if (s.includes("repair")) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
  }
  if (s.includes("not")) {
    return "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300";
  }
  return "border-border bg-muted text-muted-foreground";
}

function getRowTintClass(status: string): string {
  const s = (status || "").toLowerCase();
  if (s === "ok") {
    return "bg-emerald-50/45 hover:bg-emerald-50/90 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/35";
  }
  if (s.includes("repair")) {
    return "bg-amber-50/55 hover:bg-amber-50/95 dark:bg-amber-950/20 dark:hover:bg-amber-950/35";
  }
  if (s.includes("not")) {
    return "bg-rose-50/45 hover:bg-rose-50/90 dark:bg-rose-950/20 dark:hover:bg-rose-950/35";
  }
  return "bg-card hover:bg-muted/40";
}

function getFrozenCellBgClass(status: string): string {
  const s = (status || "").toLowerCase();
  if (s === "ok") {
    return "bg-[#f3fbf7] group-hover:bg-[#e7f7ef] dark:bg-[#0d1f19] dark:group-hover:bg-[#122b23]";
  }
  if (s.includes("repair")) {
    return "bg-[#fffaf0] group-hover:bg-[#fdf2d9] dark:bg-[#211b0f] dark:group-hover:bg-[#2e2514]";
  }
  if (s.includes("not")) {
    return "bg-[#fef4f5] group-hover:bg-[#fde7e9] dark:bg-[#221215] dark:group-hover:bg-[#2f181c]";
  }
  return "bg-card group-hover:bg-muted/40";
}

function normalizeRefKey(raw: string): string {
  return (raw || "").toUpperCase().replace(/[ES]$/i, "").trim();
}

export interface WindingToolsTableProps {
  tools: WindingToolRow[];
  isFa: boolean;
  onSelectTool: (tool: WindingToolRow) => void;
  onOpenProfile: (e: React.MouseEvent, rawRef: string) => boolean;
  hasProfile: (rawRef: string) => boolean;
  getProfileRef: (rawRef: string) => string | undefined;
}

export function WindingToolsTable({
  tools,
  isFa,
  onSelectTool,
  onOpenProfile,
  hasProfile,
  getProfileRef,
}: WindingToolsTableProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState<number | null>(null);

  // Quick toggles & search
  const [search, setSearch] = useState("");
  const [only3d, setOnly3d] = useState(false);
  const [onlyPhotos, setOnlyPhotos] = useState(false);
  const [onlyDocs, setOnlyDocs] = useState(false);
  const [onlyOk, setOnlyOk] = useState(false);
  const [onlyTtOk, setOnlyTtOk] = useState(false);

  // Per-column popover filters
  const [toolFilter, setToolFilter] = useState("");
  const [ttFilter, setTtFilter] = useState("");
  const [wireFilter, setWireFilter] = useState<string[]>([]);
  const [rodFilter, setRodFilter] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [ttStatusFilter, setTtStatusFilter] = useState<string[]>([]);
  const [machineFilter, setMachineFilter] = useState<string[]>([]);
  const [existFilter, setExistFilter] = useState<string[]>([]);
  const [ttExistFilter, setTtExistFilter] = useState<string[]>([]);
  const [noRodsFilter, setNoRodsFilter] = useState("");
  const [odFilter, setOdFilter] = useState("");
  const [idFilter, setIdFilter] = useState("");
  const [wireHFilter, setWireHFilter] = useState("");
  const [rodHFilter, setRodHFilter] = useState("");
  const [pitchFilter, setPitchFilter] = useState("");
  const [remarkFilter, setRemarkFilter] = useState("");

  // Popover inner searches
  const [wireSearch, setWireSearch] = useState("");
  const [rodSearch, setRodSearch] = useState("");

  // Sorting, view mode & column visibility
  const [viewMode, setViewMode] = useState<"table" | "cards">("cards");
  const [sortKey, setSortKey] = useState<SortKey>("no");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [visibleCols, setVisibleCols] = useState<Record<ColumnKey, boolean>>(DEFAULT_VISIBLE);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const [isScrolledX, setIsScrolledX] = useState(false);

  useLayoutEffect(() => {
    const vp = scrollViewportRef.current;
    if (!vp) return;
    const onScroll = () => setIsScrolledX(Math.abs(vp.scrollLeft) > 2);
    onScroll();
    vp.addEventListener("scroll", onScroll, { passive: true });
    return () => vp.removeEventListener("scroll", onScroll);
  }, []);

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

  // Facets
  const buildFacet = (getter: (t: WindingToolRow) => string) => {
    const map = new Map<string, number>();
    for (const t of tools) {
      const k = getter(t).trim();
      if (!k) continue;
      map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
  };

  const wireOptions = useMemo(() => buildFacet((t) => t.recommendedWire || ""), [tools]);
  const rodOptions = useMemo(() => buildFacet((t) => t.rods || ""), [tools]);
  const statusOptions = useMemo(() => buildFacet((t) => t.status || ""), [tools]);
  const ttStatusOptions = useMemo(() => buildFacet((t) => t.ttStatus || ""), [tools]);
  const existOptions = useMemo(() => buildFacet((t) => t.existing || ""), [tools]);
  const ttExistOptions = useMemo(() => buildFacet((t) => t.ttExisting || ""), [tools]);
  const machineOptions = useMemo(
    () => buildFacet((t) => (t.machineNo != null ? `M${t.machineNo}` : "")),
    [tools]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tools.filter((t) => {
      if (only3d && !(t.models3d?.length)) return false;
      if (onlyPhotos && !((t.toolPhotos?.length || 0) + (t.ttPhotos?.length || 0))) return false;
      if (onlyDocs && !((t.toolDocs?.length || 0) + (t.ttDocs?.length || 0))) return false;
      if (onlyOk && (t.status || "").toLowerCase() !== "ok") return false;
      if (onlyTtOk && (t.ttStatus || "").toLowerCase() !== "ok") return false;

      if (toolFilter && !(t.tool || "").toLowerCase().includes(toolFilter.trim().toLowerCase())) return false;
      if (ttFilter && !(t.tt || "").toLowerCase().includes(ttFilter.trim().toLowerCase())) return false;
      if (wireFilter.length > 0 && !wireFilter.includes((t.recommendedWire || "").trim())) return false;
      if (rodFilter.length > 0 && !rodFilter.includes((t.rods || "").trim())) return false;
      if (statusFilter.length > 0 && !statusFilter.includes((t.status || "").trim())) return false;
      if (ttStatusFilter.length > 0 && !ttStatusFilter.includes((t.ttStatus || "").trim())) return false;
      if (existFilter.length > 0 && !existFilter.includes((t.existing || "").trim())) return false;
      if (ttExistFilter.length > 0 && !ttExistFilter.includes((t.ttExisting || "").trim())) return false;
      if (machineFilter.length > 0 && !machineFilter.includes(t.machineNo != null ? `M${t.machineNo}` : "")) return false;
      if (noRodsFilter && !String(t.numberOfRods ?? "").includes(noRodsFilter.trim())) return false;
      if (odFilter && !String(t.diaExternal ?? "").includes(odFilter.trim())) return false;
      if (idFilter && !String(t.diaInternal ?? "").includes(idFilter.trim())) return false;
      if (wireHFilter && !String(t.heightOfWire ?? "").includes(wireHFilter.trim())) return false;
      if (rodHFilter && !String(t.heightOfRod ?? "").includes(rodHFilter.trim())) return false;
      if (pitchFilter && !String(t.pitchOfRods ?? "").includes(pitchFilter.trim())) return false;
      if (remarkFilter && !(t.remarks || "").toLowerCase().includes(remarkFilter.trim().toLowerCase())) return false;

      if (!q) return true;
      return [
        t.tool,
        t.tt || "",
        t.recommendedWire,
        t.rods,
        String(t.diaExternal ?? ""),
        String(t.diaInternal ?? ""),
        t.remarks || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [
    tools,
    search,
    only3d,
    onlyPhotos,
    onlyDocs,
    onlyOk,
    onlyTtOk,
    toolFilter,
    ttFilter,
    wireFilter,
    rodFilter,
    statusFilter,
    ttStatusFilter,
    existFilter,
    ttExistFilter,
    machineFilter,
    noRodsFilter,
    odFilter,
    idFilter,
    wireHFilter,
    rodHFilter,
    pitchFilter,
    remarkFilter,
  ]);

  const sorted = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const cmpNum = (x: number | null | undefined, y: number | null | undefined) =>
        ((x ?? -Infinity) - (y ?? -Infinity)) * dir;
      switch (sortKey) {
        case "tool":
          return (a.tool || "").localeCompare(b.tool || "", undefined, { numeric: true }) * dir;
        case "tt":
          return (a.tt || "").localeCompare(b.tt || "", undefined, { numeric: true }) * dir;
        case "wire":
          return (a.recommendedWire || "").localeCompare(b.recommendedWire || "", undefined, { numeric: true }) * dir;
        case "rods":
          return (a.rods || "").localeCompare(b.rods || "", undefined, { numeric: true }) * dir;
        case "noRods":
          return cmpNum(a.numberOfRods, b.numberOfRods);
        case "od":
          return cmpNum(a.diaExternal, b.diaExternal);
        case "id":
          return cmpNum(a.diaInternal, b.diaInternal);
        case "wireH":
          return cmpNum(a.heightOfWire, b.heightOfWire);
        case "rodH":
          return cmpNum(a.heightOfRod, b.heightOfRod);
        case "pitch":
          return cmpNum(a.pitchOfRods, b.pitchOfRods);
        case "qty":
          return cmpNum(a.qty, b.qty);
        case "ttQty":
          return cmpNum(a.ttQty, b.ttQty);
        case "machine":
          return String(a.machineNo ?? "").localeCompare(String(b.machineNo ?? ""), undefined, { numeric: true }) * dir;
        case "no":
        default:
          return cmpNum(a.no, b.no);
      }
    });
  }, [filtered, sortKey, sortDir]);

  const hasFilters =
    Boolean(search.trim()) ||
    only3d ||
    onlyPhotos ||
    onlyDocs ||
    onlyOk ||
    onlyTtOk ||
    Boolean(toolFilter.trim()) ||
    Boolean(ttFilter.trim()) ||
    wireFilter.length > 0 ||
    rodFilter.length > 0 ||
    statusFilter.length > 0 ||
    ttStatusFilter.length > 0 ||
    existFilter.length > 0 ||
    ttExistFilter.length > 0 ||
    machineFilter.length > 0 ||
    Boolean(noRodsFilter.trim()) ||
    Boolean(odFilter.trim()) ||
    Boolean(idFilter.trim()) ||
    Boolean(wireHFilter.trim()) ||
    Boolean(rodHFilter.trim()) ||
    Boolean(pitchFilter.trim()) ||
    Boolean(remarkFilter.trim());

  const resetAll = () => {
    setSearch("");
    setOnly3d(false);
    setOnlyPhotos(false);
    setOnlyDocs(false);
    setOnlyOk(false);
    setOnlyTtOk(false);
    setToolFilter("");
    setTtFilter("");
    setWireFilter([]);
    setRodFilter([]);
    setStatusFilter([]);
    setTtStatusFilter([]);
    setExistFilter([]);
    setTtExistFilter([]);
    setMachineFilter([]);
    setNoRodsFilter("");
    setOdFilter("");
    setIdFilter("");
    setWireHFilter("");
    setRodHFilter("");
    setPitchFilter("");
    setRemarkFilter("");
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

  const toggleArr = (arr: string[], val: string, setter: (next: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const renderTextFilter = (
    label: string,
    value: string,
    onChange: (v: string) => void
  ) => (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "rounded p-1 transition-colors hover:bg-background/80 cursor-pointer",
            value.trim() ? "bg-primary/15 text-primary" : "text-muted-foreground/70"
          )}
          title={isFa ? `فیلتر ${label}` : `Filter ${label}`}
        >
          <Funnel className="size-3" weight={value.trim() ? "fill" : "regular"} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-52 space-y-2 p-2.5" dir={isFa ? "rtl" : "ltr"}>
        <div className="text-[11px] font-semibold text-foreground">{label}</div>
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={isFa ? "جستجو..." : "Filter..."}
          className="h-7 text-xs"
          autoFocus
        />
        {value.trim() && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => onChange("")}
            className="h-6 w-full text-[11px]"
          >
            {isFa ? "پاکسازی" : "Clear"}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );

  const renderMultiFilter = (
    label: string,
    options: [string, number][],
    selected: string[],
    setSelected: (next: string[]) => void,
    searchVal?: string,
    setSearchVal?: (v: string) => void
  ) => (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "rounded p-1 transition-colors hover:bg-background/80 cursor-pointer",
            selected.length > 0 ? "bg-primary/15 text-primary" : "text-muted-foreground/70"
          )}
          title={isFa ? `فیلتر ${label}` : `Filter ${label}`}
        >
          <Funnel className="size-3" weight={selected.length > 0 ? "fill" : "regular"} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-max min-w-[12.5rem] max-w-[18rem] space-y-2 p-2" dir={isFa ? "rtl" : "ltr"}>
        <div className="text-[11px] font-semibold text-foreground">{label}</div>
        {setSearchVal && (
          <Input
            value={searchVal || ""}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder={isFa ? "جستجو..." : "Search..."}
            className="h-7 text-xs"
          />
        )}
        <div className="max-h-56 space-y-0.5 overflow-y-auto pe-1">
          {options
            .filter(([k]) => !searchVal?.trim() || k.toLowerCase().includes(searchVal.trim().toLowerCase()))
            .map(([k, cnt]) => (
              <label
                key={k}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1 text-xs hover:bg-muted"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Checkbox
                    checked={selected.includes(k)}
                    onCheckedChange={() => toggleArr(selected, k, setSelected)}
                  />
                  <span dir="ltr" className="truncate">{k}</span>
                </span>
                <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">{cnt}</span>
              </label>
            ))}
        </div>
        {selected.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setSelected([])}
            className="h-6 w-full text-[11px]"
          >
            {isFa ? "پاکسازی" : "Clear"}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );

  const colDefs: { key: ColumnKey; fa: string; en: string; locked?: boolean }[] = [
    { key: "tool", fa: "کد ابزار (Tool)", en: "Tool (Frozen)", locked: true },
    { key: "tt", fa: "TT", en: "TT (Frozen)", locked: true },
    { key: "no", fa: "ردیف (#)", en: "#" },
    { key: "wire", fa: "وایر (Wire)", en: "Wire" },
    { key: "rods", fa: "راد (Rod)", en: "Rods" },
    { key: "noRods", fa: "تعداد راد", en: "No. Rods" },
    { key: "od", fa: "قطر بیرونی", en: "OD (mm)" },
    { key: "id", fa: "قطر داخلی", en: "ID (mm)" },
    { key: "wireH", fa: "ارتفاع وایر", en: "Wire H" },
    { key: "rodH", fa: "ارتفاع راد", en: "Rod H" },
    { key: "pitch", fa: "گام راد", en: "Pitch" },
    { key: "files", fa: "فایل‌ها", en: "Files" },
    { key: "existing", fa: "موجود Tools", en: "Tools Exist" },
    { key: "qty", fa: "تعداد Tools", en: "Tools Qty" },
    { key: "status", fa: "وضعیت Tools", en: "Tools Status" },
    { key: "ttExisting", fa: "موجود TT", en: "TT Exist" },
    { key: "ttQty", fa: "تعداد TT", en: "TT Qty" },
    { key: "ttStatus", fa: "وضعیت TT", en: "TT Status" },
    { key: "machine", fa: "دستگاه", en: "Machine" },
    { key: "remarks", fa: "توضیحات", en: "Remark" },
  ];

  // Frozen column offsets (LTR & RTL safe via CSS logical properties `start-*`)
  const TOOL_W = "w-[110px] min-w-[110px] max-w-[110px]";
  const TT_W = "w-[92px] min-w-[92px] max-w-[92px]";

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
      {/* Customer-style Slim Toolbar (sticky in Cards mode) */}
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
                placeholder={isFa ? "جستجو در ابزار، وایر، راد..." : "Search tool, wire, rod..."}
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

            {(
              [
                { id: "3d", label: isFa ? "دارای 3D" : "Has 3D", active: only3d, toggle: () => setOnly3d((v) => !v) },
                { id: "photos", label: isFa ? "دارای عکس" : "Photos", active: onlyPhotos, toggle: () => setOnlyPhotos((v) => !v) },
                { id: "docs", label: isFa ? "دارای PDF" : "PDF", active: onlyDocs, toggle: () => setOnlyDocs((v) => !v) },
                { id: "ok", label: isFa ? "وضعیت Tools Ok" : "Tools Ok", active: onlyOk, toggle: () => setOnlyOk((v) => !v) },
                { id: "tt-ok", label: isFa ? "وضعیت TT Ok" : "TT Ok", active: onlyTtOk, toggle: () => setOnlyTtOk((v) => !v) },
              ]
            ).map((pill) => (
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
              {sorted.length} / {tools.length}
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
                      { value: "no", label: isFa ? "ردیف (#)" : "Row (#)" },
                      { value: "tool", label: isFa ? "کد ابزار" : "Tool" },
                      { value: "tt", label: "TT" },
                      { value: "wire", label: isFa ? "وایر (Wire)" : "Wire" },
                      { value: "rods", label: isFa ? "راد (Rod)" : "Rods" },
                      { value: "noRods", label: isFa ? "تعداد راد" : "No. Rods" },
                      { value: "od", label: "OD (mm)" },
                      { value: "id", label: "ID (mm)" },
                      { value: "wireH", label: isFa ? "ارتفاع وایر" : "Wire H" },
                      { value: "rodH", label: isFa ? "ارتفاع راد" : "Rod H" },
                      { value: "pitch", label: isFa ? "گام" : "Pitch" },
                      { value: "qty", label: isFa ? "تعداد Tools" : "Tools Qty" },
                      { value: "ttQty", label: isFa ? "تعداد TT" : "TT Qty" },
                      { value: "machine", label: isFa ? "دستگاه" : "Machine" },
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
              aria-label={isFa ? "حالت نمایش لیست ابزارها" : "Tools view mode"}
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
            {isFa ? "موردی با فیلترهای انتخاب‌شده یافت نشد." : "No winding tools match the current filters."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 animate-in fade-in duration-150">
              {sorted.map((t) => {
                const photoCount = (t.toolPhotos?.length || 0) + (t.ttPhotos?.length || 0);
                const docCount = (t.toolDocs?.length || 0) + (t.ttDocs?.length || 0);
                const modelCount = t.models3d?.length || 0;
                const wireLinked = hasProfile(normalizeRefKey(t.recommendedWire));
                const rodLinked = hasProfile(normalizeRefKey(t.rods));

                return (
                  <Card
                    key={t.id}
                    onClick={() => onSelectTool(t)}
                    className="group cursor-pointer overflow-hidden border-border/70 transition-colors hover:border-cyan-500/60 hover:shadow-sm"
                  >
                    {/* Profile-matched Top SVG Schematic Preview Area */}
                    <div className="relative flex h-56 items-center justify-center border-b border-border/60 bg-white p-2.5 dark:bg-slate-950 sm:h-60">
                      <div className="flex h-full w-full items-center justify-center transition-transform duration-200 group-hover:scale-[1.03]">
                        <WindingAssemblySchematic
                          diaExternal={t.diaExternal}
                          diaInternal={t.diaInternal}
                          numberOfRods={t.numberOfRods}
                          recommendedWire={t.recommendedWire}
                          rods={t.rods}
                        />
                      </div>
                      <div className="pointer-events-none absolute end-2 top-2 flex size-7 items-center justify-center rounded-md border border-slate-200/90 bg-white/90 text-slate-600 opacity-0 shadow-sm backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-100">
                        <MagnifyingGlassPlus className="size-3.5" />
                      </div>
                      <div className="absolute start-2 top-2 flex items-center gap-1">
                        <Badge variant="outline" className={cn("px-1.5 py-0 text-[10px] backdrop-blur-sm", getStatusBadgeClass(t.status))}>
                          {t.status}
                        </Badge>
                        {t.ttStatus && (
                          <Badge variant="outline" className={cn("px-1.5 py-0 text-[9px] backdrop-blur-sm", getStatusBadgeClass(t.ttStatus))}>
                            TT: {t.ttStatus}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Profile-matched Header */}
                    <CardHeader className="px-3.5 pb-1 pt-2">
                      <div className="flex items-start justify-between gap-2">
                        <div dir="ltr" className="min-w-0">
                          <CardTitle className="text-xl font-extrabold leading-none tracking-tight text-foreground">
                            {t.tool}
                          </CardTitle>
                          <div className="mt-0.5 text-[10px] font-normal leading-tight text-muted-foreground">
                            {t.tt ? `TT: ${t.tt}` : `#${t.no}`}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {t.machineNo != null && (
                            <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-medium tabular-nums">
                              M{t.machineNo}
                            </Badge>
                          )}
                          <Badge variant="secondary" className="px-1.5 py-0 text-[10px] tabular-nums">
                            #{t.no}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>

                    {/* Profile-matched 4-column Metric Strip + Bottom Row */}
                    <CardContent className="space-y-2 px-3.5 pb-3 pt-0.5 text-xs">
                      <div className="grid grid-cols-4 divide-x divide-border/60 rounded-md border border-border/50 bg-muted/30 py-1.5 text-center rtl:divide-x-reverse">
                        <div className="px-1">
                          <div className="text-[10px] leading-tight text-muted-foreground">OD</div>
                          <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                            {t.diaExternal ?? "—"}
                          </div>
                        </div>
                        <div className="px-1">
                          <div className="text-[10px] leading-tight text-muted-foreground">ID</div>
                          <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                            {t.diaInternal ?? "—"}
                          </div>
                        </div>
                        <div className="px-1">
                          <div className="text-[10px] leading-tight text-muted-foreground">
                            {isFa ? "راد" : "Rods"}
                          </div>
                          <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                            {t.numberOfRods ?? "—"}
                          </div>
                        </div>
                        <div className="px-1">
                          <div className="text-[10px] leading-tight text-muted-foreground">
                            {isFa ? "گام" : "Pitch"}
                          </div>
                          <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                            {t.pitchOfRods ?? "—"}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <span className="text-muted-foreground">{isFa ? "وایر:" : "W:"}</span>
                          {wireLinked ? (
                            <Button
                              type="button"
                              variant="link"
                              size="xs"
                              onClick={(e) => onOpenProfile(e, t.recommendedWire)}
                              className="h-auto gap-0.5 p-0 text-[11px] font-semibold text-cyan-700 hover:text-cyan-600 dark:text-cyan-400"
                              title={
                                isFa
                                  ? `مشاهده کارت پروفیل ${getProfileRef(t.recommendedWire)}`
                                  : `Open ${getProfileRef(t.recommendedWire)} profile card`
                              }
                            >
                              <Shapes className="size-3 shrink-0 opacity-75" />
                              <span dir="ltr">{t.recommendedWire}</span>
                            </Button>
                          ) : (
                            <span dir="ltr" className="font-semibold text-foreground">{t.recommendedWire || "—"}</span>
                          )}
                          <span className="text-muted-foreground/60">•</span>
                          <span className="text-muted-foreground">{isFa ? "راد:" : "R:"}</span>
                          {rodLinked ? (
                            <Button
                              type="button"
                              variant="link"
                              size="xs"
                              onClick={(e) => onOpenProfile(e, t.rods)}
                              className="h-auto gap-0.5 p-0 text-[11px] font-semibold text-blue-700 hover:text-blue-600 dark:text-blue-400"
                              title={
                                isFa
                                  ? `مشاهده کارت پروفیل ${getProfileRef(t.rods)}`
                                  : `Open ${getProfileRef(t.rods)} profile card`
                              }
                            >
                              <Shapes className="size-3 shrink-0 opacity-75" />
                              <span dir="ltr">{t.rods}</span>
                            </Button>
                          ) : (
                            <span dir="ltr" className="font-semibold text-foreground">{t.rods || "—"}</span>
                          )}
                        </div>
                        <div className="inline-flex shrink-0 items-center gap-1">
                          <span
                            title={isFa ? `${modelCount} مدل سه‌بعدی` : `${modelCount} 3D model(s)`}
                            className={cn(
                              "inline-flex min-w-[24px] items-center justify-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums",
                              modelCount > 0
                                ? "bg-violet-500/15 text-violet-700 dark:text-violet-300"
                                : "bg-muted/50 text-muted-foreground/45"
                            )}
                          >
                            <Cube className="size-3" />
                            <span>{modelCount}</span>
                          </span>
                          <span
                            title={isFa ? `${photoCount} تصویر ابزار` : `${photoCount} photo(s)`}
                            className={cn(
                              "inline-flex min-w-[24px] items-center justify-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums",
                              photoCount > 0
                                ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                                : "bg-muted/50 text-muted-foreground/45"
                            )}
                          >
                            <ImageIcon className="size-3" />
                            <span>{photoCount}</span>
                          </span>
                          <span
                            title={isFa ? `${docCount} نقشه PDF` : `${docCount} PDF drawing(s)`}
                            className={cn(
                              "inline-flex min-w-[24px] items-center justify-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums",
                              docCount > 0
                                ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                : "bg-muted/50 text-muted-foreground/45"
                            )}
                          >
                            <FilePdf className="size-3" />
                            <span>{docCount}</span>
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
        <table className="w-full min-w-[1400px] border-separate border-spacing-0 text-start text-xs [&_th]:border-b [&_th]:border-e [&_th]:border-border/50 [&_td]:border-b [&_td]:border-e [&_td]:border-border/40 [&_th:last-child]:border-e-0 [&_td:last-child]:border-e-0">
          <thead className="sticky top-0 z-20 bg-muted font-semibold text-muted-foreground">
            <tr>
              {/* Frozen Tool Column */}
              <th className={cn("sticky start-0 z-30 box-border bg-muted px-3 py-2.5 text-start whitespace-nowrap", TOOL_W)}>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleSort("tool")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    <span>{isFa ? "کد ابزار" : "Tool"}</span>
                    {renderSortIcon("tool")}
                  </button>
                  {renderTextFilter(isFa ? "کد ابزار" : "Tool", toolFilter, setToolFilter)}
                </div>
              </th>

              {/* Frozen TT Column with seamless join and crisp gradient shadow on scroll */}
              <th
                className={cn(
                  "sticky start-[109px] z-30 box-border border-e border-border bg-muted px-3 py-2.5 text-start whitespace-nowrap",
                  isScrolledX &&
                    "after:pointer-events-none after:absolute after:inset-y-0 after:-end-3.5 after:w-3.5 after:bg-gradient-to-r after:from-slate-900/18 after:to-transparent rtl:after:bg-gradient-to-l dark:after:from-black/55",
                  TT_W
                )}
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleSort("tt")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    <span>TT</span>
                    {renderSortIcon("tt")}
                  </button>
                  {renderTextFilter("TT", ttFilter, setTtFilter)}
                </div>
              </th>

              {visibleCols.no && (
                <th className="w-12 px-2.5 py-2.5 text-center whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort("no")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    <span>#</span>
                    {renderSortIcon("no")}
                  </button>
                </th>
              )}

              {visibleCols.wire && (
                <th className="min-w-[106px] px-3 py-2.5 text-start whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort("wire")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                      <span>{isFa ? "وایر (Wire)" : "Wire"}</span>
                      {renderSortIcon("wire")}
                    </button>
                    {renderMultiFilter(isFa ? "وایر" : "Wire", wireOptions, wireFilter, setWireFilter, wireSearch, setWireSearch)}
                  </div>
                </th>
              )}

              {visibleCols.rods && (
                <th className="min-w-[106px] px-3 py-2.5 text-start whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort("rods")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                      <span>{isFa ? "راد (Rod)" : "Rods"}</span>
                      {renderSortIcon("rods")}
                    </button>
                    {renderMultiFilter(isFa ? "راد" : "Rods", rodOptions, rodFilter, setRodFilter, rodSearch, setRodSearch)}
                  </div>
                </th>
              )}

              {visibleCols.noRods && (
                <th className="min-w-[90px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort("noRods")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                      <span>{isFa ? "تعداد راد" : "No. Rods"}</span>
                      {renderSortIcon("noRods")}
                    </button>
                    {renderTextFilter(isFa ? "تعداد راد" : "No. Rods", noRodsFilter, setNoRodsFilter)}
                  </div>
                </th>
              )}

              {visibleCols.od && (
                <th className="min-w-[88px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort("od")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                      <span>OD (mm)</span>
                      {renderSortIcon("od")}
                    </button>
                    {renderTextFilter("OD (mm)", odFilter, setOdFilter)}
                  </div>
                </th>
              )}

              {visibleCols.id && (
                <th className="min-w-[88px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort("id")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                      <span>ID (mm)</span>
                      {renderSortIcon("id")}
                    </button>
                    {renderTextFilter("ID (mm)", idFilter, setIdFilter)}
                  </div>
                </th>
              )}

              {visibleCols.wireH && (
                <th className="min-w-[82px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort("wireH")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                      <span>{isFa ? "ارتفاع وایر" : "Wire H"}</span>
                      {renderSortIcon("wireH")}
                    </button>
                    {renderTextFilter(isFa ? "ارتفاع وایر" : "Wire H", wireHFilter, setWireHFilter)}
                  </div>
                </th>
              )}

              {visibleCols.rodH && (
                <th className="min-w-[82px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort("rodH")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                      <span>{isFa ? "ارتفاع راد" : "Rod H"}</span>
                      {renderSortIcon("rodH")}
                    </button>
                    {renderTextFilter(isFa ? "ارتفاع راد" : "Rod H", rodHFilter, setRodHFilter)}
                  </div>
                </th>
              )}

              {visibleCols.pitch && (
                <th className="min-w-[80px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort("pitch")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                      <span>{isFa ? "گام" : "Pitch"}</span>
                      {renderSortIcon("pitch")}
                    </button>
                    {renderTextFilter(isFa ? "گام راد" : "Pitch", pitchFilter, setPitchFilter)}
                  </div>
                </th>
              )}

              {visibleCols.files && (
                <th className="min-w-[96px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  {isFa ? "فایل‌ها" : "Files"}
                </th>
              )}

              {visibleCols.existing && (
                <th className="min-w-[90px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <span>{isFa ? "موجود Tools" : "Tools Exist"}</span>
                    {renderMultiFilter(isFa ? "موجود Tools" : "Tools Exist", existOptions, existFilter, setExistFilter)}
                  </div>
                </th>
              )}

              {visibleCols.qty && (
                <th className="min-w-[70px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <button type="button" onClick={() => toggleSort("qty")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                    <span>{isFa ? "تعداد Tools" : "Tools Qty"}</span>
                    {renderSortIcon("qty")}
                  </button>
                </th>
              )}

              {visibleCols.status && (
                <th className="min-w-[100px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <span>{isFa ? "وضعیت Tools" : "Tools Status"}</span>
                    {renderMultiFilter(isFa ? "وضعیت Tools" : "Tools Status", statusOptions, statusFilter, setStatusFilter)}
                  </div>
                </th>
              )}

              {visibleCols.ttExisting && (
                <th className="min-w-[90px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <span>{isFa ? "موجود TT" : "TT Exist"}</span>
                    {renderMultiFilter(isFa ? "موجود TT" : "TT Exist", ttExistOptions, ttExistFilter, setTtExistFilter)}
                  </div>
                </th>
              )}

              {visibleCols.ttQty && (
                <th className="min-w-[70px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <button type="button" onClick={() => toggleSort("ttQty")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                    <span>{isFa ? "تعداد TT" : "TT Qty"}</span>
                    {renderSortIcon("ttQty")}
                  </button>
                </th>
              )}

              {visibleCols.ttStatus && (
                <th className="min-w-[100px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <span>{isFa ? "وضعیت TT" : "TT Status"}</span>
                    {renderMultiFilter(isFa ? "وضعیت TT" : "TT Status", ttStatusOptions, ttStatusFilter, setTtStatusFilter)}
                  </div>
                </th>
              )}

              {visibleCols.machine && (
                <th className="min-w-[88px] px-2.5 py-2.5 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort("machine")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
                      <span>{isFa ? "دستگاه" : "Machine"}</span>
                      {renderSortIcon("machine")}
                    </button>
                    {renderMultiFilter(isFa ? "دستگاه" : "Machine", machineOptions, machineFilter, setMachineFilter)}
                  </div>
                </th>
              )}

              {visibleCols.remarks && (
                <th className="min-w-[200px] px-3 py-2.5 text-start whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <span>{isFa ? "توضیحات" : "Remark"}</span>
                    {renderTextFilter(isFa ? "توضیحات" : "Remark", remarkFilter, setRemarkFilter)}
                  </div>
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={20} className="h-36 text-center text-xs text-muted-foreground">
                  {isFa ? "موردی با فیلترهای انتخاب‌شده یافت نشد." : "No winding tools match the current filters."}
                </td>
              </tr>
            ) : (
              sorted.map((t) => {
                const photoCount = (t.toolPhotos?.length || 0) + (t.ttPhotos?.length || 0);
                const docCount = (t.toolDocs?.length || 0) + (t.ttDocs?.length || 0);
                const modelCount = t.models3d?.length || 0;
                const wireLinked = hasProfile(normalizeRefKey(t.recommendedWire));
                const rodLinked = hasProfile(normalizeRefKey(t.rods));

                return (
                  <tr
                    key={t.id}
                    onClick={() => onSelectTool(t)}
                    className={cn("group cursor-pointer transition-colors", getRowTintClass(t.status))}
                  >
                    {/* Frozen Tool Cell */}
                    <td
                      dir="ltr"
                      className={cn(
                        "sticky start-0 z-10 box-border px-3 py-2 font-semibold text-primary transition-colors",
                        getFrozenCellBgClass(t.status),
                        TOOL_W
                      )}
                    >
                      <span className="block truncate">{t.tool}</span>
                    </td>

                    {/* Frozen TT Cell with seamless 1px join & crisp scroll shadow */}
                    <td
                      dir="ltr"
                      className={cn(
                        "sticky start-[109px] z-10 box-border border-e border-border px-3 py-2 text-muted-foreground transition-colors",
                        getFrozenCellBgClass(t.status),
                        isScrolledX &&
                          "after:pointer-events-none after:absolute after:inset-y-0 after:-end-3.5 after:w-3.5 after:bg-gradient-to-r after:from-slate-900/14 after:to-transparent rtl:after:bg-gradient-to-l dark:after:from-black/50",
                        TT_W
                      )}
                    >
                      <span className="block truncate">{t.tt || "—"}</span>
                    </td>

                    {visibleCols.no && (
                      <td className="px-2.5 py-2 text-center text-[11px] tabular-nums text-muted-foreground">
                        {t.no}
                      </td>
                    )}

                    {visibleCols.wire && (
                      <td dir="ltr" className="px-3 py-2 font-medium">
                        {wireLinked ? (
                          <Button
                            type="button"
                            variant="link"
                            size="xs"
                            onClick={(e) => onOpenProfile(e, t.recommendedWire)}
                            className="h-auto gap-1 p-0 text-xs font-semibold text-cyan-700 hover:text-cyan-600 dark:text-cyan-400"
                            title={
                              isFa
                                ? `مشاهده کارت پروفیل ${getProfileRef(t.recommendedWire)}`
                                : `Open ${getProfileRef(t.recommendedWire)} profile card`
                            }
                          >
                            <Shapes className="size-3 shrink-0 opacity-75" />
                            <span>{t.recommendedWire}</span>
                          </Button>
                        ) : (
                          <span>{t.recommendedWire || "—"}</span>
                        )}
                      </td>
                    )}

                    {visibleCols.rods && (
                      <td dir="ltr" className="px-3 py-2 font-medium">
                        {rodLinked ? (
                          <Button
                            type="button"
                            variant="link"
                            size="xs"
                            onClick={(e) => onOpenProfile(e, t.rods)}
                            className="h-auto gap-1 p-0 text-xs font-semibold text-blue-700 hover:text-blue-600 dark:text-blue-400"
                            title={
                              isFa
                                ? `مشاهده کارت پروفیل ${getProfileRef(t.rods)}`
                                : `Open ${getProfileRef(t.rods)} profile card`
                            }
                          >
                            <Shapes className="size-3 shrink-0 opacity-75" />
                            <span>{t.rods}</span>
                          </Button>
                        ) : (
                          <span>{t.rods || "—"}</span>
                        )}
                      </td>
                    )}

                    {visibleCols.noRods && (
                      <td className="px-2.5 py-2 text-center tabular-nums">{t.numberOfRods ?? "—"}</td>
                    )}
                    {visibleCols.od && (
                      <td dir="ltr" className="px-2.5 py-2 text-center tabular-nums">{t.diaExternal ?? "—"}</td>
                    )}
                    {visibleCols.id && (
                      <td dir="ltr" className="px-2.5 py-2 text-center tabular-nums">{t.diaInternal ?? "—"}</td>
                    )}
                    {visibleCols.wireH && (
                      <td dir="ltr" className="px-2.5 py-2 text-center tabular-nums">{t.heightOfWire ?? "—"}</td>
                    )}
                    {visibleCols.rodH && (
                      <td dir="ltr" className="px-2.5 py-2 text-center tabular-nums">{t.heightOfRod ?? "—"}</td>
                    )}
                    {visibleCols.pitch && (
                      <td dir="ltr" className="px-2.5 py-2 text-center tabular-nums text-muted-foreground">
                        {t.pitchOfRods ?? "—"}
                      </td>
                    )}

                    {visibleCols.files && (
                      <td className="px-2 py-2 text-center">
                        <div className="inline-flex items-center justify-center gap-1">
                          <span
                            title={isFa ? `${modelCount} مدل سه‌بعدی` : `${modelCount} 3D model(s)`}
                            className={cn(
                              "inline-flex min-w-[28px] items-center justify-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums",
                              modelCount > 0
                                ? "bg-violet-500/15 text-violet-700 dark:text-violet-300"
                                : "bg-muted/50 text-muted-foreground/45"
                            )}
                          >
                            <Cube className="size-3" />
                            <span>{modelCount}</span>
                          </span>
                          <span
                            title={isFa ? `${photoCount} تصویر ابزار` : `${photoCount} photo(s)`}
                            className={cn(
                              "inline-flex min-w-[28px] items-center justify-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums",
                              photoCount > 0
                                ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                                : "bg-muted/50 text-muted-foreground/45"
                            )}
                          >
                            <ImageIcon className="size-3" />
                            <span>{photoCount}</span>
                          </span>
                          <span
                            title={isFa ? `${docCount} نقشه PDF` : `${docCount} PDF drawing(s)`}
                            className={cn(
                              "inline-flex min-w-[28px] items-center justify-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums",
                              docCount > 0
                                ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                : "bg-muted/50 text-muted-foreground/45"
                            )}
                          >
                            <FilePdf className="size-3" />
                            <span>{docCount}</span>
                          </span>
                        </div>
                      </td>
                    )}

                    {visibleCols.existing && (
                      <td className="px-2.5 py-2 text-center text-[11px] text-muted-foreground">
                        {t.existing || "—"}
                      </td>
                    )}
                    {visibleCols.qty && (
                      <td className="px-2.5 py-2 text-center tabular-nums">{t.qty ?? "—"}</td>
                    )}
                    {visibleCols.status && (
                      <td className="px-2.5 py-2 text-center">
                        <Badge variant="outline" className={cn("px-1.5 py-0 text-[10px]", getStatusBadgeClass(t.status))}>
                          {t.status}
                        </Badge>
                      </td>
                    )}
                    {visibleCols.ttExisting && (
                      <td className="px-2.5 py-2 text-center text-[11px] text-muted-foreground">
                        {t.ttExisting || "—"}
                      </td>
                    )}
                    {visibleCols.ttQty && (
                      <td className="px-2.5 py-2 text-center tabular-nums">{t.ttQty ?? "—"}</td>
                    )}
                    {visibleCols.ttStatus && (
                      <td className="px-2.5 py-2 text-center">
                        {t.ttStatus ? (
                          <Badge variant="outline" className={cn("px-1.5 py-0 text-[10px]", getStatusBadgeClass(t.ttStatus))}>
                            {t.ttStatus}
                          </Badge>
                        ) : (
                          <span className="text-[10px] text-muted-foreground/50">—</span>
                        )}
                      </td>
                    )}
                    {visibleCols.machine && (
                      <td className="px-2.5 py-2 text-center font-medium tabular-nums">
                        {t.machineNo != null ? `M${t.machineNo}` : "—"}
                      </td>
                    )}
                    {visibleCols.remarks && (
                      <td className="max-w-[240px] truncate px-3 py-2 text-[11px] text-muted-foreground" title={t.remarks || undefined}>
                        {t.remarks || "—"}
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
