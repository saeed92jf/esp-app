// src/modules/projects/components/simplified/ProjectMrTab.tsx
"use client";

import React, { useState, useMemo } from "react";
import {
  FileText,
  Cube,
  ListChecks,
  MagnifyingGlass,
  Plus,
  Trash as Trash2,
  MapPin,
  Buildings,
  Users,
  ShieldCheck,
  Translate,
  ArrowSquareOut,
  DownloadSimple,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  SimplifiedProject,
  ProjectMrPackage,
  ProjectMrDocument,
} from "../../types/simplified-projects.types";
import { simplifiedProjectsService } from "../../services/simplified-projects.service";

interface ProjectMrTabProps {
  project: SimplifiedProject;
  isRtl: boolean;
  onProjectUpdated: (p: SimplifiedProject) => void;
}

const CAT_BADGE: Record<ProjectMrDocument["category"], string> = {
  "Data Sheet": "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  Specification: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30",
  Drawing: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30",
  Procedure: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
  Engineering: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30",
};

export function ProjectMrTab({
  project,
  isRtl,
  onProjectUpdated,
}: ProjectMrTabProps) {
  const packages = project.mrPackages || [];
  const docUrl = (docNo: string, download = false) =>
    `/api/projects/doc-file?esp=${encodeURIComponent(project.espNumber)}&docNo=${encodeURIComponent(docNo)}${download ? "&download=1" : ""}`;
  const [selectedId, setSelectedId] = useState<string>(packages[0]?.id || "");
  const [docSearch, setDocSearch] = useState("");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [showAdd, setShowAdd] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Quick Add MR form
  const [mrNo, setMrNo] = useState("");
  const [mrTitle, setMrTitle] = useState("");
  const [mrRev, setMrRev] = useState("00");
  const [mrDate, setMrDate] = useState(() => new Date().toISOString().slice(0, 10));

  const activeMr = useMemo(
    () => packages.find((m) => m.id === selectedId) || packages[0] || null,
    [packages, selectedId]
  );

  const totalEquipments = useMemo(
    () =>
      packages.reduce(
        (acc, p) => acc + p.equipments.reduce((s, e) => s + (e.qty || 1), 0),
        0
      ),
    [packages]
  );

  const totalDocs = useMemo(
    () => packages.reduce((acc, p) => acc + p.documents.length, 0),
    [packages]
  );

  const filteredDocs = useMemo(() => {
    if (!activeMr) return [];
    const q = docSearch.trim().toLowerCase();
    return activeMr.documents.filter((d) => {
      if (catFilter !== "all" && d.category !== catFilter) return false;
      if (!q) return true;
      return [d.docNo, d.title, d.category, d.remark || ""].join(" ").toLowerCase().includes(q);
    });
  }, [activeMr, docSearch, catFilter]);

  const catCounts = useMemo(() => {
    const m = new Map<string, number>();
    if (!activeMr) return m;
    for (const d of activeMr.documents) {
      m.set(d.category, (m.get(d.category) || 0) + 1);
    }
    return m;
  }, [activeMr]);

  const handleAddMr = async () => {
    if (!mrNo.trim() || !mrTitle.trim()) {
      toast.error(isRtl ? "شماره MR و عنوان الزامی است." : "MR No. and title are required.");
      return;
    }
    const pkg: ProjectMrPackage = {
      id: `mr_${Date.now()}`,
      mrNo: mrNo.trim(),
      title: mrTitle.trim(),
      rev: mrRev.trim() || "00",
      date: mrDate,
      equipments: [],
      documents: [],
    };
    try {
      const updated = await simplifiedProjectsService.updateProject(project.id, {
        mrPackages: [...packages, pkg],
      });
      onProjectUpdated(updated);
      setSelectedId(pkg.id);
      setMrNo("");
      setMrTitle("");
      setMrRev("00");
      setShowAdd(false);
      toast.success(isRtl ? "پکیج MR اضافه شد." : "MR package added.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to add MR");
    }
  };

  const handleDeleteMr = async (id: string) => {
    try {
      const next = packages.filter((p) => p.id !== id);
      const updated = await simplifiedProjectsService.updateProject(project.id, {
        mrPackages: next,
      });
      onProjectUpdated(updated);
      if (selectedId === id) setSelectedId(next[0]?.id || "");
      toast.success(isRtl ? "پکیج MR حذف شد." : "MR package deleted.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete MR");
    } finally {
      setPendingDeleteId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3.5 rounded-2xl border border-border/60 bg-card text-start">
          <span className="text-[11px] text-muted-foreground block">{isRtl ? "پکیج‌های MR" : "MR Packages"}</span>
          <span className="text-xl font-extrabold fa-num text-foreground">{packages.length}</span>
        </div>
        <div className="p-3.5 rounded-2xl border border-primary/25 bg-primary/[0.06] text-start">
          <span className="text-[11px] text-primary block">{isRtl ? "کل تجهیزات درخواستی" : "Inquired Vessels / Qty"}</span>
          <span className="text-xl font-extrabold fa-num text-primary">{totalEquipments}</span>
        </div>
        <div className="p-3.5 rounded-2xl border border-sky-500/25 bg-sky-500/10 text-start">
          <span className="text-[11px] text-sky-700 dark:text-sky-300 block">{isRtl ? "کل مدارک مرجع MR" : "MR Reference Docs"}</span>
          <span className="text-xl font-extrabold fa-num text-sky-700 dark:text-sky-300">{totalDocs}</span>
        </div>
        <div className="p-3.5 rounded-2xl border border-border/60 bg-card flex items-center justify-center">
          <Button type="button" size="sm" onClick={() => setShowAdd((v) => !v)} className="w-full h-9 rounded-xl text-xs font-bold gap-1.5">
            <Plus className="size-4" />
            <span>{isRtl ? "افزودن MR جدید" : "Add MR Package"}</span>
          </Button>
        </div>
      </div>

      {/* Add MR Form */}
      {showAdd && (
        <div className="p-4 rounded-2xl border border-border/60 bg-muted/20 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-3 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">MR No. *</span>
            <Input dir="ltr" value={mrNo} onChange={(e) => setMrNo(e.target.value)} placeholder="AM-60-00-DD-ME-MRQ-..." className="h-9 rounded-xl bg-background font-mono text-xs" />
          </div>
          <div className="sm:col-span-4 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "عنوان *" : "Title *"}</span>
            <Input value={mrTitle} onChange={(e) => setMrTitle(e.target.value)} placeholder="MR for Pressure Vessels..." className="h-9 rounded-xl bg-background text-xs" />
          </div>
          <div className="sm:col-span-1 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Rev</span>
            <Input dir="ltr" value={mrRev} onChange={(e) => setMrRev(e.target.value)} className="h-9 rounded-xl bg-background text-center font-mono text-xs" />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "تاریخ" : "Date"}</span>
            <Input type="date" dir="ltr" value={mrDate} onChange={(e) => setMrDate(e.target.value)} className="h-9 rounded-xl bg-background text-xs" />
          </div>
          <div className="sm:col-span-2">
            <Button type="button" onClick={handleAddMr} className="w-full h-9 rounded-xl text-xs font-bold">
              {isRtl ? "ثبت MR" : "Save MR"}
            </Button>
          </div>
        </div>
      )}

      {packages.length === 0 ? (
        <div className="py-12 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-card space-y-1.5">
          <FileText className="size-8 mx-auto opacity-40" />
          <p className="font-bold text-foreground">
            {isRtl ? "هنوز مدرک MR برای این پروژه ثبت نشده است." : "No Material Requisition (MR) packages added yet."}
          </p>
        </div>
      ) : (
        <>
          {/* MR Package Selector Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {packages.map((pkg) => {
              const isSelected = activeMr?.id === pkg.id;
              const qtySum = pkg.equipments.reduce((s, e) => s + (e.qty || 1), 0);
              return (
                <div
                  key={pkg.id}
                  onClick={() => {
                    setSelectedId(pkg.id);
                    setCatFilter("all");
                    setDocSearch("");
                  }}
                  className={cn(
                    "p-4 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-3",
                    isSelected
                      ? "border-primary bg-primary/[0.04] ring-2 ring-primary/15"
                      : "border-border/60 bg-card hover:bg-muted/20"
                  )}
                >
                  <div className="text-start space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span dir="ltr" className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                        {pkg.mrNo}
                      </span>
                      <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 rounded bg-muted text-foreground">
                        Rev {pkg.rev}
                      </span>
                      <span dir="ltr" className="text-[10.5px] font-mono text-muted-foreground">{pkg.date}</span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-foreground"><bdi>{pkg.title}</bdi></h4>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground fa-num">
                      <span>{qtySum} {isRtl ? "تجهیز / مخزن" : "vessels/qty"}</span>
                      <span>·</span>
                      <span>{pkg.documents.length} {isRtl ? "مدرک پیوست" : "reference docs"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={docUrl(pkg.mrNo)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-[10.5px] font-bold transition-colors"
                      >
                        <ArrowSquareOut className="size-3" />
                        <span>{isRtl ? "باز کردن PDF" : "Open PDF"}</span>
                      </a>
                      <a
                        href={docUrl(pkg.mrNo, true)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-[10.5px] font-bold transition-colors"
                      >
                        <DownloadSimple className="size-3" />
                        <span>{isRtl ? "دانلود" : "Download"}</span>
                      </a>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDeleteId(pkg.id);
                    }}
                    className="size-8 rounded-lg text-muted-foreground hover:text-destructive shrink-0"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              );
            })}
          </div>

          {/* Selected MR Full Details */}
          {activeMr && (
            <div className="space-y-4">
              {/* General Info Grid */}
              <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                    <FileText className="size-4 text-primary" />
                    <span dir="ltr" className="font-mono">{activeMr.mrNo}</span>
                    <span className="text-muted-foreground font-semibold">— {activeMr.title}</span>
                  </h3>
                  {activeMr.purpose && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 text-[10.5px] font-bold">
                      {activeMr.purpose}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  {activeMr.owner && (
                    <div className="p-2.5 rounded-xl bg-muted/25 border border-border/40">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Buildings className="size-3" /> Owner / Purchaser</span>
                      <span className="font-bold text-foreground block mt-0.5">{activeMr.owner}</span>
                    </div>
                  )}
                  {activeMr.contractor && (
                    <div className="p-2.5 rounded-xl bg-muted/25 border border-border/40">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Users className="size-3" /> Contractor</span>
                      <span className="font-bold text-foreground block mt-0.5">{activeMr.contractor}</span>
                    </div>
                  )}
                  {activeMr.location && (
                    <div className="p-2.5 rounded-xl bg-muted/25 border border-border/40">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1"><MapPin className="size-3" /> Plant Location</span>
                      <span className="font-bold text-foreground block mt-0.5">{activeMr.location}</span>
                    </div>
                  )}
                  {activeMr.language && (
                    <div className="p-2.5 rounded-xl bg-muted/25 border border-border/40">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Translate className="size-3" /> Language</span>
                      <span className="font-bold text-foreground block mt-0.5">{activeMr.language}</span>
                    </div>
                  )}
                </div>

                {(activeMr.meetings || activeMr.spareParts || activeMr.warrantyRef) && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs pt-1">
                    {activeMr.meetings && (
                      <div className="p-2.5 rounded-xl border border-border/50">
                        <span className="text-[10px] font-bold text-primary block">{isRtl ? "جلسات الزامی" : "Mandatory Meetings"}</span>
                        <span className="text-foreground">{activeMr.meetings}</span>
                      </div>
                    )}
                    {activeMr.spareParts && (
                      <div className="p-2.5 rounded-xl border border-border/50">
                        <span className="text-[10px] font-bold text-primary block">{isRtl ? "قطعات یدکی" : "Spare Parts"}</span>
                        <span className="text-foreground">{activeMr.spareParts}</span>
                      </div>
                    )}
                    {activeMr.warrantyRef && (
                      <div className="p-2.5 rounded-xl border border-border/50">
                        <span className="text-[10px] font-bold text-primary flex items-center gap-1"><ShieldCheck className="size-3" /> {isRtl ? "گارانتی" : "Guarantee / Warranty"}</span>
                        <a
                          href={docUrl(activeMr.warrantyRef)}
                          target="_blank"
                          rel="noopener noreferrer"
                          dir="ltr"
                          className="font-mono text-[11px] text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <span>{activeMr.warrantyRef}</span>
                          <ArrowSquareOut className="size-3" />
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {activeMr.precedence && activeMr.precedence.length > 0 && (
                  <div className="pt-1">
                    <span className="text-[11px] font-bold text-muted-foreground block mb-1.5">
                      {isRtl ? "اولویت مدارک در صورت تناقض (Order of Priority):" : "Order of Document Priority:"}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMr.precedence.map((rule, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-muted/40 border border-border/50 text-[11px] font-semibold">
                          <span className="text-primary font-extrabold me-1 fa-num">{i + 1}.</span>
                          {rule}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Equipment Table (Table 1 of MR) */}
              <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-3">
                <h4 className="text-xs sm:text-sm font-extrabold text-foreground flex items-center gap-2">
                  <Cube className="size-4 text-primary" />
                  <span>{isRtl ? "تجهیزات درخواستی داخل این MR (Table 1)" : "Equipment & Materials Inquired (Table 1)"}</span>
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold fa-num">
                    {activeMr.equipments.length}
                  </span>
                </h4>
                <div className="overflow-x-auto rounded-xl border border-border/50">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/40 text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-center font-bold w-12">#</th>
                        <th className="px-3 py-2 text-start font-bold">Tag No.</th>
                        <th className="px-3 py-2 text-start font-bold">{isRtl ? "شرح تجهیز" : "Description"}</th>
                        <th className="px-3 py-2 text-center font-bold w-16">Qty</th>
                        <th className="px-3 py-2 text-start font-bold">{isRtl ? "توضیحات" : "Remarks"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40 bg-background">
                      {activeMr.equipments.length === 0 ? (
                        <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">No equipment rows listed.</td></tr>
                      ) : activeMr.equipments.map((eq, idx) => (
                        <tr key={eq.tagNo} className="hover:bg-muted/15">
                          <td className="px-3 py-2 text-center text-muted-foreground fa-num">{idx + 1}</td>
                          <td dir="ltr" className="px-3 py-2 font-mono font-bold text-primary whitespace-nowrap">{eq.tagNo}</td>
                          <td className="px-3 py-2 font-semibold">{eq.description}</td>
                          <td className="px-3 py-2 text-center font-bold fa-num">{eq.qty}</td>
                          <td className="px-3 py-2 text-muted-foreground">{eq.remark || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Reference Documents Table (Table 2 of MR) */}
              <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-extrabold text-foreground flex items-center gap-2">
                    <ListChecks className="size-4 text-primary" />
                    <span>{isRtl ? "لیست مدارک و مشخصات فنی پیوست MR (Table 2)" : "Attached Documents & Specifications (Table 2)"}</span>
                    <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold fa-num">
                      {filteredDocs.length}
                    </span>
                  </h4>
                  <div className="relative w-full sm:w-72">
                    <MagnifyingGlass className="size-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={docSearch}
                      onChange={(e) => setDocSearch(e.target.value)}
                      placeholder={isRtl ? "جستجو شماره مدرک یا عنوان..." : "Search doc no. or title..."}
                      className="h-8 rounded-xl ps-8 text-xs"
                    />
                  </div>
                </div>

                {/* Category Filter Pills */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setCatFilter("all")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors",
                      catFilter === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-muted/40 border-border/50 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    All ({activeMr.documents.length})
                  </button>
                  {(["Data Sheet", "Specification", "Drawing", "Procedure", "Engineering"] as const).map((cat) => {
                    const cnt = catCounts.get(cat) || 0;
                    if (cnt === 0) return null;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCatFilter(cat)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors",
                          catFilter === cat ? "bg-primary text-primary-foreground border-primary" : "bg-muted/40 border-border/50 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {cat} ({cnt})
                      </button>
                    );
                  })}
                </div>

                <div className="overflow-x-auto rounded-xl border border-border/50 max-h-[420px] overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/40 text-muted-foreground sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-start font-bold whitespace-nowrap">{isRtl ? "دسته" : "Category"}</th>
                        <th className="px-3 py-2 text-start font-bold whitespace-nowrap">Doc No.</th>
                        <th className="px-3 py-2 text-start font-bold">{isRtl ? "عنوان مدرک" : "Document Title"}</th>
                        <th className="px-3 py-2 text-start font-bold">{isRtl ? "ملاحظات" : "Remark"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40 bg-background">
                      {filteredDocs.length === 0 ? (
                        <tr><td colSpan={4} className="py-6 text-center text-muted-foreground">No documents match filter.</td></tr>
                      ) : filteredDocs.map((d) => (
                        <tr key={d.id} className="hover:bg-muted/15">
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", CAT_BADGE[d.category])}>
                              {d.category}
                            </span>
                          </td>
                          <td dir="ltr" className="px-3 py-2 font-mono font-bold text-primary whitespace-nowrap">
                            {d.docNo ? (
                              <a
                                href={docUrl(d.docNo)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 hover:underline"
                                title={isRtl ? "باز کردن فایل پیوست" : "Open attached file"}
                              >
                                <span>{d.docNo}</span>
                                <ArrowSquareOut className="size-3 shrink-0" />
                              </a>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-3 py-2 font-semibold">{d.title}</td>
                          <td className="px-3 py-2 text-muted-foreground">
                            <div className="flex items-center justify-between gap-2">
                              <span>{d.remark || "—"}</span>
                              {d.docNo && (
                                <a
                                  href={docUrl(d.docNo, true)}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-muted hover:bg-primary/10 text-muted-foreground hover:text-primary text-[10px] font-bold shrink-0"
                                  title={isRtl ? "دانلود فایل" : "Download file"}
                                >
                                  <DownloadSimple className="size-3" />
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mandatory Attachments Checklist */}
              {activeMr.attachmentsList && activeMr.attachmentsList.length > 0 && (
                <div className="p-4 rounded-2xl border border-border/60 bg-card space-y-2">
                  <span className="text-xs font-extrabold text-foreground block">
                    {isRtl ? "پیوست‌های رسمی MR (Attachments #1–#6):" : "Official MR Attachments:"}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeMr.attachmentsList.map((att, idx) => {
                      const numMatch = att.match(/#?(\d+)/);
                      const attNum = numMatch ? numMatch[1] : "";
                      const targetDoc =
                        attNum === "1"
                          ? `${activeMr.mrNo}-Att.1`
                          : attNum === "4"
                            ? `${activeMr.mrNo}-Att.4`
                            : activeMr.mrNo;
                      const isStandalone = attNum === "1" || attNum === "4";
                      return (
                        <a
                          key={idx}
                          href={docUrl(targetDoc, attNum === "4")}
                          target={attNum === "4" ? undefined : "_blank"}
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/[0.06] hover:bg-primary/15 border border-primary/20 text-[11px] font-semibold text-primary transition-colors"
                          title={
                            isStandalone
                              ? isRtl ? "باز کردن/دانلود فایل پیوست مجزا" : "Open standalone attachment file"
                              : isRtl ? "باز کردن فایل MR (داخل صفحات ۱۶ تا ۳۲)" : "Open inside MR PDF (embedded)"
                          }
                        >
                          <span>{att}</span>
                          {attNum === "4" ? (
                            <DownloadSimple className="size-3 shrink-0" />
                          ) : (
                            <ArrowSquareOut className="size-3 shrink-0" />
                          )}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Confirm Delete AlertDialog */}
      <AlertDialog open={Boolean(pendingDeleteId)} onOpenChange={(o) => !o && setPendingDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle>{isRtl ? "تایید حذف پکیج MR" : "Delete MR Package?"}</AlertDialogTitle>
            <AlertDialogDescription className="text-start">
              {isRtl
                ? "آیا مطمئن هستید که می‌خواهید این پکیج MR را حذف کنید؟ این عمل قابل بازگشت نیست."
                : "Are you sure you want to delete this MR package? This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{isRtl ? "انصراف" : "Cancel"}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => pendingDeleteId && handleDeleteMr(pendingDeleteId)}>
              {isRtl ? "بله، حذف شود" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
