// src/modules/projects/components/dcc/DccCorrespondencePanel.tsx
"use client";

import React, { useState, useMemo } from "react";
import {
  EnvelopeSimple,
  Plus,
  Trash as Trash2,
  LinkSimple,
  BellRinging,
  Clock,
  CheckCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowsLeftRight,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  DccSuiteData,
  DccCorrespondence,
  DccCorrType,
  DccCorrDirection,
  DccCorrAction,
  DccCorrActionStatus,
  DccDeleteRequest,
} from "./dcc.types";

interface Props {
  suite: DccSuiteData;
  espNumber: string;
  vdisDocOptions: ComboboxOption[];
  isRtl: boolean;
  onSaveSuite: (next: DccSuiteData, msg?: string) => Promise<boolean>;
  onRequestDelete: (req: DccDeleteRequest) => void;
}

const TYPE_LABELS: Record<DccCorrType, { en: string; fa: string; cls: string }> = {
  letter: { en: "Letter", fa: "نامه", cls: "bg-indigo-500/10 text-indigo-700 border-indigo-500/30" },
  mom: { en: "MoM", fa: "صورتجلسه", cls: "bg-teal-500/10 text-teal-700 border-teal-500/30" },
  email: { en: "Email", fa: "ایمیل", cls: "bg-sky-500/10 text-sky-700 border-sky-500/30" },
};

export function DccCorrespondencePanel({
  suite,
  espNumber,
  vdisDocOptions,
  isRtl,
  onSaveSuite,
  onRequestDelete,
}: Props) {
  const items = suite.correspondences || [];
  const todayIso = new Date().toISOString().slice(0, 10);

  // Filters
  const [typeFilter, setTypeFilter] = useState("all");
  const [dirFilter, setDirFilter] = useState("all");
  const [discFilter, setDiscFilter] = useState("all");
  const [search, setSearch] = useState("");

  // New Correspondence form
  const [type, setType] = useState<DccCorrType>("letter");
  const [direction, setDirection] = useState<DccCorrDirection>("in");
  const [discipline, setDiscipline] = useState("Mechanical");
  const [subject, setSubject] = useState("");
  const [linkedDocNo, setLinkedDocNo] = useState("");
  const [party, setParty] = useState("");

  // Inline Action Assignment per correspondence
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actTitle, setActTitle] = useState("");
  const [actAssignee, setActAssignee] = useState("");
  const [actDue, setActDue] = useState("");

  const allActions = useMemo(
    () => items.flatMap((c) => c.actions.map((a) => ({ ...a, refNo: c.refNo, corrId: c.id }))),
    [items]
  );
  const openActions = allActions.filter((a) => a.status !== "completed");
  const overdueActions = openActions.filter((a) => a.dueDate && a.dueDate < todayIso);
  const completedActions = allActions.filter((a) => a.status === "completed");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((c) => {
      if (typeFilter !== "all" && c.type !== typeFilter) return false;
      if (dirFilter !== "all" && c.direction !== dirFilter) return false;
      if (discFilter !== "all" && c.discipline !== discFilter) return false;
      if (q) {
        const hay = [c.refNo, c.subject, c.linkedDocNo || "", c.senderOrRecipient || ""].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, typeFilter, dirFilter, discFilter, search]);

  const handleAddCorr = async () => {
    if (!subject.trim()) {
      toast.error(isRtl ? "موضوع مکاتبه الزامی است." : "Subject is required.");
      return;
    }
    const seq = String(items.length + 1).padStart(4, "0");
    const typeCode = type === "mom" ? "MOM" : type === "email" ? "EML" : "LTR";
    const entry: DccCorrespondence = {
      id: `cor_${Date.now()}`,
      refNo: `${espNumber || "PRJ"}-${typeCode}-${seq}`,
      type,
      direction,
      discipline,
      subject: subject.trim(),
      linkedDocNo: linkedDocNo.trim() || undefined,
      senderOrRecipient: party.trim() || undefined,
      date: todayIso,
      actions: [],
    };
    const ok = await onSaveSuite(
      { ...suite, correspondences: [entry, ...items] },
      isRtl ? `مکاتبه ${entry.refNo} ثبت شد.` : `Logged ${entry.refNo}.`
    );
    if (ok) {
      setSubject("");
      setLinkedDocNo("");
      setParty("");
    }
  };

  const handleAddAction = async (corrId: string) => {
    if (!actTitle.trim() || !actAssignee.trim()) {
      toast.error(isRtl ? "شرح اقدام و مسئول الزامی است." : "Action title and assignee required.");
      return;
    }
    const act: DccCorrAction = {
      id: `act_${Date.now()}`,
      title: actTitle.trim(),
      assignee: actAssignee.trim(),
      dueDate: actDue || undefined,
      status: "assigned",
    };
    const next = items.map((c) =>
      c.id === corrId ? { ...c, actions: [act, ...c.actions] } : c
    );
    const ok = await onSaveSuite(
      { ...suite, correspondences: next },
      isRtl ? "اقدام جدید به مکاتبه تخصیص داده شد." : "Action assigned."
    );
    if (ok) {
      setActTitle("");
      setActAssignee("");
      setActDue("");
    }
  };

  const handleUpdateActionStatus = async (
    corrId: string,
    actionId: string,
    status: DccCorrActionStatus
  ) => {
    const next = items.map((c) =>
      c.id === corrId
        ? {
            ...c,
            actions: c.actions.map((a) => (a.id === actionId ? { ...a, status } : a)),
          }
        : c
    );
    await onSaveSuite({ ...suite, correspondences: next });
  };

  return (
    <div className="space-y-4">
      {/* KPI Monitoring Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-2xl border border-border/60 bg-background">
          <span className="text-[11px] text-muted-foreground block">{isRtl ? "کل مکاتبات" : "Total Correspondence"}</span>
          <span className="text-xl font-extrabold fa-num">{items.length}</span>
        </div>
        <div className="p-3 rounded-2xl border border-sky-500/30 bg-sky-500/10">
          <span className="text-[11px] text-sky-700 dark:text-sky-300 block">{isRtl ? "اقدامات باز" : "Open Actions"}</span>
          <span className="text-xl font-extrabold text-sky-700 dark:text-sky-300 fa-num">{openActions.length}</span>
        </div>
        <div className={cn("p-3 rounded-2xl border", overdueActions.length > 0 ? "border-rose-500/40 bg-rose-500/10" : "border-border/60 bg-background")}>
          <span className={cn("text-[11px] block", overdueActions.length > 0 ? "text-rose-700 dark:text-rose-300" : "text-muted-foreground")}>
            {isRtl ? "مهلت گذشته (هشدار)" : "Overdue Alerts"}
          </span>
          <span className={cn("text-xl font-extrabold fa-num", overdueActions.length > 0 ? "text-rose-600" : "text-foreground")}>
            {overdueActions.length}
          </span>
        </div>
        <div className="p-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10">
          <span className="text-[11px] text-emerald-700 dark:text-emerald-300 block">{isRtl ? "تکمیل‌شده" : "Completed"}</span>
          <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 fa-num">{completedActions.length}</span>
        </div>
      </div>

      {/* Overdue Action Alarm Banner */}
      {overdueActions.length > 0 && (
        <div className="p-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs font-bold">
            <BellRinging className="size-4 shrink-0" weight="fill" />
            <span>
              {isRtl
                ? `هشدار ددلاین: ${overdueActions.length} اقدام مکاتبه‌ای از سررسید گذشته است.`
                : `Deadline Alarm: ${overdueActions.length} correspondence action(s) past due date.`}
            </span>
          </div>
          <span dir="ltr" className="font-mono text-[10.5px] text-rose-600">
            {overdueActions.slice(0, 3).map((a) => `${a.refNo} (${a.assignee})`).join(" · ")}
          </span>
        </div>
      )}

      {/* Register New Correspondence + Smart Document Link */}
      <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "نوع" : "Type"}</span>
          <Combobox
            options={[
              { value: "letter", label: isRtl ? "نامه (Letter)" : "Letter" },
              { value: "mom", label: isRtl ? "صورتجلسه (MoM)" : "MoM" },
              { value: "email", label: isRtl ? "ایمیل (Email)" : "Email" },
            ]}
            value={type}
            onChange={(v) => setType((v as DccCorrType) || "letter")}
            showSearch={false}
            allowClear={false}
            className="h-9 rounded-xl bg-background text-xs"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "جهت" : "Direction"}</span>
          <Combobox
            options={[
              { value: "in", label: isRtl ? "ورودی (IN)" : "Incoming" },
              { value: "out", label: isRtl ? "خروجی (OUT)" : "Outgoing" },
              { value: "internal", label: isRtl ? "داخلی" : "Internal" },
            ]}
            value={direction}
            onChange={(v) => setDirection((v as DccCorrDirection) || "in")}
            showSearch={false}
            allowClear={false}
            className="h-9 rounded-xl bg-background text-xs"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "دیسیپلین" : "Discipline"}</span>
          <Combobox
            options={[
              { value: "Mechanical", label: "Mechanical" },
              { value: "Process", label: "Process" },
              { value: "Piping", label: "Piping" },
              { value: "QC", label: "QC" },
              { value: "Commercial", label: "Commercial" },
              { value: "Management", label: "Management" },
            ]}
            value={discipline}
            onChange={(v) => setDiscipline(v || "Mechanical")}
            className="h-9 rounded-xl bg-background text-xs"
            creatable
          />
        </div>
        <div className="sm:col-span-3 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "موضوع *" : "Subject *"}</span>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Clarification on tray spacing..." className="h-9 rounded-xl bg-background text-xs" />
        </div>
        <div className="sm:col-span-3 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "لینک به مدرک (MDR)" : "Link to Document"}</span>
          <Combobox
            options={vdisDocOptions}
            value={linkedDocNo}
            onChange={(v) => setLinkedDocNo(v || "")}
            placeholder="Link VDIS doc..."
            className="h-9 rounded-xl bg-background font-mono text-xs"
            allowClear
            creatable
          />
        </div>
        <div className="sm:col-span-4 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "فرستنده / گیرنده" : "From / To"}</span>
          <Input value={party} onChange={(e) => setParty(e.target.value)} placeholder="Client / Consultant / Vendor..." className="h-9 rounded-xl bg-background text-xs" />
        </div>
        <div className="sm:col-span-2">
          <Button type="button" onClick={handleAddCorr} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
            <Plus className="size-4" />
            <span>{isRtl ? "ثبت مکاتبه" : "Register"}</span>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isRtl ? "جستجو شماره، موضوع، مدرک مرتبط..." : "Search Ref No., subject, linked doc..."}
          className="h-8 rounded-xl text-xs max-w-xs"
        />
        <Combobox
          options={[
            { value: "all", label: isRtl ? "همه انواع" : "All Types" },
            { value: "letter", label: "Letter" },
            { value: "mom", label: "MoM" },
            { value: "email", label: "Email" },
          ]}
          value={typeFilter}
          onChange={(v) => setTypeFilter(v || "all")}
          showSearch={false}
          allowClear={false}
          fullWidth={false}
          triggerClassName="h-8 rounded-xl text-xs min-w-[110px]"
        />
        <Combobox
          options={[
            { value: "all", label: isRtl ? "همه جهت‌ها" : "All Directions" },
            { value: "in", label: "Incoming" },
            { value: "out", label: "Outgoing" },
            { value: "internal", label: "Internal" },
          ]}
          value={dirFilter}
          onChange={(v) => setDirFilter(v || "all")}
          showSearch={false}
          allowClear={false}
          fullWidth={false}
          triggerClassName="h-8 rounded-xl text-xs min-w-[120px]"
        />
        <Combobox
          options={[
            { value: "all", label: isRtl ? "همه دیسیپلین‌ها" : "All Disciplines" },
            { value: "Mechanical", label: "Mechanical" },
            { value: "Process", label: "Process" },
            { value: "Piping", label: "Piping" },
            { value: "QC", label: "QC" },
            { value: "Commercial", label: "Commercial" },
            { value: "Management", label: "Management" },
          ]}
          value={discFilter}
          onChange={(v) => setDiscFilter(v || "all")}
          showSearch={false}
          allowClear={false}
          fullWidth={false}
          triggerClassName="h-8 rounded-xl text-xs min-w-[130px]"
        />
      </div>

      {/* Correspondence Cards with Action Assignment */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground border border-dashed rounded-2xl">
            <EnvelopeSimple className="size-7 mx-auto mb-1.5 opacity-40" />
            {isRtl ? "مکاتبه‌ای ثبت نشده است." : "No correspondence recorded yet."}
          </div>
        ) : (
          filtered.map((c) => {
            const tm = TYPE_LABELS[c.type];
            const isExpanded = expandedId === c.id;
            const pendingCnt = c.actions.filter((a) => a.status !== "completed").length;
            return (
              <div key={c.id} className="rounded-2xl border border-border/60 bg-background overflow-hidden">
                <div className="p-3.5 flex items-start justify-between gap-3 flex-wrap">
                  <div className="text-start space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span dir="ltr" className="font-mono text-xs font-extrabold text-primary">{c.refNo}</span>
                      <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", tm.cls)}>
                        {isRtl ? tm.fa : tm.en}
                      </span>
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold">
                        {c.direction === "in" ? <ArrowDownLeft className="size-3" /> : c.direction === "out" ? <ArrowUpRight className="size-3" /> : <ArrowsLeftRight className="size-3" />}
                        {c.direction.toUpperCase()}
                      </span>
                      <span className="text-[10.5px] text-muted-foreground">{c.discipline} · {c.date}</span>
                      {c.linkedDocNo && (
                        <span dir="ltr" className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/10 text-primary font-mono text-[10px] font-bold">
                          <LinkSimple className="size-3" />
                          {c.linkedDocNo}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-foreground"><bdi>{c.subject}</bdi></p>
                    {c.senderOrRecipient && (
                      <p className="text-[11px] text-muted-foreground">{c.senderOrRecipient}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant={isExpanded ? "default" : "outline"}
                      onClick={() => setExpandedId(isExpanded ? null : c.id)}
                      className="h-8 px-2.5 rounded-xl text-[11px] font-bold gap-1 fa-num"
                    >
                      <CheckCircle className="size-3.5" />
                      <span>{isRtl ? "اقدامات" : "Actions"} ({pendingCnt}/{c.actions.length})</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        onRequestDelete({
                          title: c.refNo,
                          description: c.subject,
                          onConfirm: () =>
                            onSaveSuite(
                              { ...suite, correspondences: items.filter((x) => x.id !== c.id) },
                              isRtl ? "مکاتبه حذف شد." : "Correspondence deleted."
                            ),
                        })
                      }
                      className="size-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-3.5 pb-3.5 pt-2.5 border-t border-border/50 bg-muted/15 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                      <div className="sm:col-span-5 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "شرح اقدام *" : "Action *"}</span>
                        <Input value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder="Respond to client clarification..." className="h-8 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "مسئول *" : "Assignee *"}</span>
                        <Input value={actAssignee} onChange={(e) => setActAssignee(e.target.value)} placeholder="Engineer name..." className="h-8 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "مهلت" : "Due Date"}</span>
                        <Input type="date" dir="ltr" value={actDue} onChange={(e) => setActDue(e.target.value)} className="h-8 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-2">
                        <Button type="button" size="sm" onClick={() => handleAddAction(c.id)} className="w-full h-8 rounded-lg text-[11px] font-bold">
                          {isRtl ? "تخصیص" : "Assign"}
                        </Button>
                      </div>
                    </div>

                    {c.actions.length > 0 && (
                      <div className="space-y-1.5">
                        {c.actions.map((a) => {
                          const isOver = a.status !== "completed" && a.dueDate && a.dueDate < todayIso;
                          return (
                            <div key={a.id} className={cn("px-3 py-2 rounded-xl border bg-background flex items-center justify-between gap-2 flex-wrap", isOver ? "border-rose-500/40" : "border-border/50")}>
                              <div className="text-start">
                                <span className="text-xs font-semibold text-foreground"><bdi>{a.title}</bdi></span>
                                <span className="text-[10.5px] text-muted-foreground ms-2">
                                  · {a.assignee}
                                  {a.dueDate && (
                                    <span className={cn("ms-1.5 font-mono inline-flex items-center gap-0.5", isOver && "text-rose-600 font-bold")}>
                                      <Clock className="size-3" />
                                      {a.dueDate}
                                    </span>
                                  )}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Combobox
                                  options={[
                                    { value: "assigned", label: "Assigned" },
                                    { value: "in_progress", label: "In Progress" },
                                    { value: "pending", label: "Pending" },
                                    { value: "completed", label: "Completed" },
                                  ]}
                                  value={a.status}
                                  onChange={(v) => v && handleUpdateActionStatus(c.id, a.id, v as DccCorrActionStatus)}
                                  showSearch={false}
                                  allowClear={false}
                                  fullWidth={false}
                                  triggerClassName="h-7 rounded-lg text-[11px] min-w-[115px]"
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() =>
                                    onRequestDelete({
                                      title: a.title,
                                      description: `${c.refNo} — ${a.assignee}`,
                                      onConfirm: () =>
                                        onSaveSuite(
                                          {
                                            ...suite,
                                            correspondences: items.map((x) =>
                                              x.id === c.id
                                                ? { ...x, actions: x.actions.filter((y) => y.id !== a.id) }
                                                : x
                                            ),
                                          },
                                          isRtl ? "اقدام حذف شد." : "Action deleted."
                                        ),
                                    })
                                  }
                                  className="size-7 text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
