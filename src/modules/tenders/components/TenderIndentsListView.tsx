"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import {
  ArrowsClockwise,
  Buildings,
  CheckCircle,
  ClockCountdown,
  Eye,
  FilePlus,
  FileText,
  FolderOpen,
  Lock,
  MagnifyingGlass,
  PencilSimple,
  Play,
  SealCheck,
  SpinnerGap,
  Trash,
  Users,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAuthToken } from "@/lib/auth/token-storage";
import {
  AiReviewProcessingDialog,
  type AiReviewPayload,
  type AiReviewResumeData,
} from "./AiReviewProcessingDialog";
import type { TenderRegistrationData } from "./TenderRegistrationPanel";

interface IndentRecord {
  id: string;
  indent_number: string;
  quotation_number: string | null;
  rev: string;
  status: "draft" | "quoted" | "declined";
  decline_reason: string | null;
  source: string;
  esp_production: string | null;
  customer_name: string | null;
  end_user_name: string | null;
  plant_production: string | null;
  project_title: string | null;
  capacity: string | null;
  licensor: string | null;
  plant_address: string | null;
  engineering_consultant: string | null;
  management_consultant: string | null;
  office_address: string | null;
  contacts: Array<{
    title?: string;
    first_name?: string;
    last_name?: string;
    position?: string;
    discipline?: string;
    mobile_prefix?: string;
    mobile_number?: string;
    phone_number?: string;
    ext?: string;
    email?: string;
  }>;
  stakeholders: Record<string, { name?: string; logo_url?: string; city?: string; industry?: string }>;
  field_sources: Record<string, string>;
  ai_summary: {
    classifications?: Array<{ file: string; folder: string; confidence: string; reason?: string }>;
    risks?: Array<string | { description?: string; severity?: string }>;
    emphases?: string[];
    questions?: string[];
  } | null;
  organized_folder: string | null;
  excel_file: string | null;
  file_count: number;
  registration_payload: TenderRegistrationData & { _current_step?: number };
  model_name: string | null;
  is_approved?: boolean;
  approved_at?: string | null;
  approved_by?: string | null;
  created_at: string | null;
  updated_at: string | null;
}

interface TenderIndentsListViewProps {
  mode: "draft" | "quoted" | "declined";
}

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function formatDate(iso: string | null, isFa: boolean): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(isFa ? "fa-IR" : "en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

const REV_OPTIONS: ComboboxOption[] = [
  { value: "00", label: "00" },
  { value: "01", label: "01" },
  { value: "02", label: "02" },
  { value: "03", label: "03" },
  { value: "04", label: "04" },
];

export function TenderIndentsListView({ mode }: TenderIndentsListViewProps) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const isDraft = mode === "draft";
  const isQuoted = mode === "quoted";

  const [items, setItems] = useState<IndentRecord[]>([]);
  const [counts, setCounts] = useState({ all: 0, draft: 0, quoted: 0, declined: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [selected, setSelected] = useState<IndentRecord | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [editTarget, setEditTarget] = useState<IndentRecord | null>(null);
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const editCrmOptions: ComboboxOption[] = (() => {
    const map = new Map<string, ComboboxOption>();
    const candidates = editTarget?.registration_payload?.crm_candidates || [];
    for (const c of candidates) {
      if (c?.name) {
        map.set(c.name, {
          value: c.name,
          label: c.name,
          hint: [c.abbrv, c.city].filter(Boolean).join(" • ") || undefined,
        });
      }
    }
    for (const k of ["customer_name", "end_user_name", "engineering_consultant", "management_consultant"] as const) {
      const v = (editForm[k] || "").trim();
      if (v && !map.has(v)) {
        map.set(v, { value: v, label: v });
      }
    }
    return Array.from(map.values());
  })();

  const [deleteTarget, setDeleteTarget] = useState<IndentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadRole = async () => {
      try {
        const res = await fetch("/api/real/users/me", { headers: authHeaders(), cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json().catch(() => ({}));
        const role = String(json?.role || json?.user?.role || "").toLowerCase();
        if (active && ["admin", "superadmin", "manager"].includes(role)) {
          setIsAdmin(true);
        }
      } catch {
        // Non-blocking; backend still enforces 403
      }
    };
    void loadRole();
    return () => {
      active = false;
    };
  }, []);

  const canModify = (record: IndentRecord) => !record.is_approved || isAdmin;

  const openEdit = (record: IndentRecord) => {
    if (!canModify(record)) {
      toast.error(
        isFa
          ? "پس از تأیید نهایی فقط مدیر می‌تواند ویرایش کند."
          : "Only a manager/admin can edit a finally approved record."
      );
      return;
    }
    setEditTarget(record);
    setEditForm({
      quotation_number: record.quotation_number || "",
      rev: record.rev || "00",
      customer_name: record.customer_name || "",
      end_user_name: record.end_user_name || "",
      plant_production: record.plant_production || "",
      project_title: record.project_title || "",
      capacity: record.capacity || "",
      licensor: record.licensor || "",
      plant_address: record.plant_address || "",
      engineering_consultant: record.engineering_consultant || "",
      management_consultant: record.management_consultant || "",
      office_address: record.office_address || "",
      decline_reason: record.decline_reason || "",
    });
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      const res = await fetchWithTimeout(`/api/tenders/ai-review/indents/${editTarget.id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(editForm),
      }, 20000);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.detail || `HTTP ${res.status}`);
      toast.success(isFa ? "تغییرات با موفقیت ذخیره شد." : "Changes saved successfully.");
      setEditTarget(null);
      if (selected?.id === editTarget.id && json?.item) {
        setSelected(json.item);
      }
      await fetchItems();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleApprove = async (record: IndentRecord) => {
    setApprovingId(record.id);
    try {
      const res = await fetchWithTimeout(`/api/tenders/ai-review/indents/${record.id}/approve`, {
        method: "POST",
        headers: authHeaders(),
      }, 20000);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.detail || `HTTP ${res.status}`);
      toast.success(
        isFa
          ? "تأیید نهایی ثبت شد. از این پس فقط مدیر می‌تواند ویرایش کند."
          : "Finally approved. Only a manager/admin can edit it now."
      );
      if (selected?.id === record.id && json?.item) {
        setSelected(json.item);
      }
      await fetchItems();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to approve record.");
    } finally {
      setApprovingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetchWithTimeout(`/api/tenders/ai-review/indents/${deleteTarget.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      }, 20000);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.detail || `HTTP ${res.status}`);
      toast.success(isFa ? "رکورد با موفقیت حذف شد." : "Record deleted successfully.");
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      await fetchItems();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete record.");
    } finally {
      setDeleting(false);
    }
  };

  const [resumeOpen, setResumeOpen] = useState(false);
  const [resumePayload, setResumePayload] = useState<AiReviewPayload | null>(null);
  const [resumeData, setResumeData] = useState<AiReviewResumeData | null>(null);

  const openResume = (record: IndentRecord) => {
    const rawStep = Number(record.registration_payload?._current_step ?? 0);
    const clampedStep = Math.max(0, Math.min(3, Number.isFinite(rawStep) ? rawStep : 0)) as 0 | 1 | 2 | 3;
    setResumePayload({
      source: record.source === "email" ? "email" : "manual",
      rfq_code: record.quotation_number || record.indent_number,
      company: record.customer_name || "",
      subject: record.project_title || "",
      body_text: "",
      files: [],
    });
    setResumeData({
      indent_number: record.indent_number,
      initial_step: clampedStep,
      registration: {
        ...(record.registration_payload || {}),
        customer: record.registration_payload?.customer || record.customer_name || "",
        end_user: record.registration_payload?.end_user || record.end_user_name || "",
        plant_production: record.registration_payload?.plant_production || record.plant_production || "",
        project_title: record.registration_payload?.project_title || record.project_title || "",
        capacity: record.registration_payload?.capacity || record.capacity || "",
        licensor: record.registration_payload?.licensor || record.licensor || "",
        plant_address: record.registration_payload?.plant_address || record.plant_address || "",
        contacts: record.contacts || [],
        stakeholders: record.stakeholders || {},
        sources: (record.field_sources || {}) as TenderRegistrationData["sources"],
      },
      ai_summary: record.ai_summary
        ? {
            classifications: record.ai_summary.classifications?.map((c) => ({
              file: c.file,
              folder: c.folder,
              confidence: c.confidence,
              reason: c.reason || "",
            })),
            risks: record.ai_summary.risks?.map((r) => (typeof r === "string" ? r : r.description || "")),
            emphases: record.ai_summary.emphases,
            questions: record.ai_summary.questions,
          }
        : null,
      organized: record.organized_folder
        ? {
            package_folder: record.organized_folder,
            saved_count: record.file_count,
            excel_file: record.excel_file || "AI_Quotation_Summary.xlsx",
          }
        : null,
      model_name: record.model_name,
    });
    setResumeOpen(true);
  };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("status", mode);
      params.set("limit", "100");
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const res = await fetch(`/api/tenders/ai-review/indents?${params.toString()}`, {
        headers: authHeaders(),
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.detail || `HTTP ${res.status}`);
      }
      setItems(Array.isArray(json?.items) ? json.items : []);
      if (json?.counts) setCounts(json.counts);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load records.");
    } finally {
      setLoading(false);
    }
  }, [mode, searchQuery]);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput);
  };

  const handleMoveStatus = async (record: IndentRecord, nextStatus: "quoted" | "declined") => {
    setUpdatingStatus(true);
    try {
      const res = await fetchWithTimeout(`/api/tenders/ai-review/indents/${record.id}/status`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      }, 20000);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.detail || `HTTP ${res.status}`);
      toast.success(
        nextStatus === "quoted"
          ? isFa
            ? "پروژه به بخش کوتیشن‌ها منتقل شد."
            : "Moved to Quotations."
          : isFa
            ? "پروژه به بخش دکلاین‌ها منتقل شد."
            : "Moved to Declines."
      );
      setSelected(null);
      await fetchItems();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 flex flex-col gap-5 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {isDraft
                ? isFa
                  ? "در حال بررسی"
                  : "In Progress"
                : isQuoted
                  ? isFa
                    ? "کوتیشن‌ها"
                    : "Quotations"
                  : isFa
                    ? "دکلاین‌ها"
                    : "Declines"}
            </h1>
            <Badge
              variant="outline"
              className={
                isDraft
                  ? "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400 tabular-nums"
                  : isQuoted
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 tabular-nums"
                    : "border-destructive/35 bg-destructive/10 text-destructive tabular-nums"
              }
            >
              {isDraft ? counts.draft : isQuoted ? counts.quoted : counts.declined}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {isDraft
              ? isFa
                ? "پروژه‌هایی که بررسی هوش مصنوعی آن‌ها شروع شده ولی هنوز نهایی نشده‌اند؛ می‌توانید دقیقاً از همان مرحله ادامه دهید."
                : "Indents started with AI Review that are not finalized yet — resume right from the last saved step."
              : isQuoted
                ? isFa
                  ? "پروژه‌های بررسی‌شده با AI که دارای Indent Number هستند و به کوتیشن تبدیل شده‌اند."
                  : "AI-reviewed indents converted into active quotations with full extracted data."
                : isFa
                  ? "پروژه‌های بررسی‌شده با AI که دارای Indent Number هستند اما دکلاین شده‌اند."
                  : "AI-reviewed indents marked as declined with extracted data preserved."}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fetchItems()}
            disabled={loading}
            className="gap-1.5"
          >
            {loading ? (
              <SpinnerGap className="size-3.5 animate-spin" />
            ) : (
              <ArrowsClockwise className="size-3.5" />
            )}
            <span>{isFa ? "به‌روزرسانی" : "Refresh"}</span>
          </Button>
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/tenders/new-indent">
              <FilePlus className="size-4" />
              <span>{isFa ? "ایندنت جدید" : "New Indent"}</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 max-w-md">
        <div className="relative flex-1">
          <MagnifyingGlass className="size-4 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={
              isFa
                ? "جستجو در Indent، کوتیشن، کارفرما یا پروژه..."
                : "Search indent, quotation, customer, or project..."
            }
            className="ps-8 h-9 text-xs"
          />
        </div>
        <Button type="submit" variant="outline" size="sm" className="h-9">
          {isFa ? "جستجو" : "Search"}
        </Button>
      </form>

      {/* Content */}
      {error ? (
        <Card className="p-8 text-center text-sm text-destructive flex flex-col items-center gap-2">
          <WarningCircle className="size-6" weight="fill" />
          <span>{error}</span>
        </Card>
      ) : loading && items.length === 0 ? (
        <Card className="p-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <SpinnerGap className="size-4 animate-spin" />
          <span>{isFa ? "در حال بارگذاری..." : "Loading records..."}</span>
        </Card>
      ) : items.length === 0 ? (
        <Card className="p-12 flex flex-col items-center justify-center text-center gap-3 border-dashed">
          <div className="size-12 rounded-xl bg-muted flex items-center justify-center">
            {isDraft ? (
              <ClockCountdown className="size-6 text-muted-foreground" weight="duotone" />
            ) : isQuoted ? (
              <FileText className="size-6 text-muted-foreground" weight="duotone" />
            ) : (
              <XCircle className="size-6 text-muted-foreground" weight="duotone" />
            )}
          </div>
          <h2 className="text-base font-medium text-foreground">
            {isDraft
              ? isFa
                ? "هیچ پروژه در حال بررسی وجود ندارد"
                : "No Indents In Progress"
              : isQuoted
                ? isFa
                  ? "هنوز کوتیشنی ثبت نشده است"
                  : "No Quotations Yet"
                : isFa
                  ? "هنوز دکلاینی ثبت نشده است"
                  : "No Declines Yet"}
          </h2>
          <p className="text-xs text-muted-foreground max-w-md">
            {isDraft
              ? isFa
                ? "هر ایمیل یا پروژه‌ای که روی آن AI Review زده شود ولی در وسط کار متوقف شود، به‌طور خودکار اینجا ذخیره می‌شود."
                : "Any inquiry whose AI Review is interrupted or paused is automatically saved here so you can resume."
              : isFa
                ? "از بخش «ایندنت جدید» پروژه را با AI Review بررسی کنید و در مرحله آخر روی «تبدیل به کوتیشن» یا «دکلاین» بزنید."
                : "Start from New Indent, run AI Review, and finish by choosing Convert to Quotation or Decline."}
          </p>
        </Card>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/40 border-b border-border text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start font-medium whitespace-nowrap">
                  {isFa ? "شماره Indent" : "Indent No."}
                </th>
                <th className="px-4 py-3 text-start font-medium whitespace-nowrap">
                  {isFa ? "کوتیشن" : "Quotation"}
                </th>
                <th className="px-4 py-3 text-start font-medium">
                  {isFa ? "کارفرما / بهره‌بردار" : "Customer / End User"}
                </th>
                <th className="px-4 py-3 text-start font-medium">
                  {isFa ? "پروژه و پلنت" : "Project & Plant"}
                </th>
                <th className="px-4 py-3 text-start font-medium whitespace-nowrap">
                  {isFa ? "رابطین" : "Contacts"}
                </th>
                <th className="px-4 py-3 text-start font-medium whitespace-nowrap">
                  {isFa ? "فایل" : "Files"}
                </th>
                <th className="px-4 py-3 text-start font-medium whitespace-nowrap">
                  {isFa ? "تاریخ" : "Updated"}
                </th>
                <th className="px-4 py-3 text-end font-medium whitespace-nowrap">
                  {isFa ? "مشاهده" : "Details"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {items.map((row) => (
                <tr key={row.id} className="hover:bg-muted/25 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap font-mono font-semibold text-foreground">
                    <div className="inline-flex items-center gap-1.5">
                      <span>{row.indent_number}</span>
                      {row.is_approved && (
                        <Badge
                          variant="outline"
                          className="h-4 px-1.5 text-[9px] gap-0.5 border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-sans"
                        >
                          <Lock className="size-2.5" weight="fill" />
                          <span>{isFa ? "تأیید نهایی" : "Approved"}</span>
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-muted-foreground">
                    {row.quotation_number ? `${row.quotation_number} (${row.rev})` : "—"}
                  </td>
                  <td className="px-4 py-3 max-w-[220px]">
                    <div className="font-medium text-foreground truncate">
                      {row.customer_name || "—"}
                    </div>
                    {row.end_user_name && (
                      <div className="text-[11px] text-muted-foreground truncate">
                        {row.end_user_name}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 max-w-[240px]">
                    <div className="text-foreground truncate">
                      {row.project_title || row.plant_production || "—"}
                    </div>
                    {(row.plant_production || row.capacity || row.licensor) && (
                      <div className="text-[11px] text-muted-foreground truncate">
                        {[row.plant_production, row.capacity, row.licensor]
                          .filter(Boolean)
                          .join(" • ")}
                      </div>
                    )}
                    {!isQuoted && row.decline_reason && (
                      <div className="text-[11px] text-destructive truncate mt-0.5">
                        {row.decline_reason}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Users className="size-3.5" />
                      {row.contacts.length}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums text-muted-foreground">
                    {row.file_count}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums text-muted-foreground">
                    {formatDate(row.updated_at || row.created_at, isFa)}
                  </td>
                  <td className="px-4 py-3 text-end whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {isDraft && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openResume(row)}
                          className="h-7 px-2.5 gap-1 text-xs"
                        >
                          <Play className="size-3" weight="fill" />
                          <span>
                            {isFa
                              ? `ادامه (مرحله ${(Math.min(3, Number(row.registration_payload?._current_step ?? 0)) + 1)}/4)`
                              : `Resume (${Math.min(3, Number(row.registration_payload?._current_step ?? 0)) + 1}/4)`}
                          </span>
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!canModify(row)}
                        title={!canModify(row) ? (isFa ? "فقط مدیر می‌تواند ویرایش کند" : "Admin/Manager only") : (isFa ? "ویرایش" : "Edit")}
                        onClick={() => openEdit(row)}
                        className="h-7 px-2 text-xs"
                      >
                        <PencilSimple className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!canModify(row)}
                        title={!canModify(row) ? (isFa ? "فقط مدیر می‌تواند حذف کند" : "Admin/Manager only") : (isFa ? "حذف" : "Delete")}
                        onClick={() => setDeleteTarget(row)}
                        className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelected(row)}
                        className="h-7 px-2 gap-1 text-xs"
                      >
                        <Eye className="size-3.5" />
                        <span>{isFa ? "جزئیات" : "View"}</span>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-4xl w-[calc(100%-2rem)] max-h-[88vh] p-0 overflow-hidden flex flex-col gap-0 rounded-2xl">
          <DialogHeader className="px-6 pt-5 pb-4 pe-14 border-b border-border/70 shrink-0 text-start">
            <DialogTitle className="text-base font-semibold flex items-center gap-2 flex-wrap">
              <span className="font-mono">{selected?.indent_number}</span>
              {selected?.status === "quoted" ? (
                <Badge
                  variant="outline"
                  className="border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                >
                  {isFa ? "کوتیشن" : "Quotation"}
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-destructive/35 bg-destructive/10 text-destructive"
                >
                  {isFa ? "دکلاین" : "Declined"}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {selected?.customer_name || "—"}
              {selected?.project_title ? ` • ${selected.project_title}` : ""}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-1 min-h-0">
            {selected && (
              <div className="px-6 py-4 space-y-4 text-xs">
                {selected.decline_reason && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
                    <div className="font-semibold text-destructive mb-1">
                      {isFa ? "دلیل دکلاین" : "Decline Reason"}
                    </div>
                    <div className="text-destructive/90">{selected.decline_reason}</div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "کارفرما" : "Customer"}</div>
                    <div className="font-semibold mt-0.5">{selected.customer_name || "—"}</div>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "بهره‌بردار" : "End User"}</div>
                    <div className="font-semibold mt-0.5">{selected.end_user_name || "—"}</div>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "محصول پلنت" : "Plant Product"}</div>
                    <div className="font-semibold mt-0.5">{selected.plant_production || "—"}</div>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "ظرفیت" : "Capacity"}</div>
                    <div className="font-semibold mt-0.5">{selected.capacity || "—"}</div>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "لایسنسور" : "Licensor"}</div>
                    <div className="font-semibold mt-0.5">{selected.licensor || "—"}</div>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "شماره کوتیشن" : "Quotation No."}</div>
                    <div className="font-semibold font-mono mt-0.5">
                      {selected.quotation_number ? `${selected.quotation_number} (${selected.rev})` : "—"}
                    </div>
                  </div>
                </div>

                {(selected.plant_address || selected.office_address) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selected.plant_address && (
                      <div className="rounded-xl border border-border/70 bg-card p-3">
                        <div className="text-[10px] text-muted-foreground">{isFa ? "آدرس پلنت" : "Plant Address"}</div>
                        <div className="mt-0.5">{selected.plant_address}</div>
                      </div>
                    )}
                    {selected.office_address && (
                      <div className="rounded-xl border border-border/70 bg-card p-3">
                        <div className="text-[10px] text-muted-foreground">{isFa ? "آدرس دفتر کارفرما" : "Office Address"}</div>
                        <div className="mt-0.5">{selected.office_address}</div>
                      </div>
                    )}
                  </div>
                )}

                {selected.contacts.length > 0 && (
                  <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-2">
                    <div className="font-semibold flex items-center gap-1.5">
                      <Buildings className="size-4 text-primary" weight="duotone" />
                      {isFa
                        ? `رابطین کارفرما (${selected.contacts.length})`
                        : `Customer Contacts (${selected.contacts.length})`}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {selected.contacts.map((c, idx) => (
                        <div key={idx} className="rounded-lg border border-border/60 bg-muted/20 p-2.5 space-y-0.5">
                          <div className="font-semibold">
                            {`${c.title || ""} ${c.first_name || ""} ${c.last_name || ""}`.trim() || `Contact ${idx + 1}`}
                          </div>
                          {(c.position || c.discipline) && (
                            <div className="text-[11px] text-muted-foreground">
                              {[c.position, c.discipline].filter(Boolean).join(" • ")}
                            </div>
                          )}
                          {c.email && <div className="text-[11px] font-mono" dir="ltr">{c.email}</div>}
                          {(c.mobile_number || c.phone_number) && (
                            <div className="text-[11px] text-muted-foreground tabular-nums" dir="ltr">
                              {[
                                c.mobile_number ? `${c.mobile_prefix || ""} ${c.mobile_number}`.trim() : "",
                                c.phone_number ? `${c.phone_number}${c.ext ? ` Ext.${c.ext}` : ""}` : "",
                              ]
                                .filter(Boolean)
                                .join(" | ")}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selected.organized_folder && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1">
                    <div className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <FolderOpen className="size-4" />
                      <span>{isFa ? "پوشه سازماندهی‌شده ۱۳تایی" : "Organized 13-Folder Package"}</span>
                    </div>
                    <div className="font-mono text-[11px] break-all" dir="ltr">
                      {selected.organized_folder}
                    </div>
                    {selected.excel_file && (
                      <div className="text-[11px] text-muted-foreground">{selected.excel_file}</div>
                    )}
                  </div>
                )}

                {selected.ai_summary?.classifications && selected.ai_summary.classifications.length > 0 && (
                  <div className="rounded-xl border border-border bg-card overflow-hidden">
                    <div className="px-3.5 py-2 bg-muted/30 border-b border-border font-semibold">
                      {isFa ? "مدارک دسته‌بندی‌شده توسط هوش مصنوعی" : "AI-Classified Documents"}
                    </div>
                    <div className="divide-y divide-border/70">
                      {selected.ai_summary.classifications.map((doc, i) => (
                        <div key={i} className="px-3.5 py-2 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-medium truncate">{doc.file}</div>
                            <div className="font-mono text-[11px] text-primary break-all" dir="ltr">
                              {doc.folder}
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[10px] shrink-0">
                            {doc.confidence}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selected.ai_summary?.risks && selected.ai_summary.risks.length > 0 && (
                  <div className="rounded-xl border border-border bg-card p-3.5 space-y-1.5">
                    <div className="font-semibold">{isFa ? "ریسک‌های شناسایی‌شده" : "Identified Risks"}</div>
                    <ul className="list-disc ps-5 space-y-1 text-muted-foreground">
                      {selected.ai_summary.risks.map((r, i) => (
                        <li key={i}>{typeof r === "string" ? r : r.description || ""}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selected.ai_summary?.questions && selected.ai_summary.questions.length > 0 && (
                  <div className="rounded-xl border border-border bg-card p-3.5 space-y-1.5">
                    <div className="font-semibold">{isFa ? "سوالات باز" : "Open Questions"}</div>
                    <ul className="list-disc ps-5 space-y-1 text-muted-foreground">
                      {selected.ai_summary.questions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          <DialogFooter className="mx-0 mb-0 px-6 py-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 shrink-0 sm:justify-between">
            {selected && (
              <div className="flex flex-wrap items-center gap-2">
                {!selected.is_approved && !isDraft && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={approvingId === selected.id}
                    onClick={() => void handleApprove(selected)}
                    className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {approvingId === selected.id ? (
                      <SpinnerGap className="size-3.5 animate-spin" />
                    ) : (
                      <SealCheck className="size-4" weight="duotone" />
                    )}
                    <span>{isFa ? "تأیید نهایی" : "Final Approve"}</span>
                  </Button>
                )}
                {selected.is_approved && (
                  <Badge
                    variant="outline"
                    className="h-7 px-2.5 gap-1 border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  >
                    <Lock className="size-3" weight="fill" />
                    <span>
                      {isFa
                        ? "تأیید نهایی شده (ویرایش فقط مدیر)"
                        : "Finally Approved (Admin Only)"}
                    </span>
                  </Badge>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canModify(selected)}
                  onClick={() => openEdit(selected)}
                  className="gap-1.5"
                >
                  <PencilSimple className="size-3.5" />
                  <span>{isFa ? "ویرایش" : "Edit"}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={updatingStatus || !canModify(selected)}
                  onClick={() =>
                    void handleMoveStatus(selected, selected.status === "quoted" ? "declined" : "quoted")
                  }
                  className="gap-1.5"
                >
                  {selected.status === "quoted" ? (
                    <>
                      <XCircle className="size-3.5 text-destructive" />
                      <span>{isFa ? "انتقال به دکلاین‌ها" : "Move to Declines"}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="size-3.5 text-emerald-600" />
                      <span>{isFa ? "تبدیل به کوتیشن" : "Convert to Quotation"}</span>
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canModify(selected)}
                  onClick={() => setDeleteTarget(selected)}
                  className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
                >
                  <Trash className="size-3.5" />
                  <span>{isFa ? "حذف" : "Delete"}</span>
                </Button>
              </div>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => setSelected(null)}>
              {isFa ? "بستن" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent className="sm:max-w-2xl w-[calc(100%-2rem)] max-h-[85vh] p-0 overflow-hidden flex flex-col gap-0 rounded-2xl">
          <DialogHeader className="px-6 pt-5 pb-3 pe-14 border-b border-border/70 shrink-0 text-start">
            <DialogTitle className="text-base font-semibold">
              {isFa ? "ویرایش اطلاعات" : "Edit Record"} — {editTarget?.indent_number}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {editTarget?.is_approved
                ? isFa
                  ? "این رکورد تأیید نهایی شده است و با دسترسی مدیر در حال ویرایش آن هستید."
                  : "This record is finally approved — editing with admin/manager privileges."
                : isFa
                  ? "اطلاعات پروژه، کارفرما و پلنت را ویرایش و ذخیره کنید."
                  : "Update the project, customer, and plant details below."}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 min-h-0">
            <div className="px-6 py-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[11px] font-medium text-muted-foreground mb-1">
                  {isFa ? "شماره کوتیشن" : "Quotation No."}
                </div>
                <Input
                  dir="ltr"
                  value={editForm.quotation_number || ""}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, quotation_number: e.target.value }))
                  }
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div>
                <div className="text-[11px] font-medium text-muted-foreground mb-1">
                  {isFa ? "نسخه (Rev.)" : "Rev."}
                </div>
                <Combobox
                  options={REV_OPTIONS}
                  value={editForm.rev || "00"}
                  onChange={(v) => setEditForm((prev) => ({ ...prev, rev: v || "00" }))}
                  allowClear={false}
                />
              </div>

              <div>
                <div className="text-[11px] font-medium text-muted-foreground mb-1">
                  {isFa ? "کارفرما" : "Customer"}
                </div>
                <Combobox
                  options={editCrmOptions}
                  value={editForm.customer_name || ""}
                  onChange={(v) => setEditForm((prev) => ({ ...prev, customer_name: v }))}
                  creatable
                  showSearch
                  placeholder={isFa ? "انتخاب یا تایپ کارفرما..." : "Select or type customer..."}
                />
              </div>

              <div>
                <div className="text-[11px] font-medium text-muted-foreground mb-1">
                  {isFa ? "بهره‌بردار" : "End User"}
                </div>
                <Combobox
                  options={editCrmOptions}
                  value={editForm.end_user_name || ""}
                  onChange={(v) => setEditForm((prev) => ({ ...prev, end_user_name: v }))}
                  creatable
                  showSearch
                  placeholder={isFa ? "انتخاب یا تایپ بهره‌بردار..." : "Select or type end user..."}
                />
              </div>

              <div>
                <div className="text-[11px] font-medium text-muted-foreground mb-1">
                  {isFa ? "مشاور مهندسی" : "Engineering Consultant"}
                </div>
                <Combobox
                  options={editCrmOptions}
                  value={editForm.engineering_consultant || ""}
                  onChange={(v) =>
                    setEditForm((prev) => ({ ...prev, engineering_consultant: v }))
                  }
                  creatable
                  showSearch
                  placeholder={isFa ? "انتخاب یا تایپ مشاور..." : "Select or type consultant..."}
                />
              </div>

              <div>
                <div className="text-[11px] font-medium text-muted-foreground mb-1">
                  {isFa ? "مشاور مدیریت (MC)" : "Management Consultant (MC)"}
                </div>
                <Combobox
                  options={editCrmOptions}
                  value={editForm.management_consultant || ""}
                  onChange={(v) =>
                    setEditForm((prev) => ({ ...prev, management_consultant: v }))
                  }
                  creatable
                  showSearch
                  placeholder={isFa ? "انتخاب یا تایپ MC..." : "Select or type MC..."}
                />
              </div>

              {[
                { key: "plant_production", label: isFa ? "محصول پلنت" : "Plant Production" },
                { key: "capacity", label: isFa ? "ظرفیت" : "Capacity" },
                { key: "licensor", label: isFa ? "لایسنسور" : "Licensor" },
              ].map((field) => (
                <div key={field.key}>
                  <div className="text-[11px] font-medium text-muted-foreground mb-1">{field.label}</div>
                  <Input
                    value={editForm[field.key] || ""}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="h-9 text-xs"
                  />
                </div>
              ))}
              <div className="sm:col-span-2">
                <div className="text-[11px] font-medium text-muted-foreground mb-1">
                  {isFa ? "عنوان پروژه" : "Project Title"}
                </div>
                <Input
                  value={editForm.project_title || ""}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, project_title: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] font-medium text-muted-foreground mb-1">
                  {isFa ? "آدرس پلنت" : "Plant Address"}
                </div>
                <Input
                  value={editForm.plant_address || ""}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, plant_address: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] font-medium text-muted-foreground mb-1">
                  {isFa ? "آدرس دفتر کارفرما" : "Office Address"}
                </div>
                <Input
                  value={editForm.office_address || ""}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, office_address: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
              </div>
              {editTarget?.status === "declined" && (
                <div className="sm:col-span-2">
                  <div className="text-[11px] font-medium text-muted-foreground mb-1">
                    {isFa ? "دلیل دکلاین" : "Decline Reason"}
                  </div>
                  <Input
                    value={editForm.decline_reason || ""}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, decline_reason: e.target.value }))
                    }
                    className="h-9 text-xs"
                  />
                </div>
              )}
            </div>
          </ScrollArea>
          <DialogFooter className="mx-0 mb-0 px-6 py-3 border-t border-border/70 shrink-0 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditTarget(null)}>
              {isFa ? "انصراف" : "Cancel"}
            </Button>
            <Button type="button" size="sm" disabled={savingEdit} onClick={() => void handleSaveEdit()} className="gap-1.5">
              {savingEdit && <SpinnerGap className="size-3.5 animate-spin" />}
              <span>{isFa ? "ذخیره تغییرات" : "Save Changes"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md w-[calc(100%-2rem)] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              {isFa ? "حذف رکورد" : "Delete Record"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isFa
                ? `آیا از حذف کامل «${deleteTarget?.indent_number}» مطمئن هستید؟ رکورد و تمام پوشه‌ها و مدارک مربوط به آن (شامل اکسل خلاصه) برای همیشه پاک می‌شوند.`
                : `Are you sure you want to permanently delete ${deleteTarget?.indent_number}? This removes the record and all associated project folders, documents, and Excel files.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>
              {isFa ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="gap-1.5"
            >
              {deleting && <SpinnerGap className="size-3.5 animate-spin" />}
              <span>{isFa ? "حذف دائمی" : "Delete"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AiReviewProcessingDialog
        open={resumeOpen}
        onOpenChange={(o) => {
          setResumeOpen(o);
          if (!o) void fetchItems();
        }}
        title={resumeData ? `${resumeData.indent_number}` : undefined}
        payload={resumePayload}
        resumeData={resumeData}
        onSaved={() => void fetchItems()}
      />
    </div>
  );
}
