"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import {
  ArrowCounterClockwise,
  ArrowSquareOut,
  CheckCircle,
  Cube,
  DownloadSimple,
  FileDashed,
  FilePdf,
  GearSix,
  Image as ImageIcon,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Shapes,
  SpinnerGap,
  SquaresFour,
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
import { DwgPreviewViewer } from "./DwgPreviewViewer";
import { DynamicToolModel3DViewer } from "./DynamicToolModel3DViewer";
import { ProfilesTable } from "./ProfilesTable";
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
  originalName?: string;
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
  blockDwg?: ToolAssetLink | null;
  blockDxf?: ToolAssetLink | null;
  blockPic?: ToolAssetLink | null;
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
  drawingPdfs?: Array<{ name: string; url: string; label?: string }> | null;
  dwgFile?: string | null;
  dwgUrl?: string | null;
  dxfFile?: string | null;
  dxfUrl?: string | null;
  dwgOriginalName?: string | null;
  svgUrl?: string | null;
  svgFile?: string | null;
  pdfData?: PdfTableData | null;
  widthTol?: string | null;
  heightTol?: string | null;
  moduleMm3?: number | null;
  inertiaMm4?: number | null;
  screenTypes?: string[];
  equivalents?: {
    johnson?: string;
    trislot?: string;
    proslot?: string;
    shengda?: string;
  } | null;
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
  const [selectedAlloy, setSelectedAlloy] = useState("Stainless Steel");
  const [alloyNotice, setAlloyNotice] = useState<{
    name: string;
    density: number;
    phase: "calculating" | "done";
    progress: number;
  } | null>(null);
  const alloyNoticeTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const [selectedTool, setSelectedTool] = useState<WindingToolItem | null>(null);
  const [toolDialogTab, setToolDialogTab] = useState<"overview" | "dwg" | "3d" | "photos" | "docs">("overview");
  const [selectedToolPdfUrl, setSelectedToolPdfUrl] = useState<string | null>(null);
  const [selectedModelUrl, setSelectedModelUrl] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; title: string } | null>(null);
  const [previewDwg, setPreviewDwg] = useState<{
    url: string;
    dxfUrl?: string | null;
    name: string;
    title: string;
    picUrl?: string | null;
    originalName?: string | null;
  } | null>(null);
  const [previewPdf, setPreviewPdf] = useState<{
    url: string;
    title: string;
    filename: string;
  } | null>(null);
  const [inspectProfile, setInspectProfile] = useState<RodWireProfile | null>(null);
  const [inspectTab, setInspectTab] = useState<"svg" | "dwg" | "pdf" | "table">("svg");
  const [selectedInspectPdfUrl, setSelectedInspectPdfUrl] = useState<string | null>(null);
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
    setSelectedInspectPdfUrl(null);
    setSvgPan({ x: 0, y: 0 });
    setSvgDragging(false);
    svgDragStartRef.current = null;
  }, [inspectProfile]);

  useEffect(() => {
    setToolDialogTab("overview");
    setSelectedToolPdfUrl(null);
    setSvgZoom(150);
    setSvgPan({ x: 0, y: 0 });
    setSvgDragging(false);
    svgDragStartRef.current = null;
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
                  title: "Profiles List",
                  filename: "Profiles List.pdf",
                })
              }
            >
              <FilePdf className="size-3.5 text-rose-500" />
              <span>Profiles List</span>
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

        {/* ROD & WIRE PROFILES (Unified Cards matching Profile style & Table matching Tools style) */}
        <TabsContent value="profiles" className="mt-0 animate-in fade-in duration-150">
          <ProfilesTable
            profiles={data.profiles}
            isFa={isFa}
            categoryLabels={CATEGORY_LABELS}
            activeDensity={activeDensity}
            calcWeight={calcWeight}
            onSelectProfile={(p) => {
              setSvgZoom(100);
              setInspectProfile(p);
            }}
            onPreviewPdf={(p) => {
              if (!p.drawingUrl) return;
              setPreviewPdf({
                url: p.drawingUrl,
                title: isFa ? `نقشه فنی پروفیل ${p.ref}` : `Profile ${p.ref} Drawing`,
                filename: p.drawingPdf || `${p.ref}.pdf`,
              });
            }}
          />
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
            <div className="flex items-center gap-1.5 shrink-0 pe-6">
              {toolDialogTab === "overview" && (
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
            const pdfDocs: Array<{
              url: string;
              name: string;
              label: string;
              group: "Tool" | "TT" | "Wire" | "Rod";
            }> = [];
            const seenPdfUrls = new Set<string>();
            const pushPdf = (
              url: string,
              name: string,
              label: string,
              group: "Tool" | "TT" | "Wire" | "Rod"
            ) => {
              if (!url || seenPdfUrls.has(url)) return;
              seenPdfUrls.add(url);
              pdfDocs.push({ url, name, label, group });
            };
            for (const d of selectedTool.toolDocs || []) {
              if ((d.ext || "").toLowerCase() === "pdf") {
                pushPdf(d.url, d.name, d.name, "Tool");
              }
            }
            for (const d of selectedTool.ttDocs || []) {
              if ((d.ext || "").toLowerCase() === "pdf") {
                pushPdf(d.url, d.name, d.name, "TT");
              }
            }
            if (matchedWireProfile?.drawingPdfs?.length) {
              for (const d of matchedWireProfile.drawingPdfs) {
                pushPdf(d.url, d.name, d.label || matchedWireProfile.ref, "Wire");
              }
            } else if (matchedWireProfile?.drawingUrl) {
              const name = matchedWireProfile.drawingPdf || `${matchedWireProfile.ref}.pdf`;
              pushPdf(matchedWireProfile.drawingUrl, name, matchedWireProfile.ref, "Wire");
            }
            if (matchedRodProfile?.drawingPdfs?.length) {
              for (const d of matchedRodProfile.drawingPdfs) {
                pushPdf(d.url, d.name, d.label || matchedRodProfile.ref, "Rod");
              }
            } else if (matchedRodProfile?.drawingUrl) {
              const name = matchedRodProfile.drawingPdf || `${matchedRodProfile.ref}.pdf`;
              pushPdf(matchedRodProfile.drawingUrl, name, matchedRodProfile.ref, "Rod");
            }
            const activeToolPdf =
              pdfDocs.find((d) => d.url === selectedToolPdfUrl) || pdfDocs[0] || null;
            const firstExtraDwg = allDocs.find((d) => (d.ext || "").toLowerCase() === "dwg") || null;
            const activeDwg = selectedTool.blockDwg || firstExtraDwg;
            const activeDwgPic = selectedTool.blockPic?.url || null;
            const hasDwgTab = Boolean(activeDwg || activeDwgPic);
            const activeModel = models.find((m) => m.url === selectedModelUrl) || models[0] || null;

            return (
              <Tabs
                value={toolDialogTab}
                onValueChange={(v) => setToolDialogTab(v as "overview" | "dwg" | "3d" | "photos" | "docs")}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="border-b border-border bg-muted/20 px-5 py-1.5 shrink-0">
                  <TabsList className="h-8">
                    <TabsTrigger value="overview" className="gap-1.5 px-2.5 text-xs">
                      <Shapes className="size-3.5" />
                      <span>{isFa ? "مشخصات و شماتیک" : "Overview"}</span>
                    </TabsTrigger>
                    {hasDwgTab && (
                      <TabsTrigger value="dwg" className="gap-1.5 px-2.5 text-xs">
                        <FileDashed className="size-3.5 text-sky-600 dark:text-sky-400" />
                        <span>{isFa ? "نقشه DWG" : "DWG Drawing"}</span>
                      </TabsTrigger>
                    )}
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
                    {pdfDocs.length > 0 && (
                      <TabsTrigger value="docs" className="gap-1.5 px-2.5 text-xs">
                        <FilePdf className="size-3.5 text-rose-500" />
                        <span>{isFa ? "نقشه‌های PDF" : "PDF Drawings"}</span>
                        <Badge variant="secondary" className="ms-0.5 px-1 py-0 text-[10px] tabular-nums">
                          {pdfDocs.length}
                        </Badge>
                      </TabsTrigger>
                    )}
                  </TabsList>
                </div>

                {/* Tab 1: Overview & Interactive Zoomable Radial Schematic */}
                <TabsContent value="overview" className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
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
                    className={`relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden bg-white p-6 dark:bg-slate-950 ${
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
                      <div className="flex h-full w-full max-w-3xl items-center justify-center [&_svg]:max-h-full [&_svg]:w-full">
                        <WindingAssemblySchematic
                          diaExternal={selectedTool.diaExternal}
                          diaInternal={selectedTool.diaInternal}
                          numberOfRods={selectedTool.numberOfRods}
                          recommendedWire={selectedTool.recommendedWire}
                          rods={selectedTool.rods}
                        />
                      </div>
                    </div>
                    <div className="pointer-events-none absolute bottom-2.5 start-3 rounded-md border border-border/60 bg-background/85 px-2 py-0.5 text-[10px] text-muted-foreground backdrop-blur-xs">
                      {isFa
                        ? "اسکرول: زوم • درگ: جابه‌جایی • دبل‌کلیک: زوم سریع"
                        : "Scroll: zoom • Drag: pan • Double-click: quick zoom"}
                    </div>
                  </div>

                  <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-border bg-muted/20 px-4 py-2.5 text-xs sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-md border border-border bg-background px-2.5 py-1.5">
                      <div className="text-[10px] text-muted-foreground">{isFa ? "قطر بیرونی (OD)" : "External Dia"}</div>
                      <div dir="ltr" className="font-bold tabular-nums">
                        {selectedTool.diaExternal != null ? `${selectedTool.diaExternal} mm` : "—"}
                      </div>
                    </div>
                    <div className="rounded-md border border-border bg-background px-2.5 py-1.5">
                      <div className="text-[10px] text-muted-foreground">{isFa ? "قطر داخلی (ID)" : "Internal Dia"}</div>
                      <div dir="ltr" className="font-bold tabular-nums">
                        {selectedTool.diaInternal != null ? `${selectedTool.diaInternal} mm` : "—"}
                      </div>
                    </div>
                    <div className="rounded-md border border-border bg-background px-2.5 py-1.5">
                      <div className="text-[10px] text-muted-foreground">{isFa ? "گام راد (Pitch)" : "Pitch of Rods"}</div>
                      <div dir="ltr" className="font-bold tabular-nums">
                        {selectedTool.pitchOfRods != null ? `${selectedTool.pitchOfRods} mm` : "—"}
                      </div>
                    </div>
                    <div className="rounded-md border border-border bg-background px-2.5 py-1.5">
                      <div className="text-[10px] text-muted-foreground">{isFa ? "وایر پیشنهادی" : "Wire"}</div>
                      <div dir="ltr" className="truncate font-bold">
                        {selectedTool.recommendedWire || "—"} ({selectedTool.heightOfWire ?? "—"})
                      </div>
                    </div>
                    <div className="rounded-md border border-border bg-background px-2.5 py-1.5">
                      <div className="text-[10px] text-muted-foreground">{isFa ? "راد و تعداد" : "Rod & Count"}</div>
                      <div dir="ltr" className="truncate font-bold">
                        {selectedTool.numberOfRods ?? "—"} × {selectedTool.rods || "—"}
                      </div>
                    </div>
                    <div className="rounded-md border border-border bg-background px-2.5 py-1.5">
                      <div className="text-[10px] text-muted-foreground">{isFa ? "دستگاه / تعداد" : "Machine / Qty"}</div>
                      <div dir="ltr" className="truncate font-bold tabular-nums">
                        M{selectedTool.machineNo ?? "—"} • {selectedTool.qty ?? 0}/{selectedTool.ttQty ?? 0}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 1b: Fast Lightweight DWG / CAD Block Viewer */}
                {hasDwgTab && (
                  <TabsContent value="dwg" className="mt-0 flex min-h-0 flex-1 flex-col p-4 data-[state=inactive]:hidden">
                    {activeDwg ? (
                      <DwgPreviewViewer
                        dwgUrl={activeDwg.url}
                        dxfUrl={selectedTool.blockDxf?.url || null}
                        dwgName={activeDwg.name}
                        picUrl={activeDwgPic}
                        originalName={activeDwg.originalName}
                        isFa={isFa}
                      />
                    ) : activeDwgPic ? (
                      <div className="flex h-full items-center justify-center overflow-hidden rounded-lg border border-border bg-white p-4">
                        <img
                          src={activeDwgPic}
                          alt={`${selectedTool.tool} CAD block`}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    ) : null}
                  </TabsContent>
                )}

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

                {/* Tab 4: Embedded PDF Drawings Viewer */}
                {pdfDocs.length > 0 && (
                  <TabsContent value="docs" className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
                    {toolDialogTab === "docs" && activeToolPdf && (
                      <div className="flex min-h-0 flex-1 flex-col">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/20 px-4 py-2 shrink-0">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            {pdfDocs.length > 1 ? (
                              pdfDocs.map((doc) => {
                                const active = doc.url === activeToolPdf.url;
                                return (
                                  <Button
                                    key={doc.url}
                                    type="button"
                                    variant={active ? "default" : "outline"}
                                    size="xs"
                                    onClick={() => setSelectedToolPdfUrl(doc.url)}
                                    className="max-w-[240px]"
                                  >
                                    <Badge
                                      variant={active ? "secondary" : "outline"}
                                      className="h-4 px-1 text-[9px] leading-none shrink-0"
                                    >
                                      {doc.group}
                                    </Badge>
                                    <span dir="ltr" className="truncate">
                                      {doc.label}
                                    </span>
                                  </Button>
                                );
                              })
                            ) : (
                              <div className="flex min-w-0 items-center gap-1.5">
                                <Badge variant="outline" className="h-4 px-1 text-[9px] leading-none shrink-0">
                                  {activeToolPdf.group}
                                </Badge>
                                <span dir="ltr" className="truncate font-mono text-xs text-muted-foreground">
                                  {activeToolPdf.name}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <Button asChild variant="outline" size="xs">
                              <a href={activeToolPdf.url} target="_blank" rel="noopener noreferrer">
                                <ArrowSquareOut className="size-3.5" />
                                <span>{isFa ? "تب جدید" : "New Tab"}</span>
                              </a>
                            </Button>
                            <Button asChild variant="outline" size="xs">
                              <a href={activeToolPdf.url} download={activeToolPdf.name}>
                                <DownloadSimple className="size-3.5" />
                                <span>{isFa ? "دانلود" : "Download"}</span>
                              </a>
                            </Button>
                          </div>
                        </div>
                        <div className="min-h-0 flex-1 bg-slate-100 p-3 dark:bg-slate-900">
                          <DynamicPdfjsViewer
                            file={activeToolPdf.url}
                            filename={activeToolPdf.name}
                            isFa={isFa}
                            defaultZoomMode="fit-page"
                          />
                        </div>
                      </div>
                    )}
                  </TabsContent>
                )}
              </Tabs>
            );
          })()}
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
            </div>
          </DialogHeader>
          {(() => {
            const inspectPdfs = inspectProfile
              ? inspectProfile.drawingPdfs && inspectProfile.drawingPdfs.length > 0
                ? inspectProfile.drawingPdfs.map((d) => ({
                    url: d.url,
                    filename: d.name,
                    label: d.label || d.name,
                    title: isFa
                      ? `مرجع PDF پروفیل ${inspectProfile.ref} — ${d.label || d.name}`
                      : `Reference PDF — ${inspectProfile.ref} (${d.label || d.name})`,
                  }))
                : inspectProfile.drawingUrl
                  ? [
                      {
                        url: inspectProfile.drawingUrl,
                        filename: inspectProfile.drawingPdf || `${inspectProfile.ref}.pdf`,
                        label: inspectProfile.drawingPdf || `${inspectProfile.ref}.pdf`,
                        title: isFa
                          ? `مرجع PDF پروفیل ${inspectProfile.ref}`
                          : `Reference PDF — ${inspectProfile.ref}`,
                      },
                    ]
                  : []
              : [];
            const activeInspectPdf =
              inspectPdfs.find((d) => d.url === selectedInspectPdfUrl) || inspectPdfs[0] || null;
            return (
          <Tabs
            value={inspectTab}
            onValueChange={(v) => setInspectTab(v as "svg" | "dwg" | "pdf" | "table")}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="border-b border-border bg-muted/20 px-5 py-1.5 shrink-0">
              <TabsList className="h-8">
                <TabsTrigger value="svg" className="gap-1.5 text-xs">
                  <Shapes className="size-3.5" />
                  <span>{isFa ? "نمای وکتور (SVG)" : "Vector Drawing (SVG)"}</span>
                </TabsTrigger>
                {inspectProfile?.dwgUrl && (
                  <TabsTrigger value="dwg" className="gap-1.5 text-xs">
                    <FileDashed className="size-3.5 text-sky-600 dark:text-sky-400" />
                    <span>As-Built DWG</span>
                  </TabsTrigger>
                )}
                {inspectPdfs.length > 0 && (
                  <TabsTrigger value="pdf" className="gap-1.5 text-xs">
                    <FilePdf className="size-3.5 text-rose-500" />
                    <span>{isFa ? "Source PDF" : "Source PDF"}</span>
                    {inspectPdfs.length > 1 && (
                      <Badge variant="secondary" className="h-4 px-1 text-[10px] leading-none">
                        {inspectPdfs.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                )}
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

            {inspectProfile?.dwgUrl && (
              <TabsContent
                value="dwg"
                className="mt-0 flex min-h-0 flex-1 flex-col p-3 data-[state=inactive]:hidden"
              >
                {inspectTab === "dwg" && (
                  <DwgPreviewViewer
                    dwgUrl={inspectProfile.dwgUrl}
                    dxfUrl={inspectProfile.dxfUrl || null}
                    dwgName={inspectProfile.dwgFile || `${inspectProfile.ref}.dwg`}
                    originalName={inspectProfile.dwgOriginalName}
                    isFa={isFa}
                  />
                )}
              </TabsContent>
            )}

            {inspectPdfs.length > 0 && (
              <TabsContent
                value="pdf"
                className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
              >
                {inspectTab === "pdf" && activeInspectPdf && (
                  <div className="flex min-h-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/20 px-4 py-2 shrink-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        {inspectPdfs.length > 1 ? (
                          inspectPdfs.map((doc) => {
                            const active = doc.url === activeInspectPdf.url;
                            return (
                              <Button
                                key={doc.url}
                                type="button"
                                variant={active ? "default" : "outline"}
                                size="xs"
                                onClick={() => setSelectedInspectPdfUrl(doc.url)}
                                className="max-w-[220px]"
                              >
                                <FilePdf className={active ? "size-3.5" : "size-3.5 text-rose-500"} />
                                <span dir="ltr" className="truncate">
                                  {doc.label}
                                </span>
                              </Button>
                            );
                          })
                        ) : (
                          <span dir="ltr" className="truncate font-mono text-xs text-muted-foreground">
                            {activeInspectPdf.filename}
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button asChild variant="outline" size="xs">
                          <a href={activeInspectPdf.url} target="_blank" rel="noopener noreferrer">
                            <ArrowSquareOut className="size-3.5" />
                            <span>{isFa ? "تب جدید" : "New Tab"}</span>
                          </a>
                        </Button>
                        <Button asChild variant="outline" size="xs">
                          <a href={activeInspectPdf.url} download={activeInspectPdf.filename}>
                            <DownloadSimple className="size-3.5" />
                            <span>{isFa ? "دانلود" : "Download"}</span>
                          </a>
                        </Button>
                      </div>
                    </div>
                    <div className="min-h-0 flex-1 bg-slate-100 p-3 dark:bg-slate-900">
                      <DynamicPdfjsViewer
                        file={activeInspectPdf.url}
                        filename={activeInspectPdf.filename}
                        isFa={isFa}
                        defaultZoomMode="fit-page"
                      />
                    </div>
                  </div>
                )}
              </TabsContent>
            )}

            <TabsContent
              value="table"
              className="mt-0 min-h-0 flex-1 overflow-y-auto p-5 data-[state=inactive]:hidden"
            >
              {inspectProfile &&
              (inspectProfile.pdfData ||
                inspectProfile.widthTol ||
                inspectProfile.heightTol ||
                inspectProfile.moduleMm3 != null ||
                inspectProfile.inertiaMm4 != null ||
                (inspectProfile.screenTypes && inspectProfile.screenTypes.length > 0) ||
                inspectProfile.equivalents) ? (
                <div className="space-y-5" dir="ltr">
                  {/* V-Wire Catalog Engineering Data & Cross-References */}
                  {(inspectProfile.widthTol ||
                    inspectProfile.heightTol ||
                    inspectProfile.moduleMm3 != null ||
                    inspectProfile.inertiaMm4 != null ||
                    (inspectProfile.screenTypes && inspectProfile.screenTypes.length > 0) ||
                    inspectProfile.equivalents) && (
                    <div className="overflow-hidden rounded-lg border border-border">
                      <div className="border-b border-border bg-muted/40 px-3.5 py-2 text-xs font-semibold">
                        {isFa ? "مشخصات فنی کاتالوگ و معادل‌ها (V-Wire)" : "Engineering Specs & Equivalents"}
                      </div>
                      <table className="w-full text-xs">
                        <tbody className="divide-y divide-border">
                          <tr className="bg-background">
                            <th className="w-40 px-3.5 py-2 text-left font-medium text-muted-foreground">Width (tol.)</th>
                            <td className="px-3.5 py-2 font-medium tabular-nums">
                              {inspectProfile.width ?? "—"} mm{inspectProfile.widthTol ? ` (${inspectProfile.widthTol})` : ""}
                            </td>
                            <th className="w-40 px-3.5 py-2 text-left font-medium text-muted-foreground">Height (tol.)</th>
                            <td className="px-3.5 py-2 font-medium tabular-nums">
                              {inspectProfile.height ?? "—"} mm{inspectProfile.heightTol ? ` (${inspectProfile.heightTol})` : ""}
                            </td>
                          </tr>
                          {(inspectProfile.moduleMm3 != null || inspectProfile.inertiaMm4 != null) && (
                            <tr className="bg-background">
                              <th className="px-3.5 py-2 text-left font-medium text-muted-foreground">Section Modulus</th>
                              <td className="px-3.5 py-2 font-medium tabular-nums">
                                {inspectProfile.moduleMm3 != null ? `${inspectProfile.moduleMm3} mm³` : "—"}
                              </td>
                              <th className="px-3.5 py-2 text-left font-medium text-muted-foreground">Moment of Inertia (I)</th>
                              <td className="px-3.5 py-2 font-medium tabular-nums">
                                {inspectProfile.inertiaMm4 != null ? `${inspectProfile.inertiaMm4} mm⁴` : "—"}
                              </td>
                            </tr>
                          )}
                          {inspectProfile.screenTypes && inspectProfile.screenTypes.length > 0 && (
                            <tr className="bg-background">
                              <th className="px-3.5 py-2 text-left font-medium text-muted-foreground">Screen Usage</th>
                              <td className="px-3.5 py-2" colSpan={3}>
                                {inspectProfile.screenTypes.join(" / ")}
                              </td>
                            </tr>
                          )}
                          {inspectProfile.equivalents && (
                            <tr className="bg-background">
                              <th className="px-3.5 py-2 text-left font-medium text-muted-foreground">Equivalents</th>
                              <td className="px-3.5 py-2" colSpan={3}>
                                <div className="flex flex-wrap gap-1.5">
                                  {inspectProfile.equivalents.johnson && (
                                    <Badge variant="outline" className="text-[11px] font-medium">
                                      Johnson: {inspectProfile.equivalents.johnson}
                                    </Badge>
                                  )}
                                  {inspectProfile.equivalents.trislot && (
                                    <Badge variant="outline" className="text-[11px] font-medium">
                                      TriSlot: {inspectProfile.equivalents.trislot}
                                    </Badge>
                                  )}
                                  {inspectProfile.equivalents.proslot && (
                                    <Badge variant="outline" className="text-[11px] font-medium">
                                      ProSlot: {inspectProfile.equivalents.proslot}
                                    </Badge>
                                  )}
                                  {inspectProfile.equivalents.shengda && (
                                    <Badge variant="outline" className="text-[11px] font-medium">
                                      Shengda: {inspectProfile.equivalents.shengda}
                                    </Badge>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {inspectProfile.pdfData && (
                    <>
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
                    </>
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
            );
          })()}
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

      {/* Fast Lightweight DWG Preview Dialog */}
      <Dialog open={Boolean(previewDwg)} onOpenChange={(o) => !o && setPreviewDwg(null)}>
        <DialogContent className="flex h-[92dvh] w-[96vw] max-w-[96vw] flex-col overflow-hidden p-0 sm:max-w-[94vw] xl:max-w-7xl">
          <DialogHeader className="border-b border-border px-5 py-3 shrink-0">
            <DialogTitle className="truncate text-base">{previewDwg?.title}</DialogTitle>
            <DialogDescription dir="ltr" className="truncate text-xs font-mono">
              {previewDwg?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 p-3">
            {previewDwg && (
              <DwgPreviewViewer
                dwgUrl={previewDwg.url}
                dxfUrl={previewDwg.dxfUrl || null}
                dwgName={previewDwg.name}
                picUrl={previewDwg.picUrl}
                originalName={previewDwg.originalName}
                isFa={isFa}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* In-Page PDF Preview Dialog */}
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
