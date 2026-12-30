"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import {
  ArrowSquareOut,
  Buildings,
  CalendarBlank,
  CheckCircle,
  Database,
  EnvelopeSimple,
  Factory,
  FileText,
  Globe,
  HardHat,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  SpinnerGap,
  Trash,
  UserCircle,
} from "@phosphor-icons/react";
import { getAuthToken } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type FieldSource = "project_file" | "esp_database" | "official_web" | "not_found";

export interface StakeholderMeta {
  id?: string;
  name?: string;
  logo_url?: string;
  office_address?: string;
  city?: string;
  industry?: string;
  website?: string;
  abbrv?: string;
}

export interface TenderContactPerson {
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
}

export interface FieldEvidence {
  file?: string;
  doc_no?: string;
  page?: number | null;
  section?: string;
  quote?: string;
  url?: string;
}

export interface TenderRegistrationData {
  indent_number?: string;
  calendar_mode?: "christian" | "solar";
  christian_date?: string;
  solar_date?: string;
  esp_production?: string;
  quotation_number?: string;
  rev?: string;
  is_new?: boolean;
  same_as?: string;
  same_as_rev?: string;
  with_press_body?: boolean;
  customer?: string;
  has_end_user?: boolean;
  end_user?: string;
  plant_production?: string;
  project_title?: string;
  capacity?: string;
  licensor?: string;
  plant_address?: string;
  has_engineering_consultant?: boolean;
  engineering_consultant?: string;
  has_management_consultant?: boolean;
  management_consultant?: string;
  contact?: TenderContactPerson & { office_address?: string };
  contacts?: TenderContactPerson[];
  sources?: Record<string, FieldSource>;
  references?: Record<string, string>;
  evidence?: Record<string, FieldEvidence>;
  stakeholders?: {
    customer?: StakeholderMeta;
    end_user?: StakeholderMeta;
    engineering_consultant?: StakeholderMeta;
    management_consultant?: StakeholderMeta;
  };
  crm_candidates?: StakeholderMeta[];
  rules_file?: string;
  used_web_grounding?: boolean;
}

interface TenderRegistrationPanelProps {
  /** Which slide to show: 0 = Customer & Consultants, 1 = Project & Plant, 2 = Contact Person(s) */
  step: 0 | 1 | 2;
  value: TenderRegistrationData;
  onChange: (next: TenderRegistrationData) => void;
  rawFiles?: File[];
}

const ESP_PRODUCTION_OPTIONS: ComboboxOption[] = [
  { value: "Tower Internal", label: "Tower Internal" },
  { value: "Packing & Trays", label: "Packing & Trays" },
  { value: "Demister & Mist Eliminator", label: "Demister & Mist Eliminator" },
  { value: "Distributor & Collector", label: "Distributor & Collector" },
  { value: "Filter & Wedge Wire", label: "Filter & Wedge Wire" },
  { value: "Reactor Internals", label: "Reactor Internals" },
];

const REV_OPTIONS: ComboboxOption[] = [
  { value: "00", label: "00" },
  { value: "01", label: "01" },
  { value: "02", label: "02" },
  { value: "03", label: "03" },
  { value: "04", label: "04" },
];

const TITLE_OPTIONS: ComboboxOption[] = [
  { value: "Mr.", label: "Mr." },
  { value: "Ms.", label: "Ms." },
  { value: "Dr.", label: "Dr." },
  { value: "Eng.", label: "Eng." },
];

const DISCIPLINE_OPTIONS: ComboboxOption[] = [
  { value: "Procurement Department", label: "Procurement Department" },
  { value: "Engineering Department", label: "Engineering Department" },
  { value: "Process Department", label: "Process Department" },
  { value: "Mechanical Department", label: "Mechanical Department" },
  { value: "Project Management", label: "Project Management" },
  { value: "Commercial Department", label: "Commercial Department" },
];

function openLocalPdfAtPage(file: File, page?: number | null) {
  const blobUrl = URL.createObjectURL(file);
  const target = page && page > 0 ? `${blobUrl}#page=${page}` : blobUrl;
  window.open(target, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

function findMatchingUploadedFile(fileRef: string | undefined, rawFiles?: File[]): File | undefined {
  if (!fileRef || !rawFiles || rawFiles.length === 0) return undefined;
  const target = fileRef.trim().toLowerCase().replace(/\\/g, "/");
  const baseTarget = target.split("/").pop() || target;
  return rawFiles.find((f) => {
    const fn = f.name.toLowerCase();
    const rel = ((f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name)
      .toLowerCase()
      .replace(/\\/g, "/");
    return rel === target || fn === baseTarget || target.endsWith(fn);
  });
}

function SourceBadge({
  source,
  reference,
  evidence,
  rawFiles,
  isFa,
}: {
  source?: FieldSource;
  reference?: string;
  evidence?: FieldEvidence;
  rawFiles?: File[];
  isFa: boolean;
}) {
  if (!source || source === "not_found") return null;

  const isProject = source === "project_file";
  const isDb = source === "esp_database";

  const sourceTitle = isProject
    ? isFa ? "منبع: فایل‌ها و نامه پروژه" : "Source: Project Files / Letter"
    : isDb
      ? isFa ? "منبع: دیتابیس داخلی ESP" : "Source: Internal ESP Database"
      : isFa ? "منبع: سایت رسمی اینترنت" : "Source: Official Web Source";

  const defaultRef = isProject
    ? isFa ? "استخراج‌شده از متن نامه یا فایل‌های پیوست پروژه" : "Extracted from attached project documents or email body"
    : isDb
      ? isFa ? "تطبیق داده‌شده از crm.customers / crm.company_contacts" : "Matched from internal CRM database"
      : isFa ? "تأییدشده از منابع رسمی وب (petroseminar.ir / سایت رسمی)" : "Verified from official web sources";

  const fileLabel = (evidence?.file || "").trim() || (reference || "").trim() || defaultRef;
  const docNoLabel = (evidence?.doc_no || "").trim();
  const pageNo = typeof evidence?.page === "number" && evidence.page > 0 ? evidence.page : null;
  const sectionLabel = (evidence?.section || "").trim();
  const quoteText = (evidence?.quote || "").trim();
  const safeUrl =
    evidence?.url && /^https?:\/\//i.test(evidence.url.trim()) ? evidence.url.trim() : "";
  const matchedLocalFile = isProject ? findMatchingUploadedFile(evidence?.file || reference, rawFiles) : undefined;
  const isClickable = Boolean(matchedLocalFile || safeUrl);

  const handleOpenSource = () => {
    if (matchedLocalFile) {
      openLocalPdfAtPage(matchedLocalFile, pageNo);
    } else if (safeUrl) {
      window.open(safeUrl, "_blank", "noopener,noreferrer");
    }
  };

  const badge = isProject ? (
    <Badge
      variant="outline"
      className="h-4 px-1.5 text-[9px] font-medium gap-1 border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 cursor-pointer hover:bg-emerald-500/20"
    >
      <FileText className="size-2.5" />
      <span>{isFa ? "فایل پروژه" : "Project"}</span>
      {pageNo && <span className="font-mono opacity-80">p.{pageNo}</span>}
    </Badge>
  ) : isDb ? (
    <Badge
      variant="outline"
      className="h-4 px-1.5 text-[9px] font-medium gap-1 border-blue-500/35 bg-blue-500/10 text-blue-700 dark:text-blue-400 cursor-help"
    >
      <Database className="size-2.5" />
      <span>{isFa ? "دیتابیس ESP" : "ESP DB"}</span>
    </Badge>
  ) : (
    <Badge
      variant="outline"
      className="h-4 px-1.5 text-[9px] font-medium gap-1 border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400 cursor-pointer hover:bg-amber-500/20"
    >
      <Globe className="size-2.5" />
      <span>{isFa ? "وب رسمی" : "Official Web"}</span>
    </Badge>
  );

  return (
    <TooltipProvider delayDuration={120}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            role={isClickable ? "button" : undefined}
            tabIndex={isClickable ? 0 : undefined}
            onClick={isClickable ? handleOpenSource : undefined}
            className="inline-flex shrink-0 outline-none"
          >
            {badge}
          </span>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          align="end"
          className="w-80 p-3 text-[11px] space-y-1.5 shadow-lg bg-popover text-popover-foreground border border-border"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-1.5">
            <span className="font-semibold text-foreground">{sourceTitle}</span>
            {pageNo && (
              <Badge variant="secondary" className="h-4 px-1.5 text-[10px] font-mono tabular-nums">
                {isFa ? `صفحه ${pageNo}` : `Page ${pageNo}`}
              </Badge>
            )}
          </div>

          <div className="space-y-0.5 text-[11px]">
            <div className="font-medium text-foreground break-words" dir="auto">
              <span className="text-muted-foreground font-normal">
                {isFa ? "فایل/مرجع: " : "Source: "}
              </span>
              {fileLabel}
            </div>
            {docNoLabel && (
              <div className="text-foreground break-words" dir="ltr">
                <span className="text-muted-foreground">{isFa ? "شماره مدرک: " : "Doc No.: "}</span>
                <span className="font-mono font-semibold">{docNoLabel}</span>
              </div>
            )}
            {sectionLabel && (
              <div className="text-muted-foreground">
                {isFa ? "بخش: " : "Section: "}
                <span className="font-medium text-foreground">{sectionLabel}</span>
              </div>
            )}
          </div>

          {quoteText && (
            <div
              className="rounded-md bg-amber-200/70 dark:bg-amber-500/20 border-s-2 border-amber-500 px-2.5 py-1.5 text-[11px] leading-relaxed text-foreground break-words"
              dir="auto"
            >
              “{quoteText}”
            </div>
          )}

          {isClickable && (
            <div className="flex items-center gap-1 text-[10px] text-primary font-medium pt-0.5">
              <ArrowSquareOut className="size-3" />
              <span>
                {matchedLocalFile
                  ? pageNo
                    ? isFa ? `برای بازکردن فایل در صفحه ${pageNo} کلیک کنید` : `Click to open PDF at page ${pageNo}`
                    : isFa ? "برای بازکردن فایل کلیک کنید" : "Click to open file"
                  : isFa ? "برای بازکردن منبع رسمی کلیک کنید" : "Click to open official source"}
              </span>
            </div>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function FieldLabel({
  label,
  required,
  source,
  reference,
  evidence,
  rawFiles,
  isFa,
}: {
  label: string;
  required?: boolean;
  source?: FieldSource;
  reference?: string;
  evidence?: FieldEvidence;
  rawFiles?: File[];
  isFa: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-1.5 mb-1.5">
      <span className="text-[11px] font-medium text-muted-foreground truncate">
        {label}
        {required && <span className="text-destructive ms-0.5">*</span>}
      </span>
      <SourceBadge
        source={source}
        reference={reference}
        evidence={evidence}
        rawFiles={rawFiles}
        isFa={isFa}
      />
    </div>
  );
}

function StakeholderCard({
  title,
  icon,
  name,
  meta,
  enabled = true,
  optional = false,
  onToggle,
  onNameChange,
  options,
  source,
  isFa,
}: {
  title: string;
  icon: React.ReactNode;
  name: string;
  meta?: StakeholderMeta;
  enabled?: boolean;
  optional?: boolean;
  onToggle?: (checked: boolean) => void;
  onNameChange: (val: string) => void;
  options: ComboboxOption[];
  source?: FieldSource;
  isFa: boolean;
}) {
  const active = !optional || enabled;
  return (
    <div
      className={cn(
        "rounded-2xl border bg-card p-4 flex flex-col gap-3 transition-opacity",
        active ? "border-border/80" : "border-border/50 opacity-60"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {optional && onToggle && (
            <Checkbox
              checked={enabled}
              onCheckedChange={(v) => onToggle(Boolean(v))}
              className="shrink-0"
            />
          )}
          <span className="text-primary shrink-0">{icon}</span>
          <span className="text-xs font-semibold text-foreground truncate">{title}</span>
        </div>
        <SourceBadge source={source} isFa={isFa} />
      </div>

      <Combobox
        options={options}
        value={name}
        onChange={onNameChange}
        disabled={!active}
        creatable
        showSearch
        placeholder={isFa ? "انتخاب یا تایپ نام..." : "Select or type..."}
      />

      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 flex items-center gap-3 min-h-[76px]">
        <div className="size-12 rounded-xl border border-border/70 bg-background flex items-center justify-center overflow-hidden shrink-0">
          {meta?.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={meta.logo_url}
              alt={meta.name || title}
              className="size-full object-contain p-1"
            />
          ) : (
            <Buildings className="size-5 text-muted-foreground/50" weight="duotone" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5 text-[11px]">
          {name ? (
            <>
              <div className="font-semibold text-foreground truncate">{name}</div>
              {meta?.industry && (
                <div className="text-muted-foreground truncate">{meta.industry}</div>
              )}
              {meta?.city && (
                <div className="text-muted-foreground truncate">{meta.city}</div>
              )}
              {!meta?.industry && !meta?.city && (
                <div className="text-muted-foreground/70 truncate">
                  {isFa ? "ثبت‌شده از مستندات پروژه" : "Matched from project"}
                </div>
              )}
            </>
          ) : (
            <span className="text-muted-foreground/60">
              {isFa ? "هنوز انتخاب نشده" : "Not selected yet"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function TenderRegistrationPanel({
  step,
  value,
  onChange,
  rawFiles,
}: TenderRegistrationPanelProps) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const update = (patch: Partial<TenderRegistrationData>) => {
    onChange({ ...value, ...patch });
  };

  const [lookupLoadingField, setLookupLoadingField] = useState<string | null>(null);

  const handleWebLookup = async (field: "plant_production" | "capacity" | "licensor") => {
    setLookupLoadingField(field);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {
        Accept: "application/json",
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetchWithTimeout("/api/tenders/ai-review/web-lookup", {
        method: "POST",
        headers,
        body: JSON.stringify({
          field,
          customer: value.customer || "",
          end_user: value.end_user || "",
          project_title: value.project_title || "",
          plant_production: value.plant_production || "",
          plant_address: value.plant_address || "",
        }),
      }, 60000);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.detail || json?.error || `HTTP ${res.status}`);
      }
      const foundValue = String(json?.value || "").trim();
      if (!foundValue) {
        toast.info(
          isFa
            ? "مقدار معتبری از منابع رسمی اینترنت پیدا نشد."
            : "No verified value was found from official web sources."
        );
        return;
      }
      onChange({
        ...value,
        [field]: foundValue,
        sources: { ...(value.sources || {}), [field]: "official_web" },
        evidence: { ...(value.evidence || {}), [field]: json?.evidence || {} },
      });
      toast.success(
        isFa ? `مقدار «${foundValue}» از وب رسمی پیدا شد.` : `Found "${foundValue}" from official web.`
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Web lookup failed.");
    } finally {
      setLookupLoadingField(null);
    }
  };

  const sources = value.sources || {};
  const references = value.references || {};
  const evidence = value.evidence || {};
  const stakeholders = value.stakeholders || {};

  const crmOptions: ComboboxOption[] = (value.crm_candidates || [])
    .filter((c) => Boolean(c.name))
    .map((c) => ({
      value: c.name || "",
      label: c.name || "",
      hint: [c.abbrv, c.city].filter(Boolean).join(" • ") || undefined,
    }));

  // Normalize contacts array (always show at least 1 card on Step 2)
  const contacts: TenderContactPerson[] =
    Array.isArray(value.contacts) && value.contacts.length > 0
      ? value.contacts
      : [
          {
            title: value.contact?.title || "Mr.",
            first_name: value.contact?.first_name || "",
            last_name: value.contact?.last_name || "",
            position: value.contact?.position || "",
            discipline: value.contact?.discipline || "Procurement Department",
            mobile_prefix: value.contact?.mobile_prefix || "0912",
            mobile_number: value.contact?.mobile_number || "",
            phone_number: value.contact?.phone_number || "",
            ext: value.contact?.ext || "",
            email: value.contact?.email || "",
          },
        ];

  const syncContacts = (nextContacts: TenderContactPerson[]) => {
    const first = nextContacts[0] || {};
    onChange({
      ...value,
      contacts: nextContacts,
      contact: {
        ...(value.contact || {}),
        ...first,
      },
    });
  };

  const updateContactAt = (idx: number, patch: Partial<TenderContactPerson>) => {
    const next = contacts.map((c, i) => (i === idx ? { ...c, ...patch } : c));
    syncContacts(next);
  };

  const addContact = () => {
    syncContacts([
      ...contacts,
      {
        title: "Mr.",
        first_name: "",
        last_name: "",
        position: "",
        discipline: "Procurement Department",
        mobile_prefix: "0912",
        mobile_number: "",
        phone_number: "",
        ext: "",
        email: "",
      },
    ]);
  };

  const removeContact = (idx: number) => {
    if (contacts.length <= 1) return;
    syncContacts(contacts.filter((_, i) => i !== idx));
  };

  // SLIDE 0: Customer & Tender Header (clean, airy, only essentials)
  if (step === 0) {
    return (
      <div className="space-y-4 text-xs animate-in fade-in duration-150">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <CalendarBlank className="size-4 text-primary" weight="duotone" />
              {isFa ? "مرحله ۱: کارفرما و مشخصات اولیه مناقصه" : "Step 1: Customer & Tender Identity"}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {isFa
                ? "اطلاعات پایه را بررسی و تأیید کنید تا به مرحله پلنت و پروژه برویم."
                : "Review and confirm the core tender and customer details before continuing."}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" weight="duotone" />
            <span>CUSTORERAI.md</span>
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel
                label={isFa ? "کارفرما / مشتری (Customer)" : "Customer"}
                required
                source={sources.customer}
                reference={references.customer}
                evidence={evidence.customer}
                rawFiles={rawFiles}
                isFa={isFa}
              />
              <Combobox
                options={crmOptions}
                value={value.customer || ""}
                onChange={(v) => update({ customer: v })}
                creatable
                showSearch
                placeholder={isFa ? "انتخاب یا تایپ نام کارفرما..." : "Select or type customer..."}
              />
            </div>

            <div>
              <FieldLabel label={isFa ? "محصول ESP" : "ESP Production"} isFa={isFa} />
              <Combobox
                options={ESP_PRODUCTION_OPTIONS}
                value={value.esp_production || "Tower Internal"}
                onChange={(v) => update({ esp_production: v })}
                creatable
                showSearch
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <FieldLabel label={isFa ? "شماره ایندنت" : "Indent Number"} isFa={isFa} />
              <Input
                dir="ltr"
                value={value.indent_number || ""}
                onChange={(e) => update({ indent_number: e.target.value })}
                placeholder="ESP-T-ICL-05-0000"
                className="h-9 text-xs font-mono"
              />
            </div>

            <div>
              <FieldLabel label={isFa ? "تاریخ ثبت (امروز)" : "Registration Date (Today)"} isFa={isFa} />
              <div
                dir="ltr"
                className="h-9 px-3 rounded-lg border border-border/70 bg-muted/30 flex items-center gap-2 text-xs text-muted-foreground tabular-nums select-none"
              >
                <CalendarBlank className="size-3.5 text-primary shrink-0" />
                <span className="font-medium text-foreground">
                  {value.christian_date ||
                    new Date().toLocaleDateString("en-GB")}
                </span>
                <span className="text-[10px] ms-auto">
                  {isFa ? "غیرقابل تغییر" : "Read-only"}
                </span>
              </div>
            </div>
          </div>

          {/* Consultants (no logo cards, optional toggles) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-border/50">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="inline-flex items-center gap-2 text-[11px] font-medium text-muted-foreground cursor-pointer">
                  <Checkbox
                    checked={Boolean(value.has_engineering_consultant ?? value.engineering_consultant)}
                    onCheckedChange={(checked) =>
                      update({
                        has_engineering_consultant: Boolean(checked),
                        engineering_consultant: checked ? value.engineering_consultant || "" : "",
                      })
                    }
                  />
                  <span>{isFa ? "مشاور مهندسی (Engineering Consultant)" : "Engineering Consultant"}</span>
                </label>
                <SourceBadge source={sources.engineering_consultant} reference={references.engineering_consultant} evidence={evidence.engineering_consultant} rawFiles={rawFiles} isFa={isFa} />
              </div>
              <Combobox
                options={crmOptions}
                value={value.engineering_consultant || ""}
                onChange={(v) => update({ engineering_consultant: v, has_engineering_consultant: Boolean(v) })}
                disabled={!Boolean(value.has_engineering_consultant ?? value.engineering_consultant)}
                creatable
                showSearch
                placeholder={isFa ? "انتخاب یا تایپ نام..." : "Select or type..."}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="inline-flex items-center gap-2 text-[11px] font-medium text-muted-foreground cursor-pointer">
                  <Checkbox
                    checked={Boolean(value.has_management_consultant ?? value.management_consultant)}
                    onCheckedChange={(checked) =>
                      update({
                        has_management_consultant: Boolean(checked),
                        management_consultant: checked ? value.management_consultant || "" : "",
                      })
                    }
                  />
                  <span>{isFa ? "مشاور مدیریت (MC)" : "Management Consultant (MC)"}</span>
                </label>
                <SourceBadge source={sources.management_consultant} reference={references.management_consultant} evidence={evidence.management_consultant} rawFiles={rawFiles} isFa={isFa} />
              </div>
              <Combobox
                options={crmOptions}
                value={value.management_consultant || ""}
                onChange={(v) => update({ management_consultant: v, has_management_consultant: Boolean(v) })}
                disabled={!Boolean(value.has_management_consultant ?? value.management_consultant)}
                creatable
                showSearch
                placeholder={isFa ? "انتخاب یا تایپ نام..." : "Select or type..."}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // SLIDE 1: Project & Plant Information (6 crisp fields)
  if (step === 1) {
    return (
      <div className="space-y-4 text-xs animate-in fade-in duration-150">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Factory className="size-4 text-primary" weight="duotone" />
            {isFa ? "مرحله ۲: اطلاعات پلنت و پروژه" : "Step 2: Project & Plant Information"}
          </h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {isFa
              ? "بهره‌بردار، ظرفیت، لایسنسور و موقعیت پلنت را بررسی و در صورت نیاز اصلاح کنید."
              : "Verify the end user, unit capacity, licensor, and plant address extracted by AI."}
          </p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FieldLabel
                label={isFa ? "بهره‌بردار (End User)" : "End User"}
                source={sources.end_user}
                reference={references.end_user}
                evidence={evidence.end_user}
                rawFiles={rawFiles}
                isFa={isFa}
              />
              <Combobox
                options={crmOptions}
                value={value.end_user || ""}
                onChange={(v) => update({ end_user: v })}
                creatable
                showSearch
                placeholder={isFa ? "انتخاب بهره‌بردار..." : "Select end user..."}
              />
            </div>

            <div>
              <FieldLabel
                label={isFa ? "محصول پلنت" : "Plant Production"}
                source={sources.plant_production}
                reference={references.plant_production}
                evidence={evidence.plant_production}
                rawFiles={rawFiles}
                isFa={isFa}
              />
              <div className="flex items-center gap-1.5">
                <Input
                  value={value.plant_production || ""}
                  onChange={(e) => update({ plant_production: e.target.value })}
                  placeholder={isFa ? "مثلاً اوره، متانول، الفین..." : "e.g. Methanol, Olefin..."}
                  className="h-9 text-xs flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={lookupLoadingField !== null}
                  onClick={() => void handleWebLookup("plant_production")}
                  title={isFa ? "جستجو در اینترنت با AI" : "Search official web with AI"}
                  className="size-9 shrink-0 rounded-lg"
                >
                  {lookupLoadingField === "plant_production" ? (
                    <SpinnerGap className="size-4 animate-spin text-primary" />
                  ) : (
                    <Globe className="size-4 text-primary" weight="duotone" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div>
            <FieldLabel
              label={isFa ? "عنوان پروژه" : "Project Title"}
              source={sources.project_title}
              reference={references.project_title}
              evidence={evidence.project_title}
              rawFiles={rawFiles}
              isFa={isFa}
            />
            <Input
              value={value.project_title || ""}
              onChange={(e) => update({ project_title: e.target.value })}
              placeholder={isFa ? "عنوان کامل پروژه..." : "Full project title..."}
              className="h-9 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel
                label={isFa ? "ظرفیت (Capacity)" : "Capacity"}
                source={sources.capacity}
                reference={references.capacity}
                evidence={evidence.capacity}
                rawFiles={rawFiles}
                isFa={isFa}
              />
              <div className="flex items-center gap-1.5">
                <Input
                  value={value.capacity || ""}
                  onChange={(e) => update({ capacity: e.target.value })}
                  placeholder={isFa ? "مثلاً 1,320 KTA" : "e.g. 1,320 KTA"}
                  className="h-9 text-xs flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={lookupLoadingField !== null}
                  onClick={() => void handleWebLookup("capacity")}
                  title={isFa ? "جستجو در اینترنت با AI" : "Search official web with AI"}
                  className="size-9 shrink-0 rounded-lg"
                >
                  {lookupLoadingField === "capacity" ? (
                    <SpinnerGap className="size-4 animate-spin text-primary" />
                  ) : (
                    <Globe className="size-4 text-primary" weight="duotone" />
                  )}
                </Button>
              </div>
            </div>
            <div>
              <FieldLabel
                label={isFa ? "لایسنسور (Licensor)" : "Licensor"}
                source={sources.licensor}
                reference={references.licensor}
                evidence={evidence.licensor}
                rawFiles={rawFiles}
                isFa={isFa}
              />
              <div className="flex items-center gap-1.5">
                <Input
                  value={value.licensor || ""}
                  onChange={(e) => update({ licensor: e.target.value })}
                  placeholder={isFa ? "مثلاً Technip, Lurgi, Topsoe..." : "e.g. Technip, Lurgi, Topsoe..."}
                  className="h-9 text-xs flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={lookupLoadingField !== null}
                  onClick={() => void handleWebLookup("licensor")}
                  title={isFa ? "جستجو در اینترنت با AI" : "Search official web with AI"}
                  className="size-9 shrink-0 rounded-lg"
                >
                  {lookupLoadingField === "licensor" ? (
                    <SpinnerGap className="size-4 animate-spin text-primary" />
                  ) : (
                    <Globe className="size-4 text-primary" weight="duotone" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div>
            <FieldLabel
              label={isFa ? "آدرس پلنت" : "Plant Address"}
              source={sources.plant_address}
              reference={references.plant_address}
              evidence={evidence.plant_address}
              rawFiles={rawFiles}
              isFa={isFa}
            />
            <div className="relative">
              <MapPin className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={value.plant_address || ""}
                onChange={(e) => update({ plant_address: e.target.value })}
                placeholder={isFa ? "موقعیت جغرافیایی یا منطقه ویژه..." : "Plant location / industrial zone..."}
                className="h-9 text-xs ps-8"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // SLIDE 2: Contact Person(s) (1 or multiple!)
  if (step === 2) {
    return (
      <div className="space-y-4 text-xs animate-in fade-in duration-150">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <UserCircle className="size-4 text-primary" weight="duotone" />
              {isFa
                ? `مرحله ۳: رابطین پروژه (${contacts.length} نفر)`
                : `Step 3: Customer Contact Person(s) (${contacts.length})`}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {isFa
                ? "اطلاعات نفر یا نفرات رابط کارفرما در این پروژه را بررسی یا فرد جدید اضافه کنید."
                : "Review the extracted customer contact(s) for this project, or add additional contacts."}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addContact}
            className="h-8 rounded-lg text-xs gap-1.5"
          >
            <Plus className="size-3.5" />
            <span>{isFa ? "افزودن رابط جدید" : "Add Contact"}</span>
          </Button>
        </div>

        <div className="space-y-3">
          {contacts.map((person, idx) => (
            <div key={idx} className="rounded-2xl border border-border/80 bg-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/50">
                <div className="flex items-center gap-2">
                  <div className="size-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[11px] font-bold">
                    {idx + 1}
                  </div>
                  <span className="font-semibold text-foreground">
                    {person.first_name || person.last_name
                      ? `${person.title || ""} ${person.first_name || ""} ${person.last_name || ""}`.trim()
                      : isFa
                        ? `رابط شماره ${idx + 1}`
                        : `Contact Person ${idx + 1}`}
                  </span>
                  {idx === 0 && <SourceBadge source={sources.contact} reference={references.contact} evidence={evidence.contact} rawFiles={rawFiles} isFa={isFa} />}
                </div>
                {contacts.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeContact(idx)}
                    className="h-7 px-2 text-destructive hover:text-destructive hover:bg-destructive/10 gap-1 text-[11px]"
                  >
                    <Trash className="size-3.5" />
                    <span>{isFa ? "حذف" : "Remove"}</span>
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-12 gap-3">
                <div className="col-span-1 sm:col-span-2">
                  <FieldLabel label={isFa ? "عنوان" : "Mr/Ms"} isFa={isFa} />
                  <Combobox
                    options={TITLE_OPTIONS}
                    value={person.title || "Mr."}
                    onChange={(v) => updateContactAt(idx, { title: v || "Mr." })}
                    allowClear={false}
                  />
                </div>
                <div className="col-span-1 sm:col-span-3">
                  <FieldLabel label={isFa ? "نام" : "First Name"} isFa={isFa} />
                  <Input
                    value={person.first_name || ""}
                    onChange={(e) => updateContactAt(idx, { first_name: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <FieldLabel label={isFa ? "نام خانوادگی" : "Last Name"} isFa={isFa} />
                  <Input
                    value={person.last_name || ""}
                    onChange={(e) => updateContactAt(idx, { last_name: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="col-span-2 sm:col-span-4">
                  <FieldLabel label={isFa ? "سمت" : "Position"} isFa={isFa} />
                  <Input
                    value={person.position || ""}
                    onChange={(e) => updateContactAt(idx, { position: e.target.value })}
                    placeholder="Procurement Specialist"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-12 gap-3">
                <div className="col-span-2 sm:col-span-3">
                  <FieldLabel label={isFa ? "واحد" : "Discipline"} isFa={isFa} />
                  <Combobox
                    options={DISCIPLINE_OPTIONS}
                    value={person.discipline || "Procurement Department"}
                    onChange={(v) => updateContactAt(idx, { discipline: v })}
                    creatable
                    showSearch
                  />
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <FieldLabel label={isFa ? "موبایل" : "Mobile"} isFa={isFa} />
                  <Input
                    dir="ltr"
                    value={`${person.mobile_prefix || ""}${person.mobile_number ? ` ${person.mobile_number}` : ""}`.trim()}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\s+/g, " ").trim();
                      const [pre, ...rest] = raw.split(" ");
                      updateContactAt(idx, {
                        mobile_prefix: pre || "",
                        mobile_number: rest.join(" "),
                      });
                    }}
                    placeholder="0912 3456789"
                    className="h-9 text-xs tabular-nums"
                  />
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <FieldLabel label={isFa ? "تلفن" : "Phone"} isFa={isFa} />
                  <div className="relative">
                    <Phone className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      format="phone"
                      dir="ltr"
                      value={person.phone_number || ""}
                      onChange={(e) => updateContactAt(idx, { phone_number: e.target.value })}
                      className="h-9 text-xs ps-8 tabular-nums"
                    />
                  </div>
                </div>
                <div className="col-span-1 sm:col-span-1">
                  <FieldLabel label={isFa ? "داخلی" : "Ext."} isFa={isFa} />
                  <Input
                    format="extension"
                    dir="ltr"
                    value={person.ext || ""}
                    onChange={(e) => updateContactAt(idx, { ext: e.target.value })}
                    className="h-9 text-xs tabular-nums"
                  />
                </div>
                <div className="col-span-1 sm:col-span-4">
                  <FieldLabel label={isFa ? "ایمیل سازمانی" : "Company Email"} required={idx === 0} isFa={isFa} />
                  <div className="relative">
                    <EnvelopeSimple className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      format="email"
                      dir="ltr"
                      type="email"
                      value={person.email || ""}
                      onChange={(e) => updateContactAt(idx, { email: e.target.value })}
                      placeholder="name@company.com"
                      className="h-9 text-xs ps-8"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Shared Office Address */}
        <div className="rounded-2xl border border-border/80 bg-card p-4">
          <FieldLabel
            label={isFa ? "آدرس دفتر مرکزی کارفرما" : "Customer Office Address"}
            source={sources.office_address}
            reference={references.office_address}
            evidence={evidence.office_address}
            rawFiles={rawFiles}
            isFa={isFa}
          />
          <Input
            value={value.contact?.office_address || ""}
            onChange={(e) =>
              onChange({
                ...value,
                contact: { ...(value.contact || {}), office_address: e.target.value },
              })
            }
            placeholder={isFa ? "آدرس کامل دفتر مرکزی کارفرما..." : "Full customer head office address..."}
            className="h-9 text-xs"
          />
        </div>
      </div>
    );
  }

  // SLIDE 3: Stakeholders (4 clean logo cards)
  return (
    <div className="space-y-4 text-xs animate-in fade-in duration-150">
      <div>
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Buildings className="size-4 text-primary" weight="duotone" />
          {isFa ? "مرحله ۴: ذی‌نفعان و مشاورین پروژه" : "Step 4: Project Stakeholders"}
        </h3>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          {isFa
            ? "کارفرما، بهره‌بردار و مشاورین پروژه را بررسی کنید. در صورت نداشتن مشاور می‌توانید تیک آن را خاموش بگذارید."
            : "Confirm the customer, end user, and optional consultants linked with CRM logos."}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <StakeholderCard
          title={isFa ? "کارفرما (Customer)" : "Customer"}
          icon={<Buildings className="size-4" weight="duotone" />}
          name={value.customer || ""}
          meta={stakeholders.customer}
          onNameChange={(v) => update({ customer: v })}
          options={crmOptions}
          source={sources.customer}
          isFa={isFa}
        />
        <StakeholderCard
          title={isFa ? "بهره‌بردار (End User)" : "End User"}
          icon={<Factory className="size-4" weight="duotone" />}
          name={value.end_user || ""}
          meta={stakeholders.end_user}
          onNameChange={(v) => update({ end_user: v })}
          options={crmOptions}
          source={sources.end_user}
          isFa={isFa}
        />
        <StakeholderCard
          title={isFa ? "مشاور مهندسی" : "Engineering Consultant"}
          icon={<HardHat className="size-4" weight="duotone" />}
          name={value.engineering_consultant || ""}
          meta={stakeholders.engineering_consultant}
          optional
          enabled={Boolean(value.has_engineering_consultant ?? value.engineering_consultant)}
          onToggle={(checked) => update({ has_engineering_consultant: checked })}
          onNameChange={(v) => update({ engineering_consultant: v })}
          options={crmOptions}
          source={sources.engineering_consultant}
          isFa={isFa}
        />
        <StakeholderCard
          title={isFa ? "مشاور مدیریت (MC)" : "Management Consultant (MC)"}
          icon={<CheckCircle className="size-4" weight="duotone" />}
          name={value.management_consultant || ""}
          meta={stakeholders.management_consultant}
          optional
          enabled={Boolean(value.has_management_consultant ?? value.management_consultant)}
          onToggle={(checked) => update({ has_management_consultant: checked })}
          onNameChange={(v) => update({ management_consultant: v })}
          options={crmOptions}
          source={sources.management_consultant}
          isFa={isFa}
        />
      </div>
    </div>
  );
}
