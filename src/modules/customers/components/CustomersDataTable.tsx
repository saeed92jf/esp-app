"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowsDownUp,
  BookOpen,
  CaretDoubleLeft,
  CaretDoubleRight,
  CaretLeft,
  CaretRight,
  Columns,
  DownloadSimple,
  Funnel,
  List,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  SpinnerGap,
  SquaresFour,
  X,
} from "@phosphor-icons/react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { formatLocaleNumber } from "@/lib/format-number";
import { buildSearchVariants, highlightText, smartMatch } from "@/lib/smart-search";
import { customersService } from "../services/customers.service";
import type { Customer } from "../types/customers.types";

type QuickPreset =
  | "all"
  | "complete"
  | "incomplete"
  | "with_logo"
  | "no_logo"
  | "with_website"
  | "with_phone"
  | "with_email"
  | "target"
  | "government";

type TriFilter = "all" | "yes" | "no";
type SortKey =
  | "name"
  | "industry"
  | "city"
  | "website"
  | "phone"
  | "email"
  | "contacts"
  | "completeness";

type SidebarCategoryKey =
  | "all"
  | "industry"
  | "end_user"
  | "contractor"
  | "manufacturer"
  | "consultant"
  | "commercial"
  | "others";

const SIDEBAR_TYPES: { key: SidebarCategoryKey; fa: string; en: string }[] = [
  { key: "all", fa: "همه مشتریان", en: "All Clients" },
  { key: "industry", fa: "صنعت", en: "Industry" },
  { key: "end_user", fa: "کارفرمای نهایی", en: "End User" },
  { key: "contractor", fa: "پیمانکار", en: "Contractor" },
  { key: "manufacturer", fa: "سازنده", en: "Manufacturer" },
  { key: "consultant", fa: "مشاور", en: "Consultant" },
  { key: "commercial", fa: "بازرگانی", en: "Commercial" },
  { key: "others", fa: "سایر", en: "Others" },
];

const SIDEBAR_TYPE_LABELS = new Map(SIDEBAR_TYPES.map((t) => [t.key, t]));

/** Exact mirror of backend `_matches_sidebar_category` in customers.py */
function getCustomerCategoryKeys(c: Customer): SidebarCategoryKey[] {
  const ind = String(c.industry || "").toLowerCase();
  const tags = (c.tags || []).map((t) => String(t).toLowerCase());
  const blob = `${ind} ${tags.join(" ")}`;
  const matched: SidebarCategoryKey[] = [];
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
  if (["trading", "commercial"].some((k) => blob.includes(k))) {
    matched.push("commercial");
  }
  if (["industry", "cement", "lime", "water treatment", "municipal sewage"].some((k) => blob.includes(k))) {
    matched.push("industry");
  }
  if (matched.length === 0) {
    matched.push("others");
  }
  return matched;
}

function resolveActiveCategory(selectedIndustry?: string): SidebarCategoryKey {
  if (!selectedIndustry || selectedIndustry === "ALL") return "all";
  const low = selectedIndustry.toLowerCase().trim();
  if (low.startsWith("cat:")) {
    const key = low.slice(4) as SidebarCategoryKey;
    if (SIDEBAR_TYPE_LABELS.has(key)) return key;
  }
  if (low === "industry") return "industry";
  if (low === "petrochemical" || low === "end_user") return "end_user";
  if (low === "contracting" || low === "contractor") return "contractor";
  if (low === "manufacture" || low === "manufacturer") return "manufacturer";
  if (low === "consultant") return "consultant";
  if (low === "trading" || low === "commercial") return "commercial";
  if (low === "سایر صنایع" || low === "others") return "others";
  return "all";
}

type ColumnKey =
  | "name"
  | "type"
  | "industry"
  | "tags"
  | "city"
  | "contact"
  | "email"
  | "contacts"
  | "completeness"
  | "actions";

const PAGE_SIZE_OPTIONS: ComboboxOption[] = [
  { value: "25", label: "25" },
  { value: "50", label: "50" },
  { value: "100", label: "100" },
  { value: "200", label: "200" },
];

const DEFAULT_VISIBLE_COLUMNS: Record<ColumnKey, boolean> = {
  name: true,
  type: true,
  industry: true,
  tags: false,
  city: true,
  contact: true,
  email: false,
  contacts: false,
  completeness: true,
  actions: true,
};

const AVATAR_TONES = [
  "bg-gradient-to-br from-blue-500 to-indigo-600 text-white border-blue-400/30 shadow-xs",
  "bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-emerald-400/30 shadow-xs",
  "bg-gradient-to-br from-amber-500 to-orange-600 text-white border-amber-400/30 shadow-xs",
  "bg-gradient-to-br from-violet-500 to-purple-600 text-white border-violet-400/30 shadow-xs",
  "bg-gradient-to-br from-cyan-500 to-sky-600 text-white border-cyan-400/30 shadow-xs",
  "bg-gradient-to-br from-rose-500 to-pink-600 text-white border-rose-400/30 shadow-xs",
  "bg-gradient-to-br from-indigo-500 to-blue-700 text-white border-indigo-400/30 shadow-xs",
  "bg-gradient-to-br from-teal-500 to-emerald-700 text-white border-teal-400/30 shadow-xs",
];

function getAvatarTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

function getInitials(name: string, fallback = "CO"): string {
  const cleaned = (name || "")
    .replace(/^(شرکت|صنایع|گروه|مجتمع|سازمان|پالایشگاه|پتروشیمی|مهندسی|مهندسین|مشاوران|کارخانه|کارخانجات|تولیدی|ملی|سهامی|خاص|عام)\s+/i, "")
    .replace(/\b(the|co\.?|ltd\.?|inc\.?|corp\.?|company|group|industries|industrial)\b/gi, "")
    .replace(/[()[\].,\-_/\\]+/g, " ")
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1 && words[0].length >= 2) {
    return words[0].slice(0, 2).toUpperCase();
  }
  if (words.length === 1) return words[0][0].toUpperCase();
  return fallback;
}

function getCompleteness(c: Customer): number {
  let score = 0;
  if ((c.persian_title_fa || "").trim() && (c.company_name_en || "").trim()) score += 20;
  else if ((c.persian_title_fa || "").trim() || (c.company_name_en || "").trim()) score += 10;
  if (c.logo_url) score += 25;
  if ((c.website || "").trim()) score += 20;
  if ((c.tel_code1 || "").trim()) score += 20;
  if ((c.city || "").trim()) score += 10;
  if ((c.email || "").trim() || (c.office_address_fa || "").trim()) score += 5;
  return score;
}

function getCustomerTitle(c: Customer, isRtl: boolean): string {
  if (isRtl) return c.persian_title_fa || c.company_name_en || "—";
  return c.company_name_en || c.persian_title_fa || "—";
}

function getCustomerSubtitle(c: Customer, isRtl: boolean): string {
  if (isRtl) {
    if (c.company_name_en && c.company_name_en !== c.persian_title_fa) return c.company_name_en;
    return c.company_abbrv || "";
  }
  if (c.persian_title_fa && c.persian_title_fa !== c.company_name_en) return c.persian_title_fa;
  return c.company_abbrv || "";
}

function exportCsv(rows: Customer[], isRtl: boolean) {
  const headers = [
    "ID",
    "Company Name (EN)",
    "Company Name (FA)",
    "Industry",
    "Tags",
    "City",
    "Website",
    "Phone",
    "Email",
    "Logo URL",
    "Completeness %",
    "Office Address",
  ];
  const escape = (v: unknown) => {
    const s = String(v ?? "").replace(/\r?\n/g, " ");
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [
    headers.map(escape).join(","),
    ...rows.map((c) =>
      [
        c.id,
        c.company_name_en || "",
        c.persian_title_fa || "",
        c.industry || "",
        (c.tags || []).join(" | "),
        c.city || "",
        c.website || "",
        c.tel_code1 || "",
        c.email || "",
        c.logo_url || "",
        getCompleteness(c),
        c.office_address_fa || "",
      ]
        .map(escape)
        .join(",")
    ),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `esp-customers-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  void isRtl;
}

export interface CustomersDataTableProps {
  initialCustomers: Customer[];
  globalSearch: string;
  selectedIndustry?: string;
  selectedCity?: string;
  onlyWithLogo?: boolean;
  isRtl: boolean;
  isAdmin: boolean;
  title?: string;
  onSelectCustomer: (c: Customer) => void;
  onEditCustomer: (c: Customer) => void;
  onEditLogo: (c: Customer) => void;
  onCategoryChange?: (categoryKey: string) => void;
  onSwitchToGrid?: () => void;
  onAddNew?: () => void;
}

export function CustomersDataTable({
  initialCustomers,
  globalSearch,
  selectedIndustry,
  selectedCity,
  onlyWithLogo = false,
  isRtl,
  isAdmin,
  title,
  onSelectCustomer,
  onEditCustomer,
  onEditLogo,
  onCategoryChange,
  onSwitchToGrid,
  onAddNew,
}: CustomersDataTableProps) {
  const [allRows, setAllRows] = useState<Customer[]>(initialCustomers);
  const [loadingAll, setLoadingAll] = useState(false);

  // Quick toggle & per-column filters
  const [infoFilter, setInfoFilter] = useState<"all" | "complete" | "incomplete">("all");
  const [onlyTarget, setOnlyTarget] = useState(false);
  const [onlyGov, setOnlyGov] = useState(false);
  const [tableSearch, setTableSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState<string[]>([]);
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [cityFilter, setCityFilter] = useState<string[]>([]);
  const [logoFilter, setLogoFilter] = useState<TriFilter>("all");
  const [websiteFilter, setWebsiteFilter] = useState<TriFilter>("all");
  const [phoneFilter, setPhoneFilter] = useState<TriFilter>("all");
  const [emailFilter, setEmailFilter] = useState<TriFilter>("all");
  const [completenessFilter, setCompletenessFilter] = useState<"all" | "100" | "75" | "50" | "low">("all");

  // Search boxes inside filter popovers
  const [indSearch, setIndSearch] = useState("");
  const [citySearch, setCitySearch] = useState("");
  const [tagSearch, setTagSearch] = useState("");

  // Sorting & pagination & column visibility
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [visibleCols, setVisibleCols] = useState<Record<ColumnKey, boolean>>(DEFAULT_VISIBLE_COLUMNS);

  const activeCategory = resolveActiveCategory(selectedIndustry);

  // Load FULL customer list once so sidebar & Type column stay 100% synced instantaneously
  useEffect(() => {
    let cancelled = false;
    setLoadingAll(true);
    customersService
      .getCustomers({
        limit: 5000,
        offset: 0,
      })
      .then((res) => {
        if (!cancelled && Array.isArray(res.items)) {
          setAllRows(res.items);
        }
      })
      .catch(() => {
        if (!cancelled) setAllRows(initialCustomers);
      })
      .finally(() => {
        if (!cancelled) setLoadingAll(false);
      });
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Rows scoped to the active sidebar category (`Type`) so counts & presets always match sidebar
  const typeCounts = useMemo(() => {
    const counts: Record<SidebarCategoryKey, number> = {
      all: allRows.length,
      industry: 0,
      end_user: 0,
      contractor: 0,
      manufacturer: 0,
      consultant: 0,
      commercial: 0,
      others: 0,
    };
    for (const c of allRows) {
      for (const k of getCustomerCategoryKeys(c)) {
        counts[k] += 1;
      }
    }
    return counts;
  }, [allRows]);

  const categoryRows = useMemo(() => {
    let base = allRows;
    if (activeCategory !== "all") {
      base = base.filter((c) => getCustomerCategoryKeys(c).includes(activeCategory));
    }
    if (selectedCity && selectedCity !== "ALL") {
      const cLow = selectedCity.toLowerCase();
      base = base.filter((c) => String(c.city || "").toLowerCase().includes(cLow));
    }
    if (onlyWithLogo) {
      base = base.filter((c) => Boolean(c.logo_url));
    }
    return base;
  }, [allRows, activeCategory, selectedCity, onlyWithLogo]);

  // Sync edits made in parent modal back into table rows immediately
  useEffect(() => {
    if (!initialCustomers.length) return;
    setAllRows((prev) => {
      if (!prev.length) return initialCustomers;
      const map = new Map(initialCustomers.map((c) => [c.id, c]));
      let changed = false;
      const next = prev.map((row) => {
        const updated = map.get(row.id);
        if (updated && updated !== row) {
          changed = true;
          return updated;
        }
        return row;
      });
      return changed ? next : prev;
    });
  }, [initialCustomers]);

  // Facets derived from dataset
  const industryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of allRows) {
      const k = (c.industry || "—").trim();
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [allRows]);

  const cityOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of allRows) {
      const k = (c.city || "").trim();
      if (!k) continue;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [allRows]);

  const tagOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of allRows) {
      for (const t of c.tags || []) {
        const k = String(t).trim();
        if (!k) continue;
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [allRows]);

  // Preset counts (scoped to active sidebar Type)
  const presetCounts = useMemo(() => {
    let complete = 0;
    let incomplete = 0;
    let withLogo = 0;
    let noLogo = 0;
    let withWebsite = 0;
    let withPhone = 0;
    let withEmail = 0;
    let target = 0;
    let government = 0;
    for (const c of categoryRows) {
      const comp = getCompleteness(c);
      if (comp >= 95) complete++;
      else incomplete++;
      if (c.logo_url) withLogo++;
      else noLogo++;
      if ((c.website || "").trim()) withWebsite++;
      if ((c.tel_code1 || "").trim()) withPhone++;
      if ((c.email || "").trim()) withEmail++;
      const tagsLower = (c.tags || []).map((t) => String(t).toLowerCase());
      if (tagsLower.includes("target")) target++;
      if (tagsLower.includes("government")) government++;
    }
    return {
      all: categoryRows.length,
      complete,
      incomplete,
      with_logo: withLogo,
      no_logo: noLogo,
      with_website: withWebsite,
      with_phone: withPhone,
      with_email: withEmail,
      target,
      government,
    };
  }, [categoryRows]);

  const effectiveSearch = (tableSearch || globalSearch || "").trim();
  const searchVariants = useMemo(
    () => (effectiveSearch ? buildSearchVariants(effectiveSearch) : null),
    [effectiveSearch]
  );

  const filteredRows = useMemo(() => {
    return categoryRows.filter((c) => {
      // Combinable quick toggles
      if (infoFilter === "complete" && getCompleteness(c) < 95) return false;
      if (infoFilter === "incomplete" && getCompleteness(c) >= 95) return false;
      if (onlyTarget && !(c.tags || []).some((t) => String(t).toLowerCase() === "target")) return false;
      if (onlyGov && !(c.tags || []).some((t) => String(t).toLowerCase() === "government")) return false;

      // Column filters
      if (industryFilter.length > 0 && !industryFilter.includes((c.industry || "—").trim())) return false;
      if (cityFilter.length > 0 && !cityFilter.includes((c.city || "").trim())) return false;
      if (tagFilter.length > 0 && !(c.tags || []).some((t) => tagFilter.includes(String(t).trim()))) return false;
      if (logoFilter === "yes" && !c.logo_url) return false;
      if (logoFilter === "no" && Boolean(c.logo_url)) return false;
      if (websiteFilter === "yes" && !(c.website || "").trim()) return false;
      if (websiteFilter === "no" && Boolean((c.website || "").trim())) return false;
      if (phoneFilter === "yes" && !(c.tel_code1 || "").trim()) return false;
      if (phoneFilter === "no" && Boolean((c.tel_code1 || "").trim())) return false;
      if (emailFilter === "yes" && !(c.email || "").trim()) return false;
      if (emailFilter === "no" && Boolean((c.email || "").trim())) return false;

      if (completenessFilter !== "all") {
        const score = getCompleteness(c);
        if (completenessFilter === "100" && score < 100) return false;
        if (completenessFilter === "75" && (score < 75 || score >= 100)) return false;
        if (completenessFilter === "50" && (score < 50 || score >= 75)) return false;
        if (completenessFilter === "low" && score >= 50) return false;
      }

      if (searchVariants) {
        const fields = [
          c.persian_title_fa,
          c.company_name_en,
          c.company_abbrv,
          c.industry,
          c.city,
          c.website,
          c.tel_code1,
          c.email,
          (c.tags || []).join(" "),
        ]
          .filter(Boolean)
          .join(" ");
        if (!smartMatch(fields, searchVariants).matched) return false;
      }
      return true;
    });
  }, [
    categoryRows,
    infoFilter,
    onlyTarget,
    onlyGov,
    industryFilter,
    cityFilter,
    tagFilter,
    logoFilter,
    websiteFilter,
    phoneFilter,
    emailFilter,
    completenessFilter,
    searchVariants,
  ]);

  const sortedRows = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      switch (sortKey) {
        case "completeness":
          return (getCompleteness(a) - getCompleteness(b)) * dir;
        case "contacts":
          return ((a.contacts_count || 0) - (b.contacts_count || 0)) * dir;
        case "industry":
          return String(a.industry || "").localeCompare(String(b.industry || "")) * dir;
        case "city":
          return String(a.city || "").localeCompare(String(b.city || ""), isRtl ? "fa" : "en") * dir;
        case "website":
          return String(a.website || "").localeCompare(String(b.website || "")) * dir;
        case "phone":
          return String(a.tel_code1 || "").localeCompare(String(b.tel_code1 || "")) * dir;
        case "email":
          return String(a.email || "").localeCompare(String(b.email || "")) * dir;
        case "name":
        default:
          return getCustomerTitle(a, isRtl).localeCompare(getCustomerTitle(b, isRtl), isRtl ? "fa" : "en") * dir;
      }
    });
  }, [filteredRows, sortKey, sortDir, isRtl]);

  const [visibleCount, setVisibleCount] = useState(50);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const visibleRows = useMemo(
    () => sortedRows.slice(0, visibleCount),
    [sortedRows, visibleCount]
  );
  const hasMoreRows = visibleCount < sortedRows.length;

  useEffect(() => {
    setVisibleCount(50);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeCategory, infoFilter, onlyTarget, onlyGov, tableSearch, globalSearch, industryFilter, cityFilter, tagFilter, logoFilter, websiteFilter, phoneFilter, emailFilter, completenessFilter, sortKey, sortDir]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    const root = scrollContainerRef.current;
    if (!sentinel || !root || !hasMoreRows) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(sortedRows.length, prev + 50));
        }
      },
      { root, rootMargin: "200px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreRows, sortedRows.length]);

  const hasActiveFilters =
    infoFilter !== "all" ||
    onlyTarget ||
    onlyGov ||
    Boolean(tableSearch.trim()) ||
    industryFilter.length > 0 ||
    cityFilter.length > 0 ||
    tagFilter.length > 0 ||
    logoFilter !== "all" ||
    websiteFilter !== "all" ||
    phoneFilter !== "all" ||
    emailFilter !== "all" ||
    completenessFilter !== "all";

  const resetAllFilters = () => {
    setInfoFilter("all");
    setOnlyTarget(false);
    setOnlyGov(false);
    setTableSearch("");
    setIndustryFilter([]);
    setCityFilter([]);
    setTagFilter([]);
    setLogoFilter("all");
    setWebsiteFilter("all");
    setPhoneFilter("all");
    setEmailFilter("all");
    setCompletenessFilter("all");
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowsDownUp className="size-3 opacity-40" />;
    return sortDir === "asc" ? (
      <ArrowUp className="size-3 text-primary" />
    ) : (
      <ArrowDown className="size-3 text-primary" />
    );
  };

  const toggleArr = (arr: string[], val: string, setter: (next: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const presets: { id: QuickPreset; fa: string; en: string; count: number }[] = [
    { id: "all", fa: "همه", en: "All", count: presetCounts.all },
    { id: "complete", fa: "اطلاعات کامل", en: "Complete Info", count: presetCounts.complete },
    { id: "incomplete", fa: "نیازمند تکمیل", en: "Incomplete", count: presetCounts.incomplete },
    { id: "with_logo", fa: "دارای لوگو", en: "With Logo", count: presetCounts.with_logo },
    { id: "no_logo", fa: "بدون لوگو", en: "No Logo", count: presetCounts.no_logo },
    { id: "with_website", fa: "دارای سایت", en: "With Website", count: presetCounts.with_website },
    { id: "with_phone", fa: "دارای تلفن", en: "With Phone", count: presetCounts.with_phone },
    { id: "with_email", fa: "دارای ایمیل", en: "With Email", count: presetCounts.with_email },
    { id: "target", fa: "هدف (Target)", en: "Target", count: presetCounts.target },
    { id: "government", fa: "دولتی", en: "Government", count: presetCounts.government },
  ];

  const colDefs: { key: ColumnKey; fa: string; en: string }[] = [
    { key: "name", fa: "نام شرکت", en: "Company Name" },
    { key: "type", fa: "نوع", en: "Type" },
    { key: "industry", fa: "صنعت", en: "Industry" },
    { key: "tags", fa: "برچسب‌ها", en: "Tags" },
    { key: "city", fa: "شهر", en: "City" },
    { key: "contact", fa: "تماس و وب‌سایت", en: "Contact & Web" },
    { key: "email", fa: "ایمیل", en: "Email" },
    { key: "contacts", fa: "مخاطبین", en: "Contacts" },
    { key: "completeness", fa: "تکمیل اطلاعات", en: "Completeness" },
  ];

  const renderTriFilter = (
    labelFa: string,
    labelEn: string,
    value: TriFilter,
    onChange: (v: TriFilter) => void
  ) => (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "p-1 rounded hover:bg-muted transition-colors cursor-pointer",
            value !== "all" ? "text-primary bg-primary/10" : "text-muted-foreground/70"
          )}
          title={isRtl ? `فیلتر ${labelFa}` : `Filter ${labelEn}`}
        >
          <Funnel className="size-3" weight={value !== "all" ? "fill" : "regular"} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-40 p-1.5" dir={isRtl ? "rtl" : "ltr"}>
        {(
          [
            { id: "all", fa: "همه", en: "All" },
            { id: "yes", fa: `دارای ${labelFa}`, en: `Has ${labelEn}` },
            { id: "no", fa: `بدون ${labelFa}`, en: `No ${labelEn}` },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={cn(
              "w-full text-start px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer",
              value === opt.id
                ? "bg-primary text-primary-foreground font-medium"
                : "hover:bg-muted text-foreground"
            )}
          >
            {isRtl ? opt.fa : opt.en}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    const updateHeight = () => {
      const el = containerRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      const available = Math.floor(window.innerHeight - top - 88);
      setTableHeight(Math.max(280, available));
    };
    updateHeight();
    const raf = window.requestAnimationFrame(updateHeight);
    const timer = window.setTimeout(updateHeight, 140);
    window.addEventListener("resize", updateHeight);
    const ro = typeof ResizeObserver !== "undefined" && containerRef.current?.parentElement
      ? new ResizeObserver(updateHeight)
      : null;
    if (ro && containerRef.current?.parentElement) {
      ro.observe(containerRef.current.parentElement);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", updateHeight);
      ro?.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={tableHeight ? { height: `${tableHeight}px` } : undefined}
      className={cn(
        "min-h-[280px] w-full min-w-0 max-w-full flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-xs",
        !tableHeight && "h-[calc(100dvh-285px)]"
      )}
      dir={isRtl ? "rtl" : "ltr"}
    >
      {/* Slim Table Toolbar (wraps cleanly on narrow screens so filters are never lost) */}
      <div className="shrink-0 px-3 py-2.5 border-b border-border/70 bg-muted/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Combinable Filters: Tri-State Segmented Controls for Opposite Pairs + Toggle Switches */}
          <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[200px]">
            {/* Logo Tri-State Switch: All | With Logo | No Logo */}
            <div
              className="inline-flex items-center h-7 rounded-lg border border-border/70 bg-background p-0.5 text-[11px] shrink-0"
              role="group"
              aria-label={isRtl ? "فیلتر لوگو" : "Logo filter"}
            >
              <span className="px-1.5 text-[10px] font-semibold text-muted-foreground select-none">
                {isRtl ? "لوگو:" : "Logo:"}
              </span>
              {(
                [
                  { id: "all", fa: "همه", en: "All", count: presetCounts.all },
                  { id: "yes", fa: "دارد", en: "With", count: presetCounts.with_logo },
                  { id: "no", fa: "ندارد", en: "No", count: presetCounts.no_logo },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLogoFilter(opt.id)}
                  className={cn(
                    "h-full px-2 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap",
                    logoFilter === opt.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isRtl ? opt.fa : opt.en}
                  {opt.id !== "all" && (
                    <span className={cn("tabular-nums ms-1 text-[10px]", logoFilter === opt.id ? "opacity-90" : "opacity-60")}>
                      ({formatLocaleNumber(opt.count, isRtl)})
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Info Completeness Tri-State Switch: All | Complete | Incomplete */}
            <div
              className="inline-flex items-center h-7 rounded-lg border border-border/70 bg-background p-0.5 text-[11px] shrink-0"
              role="group"
              aria-label={isRtl ? "فیلتر تکمیل اطلاعات" : "Info completeness filter"}
            >
              <span className="px-1.5 text-[10px] font-semibold text-muted-foreground select-none">
                {isRtl ? "اطلاعات:" : "Info:"}
              </span>
              {(
                [
                  { id: "all", fa: "همه", en: "All", count: presetCounts.all },
                  { id: "complete", fa: "کامل", en: "Full", count: presetCounts.complete },
                  { id: "incomplete", fa: "ناقص", en: "Partial", count: presetCounts.incomplete },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInfoFilter(opt.id)}
                  className={cn(
                    "h-full px-2 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap",
                    infoFilter === opt.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isRtl ? opt.fa : opt.en}
                  {opt.id !== "all" && (
                    <span className={cn("tabular-nums ms-1 text-[10px]", infoFilter === opt.id ? "opacity-90" : "opacity-60")}>
                      ({formatLocaleNumber(opt.count, isRtl)})
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Single-State Combinable Toggle Switches */}
            {(
              [
                {
                  id: "with_website",
                  fa: "دارای سایت",
                  en: "Website",
                  count: presetCounts.with_website,
                  active: websiteFilter === "yes",
                  onToggle: () => setWebsiteFilter((v) => (v === "yes" ? "all" : "yes")),
                },
                {
                  id: "with_phone",
                  fa: "دارای تلفن",
                  en: "Phone",
                  count: presetCounts.with_phone,
                  active: phoneFilter === "yes",
                  onToggle: () => setPhoneFilter((v) => (v === "yes" ? "all" : "yes")),
                },
                {
                  id: "with_email",
                  fa: "دارای ایمیل",
                  en: "Email",
                  count: presetCounts.with_email,
                  active: emailFilter === "yes",
                  onToggle: () => setEmailFilter((v) => (v === "yes" ? "all" : "yes")),
                },
                {
                  id: "target",
                  fa: "هدف (Target)",
                  en: "Target",
                  count: presetCounts.target,
                  active: onlyTarget,
                  onToggle: () => setOnlyTarget((v) => !v),
                },
                {
                  id: "government",
                  fa: "دولتی",
                  en: "Government",
                  count: presetCounts.government,
                  active: onlyGov,
                  onToggle: () => setOnlyGov((v) => !v),
                },
              ]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="switch"
                aria-checked={t.active}
                onClick={t.onToggle}
                className={cn(
                  "shrink-0 h-7 px-2 rounded-lg text-[11px] font-medium transition-all border cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5",
                  t.active
                    ? "bg-primary/12 text-primary border-primary/50 dark:bg-primary/20"
                    : "bg-background text-muted-foreground border-border/70 hover:text-foreground hover:border-border"
                )}
              >
                <span
                  className={cn(
                    "w-5 h-3 rounded-full relative transition-colors shrink-0",
                    t.active ? "bg-primary" : "bg-muted-foreground/30"
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 size-2 rounded-full bg-white transition-all",
                      t.active ? "start-2.5" : "start-0.5"
                    )}
                  />
                </span>
                <span>{isRtl ? t.fa : t.en}</span>
                <span className={cn("tabular-nums text-[10px]", t.active ? "opacity-90" : "opacity-60")}>
                  ({formatLocaleNumber(t.count, isRtl)})
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {loadingAll && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <SpinnerGap className="size-3.5 animate-spin text-primary" />
              </span>
            )}
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetAllFilters}
                className="h-7 px-2 text-xs rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                {isRtl ? "پاکسازی" : "Reset"}
              </Button>
            )}

            {/* Column Visibility */}
            <Popover>
              <PopoverTrigger asChild>
                <Button type="button" variant="outline" size="sm" className="h-7 px-2.5 text-xs rounded-lg gap-1.5 cursor-pointer">
                  <Columns className="size-3.5" />
                  <span>{isRtl ? "ستون‌ها" : "Columns"}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-48 p-2" dir={isRtl ? "rtl" : "ltr"}>
                <div className="space-y-1">
                  {colDefs.map((col) => (
                    <label
                      key={col.key}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted text-xs cursor-pointer"
                    >
                      <Checkbox
                        checked={visibleCols[col.key]}
                        onCheckedChange={(checked) =>
                          setVisibleCols((prev) => ({ ...prev, [col.key]: Boolean(checked) }))
                        }
                      />
                      <span>{isRtl ? col.fa : col.en}</span>
                    </label>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      {/* Scrollable Table Body (Overlay Thin Scrollbar like AdminUsersTable, Infinite Scroll) */}
      <ScrollArea
        dir={isRtl ? "rtl" : "ltr"}
        showHorizontal={true}
        viewportRef={scrollContainerRef}
        className="flex-1 min-h-0"
      >
        <table className="w-full min-w-[760px] text-xs text-start border-collapse">
          <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur-sm border-b border-border text-muted-foreground font-semibold">
            <tr>
              {visibleCols.name && (
                <th className="py-2.5 px-3 text-start min-w-[230px] whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort("name")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    <span>{isRtl ? "نام شرکت" : "Company Name"}</span>
                    {renderSortIcon("name")}
                  </button>
                </th>
              )}

              {visibleCols.type && (
                <th className="py-2.5 px-3 text-start min-w-[130px] whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <span>{isRtl ? "نوع" : "Type"}</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "p-1 rounded hover:bg-muted transition-colors cursor-pointer",
                            activeCategory !== "all" ? "text-primary bg-primary/10" : "text-muted-foreground/70"
                          )}
                          title={isRtl ? "فیلتر نوع (هماهنگ با منوی کناری)" : "Filter Type (Synced with Sidebar)"}
                        >
                          <Funnel className="size-3" weight={activeCategory !== "all" ? "fill" : "regular"} />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-52 p-1.5" dir={isRtl ? "rtl" : "ltr"}>
                        <div className="space-y-0.5">
                          {SIDEBAR_TYPES.map((st) => {
                            const selected = activeCategory === st.key;
                            return (
                              <button
                                key={st.key}
                                type="button"
                                onClick={() => onCategoryChange?.(st.key)}
                                className={cn(
                                  "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer",
                                  selected
                                    ? "bg-primary text-primary-foreground font-medium"
                                    : "hover:bg-muted text-foreground"
                                )}
                              >
                                <span>{isRtl ? st.fa : st.en}</span>
                                <span className={cn("text-[10px] tabular-nums", selected ? "opacity-90" : "text-muted-foreground")}>
                                  {formatLocaleNumber(typeCounts[st.key] || 0, isRtl)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </th>
              )}

              {visibleCols.industry && (
                <th className="py-2.5 px-3 text-start min-w-[150px] whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleSort("industry")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isRtl ? "صنعت" : "Industry"}</span>
                      {renderSortIcon("industry")}
                    </button>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "p-1 rounded hover:bg-muted transition-colors cursor-pointer",
                            industryFilter.length > 0 ? "text-primary bg-primary/10" : "text-muted-foreground/70"
                          )}
                        >
                          <Funnel className="size-3" weight={industryFilter.length > 0 ? "fill" : "regular"} />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-60 p-2 space-y-2" dir={isRtl ? "rtl" : "ltr"}>
                        <Input
                          value={indSearch}
                          onChange={(e) => setIndSearch(e.target.value)}
                          placeholder={isRtl ? "جستجوی صنعت..." : "Search industry..."}
                          className="h-7 text-xs"
                        />
                        <div className="max-h-52 overflow-y-auto space-y-0.5">
                          {industryOptions
                            .filter(([k]) => k.toLowerCase().includes(indSearch.toLowerCase()))
                            .map(([k, cnt]) => (
                              <label key={k} className="flex items-center justify-between gap-2 px-1.5 py-1 rounded hover:bg-muted text-xs cursor-pointer">
                                <span className="flex items-center gap-2 min-w-0">
                                  <Checkbox
                                    checked={industryFilter.includes(k)}
                                    onCheckedChange={() => toggleArr(industryFilter, k, setIndustryFilter)}
                                  />
                                  <span className="truncate">{k}</span>
                                </span>
                                <span className="text-[10px] text-muted-foreground tabular-nums">{cnt}</span>
                              </label>
                            ))}
                        </div>
                        {industryFilter.length > 0 && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setIndustryFilter([])} className="w-full h-7 text-[11px]">
                            {isRtl ? "پاکسازی" : "Clear"}
                          </Button>
                        )}
                      </PopoverContent>
                    </Popover>
                  </div>
                </th>
              )}

              {visibleCols.tags && (
                <th className="py-2.5 px-3 text-start min-w-[140px] whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <span>{isRtl ? "برچسب‌ها" : "Tags"}</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "p-1 rounded hover:bg-muted transition-colors cursor-pointer",
                            tagFilter.length > 0 ? "text-primary bg-primary/10" : "text-muted-foreground/70"
                          )}
                        >
                          <Funnel className="size-3" weight={tagFilter.length > 0 ? "fill" : "regular"} />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-56 p-2 space-y-2" dir={isRtl ? "rtl" : "ltr"}>
                        <Input
                          value={tagSearch}
                          onChange={(e) => setTagSearch(e.target.value)}
                          placeholder={isRtl ? "جستجوی برچسب..." : "Search tag..."}
                          className="h-7 text-xs"
                        />
                        <div className="max-h-52 overflow-y-auto space-y-0.5">
                          {tagOptions
                            .filter(([k]) => k.toLowerCase().includes(tagSearch.toLowerCase()))
                            .map(([k, cnt]) => (
                              <label key={k} className="flex items-center justify-between gap-2 px-1.5 py-1 rounded hover:bg-muted text-xs cursor-pointer">
                                <span className="flex items-center gap-2 min-w-0">
                                  <Checkbox
                                    checked={tagFilter.includes(k)}
                                    onCheckedChange={() => toggleArr(tagFilter, k, setTagFilter)}
                                  />
                                  <span className="truncate">{k}</span>
                                </span>
                                <span className="text-[10px] text-muted-foreground tabular-nums">{cnt}</span>
                              </label>
                            ))}
                        </div>
                        {tagFilter.length > 0 && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setTagFilter([])} className="w-full h-7 text-[11px]">
                            {isRtl ? "پاکسازی" : "Clear"}
                          </Button>
                        )}
                      </PopoverContent>
                    </Popover>
                  </div>
                </th>
              )}

              {visibleCols.city && (
                <th className="py-2.5 px-3 text-start min-w-[110px] whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleSort("city")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isRtl ? "شهر" : "City"}</span>
                      {renderSortIcon("city")}
                    </button>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "p-1 rounded hover:bg-muted transition-colors cursor-pointer",
                            cityFilter.length > 0 ? "text-primary bg-primary/10" : "text-muted-foreground/70"
                          )}
                        >
                          <Funnel className="size-3" weight={cityFilter.length > 0 ? "fill" : "regular"} />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-56 p-2 space-y-2" dir={isRtl ? "rtl" : "ltr"}>
                        <Input
                          value={citySearch}
                          onChange={(e) => setCitySearch(e.target.value)}
                          placeholder={isRtl ? "جستجوی شهر..." : "Search city..."}
                          className="h-7 text-xs"
                        />
                        <div className="max-h-52 overflow-y-auto space-y-0.5">
                          {cityOptions
                            .filter(([k]) => k.toLowerCase().includes(citySearch.toLowerCase()))
                            .slice(0, 120)
                            .map(([k, cnt]) => (
                              <label key={k} className="flex items-center justify-between gap-2 px-1.5 py-1 rounded hover:bg-muted text-xs cursor-pointer">
                                <span className="flex items-center gap-2 min-w-0">
                                  <Checkbox
                                    checked={cityFilter.includes(k)}
                                    onCheckedChange={() => toggleArr(cityFilter, k, setCityFilter)}
                                  />
                                  <span className="truncate">{k}</span>
                                </span>
                                <span className="text-[10px] text-muted-foreground tabular-nums">{cnt}</span>
                              </label>
                            ))}
                        </div>
                        {cityFilter.length > 0 && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setCityFilter([])} className="w-full h-7 text-[11px]">
                            {isRtl ? "پاکسازی" : "Clear"}
                          </Button>
                        )}
                      </PopoverContent>
                    </Popover>
                  </div>
                </th>
              )}

              {visibleCols.contact && (
                <th className="py-2.5 px-3 text-start min-w-[165px] whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleSort("website")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isRtl ? "تماس و وب‌سایت" : "Contact & Web"}</span>
                      {renderSortIcon("website")}
                    </button>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "p-1 rounded hover:bg-muted transition-colors cursor-pointer",
                            websiteFilter !== "all" || phoneFilter !== "all"
                              ? "text-primary bg-primary/10"
                              : "text-muted-foreground/70"
                          )}
                        >
                          <Funnel
                            className="size-3"
                            weight={websiteFilter !== "all" || phoneFilter !== "all" ? "fill" : "regular"}
                          />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-48 p-2 space-y-2.5" dir={isRtl ? "rtl" : "ltr"}>
                        <div className="space-y-1">
                          <div className="text-[10px] font-semibold text-muted-foreground px-1">
                            {isRtl ? "وب‌سایت" : "Website"}
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: "all", fa: "همه", en: "All" },
                                { id: "yes", fa: "دارد", en: "Yes" },
                                { id: "no", fa: "ندارد", en: "No" },
                              ] as const
                            ).map((o) => (
                              <button
                                key={o.id}
                                type="button"
                                onClick={() => setWebsiteFilter(o.id)}
                                className={cn(
                                  "py-1 rounded text-[11px] border cursor-pointer",
                                  websiteFilter === o.id
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "hover:bg-muted border-border/60"
                                )}
                              >
                                {isRtl ? o.fa : o.en}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="text-[10px] font-semibold text-muted-foreground px-1">
                            {isRtl ? "تلفن" : "Phone"}
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: "all", fa: "همه", en: "All" },
                                { id: "yes", fa: "دارد", en: "Yes" },
                                { id: "no", fa: "ندارد", en: "No" },
                              ] as const
                            ).map((o) => (
                              <button
                                key={o.id}
                                type="button"
                                onClick={() => setPhoneFilter(o.id)}
                                className={cn(
                                  "py-1 rounded text-[11px] border cursor-pointer",
                                  phoneFilter === o.id
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "hover:bg-muted border-border/60"
                                )}
                              >
                                {isRtl ? o.fa : o.en}
                              </button>
                            ))}
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </th>
              )}

              {visibleCols.email && (
                <th className="py-2.5 px-3 text-start min-w-[160px] whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleSort("email")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isRtl ? "ایمیل" : "Email"}</span>
                      {renderSortIcon("email")}
                    </button>
                    {renderTriFilter("ایمیل", "Email", emailFilter, setEmailFilter)}
                  </div>
                </th>
              )}

              {visibleCols.contacts && (
                <th className="py-2.5 px-3 text-center w-20 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort("contacts")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    <span>{isRtl ? "مخاطبین" : "Contacts"}</span>
                    {renderSortIcon("contacts")}
                  </button>
                </th>
              )}

              {visibleCols.completeness && (
                <th className="py-2.5 px-3 text-start min-w-[120px] whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleSort("completeness")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>{isRtl ? "تکمیل" : "Completeness"}</span>
                      {renderSortIcon("completeness")}
                    </button>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "p-1 rounded hover:bg-muted transition-colors cursor-pointer",
                            completenessFilter !== "all" ? "text-primary bg-primary/10" : "text-muted-foreground/70"
                          )}
                        >
                          <Funnel className="size-3" weight={completenessFilter !== "all" ? "fill" : "regular"} />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-40 p-1.5" dir={isRtl ? "rtl" : "ltr"}>
                        {(
                          [
                            { id: "all", fa: "همه", en: "All" },
                            { id: "100", fa: "کامل (100%)", en: "Complete (100%)" },
                            { id: "75", fa: "بالا (75-99%)", en: "High (75-99%)" },
                            { id: "50", fa: "متوسط (50-74%)", en: "Medium (50-74%)" },
                            { id: "low", fa: "ناقص (<50%)", en: "Low (<50%)" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCompletenessFilter(opt.id)}
                            className={cn(
                              "w-full text-start px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer",
                              completenessFilter === opt.id
                                ? "bg-primary text-primary-foreground font-medium"
                                : "hover:bg-muted"
                            )}
                          >
                            {isRtl ? opt.fa : opt.en}
                          </button>
                        ))}
                      </PopoverContent>
                    </Popover>
                  </div>
                </th>
              )}

              {visibleCols.actions && (
                <th className="py-2.5 px-3 text-center w-28 whitespace-nowrap">
                  {isRtl ? "عملیات" : "Action"}
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-border/50">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-16 text-center text-muted-foreground text-sm">
                  {isRtl ? "شرکتی با این فیلترها پیدا نشد." : "No companies match the active filters."}
                </td>
              </tr>
            ) : (
              visibleRows.map((c) => {
                const title = getCustomerTitle(c, isRtl);
                const subtitle = getCustomerSubtitle(c, isRtl);
                const initials = getInitials(title);
                const tone = getAvatarTone(String(c.id || title));
                const comp = getCompleteness(c);
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCustomer(c)}
                    className="hover:bg-muted/40 transition-colors cursor-pointer"
                  >
                    {visibleCols.name && (
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            onClick={(e) => {
                              if (isAdmin) {
                                e.stopPropagation();
                                onEditLogo(c);
                              }
                            }}
                            className={cn(
                              "size-9 rounded-full border flex items-center justify-center shrink-0 text-[11px] font-bold tracking-tight select-none transition-transform",
                              tone,
                              isAdmin && "hover:scale-105 hover:border-primary"
                            )}
                            title={isAdmin ? (isRtl ? "کلیک برای ویرایش لوگو" : "Click to edit logo") : undefined}
                          >
                            {initials}
                          </div>
                          <div className={cn("min-w-0 flex-1", isRtl ? "text-right" : "text-left")}>
                            <div className="font-semibold text-foreground leading-snug truncate max-w-[270px]">
                              {effectiveSearch ? highlightText(title, effectiveSearch) : title}
                            </div>
                            {subtitle && (
                              <div className={cn("text-[11px] text-muted-foreground truncate max-w-[270px]", isRtl ? "text-right" : "text-left")}>
                                {effectiveSearch ? highlightText(subtitle, effectiveSearch) : subtitle}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    )}

                    {visibleCols.type && (
                      <td className="py-2 px-3">
                        <div className="flex flex-wrap gap-1 max-w-[160px]">
                          {getCustomerCategoryKeys(c).slice(0, 2).map((tk) => {
                            const lbl = SIDEBAR_TYPE_LABELS.get(tk);
                            return (
                              <Badge
                                key={tk}
                                variant={activeCategory === tk ? "default" : "secondary"}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onCategoryChange?.(tk);
                                }}
                                className="text-[10px] px-1.5 py-0 font-normal cursor-pointer"
                              >
                                {lbl ? (isRtl ? lbl.fa : lbl.en) : tk}
                              </Badge>
                            );
                          })}
                        </div>
                      </td>
                    )}

                    {visibleCols.industry && (
                      <td className="py-2 px-3 text-muted-foreground whitespace-nowrap">
                        {c.industry || "—"}
                      </td>
                    )}

                    {visibleCols.tags && (
                      <td className="py-2 px-3">
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {(c.tags || []).slice(0, 3).map((t) => (
                            <Badge key={t} variant="secondary" className="text-[10px] px-1.5 py-0 font-normal">
                              {t}
                            </Badge>
                          ))}
                          {(c.tags || []).length > 3 && (
                            <Badge variant="outline" className="text-[10px] px-1 py-0">
                              +{(c.tags || []).length - 3}
                            </Badge>
                          )}
                        </div>
                      </td>
                    )}

                    {visibleCols.city && (
                      <td className="py-2 px-3 text-muted-foreground whitespace-nowrap">
                        {c.city ? (effectiveSearch ? highlightText(c.city, effectiveSearch) : c.city) : "—"}
                      </td>
                    )}

                    {visibleCols.contact && (
                      <td className="py-2 px-3 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5 items-start">
                          {c.website ? (
                            <a
                              href={c.website.startsWith("http") ? c.website : `https://${c.website}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              dir="ltr"
                              className="text-primary hover:underline truncate block max-w-[175px] text-[11px] font-medium"
                            >
                              {c.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                            </a>
                          ) : (
                            <span className="text-[11px] text-muted-foreground/50">—</span>
                          )}
                          {c.tel_code1 ? (
                            <span className="tabular-nums text-[11px] text-muted-foreground" dir="ltr">
                              {c.tel_code1}
                            </span>
                          ) : (
                            <span className="text-[10px] text-muted-foreground/40">—</span>
                          )}
                        </div>
                      </td>
                    )}

                    {visibleCols.email && (
                      <td className="py-2 px-3 whitespace-nowrap text-muted-foreground" dir="ltr">
                        <span className="truncate block max-w-[180px]">{c.email || "—"}</span>
                      </td>
                    )}

                    {visibleCols.contacts && (
                      <td className="py-2 px-3 text-center tabular-nums text-muted-foreground">
                        {c.contacts_count || 0}
                      </td>
                    )}

                    {visibleCols.completeness && (
                      <td className="py-2 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2 min-w-[90px]">
                          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                comp >= 95
                                  ? "bg-emerald-500"
                                  : comp >= 70
                                  ? "bg-primary"
                                  : comp >= 45
                                  ? "bg-amber-500"
                                  : "bg-destructive"
                              )}
                              style={{ width: `${comp}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-medium tabular-nums text-muted-foreground w-8 text-end">
                            {comp}%
                          </span>
                        </div>
                      </td>
                    )}

                    {visibleCols.actions && (
                      <td className="py-2 px-3">
                        <div className="flex items-center justify-center gap-1">
                          <Link
                            href={`/customers?tab=phonebook&company=${encodeURIComponent(title)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="size-7 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 flex items-center justify-center transition-colors"
                            title={isRtl ? "دفترچه تلفن" : "Phonebook"}
                          >
                            <BookOpen className="size-3.5" />
                          </Link>
                          {isAdmin && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditCustomer(c);
                              }}
                              className="size-7 p-0 rounded-lg text-amber-600 hover:bg-amber-500/10 dark:text-amber-400 cursor-pointer"
                              title={isRtl ? "ویرایش" : "Edit"}
                            >
                              <PencilSimple className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        {hasMoreRows && (
          <div
            ref={loadMoreRef}
            className="py-3 text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1.5"
          >
            <SpinnerGap className="size-3.5 animate-spin text-primary" />
            <span>
              {isRtl
                ? `اسکرول برای نمایش ${formatLocaleNumber(sortedRows.length - visibleRows.length, true)} مورد دیگر...`
                : `Scroll to load ${sortedRows.length - visibleRows.length} more...`}
            </span>
          </div>
        )}
      </ScrollArea>

      {/* Slim Pinned Status Footer */}
      <div className="shrink-0 px-3 py-2 border-t border-border/70 bg-muted/20 flex items-center justify-between gap-2 text-xs">
        <div className="text-muted-foreground tabular-nums">
          {isRtl
            ? `نمایش ${formatLocaleNumber(visibleRows.length, true)} از ${formatLocaleNumber(sortedRows.length, true)} شرکت`
            : `Showing ${visibleRows.length} of ${sortedRows.length} companies`}
        </div>
        {hasMoreRows ? (
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => Math.min(sortedRows.length, prev + 100))}
            className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
          >
            {isRtl ? "بارگذاری ۱۰۰ مورد بیشتر" : "Load 100 more"}
          </button>
        ) : (
          <span className="text-[11px] text-muted-foreground/70">
            {isRtl ? "همه موارد نمایش داده شد" : "All loaded"}
          </span>
        )}
      </div>
    </div>
  );
}
