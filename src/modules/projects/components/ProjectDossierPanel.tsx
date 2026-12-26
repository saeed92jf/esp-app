"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowSquareOut,
  Buildings,
  ChatText,
  ClipboardText,
  Copy,
  FilePdf,
  FolderOpen,
  MagnifyingGlass,
  Package,
  ShieldCheck,
  Truck,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface ProjectDossierSummaryItem {
  docs_count: number;
  files_count: number;
  vdis_files_count: number;
  attachments_count: number;
  vdis_items_count: number;
  cbs_count: number;
  shipments_count: number;
  warranties_count: number;
  guarantees_count: number;
  remarks_count: number;
  has_order: boolean;
  order_status: string;
  contract_no: string;
}

export interface DossierDocumentItem {
  source: string;
  kind: string;
  esp_doc_no: string;
  client_doc_no: string;
  tag_no: string;
  title: string;
  doc_type: string;
  rev: string;
  status: string;
  link_text: string;
  autoid: string;
  file_url: string;
  filename: string;
  folder: string;
  size_bytes: number;
}

export interface ProjectDossierData {
  job_no: string;
  order: Record<string, string> | null;
  vdis_master: Record<string, string> | null;
  vdis_items: Array<Record<string, string>>;
  documents: DossierDocumentItem[];
  cbs: Array<Record<string, string>>;
  shipments: Array<Record<string, string>>;
  warranties: Array<Record<string, string>>;
  guarantees: Array<Record<string, string>>;
  attachments: Array<Record<string, string>>;
  remarks: Array<Record<string, string>>;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusBadgeClass(status: string): string {
  const s = status.trim().toLowerCase();
  if (!s) return "bg-muted text-muted-foreground border-border/50";
  if (s.includes("approv") || s.includes("final") || s.includes("issued") || s.includes("done")) {
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
  }
  if (s.includes("receiv") || s.includes("send") || s.includes("sent") || s.includes("current")) {
    return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
  }
  if (s.includes("reject") || s.includes("cancel") || s.includes("hold") || s.includes("pend")) {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
  }
  return "bg-muted text-muted-foreground border-border/50";
}

function cleanEntries(obj: Record<string, string>, skipKeys: Set<string>): Array<[string, string]> {
  return Object.entries(obj).filter(([k, v]) => {
    if (skipKeys.has(k)) return false;
    if (k.startsWith("col_") || k === "..." || k === "..._2") return false;
    if (k.endsWith("_URL")) return false;
    return v !== null && v !== undefined && String(v).trim() !== "";
  });
}

const ORDER_SKIP_KEYS = new Set(["AutoID", "GuaranteeAutoID", "HasRemark"]);

const CBS_STAGES = [
  {
    key: "under engineering",
    labelEn: "Under Engineering",
    labelFa: "در حال مهندسی",
    badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35",
    cardActiveClass: "border-sky-500/60 bg-sky-500/10 ring-1 ring-sky-500/25",
    headerClass: "bg-sky-500/10 border-sky-500/25 text-sky-800 dark:text-sky-200",
    dotClass: "bg-sky-500",
  },
  {
    key: "under fabrication",
    labelEn: "Under Fabrication",
    labelFa: "در حال ساخت",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
    cardActiveClass: "border-amber-500/60 bg-amber-500/10 ring-1 ring-amber-500/25",
    headerClass: "bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-200",
    dotClass: "bg-amber-500",
  },
  {
    key: "ready to invoice",
    labelEn: "Ready To Invoice",
    labelFa: "آماده صورت‌حساب",
    badgeClass: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35",
    cardActiveClass: "border-violet-500/60 bg-violet-500/10 ring-1 ring-violet-500/25",
    headerClass: "bg-violet-500/10 border-violet-500/25 text-violet-800 dark:text-violet-200",
    dotClass: "bg-violet-500",
  },
  {
    key: "finalized invoice",
    labelEn: "Finalized Invoice",
    labelFa: "صورت‌حساب نهایی",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
    cardActiveClass: "border-emerald-500/60 bg-emerald-500/10 ring-1 ring-emerald-500/25",
    headerClass: "bg-emerald-500/10 border-emerald-500/25 text-emerald-800 dark:text-emerald-200",
    dotClass: "bg-emerald-500",
  },
] as const;

function parseNum(v: unknown): number {
  const n = Number(String(v ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

function normalizeCbsStage(status: unknown): string {
  const s = String(status ?? "").trim().toLowerCase();
  for (const st of CBS_STAGES) {
    if (s === st.key || s.includes(st.key)) return st.key;
  }
  return "other";
}

/**
 * Matches a dossier document strictly to a specific equipment tag using
 * boundary-aware comparison so e.g. `101-D-202` does NOT match `101-D-202-T2`.
 */
export function matchesDocumentToTag(doc: DossierDocumentItem, rawTagNo: string): boolean {
  const tag = String(rawTagNo || "").trim().toUpperCase();
  if (!tag || tag === "--" || tag === "-" || tag === "GENERAL") return false;
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rx = new RegExp(`(?<![A-Z0-9-])${escaped}(?![A-Z0-9-])`, "i");
  const docTag = String(doc.tag_no || "").trim();
  if (docTag && docTag.toUpperCase() !== "GENERAL" && rx.test(docTag)) {
    return true;
  }
  const docTitle = String(doc.title || "").trim();
  if (docTitle && docTag.toUpperCase() !== "GENERAL" && rx.test(docTitle)) {
    return true;
  }
  return false;
}

export function TagDocumentsPanel({
  docs,
  tagNo,
  isRtl,
  loading,
  onOpenProjectVdis,
}: {
  docs: DossierDocumentItem[];
  tagNo: string;
  isRtl: boolean;
  loading?: boolean;
  onOpenProjectVdis?: () => void;
}) {
  const matched = useMemo(
    () => docs.filter((d) => matchesDocumentToTag(d, tagNo)),
    [docs, tagNo]
  );

  if (loading) {
    return (
      <div className="space-y-2 animate-pulse py-2">
        <div className="h-10 rounded-xl bg-muted/50" />
        <div className="h-10 rounded-xl bg-muted/35" />
      </div>
    );
  }

  if (matched.length === 0) {
    return (
      <div className="py-8 flex flex-col items-center justify-center gap-2 text-center rounded-2xl border border-dashed border-border/70 bg-muted/15 p-5">
        <FilePdf className="size-7 text-muted-foreground/40" />
        <p className="text-xs text-muted-foreground">
          {isRtl
            ? `مدرک اختصاصی برای تگ «${tagNo}» ثبت نشده است.`
            : `No tag-specific documents found for "${tagNo}".`}
        </p>
        {onOpenProjectVdis && (
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={onOpenProjectVdis}
            className="h-7 px-3 rounded-lg text-[11px] gap-1 mt-1"
          >
            <FolderOpen className="size-3.5 text-primary" />
            <span>{isRtl ? "مشاهده مدارک عمومی و VDIS پروژه" : "View Project VDIS & General Docs"}</span>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border/60 bg-background overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground">
            <tr>
              <th className="py-2 px-3 text-start font-medium">{isRtl ? "شماره مدرک" : "Doc No"}</th>
              <th className="py-2 px-3 text-start font-medium">{isRtl ? "عنوان / فایل" : "Title / File"}</th>
              <th className="py-2 px-2.5 text-center font-medium">{isRtl ? "وضعیت" : "Status"}</th>
              <th className="py-2 px-3 text-end font-medium">{isRtl ? "فایل" : "Action"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {matched.map((doc, idx) => (
              <tr
                key={`${doc.autoid || doc.filename || idx}-${idx}`}
                className="hover:bg-muted/25 transition-colors"
              >
                <td className="py-2 px-3 align-top min-w-[140px]" dir="ltr">
                  <div className="font-mono font-medium text-foreground text-[11px] break-all">
                    {doc.esp_doc_no || doc.client_doc_no || doc.autoid || "—"}
                  </div>
                  {doc.rev && (
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 mt-1 font-mono">
                      {doc.rev}
                    </Badge>
                  )}
                </td>
                <td className="py-2 px-3 align-top max-w-[260px]">
                  <div className="font-medium text-foreground leading-snug break-words" dir="ltr">
                    {doc.title || doc.filename || "—"}
                  </div>
                  {doc.size_bytes > 0 && (
                    <div className="text-[10px] text-muted-foreground/80 font-mono mt-0.5">
                      {formatBytes(doc.size_bytes)}
                    </div>
                  )}
                </td>
                <td className="py-2 px-2.5 text-center align-top whitespace-nowrap">
                  {doc.status ? (
                    <Badge
                      variant="outline"
                      className={cn("text-[10px] px-1.5 py-0 h-5", getStatusBadgeClass(doc.status))}
                    >
                      {doc.status}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground/50">—</span>
                  )}
                </td>
                <td className="py-2 px-3 text-end align-top whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    {doc.file_url ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => window.open(doc.file_url, "_blank", "noopener,noreferrer")}
                        className="h-7 px-2 rounded-lg text-[11px] gap-1 border-primary/30 text-primary hover:bg-primary/10"
                      >
                        <FilePdf className="size-3.5" />
                        <span>{isRtl ? "باز کردن" : "Open"}</span>
                        <ArrowSquareOut className="size-3" />
                      </Button>
                    ) : (
                      <span className="text-[10px] text-muted-foreground/60">
                        {isRtl ? "بدون فایل" : "No file"}
                      </span>
                    )}
                    {doc.file_url && (
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => {
                          navigator.clipboard?.writeText(
                            `${window.location.origin}${doc.file_url}`
                          );
                          toast.success(isRtl ? "لینک فایل کپی شد" : "File link copied");
                        }}
                        className="size-7 rounded-lg text-muted-foreground hover:text-primary"
                        title={isRtl ? "کپی لینک فایل" : "Copy file URL"}
                      >
                        <Copy className="size-3" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ProjectDossierPanel({
  jobNo,
  mode,
  isRtl,
  initialDocFilter = "all",
  knownTags = [],
}: {
  jobNo: string;
  mode: "vdis" | "order";
  isRtl: boolean;
  initialDocFilter?: string;
  knownTags?: string[];
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dossier, setDossier] = useState<ProjectDossierData | null>(null);

  const [docSearch, setDocSearch] = useState("");
  const [docFilter, setDocFilter] = useState<string>(initialDocFilter);
  const [vdisSubView, setVdisSubView] = useState<"files" | "register">("files");
  const [orderSubView, setOrderSubView] = useState<"contract" | "cbs" | "shipments" | "remarks">(
    "contract"
  );
  const [cbsStageFilter, setCbsStageFilter] = useState<string>("all");

  useEffect(() => {
    let active = true;
    const key = String(jobNo || "").replace(/\s+/g, "").toUpperCase();
    if (!key) {
      setLoading(false);
      setDossier(null);
      return;
    }
    setLoading(true);
    setError(null);
    fetch(`/api/projects/dossiers/${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((res) => {
        if (!active) return;
        setDossier(res?.dossier ?? null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Load error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobNo]);

  const docFilterOptions = useMemo(
    () => [
      { value: "all", label: isRtl ? "همه مدارک پروژه" : "All Documents" },
      { value: "general", label: isRtl ? "فقط مدارک عمومی پروژه (General)" : "General / Project-Level Only" },
      { value: "tag_specific", label: isRtl ? "فقط مدارک اختصاصی تگ‌ها" : "Tag-Specific Only" },
      { value: "with_pdf", label: isRtl ? "فقط دارای فایل PDF" : "With PDF Only" },
      { value: "VDIS", label: isRtl ? "فقط VDIS" : "VDIS Files" },
      { value: "Attachments", label: isRtl ? "فقط پیوست‌ها (Attachments)" : "Attachments" },
    ],
    [isRtl]
  );

  const filteredDocs = useMemo(() => {
    const docs = dossier?.documents || [];
    const q = docSearch.trim().toLowerCase();
    return docs.filter((d) => {
      if (docFilter === "with_pdf" && !d.file_url) return false;
      if (docFilter === "VDIS" && d.folder !== "VDIS" && d.source !== "VDIS") return false;
      if (docFilter === "Attachments" && d.folder !== "Attachments" && d.source !== "Attachments")
        return false;
      if (docFilter === "general") {
        const isMatchedToKnownTag = knownTags.some((t) => matchesDocumentToTag(d, t));
        const tagText = String(d.tag_no || "").trim().toUpperCase();
        if (isMatchedToKnownTag || (tagText && tagText !== "GENERAL" && tagText !== "--" && knownTags.length === 0)) {
          return false;
        }
      }
      if (docFilter === "tag_specific") {
        const isMatchedToKnownTag = knownTags.some((t) => matchesDocumentToTag(d, t));
        const tagText = String(d.tag_no || "").trim().toUpperCase();
        if (!isMatchedToKnownTag && (!tagText || tagText === "GENERAL" || tagText === "--")) {
          return false;
        }
      }
      if (!q) return true;
      return [d.esp_doc_no, d.client_doc_no, d.tag_no, d.title, d.doc_type, d.status, d.filename]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [dossier, docSearch, docFilter, knownTags]);

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-9 rounded-xl bg-muted/60 w-full" />
        <div className="h-24 rounded-2xl bg-muted/40 w-full" />
        <div className="h-24 rounded-2xl bg-muted/40 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-10 text-center rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 p-6">
        <p className="text-xs text-destructive">
          {isRtl ? `خطا در بارگذاری پرونده پروژه: ${error}` : `Failed to load project dossier: ${error}`}
        </p>
      </div>
    );
  }

  if (!dossier) {
    return (
      <div className="py-12 flex flex-col items-center justify-center gap-2 text-center rounded-2xl border border-dashed border-border/70 bg-muted/15 p-6">
        <FolderOpen className="size-8 text-muted-foreground/40" />
        <p className="text-xs text-muted-foreground">
          {isRtl
            ? `پرونده یا سند متصلی برای ${jobNo} یافت نشد.`
            : `No linked VDIS, order, or document dossier found for ${jobNo}.`}
        </p>
      </div>
    );
  }

  if (mode === "vdis") {
    const vm = dossier.vdis_master;
    const totalLinkedFiles = dossier.documents.filter((d) => Boolean(d.file_url)).length;
    const vdisFileCount = dossier.documents.filter((d) => d.file_url && d.folder === "VDIS").length;
    const attFileCount = dossier.documents.filter(
      (d) => d.file_url && d.folder === "Attachments"
    ).length;

    return (
      <div className="space-y-3.5 animate-in fade-in duration-150">
        {/* Compact summary + sub-toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="text-[11px] gap-1 bg-primary/5 border-primary/25 text-primary">
              <FilePdf className="size-3" />
              <span>
                {totalLinkedFiles} {isRtl ? "فایل PDF متصل" : "PDFs Linked"}
              </span>
            </Badge>
            <Badge variant="secondary" className="text-[11px]">
              VDIS: {vdisFileCount}
            </Badge>
            <Badge variant="secondary" className="text-[11px]">
              {isRtl ? "پیوست:" : "Attachments:"} {attFileCount}
            </Badge>
            {dossier.vdis_items.length > 0 && (
              <Badge variant="outline" className="text-[11px]">
                {isRtl ? "ردیف رجیستر:" : "Register:"} {dossier.vdis_items.length}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1 bg-muted/50 p-0.5 rounded-lg border border-border/50">
            <Button
              type="button"
              size="xs"
              variant={vdisSubView === "files" ? "default" : "ghost"}
              onClick={() => setVdisSubView("files")}
              className="h-6 px-2.5 text-[11px] rounded-md"
            >
              {isRtl ? "فایل‌ها و مدارک" : "Files & Docs"}
            </Button>
            <Button
              type="button"
              size="xs"
              variant={vdisSubView === "register" ? "default" : "ghost"}
              onClick={() => setVdisSubView("register")}
              className="h-6 px-2.5 text-[11px] rounded-md"
            >
              {isRtl ? "رجیستر VDIS" : "VDIS Register"}
            </Button>
          </div>
        </div>

        {/* VDIS Master Strip */}
        {vm && (
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 rounded-2xl border border-border/60 bg-muted/20 p-2.5">
            {[
              { label: isRtl ? "شماره VDIS" : "VDIS No", val: vm.DocumentNo || "—" },
              { label: isRtl ? "نسخه" : "Version", val: vm.Version || "—" },
              { label: isRtl ? "تهیه نشده" : "Not Prep.", val: vm["NotPrepared Document"] || "0" },
              { label: isRtl ? "ارسال شده" : "Sent", val: vm["Send Document"] || "0" },
              { label: isRtl ? "دریافت شده" : "Received", val: vm["Received Document"] || "0" },
              { label: isRtl ? "تایید شده" : "Approved", val: vm["Approved Document"] || "0" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-background/85 border border-border/50 px-2.5 py-1.5">
                <span className="text-[10px] text-muted-foreground block">{item.label}</span>
                <span className="text-xs font-semibold text-foreground font-mono truncate block">
                  {item.val}
                </span>
              </div>
            ))}
          </div>
        )}

        {vdisSubView === "files" ? (
          <>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <MagnifyingGlass className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder={
                    isRtl
                      ? "جستجو در شماره مدرک، تگ، عنوان یا نام فایل..."
                      : "Search doc no, tag, title or filename..."
                  }
                  className="h-8 ps-8 text-xs rounded-lg bg-background"
                />
              </div>
              <div className="w-full sm:w-48 shrink-0">
                <Combobox
                  options={docFilterOptions}
                  value={docFilter}
                  onChange={(v) => setDocFilter(v || "all")}
                  placeholder={isRtl ? "فیلتر مدارک" : "Filter docs"}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            {filteredDocs.length === 0 ? (
              <div className="py-10 text-center rounded-2xl border border-dashed border-border/70 bg-muted/15 p-5">
                <p className="text-xs text-muted-foreground">
                  {isRtl ? "مدرکی مطابق فیلتر یافت نشد." : "No documents match the current filter."}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-border/60 bg-background overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground">
                      <tr>
                        <th className="py-2 px-3 text-start font-medium">{isRtl ? "شماره مدرک" : "Doc No"}</th>
                        <th className="py-2 px-3 text-start font-medium">{isRtl ? "عنوان / فایل" : "Title / File"}</th>
                        <th className="py-2 px-2.5 text-center font-medium">{isRtl ? "نوع" : "Source"}</th>
                        <th className="py-2 px-2.5 text-center font-medium">{isRtl ? "وضعیت" : "Status"}</th>
                        <th className="py-2 px-3 text-end font-medium">{isRtl ? "عملیات" : "Action"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {filteredDocs.map((doc, idx) => (
                        <tr
                          key={`${doc.autoid || doc.filename || idx}-${idx}`}
                          className="hover:bg-muted/25 transition-colors"
                        >
                          <td className="py-2 px-3 align-top min-w-[155px]" dir="ltr">
                            <div className="font-mono font-medium text-foreground text-[11px] break-all">
                              {doc.esp_doc_no || doc.client_doc_no || doc.autoid || "—"}
                            </div>
                            {doc.client_doc_no && doc.esp_doc_no && (
                              <div className="font-mono text-[10px] text-muted-foreground break-all mt-0.5">
                                {doc.client_doc_no}
                              </div>
                            )}
                            {doc.rev && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 mt-1 font-mono">
                                {doc.rev}
                              </Badge>
                            )}
                          </td>
                          <td className="py-2 px-3 align-top max-w-[280px]">
                            <div className="font-medium text-foreground leading-snug break-words" dir="ltr">
                              {doc.title || doc.filename || "—"}
                            </div>
                            {doc.tag_no && (
                              <div className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1" dir="ltr">
                                Tag: {doc.tag_no}
                              </div>
                            )}
                            {doc.size_bytes > 0 && (
                              <div className="text-[10px] text-muted-foreground/80 font-mono mt-0.5">
                                {formatBytes(doc.size_bytes)}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-2.5 text-center align-top whitespace-nowrap">
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5">
                              {doc.folder || doc.source || doc.doc_type || "—"}
                            </Badge>
                          </td>
                          <td className="py-2 px-2.5 text-center align-top whitespace-nowrap">
                            {doc.status ? (
                              <Badge
                                variant="outline"
                                className={cn("text-[10px] px-1.5 py-0 h-5", getStatusBadgeClass(doc.status))}
                              >
                                {doc.status}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground/50">—</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-end align-top whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {doc.file_url ? (
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="outline"
                                  onClick={() => window.open(doc.file_url, "_blank", "noopener,noreferrer")}
                                  className="h-7 px-2 rounded-lg text-[11px] gap-1 border-primary/30 text-primary hover:bg-primary/10"
                                >
                                  <FilePdf className="size-3.5" />
                                  <span>{isRtl ? "باز کردن" : "Open"}</span>
                                  <ArrowSquareOut className="size-3" />
                                </Button>
                              ) : (
                                <span className="text-[10px] text-muted-foreground/60">
                                  {isRtl ? "بدون فایل" : "No file"}
                                </span>
                              )}
                              {doc.file_url && (
                                <Button
                                  type="button"
                                  size="icon-xs"
                                  variant="ghost"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(
                                      `${window.location.origin}${doc.file_url}`
                                    );
                                    toast.success(isRtl ? "لینک فایل کپی شد" : "File link copied");
                                  }}
                                  className="size-7 rounded-lg text-muted-foreground hover:text-primary"
                                  title={isRtl ? "کپی لینک فایل" : "Copy file URL"}
                                >
                                  <Copy className="size-3" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-2">
            {dossier.vdis_items.length === 0 ? (
              <div className="py-10 text-center rounded-2xl border border-dashed border-border/70 bg-muted/15 p-5">
                <p className="text-xs text-muted-foreground">
                  {isRtl
                    ? "ردیف تفصیلی رجیستر VDIS برای این پروژه ثبت نشده است."
                    : "No detailed VDIS register rows available for this project."}
                </p>
              </div>
            ) : (
              dossier.vdis_items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-border/60 bg-background p-3 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5" dir="ltr">
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {item["ESP Doc No."] || "—"}
                      </span>
                      {item["Client Doc No."] && (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          ({item["Client Doc No."]})
                        </span>
                      )}
                      {item["Doc.Rev."] && (
                        <Badge variant="outline" className="text-[10px] font-mono h-4 px-1.5 py-0">
                          {item["Doc.Rev."]}
                        </Badge>
                      )}
                    </div>
                    {item["Document Status"] && (
                      <Badge
                        variant="outline"
                        className={cn("text-[10px] h-5", getStatusBadgeClass(item["Document Status"]))}
                      >
                        {item["Document Status"]}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-foreground/90" dir="ltr">
                    {item["Document Title"] || "—"}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground" dir="ltr">
                    {item["Tag No."] && <span>Tag: {item["Tag No."]}</span>}
                    {item.POI && <span>POI: {item.POI}</span>}
                    {item["DocumentType"] && <span>Type: {item["DocumentType"]}</span>}
                    {item["Transmittal Date"] && <span>Date: {item["Transmittal Date"]}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  // mode === "order"
  const orderEntries = dossier.order ? cleanEntries(dossier.order, ORDER_SKIP_KEYS) : [];
  return (
    <div className="space-y-3.5 animate-in fade-in duration-150">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="xs"
          variant={orderSubView === "contract" ? "default" : "outline"}
          onClick={() => setOrderSubView("contract")}
          className="h-7 px-2.5 text-[11px] rounded-lg gap-1"
        >
          <Buildings className="size-3.5" />
          <span>{isRtl ? "سفارش و قرارداد" : "Order & Contract"}</span>
        </Button>
        <Button
          type="button"
          size="xs"
          variant={orderSubView === "cbs" ? "default" : "outline"}
          onClick={() => setOrderSubView("cbs")}
          className="h-7 px-2.5 text-[11px] rounded-lg gap-1"
        >
          <Package className="size-3.5" />
          <span>CBS ({dossier.cbs.length})</span>
        </Button>
        <Button
          type="button"
          size="xs"
          variant={orderSubView === "shipments" ? "default" : "outline"}
          onClick={() => setOrderSubView("shipments")}
          className="h-7 px-2.5 text-[11px] rounded-lg gap-1"
        >
          <Truck className="size-3.5" />
          <span>
            {isRtl ? "ارسال و گارانتی" : "Shipments & Warranty"} (
            {dossier.shipments.length + dossier.warranties.length + dossier.guarantees.length})
          </span>
        </Button>
        <Button
          type="button"
          size="xs"
          variant={orderSubView === "remarks" ? "default" : "outline"}
          onClick={() => setOrderSubView("remarks")}
          className="h-7 px-2.5 text-[11px] rounded-lg gap-1"
        >
          <ChatText className="size-3.5" />
          <span>
            {isRtl ? "یادداشت‌ها" : "Remarks"} ({dossier.remarks.length})
          </span>
        </Button>
      </div>

      {orderSubView === "contract" && (
        orderEntries.length === 0 ? (
          <div className="py-10 text-center rounded-2xl border border-dashed border-border/70 bg-muted/15 p-5">
            <p className="text-xs text-muted-foreground">
              {isRtl ? "اطلاعات سفارش/قرارداد ثبت نشده است." : "No order or contract data recorded."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {orderEntries.map(([k, v]) => (
              <div
                key={k}
                className="group p-3 rounded-2xl bg-background border border-border/60 flex items-start justify-between gap-2 hover:border-primary/35 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] text-muted-foreground block">{k}</span>
                  <span className="text-xs font-medium text-foreground break-words block mt-0.5">
                    {String(v)}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => {
                    navigator.clipboard?.writeText(String(v));
                    toast.success(isRtl ? `${k} کپی شد` : `${k} copied`);
                  }}
                  className="size-6 rounded-md opacity-60 group-hover:opacity-100 hover:text-primary shrink-0"
                >
                  <Copy className="size-3" />
                </Button>
              </div>
            ))}
          </div>
        )
      )}

      {orderSubView === "cbs" && (() => {
        if (dossier.cbs.length === 0) {
          return (
            <div className="py-10 text-center rounded-2xl border border-dashed border-border/70 bg-muted/15 p-5">
              <p className="text-xs text-muted-foreground">
                {isRtl ? "آیتم CBS برای این پروژه ثبت نشده است." : "No CBS line items recorded."}
              </p>
            </div>
          );
        }

        const buckets = new Map<string, Array<Record<string, string>>>();
        for (const st of CBS_STAGES) buckets.set(st.key, []);
        buckets.set("other", []);
        for (const row of dossier.cbs) {
          const sk = normalizeCbsStage(row.Status);
          buckets.get(sk)?.push(row);
        }

        const visibleStages = CBS_STAGES.filter(
          (st) => cbsStageFilter === "all" || cbsStageFilter === st.key
        );
        const otherRows = buckets.get("other") || [];

        const renderStageTable = (rows: Array<Record<string, string>>) => (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/30 border-b border-border/50 text-muted-foreground">
                <tr>
                  <th className="py-1.5 px-3 text-start font-medium">Tag NO</th>
                  <th className="py-1.5 px-3 text-start font-medium">Detail</th>
                  <th className="py-1.5 px-2.5 text-center font-medium">Main QTY</th>
                  <th className="py-1.5 px-2.5 text-center font-medium">Finished</th>
                  <th className="py-1.5 px-2.5 text-center font-medium">Remain</th>
                  <th className="py-1.5 px-3 text-end font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/35">
                {rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-muted/20">
                    <td className="py-2 px-3 font-mono font-medium whitespace-nowrap" dir="ltr">
                      {row["Tag NO"] || "—"}
                    </td>
                    <td className="py-2 px-3" dir="ltr">
                      <div className="font-medium text-foreground">{row["Detail Of Equipment"] || "—"}</div>
                      {row["M.E.S.C NO"] && (
                        <div className="text-[10px] text-muted-foreground font-mono">
                          MESC: {row["M.E.S.C NO"]}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono whitespace-nowrap">
                      {row["Main QTY"] || "0"} {row.Unit || ""}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono whitespace-nowrap text-emerald-700 dark:text-emerald-400 font-semibold">
                      {row["Finished QTY"] || "0"}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono whitespace-nowrap text-muted-foreground">
                      {row["Remain QTY"] || "0"}
                    </td>
                    <td className="py-2 px-3 text-end font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                      {row.Date || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

        return (
          <div className="space-y-3">
            {/* 4-Stage Summary Filter Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CBS_STAGES.map((st) => {
                const stRows = buckets.get(st.key) || [];
                const active = cbsStageFilter === st.key;
                const sumMain = stRows.reduce((acc, r) => acc + parseNum(r["Main QTY"]), 0);
                const sumFin = stRows.reduce((acc, r) => acc + parseNum(r["Finished QTY"]), 0);
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setCbsStageFilter((prev) => (prev === st.key ? "all" : st.key))}
                    className={cn(
                      "rounded-2xl border p-2.5 text-start transition-all cursor-pointer",
                      active
                        ? st.cardActiveClass
                        : "border-border/60 bg-background hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <span className={cn("size-2 rounded-full shrink-0", st.dotClass)} />
                        <span className="text-[11px] font-semibold text-foreground truncate">
                          {isRtl ? st.labelFa : st.labelEn}
                        </span>
                      </span>
                      <Badge variant="outline" className={cn("text-[10px] h-4 px-1.5 py-0 font-mono", st.badgeClass)}>
                        {stRows.length}
                      </Badge>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                      <span>{isRtl ? "کل:" : "Main:"} {sumMain.toFixed(2).replace(/\.00$/, "")}</span>
                      <span>{isRtl ? "تکمیل:" : "Fin:"} {sumFin.toFixed(2).replace(/\.00$/, "")}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {cbsStageFilter !== "all" && (
              <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                <span>
                  {isRtl
                    ? "فیلتر فعال روی یک مرحله است."
                    : "Filtered to a single stage."}
                </span>
                <button
                  type="button"
                  onClick={() => setCbsStageFilter("all")}
                  className="text-primary font-semibold hover:underline cursor-pointer"
                >
                  {isRtl ? "نمایش هر ۴ مرحله" : "Show all 4 stages"}
                </button>
              </div>
            )}

            {/* Grouped Stage Sections */}
            <div className="space-y-3">
              {visibleStages.map((st) => {
                const stRows = buckets.get(st.key) || [];
                if (stRows.length === 0 && cbsStageFilter === "all") return null;
                return (
                  <div
                    key={st.key}
                    className="rounded-2xl border border-border/60 bg-background overflow-hidden"
                  >
                    <div className={cn("px-3.5 py-2 border-b flex items-center justify-between gap-2", st.headerClass)}>
                      <div className="flex items-center gap-2">
                        <span className={cn("size-2.5 rounded-full shrink-0", st.dotClass)} />
                        <span className="text-xs font-bold">
                          {st.labelEn}
                        </span>
                        {isRtl && (
                          <span className="text-[11px] opacity-80">({st.labelFa})</span>
                        )}
                      </div>
                      <Badge variant="outline" className={cn("text-[10px] font-mono h-5 px-2", st.badgeClass)}>
                        {stRows.length} {isRtl ? "ردیف" : "items"}
                      </Badge>
                    </div>
                    {stRows.length === 0 ? (
                      <div className="py-6 text-center text-xs text-muted-foreground">
                        {isRtl ? "ردیفی در این مرحله ثبت نشده است." : "No items in this stage."}
                      </div>
                    ) : (
                      renderStageTable(stRows)
                    )}
                  </div>
                );
              })}

              {cbsStageFilter === "all" && otherRows.length > 0 && (
                <div className="rounded-2xl border border-border/60 bg-background overflow-hidden">
                  <div className="px-3.5 py-2 border-b border-border/50 bg-muted/40 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">
                      {isRtl ? "سایر / دسته‌بندی نشده" : "Other / Uncategorized"}
                    </span>
                    <Badge variant="secondary" className="text-[10px] font-mono h-5 px-2">
                      {otherRows.length}
                    </Badge>
                  </div>
                  {renderStageTable(otherRows)}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {orderSubView === "shipments" && (
        <div className="space-y-3">
          {/* Shipments */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Truck className="size-3.5 text-primary" />
              <span>{isRtl ? `ارسال‌ها / بارنامه‌ها (${dossier.shipments.length})` : `Shipments (${dossier.shipments.length})`}</span>
            </h4>
            {dossier.shipments.length === 0 ? (
              <p className="text-xs text-muted-foreground rounded-xl border border-dashed border-border/60 p-3">
                {isRtl ? "اطلاعات ارسال ثبت نشده است." : "No shipment records."}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {dossier.shipments.map((s, idx) => (
                  <div key={idx} className="rounded-xl border border-border/60 bg-background p-3 space-y-1 text-xs">
                    {cleanEntries(s, new Set()).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-2">
                        <span className="text-muted-foreground">{k}</span>
                        <span className="font-medium text-foreground">{v}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Warranties */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{isRtl ? `گارانتی‌ها (${dossier.warranties.length})` : `Warranties (${dossier.warranties.length})`}</span>
            </h4>
            {dossier.warranties.length === 0 ? (
              <p className="text-xs text-muted-foreground rounded-xl border border-dashed border-border/60 p-3">
                {isRtl ? "اطلاعات گارانتی ثبت نشده است." : "No warranty records."}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {dossier.warranties.map((w, idx) => (
                  <div key={idx} className="rounded-xl border border-border/60 bg-background p-3 space-y-1 text-xs">
                    {cleanEntries(w, new Set(["Autoid", "JobId", "WarrantyTypeID"])).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-2">
                        <span className="text-muted-foreground">{k}</span>
                        <span className="font-medium text-foreground">{v}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Guarantees */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <ClipboardText className="size-3.5 text-amber-600 dark:text-amber-400" />
              <span>{isRtl ? `ضمانت‌نامه‌ها (${dossier.guarantees.length})` : `Guarantees (${dossier.guarantees.length})`}</span>
            </h4>
            {dossier.guarantees.length === 0 ? (
              <p className="text-xs text-muted-foreground rounded-xl border border-dashed border-border/60 p-3">
                {isRtl ? "ضمانت‌نامه‌ای ثبت نشده است." : "No guarantee records."}
              </p>
            ) : (
              <div className="space-y-2">
                {dossier.guarantees.map((g, idx) => (
                  <div key={idx} className="rounded-xl border border-border/60 bg-background p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {cleanEntries(g, new Set()).slice(0, 12).map(([k, v]) => (
                      <div key={k}>
                        <span className="text-[10px] text-muted-foreground block">{k}</span>
                        <span className="font-medium text-foreground break-words">{v}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {orderSubView === "remarks" && (
        dossier.remarks.length === 0 ? (
          <div className="py-10 text-center rounded-2xl border border-dashed border-border/70 bg-muted/15 p-5">
            <p className="text-xs text-muted-foreground">
              {isRtl ? "یادداشتی در پرونده سفارش ثبت نشده است." : "No order remarks recorded."}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {dossier.remarks.map((r, idx) => (
              <div key={idx} className="rounded-2xl border border-border/60 bg-background p-3.5 space-y-1.5">
                <p className="text-xs leading-6 text-foreground whitespace-pre-wrap">{r.Remark || "—"}</p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                  {r.Applicant && <span>{r.Applicant}</span>}
                  {r.Date && <span className="font-mono">{r.Date}</span>}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
