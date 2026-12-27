"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import {
  ArrowCounterClockwise,
  ArrowSquareOut,
  CheckCircle,
  Cube,
  DownloadSimple,
  FilePdf,
  GearSix,
  Image as ImageIcon,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Shapes,
  SpinnerGap,
  Table as TableIcon,
  Wrench,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DynamicPdfjsViewer } from "@/lib/pdf/DynamicPdfjsViewer";
import { DynamicToolModel3DViewer } from "./DynamicToolModel3DViewer";
import { WindingToolsTable } from "./WindingToolsTable";
import {
  ProfileSchematicSvg,
  WindingAssemblySchematic,
  type ProfileCategory,
} from "./ProfileSchematicSvg";

interface ToolAssetLink {
  name: string;
  url: string;
  ext: string;
}

interface ToolModel3D {
  name: string;
  kind: "ou" | "tt";
  url: string;
  sizeKb: number;
  srcSizeKb: number;
}

interface WindingToolItem {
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
}

interface PdfPropertyRow {
  label: string;
  value: string;
}

interface PdfRevisionRow {
  rev: string | null;
  date: string | null;
  object: string | null;
  drawnBy: string | null;
  checkedBy: string | null;
  approvedBy: string | null;
}

interface PdfToleranceTable {
  title: string;
  specNote?: string;
  columns: string[];
  rows: { label: string; values: string[] }[];
}

interface PdfTableData {
  title: string | null;
  drawingNo: string | null;
  rev: string | null;
  material: string | null;
  scale: string | null;
  properties: PdfPropertyRow[];
  notes: string[];
  revisions: PdfRevisionRow[];
  toleranceTable?: PdfToleranceTable | null;
}

interface RodWireProfile {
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
  svgUrl?: string | null;
  svgFile?: string | null;
  pdfData?: PdfTableData | null;
}

interface MaterialAlloy {
  name: string;
  density: number;
}

interface WindingToolsPayload {
  documentNo: string;
  revision: string;
  sourceFile: string;
  listeDesProfilsUrl: string | null;
  materials: MaterialAlloy[];
  tools: WindingToolItem[];
  profiles: RodWireProfile[];
}

const CATEGORY_LABELS: Record<string, { en: string; fa: string }> = {
  all: { en: "All Profiles", fa: "همه پروفیل‌ها" },
  "wire-vee": { en: "V-Wire", fa: "سیم V-شکل (Wire)" },
  "wire-wedge": { en: "Wedge Wire", fa: "سیم گوه‌ای (Wedge)" },
  "rod-teardrop": { en: "Teardrop Rod", fa: "راد قطره‌ای (C-Series)" },
  "rod-round": { en: "Round Rod", fa: "راد گرد (R-Series)" },
  "rod-trapezoid": { en: "Trapezoid Rod", fa: "راد ذوزنقه‌ای (T-Series)" },
  "rod-flat": { en: "Flat Rod", fa: "راد تخت (F-Series)" },
  special: { en: "Special Profile", fa: "پروفیل ویژه" },
};

function splitProfileRef(ref: string): { code: string; subtitle: string | null } {
  const m = /^(\S+)\s+(.+)$/.exec(ref.trim());
  if (!m) return { code: ref, subtitle: null };
  return { code: m[1], subtitle: m[2] };
}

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

function normalizeRefKey(raw: string): string {
  return (raw || "").toUpperCase().replace(/[ES]$/i, "").trim();
}

export function WindingToolsView({ titleOverride }: { titleOverride?: string } = {}) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const [data, setData] = useState<WindingToolsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [toolSearch, setToolSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ttStatusFilter, setTtStatusFilter] = useState("all");
  const [machineFilter, setMachineFilter] = useState("all");
  const [colFilters, setColFilters] = useState({
    tool: "",
    tt: "",
    wire: "",
    rods: "",
    noRods: "",
    od: "",
    id: "",
    wireH: "",
    rodH: "",
    pitch: "",
    remarks: "",
  });
  const [profileSearch, setProfileSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedAlloy, setSelectedAlloy] = useState("Stainless Steel");
  const [alloyNotice, setAlloyNotice] = useState<{
    name: string;
    density: number;
    phase: "calculating" | "done";
    progress: number;
  } | null>(null);
  const alloyNoticeTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const [selectedTool, setSelectedTool] = useState<WindingToolItem | null>(null);
  const [toolDialogTab, setToolDialogTab] = useState<"overview" | "3d" | "photos" | "docs">("overview");
  const [selectedModelUrl, setSelectedModelUrl] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; title: string } | null>(null);
  const [previewPdf, setPreviewPdf] = useState<{
    url: string;
    title: string;
    filename: string;
  } | null>(null);
  const [inspectProfile, setInspectProfile] = useState<RodWireProfile | null>(null);
  const [inspectTab, setInspectTab] = useState<"svg" | "table">("svg");
  const [svgZoom, setSvgZoom] = useState<number>(100);
  const [svgPan, setSvgPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [svgDragging, setSvgDragging] = useState(false);
  const svgDragStartRef = React.useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const resetSvgView = () => {
    setSvgZoom(100);
    setSvgPan({ x: 0, y: 0 });
    setSvgDragging(false);
    svgDragStartRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (alloyNoticeTimerRef.current) clearInterval(alloyNoticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setInspectTab("svg");
    setSvgPan({ x: 0, y: 0 });
    setSvgDragging(false);
    svgDragStartRef.current = null;
  }, [inspectProfile]);

  useEffect(() => {
    setToolDialogTab("overview");
    if (selectedTool?.models3d?.length) {
      setSelectedModelUrl(selectedTool.models3d[0].url);
    } else {
      setSelectedModelUrl(null);
    }
  }, [selectedTool]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/equipment/winding-tools", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as WindingToolsPayload;
        if (active) {
          setData(json);
          if (json.materials?.length && !json.materials.some((m) => m.name === selectedAlloy)) {
            setSelectedAlloy(json.materials[0].name);
          }
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load winding tools");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const profileByRef = useMemo(() => {
    const map = new Map<string, RodWireProfile>();
    for (const p of data?.profiles || []) {
      map.set(p.ref.toUpperCase(), p);
    }
    return map;
  }, [data?.profiles]);

  const activeDensity = useMemo(() => {
    const found = data?.materials.find((m) => m.name === selectedAlloy);
    return found?.density ?? 8.08;
  }, [data?.materials, selectedAlloy]);

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    const fTool = colFilters.tool.trim().toLowerCase();
    const fTt = colFilters.tt.trim().toLowerCase();
    const fWire = colFilters.wire.trim().toLowerCase();
    const fRods = colFilters.rods.trim().toLowerCase();
    const fNoRods = colFilters.noRods.trim().toLowerCase();
    const fOd = colFilters.od.trim().toLowerCase();
    const fId = colFilters.id.trim().toLowerCase();
    const fWireH = colFilters.wireH.trim().toLowerCase();
    const fRodH = colFilters.rodH.trim().toLowerCase();
    const fPitch = colFilters.pitch.trim().toLowerCase();
    const fRemarks = colFilters.remarks.trim().toLowerCase();

    return (data?.tools || []).filter((t) => {
      if (statusFilter !== "all" && (t.status || "").toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (ttStatusFilter !== "all" && (t.ttStatus || "").toLowerCase() !== ttStatusFilter.toLowerCase()) {
        return false;
      }
      if (machineFilter !== "all" && String(t.machineNo ?? "") !== machineFilter) {
        return false;
      }
      if (fTool && !(t.tool || "").toLowerCase().includes(fTool)) return false;
      if (fTt && !(t.tt || "").toLowerCase().includes(fTt)) return false;
      if (fWire && !(t.recommendedWire || "").toLowerCase().includes(fWire)) return false;
      if (fRods && !(t.rods || "").toLowerCase().includes(fRods)) return false;
      if (fNoRods && !String(t.numberOfRods ?? "").toLowerCase().includes(fNoRods)) return false;
      if (fOd && !String(t.diaExternal ?? "").toLowerCase().includes(fOd)) return false;
      if (fId && !String(t.diaInternal ?? "").toLowerCase().includes(fId)) return false;
      if (fWireH && !String(t.heightOfWire ?? "").toLowerCase().includes(fWireH)) return false;
      if (fRodH && !String(t.heightOfRod ?? "").toLowerCase().includes(fRodH)) return false;
      if (fPitch && !String(t.pitchOfRods ?? "").toLowerCase().includes(fPitch)) return false;
      if (fRemarks && !(t.remarks || "").toLowerCase().includes(fRemarks)) return false;
      if (!q) return true;
      return [t.tool, t.tt || "", t.recommendedWire, t.rods, String(t.diaExternal ?? ""), String(t.diaInternal ?? ""), t.remarks || ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [data?.tools, toolSearch, statusFilter, ttStatusFilter, machineFilter, colFilters]);

  const hasToolFilters =
    Boolean(toolSearch.trim()) ||
    statusFilter !== "all" ||
    ttStatusFilter !== "all" ||
    machineFilter !== "all" ||
    Object.values(colFilters).some((v) => v.trim().length > 0);

  const resetToolFilters = () => {
    setToolSearch("");
    setStatusFilter("all");
    setTtStatusFilter("all");
    setMachineFilter("all");
    setColFilters({
      tool: "",
      tt: "",
      wire: "",
      rods: "",
      noRods: "",
      od: "",
      id: "",
      wireH: "",
      rodH: "",
      pitch: "",
      remarks: "",
    });
  };

  const openProfileCard = (e: React.MouseEvent, profile: RodWireProfile) => {
    e.stopPropagation();
    setSvgZoom(100);
    setInspectProfile(profile);
  };

  const filteredProfiles = useMemo(() => {
    const q = profileSearch.trim().toLowerCase();
    return (data?.profiles || []).filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (!q) return true;
      return [p.ref, CATEGORY_LABELS[p.category]?.en || "", CATEGORY_LABELS[p.category]?.fa || ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [data?.profiles, profileSearch, categoryFilter]);

  const calcWeight = (p: RodWireProfile): string => {
    if (p.sectionArea != null) {
      return ((p.sectionArea * activeDensity) / 1000).toFixed(4);
    }
    if (p.weightPerMeterBase != null && p.baseDensity) {
      return ((p.weightPerMeterBase * activeDensity) / p.baseDensity).toFixed(4);
    }
    return "—";
  };

  if (loading) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center gap-2 text-muted-foreground">
        <SpinnerGap className="size-7 animate-spin text-primary" />
        <span className="text-xs">{isFa ? "در حال بارگذاری ابزارهای وایندینگ..." : "Loading winding tools..."}</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center">
        <p className="text-sm font-medium text-destructive">{error || "Data unavailable"}</p>
      </Card>
    );
  }

  const matchedWireProfile = selectedTool
    ? profileByRef.get(normalizeRefKey(selectedTool.recommendedWire))
    : undefined;
  const matchedRodProfile = selectedTool
    ? profileByRef.get(normalizeRefKey(selectedTool.rods))
    : undefined;

  return (
    <div className="w-full space-y-2 bg-transparent animate-in fade-in duration-150" dir={isFa ? "rtl" : "ltr"}>
      {/* Ultra-Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <GearSix className="size-3.5" weight="duotone" />
          </div>
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h1 className="shrink-0 whitespace-nowrap py-0.5 text-sm font-bold leading-snug tracking-tight text-foreground sm:text-base">
              {titleOverride || (isFa ? "ابزارهای دستگاه وایندینگ" : "Winding Machine Tools")}
            </h1>
            <span className="hidden min-w-0 truncate text-[11px] leading-snug text-muted-foreground md:inline">
              {isFa
                ? `مرجع ${data.documentNo} (Rev ${data.revision})`
                : `Ref ${data.documentNo} (Rev ${data.revision})`}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="w-40">
            <Combobox
              fullWidth
              size="sm"
              className="h-7 text-xs"
              value={selectedAlloy}
              options={data.materials.map((m) => ({
                value: m.name,
                label: `${m.name} (${m.density})`,
              }))}
              onChange={(v) => {
                if (!v || v === selectedAlloy) return;
                setSelectedAlloy(v);
                const mat = data.materials.find((m) => m.name === v);
                const density = mat?.density ?? 8.08;
                if (alloyNoticeTimerRef.current) clearInterval(alloyNoticeTimerRef.current);
                setAlloyNotice({ name: v, density, phase: "calculating", progress: 15 });
                let step = 0;
                const totalSteps = 5;
                alloyNoticeTimerRef.current = setInterval(() => {
                  step += 1;
                  if (step >= totalSteps) {
                    if (alloyNoticeTimerRef.current) clearInterval(alloyNoticeTimerRef.current);
                    alloyNoticeTimerRef.current = null;
                    setAlloyNotice({ name: v, density, phase: "done", progress: 100 });
                  } else {
                    setAlloyNotice({
                      name: v,
                      density,
                      phase: "calculating",
                      progress: Math.round((step / totalSteps) * 100),
                    });
                  }
                }, 40);
              }}
            />
          </div>
          {data.listeDesProfilsUrl && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2.5 text-[11px]"
              onClick={() =>
                setPreviewPdf({
                  url: data.listeDesProfilsUrl!,
                  title: "LISTE DES PROFILS",
                  filename: "LISTE DES PROFILS.pdf",
                })
              }
            >
              <FilePdf className="size-3.5 text-rose-500" />
              <span>LISTE DES PROFILS</span>
            </Button>
          )}
        </div>
      </div>

      {/* Modern fixed-size lightning recalculation dialog (informational, dismissed anytime with OK) */}
      <Dialog
        open={Boolean(alloyNotice)}
        onOpenChange={(open) => {
          if (!open) {
            if (alloyNoticeTimerRef.current) clearInterval(alloyNoticeTimerRef.current);
            alloyNoticeTimerRef.current = null;
            setAlloyNotice(null);
          }
        }}
      >
        <DialogContent className="w-[340px] max-w-[92vw] overflow-hidden rounded-2xl border border-border/80 bg-background/95 p-0 shadow-2xl backdrop-blur-md sm:w-[360px]">
          <div className="flex h-[216px] flex-col items-center justify-between px-6 pb-4 pt-6 text-center">
            <div
              className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border transition-all duration-150 ${
                alloyNotice?.phase === "done"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 shadow-sm shadow-emerald-500/15 dark:text-emerald-400"
                  : "border-primary/30 bg-primary/10 text-primary shadow-sm shadow-primary/15"
              }`}
            >
              {alloyNotice?.phase === "done" ? (
                <CheckCircle weight="fill" className="size-6 animate-in fade-in duration-150" />
              ) : (
                <SpinnerGap className="size-6 animate-spin" />
              )}
            </div>

            <DialogHeader className="min-h-[54px] justify-center space-y-1 text-center sm:text-center">
              <DialogTitle className="text-[15px] font-bold tracking-tight">
                {alloyNotice?.phase === "done"
                  ? isFa
                    ? "وزن‌ها با متریال جدید محاسبه شد"
                    : "Weights Updated"
                  : isFa
                    ? "در حال محاسبه..."
                    : "Calculating..."}
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
                {isFa
                  ? `چگالی جدید روی تمام ${data.profiles.length} پروفیل اعمال شد.`
                  : `New density applied to all ${data.profiles.length} profiles.`}
              </DialogDescription>
            </DialogHeader>

            {alloyNotice && (
              <div className="w-full space-y-2">
                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-xs">
                  <span className="font-medium text-muted-foreground">
                    {isFa ? "متریال" : "Material"}
                  </span>
                  <div dir="ltr" className="flex items-center gap-1.5">
                    <span className="font-semibold text-foreground">{alloyNotice.name}</span>
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] font-semibold tabular-nums">
                      {alloyNotice.density} g/cm³
                    </Badge>
                  </div>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    style={{ width: `${alloyNotice.progress}%` }}
                    className={`h-full rounded-full transition-[width] duration-75 ease-out ${
                      alloyNotice.phase === "done"
                        ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                        : "bg-gradient-to-r from-primary via-sky-400 to-primary animate-pulse"
                    }`}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="mx-0 mb-0 border-t border-border/60 bg-muted/20 px-6 py-3 sm:justify-center">
            <Button
              type="button"
              size="sm"
              className="h-8 min-w-28 rounded-lg font-medium"
              onClick={() => {
                if (alloyNoticeTimerRef.current) clearInterval(alloyNoticeTimerRef.current);
                alloyNoticeTimerRef.current = null;
                setAlloyNotice(null);
              }}
            >
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Main Tabs */}
      <Tabs defaultValue="profiles" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList className="h-8">
            <TabsTrigger value="profiles" className="gap-1.5 px-2.5 text-xs">
              <Shapes className="size-3.5" />
              <span>{isFa ? "پروفیل‌های ROD و Wire" : "ROD & Wire Profiles"}</span>
              <Badge variant="secondary" className="ms-1 px-1.5 py-0 text-[10px] tabular-nums">
                {data.profiles.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="tools" className="gap-1.5 px-2.5 text-xs">
              <Wrench className="size-3.5" />
              <span>{isFa ? "لیست ابزارهای وایندینگ" : "Winding Tools List"}</span>
              <Badge variant="secondary" className="ms-1 px-1.5 py-0 text-[10px] tabular-nums">
                {data.tools.length}
              </Badge>
            </TabsTrigger>
          </TabsList>

          {hasToolFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetToolFilters}
              className="h-7 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <ArrowCounterClockwise className="size-3" />
              <span>{isFa ? "پاک‌کردن فیلترها" : "Clear Filters"}</span>
            </Button>
          )}
        </div>

        {/* ROD & WIRE PROFILES WITH SVG SCHEMATICS */}
        <TabsContent value="profiles" className="space-y-3 animate-in fade-in duration-150">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] max-w-sm flex-1">
              <MagnifyingGlass className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={profileSearch}
                onChange={(e) => setProfileSearch(e.target.value)}
                placeholder={isFa ? "جستجوی کد پروفیل (مثلاً 150, C20, R325)..." : "Search profile REF (e.g. 150, C20, R325)..."}
                className="ps-9"
              />
            </div>
            <div className="w-56">
              <Combobox
                fullWidth
                value={categoryFilter}
                options={Object.entries(CATEGORY_LABELS).map(([value, lbl]) => ({
                  value,
                  label: isFa ? lbl.fa : lbl.en,
                }))}
                onChange={(v) => setCategoryFilter(v || "all")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {filteredProfiles.map((p) => (
              <Card
                key={p.ref}
                className="group overflow-hidden border-border/70 transition-colors hover:border-cyan-500/60 hover:shadow-sm"
              >
                <div
                  role={p.svgUrl || p.drawingUrl ? "button" : undefined}
                  tabIndex={p.svgUrl || p.drawingUrl ? 0 : undefined}
                  onClick={() => {
                    if (p.svgUrl) {
                      setSvgZoom(100);
                      setInspectProfile(p);
                    } else if (p.drawingUrl) {
                      setPreviewPdf({
                        url: p.drawingUrl,
                        title: isFa ? `نقشه فنی پروفیل ${p.ref}` : `Profile ${p.ref} Drawing`,
                        filename: p.drawingPdf || `${p.ref}.pdf`,
                      });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (p.svgUrl) {
                        setSvgZoom(100);
                        setInspectProfile(p);
                      } else if (p.drawingUrl) {
                        setPreviewPdf({
                          url: p.drawingUrl,
                          title: isFa ? `نقشه فنی پروفیل ${p.ref}` : `Profile ${p.ref} Drawing`,
                          filename: p.drawingPdf || `${p.ref}.pdf`,
                        });
                      }
                    }
                  }}
                  className={`relative flex h-56 items-center justify-center border-b border-border/60 bg-white p-2.5 dark:bg-slate-950 sm:h-60 ${
                    p.svgUrl || p.drawingUrl ? "cursor-pointer" : ""
                  }`}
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
                        {splitProfileRef(p.ref).code}
                      </CardTitle>
                      {splitProfileRef(p.ref).subtitle && (
                        <div className="mt-0.5 text-[10px] font-normal leading-tight text-muted-foreground">
                          {splitProfileRef(p.ref).subtitle}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-medium">
                        {isFa ? CATEGORY_LABELS[p.category]?.fa : CATEGORY_LABELS[p.category]?.en}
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
                      <div className="text-[10px] leading-tight text-muted-foreground">
                        {isFa ? "عرض" : "W"}
                      </div>
                      <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                        {p.width != null ? p.width : "—"}
                      </div>
                    </div>
                    <div className="px-1">
                      <div className="text-[10px] leading-tight text-muted-foreground">
                        {isFa ? "ارتفاع" : "H"}
                      </div>
                      <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                        {p.height != null ? p.height : "—"}
                      </div>
                    </div>
                    <div className="px-1">
                      <div className="text-[10px] leading-tight text-muted-foreground">
                        {isFa ? "مساحت" : "Area"}
                      </div>
                      <div dir="ltr" className="mt-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                        {p.sectionArea != null ? p.sectionArea : "—"}
                      </div>
                    </div>
                    <div className="px-1">
                      <div className="text-[10px] leading-tight text-muted-foreground">
                        {isFa ? "Yg" : "Yg"}
                      </div>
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
                    {p.drawingUrl ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        className="h-7"
                        onClick={() =>
                          setPreviewPdf({
                            url: p.drawingUrl!,
                            title: isFa ? `نقشه فنی پروفیل ${p.ref}` : `Profile ${p.ref} Drawing`,
                            filename: p.drawingPdf || `${p.ref}.pdf`,
                          })
                        }
                      >
                        <FilePdf className="size-3.5 text-rose-500" />
                        <span>{isFa ? "پیش‌نمایش" : "Preview"}</span>
                      </Button>
                    ) : (
                      <span className="text-[10px] text-muted-foreground/60">
                        {isFa ? "بدون نقشه" : "No PDF"}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* WINDING TOOLS TABLE (Customer-style Header, Thin ScrollArea, Popover Filters, Frozen Tool & TT) */}
        <TabsContent value="tools" className="mt-0 animate-in fade-in duration-150">
          <WindingToolsTable
            tools={data.tools}
            isFa={isFa}
            onSelectTool={(t) => setSelectedTool(t)}
            hasProfile={(key) => Boolean(key && profileByRef.has(key))}
            getProfileRef={(raw) => profileByRef.get(normalizeRefKey(raw))?.ref}
            onOpenProfile={(e, raw) => {
              const prof = profileByRef.get(normalizeRefKey(raw));
              if (!prof) return false;
              openProfileCard(e, prof);
              return true;
            }}
          />
        </TabsContent>
      </Tabs>

      {/* Tool Detail Dialog with Schematic, 3D GLB Viewer, Photos & PDF Drawings */}
      <Dialog open={Boolean(selectedTool)} onOpenChange={(o) => !o && setSelectedTool(null)}>
        <DialogContent className="flex h-[86dvh] flex-col overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="flex flex-row items-center justify-between gap-3 border-b border-border px-5 py-3 shrink-0">
            <div className="min-w-0">
              <DialogTitle className="flex flex-wrap items-center gap-2 text-base">
                <span>{isFa ? "ابزار وایندینگ:" : "Winding Tool:"}</span>
                <span dir="ltr" className="font-bold text-primary">
                  {selectedTool?.tool}
                </span>
                {selectedTool?.tt && (
                  <Badge variant="outline" dir="ltr" className="text-[11px]">
                    TT: {selectedTool.tt}
                  </Badge>
                )}
                {selectedTool && (
                  <Badge variant="outline" className={`px-1.5 py-0 text-[10px] ${getStatusBadgeClass(selectedTool.status)}`}>
                    {selectedTool.status}
                  </Badge>
                )}
              </DialogTitle>
              <DialogDescription className="truncate text-xs">
                {selectedTool?.remarks || (isFa ? `مرجع ${data.documentNo}` : `Reference ${data.documentNo}`)}
              </DialogDescription>
            </div>
          </DialogHeader>

          {selectedTool && (() => {
            const models = selectedTool.models3d || [];
            const allPhotos = [
              ...(selectedTool.toolPhotos || []).map((p) => ({ ...p, group: "OU" as const })),
              ...(selectedTool.ttPhotos || []).map((p) => ({ ...p, group: "TT" as const })),
            ];
            const allDocs = [
              ...(selectedTool.toolDocs || []).map((d) => ({ ...d, group: "OU" as const })),
              ...(selectedTool.ttDocs || []).map((d) => ({ ...d, group: "TT" as const })),
            ];
            const activeModel = models.find((m) => m.url === selectedModelUrl) || models[0] || null;

            return (
              <Tabs
                value={toolDialogTab}
                onValueChange={(v) => setToolDialogTab(v as "overview" | "3d" | "photos" | "docs")}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="border-b border-border bg-muted/20 px-5 py-1.5 shrink-0">
                  <TabsList className="h-8">
                    <TabsTrigger value="overview" className="gap-1.5 px-2.5 text-xs">
                      <Shapes className="size-3.5" />
                      <span>{isFa ? "مشخصات و شماتیک" : "Overview"}</span>
                    </TabsTrigger>
                    {models.length > 0 && (
                      <TabsTrigger value="3d" className="gap-1.5 px-2.5 text-xs">
                        <Cube className="size-3.5 text-violet-600 dark:text-violet-400" />
                        <span>{isFa ? "مدل سه‌بعدی (3D)" : "3D Model"}</span>
                        <Badge variant="secondary" className="ms-0.5 px-1 py-0 text-[10px] tabular-nums">
                          {models.length}
                        </Badge>
                      </TabsTrigger>
                    )}
                    {allPhotos.length > 0 && (
                      <TabsTrigger value="photos" className="gap-1.5 px-2.5 text-xs">
                        <ImageIcon className="size-3.5 text-sky-600 dark:text-sky-400" />
                        <span>{isFa ? "تصاویر" : "Photos"}</span>
                        <Badge variant="secondary" className="ms-0.5 px-1 py-0 text-[10px] tabular-nums">
                          {allPhotos.length}
                        </Badge>
                      </TabsTrigger>
                    )}
                    {allDocs.length > 0 && (
                      <TabsTrigger value="docs" className="gap-1.5 px-2.5 text-xs">
                        <FilePdf className="size-3.5 text-rose-500" />
                        <span>{isFa ? "نقشه‌های PDF" : "Drawings"}</span>
                        <Badge variant="secondary" className="ms-0.5 px-1 py-0 text-[10px] tabular-nums">
                          {allDocs.length}
                        </Badge>
                      </TabsTrigger>
                    )}
                  </TabsList>
                </div>

                {/* Tab 1: Overview & Radial Schematic */}
                <TabsContent value="overview" className="mt-0 min-h-0 flex-1 overflow-y-auto px-5 py-4 data-[state=inactive]:hidden">
                  <div className="space-y-4">
                    <div className="rounded-lg border border-border bg-slate-50/70 p-2 dark:bg-slate-900/50">
                      <WindingAssemblySchematic
                        diaExternal={selectedTool.diaExternal}
                        diaInternal={selectedTool.diaInternal}
                        numberOfRods={selectedTool.numberOfRods}
                        recommendedWire={selectedTool.recommendedWire}
                        rods={selectedTool.rods}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
                      <div className="rounded-md border border-border px-3 py-2">
                        <div className="text-muted-foreground">{isFa ? "قطر بیرونی (OD)" : "External Dia"}</div>
                        <div dir="ltr" className="font-bold tabular-nums">
                          {selectedTool.diaExternal != null ? `${selectedTool.diaExternal} mm` : "—"}
                        </div>
                      </div>
                      <div className="rounded-md border border-border px-3 py-2">
                        <div className="text-muted-foreground">{isFa ? "قطر داخلی (ID)" : "Internal Dia"}</div>
                        <div dir="ltr" className="font-bold tabular-nums">
                          {selectedTool.diaInternal != null ? `${selectedTool.diaInternal} mm` : "—"}
                        </div>
                      </div>
                      <div className="rounded-md border border-border px-3 py-2">
                        <div className="text-muted-foreground">{isFa ? "گام راد (Pitch)" : "Pitch of Rods"}</div>
                        <div dir="ltr" className="font-bold tabular-nums">
                          {selectedTool.pitchOfRods != null ? `${selectedTool.pitchOfRods} mm` : "—"}
                        </div>
                      </div>
                      <div className="rounded-md border border-border px-3 py-2">
                        <div className="text-muted-foreground">{isFa ? "وایر پیشنهادی" : "Recommended Wire"}</div>
                        <div dir="ltr" className="font-bold">
                          {selectedTool.recommendedWire || "—"} ({selectedTool.heightOfWire ?? "—"} mm)
                        </div>
                      </div>
                      <div className="rounded-md border border-border px-3 py-2">
                        <div className="text-muted-foreground">{isFa ? "راد و تعداد" : "Rod & Count"}</div>
                        <div dir="ltr" className="font-bold">
                          {selectedTool.numberOfRods ?? "—"} × {selectedTool.rods || "—"} ({selectedTool.heightOfRod ?? "—"} mm)
                        </div>
                      </div>
                      <div className="rounded-md border border-border px-3 py-2">
                        <div className="text-muted-foreground">{isFa ? "دستگاه / تعداد" : "Machine / Qty"}</div>
                        <div dir="ltr" className="font-bold tabular-nums">
                          M{selectedTool.machineNo ?? "—"}  •  OU: {selectedTool.qty ?? 0}  •  TT: {selectedTool.ttQty ?? 0}
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 2: Interactive 3D GLB Viewer */}
                {models.length > 0 && (
                  <TabsContent value="3d" className="mt-0 flex min-h-0 flex-1 flex-col gap-2.5 p-4 data-[state=inactive]:hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {models.map((m) => (
                          <Button
                            key={m.url}
                            type="button"
                            size="xs"
                            variant={activeModel?.url === m.url ? "default" : "outline"}
                            onClick={() => setSelectedModelUrl(m.url)}
                            className="h-7 gap-1.5 text-[11px]"
                          >
                            <Badge variant="secondary" className="px-1 py-0 text-[9px] uppercase">
                              {m.kind}
                            </Badge>
                            <span dir="ltr" className="max-w-[180px] truncate">
                              {m.name}
                            </span>
                            <span dir="ltr" className="text-[10px] opacity-75 tabular-nums">
                              {m.sizeKb >= 1024 ? `${(m.sizeKb / 1024).toFixed(1)}MB` : `${Math.round(m.sizeKb)}KB`}
                            </span>
                          </Button>
                        ))}
                      </div>
                      {activeModel && (
                        <Button asChild variant="outline" size="xs" className="h-7 shrink-0">
                          <a href={activeModel.url} download={`${activeModel.name}.glb`}>
                            <DownloadSimple className="size-3.5" />
                            <span>GLB</span>
                          </a>
                        </Button>
                      )}
                    </div>
                    <div className="min-h-0 flex-1">
                      {activeModel && <DynamicToolModel3DViewer url={activeModel.url} isFa={isFa} />}
                    </div>
                  </TabsContent>
                )}

                {/* Tab 3: Tool & TT Photos Gallery */}
                {allPhotos.length > 0 && (
                  <TabsContent value="photos" className="mt-0 min-h-0 flex-1 overflow-y-auto p-5 data-[state=inactive]:hidden">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {allPhotos.map((photo) => (
                        <button
                          key={photo.url}
                          type="button"
                          onClick={() => setPreviewPhoto({ url: photo.url, title: `${photo.group} — ${photo.name}` })}
                          className="group overflow-hidden rounded-lg border border-border bg-muted/20 text-start transition-colors hover:border-primary/50"
                        >
                          <div className="relative h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                            <img
                              src={photo.url}
                              alt={photo.name}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                            <Badge className="absolute start-2 top-2 px-1.5 py-0 text-[10px]">{photo.group}</Badge>
                          </div>
                          <div dir="ltr" className="truncate px-2.5 py-1.5 text-[11px] text-muted-foreground">
                            {photo.name}
                          </div>
                        </button>
                      ))}
                    </div>
                  </TabsContent>
                )}

                {/* Tab 4: Linked PDF Drawings */}
                {allDocs.length > 0 && (
                  <TabsContent value="docs" className="mt-0 min-h-0 flex-1 overflow-y-auto p-5 data-[state=inactive]:hidden">
                    <div className="space-y-2">
                      {allDocs.map((doc) => (
                        <div
                          key={doc.url}
                          className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <FilePdf className="size-5 shrink-0 text-rose-500" />
                            <div className="min-w-0">
                              <div dir="ltr" className="truncate text-xs font-semibold text-foreground">
                                {doc.name}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {doc.group === "OU"
                                  ? isFa ? "نقشه ابزار OU" : "OU Tool Drawing"
                                  : isFa ? "نقشه ابزار TT" : "TT Tool Drawing"}
                              </div>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() =>
                                setPreviewPdf({
                                  url: doc.url,
                                  title: `${doc.group} — ${doc.name}`,
                                  filename: doc.name,
                                })
                              }
                            >
                              <span>{isFa ? "پیش‌نمایش" : "Preview"}</span>
                            </Button>
                            <Button asChild variant="ghost" size="icon-xs">
                              <a href={doc.url} download={doc.name}>
                                <DownloadSimple className="size-3.5" />
                              </a>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                )}
              </Tabs>
            );
          })()}

          <DialogFooter className="mx-0 mb-0 border-t border-border px-5 py-3 shrink-0">
            {matchedWireProfile?.drawingUrl && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setPreviewPdf({
                    url: matchedWireProfile.drawingUrl!,
                    title: isFa
                      ? `نقشه فنی وایر ${matchedWireProfile.ref}`
                      : `Wire ${matchedWireProfile.ref} Drawing`,
                    filename: matchedWireProfile.drawingPdf || `${matchedWireProfile.ref}.pdf`,
                  })
                }
              >
                <FilePdf className="size-4 text-rose-500" />
                <span>{isFa ? `نقشه وایر ${matchedWireProfile.ref}` : `Wire ${matchedWireProfile.ref} PDF`}</span>
              </Button>
            )}
            {matchedRodProfile?.drawingUrl && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setPreviewPdf({
                    url: matchedRodProfile.drawingUrl!,
                    title: isFa
                      ? `نقشه فنی راد ${matchedRodProfile.ref}`
                      : `Rod ${matchedRodProfile.ref} Drawing`,
                    filename: matchedRodProfile.drawingPdf || `${matchedRodProfile.ref}.pdf`,
                  })
                }
              >
                <FilePdf className="size-4 text-rose-500" />
                <span>{isFa ? `نقشه راد ${matchedRodProfile.ref}` : `Rod ${matchedRodProfile.ref} PDF`}</span>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Interactive High-Resolution Vector CAD Zoom & Compare Dialog */}
      <Dialog open={Boolean(inspectProfile)} onOpenChange={(o) => !o && setInspectProfile(null)}>
        <DialogContent className="flex h-[88dvh] flex-col overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="flex flex-row items-center justify-between gap-3 border-b border-border px-5 py-3 shrink-0">
            <div className="min-w-0">
              <DialogTitle className="flex flex-wrap items-center gap-2 text-base">
                <span>{isFa ? "نقشه برداری دقیق پروفیل" : "Vector CAD Profile"}</span>
                {inspectProfile && (() => {
                  const parts = splitProfileRef(inspectProfile.ref);
                  return (
                    <span dir="ltr" className="inline-flex flex-col items-start">
                      <Badge variant="outline" className="text-xs font-bold leading-tight">
                        {parts.code}
                      </Badge>
                      {parts.subtitle && (
                        <span className="mt-0.5 text-[10px] font-normal leading-none text-muted-foreground">
                          {parts.subtitle}
                        </span>
                      )}
                    </span>
                  );
                })()}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {inspectProfile
                  ? `${inspectProfile.width ?? "—"} × ${inspectProfile.height ?? "—"} mm  •  Area: ${
                      inspectProfile.sectionArea ?? "—"
                    } mm²  •  Yg: ${inspectProfile.gravityCenterY ?? "—"}  •  ${calcWeight(
                      inspectProfile
                    )} kg/m (${selectedAlloy})`
                  : ""}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 pe-6">
              {inspectTab === "svg" && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    onClick={() =>
                      setSvgZoom((z) => {
                        const next = Math.max(50, z - 25);
                        if (next <= 100) setSvgPan({ x: 0, y: 0 });
                        return next;
                      })
                    }
                  >
                    <MagnifyingGlassMinus className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={resetSvgView}
                    title={isFa ? "بازنشانی زوم" : "Reset zoom"}
                    className="h-6 min-w-[48px] px-1.5 text-xs font-medium tabular-nums"
                  >
                    {svgZoom}%
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    onClick={() => setSvgZoom((z) => Math.min(400, z + 25))}
                  >
                    <MagnifyingGlassPlus className="size-3.5" />
                  </Button>
                </>
              )}
              {inspectProfile?.drawingUrl && (
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    const p = inspectProfile;
                    setInspectProfile(null);
                    setPreviewPdf({
                      url: p.drawingUrl!,
                      title: isFa ? `مرجع PDF پروفیل ${p.ref}` : `Reference PDF — ${p.ref}`,
                      filename: p.drawingPdf || `${p.ref}.pdf`,
                    });
                  }}
                >
                  <FilePdf className="size-3.5 text-rose-500" />
                  <span>{isFa ? "مقایسه با PDF" : "Compare PDF"}</span>
                </Button>
              )}
            </div>
          </DialogHeader>
          <Tabs
            value={inspectTab}
            onValueChange={(v) => setInspectTab(v as "svg" | "table")}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="border-b border-border bg-muted/20 px-5 py-1.5 shrink-0">
              <TabsList className="h-8">
                <TabsTrigger value="svg" className="gap-1.5 text-xs">
                  <Shapes className="size-3.5" />
                  <span>{isFa ? "نمای وکتور (SVG)" : "Vector Drawing (SVG)"}</span>
                </TabsTrigger>
                <TabsTrigger value="table" className="gap-1.5 text-xs">
                  <TableIcon className="size-3.5" />
                  <span>{isFa ? "اطلاعات جدولی PDF" : "PDF Table Data"}</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent
              value="svg"
              className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
            >
              <div
                onWheel={(e) => {
                  e.preventDefault();
                  const delta = e.deltaY < 0 ? 20 : -20;
                  setSvgZoom((z) => {
                    const next = Math.min(400, Math.max(50, z + delta));
                    if (next <= 100) setSvgPan({ x: 0, y: 0 });
                    return next;
                  });
                }}
                onDoubleClick={() => {
                  if (svgZoom > 100) {
                    resetSvgView();
                  } else {
                    setSvgZoom(200);
                  }
                }}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setSvgDragging(true);
                  svgDragStartRef.current = {
                    x: e.clientX,
                    y: e.clientY,
                    panX: svgPan.x,
                    panY: svgPan.y,
                  };
                }}
                onPointerMove={(e) => {
                  if (!svgDragStartRef.current) return;
                  const dx = e.clientX - svgDragStartRef.current.x;
                  const dy = e.clientY - svgDragStartRef.current.y;
                  setSvgPan({
                    x: svgDragStartRef.current.panX + dx,
                    y: svgDragStartRef.current.panY + dy,
                  });
                }}
                onPointerUp={(e) => {
                  if (svgDragStartRef.current) {
                    try {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    } catch {}
                  }
                  svgDragStartRef.current = null;
                  setSvgDragging(false);
                }}
                onPointerCancel={() => {
                  svgDragStartRef.current = null;
                  setSvgDragging(false);
                }}
                className={`relative flex flex-1 select-none items-center justify-center overflow-hidden bg-white p-6 dark:bg-slate-950 ${
                  svgDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                <div
                  style={{
                    transform: `translate(${svgPan.x}px, ${svgPan.y}px) scale(${svgZoom / 100})`,
                    transformOrigin: "center center",
                  }}
                  className={`flex h-full w-full items-center justify-center ${
                    svgDragging ? "" : "transition-transform duration-100 ease-out"
                  }`}
                >
                  {inspectProfile?.svgUrl ? (
                    <img
                      src={inspectProfile.svgUrl}
                      alt={`${inspectProfile.ref} enlarged vector CAD drawing`}
                      draggable={false}
                      className="max-h-full max-w-full object-contain dark:brightness-110 dark:contrast-105 dark:[filter:invert(0.92)_hue-rotate(180deg)]"
                    />
                  ) : inspectProfile ? (
                    <div className="flex h-full w-full max-w-lg items-center justify-center">
                      <ProfileSchematicSvg
                        category={inspectProfile.category}
                        profileRef={inspectProfile.ref}
                        width={inspectProfile.width}
                        height={inspectProfile.height}
                        sectionArea={inspectProfile.sectionArea}
                        gravityCenterY={inspectProfile.gravityCenterY}
                        className="h-80 w-full"
                      />
                    </div>
                  ) : null}
                </div>
                <div className="pointer-events-none absolute bottom-2.5 start-3 rounded-md border border-border/60 bg-background/85 px-2 py-0.5 text-[10px] text-muted-foreground backdrop-blur-xs">
                  {isFa
                    ? "اسکرول: زوم • درگ: جابه‌جایی • دبل‌کلیک: زوم سریع"
                    : "Scroll: zoom • Drag: pan • Double-click: quick zoom"}
                </div>
              </div>
            </TabsContent>

            <TabsContent
              value="table"
              className="mt-0 min-h-0 flex-1 overflow-y-auto p-5 data-[state=inactive]:hidden"
            >
              {inspectProfile?.pdfData ? (
                <div className="space-y-5" dir="ltr">
                  {/* Title Block Summary */}
                  <div className="overflow-hidden rounded-lg border border-border">
                    <div className="border-b border-border bg-muted/40 px-3.5 py-2 text-xs font-semibold">
                      {isFa ? "مشخصات نقشه (Title Block)" : "Drawing Title Block"}
                    </div>
                    <table className="w-full text-xs">
                      <tbody className="divide-y divide-border">
                        <tr className="bg-background">
                          <th className="w-40 px-3.5 py-2 text-left font-medium text-muted-foreground">Title</th>
                          <td className="px-3.5 py-2 font-medium">{inspectProfile.pdfData.title || "—"}</td>
                          <th className="w-40 px-3.5 py-2 text-left font-medium text-muted-foreground">Drawing No.</th>
                          <td className="px-3.5 py-2 font-mono">{inspectProfile.pdfData.drawingNo || inspectProfile.ref}</td>
                        </tr>
                        <tr className="bg-background">
                          <th className="px-3.5 py-2 text-left font-medium text-muted-foreground">Revision</th>
                          <td className="px-3.5 py-2">{inspectProfile.pdfData.rev ?? inspectProfile.rev ?? "—"}</td>
                          <th className="px-3.5 py-2 text-left font-medium text-muted-foreground">Material / Scale</th>
                          <td className="px-3.5 py-2">
                            {inspectProfile.pdfData.material || "—"} / {inspectProfile.pdfData.scale || "—"}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Extracted Technical Properties */}
                  {inspectProfile.pdfData.properties?.length > 0 && (
                    <div className="overflow-hidden rounded-lg border border-border">
                      <div className="border-b border-border bg-muted/40 px-3.5 py-2 text-xs font-semibold">
                        {isFa ? "مشخصات فنی استخراج‌شده از PDF" : "Extracted Technical Properties"}
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-border bg-muted/20 text-left text-muted-foreground">
                            <th className="w-1/2 px-3.5 py-2 font-medium">Property</th>
                            <th className="w-1/2 px-3.5 py-2 font-medium">Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {inspectProfile.pdfData.properties.map((row, idx) => (
                            <tr key={`${row.label}-${idx}`} className="bg-background hover:bg-muted/20">
                              <td className="px-3.5 py-2 text-muted-foreground">{row.label}</td>
                              <td className="px-3.5 py-2 font-medium tabular-nums">{row.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* General Tolerance Table (ISO 2768 & 1101) */}
                  {inspectProfile.pdfData.toleranceTable && (
                    <div className="overflow-hidden rounded-lg border border-border">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3.5 py-2">
                        <span className="text-xs font-semibold">
                          {inspectProfile.pdfData.toleranceTable.title}
                        </span>
                        {inspectProfile.pdfData.toleranceTable.specNote && (
                          <span className="text-[10px] text-muted-foreground">
                            {inspectProfile.pdfData.toleranceTable.specNote}
                          </span>
                        )}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-[11px] tabular-nums">
                          <thead>
                            <tr className="border-b border-border bg-muted/20 text-center text-muted-foreground">
                              <th className="sticky left-0 bg-muted/30 px-2.5 py-1.5 text-left font-medium whitespace-nowrap">
                                Dimension (mm)
                              </th>
                              {inspectProfile.pdfData.toleranceTable.columns.map((col) => (
                                <th key={col} className="px-2 py-1.5 font-medium whitespace-nowrap">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {inspectProfile.pdfData.toleranceTable.rows.map((row) => (
                              <tr key={row.label} className="bg-background hover:bg-muted/20">
                                <th className="sticky left-0 bg-background px-2.5 py-1.5 text-left font-medium text-muted-foreground whitespace-nowrap">
                                  {row.label}
                                </th>
                                {row.values.map((val, idx) => (
                                  <td key={idx} className="px-2 py-1.5 text-center whitespace-nowrap">
                                    {val}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Technical Notes */}
                  {inspectProfile.pdfData.notes?.length > 0 && (
                    <div className="overflow-hidden rounded-lg border border-border">
                      <div className="border-b border-border bg-muted/40 px-3.5 py-2 text-xs font-semibold">
                        {isFa ? "یادداشت‌های فنی" : "Technical Notes"}
                      </div>
                      <ul className="divide-y divide-border text-xs">
                        {inspectProfile.pdfData.notes.map((note, idx) => (
                          <li key={idx} className="bg-background px-3.5 py-2 leading-relaxed">
                            {note}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Revision History Table */}
                  {inspectProfile.pdfData.revisions?.length > 0 && (
                    <div className="overflow-hidden rounded-lg border border-border">
                      <div className="border-b border-border bg-muted/40 px-3.5 py-2 text-xs font-semibold">
                        {isFa ? "تاریخچه ویرایش‌ها (Revisions)" : "Revision History"}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-border bg-muted/20 text-left text-muted-foreground">
                              <th className="px-3 py-2 font-medium">Rev</th>
                              <th className="px-3 py-2 font-medium">Date</th>
                              <th className="px-3 py-2 font-medium">Description / Object</th>
                              <th className="px-3 py-2 font-medium">Drawn By</th>
                              <th className="px-3 py-2 font-medium">Checked</th>
                              <th className="px-3 py-2 font-medium">Approved</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {inspectProfile.pdfData.revisions.map((rev, idx) => (
                              <tr key={idx} className="bg-background hover:bg-muted/20">
                                <td className="px-3 py-2 font-mono font-medium">{rev.rev || "—"}</td>
                                <td className="px-3 py-2 tabular-nums whitespace-nowrap">{rev.date || "—"}</td>
                                <td className="px-3 py-2">{rev.object || "—"}</td>
                                <td className="px-3 py-2 whitespace-nowrap">{rev.drawnBy || "—"}</td>
                                <td className="px-3 py-2 whitespace-nowrap">{rev.checkedBy || "—"}</td>
                                <td className="px-3 py-2 whitespace-nowrap">{rev.approvedBy || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-48 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                  <TableIcon className="size-8 opacity-40" />
                  <p>
                    {isFa
                      ? "اطلاعات جدولی برای این پروفیل ثبت نشده است."
                      : "No extracted PDF table data is available for this profile."}
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Fullscreen Photo Preview Dialog */}
      <Dialog open={Boolean(previewPhoto)} onOpenChange={(o) => !o && setPreviewPhoto(null)}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="border-b border-border px-5 py-3">
            <DialogTitle dir="ltr" className="truncate text-sm font-semibold">
              {previewPhoto?.title}
            </DialogTitle>
          </DialogHeader>
          {previewPhoto && (
            <div className="flex max-h-[78dvh] items-center justify-center bg-slate-950 p-2">
              <img
                src={previewPhoto.url}
                alt={previewPhoto.title}
                className="max-h-[74dvh] max-w-full rounded object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* In-Page PDF Preview Dialog (Powered by Mozilla PDF.js — same as Products & Forms) */}
      <Dialog open={Boolean(previewPdf)} onOpenChange={(o) => !o && setPreviewPdf(null)}>
        <DialogContent className="flex h-[90dvh] flex-col overflow-hidden p-0 sm:max-w-5xl">
          <DialogHeader className="flex flex-row items-center justify-between gap-3 border-b border-border px-5 py-3 shrink-0">
            <div className="min-w-0">
              <DialogTitle className="truncate text-base">{previewPdf?.title}</DialogTitle>
              <DialogDescription dir="ltr" className="truncate text-xs">
                {previewPdf?.filename}
              </DialogDescription>
            </div>
            {previewPdf && (
              <div className="flex items-center gap-1.5 shrink-0 pe-6">
                <Button asChild variant="outline" size="xs">
                  <a href={previewPdf.url} target="_blank" rel="noopener noreferrer">
                    <ArrowSquareOut className="size-3.5" />
                    <span>{isFa ? "تب جدید" : "New Tab"}</span>
                  </a>
                </Button>
                <Button asChild variant="outline" size="xs">
                  <a href={previewPdf.url} download={previewPdf.filename}>
                    <DownloadSimple className="size-3.5" />
                    <span>{isFa ? "دانلود" : "Download"}</span>
                  </a>
                </Button>
              </div>
            )}
          </DialogHeader>
          <div className="min-h-0 flex-1 bg-slate-100 p-3 dark:bg-slate-900">
            <DynamicPdfjsViewer
              file={previewPdf?.url ?? null}
              filename={previewPdf?.filename || "drawing.pdf"}
              isFa={isFa}
              defaultZoomMode="fit-page"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
