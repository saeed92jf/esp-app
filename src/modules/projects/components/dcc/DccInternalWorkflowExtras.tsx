// src/modules/projects/components/dcc/DccInternalWorkflowExtras.tsx
"use client";

import React, { useState, useMemo } from "react";
import {
  Plus,
  Trash as Trash2,
  GitMerge,
  ShieldCheck,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  DccSuiteData,
  DccAccessLevel,
  DccDistributionRow,
  DccReviewNote,
  DccCommentSheet,
  DccDeleteRequest,
} from "./dcc.types";

const MATRIX_ROLES = [
  { key: "design", labelEn: "Design", labelFa: "طراحی" },
  { key: "lead", labelEn: "Lead Eng.", labelFa: "سرپرست" },
  { key: "qc", labelEn: "QC", labelFa: "کنترل کیفیت" },
  { key: "dcc", labelEn: "DCC", labelFa: "کنترل مدارک" },
  { key: "client", labelEn: "Client", labelFa: "کارفرما" },
] as const;

const ACCESS_ORDER: DccAccessLevel[] = ["none", "info", "review", "action"];

const ACCESS_META: Record<DccAccessLevel, { code: string; labelEn: string; labelFa: string; cls: string }> = {
  none: { code: "—", labelEn: "No Access", labelFa: "عدم دسترسی", cls: "bg-muted/40 text-muted-foreground border-border/50" },
  info: { code: "I", labelEn: "Info (Read)", labelFa: "اطلاع (فقط خواندن)", cls: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30" },
  review: { code: "R", labelEn: "Review", labelFa: "بررسی", cls: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30" },
  action: { code: "A", labelEn: "Action / Prepare", labelFa: "اقدام / تهیه", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
};

interface Props {
  suite: DccSuiteData;
  vdisDocOptions: ComboboxOption[];
  isRtl: boolean;
  onSaveSuite: (next: DccSuiteData, msg?: string) => Promise<boolean>;
  onRequestDelete: (req: DccDeleteRequest) => void;
}

export function DccDistributionMatrixPanel({
  suite,
  vdisDocOptions,
  isRtl,
  onSaveSuite,
  onRequestDelete,
}: Props) {
  const [docNo, setDocNo] = useState("");
  const rows = suite.distributionMatrix || [];

  const handleAddRow = async () => {
    const clean = docNo.trim();
    if (!clean) {
      toast.error(isRtl ? "مدرک را انتخاب کنید." : "Select a document first.");
      return;
    }
    if (rows.some((r) => r.docNo.toLowerCase() === clean.toLowerCase())) {
      toast.info(isRtl ? "این مدرک قبلاً در ماتریس ثبت شده است." : "Document already in matrix.");
      return;
    }
    const row: DccDistributionRow = {
      id: `dm_${Date.now()}`,
      docNo: clean,
      roles: {
        design: "action",
        lead: "review",
        qc: "review",
        dcc: "action",
        client: "review",
      },
    };
    const ok = await onSaveSuite(
      { ...suite, distributionMatrix: [row, ...rows] },
      isRtl ? "مدرک به ماتریس توزیع اضافه شد." : "Added to distribution matrix."
    );
    if (ok) setDocNo("");
  };

  const handleCycle = async (rowId: string, roleKey: string) => {
    const next = rows.map((r) => {
      if (r.id !== rowId) return r;
      const cur = r.roles[roleKey] || "none";
      const nextLevel = ACCESS_ORDER[(ACCESS_ORDER.indexOf(cur) + 1) % ACCESS_ORDER.length];
      return { ...r, roles: { ...r.roles, [roleKey]: nextLevel } };
    });
    await onSaveSuite({ ...suite, distributionMatrix: next });
  };

  return (
    <div className="space-y-3">
      <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 flex flex-col sm:flex-row gap-2.5 sm:items-end justify-between">
        <div className="flex-1 max-w-md space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">
            {isRtl ? "افزودن مدرک به ماتریس توزیع" : "Add Document to Distribution Matrix"}
          </span>
          <Combobox
            options={vdisDocOptions}
            value={docNo}
            onChange={(v) => setDocNo(v || "")}
            placeholder="Select doc..."
            className="h-9 rounded-xl bg-background font-mono text-xs"
            allowClear
            creatable
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-[10px]">
            {(["action", "review", "info", "none"] as const).map((k) => (
              <span key={k} className={cn("px-1.5 py-0.5 rounded border font-bold", ACCESS_META[k].cls)}>
                {ACCESS_META[k].code}: {isRtl ? ACCESS_META[k].labelFa : ACCESS_META[k].labelEn}
              </span>
            ))}
          </div>
          <Button type="button" onClick={handleAddRow} className="h-9 rounded-xl text-xs font-bold gap-1">
            <Plus className="size-4" />
            <span>{isRtl ? "افزودن" : "Add Row"}</span>
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border/60">
        <table className="w-full text-xs">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 text-start font-bold">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="size-3.5 text-primary" />
                  Doc No.
                </span>
              </th>
              {MATRIX_ROLES.map((r) => (
                <th key={r.key} className="px-2 py-2.5 text-center font-bold whitespace-nowrap">
                  {isRtl ? r.labelFa : r.labelEn}
                </th>
              ))}
              <th className="px-2 py-2.5 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40 bg-background">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={MATRIX_ROLES.length + 2} className="py-8 text-center text-muted-foreground">
                  {isRtl
                    ? "هنوز مدرکی در ماتریس توزیع تعریف نشده است. یک مدرک اضافه کنید و روی سلول‌ها کلیک کنید."
                    : "No distribution rows yet. Add a document and click any cell to cycle access (A / R / I / —)."}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-muted/15">
                  <td dir="ltr" className="px-3 py-2 font-mono font-bold text-primary whitespace-nowrap">
                    {row.docNo}
                  </td>
                  {MATRIX_ROLES.map((r) => {
                    const lvl = row.roles[r.key] || "none";
                    const meta = ACCESS_META[lvl];
                    return (
                      <td key={r.key} className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleCycle(row.id, r.key)}
                          title={isRtl ? meta.labelFa : meta.labelEn}
                          className={cn(
                            "w-9 h-7 rounded-lg border font-mono font-extrabold text-[11px] cursor-pointer hover:opacity-80 transition-opacity",
                            meta.cls
                          )}
                        >
                          {meta.code}
                        </button>
                      </td>
                    );
                  })}
                  <td className="px-2 py-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        onRequestDelete({
                          title: row.docNo,
                          description: isRtl ? "ردیف ماتریس توزیع" : "Distribution Matrix row",
                          onConfirm: () =>
                            onSaveSuite(
                              { ...suite, distributionMatrix: rows.filter((x) => x.id !== row.id) },
                              isRtl ? "ردیف از ماتریس توزیع حذف شد." : "Matrix row removed."
                            ),
                        })
                      }
                      className="size-7 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DccCommentConsolidationPanel({
  suite,
  vdisDocOptions,
  isRtl,
  onSaveSuite,
  onRequestDelete,
}: Props) {
  const [docNo, setDocNo] = useState("");
  const [reviewer, setReviewer] = useState("");
  const [role, setRole] = useState("Lead Engineer");
  const [note, setNote] = useState("");
  const notes = suite.reviewNotes || [];

  const groupedByDoc = useMemo(() => {
    const m = new Map<string, DccReviewNote[]>();
    for (const n of notes) {
      const k = n.docNo.trim();
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(n);
    }
    return Array.from(m.entries());
  }, [notes]);

  const handleAddNote = async () => {
    if (!docNo.trim() || !note.trim()) {
      toast.error(isRtl ? "مدرک و متن یادداشت الزامی است." : "Document and note text are required.");
      return;
    }
    const item: DccReviewNote = {
      id: `rn_${Date.now()}`,
      docNo: docNo.trim(),
      reviewer: reviewer.trim() || "Reviewer",
      role,
      note: note.trim(),
      date: new Date().toISOString().slice(0, 10),
    };
    const ok = await onSaveSuite(
      { ...suite, reviewNotes: [item, ...notes] },
      isRtl ? "یادداشت بررسی ثبت شد." : "Review note added."
    );
    if (ok) setNote("");
  };

  const handleMerge = async (targetDocNo: string, docNotes: DccReviewNote[]) => {
    const seq = String(suite.commentSheets.length + 1).padStart(4, "0");
    const prior = suite.commentSheets.filter(
      (c) => c.docNo.trim().toLowerCase() === targetDocNo.toLowerCase()
    ).length;
    const isRework = prior >= 1;
    const combinedSummary = docNotes
      .map((n, idx) => `${idx + 1}. [${n.reviewer} - ${n.role}]: ${n.note}`)
      .join(" | ");
    const sheet: DccCommentSheet = {
      id: `cmt_m_${Date.now()}`,
      sheetNo: `${suite.settings.commentPrefix}${seq}`,
      docNo: targetDocNo,
      rev: "00",
      issuer: "consultant",
      commentCount: docNotes.length,
      isRework,
      summary: combinedSummary,
      issueDate: new Date().toISOString().slice(0, 10),
      status: "open",
    };
    const remainingNotes = notes.filter(
      (n) => n.docNo.trim().toLowerCase() !== targetDocNo.toLowerCase()
    );
    await onSaveSuite(
      {
        ...suite,
        commentSheets: [sheet, ...suite.commentSheets],
        reviewNotes: remainingNotes,
      },
      isRtl
        ? `${docNotes.length} یادداشت در کامنت شیت ${sheet.sheetNo} تجمیع شد.`
        : `Merged ${docNotes.length} notes into ${sheet.sheetNo}.`
    );
  };

  return (
    <div className="space-y-3">
      <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-3 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">Doc No. *</span>
          <Combobox
            options={vdisDocOptions}
            value={docNo}
            onChange={(v) => setDocNo(v || "")}
            placeholder="Select doc..."
            className="h-9 rounded-xl bg-background font-mono text-xs"
            allowClear
            creatable
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "بررسی‌کننده" : "Reviewer"}</span>
          <Input value={reviewer} onChange={(e) => setReviewer(e.target.value)} placeholder="Name..." className="h-9 rounded-xl bg-background text-xs" />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "نقش" : "Role"}</span>
          <Combobox
            options={[
              { value: "Lead Engineer", label: "Lead Engineer" },
              { value: "Process Eng.", label: "Process Eng." },
              { value: "Mechanical Eng.", label: "Mechanical Eng." },
              { value: "QC Inspector", label: "QC Inspector" },
              { value: "Consultant", label: "Consultant" },
            ]}
            value={role}
            onChange={(v) => setRole(v || "Lead Engineer")}
            className="h-9 rounded-xl bg-background text-xs"
            creatable
          />
        </div>
        <div className="sm:col-span-3 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "متن کامنت *" : "Note *"}</span>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write review note..." className="h-9 rounded-xl bg-background text-xs" />
        </div>
        <div className="sm:col-span-2">
          <Button type="button" onClick={handleAddNote} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
            <Plus className="size-4" />
            <span>{isRtl ? "ثبت یادداشت" : "Add Note"}</span>
          </Button>
        </div>
      </div>

      {groupedByDoc.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl">
          {isRtl
            ? "یادداشتی برای تجمیع وجود ندارد. نظرات نفرات را اضافه کنید تا در یک کامنت شیت واحد ادغام شوند."
            : "No reviewer notes pending consolidation. Add notes from multiple reviewers to merge them into one Comment Sheet."}
        </div>
      ) : (
        <div className="space-y-2.5">
          {groupedByDoc.map(([targetDoc, docNotes]) => (
            <div key={targetDoc} className="p-3.5 rounded-2xl border border-border/60 bg-background space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span dir="ltr" className="font-mono text-xs font-extrabold text-primary">{targetDoc}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 text-[10px] font-bold fa-num">
                    {docNotes.length} {isRtl ? "یادداشت" : "notes"}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleMerge(targetDoc, docNotes)}
                  className="h-8 px-3 rounded-xl text-[11px] font-bold gap-1.5"
                >
                  <GitMerge className="size-3.5" />
                  <span>{isRtl ? "تجمیع در کامنت شیت" : "Merge → Comment Sheet"}</span>
                </Button>
              </div>
              <div className="space-y-1.5">
                {docNotes.map((n) => (
                  <div key={n.id} className="px-3 py-2 rounded-xl bg-muted/25 border border-border/40 flex items-center justify-between gap-2">
                    <div className="text-start min-w-0">
                      <span className="text-[10.5px] font-bold text-foreground">{n.reviewer}</span>
                      <span className="text-[10px] text-muted-foreground ms-1.5">({n.role} · {n.date})</span>
                      <p className="text-xs text-foreground mt-0.5"><bdi>{n.note}</bdi></p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        onRequestDelete({
                          title: `${n.reviewer} (${targetDoc})`,
                          description: n.note,
                          onConfirm: () =>
                            onSaveSuite(
                              { ...suite, reviewNotes: notes.filter((x) => x.id !== n.id) },
                              isRtl ? "یادداشت حذف شد." : "Note deleted."
                            ),
                        })
                      }
                      className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
