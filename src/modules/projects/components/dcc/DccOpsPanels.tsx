// src/modules/projects/components/dcc/DccOpsPanels.tsx
"use client";

import React, { useState } from "react";
import {
  GitBranch,
  ShoppingCart,
  BookOpen,
  GearSix,
  Plus,
  Trash as Trash2,
  ArrowRight,
  CheckCircle,
  BellRinging,
  Clock,
  ShieldCheck,
  GitMerge,
  ArrowSquareOut,
} from "@phosphor-icons/react";
import {
  DccDistributionMatrixPanel,
  DccCommentConsolidationPanel,
} from "./DccInternalWorkflowExtras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  DccSuiteData,
  DccWorkflowStep,
  DccProcurementDoc,
  DccLibraryItem,
  DccDeleteRequest,
} from "./dcc.types";

interface Props {
  suite: DccSuiteData;
  espNumber?: string;
  vdisDocOptions: ComboboxOption[];
  isRtl: boolean;
  onSaveSuite: (next: DccSuiteData, msg?: string) => Promise<boolean>;
  onRequestDelete: (req: DccDeleteRequest) => void;
}

// ── 1. Internal Engineering Workflow (5-Step Process) ──
export function DccWorkflowPanel({ suite, vdisDocOptions, isRtl, onSaveSuite, onRequestDelete }: Props) {
  const [wfView, setWfView] = useState<"inbox" | "matrix" | "consolidate">("inbox");
  const [docNo, setDocNo] = useState("");
  const [role, setRole] = useState("Mechanical Lead");
  const [party, setParty] = useState<"contractor" | "client">("contractor");
  const [slaDays, setSlaDays] = useState(suite.settings.contractorSlaDays || 7);

  const stages: { key: DccWorkflowStep["stage"]; en: string; fa: string }[] = [
    { key: "prepare", en: "1. Prepare", fa: "۱. تهیه مدرک" },
    { key: "internal_check", en: "2. Internal Check", fa: "۲. کنترل داخلی" },
    { key: "client_review", en: "3. Client Review", fa: "۳. بررسی کارفرما" },
    { key: "approved", en: "4. Approved", fa: "۴. تایید نهایی" },
  ];

  const getDaysDelta = (dueDate?: string): number | null => {
    if (!dueDate) return null;
    const due = new Date(`${dueDate}T00:00:00`).getTime();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((due - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const overdueWorkflows = suite.workflows.filter((w) => {
    if (w.stage === "approved") return false;
    const d = getDaysDelta(w.dueDate);
    return d !== null && d < 0;
  });

  const handleAdd = async () => {
    if (!docNo.trim()) {
      toast.error(isRtl ? "مدرک را انتخاب کنید." : "Select a document.");
      return;
    }
    const due = new Date();
    due.setDate(due.getDate() + Math.max(1, slaDays || 7));
    const step: DccWorkflowStep = {
      id: `wf_${Date.now()}`,
      docNo: docNo.trim(),
      title: docNo.trim(),
      stage: "prepare",
      assignedRole: role,
      slaDays: Math.max(1, slaDays || 7),
      dueDate: due.toISOString().slice(0, 10),
      ownerParty: party,
      updatedAt: new Date().toISOString(),
    };
    const ok = await onSaveSuite({ ...suite, workflows: [step, ...suite.workflows] }, isRtl ? "مدرک وارد چرخه دستگردانی شد." : "Added to circulation workflow.");
    if (ok) setDocNo("");
  };

  const advance = async (id: string) => {
    const order: DccWorkflowStep["stage"][] = ["prepare", "internal_check", "client_review", "approved"];
    const next = suite.workflows.map((w) => {
      if (w.id !== id) return w;
      const idx = order.indexOf(w.stage);
      const nextStage = order[Math.min(order.length - 1, idx + 1)];
      return {
        ...w,
        stage: nextStage,
        ownerParty: nextStage === "client_review" ? ("client" as const) : ("contractor" as const),
        updatedAt: new Date().toISOString(),
      };
    });
    await onSaveSuite({ ...suite, workflows: next });
  };

  return (
    <div className="space-y-4">
      {/* Sub-tabs for the 5-step Internal Engineering Workflow */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/50 border border-border/50 w-fit flex-wrap">
        {(
          [
            { key: "inbox", en: "Circulation & SLA", fa: "گردش کار و SLA", icon: GitBranch, count: suite.workflows.length },
            { key: "matrix", en: "Distribution Matrix", fa: "ماتریس توزیع", icon: ShieldCheck, count: (suite.distributionMatrix || []).length },
            { key: "consolidate", en: "Consolidate Comments", fa: "تجمیع کامنت‌ها", icon: GitMerge, count: (suite.reviewNotes || []).length },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setWfView(t.key)}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1.5 cursor-pointer transition-all",
                wfView === t.key ? "bg-background text-primary shadow-2xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-3.5" />
              <span>{isRtl ? t.fa : t.en}</span>
              {t.count > 0 && <span className="px-1.5 py-0.5 rounded-full bg-muted text-[9.5px] fa-num">{t.count}</span>}
            </button>
          );
        })}
      </div>

      {/* Live Delay Alarms Strip */}
      {overdueWorkflows.length > 0 && (
        <div className="p-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs font-bold">
            <BellRinging className="size-4 shrink-0" weight="fill" />
            <span>
              {isRtl
                ? `هشدار تاخیر: ${overdueWorkflows.length} مدرک از مهلت SLA عبور کرده است.`
                : `Delay Alarm: ${overdueWorkflows.length} document(s) overdue past SLA.`}
            </span>
          </div>
          <span dir="ltr" className="font-mono text-[10.5px] text-rose-600 dark:text-rose-300 truncate max-w-md">
            {overdueWorkflows.slice(0, 3).map((w) => w.docNo).join(", ")}
            {overdueWorkflows.length > 3 ? ` +${overdueWorkflows.length - 3}` : ""}
          </span>
        </div>
      )}

      {wfView === "matrix" && (
        <DccDistributionMatrixPanel
          suite={suite}
          vdisDocOptions={vdisDocOptions}
          isRtl={isRtl}
          onSaveSuite={onSaveSuite}
          onRequestDelete={onRequestDelete}
        />
      )}

      {wfView === "consolidate" && (
        <DccCommentConsolidationPanel
          suite={suite}
          vdisDocOptions={vdisDocOptions}
          isRtl={isRtl}
          onSaveSuite={onSaveSuite}
          onRequestDelete={onRequestDelete}
        />
      )}

      {wfView === "inbox" && (
        <>
          {/* Visual 4-Stage Flow Diagram */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stages.map((s, i) => {
              const cnt = suite.workflows.filter((w) => w.stage === s.key).length;
              return (
                <div key={s.key} className="p-3 rounded-2xl border border-border/60 bg-background flex items-center justify-between gap-2">
                  <div className="text-start">
                    <span className="text-[11px] font-bold text-foreground block">{isRtl ? s.fa : s.en}</span>
                    <span className="text-[10px] text-muted-foreground fa-num">{cnt} {isRtl ? "مدرک" : "docs"}</span>
                  </div>
                  {i < 3 ? <ArrowRight className="size-4 text-muted-foreground shrink-0" /> : <CheckCircle className="size-4 text-emerald-500 shrink-0" weight="fill" />}
                </div>
              );
            })}
          </div>

          {/* Add to Circulation */}
          <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-4 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Doc No. *</span>
              <Combobox options={vdisDocOptions} value={docNo} onChange={(v) => setDocNo(v || "")} placeholder="Select doc..." className="h-9 rounded-xl bg-background font-mono text-xs" allowClear creatable />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "نقش مسئول" : "Role"}</span>
              <Combobox options={[{ value: "Mechanical Lead", label: "Mechanical Lead" }, { value: "Process Engineer", label: "Process Engineer" }, { value: "DCC Officer", label: "DCC Officer" }, { value: "QC Inspector", label: "QC Inspector" }, { value: "Client Reviewer", label: "Client Reviewer" }]} value={role} onChange={(v) => setRole(v || "Mechanical Lead")} className="h-9 rounded-xl bg-background text-xs" creatable />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "سمت" : "Party"}</span>
              <Combobox options={[{ value: "contractor", label: "Contractor" }, { value: "client", label: "Client" }]} value={party} onChange={(v) => setParty((v as "contractor" | "client") || "contractor")} className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-1 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">SLA(d)</span>
              <Input type="number" min={1} value={slaDays} onChange={(e) => setSlaDays(Number(e.target.value) || 7)} className="h-9 rounded-xl bg-background text-center fa-num text-xs" />
            </div>
            <div className="sm:col-span-2">
              <Button type="button" onClick={handleAdd} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
                <GitBranch className="size-4" />
                <span>{isRtl ? "شروع گردش" : "Route"}</span>
              </Button>
            </div>
          </div>

          {/* Inbox List with Live Response Time Tracking */}
          <div className="space-y-2">
            {suite.workflows.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl">
                {isRtl ? "هنوز مدرکی در گردش دستگردانی نیست." : "No documents currently in circulation."}
              </div>
            ) : suite.workflows.map((w) => {
              const delta = w.stage === "approved" ? null : getDaysDelta(w.dueDate);
              return (
                <div key={w.id} className={cn("p-3 rounded-2xl border bg-background flex items-center justify-between gap-3 flex-wrap", delta !== null && delta < 0 ? "border-rose-500/40" : "border-border/60")}>
                  <div className="text-start">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span dir="ltr" className="font-mono text-xs font-extrabold text-primary">{w.docNo}</span>
                      <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold", w.ownerParty === "client" ? "bg-amber-500/15 text-amber-700" : "bg-sky-500/15 text-sky-700")}>{w.ownerParty}</span>
                      <span className="text-[11px] text-muted-foreground">{w.assignedRole}</span>
                      {w.dueDate && <span className="text-[10px] font-mono text-muted-foreground">Due: {w.dueDate}</span>}
                      {delta !== null && (
                        <span className={cn("inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold fa-num", delta < 0 ? "bg-rose-500/15 text-rose-600" : delta <= 2 ? "bg-amber-500/15 text-amber-700" : "bg-emerald-500/10 text-emerald-700")}>
                          <Clock className="size-3" />
                          {delta < 0
                            ? isRtl ? `${Math.abs(delta)} روز تاخیر` : `Overdue ${Math.abs(delta)}d`
                            : isRtl ? `${delta} روز مانده` : `${delta}d left`}
                        </span>
                      )}
                    </div>
                    {w.notes && <p className="text-[10.5px] text-muted-foreground mt-0.5"><bdi>{w.notes}</bdi></p>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-bold">{w.stage}</span>
                    {w.stage !== "approved" && (
                      <Button type="button" size="sm" variant="outline" onClick={() => advance(w.id)} className="h-7 px-2.5 rounded-lg text-[10.5px] font-bold">
                        {isRtl ? "مرحله بعد" : "Advance"}
                      </Button>
                    )}
                    <Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: w.docNo, description: w.assignedRole, onConfirm: () => onSaveSuite({ ...suite, workflows: suite.workflows.filter((x) => x.id !== w.id) }, isRtl ? "مدرک از گردش کار حذف شد." : "Workflow step deleted.") })} className="size-7 text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></Button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ── 2. Procurement (MTO / MR / TBE / TBA) ──
export function DccProcurementPanel({ suite, isRtl, onSaveSuite, onRequestDelete }: Omit<Props, "vdisDocOptions">) {
  const [docNo, setDocNo] = useState("");
  const [docType, setDocType] = useState<DccProcurementDoc["docType"]>("MR");
  const [title, setTitle] = useState("");
  const [bomCount, setBomCount] = useState(0);

  const handleAdd = async () => {
    if (!docNo.trim() || !title.trim()) {
      toast.error(isRtl ? "شماره و عنوان مدرک خرید الزامی است." : "Doc No. and title required.");
      return;
    }
    const item: DccProcurementDoc = {
      id: `proc_${Date.now()}`,
      docNo: docNo.trim(),
      docType,
      title: title.trim(),
      bomCount: Math.max(0, bomCount || 0),
      stage: "draft",
      date: new Date().toISOString().slice(0, 10),
    };
    const ok = await onSaveSuite({ ...suite, procurementDocs: [item, ...suite.procurementDocs] }, isRtl ? "مدرک خرید ثبت شد." : "Procurement package added.");
    if (ok) {
      setDocNo("");
      setTitle("");
      setBomCount(0);
    }
  };

  return (
    <div className="space-y-3">
      <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">Type</span>
          <Combobox options={[{ value: "MTO", label: "MTO" }, { value: "MR", label: "MR" }, { value: "TBE", label: "TBE" }, { value: "TBA", label: "TBA" }]} value={docType} onChange={(v) => setDocType((v as DccProcurementDoc["docType"]) || "MR")} className="h-9 rounded-xl bg-background text-xs" />
        </div>
        <div className="sm:col-span-3 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">Doc No. *</span>
          <Input dir="ltr" value={docNo} onChange={(e) => setDocNo(e.target.value)} placeholder="MR-001" className="h-9 rounded-xl bg-background font-mono text-xs" />
        </div>
        <div className="sm:col-span-4 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "عنوان *" : "Title *"}</span>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="SS316L Plates & Hardware" className="h-9 rounded-xl bg-background text-xs" />
        </div>
        <div className="sm:col-span-1 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">BOM</span>
          <Input type="number" min={0} value={bomCount} onChange={(e) => setBomCount(Number(e.target.value) || 0)} className="h-9 rounded-xl bg-background text-center fa-num text-xs" />
        </div>
        <div className="sm:col-span-2">
          <Button type="button" onClick={handleAdd} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
            <ShoppingCart className="size-4" />
            <span>{isRtl ? "افزودن" : "Add"}</span>
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border/60">
        <table className="w-full text-xs">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-start font-bold">Type</th>
              <th className="px-3 py-2 text-start font-bold">Doc No.</th>
              <th className="px-3 py-2 text-start font-bold">{isRtl ? "عنوان" : "Title"}</th>
              <th className="px-3 py-2 text-center font-bold">BOM</th>
              <th className="px-3 py-2 text-start font-bold">Stage</th>
              <th className="px-2 py-2 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40 bg-background">
            {suite.procurementDocs.length === 0 ? (
              <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No MTO / MR / TBE / TBA packages yet.</td></tr>
            ) : suite.procurementDocs.map((p) => (
              <tr key={p.id}>
                <td className="px-3 py-2"><span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-mono font-bold text-[10px]">{p.docType}</span></td>
                <td className="px-3 py-2 font-mono font-bold" dir="ltr">{p.docNo}</td>
                <td className="px-3 py-2 font-semibold">{p.title}</td>
                <td className="px-3 py-2 text-center fa-num">{p.bomCount || 0}</td>
                <td className="px-3 py-2 min-w-[160px]">
                  <Combobox
                    options={[
                      { value: "draft", label: "Draft" },
                      { value: "issued_to_procurement", label: "Issued to Procurement" },
                      { value: "offers_received", label: "Offers Received" },
                      { value: "tbe_ready", label: "TBE Ready" },
                      { value: "awarded", label: "Awarded" },
                    ]}
                    value={p.stage}
                    onChange={(v) => v && onSaveSuite({ ...suite, procurementDocs: suite.procurementDocs.map((x) => x.id === p.id ? { ...x, stage: v as DccProcurementDoc["stage"] } : x) })}
                    className="h-7 rounded-lg text-[11px]"
                  />
                </td>
                <td className="px-2 py-2"><Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: p.docNo, description: p.title, onConfirm: () => onSaveSuite({ ...suite, procurementDocs: suite.procurementDocs.filter((x) => x.id !== p.id) }, isRtl ? "مدرک خرید حذف شد." : "Procurement package deleted.") })} className="size-7 text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── 3. Library, Knowledge Management & DCC Settings ──
export function DccLibrarySettingsPanel({ suite, espNumber, vdisDocOptions, isRtl, onSaveSuite, onRequestDelete }: Props) {
  const [kind, setKind] = useState<DccLibraryItem["kind"]>("lesson_learned");
  const [title, setTitle] = useState("");
  const [refCode, setRefCode] = useState("");
  const [linkedDocNo, setLinkedDocNo] = useState("");
  const [tags, setTags] = useState("");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("all");

  const [pattern, setPattern] = useState(suite.settings.numberingPattern);
  const [trPrefix, setTrPrefix] = useState(suite.settings.transmittalPrefix);
  const [clientSla, setClientSla] = useState(suite.settings.clientSlaDays);
  const [contractorSla, setContractorSla] = useState(suite.settings.contractorSlaDays);

  const handleSaveSettings = async () => {
    await onSaveSuite(
      {
        ...suite,
        settings: {
          ...suite.settings,
          numberingPattern: pattern.trim() || "{ESP}-{DISC}-{TYPE}-{SEQ}",
          transmittalPrefix: trPrefix.trim() || "TRS-",
          clientSlaDays: Math.max(1, clientSla || 7),
          contractorSlaDays: Math.max(1, contractorSla || 10),
        },
      },
      isRtl ? "تنظیمات DCC ذخیره شد." : "DCC settings saved."
    );
  };

  const handleAddLib = async () => {
    if (!title.trim()) return;
    const item: DccLibraryItem = {
      id: `lib_${Date.now()}`,
      kind,
      title: title.trim(),
      refCode: refCode.trim() || undefined,
      linkedDocNo: linkedDocNo.trim() || undefined,
      tags: tags.trim() || undefined,
      notes: notes.trim() || undefined,
      date: new Date().toISOString().slice(0, 10),
    };
    const ok = await onSaveSuite({ ...suite, library: [item, ...suite.library] }, isRtl ? "در کتابخانه فنی ثبت شد." : "Added to knowledge library.");
    if (ok) {
      setTitle("");
      setRefCode("");
      setLinkedDocNo("");
      setTags("");
      setNotes("");
    }
  };

  const filteredLib = suite.library.filter((item) => {
    if (kindFilter !== "all" && item.kind !== kindFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const hay = [item.title, item.refCode || "", item.linkedDocNo || "", item.tags || "", item.notes || ""].join(" ").toLowerCase();
    return hay.includes(q);
  });

  return (
    <div className="space-y-5">
      {/* DCC Coordination & Numbering Settings */}
      <div className="p-4 rounded-2xl border border-border/60 bg-background space-y-3">
        <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
          <GearSix className="size-4 text-primary" />
          <span>{isRtl ? "رویه هماهنگی و شماره‌گذاری خودکار (Numbering & SLA)" : "Coordination Procedure, Numbering & SLA"}</span>
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-4 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Numbering Pattern</span>
            <Input dir="ltr" value={pattern} onChange={(e) => setPattern(e.target.value)} className="h-9 rounded-xl font-mono text-xs" />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Transmittal Prefix</span>
            <Input dir="ltr" value={trPrefix} onChange={(e) => setTrPrefix(e.target.value)} className="h-9 rounded-xl font-mono text-xs" />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Client SLA (d)</span>
            <Input type="number" min={1} value={clientSla} onChange={(e) => setClientSla(Number(e.target.value) || 7)} className="h-9 rounded-xl text-center fa-num text-xs" />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Contractor SLA (d)</span>
            <Input type="number" min={1} value={contractorSla} onChange={(e) => setContractorSla(Number(e.target.value) || 10)} className="h-9 rounded-xl text-center fa-num text-xs" />
          </div>
          <div className="sm:col-span-2">
            <Button type="button" onClick={handleSaveSettings} className="w-full h-9 rounded-xl text-xs font-bold">
              {isRtl ? "ذخیره تنظیمات" : "Save Settings"}
            </Button>
          </div>
        </div>
      </div>

      {/* Technical Library, FEED, Checklists & Lessons Learned */}
      <div className="p-4 rounded-2xl border border-border/60 bg-background space-y-3">
        <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
          <BookOpen className="size-4 text-primary" />
          <span>{isRtl ? "کتابخانه فنی، FEED، چک‌لیست و Lesson Learn" : "Technical Library, FEED, Checklists & Lessons Learned"}</span>
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-2 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Category</span>
            <Combobox
              options={[
                { value: "feed", label: "FEED Doc" },
                { value: "tech_sheet", label: "Technical Sheet" },
                { value: "non_mdr", label: "Non-MDR File" },
                { value: "standard", label: "Standard / Code" },
                { value: "checklist", label: "Checklist" },
                { value: "lesson_learned", label: "Lesson Learned" },
              ]}
              value={kind}
              onChange={(v) => setKind((v as DccLibraryItem["kind"]) || "lesson_learned")}
              showSearch={false}
              allowClear={false}
              className="h-9 rounded-xl text-xs"
            />
          </div>
          <div className="sm:col-span-4 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "عنوان *" : "Title *"}</span>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Check nozzle P1 elevation before IFA..." className="h-9 rounded-xl text-xs" />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "لینک به مدرک اصلی (MDR)" : "Link to MDR Doc"}</span>
            <Combobox options={vdisDocOptions} value={linkedDocNo} onChange={(v) => setLinkedDocNo(v || "")} placeholder="Link VDIS doc..." className="h-9 rounded-xl font-mono text-xs" allowClear creatable />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Ref Code</span>
            <Input dir="ltr" value={refCode} onChange={(e) => setRefCode(e.target.value)} placeholder="ASME Sec VIII" className="h-9 rounded-xl font-mono text-xs" />
          </div>
          <div className="sm:col-span-4 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "کلمات کلیدی / تگ‌ها" : "Keywords / Tags"}</span>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="tray, nace, feed" className="h-9 rounded-xl text-xs" />
          </div>
          <div className="sm:col-span-6 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "توضیحات فنی / خلاصه" : "Technical Notes / Summary"}</span>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Key findings, design reference, or notes..." className="h-9 rounded-xl text-xs" />
          </div>
          <div className="sm:col-span-2">
            <Button type="button" onClick={handleAddLib} disabled={!title.trim()} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
              <Plus className="size-4" />
              <span>{isRtl ? "ثبت" : "Add"}</span>
            </Button>
          </div>
        </div>

        {/* Intelligent Retrieval: Search & Category Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isRtl ? "جستجو در عنوان، کلمات کلیدی، تگ، Ref Code و مدارک لینک‌شده..." : "Search keywords, tags, ref code, linked doc..."}
            className="h-8 rounded-xl text-xs max-w-md"
          />
          <Combobox
            options={[
              { value: "all", label: isRtl ? "همه دسته‌ها" : "All Categories" },
              { value: "feed", label: "FEED Doc" },
              { value: "tech_sheet", label: "Technical Sheet" },
              { value: "non_mdr", label: "Non-MDR File" },
              { value: "standard", label: "Standard / Code" },
              { value: "checklist", label: "Checklist" },
              { value: "lesson_learned", label: "Lesson Learned" },
            ]}
            value={kindFilter}
            onChange={(v) => setKindFilter(v || "all")}
            showSearch={false}
            allowClear={false}
            fullWidth={false}
            triggerClassName="h-8 rounded-xl text-xs min-w-[140px]"
          />
          <span className="text-[11px] text-muted-foreground fa-num">
            {filteredLib.length} / {suite.library.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {filteredLib.length === 0 ? (
            <div className="sm:col-span-2 py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
              {isRtl ? "موردی مطابق جستجو پیدا نشد." : "No knowledge items match your search."}
            </div>
          ) : (
            filteredLib.map((item) => (
              <div key={item.id} className="p-3 rounded-xl border border-border/50 bg-muted/15 flex items-start justify-between gap-2">
                <div className="text-start min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">{item.kind}</span>
                    {item.refCode && (
                      espNumber ? (
                        <a
                          href={`/api/projects/doc-file?esp=${encodeURIComponent(espNumber)}&docNo=${encodeURIComponent(item.refCode)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          dir="ltr"
                          className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold text-primary hover:underline"
                          title={isRtl ? "باز کردن فایل مرجع" : "Open attached reference"}
                        >
                          <span>{item.refCode}</span>
                          <ArrowSquareOut className="size-3" />
                        </a>
                      ) : (
                        <span dir="ltr" className="font-mono text-[10px] text-muted-foreground">{item.refCode}</span>
                      )
                    )}
                    {item.linkedDocNo && (
                      <span dir="ltr" className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-700 font-mono text-[10px] font-bold">
                        {item.linkedDocNo}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-foreground mt-1"><bdi>{item.title}</bdi></p>
                  {item.notes && <p className="text-[11px] text-muted-foreground mt-0.5"><bdi>{item.notes}</bdi></p>}
                  {item.tags && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {item.tags.split(",").map((tg) => tg.trim()).filter(Boolean).map((tg) => (
                        <button
                          key={tg}
                          type="button"
                          onClick={() => setSearch(tg)}
                          className="px-1.5 py-0.5 rounded bg-muted hover:bg-primary/10 text-[10px] text-muted-foreground hover:text-primary cursor-pointer"
                        >
                          #{tg}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: item.title, description: item.refCode || item.kind, onConfirm: () => onSaveSuite({ ...suite, library: suite.library.filter((x) => x.id !== item.id) }, isRtl ? "مورد کتابخانه حذف شد." : "Library item deleted.") })} className="size-7 text-muted-foreground hover:text-destructive shrink-0"><Trash2 className="size-3.5" /></Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
