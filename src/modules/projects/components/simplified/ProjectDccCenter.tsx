// src/modules/projects/components/simplified/ProjectDccCenter.tsx
"use client";

import React, { useState, useMemo, useRef } from "react";
import {
  FolderOpen,
  ClipboardText,
  Plus,
  Trash as Trash2,
  MagnifyingGlass as Search,
  Tag,
  CaretDown,
  CaretRight,
  ClockCounterClockwise,
  ArrowDownLeft,
  ArrowUpRight,
  CloudArrowUp as UploadCloud,
  DownloadSimple as Download,
  CheckCircle as CheckCircle2,
  WarningCircle as AlertCircle,
  Clock,
  Export,
  ShieldCheck,
  Archive,
  ChatText,
  GitBranch,
  ChartLineUp,
  ShoppingCart,
  BookOpen,
  EnvelopeSimple,
  PresentationChart,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  ProjectVdisItem,
  ProjectVdisRevision,
  ProjectDccDocument,
} from "../../types/simplified-projects.types";
import { simplifiedProjectsService } from "../../services/simplified-projects.service";
import {
  readAttachmentFile,
  downloadAttachment,
} from "@/modules/tasks/components/TaskAttachmentList";
import {
  getDccSuite,
  generateNextDocNo,
  type DccSuiteData,
  type DccDeleteRequest,
} from "../dcc/dcc.types";
import { DccCommentsTqPanel } from "../dcc/DccCommentsTqPanel";
import { DccProgressCbsPanel } from "../dcc/DccProgressCbsPanel";
import {
  DccWorkflowPanel,
  DccLibrarySettingsPanel,
} from "../dcc/DccOpsPanels";
import { DccProcurementFullPanel } from "../dcc/DccProcurementFullPanel";
import { DccLifecycleStrip } from "../dcc/DccLifecycleStrip";
import { DccCorrespondencePanel } from "../dcc/DccCorrespondencePanel";
import { DccReportsDashboard } from "../dcc/DccReportsDashboard";

interface ProjectDccCenterProps {
  project: SimplifiedProject;
  isRtl: boolean;
  onProjectUpdated: (p: SimplifiedProject) => void;
}

const REV_STATUS_META: Record<
  ProjectVdisRevision["status"],
  { labelEn: string; labelFa: string; cls: string }
> = {
  issued: {
    labelEn: "Issued",
    labelFa: "ارسال‌شده",
    cls: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30",
  },
  code1_approved: {
    labelEn: "Code 1 — Approved",
    labelFa: "کد ۱ — تایید",
    cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  code2_comments: {
    labelEn: "Code 2 — Minor Comments",
    labelFa: "کد ۲ — تایید با کامنت جزئی",
    cls: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30",
  },
  code3_commented: {
    labelEn: "Code 3 — Commented",
    labelFa: "کد ۳ — اصلاح و ارسال مجدد",
    cls: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  code4_rejected: {
    labelEn: "Code 4 — Rejected",
    labelFa: "کد ۴ — مردود",
    cls: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
  info: {
    labelEn: "For Info",
    labelFa: "جهت اطلاع",
    cls: "bg-muted text-muted-foreground border-border/50",
  },
};

function downloadCsv(filename: string, rows: string[][]) {
  const esc = (s: string) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const csv = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function patchProject(
  project: SimplifiedProject,
  patch: Partial<SimplifiedProject>,
  onProjectUpdated: (p: SimplifiedProject) => void,
  successMsg?: string
) {
  try {
    const updated = await simplifiedProjectsService.updateProject(project.id, patch);
    onProjectUpdated(updated);
    if (successMsg) toast.success(successMsg);
    return true;
  } catch (err: any) {
    toast.error(err?.message || "Failed to save changes");
    return false;
  }
}

export function ProjectDccCenter({
  project,
  isRtl,
  onProjectUpdated,
}: ProjectDccCenterProps) {
  const vdis = project.vdis || [];
  const tags = project.tags || [];
  const dccDocs = project.dccDocuments || [];
  const suite = useMemo(() => getDccSuite(project), [project]);

  const [subView, setSubView] = useState<
    | "register"
    | "transmittals"
    | "actions"
    | "comments"
    | "workflow"
    | "progress"
    | "procurement"
    | "correspondence"
    | "reports"
    | "settings"
  >("register");
  const mdrImportRef = useRef<HTMLInputElement>(null);

  const handleSaveSuite = async (next: DccSuiteData, msg?: string): Promise<boolean> => {
    return patchProject(project, { dccSuite: next }, onProjectUpdated, msg);
  };

  const handleReserveTransmittal = async () => {
    const prefix = suite.settings.transmittalPrefix || "TRS-";
    const nextNum = dccDocs.length + suite.settings.reservedTransmittals.length + 1;
    const code = `${prefix}${String(nextNum).padStart(4, "0")}`;
    await handleSaveSuite(
      {
        ...suite,
        settings: {
          ...suite.settings,
          reservedTransmittals: [code, ...suite.settings.reservedTransmittals],
        },
      },
      isRtl ? `شماره ترنسمیتال ${code} رزرو شد.` : `Reserved ${code}`
    );
    setTrNo(code);
  };

  const handleImportMdrCsv = async (file: File) => {
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        toast.error(isRtl ? "فایل CSV خالی است." : "CSV file is empty.");
        return;
      }
      const existing = new Set(vdis.map((v) => v.docNo.trim().toLowerCase()));
      const added: ProjectVdisItem[] = [];
      for (const line of lines.slice(1)) {
        const cols = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((c) => c.replace(/^"|"$/g, "").trim());
        const dNo = cols[0];
        const dTitle = cols[1];
        if (!dNo || !dTitle || existing.has(dNo.toLowerCase())) continue;
        existing.add(dNo.toLowerCase());
        added.push({
          id: `vdis_imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          docNo: dNo,
          title: dTitle,
          discipline: cols[2] || "Mechanical",
          tagNo: cols[3] || "ALL",
          rev: cols[4] || "00",
          purpose: (["IFR", "IFA", "IFC", "IFI", "As-Built"].includes(cols[5]) ? cols[5] : "IFA") as ProjectVdisItem["purpose"],
          status: "pending",
          revisions: [],
        });
      }
      if (added.length === 0) {
        toast.info(isRtl ? "مدرک جدیدی برای ایمپورت یافت نشد." : "No new rows found to import.");
        return;
      }
      await patchProject(
        project,
        { vdis: [...vdis, ...added] },
        onProjectUpdated,
        isRtl ? `${added.length} مدرک از CSV وارد شد.` : `Imported ${added.length} documents from CSV.`
      );
    } catch {
      toast.error(isRtl ? "خطا در خواندن فایل CSV" : "Failed to parse CSV file");
    }
  };
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [discFilter, setDiscFilter] = useState<string>("all");
  const [groupByTag, setGroupByTag] = useState(true);
  const [collapsedTags, setCollapsedTags] = useState<Record<string, boolean>>({});
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<DccDeleteRequest | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Add VDIS Document form
  const [docNo, setDocNo] = useState("");
  const [title, setTitle] = useState("");
  const [discipline, setDiscipline] = useState("Mechanical");
  const [tagNo, setTagNo] = useState("");
  const [rev, setRev] = useState("00");
  const [purpose, setPurpose] = useState<ProjectVdisItem["purpose"]>("IFA");
  const [dueDate, setDueDate] = useState("");

  // Add Transmittal form
  const [trNo, setTrNo] = useState("");
  const [trDocRef, setTrDocRef] = useState("");
  const [trTitle, setTrTitle] = useState("");
  const [trRev, setTrRev] = useState("00");
  const [trDir, setTrDir] = useState<"in" | "out">("out");
  const [trFile, setTrFile] = useState<{ name: string; url: string } | null>(null);
  const trFileRef = useRef<HTMLInputElement>(null);

  // Add Revision inside modal
  const [revCode, setRevCode] = useState("00");
  const [revPurpose, setRevPurpose] = useState<ProjectVdisRevision["purpose"]>("IFA");
  const [revDirection, setRevDirection] = useState<"out" | "in">("out");
  const [revTransmittal, setRevTransmittal] = useState("");
  const [revSentDate, setRevSentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [revReceivedDate, setRevReceivedDate] = useState("");
  const [revStatus, setRevStatus] = useState<ProjectVdisRevision["status"]>("issued");
  const [revNotes, setRevNotes] = useState("");
  const [revFile, setRevFile] = useState<{ name: string; url: string } | null>(null);
  const revFileRef = useRef<HTMLInputElement>(null);

  const selectedDoc = useMemo(
    () => vdis.find((d) => d.id === selectedDocId) || null,
    [vdis, selectedDocId]
  );

  // Normalize Doc No by stripping trailing revision/code suffixes (e.g. -00, -01-CM, -02-AC)
  const normalizeBaseDoc = (raw: string): string =>
    raw
      .trim()
      .toLowerCase()
      .replace(/-(?:0?\d)(?:-(?:cm|ac|nc|re|wf|rev\d*))?$/i, "");

  const findVdisByDocRef = (docRef?: string): ProjectVdisItem | undefined => {
    const raw = (docRef || "").trim().toLowerCase();
    if (!raw) return undefined;
    const baseRef = normalizeBaseDoc(raw);
    return vdis.find((item) => {
      const cleanDoc = item.docNo.trim().toLowerCase();
      const baseDoc = normalizeBaseDoc(cleanDoc);
      return (
        raw === cleanDoc ||
        baseRef === baseDoc ||
        raw.includes(cleanDoc) ||
        cleanDoc.includes(raw) ||
        (baseDoc.length >= 6 && (baseRef.includes(baseDoc) || baseDoc.includes(baseRef)))
      );
    });
  };

  const getLinkedDcc = (item: ProjectVdisItem): ProjectDccDocument[] => {
    const cleanDoc = item.docNo.trim().toLowerCase();
    const baseDoc = normalizeBaseDoc(cleanDoc);
    return dccDocs.filter((d) => {
      const ref = (d.docRef || "").trim().toLowerCase();
      if (!ref) return false;
      const baseRef = normalizeBaseDoc(ref);
      return (
        ref === cleanDoc ||
        baseRef === baseDoc ||
        ref.includes(cleanDoc) ||
        cleanDoc.includes(ref) ||
        (baseDoc.length >= 6 && (baseRef.includes(baseDoc) || baseDoc.includes(baseRef)))
      );
    });
  };

  const vdisDocOptions = useMemo<ComboboxOption[]>(
    () =>
      vdis.map((item) => ({
        value: item.docNo,
        label: item.docNo,
        hint: [item.tagNo || "ALL", item.title].filter(Boolean).join(" — "),
        searchTerms: [item.docNo, item.title, item.tagNo || "", item.discipline],
      })),
    [vdis]
  );

  const getCombinedHistory = (item: ProjectVdisItem): ProjectVdisRevision[] => {
    const explicit = item.revisions || [];
    const linked = getLinkedDcc(item).map<ProjectVdisRevision>((d) => ({
      id: `dcc_link_${d.id}`,
      rev: d.rev || "00",
      purpose: "IFR",
      transmittalNo: d.transmittalNo,
      direction: d.direction,
      sentDate: d.direction === "out" ? d.date : undefined,
      receivedDate: d.direction === "in" ? d.date : undefined,
      status:
        d.status === "approved"
          ? "code1_approved"
          : d.status === "action_required"
            ? "code3_commented"
            : d.direction === "in"
              ? "info"
              : "issued",
      fileName: d.fileName,
      url: d.url,
      notes: d.title,
    }));
    const seen = new Set(explicit.map((r) => `${r.transmittalNo || ""}|${r.rev}|${r.direction}`));
    const merged = [...explicit];
    for (const l of linked) {
      const key = `${l.transmittalNo || ""}|${l.rev}|${l.direction}`;
      if (!seen.has(key)) merged.push(l);
    }
    return merged.sort((a, b) =>
      String(b.sentDate || b.receivedDate || "").localeCompare(
        String(a.sentDate || a.receivedDate || "")
      )
    );
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  // KPI metrics
  const approvedCount = vdis.filter((v) => v.status === "approved").length;
  const underReviewCount = vdis.filter(
    (v) => v.status === "under_review" || v.status === "submitted"
  ).length;
  const actionDocs = vdis.filter(
    (v) =>
      v.status === "rejected" ||
      v.status === "under_review" ||
      (v.dueDate && v.dueDate < todayIso && v.status !== "approved")
  );
  const approvalPct = vdis.length > 0 ? Math.round((approvedCount / vdis.length) * 100) : 0;

  const disciplineOptions = useMemo<ComboboxOption[]>(() => {
    const set = new Set<string>(["Mechanical", "Process", "Planning", "QC", "Piping", "DCC"]);
    for (const v of vdis) if (v.discipline) set.add(v.discipline);
    return [
      { value: "all", label: isRtl ? "همه دیسیپلین‌ها" : "All Disciplines" },
      ...Array.from(set).sort().map((d) => ({ value: d, label: d })),
    ];
  }, [vdis, isRtl]);

  const tagOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "ALL", label: isRtl ? "کل پروژه (General)" : "General (All Tags)" },
      ...tags.map((t) => ({ value: t.tagNo, label: t.tagNo, hint: t.equipmentType })),
    ],
    [tags, isRtl]
  );

  const filteredVdis = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vdis.filter((v) => {
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (discFilter !== "all" && v.discipline !== discFilter) return false;
      if (q) {
        const hay = [v.docNo, v.title, v.tagNo || "", v.discipline, v.purpose].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [vdis, search, statusFilter, discFilter]);

  const groupedEntries = useMemo(() => {
    const map = new Map<string, ProjectVdisItem[]>();
    for (const item of filteredVdis) {
      const key = (item.tagNo || "ALL").trim() || "ALL";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "ALL") return 1;
      if (b === "ALL") return -1;
      return a.localeCompare(b);
    });
  }, [filteredVdis]);

  // ── Actions ──
  const handleExportMasterCsv = () => {
    const header = [
      "Tag No",
      "Doc No",
      "Title",
      "Discipline",
      "Current Rev",
      "Purpose",
      "Status",
      "Due Date",
      "Latest Transmittal",
      "Sent Date",
      "Received Date",
      "Total Revisions",
    ];
    const rows = vdis.map((item) => {
      const h = getCombinedHistory(item);
      const latest = h[0];
      return [
        item.tagNo || "ALL",
        item.docNo,
        item.title,
        item.discipline,
        item.rev,
        item.purpose,
        item.status,
        item.dueDate || "",
        latest?.transmittalNo || "",
        latest?.sentDate || "",
        latest?.receivedDate || "",
        String(h.length),
      ];
    });
    downloadCsv(`${project.espNumber}_DCC_Master_Register.csv`, [header, ...rows]);
    toast.success(isRtl ? "خروجی اکسل (CSV) آماده شد." : "Audit-ready CSV exported.");
  };

  const handleAddVdisDoc = async () => {
    if (!docNo.trim() || !title.trim()) {
      toast.error(isRtl ? "شماره مدرک و عنوان الزامی است." : "Doc No. and Title are required.");
      return;
    }
    const next: ProjectVdisItem[] = [
      ...vdis,
      {
        id: `vdis_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        docNo: docNo.trim(),
        title: title.trim(),
        discipline,
        tagNo: tagNo || "ALL",
        rev: rev.trim() || "00",
        purpose,
        dueDate: dueDate || undefined,
        status: "pending",
        revisions: [],
      },
    ];
    const ok = await patchProject(
      project,
      { vdis: next },
      onProjectUpdated,
      isRtl ? "مدرک جدید به رجیستر DCC اضافه شد." : "Controlled document added."
    );
    if (ok) {
      setDocNo("");
      setTitle("");
      setRev("00");
      setDueDate("");
      setShowAddDoc(false);
    }
  };

  const handleStatusChange = async (id: string, status: ProjectVdisItem["status"]) => {
    await patchProject(
      project,
      { vdis: vdis.map((v) => (v.id === id ? { ...v, status } : v)) },
      onProjectUpdated
    );
  };

  const handleDeleteVdis = (id: string) => {
    const target = vdis.find((v) => v.id === id);
    setPendingDelete({
      title: target?.docNo || "Document",
      description: target?.title,
      onConfirm: async () => {
        const ok = await patchProject(
          project,
          { vdis: vdis.filter((v) => v.id !== id) },
          onProjectUpdated,
          isRtl ? "مدرک از رجیستر حذف شد." : "Document deleted."
        );
        if (ok && selectedDocId === id) setSelectedDocId(null);
      },
    });
  };

  const handleAddTransmittal = async () => {
    if (!trNo.trim() || !trTitle.trim()) {
      toast.error(isRtl ? "شماره ترنسمیتال و عنوان الزامی است." : "Transmittal No. and Title are required.");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const next: ProjectDccDocument[] = [
      {
        id: `dcc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        transmittalNo: trNo.trim(),
        docRef: trDocRef.trim() || undefined,
        title: trTitle.trim(),
        rev: trRev.trim() || "00",
        direction: trDir,
        docType: trDir === "in" ? "Incoming Transmittal" : "Outgoing Transmittal",
        date: today,
        status: trDir === "in" ? "received" : "sent",
        fileName: trFile?.name,
        url: trFile?.url,
      },
      ...dccDocs,
    ];

    // Auto-loop: OUT transmittal linked to a Doc Ref → move VDIS to under_review & route workflow to Client Review with SLA
    const matchedDoc = trDir === "out" ? findVdisByDocRef(trDocRef) : undefined;
    const nextVdis = matchedDoc
      ? vdis.map((item) =>
          item.id === matchedDoc.id && item.status !== "approved"
            ? { ...item, status: "under_review" as const }
            : item
        )
      : vdis;

    let nextSuite = suite;
    if (matchedDoc) {
      const clientSla = suite.settings.clientSlaDays || 7;
      const due = new Date();
      due.setDate(due.getDate() + clientSla);
      const dueIso = due.toISOString().slice(0, 10);
      const existsIdx = suite.workflows.findIndex(
        (w) => w.docNo.trim().toLowerCase() === matchedDoc.docNo.trim().toLowerCase()
      );
      const wfEntry = {
        id: existsIdx >= 0 ? suite.workflows[existsIdx].id : `wf_${Date.now()}`,
        docNo: matchedDoc.docNo,
        title: matchedDoc.title,
        stage: "client_review" as const,
        assignedRole: "Client Reviewer",
        slaDays: clientSla,
        dueDate: dueIso,
        ownerParty: "client" as const,
        notes: `Sent via ${trNo.trim()}`,
        updatedAt: new Date().toISOString(),
      };
      nextSuite = {
        ...suite,
        workflows:
          existsIdx >= 0
            ? suite.workflows.map((w, i) => (i === existsIdx ? wfEntry : w))
            : [wfEntry, ...suite.workflows],
      };
    }

    const ok = await patchProject(
      project,
      matchedDoc
        ? { dccDocuments: next, vdis: nextVdis, dccSuite: nextSuite }
        : { dccDocuments: next },
      onProjectUpdated,
      matchedDoc
        ? isRtl
          ? "ترنسمیتال ثبت شد و مدرک خودکار به بررسی کارفرما (Client Review) منتقل شد."
          : "Transmittal logged & routed to Client Review."
        : isRtl
          ? "ترنسمیتال جدید ثبت شد."
          : "Transmittal logged."
    );
    if (ok) {
      setTrNo("");
      setTrDocRef("");
      setTrTitle("");
      setTrRev("00");
      setTrFile(null);
    }
  };

  const handleAddRevision = async () => {
    if (!selectedDoc) return;
    const newRev: ProjectVdisRevision = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      rev: revCode.trim() || "00",
      purpose: revPurpose,
      transmittalNo: revTransmittal.trim() || undefined,
      direction: revDirection,
      sentDate: revSentDate || undefined,
      receivedDate: revReceivedDate || undefined,
      status: revStatus,
      fileName: revFile?.name,
      url: revFile?.url,
      notes: revNotes.trim() || undefined,
    };

    const nextVdis = vdis.map((item) => {
      if (item.id !== selectedDoc.id) return item;
      const autoStatus: ProjectVdisItem["status"] =
        revStatus === "code1_approved" || revStatus === "code2_comments"
          ? "approved"
          : revStatus === "code4_rejected"
            ? "rejected"
            : revStatus === "code3_commented"
              ? "under_review"
              : "submitted";
      return {
        ...item,
        rev: newRev.rev,
        purpose: newRev.purpose,
        status: autoStatus,
        revisions: [newRev, ...(item.revisions || [])],
      };
    });

    // Two-way sync: if a Transmittal No. was entered, also log it into the Transmittals ledger
    const nextDcc = newRev.transmittalNo
      ? [
          {
            id: `dcc_sync_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            transmittalNo: newRev.transmittalNo,
            docRef: selectedDoc.docNo,
            title: newRev.notes || selectedDoc.title,
            rev: newRev.rev,
            direction: newRev.direction,
            docType: newRev.direction === "in" ? "Incoming Transmittal" : "Outgoing Transmittal",
            date: newRev.sentDate || newRev.receivedDate || new Date().toISOString().slice(0, 10),
            status:
              newRev.status === "code1_approved" || newRev.status === "code2_comments"
                ? ("approved" as const)
                : newRev.status === "code3_commented" || newRev.status === "code4_rejected"
                  ? ("action_required" as const)
                  : newRev.direction === "in"
                    ? ("received" as const)
                    : ("sent" as const),
            fileName: newRev.fileName,
            url: newRev.url,
          },
          ...dccDocs,
        ]
      : dccDocs;

    const ok = await patchProject(
      project,
      { vdis: nextVdis, dccDocuments: nextDcc },
      onProjectUpdated,
      isRtl ? "رویژن و ترنسمیتال در هر دو جدول ثبت شد." : "Revision synced to Register & Transmittals."
    );
    if (ok) {
      setRevTransmittal("");
      setRevReceivedDate("");
      setRevNotes("");
      setRevFile(null);
    }
  };

  const renderTable = (items: ProjectVdisItem[]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="bg-muted/35 text-muted-foreground border-b border-border/50">
          <tr>
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">Doc No.</th>
            <th className="px-3 py-2 text-start font-bold">{isRtl ? "عنوان مدرک" : "Document Title"}</th>
            {!groupByTag && <th className="px-3 py-2 text-start font-bold">Tag</th>}
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">{isRtl ? "دیسیپلین" : "Disc."}</th>
            <th className="px-3 py-2 text-center font-bold whitespace-nowrap">Rev</th>
            <th className="px-3 py-2 text-center font-bold whitespace-nowrap">Purpose</th>
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">{isRtl ? "آخرین ترنس" : "Latest Trans."}</th>
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">{isRtl ? "ارسال / دریافت" : "Sent / Recv."}</th>
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">{isRtl ? "وضعیت" : "Status"}</th>
            <th className="px-2 py-2 w-16 text-center font-bold">{isRtl ? "سوابق" : "Audit"}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40 bg-background">
          {items.map((item) => {
            const history = getCombinedHistory(item);
            const latest = history[0];
            const isOverdue = item.dueDate && item.dueDate < todayIso && item.status !== "approved";
            return (
              <tr
                key={item.id}
                onClick={() => setSelectedDocId(item.id)}
                className="hover:bg-primary/[0.04] transition-colors cursor-pointer group"
              >
                <td className="px-3 py-2.5 font-mono font-bold text-primary whitespace-nowrap" dir="ltr">
                  <span className="group-hover:underline">{item.docNo}</span>
                </td>
                <td className="px-3 py-2.5 font-semibold text-foreground min-w-[200px]">
                  <div className="flex items-center gap-1.5">
                    <bdi>{item.title}</bdi>
                    {isOverdue && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 text-[9px] font-bold shrink-0">
                        {isRtl ? "تاخیر" : "Overdue"}
                      </span>
                    )}
                  </div>
                </td>
                {!groupByTag && (
                  <td className="px-3 py-2.5 font-mono text-muted-foreground whitespace-nowrap" dir="ltr">
                    {item.tagNo || "ALL"}
                  </td>
                )}
                <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap">{item.discipline}</td>
                <td className="px-3 py-2.5 text-center whitespace-nowrap">
                  <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono font-extrabold text-[11px]">
                    {item.rev}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-center whitespace-nowrap">
                  <span className="px-2 py-0.5 rounded bg-muted text-foreground font-mono text-[10px] font-bold">
                    {item.purpose}
                  </span>
                </td>
                <td className="px-3 py-2.5 font-mono text-[11px] text-foreground whitespace-nowrap" dir="ltr">
                  {latest?.transmittalNo || "—"}
                </td>
                <td className="px-3 py-2.5 font-mono text-[10.5px] text-muted-foreground whitespace-nowrap" dir="ltr">
                  {latest ? `${latest.sentDate || "—"} / ${latest.receivedDate || "—"}` : item.dueDate ? `Due: ${item.dueDate}` : "—"}
                </td>
                <td className="px-3 py-2 min-w-[136px]" onClick={(e) => e.stopPropagation()}>
                  <Combobox
                    options={[
                      { value: "pending", label: "Pending" },
                      { value: "submitted", label: "Submitted" },
                      { value: "under_review", label: "Under Review" },
                      { value: "approved", label: "Approved" },
                      { value: "rejected", label: "Rejected" },
                    ]}
                    value={item.status}
                    onChange={(v) => handleStatusChange(item.id, (v as ProjectVdisItem["status"]) || "pending")}
                    className="h-7 rounded-lg text-[11px] bg-background"
                  />
                </td>
                <td className="px-2 py-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedDocId(item.id)}
                      className="h-7 px-1.5 rounded-lg text-primary hover:bg-primary/10 gap-1 text-[10px] font-bold fa-num"
                    >
                      <ClockCounterClockwise className="size-3.5" />
                      {history.length > 0 ? history.length : ""}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteVdis(item.id)}
                      className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* ── Interactive 4-Stage Engineering DCC Lifecycle Strip ── */}
      <DccLifecycleStrip
        totalDocs={vdis.length}
        approvedDocs={approvedCount}
        underReviewDocs={underReviewCount}
        overdueDocs={actionDocs.length}
        transmittalCount={dccDocs.length}
        suite={suite}
        activeTab={subView}
        isRtl={isRtl}
        onNavigate={setSubView}
      />

      {/* ── Main Unified DCC Control Panel ── */}
      <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-4">
        {/* Header + Sub-view Switcher + Audit Export */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/60 border border-border/50 overflow-x-auto max-w-full">
            {(
              [
                { key: "register", labelFa: "رجیستر (MDR)", labelEn: "Register (MDR)", icon: ClipboardText, count: vdis.length },
                { key: "transmittals", labelFa: "ترنسمیتال‌ها", labelEn: "Transmittals", icon: FolderOpen, count: dccDocs.length },
                { key: "actions", labelFa: "نیازمند اقدام", labelEn: "Actions", icon: AlertCircle, count: actionDocs.length },
                { key: "comments", labelFa: "کامنت / Hold / TQ", labelEn: "Comments / Hold / TQ", icon: ChatText, count: suite.commentSheets.length + suite.holds.filter((h) => h.status === "hold").length + suite.tqs.length },
                { key: "workflow", labelFa: "گردش کار", labelEn: "Workflow", icon: GitBranch, count: suite.workflows.length },
                { key: "progress", labelFa: "S-Curve و CBS", labelEn: "S-Curve / CBS", icon: ChartLineUp, count: suite.cbsItems.length },
                { key: "procurement", labelFa: "خرید (MR/MTO)", labelEn: "Procurement", icon: ShoppingCart, count: suite.procurementDocs.length },
                { key: "correspondence", labelFa: "مکاتبات", labelEn: "Correspondence", icon: EnvelopeSimple, count: (suite.correspondences || []).length },
                { key: "reports", labelFa: "گزارش‌ها", labelEn: "Reports", icon: PresentationChart, count: 0 },
                { key: "settings", labelFa: "کتابخانه و تنظیمات", labelEn: "Library / Config", icon: BookOpen, count: suite.library.length },
              ] as const
            ).map((sv) => {
              const Icon = sv.icon;
              return (
                <button
                  key={sv.key}
                  type="button"
                  onClick={() => setSubView(sv.key)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer",
                    subView === sv.key
                      ? "bg-background text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{isRtl ? sv.labelFa : sv.labelEn}</span>
                  {sv.count > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-muted text-[9.5px] fa-num">{sv.count}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 flex-wrap">
            <input
              ref={mdrImportRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportMdrCsv(f);
                e.target.value = "";
              }}
            />
            {subView === "register" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => mdrImportRef.current?.click()}
                className="h-9 px-3 rounded-xl text-xs font-bold gap-1.5"
                title="CSV columns: DocNo, Title, Discipline, TagNo, Rev, Purpose"
              >
                <Download className="size-4" />
                <span>{isRtl ? "ایمپورت MDR (CSV)" : "Import MDR"}</span>
              </Button>
            )}
            {subView === "transmittals" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReserveTransmittal}
                className="h-9 px-3 rounded-xl text-xs font-bold gap-1.5"
              >
                <Plus className="size-4" />
                <span>{isRtl ? "رزرو شماره ترنس" : "Reserve No."}</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportMasterCsv}
              className="h-9 px-3 rounded-xl text-xs font-bold gap-1.5"
            >
              <Export className="size-4" />
              <span>{isRtl ? "خروجی ممیزی (CSV)" : "Export CSV"}</span>
            </Button>
            {subView === "register" && (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  setShowAddDoc((v) => {
                    const nextOpen = !v;
                    if (nextOpen && !docNo.trim()) {
                      setDocNo(
                        generateNextDocNo(
                          suite.settings.numberingPattern,
                          project.espNumber,
                          discipline,
                          vdis.length + 1
                        )
                      );
                    }
                    return nextOpen;
                  })
                }
                className="h-9 px-3 rounded-xl text-xs font-bold gap-1.5"
              >
                <Plus className="size-4" />
                <span>{isRtl ? "افزودن مدرک" : "New Document"}</span>
              </Button>
            )}
          </div>
        </div>

        {/* ═══ SUB-VIEW 1: MASTER REGISTER (VDIS) ═══ */}
        {subView === "register" && (
          <div className="space-y-3.5">
            {showAddDoc && (
              <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-muted-foreground">Doc No. *</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDocNo(
                          generateNextDocNo(
                            suite.settings.numberingPattern,
                            project.espNumber,
                            discipline,
                            vdis.length + 1
                          )
                        )
                      }
                      className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                    >
                      {isRtl ? "تولید خودکار" : "Auto No."}
                    </button>
                  </div>
                  <Input dir="ltr" value={docNo} onChange={(e) => setDocNo(e.target.value)} placeholder={generateNextDocNo(suite.settings.numberingPattern, project.espNumber, discipline, vdis.length + 1)} className="h-9 rounded-xl bg-background font-mono text-xs" />
                </div>
                <div className="sm:col-span-3 space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "عنوان مدرک *" : "Title *"}</span>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="General Arrangement Drawing" className="h-9 rounded-xl bg-background text-xs" />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground block">Tag</span>
                  <Combobox options={tagOptions} value={tagNo} onChange={(v) => setTagNo(v || "")} placeholder="ALL" className="h-9 rounded-xl bg-background text-xs" creatable />
                </div>
                <div className="sm:col-span-1 space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground block">Rev</span>
                  <Input dir="ltr" value={rev} onChange={(e) => setRev(e.target.value)} className="h-9 rounded-xl bg-background text-center font-mono text-xs" />
                </div>
                <div className="sm:col-span-1 space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground block">Purpose</span>
                  <Combobox
                    options={[
                      { value: "IFA", label: "IFA" },
                      { value: "IFR", label: "IFR" },
                      { value: "IFC", label: "IFC" },
                      { value: "IFI", label: "IFI" },
                      { value: "As-Built", label: "As-Built" },
                    ]}
                    value={purpose}
                    onChange={(v) => setPurpose((v as ProjectVdisItem["purpose"]) || "IFA")}
                    className="h-9 rounded-xl bg-background text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button type="button" onClick={handleAddVdisDoc} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
                    <Plus className="size-4" />
                    <span>{isRtl ? "ثبت مدرک" : "Save"}</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Filters Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isRtl ? "جستجو: شماره مدرک، عنوان، تگ..." : "Search Doc No., title, tag..."}
                  className="h-9 rounded-xl ps-9 bg-background text-xs"
                />
              </div>
              <Combobox
                options={disciplineOptions}
                value={discFilter}
                onChange={(v) => setDiscFilter(v || "all")}
                showSearch={false}
                allowClear={false}
                fullWidth={false}
                triggerClassName="h-9 rounded-xl text-xs min-w-[140px]"
              />
              <Combobox
                options={[
                  { value: "all", label: isRtl ? "همه وضعیت‌ها" : "All Statuses" },
                  { value: "pending", label: "Pending" },
                  { value: "submitted", label: "Submitted" },
                  { value: "under_review", label: "Under Review" },
                  { value: "approved", label: "Approved" },
                  { value: "rejected", label: "Rejected" },
                ]}
                value={statusFilter}
                onChange={(v) => setStatusFilter(v || "all")}
                showSearch={false}
                allowClear={false}
                fullWidth={false}
                triggerClassName="h-9 rounded-xl text-xs min-w-[130px]"
              />
              <Button
                type="button"
                size="sm"
                variant={groupByTag ? "default" : "outline"}
                onClick={() => setGroupByTag((v) => !v)}
                className="h-9 px-3 rounded-xl text-xs font-bold gap-1.5"
              >
                <Tag className="size-3.5" />
                <span>{isRtl ? "گروه‌بندی تگ" : "Group by Tag"}</span>
              </Button>
            </div>

            {filteredVdis.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-muted/10">
                {isRtl ? "مدرکی مطابق فیلترها پیدا نشد." : "No controlled documents match the filters."}
              </div>
            ) : groupByTag ? (
              <div className="space-y-3">
                {groupedEntries.map(([tagKey, items]) => {
                  const isCollapsed = Boolean(collapsedTags[tagKey]);
                  const tagApproved = items.filter((i) => i.status === "approved").length;
                  const pct = items.length > 0 ? Math.round((tagApproved / items.length) * 100) : 0;
                  const tagMeta = tags.find((t) => t.tagNo.toUpperCase() === tagKey.toUpperCase());
                  return (
                    <div key={tagKey} className="rounded-2xl border border-border/60 overflow-hidden bg-background">
                      <button
                        type="button"
                        onClick={() => setCollapsedTags((prev) => ({ ...prev, [tagKey]: !prev[tagKey] }))}
                        className="w-full px-4 py-2.5 bg-muted/30 hover:bg-muted/50 transition-colors flex items-center justify-between gap-3 cursor-pointer text-start"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isCollapsed ? <CaretRight className="size-4 text-muted-foreground shrink-0" /> : <CaretDown className="size-4 text-primary shrink-0" />}
                          <span dir="ltr" className="font-mono text-xs sm:text-sm font-extrabold text-primary shrink-0">
                            {tagKey === "ALL" ? "General (All Tags)" : tagKey}
                          </span>
                          {tagMeta?.equipmentType && (
                            <span className="text-[11px] text-muted-foreground truncate hidden sm:inline">— {tagMeta.equipmentType}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0 fa-num">
                          <div className="hidden sm:flex items-center gap-1.5">
                            <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-[10px] font-bold text-emerald-600">{pct}%</span>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                            {items.length} {isRtl ? "مدرک" : "docs"}
                          </span>
                        </div>
                      </button>
                      {!isCollapsed && renderTable(items)}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-border/60 overflow-hidden bg-background">
                {renderTable(filteredVdis)}
              </div>
            )}
          </div>
        )}

        {/* ═══ SUB-VIEW 2: TRANSMITTALS LOG (IN / OUT) ═══ */}
        {subView === "transmittals" && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-2 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">Transmittal *</span>
                <Input dir="ltr" value={trNo} onChange={(e) => setTrNo(e.target.value)} placeholder="TR-001" className="h-9 rounded-xl bg-background font-mono text-xs" />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">Doc Ref (VDIS)</span>
                <Combobox
                  options={vdisDocOptions}
                  value={trDocRef}
                  onChange={(v) => setTrDocRef(v || "")}
                  placeholder={isRtl ? "انتخاب مدرک..." : "Link VDIS doc..."}
                  className="h-9 rounded-xl bg-background font-mono text-xs"
                  allowClear
                  creatable
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "موضوع *" : "Title *"}</span>
                <Input value={trTitle} onChange={(e) => setTrTitle(e.target.value)} placeholder="Submittal package..." className="h-9 rounded-xl bg-background text-xs" />
              </div>
              <div className="sm:col-span-1 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">Rev</span>
                <Input dir="ltr" value={trRev} onChange={(e) => setTrRev(e.target.value)} className="h-9 rounded-xl bg-background text-center font-mono text-xs" />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "جهت" : "Direction"}</span>
                <Combobox
                  options={[
                    { value: "out", label: isRtl ? "خروجی (OUT)" : "OUT (Sent)" },
                    { value: "in", label: isRtl ? "ورودی (IN)" : "IN (Received)" },
                  ]}
                  value={trDir}
                  onChange={(v) => setTrDir((v as "in" | "out") || "out")}
                  className="h-9 rounded-xl bg-background text-xs"
                />
              </div>
              <div className="sm:col-span-2 flex gap-1.5">
                <input ref={trFileRef} type="file" className="hidden" onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const item = await readAttachmentFile(f);
                    setTrFile({ name: item.name, url: item.url || "" });
                    toast.success(item.name);
                  } catch {}
                }} />
                <Button type="button" variant="outline" size="icon" onClick={() => trFileRef.current?.click()} className={cn("h-9 w-9 rounded-xl shrink-0", trFile && "border-emerald-500 text-emerald-600")}>
                  <UploadCloud className="size-4" />
                </Button>
                <Button type="button" onClick={handleAddTransmittal} className="flex-1 h-9 rounded-xl text-xs font-bold gap-1">
                  <Plus className="size-4" />
                  <span>{isRtl ? "ثبت" : "Log"}</span>
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border/60">
              <table className="w-full text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-b border-border/50">
                  <tr>
                    <th className="px-3 py-2.5 text-start font-bold">Dir</th>
                    <th className="px-3 py-2.5 text-start font-bold">Transmittal No.</th>
                    <th className="px-3 py-2.5 text-start font-bold">Doc Ref</th>
                    <th className="px-3 py-2.5 text-start font-bold">{isRtl ? "موضوع" : "Subject"}</th>
                    <th className="px-3 py-2.5 text-center font-bold">Rev</th>
                    <th className="px-3 py-2.5 text-start font-bold">{isRtl ? "تاریخ" : "Date"}</th>
                    <th className="px-2 py-2.5 w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 bg-background">
                  {dccDocs.map((d) => {
                    const linkedDoc = findVdisByDocRef(d.docRef);
                    return (
                    <tr key={d.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2.5">
                        <span className={cn("inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border", d.direction === "in" ? "bg-sky-500/10 text-sky-700 border-sky-500/30" : "bg-emerald-500/10 text-emerald-700 border-emerald-500/30")}>
                          {d.direction === "in" ? <ArrowDownLeft className="size-3" /> : <ArrowUpRight className="size-3" />}
                          {d.direction.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono font-bold text-primary whitespace-nowrap" dir="ltr">{d.transmittalNo}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap" dir="ltr">
                        {linkedDoc ? (
                          <button
                            type="button"
                            onClick={() => setSelectedDocId(linkedDoc.id)}
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-primary hover:underline cursor-pointer"
                            title={isRtl ? "باز کردن تاریخچه در Master Register" : "Open in Master Register"}
                          >
                            <span>{d.docRef}</span>
                            {linkedDoc.tagNo && (
                              <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[9px] font-bold">
                                {linkedDoc.tagNo}
                              </span>
                            )}
                          </button>
                        ) : (
                          <span className="font-mono text-muted-foreground">{d.docRef || "—"}</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-semibold"><bdi>{d.title}</bdi></td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold">{d.rev}</td>
                      <td className="px-3 py-2.5 font-mono text-muted-foreground whitespace-nowrap" dir="ltr">{d.date}</td>
                      <td className="px-2 py-2.5 flex items-center justify-end gap-1">
                        {d.url ? (
                          <Button type="button" variant="ghost" size="icon" onClick={() => d.url && downloadAttachment({ name: d.fileName || d.title, url: d.url })} className="size-7 rounded-lg text-primary">
                            <Download className="size-3.5" />
                          </Button>
                        ) : d.docRef ? (
                          <a
                            href={`/api/projects/doc-file?esp=${encodeURIComponent(project.espNumber)}&docNo=${encodeURIComponent(d.docRef)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="size-7 rounded-lg text-primary hover:bg-primary/10 inline-flex items-center justify-center"
                            title={isRtl ? "باز کردن فایل پیوست" : "Open attached file"}
                          >
                            <Download className="size-3.5" />
                          </a>
                        ) : null}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            setPendingDelete({
                              title: d.transmittalNo,
                              description: d.title,
                              onConfirm: () =>
                                patchProject(
                                  project,
                                  { dccDocuments: dccDocs.filter((x) => x.id !== d.id) },
                                  onProjectUpdated,
                                  isRtl ? "ترنسمیتال حذف شد." : "Transmittal deleted."
                                ),
                            })
                          }
                          className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══ SUB-VIEW 3: PENDING ACTIONS & OVERDUE ═══ */}
        {subView === "actions" && (
          <div className="space-y-2.5">
            {actionDocs.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-emerald-500/[0.03] space-y-1.5">
                <CheckCircle2 className="size-7 text-emerald-500 mx-auto" />
                <p className="font-bold text-foreground">
                  {isRtl ? "هیچ مدرک معوق یا نیازمند اقدامی وجود ندارد." : "All caught up — no pending actions or overdue documents."}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-border/60 overflow-hidden bg-background">
                {renderTable(actionDocs)}
              </div>
            )}
          </div>
        )}

        {/* ═══ SUB-VIEW 4: COMMENT SHEETS, REPLY SHEETS, HOLD & TQ ═══ */}
        {subView === "comments" && (
          <DccCommentsTqPanel
            suite={suite}
            vdisDocOptions={vdisDocOptions}
            isRtl={isRtl}
            onSaveSuite={handleSaveSuite}
            onRequestDelete={setPendingDelete}
          />
        )}

        {/* ═══ SUB-VIEW 5: WORKFLOW & ROLE INBOX ═══ */}
        {subView === "workflow" && (
          <DccWorkflowPanel
            suite={suite}
            vdisDocOptions={vdisDocOptions}
            isRtl={isRtl}
            onSaveSuite={handleSaveSuite}
            onRequestDelete={setPendingDelete}
          />
        )}

        {/* ═══ SUB-VIEW 6: S-CURVE, TIMESHEETS & CBS ═══ */}
        {subView === "progress" && (
          <DccProgressCbsPanel
            suite={suite}
            vdis={vdis}
            vdisDocOptions={vdisDocOptions}
            isRtl={isRtl}
            onSaveSuite={handleSaveSuite}
            onRequestDelete={setPendingDelete}
          />
        )}

        {/* ═══ SUB-VIEW 7: PROCUREMENT (MTO / MR / TBE / TBA / VPIS) ═══ */}
        {subView === "procurement" && (
          <DccProcurementFullPanel
            suite={suite}
            vdisDocOptions={vdisDocOptions}
            isRtl={isRtl}
            onSaveSuite={handleSaveSuite}
            onRequestDelete={setPendingDelete}
          />
        )}

        {/* ═══ SUB-VIEW 8: PROJECT CORRESPONDENCE SYSTEM ═══ */}
        {subView === "correspondence" && (
          <DccCorrespondencePanel
            suite={suite}
            espNumber={project.espNumber}
            vdisDocOptions={vdisDocOptions}
            isRtl={isRtl}
            onSaveSuite={handleSaveSuite}
            onRequestDelete={setPendingDelete}
          />
        )}

        {/* ═══ SUB-VIEW 9: COMPREHENSIVE EDMS REPORTS & DASHBOARD ═══ */}
        {subView === "reports" && (
          <DccReportsDashboard
            espNumber={project.espNumber}
            vdis={vdis}
            dccDocs={dccDocs}
            suite={suite}
            isRtl={isRtl}
            onSaveSuite={handleSaveSuite}
          />
        )}

        {/* ═══ SUB-VIEW 10: TECHNICAL LIBRARY, LESSONS LEARNED & SETTINGS ═══ */}
        {subView === "settings" && (
          <DccLibrarySettingsPanel
            suite={suite}
            espNumber={project.espNumber}
            vdisDocOptions={vdisDocOptions}
            isRtl={isRtl}
            onSaveSuite={handleSaveSuite}
            onRequestDelete={setPendingDelete}
          />
        )}
      </div>

      {/* ── Document Lifecycle & Audit Trail Dialog (AlleraTech + Bizzmine Style) ── */}
      <Dialog open={Boolean(selectedDoc)} onOpenChange={(o) => !o && setSelectedDocId(null)}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
          {selectedDoc && (() => {
            const history = getCombinedHistory(selectedDoc);
            const steps = [
              { key: "pending", labelEn: "Draft", labelFa: "پیش‌نویس" },
              { key: "submitted", labelEn: "Issued", labelFa: "ارسال‌شده" },
              { key: "under_review", labelEn: "In Review", labelFa: "در حال بررسی" },
              { key: "approved", labelEn: "Approved", labelFa: "تایید نهایی" },
            ];
            const activeIdx =
              selectedDoc.status === "approved"
                ? 3
                : selectedDoc.status === "under_review" || selectedDoc.status === "rejected"
                  ? 2
                  : selectedDoc.status === "submitted"
                    ? 1
                    : 0;

            return (
              <>
                <DialogHeader className="px-5 py-4 border-b border-border/60 bg-muted/25 text-start shrink-0 space-y-2">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span dir="ltr" className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                        {selectedDoc.docNo}
                      </span>
                      <span dir="ltr" className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-muted text-foreground">
                        Tag: {selectedDoc.tagNo || "ALL"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                        <ShieldCheck className="size-3.5" />
                        Latest Rev {selectedDoc.rev}
                      </span>
                    </div>
                  </div>
                  <DialogTitle className="text-base font-extrabold text-foreground text-start">
                    <bdi>{selectedDoc.title}</bdi>
                  </DialogTitle>
                  <DialogDescription className="text-xs text-start">
                    {isRtl
                      ? "نسخه فعال کنترل‌شده، تاریخچه رویژن‌های بایگانی‌شده (Superseded) و ترنسمیتال‌های ارسال/دریافت"
                      : "Controlled revision lifecycle, superseded archive, and complete transmittal audit trail."}
                  </DialogDescription>

                  {/* Workflow Stepper */}
                  <div className="grid grid-cols-4 gap-2 pt-2">
                    {steps.map((s, i) => (
                      <div
                        key={s.key}
                        className={cn(
                          "px-2.5 py-1.5 rounded-lg border text-center text-[11px] font-bold",
                          i < activeIdx
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                            : i === activeIdx
                              ? selectedDoc.status === "rejected"
                                ? "bg-rose-500/10 border-rose-500/40 text-rose-700"
                                : "bg-primary/10 border-primary/40 text-primary"
                              : "bg-background border-border/50 text-muted-foreground"
                        )}
                      >
                        {i < activeIdx && <CheckCircle2 className="size-3 inline me-1" weight="fill" />}
                        {isRtl ? s.labelFa : s.labelEn}
                      </div>
                    ))}
                  </div>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {/* Log Revision / Transmittal */}
                  <div className="p-4 rounded-2xl border border-border/60 bg-muted/20 space-y-3">
                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Plus className="size-4 text-primary" />
                      <span>{isRtl ? "ثبت رویژن / ترنسمیتال جدید" : "Log New Revision / Transmittal"}</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                      <div className="sm:col-span-1 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">Rev</span>
                        <Input dir="ltr" value={revCode} onChange={(e) => setRevCode(e.target.value)} className="h-9 rounded-lg bg-background font-mono text-xs text-center" />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">Purpose</span>
                        <Combobox options={[{ value: "IFR", label: "IFR" }, { value: "IFA", label: "IFA" }, { value: "IFC", label: "IFC" }, { value: "IFI", label: "IFI" }, { value: "As-Built", label: "As-Built" }]} value={revPurpose} onChange={(v) => setRevPurpose((v as ProjectVdisRevision["purpose"]) || "IFA")} className="h-9 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">Direction</span>
                        <Combobox options={[{ value: "out", label: "OUT (Sent)" }, { value: "in", label: "IN (Recv.)" }]} value={revDirection} onChange={(v) => setRevDirection((v as "out" | "in") || "out")} className="h-9 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">Transmittal No.</span>
                        <Input dir="ltr" value={revTransmittal} onChange={(e) => setRevTransmittal(e.target.value)} placeholder="TR-005" className="h-9 rounded-lg bg-background font-mono text-xs" />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "ارسال" : "Sent"}</span>
                        <Input type="date" dir="ltr" value={revSentDate} onChange={(e) => setRevSentDate(e.target.value)} className="h-9 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "دریافت" : "Received"}</span>
                        <Input type="date" dir="ltr" value={revReceivedDate} onChange={(e) => setRevReceivedDate(e.target.value)} className="h-9 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-4 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "کد بازگشت" : "Return Code"}</span>
                        <Combobox options={Object.entries(REV_STATUS_META).map(([k, m]) => ({ value: k, label: isRtl ? m.labelFa : m.labelEn }))} value={revStatus} onChange={(v) => setRevStatus((v as ProjectVdisRevision["status"]) || "issued")} className="h-9 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-5 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "توضیح / کامنت" : "Notes"}</span>
                        <Input value={revNotes} onChange={(e) => setRevNotes(e.target.value)} placeholder={isRtl ? "توضیح..." : "Optional note..."} className="h-9 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-3 flex gap-1.5">
                        <input ref={revFileRef} type="file" className="hidden" onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const item = await readAttachmentFile(f);
                            setRevFile({ name: item.name, url: item.url || "" });
                            toast.success(item.name);
                          } catch {}
                        }} />
                        <Button type="button" variant="outline" size="icon" onClick={() => revFileRef.current?.click()} className={cn("h-9 w-9 rounded-lg shrink-0", revFile && "border-emerald-500 text-emerald-600")}>
                          <UploadCloud className="size-4" />
                        </Button>
                        <Button type="button" onClick={handleAddRevision} className="flex-1 h-9 rounded-lg text-xs font-bold gap-1">
                          <Plus className="size-3.5" />
                          <span>{isRtl ? "ثبت" : "Log"}</span>
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Audit Trail Table */}
                  <div className="rounded-2xl border border-border/60 overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/40 text-muted-foreground border-b border-border/50">
                        <tr>
                          <th className="px-3 py-2 text-center font-bold">Rev</th>
                          <th className="px-3 py-2 text-center font-bold">Dir</th>
                          <th className="px-3 py-2 text-start font-bold">Transmittal</th>
                          <th className="px-3 py-2 text-center font-bold">Purpose</th>
                          <th className="px-3 py-2 text-start font-bold">{isRtl ? "ارسال" : "Sent"}</th>
                          <th className="px-3 py-2 text-start font-bold">{isRtl ? "دریافت" : "Received"}</th>
                          <th className="px-3 py-2 text-start font-bold">{isRtl ? "وضعیت" : "Code / Status"}</th>
                          <th className="px-2 py-2 w-16"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40 bg-background">
                        {history.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-xs text-muted-foreground">
                              {isRtl ? "هنوز سوابقی ثبت نشده است." : "No revisions or transmittals recorded yet."}
                            </td>
                          </tr>
                        ) : (
                          history.map((r, rIdx) => {
                            const sm = REV_STATUS_META[r.status] || REV_STATUS_META.issued;
                            const isLatest = rIdx === 0;
                            const isExplicit = !r.id.startsWith("dcc_link_");
                            return (
                              <tr key={r.id} className={cn("hover:bg-muted/20", !isLatest && "opacity-75")}>
                                <td className="px-3 py-2.5 text-center">
                                  <span className="font-mono font-extrabold block">{r.rev}</span>
                                  {isLatest ? (
                                    <span className="text-[9px] font-bold text-emerald-600">Latest</span>
                                  ) : (
                                    <span className="inline-flex items-center gap-0.5 text-[9px] text-muted-foreground">
                                      <Archive className="size-2.5" />
                                      Superseded
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 text-center">
                                  <span className={cn("inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold border", r.direction === "in" ? "bg-sky-500/10 text-sky-700 border-sky-500/30" : "bg-emerald-500/10 text-emerald-700 border-emerald-500/30")}>
                                    {r.direction === "in" ? <ArrowDownLeft className="size-3" /> : <ArrowUpRight className="size-3" />}
                                    {r.direction.toUpperCase()}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 font-mono font-semibold text-primary" dir="ltr">
                                  {r.transmittalNo || "—"}
                                  {r.notes && (
                                    <span className="block font-sans text-[10.5px] font-normal text-muted-foreground mt-0.5">
                                      <bdi>{r.notes}</bdi>
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 text-center font-mono text-[10px] font-bold">{r.purpose}</td>
                                <td className="px-3 py-2.5 font-mono text-[11px]" dir="ltr">{r.sentDate || "—"}</td>
                                <td className="px-3 py-2.5 font-mono text-[11px]" dir="ltr">{r.receivedDate || "—"}</td>
                                <td className="px-3 py-2.5">
                                  <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap", sm.cls)}>
                                    {isRtl ? sm.labelFa : sm.labelEn}
                                  </span>
                                </td>
                                <td className="px-2 py-2.5 flex items-center justify-end gap-1">
                                  {r.url && (
                                    <Button type="button" variant="ghost" size="icon" onClick={() => r.url && downloadAttachment({ name: r.fileName || r.rev, url: r.url })} className="size-7 rounded-lg text-primary">
                                      <Download className="size-3.5" />
                                    </Button>
                                  )}
                                  {isExplicit && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={() =>
                                        setPendingDelete({
                                          title: `Rev ${r.rev}${r.transmittalNo ? ` (${r.transmittalNo})` : ""}`,
                                          description: selectedDoc.docNo,
                                          onConfirm: () =>
                                            patchProject(
                                              project,
                                              {
                                                vdis: vdis.map((item) =>
                                                  item.id === selectedDoc.id
                                                    ? {
                                                        ...item,
                                                        revisions: (item.revisions || []).filter(
                                                          (x) => x.id !== r.id
                                                        ),
                                                      }
                                                    : item
                                                ),
                                              },
                                              onProjectUpdated,
                                              isRtl ? "رویژن حذف شد." : "Revision deleted."
                                            ),
                                        })
                                      }
                                      className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ── Shared Delete Confirmation Dialog (Protects All DCC Records) ── */}
      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(o) => {
          if (!o && !isDeleting) setPendingDelete(null);
        }}
      >
        <AlertDialogContent className="z-[150]">
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle>
              {isRtl ? "تایید حذف مورد" : "Confirm Deletion"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-start space-y-1.5">
              <span>
                {isRtl
                  ? "آیا مطمئن هستید که می‌خواهید این مورد را برای همیشه حذف کنید؟ این عمل قابل بازگشت نیست."
                  : "Are you sure you want to permanently delete this item? This action cannot be undone."}
              </span>
              {pendingDelete && (
                <span className="block mt-2 p-2.5 rounded-lg bg-muted/60 border border-border/50 text-foreground font-semibold text-xs">
                  <bdi dir="ltr" className="font-mono font-bold text-destructive">
                    {pendingDelete.title}
                  </bdi>
                  {pendingDelete.description && (
                    <span className="block text-[11px] font-normal text-muted-foreground mt-0.5">
                      <bdi>{pendingDelete.description}</bdi>
                    </span>
                  )}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {isRtl ? "انصراف" : "Cancel"}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={async (e) => {
                e.preventDefault();
                if (!pendingDelete) return;
                setIsDeleting(true);
                try {
                  await pendingDelete.onConfirm();
                } finally {
                  setIsDeleting(false);
                  setPendingDelete(null);
                }
              }}
            >
              {isDeleting
                ? isRtl
                  ? "در حال حذف..."
                  : "Deleting..."
                : isRtl
                  ? "بله، حذف شود"
                  : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
