// src/modules/projects/components/simplified/ProjectCreateWizard.tsx
"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useLocale } from "next-intl";
import { motion, AnimatePresence } from "motion/react";
import { CaretRight as ChevronRight, CaretLeft as ChevronLeft, Check, SpinnerGap as Loader2, FolderPlus, CalendarBlank as Calendar, FileText, ShieldCheck, MagnifyingGlass as Search, UserCheck, Plus, X, CloudArrowUp as UploadCloud, Paperclip, PaperPlaneTilt, DownloadSimple as Download, WarningCircle as AlertCircle, Clock, Stack as Layers, Buildings as Building2, CheckCircle as CheckCircle2, BookOpen, Package, CreditCard } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker, getJalaliDate } from "@/components/ui/date-picker";
import { Combobox, ComboboxOption } from "@/components/ui/combobox";
import { BidiText } from "@/components/ui/bidi-text";
import { cn } from "@/lib/utils";
import { formatPersonName, formatRoleName } from "@/lib/person-names";
import { filterActivePersonnel } from "@/lib/active-personnel";
import { toast } from "sonner";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import type { User } from "@/types/auth";
import {
  SimplifiedProject,
  SimplifiedProjectCreate,
  ProjectCategory,
  PROJECT_CATEGORIES,
  PROJECT_STAGE_OPTIONS,
  PROJECT_SPECIAL_TRACK_OPTIONS,
  PROJECT_TYPE_OPTIONS,
  ProjectDocument,
  ProjectSchedulePhase,
  SparePartsScope,
  PaymentTerms,
} from "../../types/simplified-projects.types";
import { simplifiedProjectsService } from "../../services/simplified-projects.service";
import {
  getNextEspNumber,
  getServicesForCategory,
  CATEGORY_TO_EQUIPMENT,
} from "../../data/equipment-services";
import { ProjectCategoryBadge } from "./ProjectCategoryBadge";
import { IncotermsGuideDialog } from "./IncotermsGuideDialog";
import { INCOTERMS_2020_RULES } from "../../data/incoterms-2020";
import { customersService } from "@/modules/customers/services/customers.service";
import { useSyncedHoldings } from "@/modules/customers/hooks/useSyncedHoldings";
import { AddCustomerModal } from "@/modules/customers/components/AddCustomerModal";
import type { Customer } from "@/modules/customers/types/customers.types";
import {
  getAttachmentIcon,
  readAttachmentFile,
  downloadAttachment,
} from "@/modules/tasks/components/TaskAttachmentList";

interface ProjectCreateWizardProps {
  currentUser: User;
  onProjectCreated: (project: SimplifiedProject) => void;
  onCancel: () => void;
}

interface PersonnelItem {
  id: string;
  name: string;
  email: string;
  jobTitle?: string;
  role?: string;
  department?: string;
  manager?: string;
  company?: string;
  avatarColor?: string;
}

const LEADERSHIP_PATTERN =
  /\b(head|supervisor|lead|manager|director|chief|vp|superadmin|admin)\b|(سرپرست|رئیس|رییس|مدیر|هد|لید|مسئول)/i;

const PLANNING_CONTROL_PATTERN =
  /\b(planning|project\s*control|planner|scheduler|ppc|control)\b|(برنامه‌?\s*ریزی|کنترل\s*پروژه|زمان‌?\s*بندی)/i;

function normalizePersonKey(val?: string): string {
  return (val || "")
    .toLowerCase()
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const DEFAULT_CLIENT_OPTIONS: ComboboxOption[] = [
  { value: "شرکت صنایع پتروشیمی خلیج فارس", label: "شرکت صنایع پتروشیمی خلیج فارس" },
  { value: "شرکت پتروشیمی نوری", label: "شرکت پتروشیمی نوری" },
  { value: "شرکت نفت و گاز پارس (POGDC)", label: "شرکت نفت و گاز پارس (POGDC)" },
  { value: "شرکت پالایش نفت اصفهان", label: "شرکت پالایش نفت اصفهان" },
  { value: "شرکت پالایش نفت بندرعباس", label: "شرکت پالایش نفت بندرعباس" },
  { value: "شرکت مهندسی و ساخت توربین مپنا (توگا)", label: "شرکت مهندسی و ساخت توربین مپنا (توگا)" },
  { value: "شرکت پتروشیمی بوعلی سینا", label: "شرکت پتروشیمی بوعلی سینا" },
  { value: "شرکت پتروشیمی پارس", label: "شرکت پتروشیمی پارس" },
  { value: "شرکت ملی نفت ایران (NIOC)", label: "شرکت ملی نفت ایران (NIOC)" },
];

const DEFAULT_SCHEDULE_PHASES: { id: string; title: string; titleEn: string; defaultDays: number }[] = [
  { id: "ph1", title: "نقشه‌های ارسالی جهت تایید (Drawing for approval)", titleEn: "Drawing for approval", defaultDays: 7 },
  { id: "ph2", title: "تاییدیه نقشه توسط کارفرما (Customer approval of drawing)", titleEn: "Customer approval of drawing", defaultDays: 7 },
  { id: "ph3", title: "تامین و ساخت (Procurement & Fabrication)", titleEn: "Procurement & Fabrication", defaultDays: 28 },
  { id: "ph4", title: "بسته‌بندی و بارگیری (Packing & Loading)", titleEn: "Packing & Loading", defaultDays: 1 },
];

type ClientCategoryKey =
  | "holdings"
  | "industry"
  | "end_user"
  | "contractor"
  | "manufacturer"
  | "consultant";

const CLIENT_CATEGORY_DEFS: Array<{ key: ClientCategoryKey; en: string; fa: string }> = [
  { key: "holdings", en: "Holdings", fa: "هلدینگ‌ها" },
  { key: "industry", en: "Industry", fa: "صنعت" },
  { key: "end_user", en: "End User", fa: "کارفرمای نهایی" },
  { key: "contractor", en: "Contractor", fa: "پیمانکار" },
  { key: "manufacturer", en: "Manufacturer", fa: "سازنده" },
  { key: "consultant", en: "Consultant", fa: "مشاور" },
];

interface CategorizedCustomerOption extends ComboboxOption {
  categoryKeys: ClientCategoryKey[];
}

/** Exact mirror of CustomersDataTable `getCustomerCategoryKeys` scoped to the 6 Client categories */
function classifyCustomerCategories(industry?: string | null, tags?: string[] | null): ClientCategoryKey[] {
  const ind = String(industry || "").toLowerCase();
  const tagList = (tags || []).map((t) => String(t).toLowerCase());
  const blob = `${ind} ${tagList.join(" ")}`;
  const matched: ClientCategoryKey[] = [];
  if (["petrochemical", "gas refinery", "oil refinery", "condensate refinery", "power plant", "end user", "end_user"].some((k) => blob.includes(k))) {
    matched.push("end_user");
  }
  if (["contracting", "epc", "contractor"].some((k) => blob.includes(k))) {
    matched.push("contractor");
  }
  if (["manufacture", "manufacturer"].some((k) => blob.includes(k))) {
    matched.push("manufacturer");
  }
  if (["consultant", "engineering", "inspection"].some((k) => blob.includes(k))) {
    matched.push("consultant");
  }
  if (["industry", "cement", "lime", "water treatment", "municipal sewage"].some((k) => blob.includes(k))) {
    matched.push("industry");
  }
  if (matched.length === 0) {
    matched.push("industry");
  }
  return matched;
}

// Module-level caches for instant load on re-entry to Create New Project
let cachedPersonnel: PersonnelItem[] | null = null;
let cachedCustomers: CategorizedCustomerOption[] | null = null;
let inflightPersonnelReq: Promise<PersonnelItem[]> | null = null;
let inflightCustomersReq: Promise<CategorizedCustomerOption[]> | null = null;

async function fetchPersonnelCached(): Promise<PersonnelItem[]> {
  if (cachedPersonnel) return cachedPersonnel;
  if (inflightPersonnelReq) return inflightPersonnelReq;
  inflightPersonnelReq = fetch("/api/admin/users")
    .then(async (res) => {
      if (!res.ok) return [];
      const json = await res.json();
      const items: any[] = Array.isArray(json) ? json : (json.data || json.users || []);
      const mapped = filterActivePersonnel(items).map((u) => ({
        id: u.id,
        name: u.fullNameFa || u.name || u.fullName || u.email?.split("@")[0] || "کاربر",
        email: u.email || "",
        jobTitle: u.jobTitle || u.role || "کارشناس",
        role: u.role,
        department: u.department || "",
        manager: u.manager || u.directManager || "",
        company: u.company || (u.companyId === "nano" ? "نانو پالایش سرام" : "یورو اسلات پارس"),
        avatarColor: u.avatarColor || "#0284c7",
      }));
      if (mapped.length > 0) cachedPersonnel = mapped;
      return mapped;
    })
    .catch(() => [])
    .finally(() => {
      inflightPersonnelReq = null;
    });
  return inflightPersonnelReq;
}

async function fetchCustomersCached(): Promise<CategorizedCustomerOption[]> {
  if (cachedCustomers) return cachedCustomers;
  if (inflightCustomersReq) return inflightCustomersReq;
  inflightCustomersReq = customersService
    .getCustomers({ limit: 5000 })
    .then((res) => {
      const items = Array.isArray(res?.items) ? res.items : [];
      if (!items.length) {
        return DEFAULT_CLIENT_OPTIONS.map((d) => ({ ...d, categoryKeys: ["end_user"] as ClientCategoryKey[] }));
      }
      const seen = new Set<string>();
      const mapped: CategorizedCustomerOption[] = [];
      for (const c of items) {
        let val = String(c.persian_title_fa || c.company_name_en || "").trim();
        if (!val) continue;
        if (seen.has(val)) {
          const extra = c.company_name_en && c.company_name_en !== val ? c.company_name_en : c.city;
          val = extra ? `${val} (${extra})` : `${val} - ${c.id}`;
        }
        if (seen.has(val)) continue;
        seen.add(val);
        const categoryKeys = classifyCustomerCategories(c.industry, c.tags);
        const hintParts = [c.industry, c.city].filter(Boolean);
        mapped.push({
          value: val,
          label: val,
          hint: hintParts.length > 0 ? hintParts.join(" - ") : undefined,
          searchTerms: [
            c.persian_title_fa || "",
            c.company_name_en || "",
            c.company_abbrv || "",
            c.industry || "",
            c.city || "",
            ...(c.tags || []),
          ].filter(Boolean),
          categoryKeys,
        });
      }
      if (mapped.length > 0) cachedCustomers = mapped;
      return mapped.length > 0
        ? mapped
        : DEFAULT_CLIENT_OPTIONS.map((d) => ({ ...d, categoryKeys: ["end_user"] as ClientCategoryKey[] }));
    })
    .catch(() =>
      customersService
        .getCustomerOptions(undefined, 5000)
        .then((opts) => {
          if (!opts.length) {
            return DEFAULT_CLIENT_OPTIONS.map((d) => ({ ...d, categoryKeys: ["end_user"] as ClientCategoryKey[] }));
          }
          const seen = new Set<string>();
          const mapped: CategorizedCustomerOption[] = [];
          for (const c of opts) {
            let val = (c.value || c.label || "").trim();
            if (!val) continue;
            if (seen.has(val)) {
              const extra = c.company_name_en && c.company_name_en !== val ? c.company_name_en : c.city;
              val = extra ? `${val} (${extra})` : `${val} - ${c.id}`;
            }
            if (seen.has(val)) continue;
            seen.add(val);
            const categoryKeys = classifyCustomerCategories(c.industry, c.is_petrochemical ? ["petrochemical"] : []);
            const petroHint = c.holding_name_fa
              ? `هلدینگ ${c.holding_name_fa}`
              : c.is_petrochemical
                ? "صنایع پتروشیمی"
                : undefined;
            mapped.push({
              value: val,
              label: val,
              hint: petroHint || (c.industry ? `${c.industry}${c.city ? ` - ${c.city}` : ""}` : c.city || undefined),
              searchTerms: [c.label || "", c.company_name_en || "", c.industry || "", c.city || ""].filter(Boolean),
              categoryKeys,
            });
          }
          if (mapped.length > 0) cachedCustomers = mapped;
          return mapped;
        })
        .catch(() => DEFAULT_CLIENT_OPTIONS.map((d) => ({ ...d, categoryKeys: ["end_user"] as ClientCategoryKey[] })))
    )
    .finally(() => {
      inflightCustomersReq = null;
    });
  return inflightCustomersReq;
}

export function ProjectCreateWizard({
  currentUser,
  onProjectCreated,
  onCancel,
}: ProjectCreateWizardProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Customer options loading & modal (seeded from cache or defaults for zero wait)
  const { holdings } = useSyncedHoldings();
  const [customerOptions, setCustomerOptions] = useState<CategorizedCustomerOption[]>(
    () =>
      cachedCustomers ||
      DEFAULT_CLIENT_OPTIONS.map((d) => ({ ...d, categoryKeys: ["end_user"] as ClientCategoryKey[] }))
  );
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(!cachedCustomers);
  const [isAddCustomerModalOpen, setIsAddCustomerModalOpen] = useState(false);

  const allCategorizedClients = useMemo<CategorizedCustomerOption[]>(() => {
    const holdingOpts: CategorizedCustomerOption[] = (holdings || []).map((h) => {
      const label = (isRtl ? h.nameFa || h.nameEn : h.nameEn || h.nameFa).trim();
      return {
        value: label,
        label,
        hint: isRtl ? h.nameEn : h.nameFa,
        searchTerms: [h.nameFa || "", h.nameEn || ""].filter(Boolean),
        categoryKeys: ["holdings"],
      };
    });
    return [...holdingOpts, ...customerOptions];
  }, [holdings, customerOptions, isRtl]);

  const groupedClientOptions = useMemo<ComboboxOption[]>(() => {
    const labelMap = new Map(
      CLIENT_CATEGORY_DEFS.map((d) => [d.key, isRtl ? d.fa : d.en])
    );

    const out: ComboboxOption[] = [];
    const seenInGroup = new Set<string>();
    for (const def of CLIENT_CATEGORY_DEFS) {
      const groupName = labelMap.get(def.key) || def.en;
      for (const item of allCategorizedClients) {
        if (!item.categoryKeys.includes(def.key)) continue;
        const dedupKey = `${def.key}::${item.value}`;
        if (seenInGroup.has(dedupKey)) continue;
        seenInGroup.add(dedupKey);
        out.push({
          value: item.value,
          label: item.label,
          hint: item.hint,
          searchTerms: item.searchTerms,
          group: groupName,
        });
      }
    }
    return out;
  }, [allCategorizedClients, isRtl]);

  // Personnel loading
  const [personnelList, setPersonnelList] = useState<PersonnelItem[]>(() => cachedPersonnel || []);
  const [isLoadingPersonnel, setIsLoadingPersonnel] = useState(!cachedPersonnel);

  // Step 1: Base Details
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ProjectCategory>("COLUMN INT.");
  const [client, setClient] = useState("شرکت صنایع پتروشیمی خلیج فارس");
  const [endUser, setEndUser] = useState("");
  const [contractNo, setContractNo] = useState("");
  const [quotationNo, setQuotationNo] = useState("");
  const [espNumber, setEspNumber] = useState(() =>
    getNextEspNumber(
      (simplifiedProjectsService.getCachedProjects() || []).map((p) => p.espNumber)
    )
  );
  const espNumberTouchedRef = useRef(false);
  const [service, setService] = useState("");
  const [managerId, setManagerId] = useState(currentUser.id);
  const [managerName, setManagerName] = useState(
    currentUser.fullNameFa || currentUser.fullName || currentUser.name || (isRtl ? "سعید جلیلی" : "Saeed Jalili")
  );
  const [planningCoordinatorId, setPlanningCoordinatorId] = useState("");
  const [planningCoordinatorName, setPlanningCoordinatorName] = useState("");
  const [clientCoordinatorName, setClientCoordinatorName] = useState("");
  const [clientCoordinatorPhone, setClientCoordinatorPhone] = useState("");
  const [clientCoordinatorEmail, setClientCoordinatorEmail] = useState("");
  const [projectTypes, setProjectTypes] = useState<string[]>(["مهندسی", "ساخت"]);
  const [company, setCompany] = useState("یورو اسلات پارس");
  const [description, setDescription] = useState("");
  const [createTelegramGroup, setCreateTelegramGroup] = useState(true);
  const [telegramMembersRaw, setTelegramMembersRaw] = useState("");
  const [isProvisioningTg, setIsProvisioningTg] = useState(false);
  const [tgCreatedResult, setTgCreatedResult] = useState<{
    ok: boolean;
    groupId?: number | null;
    topicId?: number | null;
    inviteLink?: string;
    added?: string[];
    skipped?: string[];
    error?: string;
  } | null>(null);

  const handleProvisionTelegramNow = async () => {
    if (!espNumber.trim() || !name.trim()) {
      toast.error(
        isRtl
          ? "ابتدا نام پروژه و شماره ESP را وارد کنید."
          : "Enter project name and ESP number first."
      );
      return;
    }
    const members = telegramMembersRaw
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setIsProvisioningTg(true);
    setTgCreatedResult(null);
    try {
      const res = await fetchWithTimeout("/api/admin/telegram-bot/routes/provision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: espNumber.trim(),
          esp_number: espNumber.trim(),
          project_name: name.trim(),
          members,
        }),
      }, 60000);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        const errText =
          data?.error ||
          data?.detail ||
          (isRtl ? "ساخت گروه تلگرام ناموفق بود." : "Failed to create Telegram group.");
        setTgCreatedResult({ ok: false, error: String(errText) });
        toast.error(String(errText));
        return;
      }
      const route = data.route || {};
      setTgCreatedResult({
        ok: true,
        groupId: route.project_group_id,
        topicId: route.eng_hub_topic_id,
        inviteLink: route.invite_link || "",
        added: Array.isArray(route.added_members) ? route.added_members : [],
        skipped: Array.isArray(route.skipped_members) ? route.skipped_members : [],
      });
      toast.success(
        isRtl
          ? "گروه تلگرام و تاپیک ENG با موفقیت ساخته شد!"
          : "Telegram group & ENG topic created!"
      );
    } catch {
      const msg = isRtl
        ? "عدم ارتباط با سرویس ربات تلگرام."
        : "Could not reach Telegram bot service.";
      setTgCreatedResult({ ok: false, error: msg });
      toast.error(msg);
    } finally {
      setIsProvisioningTg(false);
    }
  };

  // Step 2: Schedule & Contract Dates
  const [orderDateObj, setOrderDateObj] = useState<Date | undefined>(new Date());
  const [startDateObj, setStartDateObj] = useState<Date | undefined>(new Date());
  const [startDateStr, setStartDateStr] = useState<string>("");
  const [incoterms, setIncoterms] = useState("EX-Work");
  const [isIncotermsGuideOpen, setIsIncotermsGuideOpen] = useState(false);
  const [phases, setPhases] = useState<
    { id: string; title: string; titleEn: string; durationDays: number }[]
  >(DEFAULT_SCHEDULE_PHASES.map((p) => ({ ...p, durationDays: p.defaultDays })));

  // Step 3: Spare Parts & Payment Terms
  const [sparePartsScope, setSparePartsScope] = useState<SparePartsScope>({
    commissioning: false,
    twoYearsOperation: false,
    installation: false,
  });
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerms>({
    advancePayment: 50,
    engineeringApproval: 0,
    orderOfRawMaterial: 0,
    approvalOfRawMaterial: 0,
    afterInspectionAndPacking: 0,
    afterShipment: 50,
    approvalOfFinalBook: 0,
    ssic: 0,
  });
  const paymentTermsTotal = useMemo(
    () =>
      (paymentTerms.advancePayment || 0) +
      (paymentTerms.engineeringApproval || 0) +
      (paymentTerms.orderOfRawMaterial || 0) +
      (paymentTerms.approvalOfRawMaterial || 0) +
      (paymentTerms.afterInspectionAndPacking || 0) +
      (paymentTerms.afterShipment || 0) +
      (paymentTerms.approvalOfFinalBook || 0) +
      (paymentTerms.ssic || 0),
    [paymentTerms]
  );

  // Step 4: Documents
  const [docTitleInput, setDocTitleInput] = useState("");
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [isUploadingDocs, setIsUploadingDocs] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load personnel & customers in parallel with in-memory caching
  useEffect(() => {
    let isMounted = true;
    Promise.allSettled([
      fetchPersonnelCached(),
      fetchCustomersCached(),
      simplifiedProjectsService.getProjects(),
    ]).then(([personnelRes, customersRes, projectsRes]) => {
      if (!isMounted) return;
      if (personnelRes.status === "fulfilled" && personnelRes.value.length > 0) {
        setPersonnelList(personnelRes.value);
      }
      setIsLoadingPersonnel(false);

      if (customersRes.status === "fulfilled" && customersRes.value.length > 0) {
        setCustomerOptions(customersRes.value);
      }
      setIsLoadingCustomers(false);

      if (
        !espNumberTouchedRef.current &&
        projectsRes.status === "fulfilled" &&
        projectsRes.value.length > 0
      ) {
        setEspNumber(getNextEspNumber(projectsRes.value.map((p) => p.espNumber)));
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleNewCustomerAdded = (newCust: Customer) => {
    const custName = (newCust.persian_title_fa || newCust.company_name_en).trim();
    const petroHint = newCust.holding_name_fa ? `هلدینگ ${newCust.holding_name_fa}` : (newCust.is_petrochemical ? "صنایع پتروشیمی" : undefined);
    const newOpt: CategorizedCustomerOption = {
      value: custName,
      label: custName,
      hint: petroHint || (newCust.industry ? `${newCust.industry}${newCust.city ? ` - ${newCust.city}` : ""}` : newCust.city || undefined),
      categoryKeys: classifyCustomerCategories(newCust.industry, newCust.tags),
    };
    setCustomerOptions((prev) => {
      const updated = [newOpt, ...prev];
      cachedCustomers = updated;
      return updated;
    });
    setClient(custName);
    toast.success(
      isRtl ? `کارفرمای «${custName}» انتخاب شد.` : `Client "${custName}" selected.`
    );
  };

  // Compute Jalali start date on mount
  useEffect(() => {
    if (startDateObj) {
      const j = getJalaliDate(startDateObj);
      setStartDateStr(`${j.year}/${String(j.month).padStart(2, "0")}/${String(j.day).padStart(2, "0")}`);
    }
  }, [startDateObj]);

  // Compute Total Days from sum of phase durations
  const totalDays = useMemo(() => {
    return phases.reduce((acc, p) => acc + (Number(p.durationDays) || 0), 0);
  }, [phases]);

  const steps = [
    { n: 1, labelFa: "مشخصات پایه", labelEn: "Base Details", icon: FolderPlus },
    { n: 2, labelFa: "اسکجول و زمان‌بندی", labelEn: "Schedule", icon: Calendar },
    { n: 3, labelFa: "یدکی و پرداخت", labelEn: "Spare & Payment", icon: CreditCard },
    { n: 4, labelFa: "مستندات و فایل‌ها", labelEn: "Documents", icon: FileText },
    { n: 5, labelFa: "ریویو و تایید نهایی", labelEn: "Review & Approval", icon: ShieldCheck },
  ];

  const toggleProjectType = (typeId: string) => {
    setProjectTypes((prev) =>
      prev.includes(typeId) ? prev.filter((t) => t !== typeId) : [...prev, typeId]
    );
  };

  // Auto-calculated Delivery Date = Effective Date (startDateObj) + totalDays
  const deliveryDateObj = useMemo(() => {
    if (!startDateObj) return undefined;
    const d = new Date(startDateObj.getTime());
    d.setDate(d.getDate() + Math.max(0, totalDays));
    return d;
  }, [startDateObj, totalDays]);

  const deliveryDateStr = useMemo(() => {
    if (!deliveryDateObj) return "";
    if (isRtl) {
      const j = getJalaliDate(deliveryDateObj);
      return `${j.year}/${String(j.month).padStart(2, "0")}/${String(j.day).padStart(2, "0")}`;
    }
    return deliveryDateObj.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
    });
  }, [deliveryDateObj, isRtl]);

  const handlePhaseDaysChange = (phaseId: string, days: number) => {
    setPhases((prev) =>
      prev.map((p) => (p.id === phaseId ? { ...p, durationDays: Math.max(0, days) } : p))
    );
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const title = docTitleInput.trim() || (isRtl ? "مستند فنی پروژه" : "Project Document");
    setIsUploadingDocs(true);
    const newDocs: ProjectDocument[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
          const item = await readAttachmentFile(file);
          newDocs.push({
            id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            title: files.length > 1 ? `${title} (${i + 1})` : title,
            fileName: item.name,
            fileSize: item.size,
            fileType: item.type,
            url: item.url,
            uploadedAt: new Date().toISOString(),
            uploadedBy: managerName,
          });
        } catch (err: any) {
          toast.error(err.message || `خطا در خواندن فایل ${file.name}`);
        }
      }

      if (newDocs.length > 0) {
        setDocuments((prev) => [...prev, ...newDocs]);
        setDocTitleInput("");
        toast.success(
          isRtl
            ? `${newDocs.length} مستند اضافه شد.`
            : `${newDocs.length} document(s) uploaded.`
        );
      }
    } finally {
      setIsUploadingDocs(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeDocument = (index: number) => {
    setDocuments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const canProceed = () => {
    if (step === 1) {
      return name.trim().length > 0 && espNumber.trim().length > 0 && client.trim().length > 0;
    }
    if (step === 2) {
      return totalDays > 0;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error(isRtl ? "نام پروژه الزامی است." : "Project name is required.");
      return;
    }
    if (!espNumber.trim()) {
      toast.error(isRtl ? "شماره ESP الزامی است." : "ESP Number is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const schedulePhases: ProjectSchedulePhase[] = phases.map((p) => ({
        id: p.id,
        title: p.title,
        titleEn: p.titleEn,
        durationDays: p.durationDays,
        progress: 0,
        status: "pending",
      }));

      const payload: SimplifiedProjectCreate = {
        name: name.trim(),
        category,
        client: client.trim(),
        endUser: endUser.trim() || undefined,
        contractNo: contractNo.trim() || undefined,
        quotationNo: quotationNo.trim() || undefined,
        incoterms: incoterms.trim() || undefined,
        espNumber: espNumber.trim(),
        service: service.trim() || (isRtl ? "سرویس استاندارد نفت و گاز" : "Standard Process Service"),
        managerId,
        managerName,
        planningCoordinatorId: planningCoordinatorId || undefined,
        planningCoordinatorName: planningCoordinatorName.trim() || undefined,
        clientCoordinatorName: clientCoordinatorName.trim() || undefined,
        clientCoordinatorPhone: clientCoordinatorPhone.trim() || undefined,
        clientCoordinatorEmail: clientCoordinatorEmail.trim() || undefined,
        projectTypes: projectTypes.length > 0 ? projectTypes : ["مهندسی", "ساخت"],
        documents,
        schedule: {
          totalDays,
          startDate: startDateStr,
          endDate: deliveryDateStr || undefined,
          phases: schedulePhases,
        },
        sparePartsScope,
        paymentTerms,
        company,
        description: description.trim(),
        status: "todo",
        createTelegramGroup: createTelegramGroup && !tgCreatedResult?.ok,
        telegramMembers: telegramMembersRaw
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter(Boolean),
      };

      const created = await simplifiedProjectsService.createProject(payload);
      toast.success(isRtl ? "پروژه با موفقیت ایجاد شد." : "Project created successfully.");
      onProjectCreated(created);
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ایجاد پروژه" : "Failed to create project"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const engineeringCoordinatorOptions: ComboboxOption[] = useMemo(() => {
    if (personnelList.length > 0) {
      const managerNamesSet = new Set(
        personnelList
          .map((p) => normalizePersonKey(p.manager))
          .filter(Boolean)
      );

      const eligible = personnelList.filter((p) => {
        const hay = `${p.role || ""} ${p.jobTitle || ""}`;
        const isLeader = LEADERSHIP_PATTERN.test(hay);
        const normName = normalizePersonKey(p.name);
        const hasSubordinates =
          normName.length > 0 &&
          Array.from(managerNamesSet).some(
            (m) => m === normName || m.includes(normName) || normName.includes(m)
          );
        return isLeader || hasSubordinates;
      });

      const list = eligible.length > 0 ? eligible : personnelList;
      const defaultDeptLabel = isRtl ? "سایر بخش‌ها" : "Other Departments";
      return [...list]
        .sort((a, b) => {
          const da = (a.department || defaultDeptLabel).trim();
          const db = (b.department || defaultDeptLabel).trim();
          if (da !== db) return da.localeCompare(db, isRtl ? "fa" : "en");
          return formatPersonName(a.name, locale).localeCompare(
            formatPersonName(b.name, locale),
            isRtl ? "fa" : "en"
          );
        })
        .map((p) => ({
          value: p.id,
          label: formatPersonName(p.name, locale),
          group: (p.department || "").trim() || defaultDeptLabel,
          hint: p.jobTitle ? formatRoleName(p.jobTitle, locale) : undefined,
          searchTerms: [p.name, p.email, p.jobTitle || "", p.department || "", formatPersonName(p.name, locale)],
        }));
    }
    return [
      {
        value: currentUser.id || "current-user",
        label: formatPersonName(managerName, locale),
        hint: currentUser.role ? formatRoleName(currentUser.role, locale) : undefined,
      },
    ];
  }, [personnelList, locale, currentUser.id, currentUser.role, managerName]);

  const planningCoordinatorOptions: ComboboxOption[] = useMemo(() => {
    if (personnelList.length === 0) return [];
    const matching = personnelList.filter((p) =>
      PLANNING_CONTROL_PATTERN.test(`${p.department || ""} ${p.jobTitle || ""}`)
    );
    const list = matching.length > 0 ? matching : personnelList;
    const defaultDeptLabel = isRtl ? "سایر بخش‌ها" : "Other Departments";
    return [...list]
      .sort((a, b) => {
        const da = (a.department || defaultDeptLabel).trim();
        const db = (b.department || defaultDeptLabel).trim();
        if (da !== db) return da.localeCompare(db, isRtl ? "fa" : "en");
        return formatPersonName(a.name, locale).localeCompare(
          formatPersonName(b.name, locale),
          isRtl ? "fa" : "en"
        );
      })
      .map((p) => ({
        value: p.id,
        label: formatPersonName(p.name, locale),
        group: (p.department || "").trim() || defaultDeptLabel,
        hint: p.jobTitle ? formatRoleName(p.jobTitle, locale) : p.department || undefined,
        searchTerms: [p.name, p.email, p.jobTitle || "", p.department || "", formatPersonName(p.name, locale)],
      }));
  }, [personnelList, locale]);

  const categoryOptions: ComboboxOption[] = useMemo(
    () =>
      isRtl
        ? [
            { value: "COLUMN INT.", label: "اینترنال‌های برج", hint: "سینی‌های تقطیر، غربالی، پکینگ‌های ساختاریافته" },
            { value: "SEPARATOR INT.", label: "اینترنال‌های تفکیک‌گر", hint: "سیستم‌های کوالسر، وین‌پک و جداسازها" },
            { value: "FILTRATION", label: "فیلتراسیون", hint: "المنت‌های اسلات‌دار، سبدهای صافی، بسترهای شنی" },
            { value: "REACTOR INT.", label: "اینترنال‌های راکتور", hint: "توزیع‌کننده‌ها و شبکه‌های نگهدارنده کاتالیست" },
            { value: "SPECIAL ITEMS", label: "اقلام و تجهیزات خاص", hint: "تجهیزات سفارشی مهندسی و آلیاژهای پیشرفته" },
            { value: "MISCELLANEOUS", label: "متفرقه", hint: "اسپول‌های پایپینگ و تجهیزات جانبی" },
            { value: "PROCESSING PKG.", label: "پکیج‌های فرآیندی", hint: "اسکیدها و پکیج‌های یکپارچه فرآیندی" },
          ]
        : [
            { value: "COLUMN INT.", label: "Column Internals", hint: "Distillation trays, structured packings & distributors" },
            { value: "SEPARATOR INT.", label: "Separator Internals", hint: "Coalescers, vane packs & separators" },
            { value: "FILTRATION", label: "Filtration", hint: "Wedge-wire elements, baskets & sand beds" },
            { value: "REACTOR INT.", label: "Reactor Internals", hint: "Catalyst support grids & distributors" },
            { value: "SPECIAL ITEMS", label: "Special Items", hint: "Custom-engineered equipment & alloys" },
            { value: "MISCELLANEOUS", label: "Miscellaneous", hint: "Piping spools & accessories" },
            { value: "PROCESSING PKG.", label: "Processing Packages", hint: "Integrated process skids & packages" },
          ],
    [isRtl]
  );

  const serviceOptions: ComboboxOption[] = useMemo(() => {
    const items = getServicesForCategory(category);
    return items.map((s) => ({ value: s, label: s }));
  }, [category]);

  const equipmentGroupLabel = CATEGORY_TO_EQUIPMENT[category];

  return (
    <div className="max-w-4xl mx-auto w-full pb-12">
      {/* ── Steps Indicator ── */}
      <div className="flex items-center justify-between gap-1 mb-8 max-w-3xl mx-auto">
        {steps.map((s, i) => {
          const Icon = s.icon;
          const isActive = step === s.n;
          const isDone = step > s.n;
          return (
            <React.Fragment key={s.n}>
              <div
                className="flex flex-col items-center gap-1.5 cursor-pointer"
                onClick={() => (isDone ? setStep(s.n) : null)}
              >
                <div
                  className={cn(
                    "size-10 sm:size-11 rounded-full border-2 flex items-center justify-center transition-all",
                    isDone
                      ? "bg-primary border-primary text-white shadow-xs"
                      : isActive
                      ? "bg-primary/10 border-primary text-primary ring-4 ring-primary/10"
                      : "bg-muted border-border text-muted-foreground"
                  )}
                >
                  {isDone ? <Check className="size-4 stroke-[3]" /> : <Icon className="size-4" />}
                </div>
                <span
                  className={cn(
                    "text-xs font-semibold whitespace-nowrap",
                    isActive ? "text-primary font-bold" : "text-muted-foreground"
                  )}
                >
                  {isRtl ? s.labelFa : s.labelEn}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div
                  className={cn(
                    "flex-1 h-0.5 mb-5 mx-2 transition-colors",
                    step > s.n ? "bg-primary" : "bg-border/60"
                  )}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* ── Wizard Body Container ── */}
      <div className="bg-card rounded-3xl border border-border/60 p-6 sm:p-8 shadow-xs">
        <AnimatePresence mode="wait">
          {/* ═════════ STEP 1: BASE DETAILS ═════════ */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-bold mb-1 text-foreground flex items-center gap-2">
                  <FolderPlus className="size-5 text-primary" />
                  <span>{isRtl ? "مرحله اول: مشخصات و اطلاعات پایه پروژه" : "Step 1: Project Information"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {isRtl
                    ? "نام پروژه، دسته‌بندی تجهیزات، کارفرما، شماره ESP، سرویس و مدیر پروژه را تعیین نمایید."
                    : "Enter project title, equipment category, client, ESP number, and PM."}
                </p>
              </div>

              {/* Project Name */}
              <div className="space-y-2">
                <label className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                  <span>{isRtl ? "نام پروژه *" : "Project Name *"}</span>
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    isRtl
                      ? "مثال: طراحی و ساخت اینترنال‌های برج تقطیر واحد الفین..."
                      : "e.g. Design and Fabrication of Olefin Distillation Column Internals..."
                  }
                  className="rounded-xl h-11 text-sm bg-background"
                  autoFocus
                />
              </div>

              {/* ESP Number & Equipment Category (50/50 aligned with Client / Operating Service row) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                    <span>{isRtl ? "شماره پروژه ESP *" : "ESP Number *"}</span>
                  </label>
                  <Input
                    dir="ltr"
                    value={espNumber}
                    onChange={(e) => {
                      espNumberTouchedRef.current = true;
                      setEspNumber(e.target.value);
                    }}
                    placeholder="ESP 1986"
                    className="rounded-xl h-11 text-sm bg-background font-mono uppercase text-start"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                      <span>{isRtl ? "دسته‌بندی تجهیزات *" : "Equipment Category *"}</span>
                    </label>
                    <ProjectCategoryBadge category={category} size="sm" />
                  </div>
                  <Combobox
                    options={categoryOptions}
                    value={category}
                    onChange={(val) => {
                      const nextCat = (val || "COLUMN INT.") as ProjectCategory;
                      setCategory(nextCat);
                      if (service) {
                        const nextServices = getServicesForCategory(nextCat);
                        if (!nextServices.includes(service)) {
                          setService("");
                        }
                      }
                    }}
                    placeholder={isRtl ? "انتخاب دسته‌بندی تجهیزات..." : "Select equipment category..."}
                    className="w-full h-11 rounded-xl text-sm bg-background"
                    allowClear={false}
                  />
                </div>
              </div>

              {/* Client & Operating Service */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                      <Building2 className="size-4 text-primary" />
                      <span>{isRtl ? "کارفرما (مشتری) *" : "Client *"}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsAddCustomerModalOpen(true)}
                      className="text-xs text-primary hover:underline font-medium flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="size-3" />
                      <span>{isRtl ? "افزودن کارفرمای جدید" : "Add Client"}</span>
                    </button>
                  </div>
                  <Combobox
                    options={groupedClientOptions.length > 0 ? groupedClientOptions : DEFAULT_CLIENT_OPTIONS}
                    value={client}
                    onChange={(val) => setClient(val || "")}
                    placeholder={
                      isLoadingCustomers
                        ? (isRtl ? "در حال دریافت کارفرمایان..." : "Loading clients...")
                        : (isRtl ? "انتخاب یا جستجوی کارفرما..." : "Select client...")
                    }
                    className="w-full h-11 rounded-xl text-sm bg-background"
                    allowClear={false}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold flex items-center justify-between gap-1.5">
                    <span>{isRtl ? "سرویس عملیاتی" : "Operating Service"}</span>
                    {equipmentGroupLabel && (
                      <span dir="ltr" className="text-[11px] font-mono text-muted-foreground">
                        {equipmentGroupLabel} ({serviceOptions.length})
                      </span>
                    )}
                  </label>
                  <Combobox
                    dir="ltr"
                    options={serviceOptions}
                    value={service}
                    onChange={(val) => setService(val || "")}
                    placeholder={
                      isRtl ? "انتخاب یا جستجوی سرویس..." : "Select or search operating service..."
                    }
                    searchPlaceholder={
                      isRtl ? "جستجو در سرویس‌ها..." : "Search operating services..."
                    }
                    className="w-full h-11 rounded-xl text-sm bg-background"
                    allowClear={true}
                    creatable={true}
                    showSearch={true}
                  />
                </div>
              </div>

              {/* Contract Information: End User, P/O or Contract No., Quotation No. */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                    <Building2 className="size-4 text-primary" />
                    <span>{isRtl ? "کارفرمای نهایی (End User)" : "End User"}</span>
                  </label>
                  <Combobox
                    options={groupedClientOptions.length > 0 ? groupedClientOptions : DEFAULT_CLIENT_OPTIONS}
                    value={endUser}
                    onChange={(val) => setEndUser(val || "")}
                    placeholder={isRtl ? "انتخاب کارفرمای نهایی..." : "Select end user..."}
                    className="w-full h-11 rounded-xl text-sm bg-background"
                    allowClear
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                    <span>{isRtl ? "شماره قرارداد / P/O" : "P/O or Contract No."}</span>
                  </label>
                  <Input
                    dir="auto"
                    value={contractNo}
                    onChange={(e) => setContractNo(e.target.value)}
                    placeholder={isRtl ? "مثال: گ ب 26-119/3683" : "e.g. گ ب 26-119/3683"}
                    className="rounded-xl h-11 text-sm bg-background text-start"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                    <span>{isRtl ? "شماره پیشنهاد (Quotation No.)" : "Quotation No."}</span>
                  </label>
                  <Input
                    dir="ltr"
                    value={quotationNo}
                    onChange={(e) => setQuotationNo(e.target.value)}
                    placeholder="EPS4050042C Rev. 1"
                    className="rounded-xl h-11 text-sm bg-background font-mono text-start"
                  />
                </div>
              </div>

              {/* Project Stages + Independent Track (R&D) */}
              <div className="p-4 rounded-2xl border border-border/60 bg-muted/20 space-y-3">
                <div className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Layers className="size-4 text-primary" />
                  <span>{isRtl ? "مراحل اجرایی پروژه" : "Project Stages"}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const stageIds = PROJECT_STAGE_OPTIONS.map((s) => s.id);
                    const allSelected = stageIds.every((id) => projectTypes.includes(id));
                    return (
                      <Button
                        type="button"
                        variant={allSelected ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setProjectTypes((prev) => {
                            const nonStages = prev.filter((id) => !stageIds.includes(id));
                            return allSelected ? nonStages : [...stageIds, ...nonStages];
                          });
                        }}
                        className={cn(
                          "h-9 px-3.5 rounded-xl text-xs font-bold gap-1.5 cursor-pointer select-none",
                          allSelected
                            ? "bg-primary text-white border-primary shadow-xs ring-1 ring-primary/30"
                            : "bg-background border-border/60 hover:bg-muted text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {allSelected && <Check className="size-3.5 stroke-[3]" />}
                        <span>{isRtl ? "همه" : "All"}</span>
                      </Button>
                    );
                  })()}
                  {PROJECT_STAGE_OPTIONS.map((t, idx) => {
                    const isSelected = projectTypes.includes(t.id);
                    return (
                      <Button
                        key={t.id}
                        type="button"
                        variant={isSelected ? "default" : "outline"}
                        size="sm"
                        onClick={() => toggleProjectType(t.id)}
                        className={cn(
                          "h-9 px-3.5 rounded-xl text-xs font-bold gap-1.5 cursor-pointer select-none",
                          isSelected
                            ? "bg-primary text-white border-primary shadow-xs ring-1 ring-primary/30"
                            : "bg-background border-border/60 hover:bg-muted text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {isSelected ? (
                          <Check className="size-3.5 stroke-[3]" />
                        ) : (
                          <span className="text-[11px] opacity-60 fa-num">{idx + 1}.</span>
                        )}
                        <span>{isRtl ? t.labelFa : t.labelEn}</span>
                      </Button>
                    );
                  })}
                </div>

                {/* Independent Track (R&D) */}
                <div className="pt-2.5 flex flex-wrap items-center gap-2 border-t border-dashed border-border/50">
                  <span className="text-xs text-muted-foreground">
                    {isRtl ? "دسته‌بندی مستقل:" : "Independent Track:"}
                  </span>
                  {PROJECT_SPECIAL_TRACK_OPTIONS.map((t) => {
                    const isSelected = projectTypes.includes(t.id);
                    return (
                      <Button
                        key={t.id}
                        type="button"
                        variant={isSelected ? "default" : "outline"}
                        size="sm"
                        onClick={() => toggleProjectType(t.id)}
                        className={cn(
                          "h-8 px-3 rounded-xl text-xs font-bold gap-1.5 cursor-pointer select-none",
                          isSelected
                            ? "bg-violet-600 hover:bg-violet-700 text-white border-violet-600 shadow-xs"
                            : "bg-violet-500/5 border-violet-500/30 hover:bg-violet-500/10 text-violet-700 dark:text-violet-300"
                        )}
                      >
                        {isSelected && <Check className="size-3.5 stroke-[3]" />}
                        <span>{isRtl ? t.labelFa : t.labelEn}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Project Coordinators (Engineering & Planning & Project Control) */}
              <div className="p-4 rounded-2xl border border-border/60 bg-muted/20 space-y-3">
                <div className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <UserCheck className="size-4 text-primary" />
                  <span>{isRtl ? "هماهنگ‌کننده‌های پروژه" : "Project Coordinators"}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground block">
                      {isRtl ? "هماهنگ‌کننده مهندسی" : "Engineering Coordinator"}
                    </label>
                    <Combobox
                      options={engineeringCoordinatorOptions}
                      value={managerId || (currentUser.id || "current-user")}
                      onChange={(val) => {
                        if (!val) return;
                        setManagerId(val);
                        const found = personnelList.find((p) => p.id === val);
                        if (found) setManagerName(found.name);
                      }}
                      placeholder={
                        isLoadingPersonnel && personnelList.length === 0
                          ? (isRtl ? "در حال دریافت لیست..." : "Loading coordinators...")
                          : (isRtl ? "انتخاب هماهنگ‌کننده مهندسی..." : "Select engineering coordinator...")
                      }
                      searchPlaceholder={isRtl ? "جستجوی هماهنگ‌کننده مهندسی..." : "Search engineering coordinator..."}
                      className="w-full h-10 rounded-xl text-sm bg-background"
                      allowClear={false}
                      searchThreshold={5}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground block">
                      {isRtl
                        ? "هماهنگ‌کننده برنامه‌ریزی و کنترل پروژه"
                        : "Planning & Project Control Coordinator"}
                    </label>
                    <Combobox
                      options={planningCoordinatorOptions}
                      value={planningCoordinatorId}
                      onChange={(val) => {
                        setPlanningCoordinatorId(val || "");
                        const found = personnelList.find((p) => p.id === val);
                        setPlanningCoordinatorName(found ? found.name : "");
                      }}
                      placeholder={
                        isLoadingPersonnel && personnelList.length === 0
                          ? (isRtl ? "در حال دریافت لیست..." : "Loading coordinators...")
                          : (isRtl ? "انتخاب نفر کنترل پروژه..." : "Select planning coordinator...")
                      }
                      searchPlaceholder={isRtl ? "جستجوی کنترل پروژه..." : "Search planning coordinator..."}
                      className="w-full h-10 rounded-xl text-sm bg-background"
                      allowClear={true}
                      searchThreshold={5}
                    />
                  </div>
                </div>
              </div>

              {/* Client Coordinator (Name, Phone, Email) */}
              <div className="p-4 rounded-2xl border border-border/60 bg-muted/20 space-y-3">
                <div className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Building2 className="size-4 text-primary" />
                  <span>{isRtl ? "هماهنگ‌کننده کارفرما" : "Client Coordinator"}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground block">
                      {isRtl ? "نام و نام خانوادگی" : "Full Name"}
                    </label>
                    <Input
                      value={clientCoordinatorName}
                      onChange={(e) => setClientCoordinatorName(e.target.value)}
                      placeholder={isRtl ? "مثال: خانم/آقای ..." : "e.g. John Doe"}
                      className="rounded-xl h-10 text-sm bg-background"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground block">
                      {isRtl ? "شماره تماس" : "Phone Number"}
                    </label>
                    <Input
                      dir="ltr"
                      type="tel"
                      value={clientCoordinatorPhone}
                      onChange={(e) => setClientCoordinatorPhone(e.target.value)}
                      placeholder="+98 912 000 0000"
                      className="rounded-xl h-10 text-sm bg-background font-mono text-start"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground block">
                      {isRtl ? "ایمیل" : "Email"}
                    </label>
                    <Input
                      dir="ltr"
                      type="email"
                      value={clientCoordinatorEmail}
                      onChange={(e) => setClientCoordinatorEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="rounded-xl h-10 text-sm bg-background font-mono text-start"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ═════════ STEP 2: SCHEDULE & PHASES ═════════ */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-bold mb-1 text-foreground flex items-center gap-2">
                  <Calendar className="size-5 text-primary" />
                  <span>{isRtl ? "مرحله دوم: برنامه‌ریزی (Planning)" : "Step 2: Planning"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {isRtl
                    ? "مدت زمان کل پروژه و هر یک از ۴ بخش برنامه‌ریزی را وارد نمایید."
                    : "Specify total duration and breakdown across the 4 planning items."}
                </p>
              </div>

              {/* Total Duration Banner */}
              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 flex items-center gap-3">
                <div className="size-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Clock className="size-5" />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">{isRtl ? "مدت زمان کل (Total Duration):" : "Total Duration:"}</span>
                  <p className="text-xl font-extrabold text-primary fa-num">
                    {Math.round(totalDays / 7)} {isRtl ? "هفته" : "weeks"}{" "}
                    <span className="text-xs font-semibold text-muted-foreground">
                      ({totalDays} {isRtl ? "روز" : "days"})
                    </span>
                  </p>
                </div>
              </div>

              {/* Contract Date & Effectiveness Card */}
              <div className="p-4 rounded-2xl border border-border/60 bg-muted/20 space-y-3">
                <div className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Calendar className="size-4 text-primary" />
                  <span>{isRtl ? "تاریخ قرارداد و تنفیذ" : "Contract Date & Effectiveness"}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div className="space-y-1.5">
                    <span className="text-xs text-muted-foreground block">
                      {isRtl ? "تاریخ سفارش (Order Date):" : "Order Date:"}
                    </span>
                    <DatePicker
                      value={orderDateObj}
                      onChange={setOrderDateObj}
                      isJalali={isRtl}
                      className="h-10 rounded-xl text-xs sm:text-sm w-full"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-xs text-muted-foreground block">
                      {isRtl ? "تاریخ تنفیذ / شروع (Effective Date):" : "Effective Date:"}
                    </span>
                    <DatePicker
                      value={startDateObj}
                      onChange={(d) => {
                        setStartDateObj(d);
                        if (d) {
                          const j = getJalaliDate(d);
                          setStartDateStr(`${j.year}/${String(j.month).padStart(2, "0")}/${String(j.day).padStart(2, "0")}`);
                        }
                      }}
                      isJalali={isRtl}
                      className="h-10 rounded-xl text-xs sm:text-sm w-full"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-xs text-muted-foreground block">
                      {isRtl ? "تاریخ تحویل (محاسبه خودکار):" : "Delivery Date (Auto):"}
                    </span>
                    <div
                      dir="ltr"
                      className="h-10 px-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-bold font-mono flex items-center justify-between"
                    >
                      <span>{deliveryDateStr || "—"}</span>
                      <span className="text-[10px] font-sans font-semibold opacity-80">
                        {isRtl ? `+${totalDays} روز` : `+${totalDays}d`}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground block">
                        {isRtl ? "شرایط تحویل (Incoterms):" : "Incoterms:"}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsIncotermsGuideOpen(true)}
                        className="h-5 px-1.5 text-[11px] font-semibold text-primary hover:text-primary hover:bg-primary/10 rounded-md gap-1"
                      >
                        <BookOpen className="size-3.5" />
                        <span>{isRtl ? "راهنما" : "Guide"}</span>
                      </Button>
                    </div>
                    <Combobox
                      dir="ltr"
                      options={INCOTERMS_2020_RULES.map((rule) => ({
                        value: rule.comboValue,
                        label: rule.code === "EXW" ? "EX-Work (EXW)" : `${rule.code} — ${rule.nameEn}`,
                        hint: isRtl ? rule.nameFa : `${rule.freight === "collect" ? "Freight Collect" : "Freight Prepaid"} · ${rule.mode === "sea" ? "Sea & Inland" : "Any Mode"}`,
                        searchTerms: [rule.code, rule.comboValue, rule.nameEn, rule.nameFa, rule.group].filter(Boolean),
                      }))}
                      value={incoterms}
                      onChange={(val) => setIncoterms(val || "")}
                      placeholder="EX-Work"
                      className="w-full h-10 rounded-xl text-xs sm:text-sm bg-background"
                      allowClear
                      creatable
                    />
                  </div>
                </div>
              </div>

              {/* Visual Phase Breakdown Bar + Color Legend */}
              {(() => {
                const PHASE_COLORS = [
                  { bar: "bg-blue-500", dot: "bg-blue-500", badge: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30" },
                  { bar: "bg-amber-500", dot: "bg-amber-500", badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30" },
                  { bar: "bg-emerald-500", dot: "bg-emerald-500", badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30" },
                  { bar: "bg-violet-500", dot: "bg-violet-500", badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30" },
                  { bar: "bg-rose-500", dot: "bg-rose-500", badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30" },
                ];

                return (
                  <>
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                        <span>{isRtl ? "توزیع زمانی فازهای اجرایی:" : "Timeline Phase Distribution:"}</span>
                        <span className="fa-num">100%</span>
                      </div>
                      <div className="w-full h-3.5 rounded-full bg-muted/60 overflow-hidden flex">
                        {phases.map((ph, idx) => {
                          const widthPct = totalDays > 0 ? (ph.durationDays / totalDays) * 100 : 25;
                          const c = PHASE_COLORS[idx % PHASE_COLORS.length];
                          const label = isRtl ? ph.title : ph.titleEn;
                          return (
                            <div
                              key={ph.id}
                              className={cn("h-full transition-all", c.bar)}
                              style={{ width: `${widthPct}%` }}
                              title={`${label}: ${ph.durationDays} ${isRtl ? "روز" : "days"} (${Math.round(widthPct)}%)`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Planning Phases Inputs */}
                    <div className="space-y-3 pt-2">
                      <label className="text-xs sm:text-sm font-semibold block">
                        {isRtl ? "تعیین مدت زمان هر فاز (روز):" : "Duration for each phase (days):"}
                      </label>

                      {phases.map((ph, idx) => {
                        const c = PHASE_COLORS[idx % PHASE_COLORS.length];
                        const pct = totalDays > 0 ? Math.round((ph.durationDays / totalDays) * 100) : 0;
                        return (
                          <div
                            key={ph.id}
                            className="p-3.5 rounded-2xl border border-border/60 bg-muted/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <span className={cn("size-7 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 fa-num", c.badge)}>
                                {idx + 1}
                              </span>
                              <div>
                                <p className="text-xs sm:text-sm font-bold text-foreground">
                                  {isRtl ? ph.title : ph.titleEn}
                                </p>
                                <p className="text-[11px] text-muted-foreground font-mono">
                                  {pct}% {isRtl ? "از کل زمان" : "of total duration"}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-center">
                              <Input
                                type="number"
                                min="1"
                                value={ph.durationDays}
                                onChange={(e) => handlePhaseDaysChange(ph.id, parseInt(e.target.value) || 0)}
                                className="w-24 h-10 rounded-xl text-center font-bold fa-num bg-background text-sm"
                              />
                              <span className="text-xs text-muted-foreground">{isRtl ? "روز" : "days"}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </motion.div>
          )}

          {/* ═════════ STEP 3: SPARE PARTS & PAYMENT TERMS ═════════ */}
          {step === 3 && (
            <motion.div
              key="step3-commercial"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-bold mb-1 text-foreground flex items-center gap-2">
                  <CreditCard className="size-5 text-primary" />
                  <span>
                    {isRtl
                      ? "مرحله سوم: قطعات یدکی و شرایط پرداخت"
                      : "Step 3: Scope of Spare Parts & Payment Terms"}
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {isRtl
                    ? "وضعیت شمول قطعات یدکی و درصد هر یک از مراحل پرداخت قرارداد را مشخص نمایید."
                    : "Specify spare parts applicability and percentage breakdown for each payment milestone."}
                </p>
              </div>

              {/* ── Scope of Spare Parts ── */}
              <div className="rounded-2xl border border-border/60 bg-muted/15 overflow-hidden">
                <div className="px-4 py-3 border-b border-border/60 bg-primary/5 flex items-center gap-2">
                  <Package className="size-4 text-primary" />
                  <h3 className="text-xs sm:text-sm font-bold text-foreground">
                    {isRtl ? "محدوده قطعات یدکی (Scope of Spare Parts)" : "Scope of Spare Parts"}
                  </h3>
                </div>
                <div className="divide-y divide-border/50">
                  {(
                    [
                      {
                        key: "commissioning",
                        labelEn: "Spare parts for commissioning",
                        labelFa: "قطعات یدکی راه‌اندازی (Commissioning)",
                      },
                      {
                        key: "twoYearsOperation",
                        labelEn: "Spare parts for 2-years operation",
                        labelFa: "قطعات یدکی بهره‌برداری ۲ ساله (2-Years Operation)",
                      },
                      {
                        key: "installation",
                        labelEn: "Spare parts for Installation",
                        labelFa: "قطعات یدکی نصب (Installation)",
                      },
                    ] as const
                  ).map((item) => {
                    const isApplicable = sparePartsScope[item.key];
                    return (
                      <div
                        key={item.key}
                        className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-background/60"
                      >
                        <span className="text-xs sm:text-sm font-semibold text-foreground">
                          {isRtl ? item.labelFa : item.labelEn}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            variant={isApplicable ? "default" : "outline"}
                            onClick={() =>
                              setSparePartsScope((prev) => ({ ...prev, [item.key]: true }))
                            }
                            className={cn(
                              "h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5",
                              isApplicable && "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600"
                            )}
                          >
                            {isApplicable && <Check className="size-3.5" />}
                            <span>{isRtl ? "مشمول (Applicable)" : "Applicable"}</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={!isApplicable ? "default" : "outline"}
                            onClick={() =>
                              setSparePartsScope((prev) => ({ ...prev, [item.key]: false }))
                            }
                            className={cn(
                              "h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5",
                              !isApplicable && "bg-slate-800 hover:bg-slate-900 dark:bg-slate-200 dark:text-slate-900 text-white"
                            )}
                          >
                            {!isApplicable && <Check className="size-3.5" />}
                            <span>{isRtl ? "نامشمول (Not applicable)" : "Not applicable"}</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── Payment Terms ── */}
              <div className="rounded-2xl border border-border/60 bg-muted/15 overflow-hidden">
                <div className="px-4 py-3 border-b border-border/60 bg-primary/5 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <CreditCard className="size-4 text-primary" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">
                      {isRtl ? "شرایط پرداخت (Payment Terms)" : "Payment Terms"}
                    </h3>
                  </div>
                  <div
                    className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border fa-num",
                      paymentTermsTotal === 100
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
                    )}
                  >
                    {paymentTermsTotal === 100 ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : (
                      <AlertCircle className="size-3.5" />
                    )}
                    <span>
                      {isRtl ? `مجموع: ${paymentTermsTotal}%` : `Total: ${paymentTermsTotal}%`}
                    </span>
                    {paymentTermsTotal !== 100 && (
                      <span className="text-[10px] font-semibold opacity-85">
                        ({paymentTermsTotal < 100
                          ? isRtl
                            ? `${100 - paymentTermsTotal}% باقی‌مانده`
                            : `${100 - paymentTermsTotal}% left`
                          : isRtl
                            ? `${paymentTermsTotal - 100}% مازاد`
                            : `${paymentTermsTotal - 100}% over`})
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1.5 bg-muted/70 overflow-hidden">
                  <div
                    className={cn(
                      "h-full transition-all duration-300",
                      paymentTermsTotal === 100
                        ? "bg-emerald-500"
                        : paymentTermsTotal > 100
                          ? "bg-rose-500"
                          : "bg-amber-500"
                    )}
                    style={{ width: `${Math.min(100, Math.max(0, paymentTermsTotal))}%` }}
                  />
                </div>

                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(
                    [
                      { key: "advancePayment", code: "4.1", labelEn: "Advance payment", labelFa: "پیش‌پرداخت" },
                      { key: "afterInspectionAndPacking", code: "4.5", labelEn: "After Inspection & packing", labelFa: "پس از بازرسی و بسته‌بندی" },
                      { key: "engineeringApproval", code: "4.2", labelEn: "Engineering approval", labelFa: "تایید مدارک مهندسی" },
                      { key: "afterShipment", code: "4.6", labelEn: "After Shipment", labelFa: "پس از حمل (ارسال)" },
                      { key: "orderOfRawMaterial", code: "4.3", labelEn: "Order of raw-material", labelFa: "سفارش مواد اولیه" },
                      { key: "approvalOfFinalBook", code: "4.7", labelEn: "Approval of final book", labelFa: "تایید کتابچه نهایی (Final Book)" },
                      { key: "approvalOfRawMaterial", code: "4.4", labelEn: "Approval of raw-material", labelFa: "تایید مواد اولیه" },
                      { key: "ssic", code: "4.8", labelEn: "SSIC", labelFa: "گواهی SSIC" },
                    ] as const
                  ).map((item) => {
                    const val = paymentTerms[item.key] ?? 0;
                    return (
                      <div
                        key={item.key}
                        className={cn(
                          "px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-colors",
                          val > 0
                            ? "bg-primary/5 border-primary/30"
                            : "bg-background border-border/60"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            dir="ltr"
                            className="text-[11px] font-bold font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground shrink-0"
                          >
                            {item.code}
                          </span>
                          <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
                            {isRtl ? item.labelFa : item.labelEn}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={1}
                            dir="ltr"
                            value={val}
                            onChange={(e) => {
                              const parsed = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                              setPaymentTerms((prev) => ({ ...prev, [item.key]: parsed }));
                            }}
                            className="w-20 h-9 rounded-lg text-center font-bold fa-num bg-background text-sm"
                          />
                          <span className="text-xs font-bold text-muted-foreground">%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* ═════════ STEP 4: DOCUMENTS & ATTACHMENTS ═════════ */}
          {step === 4 && (
            <motion.div
              key="step4-docs"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-bold mb-1 text-foreground flex items-center gap-2">
                  <FileText className="size-5 text-primary" />
                  <span>{isRtl ? "مرحله چهارم: مستندات، نقشه‌ها و فایل‌های فنی" : "Step 4: Documents & Drawings"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {isRtl
                    ? "عنوان مستند را وارد کرده و فایل‌های مربوطه (DWG, PDF, Excel و ...) را به تعداد نامحدود پیوست نمایید."
                    : "Add document title and attach unlimited engineering files and drawings."}
                </p>
              </div>

              {/* Title input + Upload trigger */}
              <div className="space-y-3 p-4 rounded-2xl bg-muted/20 border border-border/60">
                <div className="space-y-1.5">
                  <label className="text-xs sm:text-sm font-semibold">
                    {isRtl ? "عنوان یا موضوع مدرک / نقشه" : "Document / Drawing Title"}
                  </label>
                  <Input
                    value={docTitleInput}
                    onChange={(e) => setDocTitleInput(e.target.value)}
                    placeholder={
                      isRtl
                        ? "مثال: نقشه چیدمان عمومی، دیتاشیت تجهیز، مشخصات متریال..."
                        : "e.g. General Arrangement Drawing, Process Datasheet..."
                    }
                    className="rounded-xl h-11 text-sm bg-background"
                  />
                </div>

                {/* Dropzone */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileUpload(e.target.files)}
                />

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all text-center select-none border-border/70 hover:border-primary/50 bg-background/50 hover:bg-muted/40"
                >
                  <div className="size-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                    {isUploadingDocs ? (
                      <Loader2 className="size-5 animate-spin" />
                    ) : (
                      <UploadCloud className="size-5" />
                    )}
                  </div>
                  <div>
                    <span className="text-xs sm:text-sm font-bold text-foreground">
                      {isUploadingDocs
                        ? (isRtl ? "در حال آپلود و پردازش..." : "Uploading...")
                        : (isRtl ? "برای انتخاب فایل کلیک کنید یا فایل‌ها را اینجا رها کنید" : "Click to browse or drop files here")}
                    </span>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {isRtl
                        ? "پشتیبانی از فایل‌های اتوکد (DWG, DXF)، اسناد PDF، اکسل و تصاویر (تعداد نامحدود)"
                        : "Supports DWG, DXF, PDF, Excel, and Images (Unlimited)"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Uploaded Documents List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1.5 text-foreground">
                    <Paperclip className="size-4 text-primary" />
                    <span>{isRtl ? "فهرست مستندات پیوست‌شده:" : "Attached Documents:"}</span>
                  </span>
                  <span className="fa-num">
                    {documents.length} {isRtl ? "مستند" : "document(s)"}
                  </span>
                </div>

                {documents.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-muted/10">
                    {isRtl ? "هنوز فایلی پیوست نشده است." : "No documents attached yet."}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {documents.map((doc, idx) => (
                      <div
                        key={doc.id || idx}
                        className="p-3 rounded-2xl border border-border/60 bg-background hover:bg-muted/30 transition-all flex items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="size-10 rounded-xl bg-muted/60 flex items-center justify-center shrink-0 border border-border/40">
                            {getAttachmentIcon(doc.fileType, doc.fileName, "size-5")}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs sm:text-sm font-bold text-foreground truncate" title={doc.title}>
                              {doc.title}
                            </span>
                            <span className="text-[11px] text-muted-foreground truncate" title={doc.fileName}>
                              {doc.fileName} {doc.fileSize ? `• ${doc.fileSize}` : ""}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {doc.url && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => downloadAttachment({ name: doc.fileName, url: doc.url })}
                              className="size-8 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/10"
                              title={isRtl ? "دانلود فایل" : "Download"}
                            >
                              <Download className="size-4" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeDocument(idx)}
                            className="size-8 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title={isRtl ? "حذف" : "Remove"}
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ═════════ STEP 5: REVIEW & APPROVAL ═════════ */}
          {step === 5 && (
            <motion.div
              key="step5-review"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-bold mb-1 text-foreground flex items-center gap-2">
                  <ShieldCheck className="size-5 text-emerald-600" />
                  <span>{isRtl ? "مرحله پنجم: بررسی و تایید نهایی پروژه" : "Step 5: Review & Approval"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {isRtl
                    ? "مشخصات ثبت‌شده پروژه را بررسی کرده و برای ثبت نهایی روی دکمه تایید کلیک کنید."
                    : "Review project information before final confirmation."}
                </p>
              </div>

              {/* ── 1. Project Overview Card ── */}
              <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
                <div className="px-5 py-4 bg-muted/25 border-b border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <ProjectCategoryBadge category={category} size="sm" />
                      <span
                        dir="ltr"
                        className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[11px] font-bold"
                      >
                        {espNumber}
                      </span>
                      {incoterms && (
                        <span
                          dir="ltr"
                          className="px-2 py-0.5 rounded-md bg-muted text-foreground/80 border border-border/60 font-mono text-[11px] font-semibold"
                        >
                          {incoterms}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-foreground leading-snug break-words">
                      <bdi>{name}</bdi>
                    </h3>
                  </div>

                  <div className="shrink-0 flex items-center gap-3 px-3.5 py-2 rounded-xl bg-primary/5 border border-primary/20">
                    <Clock className="size-4 text-primary shrink-0" />
                    <div className="text-start">
                      <span className="text-[10px] text-muted-foreground block leading-tight">
                        {isRtl ? "مدت کل / تحویل" : "Duration / Delivery"}
                      </span>
                      <div className="text-xs sm:text-sm font-extrabold text-primary fa-num leading-tight mt-0.5">
                        {Math.round(totalDays / 7)} {isRtl ? "هفته" : "w"} ({totalDays} {isRtl ? "روز" : "d"})
                        {deliveryDateStr && (
                          <span className="text-muted-foreground font-mono font-semibold text-[11px] ms-1.5">
                            · {deliveryDateStr}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Key-Value Grid */}
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-3.5 text-xs">
                    {[
                      { label: isRtl ? "کارفرما" : "Client", value: client },
                      { label: isRtl ? "بهره‌بردار نهایی" : "End User", value: endUser || "—" },
                      { label: isRtl ? "سرویس عملیاتی" : "Operating Service", value: service || "—" },
                      { label: isRtl ? "شماره قرارداد / P/O" : "P/O or Contract No.", value: contractNo || "—", mono: true },
                      { label: isRtl ? "شماره کوتییشن" : "Quotation No.", value: quotationNo || "—", mono: true },
                      {
                        label: isRtl ? "تاریخ سفارش / تنفیذ" : "Order / Effective Date",
                        value:
                          orderDateObj || startDateObj
                            ? `${orderDateObj ? (isRtl ? `${getJalaliDate(orderDateObj).year}/${String(getJalaliDate(orderDateObj).month).padStart(2, "0")}/${String(getJalaliDate(orderDateObj).day).padStart(2, "0")}` : orderDateObj.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" })) : "—"}  →  ${startDateObj ? (isRtl ? `${getJalaliDate(startDateObj).year}/${String(getJalaliDate(startDateObj).month).padStart(2, "0")}/${String(getJalaliDate(startDateObj).day).padStart(2, "0")}` : startDateObj.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" })) : "—"}`
                            : "—",
                        mono: true,
                      },
                    ].map((field) => (
                      <div key={field.label} className="min-w-0 text-start">
                        <span className="text-[11px] text-muted-foreground block mb-0.5">{field.label}</span>
                        <span
                          className={cn(
                            "text-xs sm:text-[13px] font-semibold text-foreground block break-words text-start",
                            field.mono && "font-mono"
                          )}
                        >
                          <bdi>{field.value}</bdi>
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Coordinators Row */}
                  <div className="pt-3.5 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-3 text-xs">
                    <div className="min-w-0 text-start">
                      <span className="text-[11px] text-muted-foreground block mb-0.5">
                        {isRtl ? "هماهنگ‌کننده مهندسی" : "Engineering Coordinator"}
                      </span>
                      <span className="text-xs sm:text-[13px] font-semibold text-foreground block text-start">
                        <bdi>{formatPersonName(managerName, locale)}</bdi>
                      </span>
                    </div>

                    {planningCoordinatorName && (
                      <div className="min-w-0 text-start">
                        <span className="text-[11px] text-muted-foreground block mb-0.5">
                          {isRtl ? "هماهنگ‌کننده برنامه‌ریزی و کنترل پروژه" : "Planning & Control Coordinator"}
                        </span>
                        <span className="text-xs sm:text-[13px] font-semibold text-foreground block text-start">
                          <bdi>{formatPersonName(planningCoordinatorName, locale)}</bdi>
                        </span>
                      </div>
                    )}

                    {(clientCoordinatorName || clientCoordinatorPhone || clientCoordinatorEmail) && (
                      <div className="min-w-0 text-start">
                        <span className="text-[11px] text-muted-foreground block mb-0.5">
                          {isRtl ? "هماهنگ‌کننده کارفرما" : "Client Coordinator"}
                        </span>
                        <div className="space-y-0.5 text-start">
                          {clientCoordinatorName && (
                            <span className="text-xs sm:text-[13px] font-semibold text-foreground block">
                              <bdi>{clientCoordinatorName}</bdi>
                            </span>
                          )}
                          {(clientCoordinatorPhone || clientCoordinatorEmail) && (
                            <span dir="ltr" className="text-[11px] font-mono text-muted-foreground block text-start break-all">
                              {[clientCoordinatorPhone, clientCoordinatorEmail].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Project Stages */}
                  {projectTypes.length > 0 && (
                    <div className="pt-3.5 border-t border-border/50 flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-semibold text-muted-foreground me-1">
                        {isRtl ? "مراحل اجرایی:" : "Project Stages:"}
                      </span>
                      {projectTypes.map((t) => {
                        const meta = PROJECT_TYPE_OPTIONS.find((o) => o.id === t);
                        const label = meta ? (isRtl ? meta.labelFa : meta.labelEn) : t;
                        return (
                          <span
                            key={t}
                            className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-semibold text-[11px]"
                          >
                            <bdi>{label}</bdi>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* ── 2. Phases Schedule Card ── */}
              {(() => {
                const PHASE_COLORS = [
                  { bar: "bg-blue-500", badge: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30" },
                  { bar: "bg-amber-500", badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
                  { bar: "bg-emerald-500", badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
                  { bar: "bg-violet-500", badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30" },
                  { bar: "bg-rose-500", badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30" },
                ];
                return (
                  <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-1.5">
                        <Clock className="size-4 text-primary" />
                        <span>{isRtl ? "برنامه زمان‌بندی فازها" : "Phases Schedule"}</span>
                      </h4>
                      <span className="text-xs font-bold text-primary fa-num">
                        {totalDays} {isRtl ? "روز" : "days"}
                      </span>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-muted/60 overflow-hidden flex">
                      {phases.map((ph, idx) => {
                        const widthPct = totalDays > 0 ? (ph.durationDays / totalDays) * 100 : 25;
                        const c = PHASE_COLORS[idx % PHASE_COLORS.length];
                        return (
                          <div
                            key={ph.id}
                            className={cn("h-full", c.bar)}
                            style={{ width: `${widthPct}%` }}
                          />
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {phases.map((ph, idx) => {
                        const c = PHASE_COLORS[idx % PHASE_COLORS.length];
                        const pct = totalDays > 0 ? Math.round((ph.durationDays / totalDays) * 100) : 0;
                        const cleanTitle = isRtl
                          ? ph.title.replace(/\s*\([^)]*\)\s*/g, "").trim()
                          : ph.titleEn;
                        return (
                          <div
                            key={ph.id}
                            className="p-3 rounded-xl bg-muted/20 border border-border/50 flex flex-col justify-between gap-2"
                          >
                            <div className="flex items-start gap-2">
                              <span
                                className={cn(
                                  "size-5 rounded-md border text-[10px] font-bold flex items-center justify-center shrink-0 fa-num mt-0.5",
                                  c.badge
                                )}
                              >
                                {idx + 1}
                              </span>
                              <span className="text-[11px] font-semibold text-foreground leading-snug">
                                {cleanTitle}
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-border/40">
                              <span className="text-sm font-extrabold text-foreground fa-num">
                                {ph.durationDays} {isRtl ? "روز" : "d"}
                              </span>
                              <span className="text-[10px] font-mono text-muted-foreground">{pct}%</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* ── 3. Spare Parts & Payment Terms Summary ── */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
                  <div className="px-4 py-3 border-b border-border/50 bg-muted/20 flex items-center gap-2">
                    <Package className="size-4 text-primary" />
                    <h4 className="text-xs sm:text-sm font-bold text-foreground">
                      {isRtl ? "محدوده قطعات یدکی" : "Scope of Spare Parts"}
                    </h4>
                  </div>
                  <div className="divide-y divide-border/40 text-xs">
                    {[
                      { label: isRtl ? "راه‌اندازی (Commissioning)" : "Commissioning", ok: sparePartsScope.commissioning },
                      { label: isRtl ? "بهره‌برداری ۲ ساله" : "2-Years Operation", ok: sparePartsScope.twoYearsOperation },
                      { label: isRtl ? "نصب (Installation)" : "Installation", ok: sparePartsScope.installation },
                    ].map((row) => (
                      <div key={row.label} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <span className="text-foreground/85 font-medium">{row.label}</span>
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                            row.ok
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                              : "bg-muted/60 text-muted-foreground border-border/50"
                          )}
                        >
                          {row.ok
                            ? isRtl ? "مشمول" : "Applicable"
                            : isRtl ? "نامشمول" : "Not applicable"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
                  <div className="px-4 py-3 border-b border-border/50 bg-muted/20 flex items-center justify-between gap-2">
                    <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
                      <CreditCard className="size-4 text-primary" />
                      <span>{isRtl ? "شرایط پرداخت" : "Payment Terms"}</span>
                    </h4>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[11px] font-bold fa-num border",
                        paymentTermsTotal === 100
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
                      )}
                    >
                      {paymentTermsTotal}%
                    </span>
                  </div>
                  <div className="divide-y divide-border/40 text-xs">
                    {[
                      { code: "4.1", label: isRtl ? "پیش‌پرداخت" : "Advance payment", val: paymentTerms.advancePayment },
                      { code: "4.2", label: isRtl ? "تایید مدارک مهندسی" : "Engineering approval", val: paymentTerms.engineeringApproval },
                      { code: "4.3", label: isRtl ? "سفارش مواد اولیه" : "Order of raw-material", val: paymentTerms.orderOfRawMaterial },
                      { code: "4.4", label: isRtl ? "تایید مواد اولیه" : "Approval of raw-material", val: paymentTerms.approvalOfRawMaterial },
                      { code: "4.5", label: isRtl ? "پس از بازرسی و بسته‌بندی" : "After Inspection & packing", val: paymentTerms.afterInspectionAndPacking },
                      { code: "4.6", label: isRtl ? "پس از حمل (ارسال)" : "After Shipment", val: paymentTerms.afterShipment },
                      { code: "4.7", label: isRtl ? "تایید کتابچه نهایی" : "Approval of final book", val: paymentTerms.approvalOfFinalBook },
                      { code: "4.8", label: isRtl ? "گواهی SSIC" : "SSIC", val: paymentTerms.ssic },
                    ]
                      .filter((p) => p.val > 0)
                      .map((p) => (
                        <div key={p.code} className="px-4 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span dir="ltr" className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                              {p.code}
                            </span>
                            <span className="text-foreground/85 font-medium truncate">{p.label}</span>
                          </div>
                          <span dir="ltr" className="text-xs font-extrabold text-primary fa-num shrink-0">
                            {p.val}%
                          </span>
                        </div>
                      ))}
                    {paymentTermsTotal === 0 && (
                      <div className="px-4 py-3 text-muted-foreground">
                        {isRtl ? "شرایط پرداخت تعریف نشده است." : "No payment milestones specified."}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ── 4. Documents Count Summary ── */}
              <div className="p-4 rounded-2xl border border-border/60 bg-card space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-primary" />
                    <span className="text-xs sm:text-sm font-bold text-foreground">
                      {isRtl ? "مستندات و نقشه‌های پیوست‌شده" : "Attached Documents"}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold fa-num">
                    {documents.length} {isRtl ? "مستند" : "file(s)"}
                  </span>
                </div>
                {documents.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {documents.map((doc, idx) => (
                      <span
                        key={doc.id || idx}
                        className="px-2.5 py-1 rounded-lg bg-muted/50 border border-border/50 text-[11px] font-medium text-foreground/85 truncate max-w-[260px]"
                        title={doc.title}
                      >
                        {doc.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Telegram Group & ENG Topic Auto-Creation */}
              <div className="p-4 rounded-2xl border border-sky-500/30 bg-sky-500/[0.05] space-y-3" dir={isRtl ? "rtl" : "ltr"}>
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <Checkbox
                    checked={createTelegramGroup}
                    onCheckedChange={(v) => setCreateTelegramGroup(Boolean(v))}
                    className="mt-0.5 cursor-pointer"
                  />
                  <div className="min-w-0 text-start">
                    <span className="text-xs sm:text-sm font-bold text-foreground inline-flex items-center gap-1.5">
                      <PaperPlaneTilt className="size-4 text-sky-600 dark:text-sky-400 shrink-0" weight="duotone" />
                      <span>
                        {isRtl
                          ? "ساخت خودکار گروه تلگرام و تاپیک در peyman and saeed ENG"
                          : "Auto-create Telegram Group & Topic in peyman and saeed ENG"}
                      </span>
                    </span>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {isRtl ? (
                        <>
                          نام گروه و تاپیک: <bdi dir="ltr" className="font-mono font-semibold text-foreground">{espNumber.trim() || "ESP"} - {name.trim() || "..."}</bdi>
                        </>
                      ) : (
                        <>
                          Group & topic title: <span className="font-mono font-semibold text-foreground">{espNumber.trim() || "ESP"} - {name.trim() || "..."}</span>
                        </>
                      )}
                    </p>
                  </div>
                </label>

                {createTelegramGroup && (
                  <div className="space-y-1.5 ps-6 text-start">
                    <label className="text-xs font-semibold text-foreground block">
                      {isRtl
                        ? "اعضای درگیر برای ادد شدن خودکار (یوزرنیم تلگرام یا شماره موبایل)"
                        : "Members to auto-add (Telegram @username or phone)"}
                    </label>
                    <Textarea
                      dir="ltr"
                      value={telegramMembersRaw}
                      onChange={(e) => setTelegramMembersRaw(e.target.value)}
                      placeholder="@username1, @username2, +98912..."
                      className="rounded-xl resize-none min-h-[64px] text-xs font-mono bg-background"
                    />
                    <p className="text-[10.5px] text-muted-foreground">
                      {isRtl ? (
                        <>
                          با کاما (<bdi dir="ltr">,</bdi>) یا خط جدید جدا کنید. لینک دعوت برای افرادی که حریم خصوصی بسته دارند نیز ساخته می‌شود.
                        </>
                      ) : (
                        "Separate with commas or new lines. An invite link is also generated for privacy-restricted accounts."
                      )}
                    </p>

                    <div className="pt-1.5 flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isProvisioningTg || !espNumber.trim() || !name.trim()}
                        onClick={handleProvisionTelegramNow}
                        className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
                      >
                        {isProvisioningTg ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <PaperPlaneTilt className="size-3.5" weight="fill" />
                        )}
                        <span>
                          {isProvisioningTg
                            ? isRtl
                              ? "در حال ساخت گروه..."
                              : "Creating Group..."
                            : tgCreatedResult?.ok
                            ? isRtl
                              ? "ساخت مجدد گروه تلگرام"
                              : "Re-create Telegram Group"
                            : isRtl
                            ? "ساخت گروه تلگرام همین الان"
                            : "Create Telegram Group Now"}
                        </span>
                      </Button>
                    </div>

                    {tgCreatedResult && (
                      <div
                        className={cn(
                          "mt-2 rounded-xl border px-3 py-2 text-xs space-y-1 text-start",
                          tgCreatedResult.ok
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                            : "border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-300"
                        )}
                      >
                        {tgCreatedResult.ok ? (
                          <>
                            <div className="font-bold flex items-center gap-1.5">
                              <CheckCircle2 className="size-4 shrink-0" />
                              <span>
                                {isRtl
                                  ? "گروه و تاپیک ساخته و مسیر فوروارد فعال شد!"
                                  : "Group & ENG topic created and linked!"}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono" dir="ltr">
                              Group ID: {tgCreatedResult.groupId ?? "—"} | Topic ID: {tgCreatedResult.topicId ?? "—"}
                            </div>
                            {tgCreatedResult.inviteLink && (
                              <a
                                href={tgCreatedResult.inviteLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block underline font-mono text-[11px]"
                                dir="ltr"
                              >
                                {tgCreatedResult.inviteLink}
                              </a>
                            )}
                            {Boolean(tgCreatedResult.added?.length) && (
                              <div className="text-[10.5px]">
                                {isRtl ? "ادد شده:" : "Added:"} {tgCreatedResult.added?.join(", ")}
                              </div>
                            )}
                            {Boolean(tgCreatedResult.skipped?.length) && (
                              <div className="text-[10.5px] opacity-85">
                                {isRtl ? "نیازمند لینک دعوت:" : "Skipped (use invite link):"}{" "}
                                {tgCreatedResult.skipped?.join(", ")}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="flex items-start gap-1.5">
                            <AlertCircle className="size-4 shrink-0 mt-0.5" />
                            <span className="break-words">{tgCreatedResult.error}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Add Customer Modal */}
      <AddCustomerModal
        isOpen={isAddCustomerModalOpen}
        onClose={() => setIsAddCustomerModalOpen(false)}
        onCustomerAdded={handleNewCustomerAdded}
      />

      {/* Interactive Incoterms® 2020 Guide Dialog */}
      <IncotermsGuideDialog
        open={isIncotermsGuideOpen}
        onOpenChange={setIsIncotermsGuideOpen}
        value={incoterms}
        onSelect={(val) => setIncoterms(val)}
        isRtl={isRtl}
      />

      {/* ── Wizard Navigation Footer ── */}
      <div className="flex items-center justify-between mt-6">
        <Button
          variant="outline"
          onClick={() => (step > 1 ? setStep(step - 1) : onCancel())}
          className="rounded-xl gap-2 h-11 px-5"
        >
          {isRtl ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          <span>{step === 1 ? (isRtl ? "انصراف" : "Cancel") : (isRtl ? "مرحله قبل" : "Previous")}</span>
        </Button>

        {step < 5 ? (
          <Button
            onClick={() => setStep(step + 1)}
            className="rounded-xl gap-2 h-11 px-6 font-semibold"
            disabled={!canProceed()}
          >
            <span>{isRtl ? "مرحله بعد" : "Next"}</span>
            {isRtl ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            className="rounded-xl gap-2 h-11 px-8 font-bold shadow-md bg-emerald-600 hover:bg-emerald-700 text-white"
            disabled={isSubmitting || !canProceed()}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>{isRtl ? "در حال ثبت پروژه..." : "Creating..."}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" />
                <span>{isRtl ? "ثبت نهایی و ساخت پروژه" : "Create Project"}</span>
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

