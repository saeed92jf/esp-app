"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import {
  Wrench,
  MagnifyingGlass as Search,
  SquaresFour as LayoutGrid,
  Table as TableIcon,
  ArrowCounterClockwise as RotateCcw,
  FilePdf,
  Image as ImageIcon,
  Cube,
  ArrowSquareOut,
  ShoppingCart,
  Books,
  ChartLineUp,
  Pulse,
  Stack,
  Package,
  Factory,
  Sparkle,
  WarningCircle,
  CheckCircle,
  Plus,
  FloppyDisk,
  SpinnerGap,
  Scissors,
  Tag,
  PencilSimple,
  X,
} from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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

export interface ToolDrawing {
  name: string;
  url: string;
  type: "pdf" | "image";
}

export interface MateCatalog {
  name: string;
  url: string;
  size_kb: number;
  lang: "fa" | "en";
}

export interface ToolProjectUsage {
  id: string;
  project_name: string;
  tag: string;
  qty: number;
  strokes: number;
  date: string;
  note?: string;
  recorded_by?: string;
}

export interface ToolPurchaseRequest {
  id: string;
  pr_number: string;
  tool_id: string;
  tool_code: string;
  tool_type?: string;
  description?: string;
  qty: number;
  priority: "low" | "normal" | "high" | "urgent";
  needed_by?: string;
  reason?: string;
  status: string;
  requested_by?: string;
  created_at?: string;
}

export interface UsedToolUnit {
  id: string;
  unit_code: string;
  strokes: number;
  max_strokes: number;
  regrind_count: number;
  status: "active" | "needs_regrind" | "damaged" | "scrapped";
  location: "store" | "workshop";
  note?: string;
}

export interface FactoryTool {
  id: string;
  row_no: number;
  code: string;
  raw_description: string;
  description_en: string;
  description_fa: string;
  tool_type: string;
  shape: string;
  r_l: string;
  w: string;
  size: string;
  thickness_code: string;
  clearance: string;
  holder: string;
  brand_note: string;
  store_qty: number;
  workshop_qty: number;
  unused_qty: number;
  used_qty: number;
  total_qty: number;
  stroke_count: number;
  max_strokes: number;
  sharpen_count: number;
  annual_consumption: number;
  estimated_annual: number;
  reorder_point: number;
  used_units?: UsedToolUnit[];
  notes: string;
  project_usages: ToolProjectUsage[];
  image_url: string | null;
  images: string[];
  drawings: ToolDrawing[];
  has_pdf_drawing?: boolean;
  stock_status?: "available" | "low" | "out";
  purchase_requests_count?: number;
  purchase_requests?: ToolPurchaseRequest[];
}

interface FacetItem {
  name: string;
  count: number;
}

interface FactoryToolsTotals {
  tools_count: number;
  store_qty: number;
  workshop_qty: number;
  unused_qty: number;
  used_qty: number;
  total_qty: number;
  out_of_stock: number;
  low_stock: number;
  with_image: number;
  with_drawing: number;
  purchase_requests: number;
}

interface FactoryToolsResponse {
  items: FactoryTool[];
  total: number;
  total_all: number;
  totals: FactoryToolsTotals;
  tool_types: FacetItem[];
  shapes: FacetItem[];
  holders: FacetItem[];
  mate_catalogs: MateCatalog[];
}

function authHeaders(isJson = false): Record<string, string> {
  const token = getAuthToken();
  return {
    Accept: "application/json",
    ...(isJson ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function stockBadgeStyle(status?: string) {
  if (status === "out") {
    return "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-400";
  }
  if (status === "low") {
    return "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400";
  }
  return "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
}

function stockLabel(status: string | undefined, isRtl: boolean) {
  if (status === "out") return isRtl ? "ناموجود" : "Out";
  if (status === "low") return isRtl ? "کمبود" : "Low";
  return isRtl ? "موجود" : "Available";
}

function typeBadgeClass(toolType: string) {
  switch ((toolType || "").toUpperCase()) {
    case "PUNCH":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
    case "DIE":
      return "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30";
    case "STRIPPER":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
    case "EJECTOR":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
    case "HOLDER":
      return "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30";
    default:
      return "bg-muted text-foreground border-border/70";
  }
}

function buildInitialUsedUnits(tool: FactoryTool): UsedToolUnit[] {
  if (Array.isArray(tool.used_units) && tool.used_units.length > 0) {
    return tool.used_units.map((u, idx) => ({
      id: u.id || `unit_${idx + 1}`,
      unit_code: u.unit_code || `#${idx + 1}`,
      strokes: Number(u.strokes) || 0,
      max_strokes: Number(u.max_strokes) || 0,
      regrind_count: Number(u.regrind_count) || 0,
      status: u.status || "active",
      location: u.location || "store",
      note: u.note || "",
    }));
  }
  const qty = Math.max(0, Number(tool.used_qty) || 0);
  if (qty === 0) return [];
  return Array.from({ length: qty }, (_, idx) => ({
    id: `unit_${idx + 1}`,
    unit_code: `#${idx + 1}`,
    strokes: idx === 0 ? Number(tool.stroke_count) || 0 : 0,
    max_strokes: Number(tool.max_strokes) || 0,
    regrind_count: idx === 0 ? Number(tool.sharpen_count) || 0 : 0,
    status: "active" as const,
    location: idx < (Number(tool.workshop_qty) || 0) ? ("workshop" as const) : ("store" as const),
    note: "",
  }));
}

function unitStatusBadge(status: string, isRtl: boolean) {
  if (status === "needs_regrind") {
    return { label: isRtl ? "نیاز به تیزکاری" : "Needs Regrind", cls: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400" };
  }
  if (status === "damaged") {
    return { label: isRtl ? "آسیب‌دیده" : "Damaged", cls: "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400" };
  }
  if (status === "scrapped") {
    return { label: isRtl ? "اسقاط" : "Scrapped", cls: "border-slate-500/40 bg-slate-500/10 text-slate-600 dark:text-slate-400" };
  }
  return { label: isRtl ? "سالم / فعال" : "Active", cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" };
}

const PAGE_STEP = 48;

export function FactoryToolsView({ titleOverride }: { titleOverride?: string }) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [tools, setTools] = useState<FactoryTool[]>([]);
  const [totals, setTotals] = useState<FactoryToolsTotals | null>(null);
  const [toolTypes, setToolTypes] = useState<FacetItem[]>([]);
  const [shapes, setShapes] = useState<FacetItem[]>([]);
  const [holders, setHolders] = useState<FacetItem[]>([]);
  const [mateCatalogs, setMateCatalogs] = useState<MateCatalog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [shapeFilter, setShapeFilter] = useState("all");
  const [holderFilter, setHolderFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [onlyWithImage, setOnlyWithImage] = useState(false);
  const [onlyWithDrawing, setOnlyWithDrawing] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [animCycle, setAnimCycle] = useState(0);

  const [selectedTool, setSelectedTool] = useState<FactoryTool | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"overview" | "usage" | "docs" | "purchase">("overview");
  const [mateDialogOpen, setMateDialogOpen] = useState(false);

  // Editable tracking metrics inside modal
  const [editForm, setEditForm] = useState({
    store_qty: 0,
    workshop_qty: 0,
    unused_qty: 0,
    used_qty: 0,
    stroke_count: 0,
    max_strokes: 0,
    sharpen_count: 0,
    annual_consumption: 0,
    estimated_annual: 0,
    reorder_point: 2,
    notes: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [selectedUnitIdx, setSelectedUnitIdx] = useState(0);
  const [editUnits, setEditUnits] = useState<UsedToolUnit[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/real/users/me", { headers: authHeaders(), cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const role = String(json?.role || json?.user?.role || "").toLowerCase();
        if (active && ["admin", "superadmin", "manager"].includes(role)) {
          setCanEdit(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Add project usage form
  const [usageForm, setUsageForm] = useState({
    project_name: "",
    tag: "",
    qty: 1,
    strokes: 0,
    note: "",
  });
  const [savingUsage, setSavingUsage] = useState(false);

  // Purchase request form
  const [prForm, setPrForm] = useState({
    qty: 1,
    priority: "normal",
    needed_by: "",
    reason: "",
  });
  const [savingPr, setSavingPr] = useState(false);
  const [toolPrs, setToolPrs] = useState<ToolPurchaseRequest[]>([]);

  const loadTools = useCallback(async () => {
    setIsLoading(true);
    try {
      const r = await fetch("/api/factory-tools", {
        headers: authHeaders(),
        cache: "no-store",
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data: FactoryToolsResponse = await r.json();
      setTools(Array.isArray(data.items) ? data.items : []);
      setTotals(data.totals || null);
      setToolTypes(data.tool_types || []);
      setShapes(data.shapes || []);
      setHolders(data.holders || []);
      setMateCatalogs(data.mate_catalogs || []);
    } catch {
      setTools([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTools();
  }, [loadTools]);

  const openToolDetail = useCallback(async (tool: FactoryTool, initialTab: "overview" | "usage" | "docs" | "purchase" = "overview") => {
    setSelectedTool(tool);
    setActiveImage(tool.image_url || null);
    setDetailTab(initialTab);
    setIsEditing(false);
    setSelectedUnitIdx(0);
    setEditUnits(buildInitialUsedUnits(tool));
    setEditForm({
      store_qty: tool.store_qty || 0,
      workshop_qty: tool.workshop_qty || 0,
      unused_qty: tool.unused_qty || 0,
      used_qty: tool.used_qty || 0,
      stroke_count: tool.stroke_count || 0,
      max_strokes: tool.max_strokes || 0,
      sharpen_count: tool.sharpen_count || 0,
      annual_consumption: tool.annual_consumption || 0,
      estimated_annual: tool.estimated_annual || 0,
      reorder_point: tool.reorder_point ?? 2,
      notes: tool.notes || "",
    });
    setPrForm({
      qty: Math.max(1, (tool.estimated_annual || tool.reorder_point || 2) - (tool.total_qty || 0)),
      priority: tool.stock_status === "out" ? "high" : "normal",
      needed_by: "",
      reason: "",
    });
    setToolPrs([]);
    try {
      const res = await fetch(`/api/factory-tools/purchase-requests?tool_id=${encodeURIComponent(tool.id)}`, {
        headers: authHeaders(),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setToolPrs(Array.isArray(data.items) ? data.items : []);
      }
    } catch {
      // silent
    }
  }, []);

  const handleSaveMetrics = async () => {
    if (!selectedTool) return;
    setSavingEdit(true);
    try {
      const res = await fetchWithTimeout(`/api/factory-tools/${encodeURIComponent(selectedTool.id)}`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify({
          ...editForm,
          used_units: editUnits,
        }),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated: FactoryTool = await res.json();
      setSelectedTool(updated);
      setEditUnits(buildInitialUsedUnits(updated));
      setTools((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
      setIsEditing(false);
      toast.success(isRtl ? "مشخصات و آمار ابزار ذخیره شد." : "Tool metrics updated.");
      void loadTools();
    } catch {
      toast.error(isRtl ? "خطا در ذخیره تغییرات." : "Failed to save changes.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddUsage = async () => {
    if (!selectedTool || !usageForm.project_name.trim()) {
      toast.error(isRtl ? "نام پروژه را وارد کنید." : "Project name is required.");
      return;
    }
    setSavingUsage(true);
    try {
      const res = await fetchWithTimeout(`/api/factory-tools/${encodeURIComponent(selectedTool.id)}/usage`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(usageForm),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const updated: FactoryTool = data.tool;
      setSelectedTool(updated);
      setEditForm((prev) => ({ ...prev, stroke_count: updated.stroke_count || 0 }));
      setTools((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
      setUsageForm({ project_name: "", tag: "", qty: 1, strokes: 0, note: "" });
      toast.success(isRtl ? "سابقه مصرف در پروژه ثبت شد." : "Project usage recorded.");
    } catch {
      toast.error(isRtl ? "خطا در ثبت مصرف." : "Failed to record project usage.");
    } finally {
      setSavingUsage(false);
    }
  };

  const handleSubmitPr = async () => {
    if (!selectedTool) return;
    setSavingPr(true);
    try {
      const res = await fetchWithTimeout(`/api/factory-tools/${encodeURIComponent(selectedTool.id)}/purchase-request`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(prForm),
      }, 20000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const record: ToolPurchaseRequest = await res.json();
      setToolPrs((prev) => [record, ...prev]);
      setPrForm({ qty: 1, priority: "normal", needed_by: "", reason: "" });
      setTotals((prev) => (prev ? { ...prev, purchase_requests: prev.purchase_requests + 1 } : prev));
      setTools((prev) =>
        prev.map((t) =>
          t.id === selectedTool.id
            ? { ...t, purchase_requests_count: (t.purchase_requests_count || 0) + 1 }
            : t
        )
      );
      toast.success(
        isRtl
          ? `درخواست خرید ${record.pr_number} ثبت شد.`
          : `Purchase request ${record.pr_number} submitted.`
      );
    } catch {
      toast.error(isRtl ? "خطا در ثبت درخواست خرید." : "Failed to submit purchase request.");
    } finally {
      setSavingPr(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tools.filter((t) => {
      if (typeFilter !== "all" && (t.tool_type || "").toLowerCase() !== typeFilter.toLowerCase()) return false;
      if (shapeFilter !== "all" && (t.shape || "").toLowerCase() !== shapeFilter.toLowerCase()) return false;
      if (holderFilter !== "all" && (t.holder || "").toLowerCase() !== holderFilter.toLowerCase()) return false;
      if (stockFilter !== "all" && t.stock_status !== stockFilter) return false;
      if (onlyWithImage && !t.image_url) return false;
      if (onlyWithDrawing && (!t.drawings || t.drawings.length === 0)) return false;
      if (q) {
        const hay = [
          t.code,
          t.raw_description,
          t.description_en,
          t.description_fa,
          t.tool_type,
          t.shape,
          t.size,
          t.holder,
          t.brand_note,
          t.notes,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tools, search, typeFilter, shapeFilter, holderFilter, stockFilter, onlyWithImage, onlyWithDrawing]);

  useEffect(() => {
    setVisibleCount(PAGE_STEP);
    setAnimCycle((c) => c + 1);
  }, [typeFilter, shapeFilter, holderFilter, stockFilter, onlyWithImage, onlyWithDrawing, viewMode]);

  const displayed = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  const toOptions = (items: FacetItem[], allLabel: string): ComboboxOption[] => [
    { value: "all", label: allLabel },
    ...items.map((it) => ({
      value: it.name,
      label: it.name,
      hint: formatLocaleNumber(it.count, isRtl),
    })),
  ];

  const typeOptions = useMemo(
    () => toOptions(toolTypes, isRtl ? "همه انواع ابزار" : "All Tool Types"),
    [toolTypes, isRtl]
  );
  const shapeOptions = useMemo(
    () => toOptions(shapes, isRtl ? "همه اشکال" : "All Shapes"),
    [shapes, isRtl]
  );
  const holderOptions = useMemo(
    () => toOptions(holders, isRtl ? "همه هولدرها / استیشن‌ها" : "All Holders / Stations"),
    [holders, isRtl]
  );
  const stockOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "all", label: isRtl ? "همه وضعیت‌های موجودی" : "All Stock Status" },
      { value: "available", label: isRtl ? "موجود" : "Available" },
      { value: "low", label: isRtl ? "کمبود موجودی" : "Low Stock" },
      { value: "out", label: isRtl ? "ناموجود (نیاز به خرید)" : "Out of Stock" },
    ],
    [isRtl]
  );
  const priorityOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "low", label: isRtl ? "کم" : "Low" },
      { value: "normal", label: isRtl ? "عادی" : "Normal" },
      { value: "high", label: isRtl ? "بالا" : "High" },
      { value: "urgent", label: isRtl ? "فوری" : "Urgent" },
    ],
    [isRtl]
  );

  const hasActiveFilter =
    Boolean(search.trim()) ||
    typeFilter !== "all" ||
    shapeFilter !== "all" ||
    holderFilter !== "all" ||
    stockFilter !== "all" ||
    onlyWithImage ||
    onlyWithDrawing;

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setShapeFilter("all");
    setHolderFilter("all");
    setStockFilter("all");
    setOnlyWithImage(false);
    setOnlyWithDrawing(false);
  };

  const viewUnits = useMemo<UsedToolUnit[]>(() => {
    if (!selectedTool) return [];
    return isEditing ? editUnits : buildInitialUsedUnits(selectedTool);
  }, [selectedTool, isEditing, editUnits]);

  const activeUnit = viewUnits[Math.min(selectedUnitIdx, Math.max(0, viewUnits.length - 1))] || null;

  const unitLifePct = useMemo(() => {
    if (!activeUnit || !activeUnit.max_strokes || activeUnit.max_strokes <= 0) return null;
    return Math.min(100, Math.round((activeUnit.strokes / activeUnit.max_strokes) * 100));
  }, [activeUnit]);

  const unitStatusOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "active", label: isRtl ? "سالم / فعال" : "Active" },
      { value: "needs_regrind", label: isRtl ? "نیاز به تیزکاری" : "Needs Regrind" },
      { value: "damaged", label: isRtl ? "آسیب‌دیده" : "Damaged" },
      { value: "scrapped", label: isRtl ? "اسقاط" : "Scrapped" },
    ],
    [isRtl]
  );

  const unitLocationOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "store", label: isRtl ? "انبار" : "Store" },
      { value: "workshop", label: isRtl ? "سالن" : "Workshop" },
    ],
    [isRtl]
  );

  const lifePct = useMemo(() => {
    if (!editForm.max_strokes || editForm.max_strokes <= 0) return null;
    return Math.min(100, Math.round((editForm.stroke_count / editForm.max_strokes) * 100));
  }, [editForm.stroke_count, editForm.max_strokes]);

  return (
    <div className="space-y-4 w-full" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Wrench className="size-5" weight="duotone" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-foreground truncate">
              {titleOverride || (isRtl ? "ابزارآلات و قالب‌های کارخانه" : "Factory Tools")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isRtl
                ? `${formatLocaleNumber(filtered.length, true)} ابزار از مجموع ${formatLocaleNumber(tools.length, true)} قلم ابزار CNC Punch`
                : `Showing ${filtered.length} of ${tools.length} CNC Punch tools`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mateCatalogs.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMateDialogOpen(true)}
              className="h-9 px-3 rounded-xl text-xs font-semibold gap-1.5"
            >
              <Books className="size-4 text-primary" weight="duotone" />
              <span>{isRtl ? `کاتالوگ‌های MATE (${mateCatalogs.length})` : `MATE Docs (${mateCatalogs.length})`}</span>
            </Button>
          )}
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
          <Button
            type="button"
            variant={onlyWithDrawing ? "default" : "outline"}
            size="sm"
            onClick={() => setOnlyWithDrawing((v) => !v)}
            className="h-9 px-3 rounded-xl text-xs font-semibold gap-1.5"
          >
            <FilePdf className="size-4" />
            <span>{isRtl ? "دارای نقشه" : "With Drawing"}</span>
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

      {/* KPI Summary Strip */}
      {totals && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: isRtl ? "موجودی کل (تعداد)" : "Total Qty", value: totals.total_qty, icon: Stack, tone: "text-primary" },
            { label: isRtl ? "نو (انبار)" : "New / Store", value: totals.unused_qty, icon: Sparkle, tone: "text-emerald-600 dark:text-emerald-400" },
            { label: isRtl ? "کارکرده" : "Used Qty", value: totals.used_qty, icon: Package, tone: "text-sky-600 dark:text-sky-400" },
            { label: isRtl ? "تنوع ابزار" : "Tool Types", value: totals.tools_count, icon: Factory, tone: "text-violet-600 dark:text-violet-400" },
            { label: isRtl ? "ناموجود / کمبود" : "Out / Low", value: totals.out_of_stock + totals.low_stock, icon: WarningCircle, tone: "text-rose-600 dark:text-rose-400" },
            { label: isRtl ? "درخواست خرید" : "Purchase Req.", value: totals.purchase_requests, icon: ShoppingCart, tone: "text-amber-600 dark:text-amber-400" },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-xl border border-border/70 bg-card px-3 py-2.5 flex items-center gap-2.5"
              >
                <div className={cn("size-8 rounded-lg bg-muted/60 flex items-center justify-center shrink-0", kpi.tone)}>
                  <Icon className="size-4" weight="duotone" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground truncate">{kpi.label}</div>
                  <div className="text-sm font-bold tabular-nums text-foreground">
                    {formatLocaleNumber(kpi.value, isRtl)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filter Bar */}
      <div className="p-3.5 rounded-2xl border border-border/80 bg-card shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="size-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isRtl
                  ? "جستجو بر اساس کد ابزار، شرح، سایز، شکل، هولدر..."
                  : "Search code, description, size, shape, holder..."
              }
              className="ps-9 h-9 text-xs rounded-lg"
            />
          </div>
          <Combobox
            options={typeOptions}
            value={typeFilter}
            onChange={setTypeFilter}
            placeholder={isRtl ? "نوع ابزار" : "Tool Type"}
            size="sm"
            className="h-9 text-xs"
          />
          <Combobox
            options={shapeOptions}
            value={shapeFilter}
            onChange={setShapeFilter}
            placeholder={isRtl ? "شکل" : "Shape"}
            size="sm"
            className="h-9 text-xs"
          />
          <Combobox
            options={holderOptions}
            value={holderFilter}
            onChange={setHolderFilter}
            placeholder={isRtl ? "هولدر" : "Holder"}
            size="sm"
            className="h-9 text-xs"
          />
          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0">
              <Combobox
                options={stockOptions}
                value={stockFilter}
                onChange={setStockFilter}
                placeholder={isRtl ? "وضعیت موجودی" : "Stock"}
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
              <Skeleton className="w-full h-40 rounded-xl" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center space-y-2">
          <Wrench className="size-10 text-muted-foreground/50 mx-auto" />
          <p className="text-sm font-semibold text-foreground">
            {isRtl ? "ابزاری با این فیلترها یافت نشد" : "No factory tools match these filters"}
          </p>
          {hasActiveFilter && (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="mt-2">
              {isRtl ? "نمایش همه ابزارها" : "Show All Tools"}
            </Button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        <>
          <div key={animCycle} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayed.map((t) => {
              const desc = isRtl ? t.description_fa || t.description_en : t.description_en || t.raw_description;
              return (
                <div
                  key={t.id}
                  onClick={() => void openToolDetail(t)}
                  className="group p-3 rounded-[20px] border border-border/80 bg-card hover:border-primary/50 hover:shadow-lg transition-all duration-150 animate-in fade-in flex flex-col justify-between gap-2.5 cursor-pointer"
                >
                  <div className="space-y-2.5">
                    {/* Concentric inner stage matching FactoryMachinesView */}
                    <div className="relative w-full h-40 rounded-xl border border-border/60 overflow-hidden flex items-center justify-center p-3 bg-muted/20">
                      <div
                        className={cn(
                          "absolute inset-0 pointer-events-none z-0",
                          "bg-[radial-gradient(circle_at_50%_45%,rgba(8,145,178,0.18),rgba(15,23,42,0.05)_68%,transparent_100%)]",
                          "dark:bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.18),rgba(15,23,42,0.72)_72%)]"
                        )}
                      >
                        <div className="absolute inset-0 opacity-25 bg-[linear-gradient(to_right,rgba(148,163,184,0.18)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.18)_1px,transparent_1px)] bg-[size:18px_18px]" />
                      </div>

                      {/* Top Badges */}
                      <div className="absolute top-2 inset-x-2 z-20 flex items-center justify-between gap-1.5 pointer-events-none">
                        <Badge variant="outline" className={cn("text-[10px] font-semibold backdrop-blur-xs", typeBadgeClass(t.tool_type))}>
                          {t.tool_type}
                        </Badge>
                        {t.drawings && t.drawings.length > 0 && (
                          <Badge variant="secondary" className="text-[10px] gap-1 bg-background/85 backdrop-blur-xs border-border/70">
                            <FilePdf className="size-3 text-rose-500" />
                            <span>{t.drawings.length}</span>
                          </Badge>
                        )}
                      </div>

                      {t.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={t.image_url}
                          alt={t.code}
                          loading="lazy"
                          className="relative z-10 max-h-32 max-w-[88%] object-contain select-none rounded-md drop-shadow-md transition-transform duration-200 group-hover:scale-105"
                        />
                      ) : (
                        <div className="relative z-10 flex flex-col items-center gap-1 text-muted-foreground/50">
                          <Cube className="size-9" />
                          <span className="text-[10px] font-semibold uppercase tracking-wider">No Image</span>
                        </div>
                      )}
                    </div>

                    {/* Title & Description */}
                    <div className="space-y-0.5 min-w-0">
                      <h3
                        dir="ltr"
                        className="text-xs sm:text-sm font-bold font-mono text-foreground truncate group-hover:text-primary transition-colors text-start"
                      >
                        {t.code}
                      </h3>
                      <p className="text-[11px] text-muted-foreground line-clamp-1">{desc}</p>
                    </div>

                    {/* Main Card Stock Summary ONLY: Total -> New -> Used */}
                    <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                      {[
                        { label: isRtl ? "موجودی کل" : "Total", value: t.total_qty, highlight: true },
                        { label: isRtl ? "نو (انبار)" : "New", value: t.unused_qty },
                        { label: isRtl ? "کارکرده" : "Used", value: t.used_qty },
                      ].map((m) => (
                        <div
                          key={m.label}
                          className={cn(
                            "rounded-lg border px-1.5 py-1.5 text-center",
                            m.highlight
                              ? "border-primary/35 bg-primary/8"
                              : "border-border/60 bg-muted/25"
                          )}
                        >
                          <div className="text-[9px] text-muted-foreground truncate">{m.label}</div>
                          <div className={cn("text-xs font-bold tabular-nums", m.highlight ? "text-primary" : "text-foreground")}>
                            {formatLocaleNumber(m.value || 0, isRtl)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-muted-foreground truncate">
                      {[t.shape, t.size ? `${t.size}mm` : ""].filter(Boolean).join(" • ") || t.holder || "—"}
                    </span>
                    <Badge variant="outline" className={cn("text-[10px] shrink-0", stockBadgeStyle(t.stock_status))}>
                      {stockLabel(t.stock_status, isRtl)} ({formatLocaleNumber(t.total_qty || 0, isRtl)})
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>

          {filtered.length > visibleCount && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((v) => v + PAGE_STEP)}
                className="rounded-xl text-xs"
              >
                {isRtl
                  ? `نمایش بیشتر (${formatLocaleNumber(filtered.length - visibleCount, true)} باقی‌مانده)`
                  : `Load More (${filtered.length - visibleCount} remaining)`}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setVisibleCount(filtered.length)}
                className="rounded-xl text-xs"
              >
                {isRtl ? "نمایش همه" : "Show All"}
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-border/80 bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14">{isRtl ? "تصویر" : "Photo"}</TableHead>
                <TableHead>{isRtl ? "کد ابزار" : "Code"}</TableHead>
                <TableHead>{isRtl ? "نوع" : "Type"}</TableHead>
                <TableHead>{isRtl ? "شکل / سایز" : "Shape / Size"}</TableHead>
                <TableHead>{isRtl ? "هولدر" : "Holder"}</TableHead>
                <TableHead className="text-center">{isRtl ? "کل" : "Total"}</TableHead>
                <TableHead className="text-center">{isRtl ? "نو (انبار)" : "New"}</TableHead>
                <TableHead className="text-center">{isRtl ? "کارکرده" : "Used"}</TableHead>
                <TableHead className="text-center">{isRtl ? "وضعیت" : "Status"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayed.map((t) => (
                <TableRow
                  key={t.id}
                  onClick={() => void openToolDetail(t)}
                  className="cursor-pointer hover:bg-muted/40"
                >
                  <TableCell>
                    <div className="size-10 rounded-lg border border-border bg-muted/30 flex items-center justify-center overflow-hidden p-0.5">
                      {t.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={t.image_url} alt={t.code} className="max-h-full max-w-full object-contain" />
                      ) : (
                        <Cube className="size-4 text-muted-foreground/50" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell dir="ltr" className="font-mono text-xs font-semibold">{t.code}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn("text-[10px]", typeBadgeClass(t.tool_type))}>
                      {t.tool_type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    {[t.shape, t.size ? `${t.size}mm` : ""].filter(Boolean).join(" • ") || "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{t.holder || "—"}</TableCell>
                  <TableCell className="text-center tabular-nums text-xs font-bold text-primary">{formatLocaleNumber(t.total_qty || 0, isRtl)}</TableCell>
                  <TableCell className="text-center tabular-nums text-xs">{formatLocaleNumber(t.unused_qty || 0, isRtl)}</TableCell>
                  <TableCell className="text-center tabular-nums text-xs">{formatLocaleNumber(t.used_qty || 0, isRtl)}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={cn("text-[10px]", stockBadgeStyle(t.stock_status))}>
                      {stockLabel(t.stock_status, isRtl)} ({formatLocaleNumber(t.total_qty || 0, isRtl)})
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Tool Detail Popup (Fixed Size - Never Resizes on Tab Switch) */}
      <Dialog
        open={Boolean(selectedTool)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTool(null);
            setIsEditing(false);
          }
        }}
      >
        <DialogContent
          className="sm:max-w-5xl w-[calc(100%-1.5rem)] h-[88dvh] sm:h-[620px] max-h-[92dvh] p-0 overflow-hidden flex flex-col rounded-2xl"
          dir={isRtl ? "rtl" : "ltr"}
        >
          {selectedTool && (
            <>
              <div className="px-4 sm:px-5 pt-3.5 pb-2.5 border-b border-border/70 bg-muted/20 space-y-2.5 shrink-0">
                <DialogHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" dir="ltr" className="font-mono text-xs font-bold">
                      {selectedTool.code}
                    </Badge>
                    <Badge variant="outline" className={cn("text-[11px]", typeBadgeClass(selectedTool.tool_type))}>
                      {selectedTool.tool_type}
                    </Badge>
                    <Badge variant="outline" className={cn("text-[11px]", stockBadgeStyle(selectedTool.stock_status))}>
                      {stockLabel(selectedTool.stock_status, isRtl)} ({formatLocaleNumber(selectedTool.total_qty || 0, isRtl)})
                    </Badge>
                  </div>
                  <DialogTitle className="text-sm sm:text-base font-bold mt-1 line-clamp-1">
                    {isRtl ? selectedTool.description_fa || selectedTool.description_en : selectedTool.description_en}
                  </DialogTitle>
                  <DialogDescription
                    dir={isRtl ? "ltr" : "rtl"}
                    className="text-[11px] sm:text-xs line-clamp-1 text-start"
                  >
                    {isRtl ? selectedTool.description_en : selectedTool.description_fa}
                  </DialogDescription>
                </DialogHeader>

                {/* Mobile-friendly horizontally scrollable tab switcher */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 flex-nowrap">
                  {[
                    { id: "overview" as const, label: isRtl ? "مشخصات و آمار" : "Specs", icon: Pulse },
                    { id: "usage" as const, label: `${isRtl ? "پروژه‌ها" : "Usage"} (${selectedTool.project_usages?.length || 0})`, icon: Tag },
                    { id: "docs" as const, label: `${isRtl ? "نقشه‌ها" : "Drawings"} (${selectedTool.drawings?.length || 0})`, icon: FilePdf },
                    { id: "purchase" as const, label: `${isRtl ? "درخواست خرید" : "Buy"}${toolPrs.length ? ` (${toolPrs.length})` : ""}`, icon: ShoppingCart },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = detailTab === tab.id;
                    return (
                      <Button
                        key={tab.id}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        onClick={() => setDetailTab(tab.id)}
                        className="h-8 rounded-lg text-xs gap-1.5 shrink-0"
                      >
                        <Icon className="size-3.5" weight={active ? "fill" : "regular"} />
                        <span>{tab.label}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>

              <ScrollArea className="flex-1 min-h-0">
                <div className="p-3.5 sm:p-4 space-y-3">
                  {detailTab === "overview" && (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                      {/* Photo Column (Left/Start on desktop, Top on mobile) */}
                      <div className="md:col-span-5 flex flex-col gap-2">
                        <div className="relative w-full flex-1 min-h-[210px] md:min-h-[340px] rounded-xl border border-border/70 overflow-hidden flex items-center justify-center p-3 bg-muted/20">
                          <div className="absolute inset-0 pointer-events-none z-0 bg-[radial-gradient(circle_at_50%_45%,rgba(8,145,178,0.22),rgba(15,23,42,0.06)_72%)] dark:bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.22),rgba(15,23,42,0.78)_75%)]" />
                          {activeImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={activeImage}
                              alt={selectedTool.code}
                              className="relative z-10 max-h-[240px] md:max-h-[320px] max-w-[92%] object-contain rounded-lg drop-shadow-xl"
                            />
                          ) : (
                            <div className="relative z-10 flex flex-col items-center gap-1 text-muted-foreground/50">
                              <Cube className="size-12" />
                              <span className="text-xs">{isRtl ? "تصویری ثبت نشده" : "No Image Available"}</span>
                            </div>
                          )}
                        </div>
                        {selectedTool.images && selectedTool.images.length > 1 && (
                          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                            {selectedTool.images.map((url) => (
                              <Button
                                key={url}
                                type="button"
                                variant="outline"
                                onClick={() => setActiveImage(url)}
                                className={cn(
                                  "p-1 h-12 w-12 shrink-0 rounded-lg overflow-hidden",
                                  activeImage === url && "ring-2 ring-primary border-primary"
                                )}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={url} alt="" className="w-full h-full object-contain" />
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Specs & Inventory Column (Right/End on desktop, Below on mobile) */}
                      <div className="md:col-span-7 flex flex-col gap-3 min-w-0">
                        {/* Compact Excel Specs Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          {[
                            { label: isRtl ? "کد ابزار" : "Code", value: selectedTool.code },
                            { label: isRtl ? "نوع ابزار" : "Type", value: selectedTool.tool_type },
                            { label: isRtl ? "شکل" : "Shape", value: selectedTool.shape },
                            { label: isRtl ? "سایز" : "Size", value: selectedTool.size ? `${selectedTool.size} mm` : "" },
                            { label: "R / L", value: selectedTool.r_l },
                            { label: "W", value: selectedTool.w },
                            { label: isRtl ? "لقی / ضخامت" : "Clearance", value: selectedTool.clearance },
                            { label: isRtl ? "هولدر" : "Holder", value: selectedTool.holder },
                          ].map((s) => (
                            <div key={s.label} className="px-2.5 py-2 rounded-xl border border-border/70 bg-muted/20 min-w-0">
                              <span className="text-[10px] text-muted-foreground block truncate">{s.label}</span>
                              <span className="text-xs font-semibold text-foreground block truncate" dir="ltr">
                                {s.value || "—"}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Read-only by default; Edit button only for authorized users */}
                        <div className="rounded-xl border border-border/80 bg-card p-3 space-y-2.5 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                              <ChartLineUp className="size-4 text-primary" weight="duotone" />
                              <span>{isRtl ? "موجودی و آمار بهره‌برداری" : "Inventory & Usage Metrics"}</span>
                            </div>
                            {canEdit && (
                              <div className="flex items-center gap-1.5">
                                {isEditing ? (
                                  <>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setIsEditing(false);
                                        setEditUnits(buildInitialUsedUnits(selectedTool));
                                        setEditForm({
                                          store_qty: selectedTool.store_qty || 0,
                                          workshop_qty: selectedTool.workshop_qty || 0,
                                          unused_qty: selectedTool.unused_qty || 0,
                                          used_qty: selectedTool.used_qty || 0,
                                          stroke_count: selectedTool.stroke_count || 0,
                                          max_strokes: selectedTool.max_strokes || 0,
                                          sharpen_count: selectedTool.sharpen_count || 0,
                                          annual_consumption: selectedTool.annual_consumption || 0,
                                          estimated_annual: selectedTool.estimated_annual || 0,
                                          reorder_point: selectedTool.reorder_point ?? 2,
                                          notes: selectedTool.notes || "",
                                        });
                                      }}
                                      disabled={savingEdit}
                                      className="h-7 rounded-lg text-[11px] px-2.5 gap-1"
                                    >
                                      <X className="size-3.5" />
                                      <span>{isRtl ? "انصراف" : "Cancel"}</span>
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => void handleSaveMetrics()}
                                      disabled={savingEdit}
                                      className="h-7 rounded-lg text-[11px] px-2.5 gap-1"
                                    >
                                      {savingEdit ? <SpinnerGap className="size-3.5 animate-spin" /> : <FloppyDisk className="size-3.5" />}
                                      <span>{isRtl ? "ذخیره" : "Save"}</span>
                                    </Button>
                                  </>
                                ) : (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setIsEditing(true)}
                                    className="h-7 rounded-lg text-[11px] px-2.5 gap-1"
                                  >
                                    <PencilSimple className="size-3.5" />
                                    <span>{isRtl ? "ویرایش" : "Edit"}</span>
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>

                          {lifePct !== null && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-muted-foreground">
                                  {isRtl ? "استهلاک ضرب‌ها" : "Stroke Life Used"}
                                </span>
                                <span className="font-semibold tabular-nums">{lifePct}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all",
                                    lifePct >= 85 ? "bg-rose-500" : lifePct >= 60 ? "bg-amber-500" : "bg-emerald-500"
                                  )}
                                  style={{ width: `${lifePct}%` }}
                                />
                              </div>
                            </div>
                          )}

                          {!isEditing ? (
                            <div className="space-y-2 text-xs">
                              {/* Clear Hierarchy: Total -> New (Store) -> Used */}
                              <div className="grid grid-cols-3 gap-2">
                                <div className="py-2 px-2 rounded-xl border border-primary/35 bg-primary/8 text-center">
                                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "موجودی کل" : "Total"}</span>
                                  <span className="text-lg font-bold tabular-nums text-primary leading-tight">
                                    {formatLocaleNumber(selectedTool.total_qty || 0, isRtl)}
                                  </span>
                                </div>
                                <div className="py-2 px-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 text-center">
                                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "نو (انبار)" : "New (Store)"}</span>
                                  <span className="text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400 leading-tight">
                                    {formatLocaleNumber(selectedTool.unused_qty || 0, isRtl)}
                                  </span>
                                </div>
                                <div className="py-2 px-2 rounded-xl border border-sky-500/30 bg-sky-500/5 text-center">
                                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "کارکرده" : "Used"}</span>
                                  <span className="text-lg font-bold tabular-nums text-sky-700 dark:text-sky-400 leading-tight">
                                    {formatLocaleNumber(selectedTool.used_qty || 0, isRtl)}
                                  </span>
                                </div>
                              </div>

                              <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-2.5 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                                    {isRtl
                                      ? `جزئیات هر ابزار کارکرده (${formatLocaleNumber(viewUnits.length, true)} عدد)`
                                      : `Used Tools Details (${formatLocaleNumber(viewUnits.length, false)} pcs)`}
                                  </span>
                                  {viewUnits.length > 0 && (
                                    <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                                      {viewUnits.map((u, idx) => {
                                        const selected = idx === Math.min(selectedUnitIdx, viewUnits.length - 1);
                                        return (
                                          <Button
                                            key={u.id}
                                            type="button"
                                            size="sm"
                                            variant={selected ? "default" : "outline"}
                                            onClick={() => setSelectedUnitIdx(idx)}
                                            className="h-6 px-2 rounded-md text-[10px] font-mono shrink-0"
                                          >
                                            {u.unit_code || `#${idx + 1}`}
                                          </Button>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>

                                {activeUnit ? (
                                  <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                                      <Badge variant="outline" className={cn("text-[10px]", unitStatusBadge(activeUnit.status, isRtl).cls)}>
                                        {unitStatusBadge(activeUnit.status, isRtl).label}
                                      </Badge>
                                      <Badge variant="secondary" className="text-[10px]">
                                        {activeUnit.location === "workshop"
                                          ? isRtl ? "محل: سالن" : "Location: Workshop"
                                          : isRtl ? "محل: انبار" : "Location: Store"}
                                      </Badge>
                                    </div>
                                    <div className="grid grid-cols-3 gap-1.5">
                                      {[
                                        { label: isRtl ? "تعداد ضرب" : "Strokes", value: activeUnit.strokes },
                                        { label: isRtl ? "حداکثر ضرب" : "Max Strokes", value: activeUnit.max_strokes },
                                        { label: isRtl ? "دفعات تیزکاری" : "Regrinds", value: activeUnit.regrind_count },
                                      ].map((m) => (
                                        <div key={m.label} className="px-2 py-1.5 rounded-lg border border-border/60 bg-background/85 text-center">
                                          <span className="text-[10px] text-muted-foreground block truncate">{m.label}</span>
                                          <span className="text-xs font-bold tabular-nums text-foreground">
                                            {formatLocaleNumber(m.value || 0, isRtl)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                    {unitLifePct !== null && (
                                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                                        <div
                                          className={cn(
                                            "h-full rounded-full transition-all",
                                            unitLifePct >= 85 ? "bg-rose-500" : unitLifePct >= 60 ? "bg-amber-500" : "bg-emerald-500"
                                          )}
                                          style={{ width: `${unitLifePct}%` }}
                                        />
                                      </div>
                                    )}
                                    {activeUnit.note && (
                                      <p className="text-[10px] text-muted-foreground truncate">{activeUnit.note}</p>
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-[11px] text-muted-foreground text-center py-2">
                                    {isRtl ? "ابزار کارکرده‌ای برای این کد ثبت نشده است." : "No used tool pieces recorded yet."}
                                  </p>
                                )}
                              </div>

                              <div className="grid grid-cols-3 gap-1.5">
                                {[
                                  { label: isRtl ? "در سالن" : "In Workshop", value: selectedTool.workshop_qty },
                                  { label: isRtl ? "مصرف سالانه" : "Annual", value: selectedTool.annual_consumption },
                                  { label: isRtl ? "برآورد سالانه" : "Est. Annual", value: selectedTool.estimated_annual },
                                ].map((m) => (
                                  <div key={m.label} className="px-2.5 py-2 rounded-lg border border-border/60 bg-muted/20 flex items-center justify-between gap-1.5">
                                    <span className="text-[10px] text-muted-foreground truncate">{m.label}</span>
                                    <span className="font-bold tabular-nums text-foreground">
                                      {formatLocaleNumber(m.value || 0, isRtl)}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              {selectedTool.notes && (
                                <div className="px-2.5 py-2 rounded-lg border border-border/60 bg-muted/15 text-[11px] text-muted-foreground line-clamp-2">
                                  <span className="font-semibold text-foreground me-1">{isRtl ? "توضیحات:" : "Notes:"}</span>
                                  {selectedTool.notes}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                {[
                                  { key: "unused_qty" as const, label: isRtl ? "نو (انبار)" : "New (Store)" },
                                  { key: "reorder_point" as const, label: isRtl ? "نقطه سفارش" : "Reorder Point" },
                                  { key: "annual_consumption" as const, label: isRtl ? "مصرف سالانه" : "Annual" },
                                  { key: "estimated_annual" as const, label: isRtl ? "برآورد سالانه" : "Est. Annual" },
                                ].map((f) => (
                                  <div key={f.key} className="space-y-0.5">
                                    <label className="text-[10px] text-muted-foreground block truncate">{f.label}</label>
                                    <Input
                                      type="number"
                                      min={0}
                                      value={editForm[f.key]}
                                      onChange={(e) =>
                                        setEditForm((prev) => ({
                                          ...prev,
                                          [f.key]: Math.max(0, Number(e.target.value) || 0),
                                        }))
                                      }
                                      className="h-7 text-xs tabular-nums"
                                    />
                                  </div>
                                ))}
                              </div>

                              {/* Per-piece Used Units Editor */}
                              <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-2.5 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                                    {isRtl ? `ویرایش تک‌تک ابزارهای کارکرده (${editUnits.length})` : `Edit Used Pieces (${editUnits.length})`}
                                  </span>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      const nextIdx = editUnits.length + 1;
                                      setEditUnits((prev) => [
                                        ...prev,
                                        {
                                          id: `unit_${Date.now()}_${nextIdx}`,
                                          unit_code: `#${nextIdx}`,
                                          strokes: 0,
                                          max_strokes: editForm.max_strokes || 0,
                                          regrind_count: 0,
                                          status: "active",
                                          location: "store",
                                          note: "",
                                        },
                                      ]);
                                      setSelectedUnitIdx(editUnits.length);
                                    }}
                                    className="h-6 text-[10px] rounded-md px-2 gap-1"
                                  >
                                    <Plus className="size-3" />
                                    <span>{isRtl ? "افزودن عدد کارکرده" : "Add Piece"}</span>
                                  </Button>
                                </div>

                                {editUnits.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1">
                                    {editUnits.map((u, idx) => (
                                      <Button
                                        key={u.id}
                                        type="button"
                                        size="sm"
                                        variant={idx === Math.min(selectedUnitIdx, editUnits.length - 1) ? "default" : "outline"}
                                        onClick={() => setSelectedUnitIdx(idx)}
                                        className="h-6 px-2 rounded-md text-[10px] font-mono"
                                      >
                                        {u.unit_code || `#${idx + 1}`}
                                      </Button>
                                    ))}
                                  </div>
                                )}

                                {activeUnit && (
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                                    <div className="space-y-0.5">
                                      <label className="text-[10px] text-muted-foreground block">{isRtl ? "شماره / سریال" : "Unit / Serial"}</label>
                                      <Input
                                        value={activeUnit.unit_code}
                                        onChange={(e) => {
                                          const i = Math.min(selectedUnitIdx, editUnits.length - 1);
                                          setEditUnits((prev) => prev.map((u, idx) => (idx === i ? { ...u, unit_code: e.target.value } : u)));
                                        }}
                                        className="h-7 text-xs font-mono"
                                      />
                                    </div>
                                    <div className="space-y-0.5">
                                      <label className="text-[10px] text-muted-foreground block">{isRtl ? "تعداد ضرب" : "Strokes"}</label>
                                      <Input
                                        type="number"
                                        min={0}
                                        value={activeUnit.strokes}
                                        onChange={(e) => {
                                          const i = Math.min(selectedUnitIdx, editUnits.length - 1);
                                          const val = Math.max(0, Number(e.target.value) || 0);
                                          setEditUnits((prev) => prev.map((u, idx) => (idx === i ? { ...u, strokes: val } : u)));
                                        }}
                                        className="h-7 text-xs tabular-nums"
                                      />
                                    </div>
                                    <div className="space-y-0.5">
                                      <label className="text-[10px] text-muted-foreground block">{isRtl ? "حداکثر ضرب" : "Max Strokes"}</label>
                                      <Input
                                        type="number"
                                        min={0}
                                        value={activeUnit.max_strokes}
                                        onChange={(e) => {
                                          const i = Math.min(selectedUnitIdx, editUnits.length - 1);
                                          const val = Math.max(0, Number(e.target.value) || 0);
                                          setEditUnits((prev) => prev.map((u, idx) => (idx === i ? { ...u, max_strokes: val } : u)));
                                        }}
                                        className="h-7 text-xs tabular-nums"
                                      />
                                    </div>
                                    <div className="space-y-0.5">
                                      <label className="text-[10px] text-muted-foreground block">{isRtl ? "دفعات تیزکاری" : "Regrinds"}</label>
                                      <Input
                                        type="number"
                                        min={0}
                                        value={activeUnit.regrind_count}
                                        onChange={(e) => {
                                          const i = Math.min(selectedUnitIdx, editUnits.length - 1);
                                          const val = Math.max(0, Number(e.target.value) || 0);
                                          setEditUnits((prev) => prev.map((u, idx) => (idx === i ? { ...u, regrind_count: val } : u)));
                                        }}
                                        className="h-7 text-xs tabular-nums"
                                      />
                                    </div>
                                    <div className="space-y-0.5">
                                      <label className="text-[10px] text-muted-foreground block">{isRtl ? "وضعیت" : "Status"}</label>
                                      <Combobox
                                        options={unitStatusOptions}
                                        value={activeUnit.status}
                                        onChange={(val) => {
                                          const i = Math.min(selectedUnitIdx, editUnits.length - 1);
                                          setEditUnits((prev) => prev.map((u, idx) => (idx === i ? { ...u, status: (val as UsedToolUnit["status"]) || "active" } : u)));
                                        }}
                                        showSearch={false}
                                        allowClear={false}
                                        size="sm"
                                        className="h-7 text-[11px]"
                                      />
                                    </div>
                                    <div className="space-y-0.5">
                                      <label className="text-[10px] text-muted-foreground block">{isRtl ? "محل" : "Location"}</label>
                                      <Combobox
                                        options={unitLocationOptions}
                                        value={activeUnit.location}
                                        onChange={(val) => {
                                          const i = Math.min(selectedUnitIdx, editUnits.length - 1);
                                          setEditUnits((prev) => prev.map((u, idx) => (idx === i ? { ...u, location: (val as UsedToolUnit["location"]) || "store" } : u)));
                                        }}
                                        showSearch={false}
                                        allowClear={false}
                                        size="sm"
                                        className="h-7 text-[11px]"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="space-y-0.5">
                                <label className="text-[10px] text-muted-foreground block">
                                  {isRtl ? "توضیحات فنی و نگهداری" : "Technical & Maintenance Notes"}
                                </label>
                                <Textarea
                                  value={editForm.notes}
                                  onChange={(e) => setEditForm((prev) => ({ ...prev, notes: e.target.value }))}
                                  rows={2}
                                  placeholder={
                                    isRtl
                                      ? "توضیحات کوتاه درباره تیزکاری، متریال یا نکات استفاده..."
                                      : "Short notes about regrinding, material, or usage..."
                                  }
                                  className="text-xs min-h-[44px]"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {detailTab === "usage" && (
                    <div className="space-y-4">
                      {/* Add Usage Form */}
                      <div className="rounded-xl border border-border/80 bg-muted/15 p-4 space-y-3">
                        <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <Plus className="size-4 text-primary" />
                          <span>{isRtl ? "ثبت مصرف در پروژه جدید" : "Record Project Usage"}</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                          <Input
                            value={usageForm.project_name}
                            onChange={(e) => setUsageForm((p) => ({ ...p, project_name: e.target.value }))}
                            placeholder={isRtl ? "نام پروژه *" : "Project Name *"}
                            className="h-8 text-xs sm:col-span-2"
                          />
                          <Input
                            value={usageForm.tag}
                            onChange={(e) => setUsageForm((p) => ({ ...p, tag: e.target.value }))}
                            placeholder={isRtl ? "تگ تجهیز (مثلاً V-79401)" : "Equipment Tag"}
                            className="h-8 text-xs"
                          />
                          <Input
                            type="number"
                            min={1}
                            value={usageForm.qty}
                            onChange={(e) => setUsageForm((p) => ({ ...p, qty: Math.max(1, Number(e.target.value) || 1) }))}
                            placeholder={isRtl ? "تعداد" : "Qty"}
                            className="h-8 text-xs"
                          />
                          <Input
                            type="number"
                            min={0}
                            value={usageForm.strokes}
                            onChange={(e) => setUsageForm((p) => ({ ...p, strokes: Math.max(0, Number(e.target.value) || 0) }))}
                            placeholder={isRtl ? "تعداد ضرب" : "Strokes"}
                            className="h-8 text-xs"
                          />
                          <Input
                            value={usageForm.note}
                            onChange={(e) => setUsageForm((p) => ({ ...p, note: e.target.value }))}
                            placeholder={isRtl ? "یادداشت (اختیاری)" : "Note (optional)"}
                            className="h-8 text-xs sm:col-span-2"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => void handleAddUsage()}
                            disabled={savingUsage}
                            className="h-8 text-xs rounded-lg gap-1.5"
                          >
                            {savingUsage ? <SpinnerGap className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
                            <span>{isRtl ? "ثبت مصرف" : "Add Usage"}</span>
                          </Button>
                        </div>
                      </div>

                      {/* Usage Table */}
                      {(selectedTool.project_usages || []).length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                          {isRtl
                            ? "هنوز سابقه مصرفی برای این ابزار در پروژه‌ها ثبت نشده است."
                            : "No project usage records yet for this tool."}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-border/80 overflow-hidden">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>{isRtl ? "پروژه" : "Project"}</TableHead>
                                <TableHead>{isRtl ? "تگ" : "Tag"}</TableHead>
                                <TableHead className="text-center">{isRtl ? "تعداد" : "Qty"}</TableHead>
                                <TableHead className="text-center">{isRtl ? "ضرب" : "Strokes"}</TableHead>
                                <TableHead>{isRtl ? "تاریخ" : "Date"}</TableHead>
                                <TableHead>{isRtl ? "توضیحات" : "Note"}</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedTool.project_usages.map((u) => (
                                <TableRow key={u.id}>
                                  <TableCell className="text-xs font-medium">{u.project_name}</TableCell>
                                  <TableCell dir="ltr" className="font-mono text-xs">{u.tag || "—"}</TableCell>
                                  <TableCell className="text-center tabular-nums text-xs">{u.qty}</TableCell>
                                  <TableCell className="text-center tabular-nums text-xs">{formatLocaleNumber(u.strokes || 0, isRtl)}</TableCell>
                                  <TableCell className="text-xs text-muted-foreground">{u.date}</TableCell>
                                  <TableCell className="text-xs text-muted-foreground">{u.note || "—"}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </div>
                  )}

                  {detailTab === "docs" && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-foreground">
                        {isRtl ? "نقشه‌ها و مدارک اختصاصی این ابزار" : "Drawings & Docs for This Tool"}
                      </h4>
                      {selectedTool.drawings && selectedTool.drawings.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {selectedTool.drawings.map((d) => (
                            <a
                              key={d.url}
                              href={d.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-2 p-3 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/30 transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {d.type === "pdf" ? (
                                  <FilePdf className="size-5 text-rose-500 shrink-0" weight="duotone" />
                                ) : (
                                  <ImageIcon className="size-5 text-sky-500 shrink-0" weight="duotone" />
                                )}
                                <span dir="ltr" className="text-xs font-medium truncate">{d.name}</span>
                              </div>
                              <ArrowSquareOut className="size-4 text-muted-foreground shrink-0" />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground space-y-1">
                          <FilePdf className="size-8 text-muted-foreground/40 mx-auto" />
                          <p>
                            {isRtl
                              ? "نقشه اختصاصی برای این کد ابزار ثبت نشده است."
                              : "No drawing attached for this specific tool code."}
                          </p>
                          <p className="text-[11px] opacity-80">
                            {isRtl
                              ? "کاتالوگ‌های عمومی از دکمه «MATE Docs» در بالای صفحه در دسترس هستند."
                              : "General catalogs are available in the MATE Docs button at the top."}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {detailTab === "purchase" && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-border/80 bg-muted/15 p-4 space-y-3">
                        <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <ShoppingCart className="size-4 text-primary" weight="duotone" />
                          <span>{isRtl ? "ثبت درخواست خرید برای این ابزار" : "Submit Purchase Request"}</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="space-y-1">
                            <label className="text-[11px] text-muted-foreground block">
                              {isRtl ? "تعداد درخواستی" : "Quantity"}
                            </label>
                            <Input
                              type="number"
                              min={1}
                              value={prForm.qty}
                              onChange={(e) => setPrForm((p) => ({ ...p, qty: Math.max(1, Number(e.target.value) || 1) }))}
                              className="h-9 text-xs tabular-nums"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-muted-foreground block">
                              {isRtl ? "اولویت" : "Priority"}
                            </label>
                            <Combobox
                              options={priorityOptions}
                              value={prForm.priority}
                              onChange={(val) => setPrForm((p) => ({ ...p, priority: val || "normal" }))}
                              showSearch={false}
                              allowClear={false}
                              size="sm"
                              className="h-9 text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-muted-foreground block">
                              {isRtl ? "تاریخ نیاز" : "Needed By"}
                            </label>
                            <Input
                              type="date"
                              value={prForm.needed_by}
                              onChange={(e) => setPrForm((p) => ({ ...p, needed_by: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-muted-foreground block">
                            {isRtl ? "علت / توضیحات درخواست" : "Reason / Notes"}
                          </label>
                          <Textarea
                            value={prForm.reason}
                            onChange={(e) => setPrForm((p) => ({ ...p, reason: e.target.value }))}
                            rows={2}
                            placeholder={
                              isRtl
                                ? "مثلاً اتمام موجودی، نیاز برای پروژه جدید یا رسیدن به حداکثر عمر تیزکاری..."
                                : "e.g., Out of stock, upcoming project demand, or end of regrind life..."
                            }
                            className="text-xs"
                          />
                        </div>
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => void handleSubmitPr()}
                            disabled={savingPr}
                            className="rounded-xl text-xs gap-1.5 px-4"
                          >
                            {savingPr ? <SpinnerGap className="size-3.5 animate-spin" /> : <CheckCircle className="size-3.5" />}
                            <span>{isRtl ? "ثبت درخواست خرید" : "Submit Purchase Request"}</span>
                          </Button>
                        </div>
                      </div>

                      {toolPrs.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-xs font-bold text-foreground">
                            {isRtl ? "درخواست‌های ثبت‌شده برای این ابزار" : "Previous Requests for This Tool"}
                          </h4>
                          <div className="rounded-xl border border-border/80 overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>{isRtl ? "شماره" : "PR No."}</TableHead>
                                  <TableHead className="text-center">{isRtl ? "تعداد" : "Qty"}</TableHead>
                                  <TableHead>{isRtl ? "اولویت" : "Priority"}</TableHead>
                                  <TableHead>{isRtl ? "وضعیت" : "Status"}</TableHead>
                                  <TableHead>{isRtl ? "درخواست‌دهنده" : "Requester"}</TableHead>
                                  <TableHead>{isRtl ? "علت" : "Reason"}</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {toolPrs.map((pr) => (
                                  <TableRow key={pr.id}>
                                    <TableCell dir="ltr" className="font-mono text-xs font-semibold">{pr.pr_number}</TableCell>
                                    <TableCell className="text-center tabular-nums text-xs">{pr.qty}</TableCell>
                                    <TableCell className="text-xs capitalize">{pr.priority}</TableCell>
                                    <TableCell>
                                      <Badge variant="outline" className="text-[10px] capitalize">{pr.status}</Badge>
                                    </TableCell>
                                    <TableCell className="text-xs">{pr.requested_by || "—"}</TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{pr.reason || "—"}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </ScrollArea>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* MATE Reference Catalogs Dialog */}
      <Dialog open={mateDialogOpen} onOpenChange={setMateDialogOpen}>
        <DialogContent className="sm:max-w-2xl rounded-2xl" dir={isRtl ? "rtl" : "ltr"}>
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Books className="size-5 text-primary" weight="duotone" />
              <span>{isRtl ? "کاتالوگ‌ها و مدارک مرجع MATE / Euromac" : "MATE / Euromac Reference Catalogs"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isRtl
                ? "مستندات فنی و راهنمای ابزارآلات پانچ CNC از پوشه مرجع."
                : "Official technical catalogs and tooling guides from the reference library."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-[60vh] overflow-y-auto pe-1">
            {mateCatalogs.map((cat) => (
              <a
                key={cat.url}
                href={cat.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FilePdf className="size-5 text-rose-500 shrink-0" weight="duotone" />
                  <div className="min-w-0">
                    <div dir="ltr" className="text-xs font-semibold truncate">{cat.name}</div>
                    <div className="text-[11px] text-muted-foreground">{Math.max(1, Math.round(cat.size_kb / 1024 * 10) / 10)} MB</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="secondary" className="text-[10px] uppercase">{cat.lang}</Badge>
                  <ArrowSquareOut className="size-4 text-muted-foreground" />
                </div>
              </a>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
