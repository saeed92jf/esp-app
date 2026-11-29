"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderKanban,
  Send,
  SlidersHorizontal,
} from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { DataGrid, type DataGridColumnMeta } from "@/components/ui/data-grid";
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
import { cn } from "@/lib/utils";

export interface EspFieldDef {
  id: number;
  name: string;
  columnNos: number[];
}

export type EspProjectRecord = Record<string, string | number>;

interface ExperienceApiResponse {
  fields: EspFieldDef[];
  headers: string[];
  projects: EspProjectRecord[];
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

export function EspExperienceView() {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [loading, setLoading] = useState(true);
  const [fields, setFields] = useState<EspFieldDef[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [projects, setProjects] = useState<EspProjectRecord[]>([]);

  // Field Activity selection & tree expand state
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    mass_transfer: true,
    separation: true,
    reactor: true,
    filtration: true,
    miscellaneous: false,
  });

  // Vessel Diameter / Tolerance filter
  const [diameterTarget, setDiameterTarget] = useState("");
  const [diameterTolerance, setDiameterTolerance] = useState("");

  // Column view mode: "essential" avoids horizontal scroll; "field" uses TBL_ESP_Fields Column_No
  const [columnMode, setColumnMode] = useState<"essential" | "field">("essential");

  // Selection & Modals
  const [selectedRows, setSelectedRows] = useState<EspProjectRecord[]>([]);
  const [detailRow, setDetailRow] = useState<EspProjectRecord | null>(null);
  const [sendModalOpen, setSendModalOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch("/api/projects/experience")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Load failed"))))
      .then((d: ExperienceApiResponse) => {
        if (!mounted) return;
        setFields(d.fields || []);
        setHeaders(d.headers || []);
        setProjects(d.projects || []);
      })
      .catch(() => {
        toast.error(isRtl ? "خطا در بارگذاری اطلاعات سوابق پروژه" : "Failed to load ESP Project Experience data");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [isRtl]);

  // Count projects per Production field
  const fieldCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of projects) {
      const prod = String(p.Production || "").trim();
      if (prod) map.set(prod, (map.get(prod) || 0) + 1);
    }
    return map;
  }, [projects]);

  // Group fields into tree sections + any ungrouped fields
  const groupedTree = useMemo(() => {
    const fieldByName = new Map(fields.map((f) => [f.name.toLowerCase(), f]));
    const assigned = new Set<string>();
    const groups = FIELD_GROUPS.map((g) => {
      const items: EspFieldDef[] = [];
      for (const fn of g.fieldNames) {
        const match = fieldByName.get(fn.toLowerCase());
        if (match) {
          items.push(match);
          assigned.add(match.name.toLowerCase());
        }
      }
      return { ...g, items };
    }).filter((g) => g.items.length > 0);

    const remaining = fields.filter(
      (f) => !assigned.has(f.name.toLowerCase()) && f.name && f.name.toUpperCase() !== "NA"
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
  }, [fields]);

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

  // Filtered projects by Field Activity + Vessel Diameter / Tolerance
  const filteredProjects = useMemo(() => {
    const hasFieldFilter = selectedFields.size > 0;
    const diaNum = Number(diameterTarget);
    const tolNum = Number(diameterTolerance);
    const hasDiaFilter = diameterTarget.trim() !== "" && !Number.isNaN(diaNum);
    const tol = !Number.isNaN(tolNum) && diameterTolerance.trim() !== "" ? Math.abs(tolNum) : 0;

    if (!hasFieldFilter && !hasDiaFilter) return projects;

    return projects.filter((p) => {
      if (hasFieldFilter) {
        const prod = String(p.Production || "").trim();
        if (!selectedFields.has(prod)) return false;
      }
      if (hasDiaFilter) {
        const vd = Number(p.Vessel_Diameter);
        if (Number.isNaN(vd)) return false;
        if (vd < diaNum - tol || vd > diaNum + tol) return false;
      }
      return true;
    });
  }, [projects, selectedFields, diameterTarget, diameterTolerance]);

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
        size: COLUMN_WIDTH_MAP[key] ?? 135,
        minSize: 75,
        meta: {
          pinned: isPinned ? "start" : undefined,
          filterVariant: isSelectFilter ? "select" : isNumeric ? "number" : "text",
          align: isNumeric ? "center" : "start",
        } satisfies DataGridColumnMeta,
        cell: ({ getValue }) => {
          const val = getValue();
          if (val === null || val === undefined || val === "") {
            return <span className="text-muted-foreground/40">—</span>;
          }
          if (key === "ESP_Job_No") {
            return <span className="font-mono font-bold text-primary">{String(val)}</span>;
          }
          if (key === "Production") {
            return (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-semibold">
                {String(val)}
              </span>
            );
          }
          return <span>{String(val)}</span>;
        },
      };
    });
  }, [activeColumnKeys]);

  const handleExportCsv = useCallback(() => {
    const target = selectedRows.length > 0 ? selectedRows : filteredProjects;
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
    a.download = `ESP_Experience_List_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      isRtl
        ? `${target.length.toLocaleString("fa-IR")} ردیف با موفقیت دانلود شد`
        : `Exported ${target.length.toLocaleString()} records`
    );
  }, [selectedRows, filteredProjects, activeColumnKeys, isRtl]);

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

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AppHeader tag="ESP Experience" />

      <main className="flex-1 w-full max-w-[1720px] mx-auto px-3 sm:px-5 py-3 flex flex-col gap-3">
        {/* Compact Top Heading */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-card/85 border border-border/60 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
              <Database className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-bold text-foreground truncate">
                  {isRtl ? "بانک سوابق پروژه‌های شرکت (ESP Experience List)" : "ESP Project Experience List"}
                </h1>
                <Badge variant="outline" className="text-[10px] h-5 px-2 font-semibold tabular-nums">
                  {isRtl
                    ? `${filteredProjects.length.toLocaleString("fa-IR")} از ${projects.length.toLocaleString("fa-IR")} پروژه`
                    : `${filteredProjects.length.toLocaleString()} / ${projects.length.toLocaleString()} Projects`}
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
          {/* Left Pane: Field Activity Tree */}
          <aside className="lg:col-span-3 xl:col-span-2 rounded-2xl border border-border/60 bg-card/85 shadow-2xs flex flex-col overflow-hidden max-h-[680px]">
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
              {groupedTree.map((group) => {
                const isExpanded = expandedGroups[group.id] ?? true;
                const selectedInGroup = group.items.filter((it) => selectedFields.has(it.name)).length;
                const allSelected = selectedInGroup === group.items.length && group.items.length > 0;

                return (
                  <div key={group.id} className="rounded-xl border border-border/40 bg-background/60 overflow-hidden">
                    <div className="flex items-center justify-between px-2 py-1.5 bg-muted/30">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Checkbox
                          checked={allSelected}
                          onCheckedChange={() => toggleGroup(group.items)}
                          className="cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGroups((prev) => ({ ...prev, [group.id]: !isExpanded }))
                          }
                          className="flex items-center gap-1 text-xs font-bold text-foreground truncate cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="size-3.5 text-muted-foreground shrink-0" />
                          ) : (
                            <ChevronRight className="size-3.5 text-muted-foreground shrink-0 rtl:rotate-180" />
                          )}
                          <span className="truncate">{isRtl ? group.labelFa : group.labelEn}</span>
                        </button>
                      </div>
                      {selectedInGroup > 0 && (
                        <Badge variant="secondary" className="text-[9.5px] h-4 px-1.5 tabular-nums">
                          {selectedInGroup}
                        </Badge>
                      )}
                    </div>

                    {isExpanded && (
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
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Pane: Project List DataGrid */}
          <section className="lg:col-span-9 xl:col-span-10 min-w-0 flex flex-col">
            <DataGrid
              data={filteredProjects}
              columns={columns}
              height={595}
              dir={isRtl ? "rtl" : "ltr"}
              loading={loading}
              onRowClick={(row) => setDetailRow(row)}
              onSelectionChange={setSelectedRows}
              getRowId={(row, idx) => String(row.ID ?? idx)}
              toolbarProps={{
                searchPlaceholder: isRtl
                  ? "جستجو در شماره پروژه، تگ، مشتری، سرویس..."
                  : "Search Job No, Tag No, Service, Client...",
                onResetFilters: () => {
                  setDiameterTarget("");
                  setDiameterTolerance("");
                  setSelectedFields(new Set());
                },
                extraFilters: (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-medium text-muted-foreground inline-flex items-center gap-1">
                      <SlidersHorizontal className="size-3" />
                      {isRtl ? "قطر مخزن / تلورانس (mm):" : "Vessel Diameter ± Tol (mm):"}
                    </span>
                    <Input
                      type="number"
                      value={diameterTarget}
                      onChange={(e) => setDiameterTarget(e.target.value)}
                      placeholder="5000"
                      className="h-8 w-20 text-xs rounded-lg bg-background"
                      dir="ltr"
                    />
                    <span className="text-xs text-muted-foreground">±</span>
                    <Input
                      type="number"
                      value={diameterTolerance}
                      onChange={(e) => setDiameterTolerance(e.target.value)}
                      placeholder="500"
                      className="h-8 w-20 text-xs rounded-lg bg-background"
                      dir="ltr"
                    />
                  </div>
                ),
              }}
            />
          </section>
        </div>
      </main>

      {/* Row Click Modal: Full Project Technical Dossier (All non-empty columns without horizontal scroll) */}
      <Dialog open={Boolean(detailRow)} onOpenChange={(o) => !o && setDetailRow(null)}>
        <DialogContent
          dir={isRtl ? "rtl" : "ltr"}
          className="w-[95vw] max-w-4xl sm:max-w-4xl p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden"
        >
          {detailRow && (
            <>
              <DialogHeader className="m-0 p-5 pb-4 border-b border-border/40 bg-muted/20">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                    <FolderKanban className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <DialogTitle className="text-base font-bold text-foreground font-mono">
                        {String(detailRow.ESP_Job_No || "ESP Project")}
                      </DialogTitle>
                      {detailRow.Production && (
                        <Badge variant="secondary" className="text-[11px]">
                          {String(detailRow.Production)}
                        </Badge>
                      )}
                      {detailRow.Tag_No && (
                        <Badge variant="outline" className="text-[11px] font-mono">
                          {String(detailRow.Tag_No)}
                        </Badge>
                      )}
                    </div>
                    <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                      {[detailRow.Service, detailRow.End_User, detailRow.Plant]
                        .filter(Boolean)
                        .join(" • ")}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="p-5 space-y-4 max-h-[68vh] overflow-y-auto custom-scrollbar">
                {/* Engineering Documents */}
                {DOC_REF_KEYS.some((d) => detailRow[d.nameKey] || detailRow[d.pathKey]) && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <FileText className="size-3.5 text-primary" />
                      {isRtl ? "مستندات و نقشه‌های مرجع" : "Engineering Documents"}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {DOC_REF_KEYS.map((doc) => {
                        const fileName = detailRow[doc.nameKey];
                        const filePath = detailRow[doc.pathKey];
                        if (!fileName && !filePath) return null;
                        return (
                          <div
                            key={doc.nameKey}
                            className="p-2.5 rounded-xl bg-muted/30 border border-border/50 space-y-0.5"
                          >
                            <span className="text-[10px] font-semibold text-primary block">
                              {isRtl ? doc.labelFa : doc.labelEn}
                            </span>
                            <p className="text-[11px] font-medium text-foreground truncate" dir="ltr">
                              {String(fileName || filePath)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* All Non-Empty Technical Specifications */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Filter className="size-3.5 text-primary" />
                    {isRtl ? "کلیه مشخصات فنی و پروژه" : "Technical Specifications"}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {Object.entries(detailRow)
                      .filter(
                        ([k, v]) =>
                          v !== null &&
                          v !== undefined &&
                          String(v).trim() !== "" &&
                          !k.endsWith("_Ref") &&
                          !k.endsWith("_Ref_Name")
                      )
                      .map(([k, v]) => (
                        <div
                          key={k}
                          className="p-2.5 rounded-xl bg-background border border-border/40 flex flex-col gap-0.5"
                        >
                          <span className="text-[10px] text-muted-foreground font-medium">
                            {k.replace(/_/g, " ")}
                          </span>
                          <span className="text-xs font-semibold text-foreground break-words">
                            {String(v)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </>
          )}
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
    </div>
  );
}
