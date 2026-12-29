// src/modules/projects/components/dcc/DccCommentsTqPanel.tsx
"use client";

import React, { useState, useMemo } from "react";
import {
  ChatText,
  Plus,
  Trash as Trash2,
  WarningCircle,
  PauseCircle,
  PlayCircle,
  Question,
  CheckCircle,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  DccSuiteData,
  DccCommentSheet,
  DccHoldRecord,
  DccTqRecord,
  DccDeleteRequest,
} from "./dcc.types";

interface Props {
  suite: DccSuiteData;
  vdisDocOptions: ComboboxOption[];
  isRtl: boolean;
  onSaveSuite: (next: DccSuiteData, msg?: string) => Promise<boolean>;
  onRequestDelete: (req: DccDeleteRequest) => void;
}

export function DccCommentsTqPanel({
  suite,
  vdisDocOptions,
  isRtl,
  onSaveSuite,
  onRequestDelete,
}: Props) {
  const [section, setSection] = useState<"comments" | "holds" | "tqs">("comments");

  // Comment Sheet form
  const [cDocNo, setCDocNo] = useState("");
  const [cRev, setCRev] = useState("00");
  const [cIssuer, setCIssuer] = useState<"client" | "consultant">("client");
  const [cCount, setCCount] = useState(1);
  const [cSummary, setCSummary] = useState("");
  const [cReworkOwner, setCReworkOwner] = useState("");

  // Hold form
  const [hDocNo, setHDocNo] = useState("");
  const [hReason, setHReason] = useState("");
  const [hOwner, setHOwner] = useState<DccHoldRecord["owner"]>("client");

  // TQ form
  const [tqDocNo, setTqDocNo] = useState("");
  const [tqMrNo, setTqMrNo] = useState("");
  const [tqSubject, setTqSubject] = useState("");
  const [tqParty, setTqParty] = useState<DccTqRecord["party"]>("client");
  const [tqQuestion, setTqQuestion] = useState("");

  // Auto-detect rework (same docNo commented > 1 time!)
  const commentCountsByDoc = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of suite.commentSheets) {
      const k = c.docNo.trim().toLowerCase();
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }, [suite.commentSheets]);

  const handleAddComment = async () => {
    if (!cDocNo.trim() || !cSummary.trim()) {
      toast.error(isRtl ? "شماره مدرک و خلاصه کامنت الزامی است." : "Doc No. and summary are required.");
      return;
    }
    const seq = String(suite.commentSheets.length + 1).padStart(4, "0");
    const priorCount = commentCountsByDoc.get(cDocNo.trim().toLowerCase()) || 0;
    const isRework = priorCount >= 1;
    const sheet: DccCommentSheet = {
      id: `cmt_${Date.now()}`,
      sheetNo: `${suite.settings.commentPrefix}${seq}`,
      docNo: cDocNo.trim(),
      rev: cRev.trim() || "00",
      issuer: cIssuer,
      commentCount: Math.max(1, cCount || 1),
      isRework,
      reworkResponsible: isRework ? cReworkOwner.trim() || undefined : undefined,
      summary: cSummary.trim(),
      issueDate: new Date().toISOString().slice(0, 10),
      status: "open",
    };
    // Auto-loop: Comment Sheet automatically routes the document back to Designer (prepare) with Contractor SLA
    const contractorSla = suite.settings.contractorSlaDays || 10;
    const due = new Date();
    due.setDate(due.getDate() + contractorSla);
    const dueIso = due.toISOString().slice(0, 10);
    const wfIdx = suite.workflows.findIndex(
      (w) => w.docNo.trim().toLowerCase() === sheet.docNo.toLowerCase()
    );
    const routedStep = {
      id: wfIdx >= 0 ? suite.workflows[wfIdx].id : `wf_${Date.now()}`,
      docNo: sheet.docNo,
      title: sheet.docNo,
      stage: "prepare" as const,
      assignedRole: "Designer / Engineer",
      slaDays: contractorSla,
      dueDate: dueIso,
      ownerParty: "contractor" as const,
      notes: `${isRework ? "[REWORK] " : ""}Comment Sheet ${sheet.sheetNo}`,
      updatedAt: new Date().toISOString(),
    };
    const nextWorkflows =
      wfIdx >= 0
        ? suite.workflows.map((w, i) => (i === wfIdx ? routedStep : w))
        : [routedStep, ...suite.workflows];

    const ok = await onSaveSuite(
      { ...suite, commentSheets: [sheet, ...suite.commentSheets], workflows: nextWorkflows },
      isRework
        ? isRtl
          ? `کامنت شیت ${sheet.sheetNo} ثبت شد و به طراح برگشت داده شد (⚠ دوباره کاری)`
          : `${sheet.sheetNo} logged & routed to Designer (⚠ Rework)`
        : isRtl
          ? `کامنت شیت ${sheet.sheetNo} ثبت شد و به کارتابل طراح برگشت داده شد.`
          : `${sheet.sheetNo} logged & routed to Designer.`
    );
    if (ok) {
      setCSummary("");
      setCReworkOwner("");
      setCCount(1);
    }
  };

  const handleReplyComment = async (id: string) => {
    const seq = String(suite.commentSheets.filter((c) => c.replyNo).length + 1).padStart(4, "0");
    const next = suite.commentSheets.map((c) =>
      c.id === id
        ? {
            ...c,
            status: "replied" as const,
            replyNo: c.replyNo || `${suite.settings.replyPrefix}${seq}`,
            replyType: c.replyType || ("accepted" as const),
          }
        : c
    );
    await onSaveSuite({ ...suite, commentSheets: next }, isRtl ? "Reply Sheet ثبت شد." : "Reply Sheet issued.");
  };

  const handleConcludeComment = async (id: string, conclusion: DccCommentSheet["clientConclusion"]) => {
    const target = suite.commentSheets.find((c) => c.id === id);
    const next = suite.commentSheets.map((c) =>
      c.id === id
        ? {
            ...c,
            clientConclusion: conclusion,
            status: conclusion === "closed" || conclusion === "accepted" ? ("closed" as const) : ("open" as const),
          }
        : c
    );
    // Auto-loop: accepted/closed conclusion advances workflow to approved
    const nextWorkflows =
      target && (conclusion === "closed" || conclusion === "accepted")
        ? suite.workflows.map((w) =>
            w.docNo.trim().toLowerCase() === target.docNo.trim().toLowerCase()
              ? { ...w, stage: "approved" as const, updatedAt: new Date().toISOString() }
              : w
          )
        : suite.workflows;
    await onSaveSuite({ ...suite, commentSheets: next, workflows: nextWorkflows });
  };

  const handleAddHold = async () => {
    if (!hDocNo.trim() || !hReason.trim()) {
      toast.error(isRtl ? "مدرک و دلیل Hold الزامی است." : "Document and Hold reason are required.");
      return;
    }
    const item: DccHoldRecord = {
      id: `hold_${Date.now()}`,
      docNo: hDocNo.trim(),
      reason: hReason.trim(),
      owner: hOwner,
      holdDate: new Date().toISOString().slice(0, 10),
      status: "hold",
    };
    const ok = await onSaveSuite(
      { ...suite, holds: [item, ...suite.holds] },
      isRtl ? "مدرک در وضعیت Hold ثبت شد." : "Hold record logged."
    );
    if (ok) setHReason("");
  };

  const handleToggleHold = async (id: string) => {
    const next = suite.holds.map((h) =>
      h.id === id
        ? {
            ...h,
            status: h.status === "hold" ? ("released" as const) : ("hold" as const),
            releaseDate: h.status === "hold" ? new Date().toISOString().slice(0, 10) : undefined,
          }
        : h
    );
    await onSaveSuite({ ...suite, holds: next });
  };

  const handleAddTq = async () => {
    if (!tqSubject.trim() || !tqQuestion.trim()) {
      toast.error(isRtl ? "موضوع و سوال فنی الزامی است." : "Subject and question are required.");
      return;
    }
    const seq = String(suite.tqs.length + 1).padStart(3, "0");
    const item: DccTqRecord = {
      id: `tq_${Date.now()}`,
      tqNo: `TQ-${seq}`,
      docNo: tqDocNo.trim() || undefined,
      mrNo: tqMrNo.trim() || undefined,
      subject: tqSubject.trim(),
      party: tqParty,
      question: tqQuestion.trim(),
      date: new Date().toISOString().slice(0, 10),
      status: "open",
    };
    const ok = await onSaveSuite(
      { ...suite, tqs: [item, ...suite.tqs] },
      isRtl ? `${item.tqNo} ثبت شد.` : `${item.tqNo} logged.`
    );
    if (ok) {
      setTqSubject("");
      setTqQuestion("");
      setTqMrNo("");
    }
  };

  const reworkCount = suite.commentSheets.filter((c) => c.isRework).length;
  const activeHolds = suite.holds.filter((h) => h.status === "hold").length;
  const openTqs = suite.tqs.filter((t) => t.status === "open").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 flex-wrap">
        <Button
          type="button"
          size="sm"
          variant={section === "comments" ? "default" : "outline"}
          onClick={() => setSection("comments")}
          className="h-8 rounded-xl text-xs font-bold gap-1.5"
        >
          <ChatText className="size-3.5" />
          <span>{isRtl ? "کامنت و Reply Sheet" : "Comment & Reply Sheets"}</span>
          <span className="px-1.5 py-0.5 rounded-full bg-background/25 text-[10px] fa-num">{suite.commentSheets.length}</span>
          {reworkCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold fa-num">
              {reworkCount} {isRtl ? "دوباره‌کاری" : "Rework"}
            </span>
          )}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={section === "holds" ? "default" : "outline"}
          onClick={() => setSection("holds")}
          className="h-8 rounded-xl text-xs font-bold gap-1.5"
        >
          <PauseCircle className="size-3.5" />
          <span>{isRtl ? "مدارک Hold" : "Hold Register"}</span>
          <span className="px-1.5 py-0.5 rounded-full bg-background/25 text-[10px] fa-num">{activeHolds}</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant={section === "tqs" ? "default" : "outline"}
          onClick={() => setSection("tqs")}
          className="h-8 rounded-xl text-xs font-bold gap-1.5"
        >
          <Question className="size-3.5" />
          <span>{isRtl ? "استعلام فنی (TQ)" : "Technical Queries (TQ)"}</span>
          <span className="px-1.5 py-0.5 rounded-full bg-background/25 text-[10px] fa-num">{openTqs}</span>
        </Button>
      </div>

      {/* ── Comment & Reply Sheets ── */}
      {section === "comments" && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-3 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Doc No. *</span>
              <Combobox options={vdisDocOptions} value={cDocNo} onChange={(v) => setCDocNo(v || "")} placeholder="Select doc..." className="h-9 rounded-xl bg-background font-mono text-xs" allowClear creatable />
            </div>
            <div className="sm:col-span-1 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Rev</span>
              <Input dir="ltr" value={cRev} onChange={(e) => setCRev(e.target.value)} className="h-9 rounded-xl bg-background font-mono text-xs text-center" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "صادرکننده" : "Issuer"}</span>
              <Combobox options={[{ value: "client", label: "Client" }, { value: "consultant", label: "Consultant" }]} value={cIssuer} onChange={(v) => setCIssuer((v as "client" | "consultant") || "client")} className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "خلاصه کامنت *" : "Comment Summary *"}</span>
              <Input value={cSummary} onChange={(e) => setCSummary(e.target.value)} placeholder="Key remarks..." className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-1 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">#</span>
              <Input type="number" min={1} value={cCount} onChange={(e) => setCCount(Number(e.target.value) || 1)} className="h-9 rounded-xl bg-background text-center fa-num text-xs" />
            </div>
            <div className="sm:col-span-2">
              <Button type="button" onClick={handleAddComment} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
                <Plus className="size-4" />
                <span>{isRtl ? "ثبت کامنت" : "Log Sheet"}</span>
              </Button>
            </div>
          </div>

          {suite.commentSheets.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl">
              {isRtl ? "هنوز کامنت شیتی ثبت نشده است." : "No comment sheets logged yet."}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border/60">
              <table className="w-full text-xs">
                <thead className="bg-muted/40 text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-start font-bold">Sheet</th>
                    <th className="px-3 py-2 text-start font-bold">Doc No.</th>
                    <th className="px-3 py-2 text-start font-bold">{isRtl ? "خلاصه" : "Summary"}</th>
                    <th className="px-3 py-2 text-center font-bold">Rework</th>
                    <th className="px-3 py-2 text-start font-bold">Reply Sheet</th>
                    <th className="px-3 py-2 text-start font-bold">Conclusion</th>
                    <th className="px-2 py-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 bg-background">
                  {suite.commentSheets.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2 font-mono font-bold text-primary whitespace-nowrap" dir="ltr">{c.sheetNo}</td>
                      <td className="px-3 py-2 font-mono whitespace-nowrap" dir="ltr">{c.docNo} (R{c.rev})</td>
                      <td className="px-3 py-2"><bdi>{c.summary}</bdi></td>
                      <td className="px-3 py-2 text-center">
                        {c.isRework ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                            <WarningCircle className="size-3" weight="fill" />
                            Rework
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">1st</span>
                        )}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {c.replyNo ? (
                          <span className="font-mono text-[11px] font-bold text-emerald-600">{c.replyNo}</span>
                        ) : (
                          <Button type="button" size="sm" variant="outline" onClick={() => handleReplyComment(c.id)} className="h-7 px-2 rounded-lg text-[10px] font-bold">
                            + Issue Reply
                          </Button>
                        )}
                      </td>
                      <td className="px-3 py-2 min-w-[140px]">
                        <Combobox
                          options={[
                            { value: "accepted", label: "Accepted" },
                            { value: "revise_resubmit", label: "Revise & Resubmit" },
                            { value: "closed", label: "Closed" },
                          ]}
                          value={c.clientConclusion || ""}
                          onChange={(v) => v && handleConcludeComment(c.id, v as DccCommentSheet["clientConclusion"])}
                          placeholder="Pending..."
                          className="h-7 rounded-lg text-[11px]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: c.sheetNo, description: c.docNo, onConfirm: () => onSaveSuite({ ...suite, commentSheets: suite.commentSheets.filter((x) => x.id !== c.id) }, isRtl ? "کامنت شیت حذف شد." : "Comment sheet deleted.") })} className="size-7 text-muted-foreground hover:text-destructive">
                          <Trash2 className="size-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Hold Register ── */}
      {section === "holds" && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-3 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Doc No. *</span>
              <Combobox options={vdisDocOptions} value={hDocNo} onChange={(v) => setHDocNo(v || "")} placeholder="Select doc..." className="h-9 rounded-xl bg-background font-mono text-xs" allowClear creatable />
            </div>
            <div className="sm:col-span-5 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "دلیل Hold *" : "Hold Reason *"}</span>
              <Input value={hReason} onChange={(e) => setHReason(e.target.value)} placeholder="Waiting for nozzle orientation..." className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "مسئول" : "Party"}</span>
              <Combobox
                options={[
                  { value: "client", label: "Client" },
                  { value: "vendor", label: "Vendor" },
                  { value: "engineering", label: "Engineering" },
                  { value: "procurement", label: "Procurement" },
                ]}
                value={hOwner}
                onChange={(v) => setHOwner((v as DccHoldRecord["owner"]) || "client")}
                className="h-9 rounded-xl bg-background text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="button" onClick={handleAddHold} className="w-full h-9 rounded-xl text-xs font-bold gap-1 bg-amber-600 hover:bg-amber-700 text-white">
                <PauseCircle className="size-4" />
                <span>{isRtl ? "ثبت Hold" : "Log Hold"}</span>
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {suite.holds.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl">
                {isRtl ? "هیچ مدرکی در وضعیت Hold نیست." : "No documents on Hold."}
              </div>
            ) : (
              suite.holds.map((h) => (
                <div key={h.id} className={cn("p-3.5 rounded-2xl border flex items-center justify-between gap-3", h.status === "hold" ? "border-amber-500/40 bg-amber-500/[0.06]" : "border-border/60 bg-background opacity-75")}>
                  <div className="text-start min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span dir="ltr" className="font-mono text-xs font-extrabold text-primary">{h.docNo}</span>
                      <span className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-bold">{h.owner}</span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {h.holdDate}{h.releaseDate ? ` → ${h.releaseDate}` : ""}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-foreground mt-1"><bdi>{h.reason}</bdi></p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button type="button" size="sm" variant="outline" onClick={() => handleToggleHold(h.id)} className="h-8 px-2.5 rounded-xl text-[11px] font-bold gap-1">
                      {h.status === "hold" ? <PlayCircle className="size-3.5 text-emerald-600" /> : <CheckCircle className="size-3.5 text-emerald-600" />}
                      {h.status === "hold" ? (isRtl ? "رفع Hold" : "Release") : isRtl ? "آزاد شده" : "Released"}
                    </Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: h.docNo, description: h.reason, onConfirm: () => onSaveSuite({ ...suite, holds: suite.holds.filter((x) => x.id !== h.id) }, isRtl ? "رکورد Hold حذف شد." : "Hold record deleted.") })} className="size-8 text-muted-foreground hover:text-destructive">
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── Technical Queries (TQ) ── */}
      {section === "tqs" && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-3 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Doc Ref</span>
              <Combobox options={vdisDocOptions} value={tqDocNo} onChange={(v) => setTqDocNo(v || "")} placeholder="Link doc..." className="h-9 rounded-xl bg-background font-mono text-xs" allowClear creatable />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">MR Ref</span>
              <Input dir="ltr" value={tqMrNo} onChange={(e) => setTqMrNo(e.target.value)} placeholder="MR-001" className="h-9 rounded-xl bg-background font-mono text-xs" />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "موضوع *" : "Subject *"}</span>
              <Input value={tqSubject} onChange={(e) => setTqSubject(e.target.value)} placeholder="Material substitution..." className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "مخاطب" : "Party"}</span>
              <Combobox options={[{ value: "client", label: "Client" }, { value: "vendor", label: "Vendor" }, { value: "procurement", label: "Procurement" }]} value={tqParty} onChange={(v) => setTqParty((v as DccTqRecord["party"]) || "client")} className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2">
              <Button type="button" onClick={handleAddTq} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
                <Plus className="size-4" />
                <span>{isRtl ? "ثبت TQ" : "Add TQ"}</span>
              </Button>
            </div>
            <div className="sm:col-span-12">
              <Input value={tqQuestion} onChange={(e) => setTqQuestion(e.target.value)} placeholder={isRtl ? "شرح پرسش فنی *" : "Technical query details *"} className="h-9 rounded-xl bg-background text-xs" />
            </div>
          </div>

          <div className="space-y-2">
            {suite.tqs.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl">
                {isRtl ? "هنوز TQ ثبت نشده است." : "No Technical Queries logged yet."}
              </div>
            ) : (
              suite.tqs.map((t) => (
                <div key={t.id} className="p-3.5 rounded-2xl border border-border/60 bg-background flex items-start justify-between gap-3">
                  <div className="space-y-1 text-start min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span dir="ltr" className="font-mono text-xs font-extrabold text-primary">{t.tqNo}</span>
                      <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{t.party}</span>
                      {t.docNo && <span dir="ltr" className="font-mono text-[10px] text-muted-foreground">Doc: {t.docNo}</span>}
                      {t.mrNo && <span dir="ltr" className="font-mono text-[10px] text-muted-foreground">MR: {t.mrNo}</span>}
                    </div>
                    <p className="text-xs font-bold text-foreground"><bdi>{t.subject}</bdi></p>
                    <p className="text-xs text-muted-foreground"><bdi>{t.question}</bdi></p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Combobox
                      options={[
                        { value: "open", label: "Open" },
                        { value: "answered", label: "Answered" },
                        { value: "closed", label: "Closed" },
                      ]}
                      value={t.status}
                      onChange={(v) => v && onSaveSuite({ ...suite, tqs: suite.tqs.map((x) => x.id === t.id ? { ...x, status: v as DccTqRecord["status"] } : x) })}
                      showSearch={false}
                      allowClear={false}
                      fullWidth={false}
                      triggerClassName="h-7 rounded-lg text-[11px] min-w-[100px]"
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: t.tqNo, description: t.subject, onConfirm: () => onSaveSuite({ ...suite, tqs: suite.tqs.filter((x) => x.id !== t.id) }, isRtl ? "سوال فنی (TQ) حذف شد." : "TQ deleted.") })} className="size-7 text-muted-foreground hover:text-destructive">
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
