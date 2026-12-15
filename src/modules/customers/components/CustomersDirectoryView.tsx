// src/modules/customers/components/CustomersDirectoryView.tsx
"use client";

import React, { useState, useEffect, useMemo, useTransition, useRef, useCallback } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Buildings as Building2, MagnifyingGlass as Search, Plus, Globe, Phone, MapPin, ArrowSquareOut as ExternalLink, GridFour as LayoutGrid, List, Briefcase, Image as ImageIcon, SpinnerGap as Loader2, ArrowsClockwise as RefreshCw, PencilSimple as Pencil, Factory, AddressBook as BookUser, X, DownloadSimple } from "@phosphor-icons/react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Combobox } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { highlightText } from "@/lib/smart-search";
import { toast } from "sonner";
import { customersService } from "../services/customers.service";
import {
  getCustomerDisplayName,
  getCustomerDisplaySubtitle,
  getCustomerDisplayIndustry,
  getCustomerDisplayCity,
  getCustomerDisplayProcessBadge,
} from "../utils/customer-translations";
import type { Customer, CustomersListResponse } from "../types/customers.types";
import { AddCustomerModal } from "./AddCustomerModal";
import { CustomerDetailModal } from "./CustomerDetailModal";
import { EditCustomerModal } from "./EditCustomerModal";
import { EditLogoDialog, detectImageNeedsDarkBg, type LogoBgMode } from "./EditLogoDialog";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { formatLocaleNumber } from "@/lib/format-number";
import { downloadLogo } from "../utils/download-logo";

const PAGE_SIZE = 48;

function CustomerCardLogo({
  logoUrl,
  initialDarkBg,
  bgMode,
  displayName,
  abbrv,
}: {
  logoUrl?: string | null;
  initialDarkBg?: boolean;
  bgMode?: LogoBgMode | null;
  displayName: string;
  abbrv?: string | null;
}) {
  const [autoDarkBg, setAutoDarkBg] = useState(Boolean(initialDarkBg));
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setAutoDarkBg(Boolean(initialDarkBg));
    setImgFailed(false);
  }, [logoUrl, initialDarkBg]);

  const effectiveDarkBg =
    bgMode === "dark" ? true : bgMode === "light" ? false : autoDarkBg;

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (bgMode === "light" || bgMode === "dark" || autoDarkBg || !logoUrl) return;
    if (detectImageNeedsDarkBg(e.currentTarget, logoUrl)) {
      setAutoDarkBg(true);
    }
  };

  return (
    <div
      className={cn(
        "w-full h-36 sm:h-40 rounded-xl sm:rounded-2xl border border-border/70 p-4 sm:p-5 flex items-center justify-center overflow-hidden shadow-2xs group-hover:border-primary/40 group-hover:shadow-xs transition-all",
        effectiveDarkBg ? "bg-slate-900 dark:bg-zinc-950" : "bg-white dark:bg-zinc-900"
      )}
    >
      {logoUrl && !imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt={displayName}
          onLoad={handleLoad}
          onError={() => setImgFailed(true)}
          className="max-h-24 sm:max-h-28 max-w-[85%] object-contain transition-transform duration-200 group-hover:scale-105 select-none"
          loading="lazy"
        />
      ) : logoUrl && imgFailed ? (
        <div className="flex flex-col items-center justify-center text-center gap-1.5 text-destructive/80">
          <ImageIcon className="size-8" />
          <span className="text-[11px] font-semibold uppercase tracking-wider">Load Error</span>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center gap-1.5 text-muted-foreground/70">
          <ImageIcon className="size-8 opacity-60" />
          <span className="text-[11px] font-semibold uppercase tracking-wider">No Image</span>
          {abbrv && (
            <span className="text-[10px] font-mono text-muted-foreground/50">{abbrv}</span>
          )}
        </div>
      )}
    </div>
  );
}

export interface CustomersDirectoryViewProps {
  isAdmin?: boolean;
  initialIndustry?: string;
  compactStickyHeader?: boolean;
  hideIndustryFilter?: boolean;
  titleOverride?: string;
  onNavigateToCreate?: () => void;
  onCustomerUpdated?: (customer: Customer) => void;
}

export function CustomersDirectoryView({
  isAdmin: propIsAdmin,
  initialIndustry,
  compactStickyHeader = false,
  hideIndustryFilter = false,
  titleOverride,
  onNavigateToCreate,
  onCustomerUpdated,
}: CustomersDirectoryViewProps = {}) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const cachedInitial = useMemo(() => {
    return customersService.getCachedCustomers({ limit: PAGE_SIZE, offset: 0 });
  }, []);

  const [customers, setCustomers] = useState<Customer[]>(() => cachedInitial?.items || []);
  const [totalCount, setTotalCount] = useState(() => cachedInitial?.total || 0);
  const [industriesList, setIndustriesList] = useState<{ name: string; count: number }[]>(() => cachedInitial?.industries || []);
  const [citiesList, setCitiesList] = useState<string[]>(() => cachedInitial?.cities || []);
  const [isLoading, setIsLoading] = useState(() => !cachedInitial);
  const [isPending, startTransition] = useTransition();

  const searchParams = useSearchParams();
  const urlSearch = searchParams.get("search");

  // Filters
  const [search, setSearch] = useState(() => urlSearch || "");
  const [selectedIndustry, setSelectedIndustry] = useState<string>(() => initialIndustry || "ALL");
  const [selectedCity, setSelectedCity] = useState<string>("ALL");
  const [onlyWithLogo, setOnlyWithLogo] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  useEffect(() => {
    setSelectedIndustry(initialIndustry || "ALL");
  }, [initialIndustry]);

  useEffect(() => {
    if (urlSearch !== null && urlSearch !== undefined && urlSearch !== search) {
      setSearch(urlSearch);
    }
  }, [urlSearch]);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [editingLogoCustomer, setEditingLogoCustomer] = useState<Customer | null>(null);

  const { user } = useAuth();
  const isAdmin = propIsAdmin ?? Boolean(user && (user.role === "admin" || user.role === "superadmin"));

  const handleCustomerUpdatedInternal = (updated: Customer) => {
    setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    if (detailCustomer?.id === updated.id) {
      setDetailCustomer(updated);
    }
    onCustomerUpdated?.(updated);
  };

  // Pagination offset
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCsv = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const res = await customersService.getCustomers({
        search: search.trim() || undefined,
        industry: selectedIndustry !== "ALL" ? selectedIndustry : undefined,
        city: selectedCity !== "ALL" ? selectedCity : undefined,
        has_logo: onlyWithLogo ? true : undefined,
        limit: 2500,
        offset: 0,
      });
      const rows = res.items || [];
      if (rows.length === 0) {
        toast.info(isRtl ? "موردی برای خروجی یافت نشد" : "No records to export");
        return;
      }
      const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const header = ["English Name", "Persian Name", "Industry", "City", "Website", "Tel", "National ID"].join(",");
      const body = rows.map((c) =>
        [
          esc(c.company_name_en),
          esc(c.persian_title_fa),
          esc(c.industry),
          esc(c.city),
          esc(c.website),
          esc(c.tel_code1),
          esc(c.national_id_number),
        ].join(",")
      );
      const csv = "\uFEFF" + [header, ...body].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `esp-customers-${selectedIndustry === "ALL" ? "all" : selectedIndustry.toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(isRtl ? `خروجی ${formatLocaleNumber(rows.length, true)} رکورد دریافت شد` : `Exported ${rows.length} records`);
    } catch {
      toast.error(isRtl ? "خطا در دریافت خروجی" : "Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  // Initial and filtered load
  const loadCustomers = async (
    currentSearch: string,
    currentInd: string,
    currentCity: string,
    withLogo: boolean,
    loadMore = false,
    newOffset = 0
  ) => {
    const isUnfilteredInitial = !currentSearch.trim() && currentInd === "ALL" && currentCity === "ALL" && !withLogo && newOffset === 0;
    const hasCache = isUnfilteredInitial && Boolean(cachedInitial);

    if (loadMore) {
      setIsLoadingMore(true);
    } else if (!hasCache) {
      setIsLoading(true);
    }

    try {
      const res = await customersService.getCustomers({
        search: currentSearch.trim() || undefined,
        industry: currentInd !== "ALL" ? currentInd : undefined,
        city: currentCity !== "ALL" ? currentCity : undefined,
        has_logo: withLogo ? true : undefined,
        limit: PAGE_SIZE,
        offset: newOffset,
      });

      if (loadMore) {
        setCustomers((prev) => [...prev, ...res.items]);
      } else {
        setCustomers(res.items);
      }

      setTotalCount(res.total);
      if (res.industries?.length > 0) setIndustriesList(res.industries);
      if (res.cities?.length > 0) setCitiesList(res.cities);

      const nextOffset = newOffset + res.items.length;
      setOffset(nextOffset);
      setHasMore(nextOffset < res.total);
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در دریافت فهرست کارفرمایان" : "Failed to load customers"));
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  // Debounced search & filter trigger
  useEffect(() => {
    const handler = setTimeout(() => {
      startTransition(() => {
        loadCustomers(search, selectedIndustry, selectedCity, onlyWithLogo, false, 0);
      });
    }, 250);

    return () => clearTimeout(handler);
  }, [search, selectedIndustry, selectedCity, onlyWithLogo]);

  const handleCustomerAdded = (newCustomer: Customer) => {
    setCustomers((prev) => [newCustomer, ...prev]);
    setTotalCount((prev) => prev + 1);
  };

  const loadMoreSentinelRef = useRef<HTMLDivElement>(null);

  const handleLoadMore = useCallback(() => {
    if (isLoadingMore || !hasMore || isLoading) return;
    loadCustomers(search, selectedIndustry, selectedCity, onlyWithLogo, true, offset);
  }, [isLoadingMore, hasMore, isLoading, search, selectedIndustry, selectedCity, onlyWithLogo, offset]);

  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isLoadingMore && !isLoading) {
          handleLoadMore();
        }
      },
      { rootMargin: "320px 0px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, isLoading, handleLoadMore]);

  return (
    <div className="space-y-5 w-full" dir={isRtl ? "rtl" : "ltr"}>
      {compactStickyHeader ? (
        <div className="sticky top-[var(--header-height)] z-20 -mx-4 px-4 sm:-mx-8 sm:px-8 pt-3 pb-3 bg-panel/80 dark:bg-background/80 backdrop-blur-xl border-t-0 border-b border-border/35 space-y-2.5 [backface-visibility:hidden] will-change-[backdrop-filter]">
          {/* Compact Title + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
                {titleOverride || (isRtl ? "فهرست مشتریان" : "Clients Directory")}
              </h1>
              <Badge variant="secondary" className={cn("text-xs tabular-nums shrink-0", isRtl && "fa-num")}>
                {formatLocaleNumber(totalCount, isRtl)}
              </Badge>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                disabled={isExporting}
                className="h-8 rounded-lg text-xs gap-1.5 px-3 cursor-pointer"
              >
                {isExporting ? <Loader2 className="size-3.5 animate-spin" /> : <DownloadSimple className="size-3.5" />}
                <span>{isRtl ? "خروجی اکسل" : "Export"}</span>
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (onNavigateToCreate) {
                    onNavigateToCreate();
                  } else {
                    setIsAddModalOpen(true);
                  }
                }}
                className="h-8 rounded-lg text-xs font-semibold gap-1.5 px-3 cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>{isRtl ? "افزودن" : "Add New"}</span>
              </Button>
            </div>
          </div>

          {/* Compact Search & Filters Row (uniform h-9 height) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1 w-full">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isRtl
                    ? "جستجو در نام، شهر، شناسه ملی..."
                    : "Search by name, city, national ID..."
                }
                className="ps-9 pe-8 h-9 text-xs rounded-lg bg-background"
              />
              {search && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setSearch("")}
                  className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground hover:text-foreground rounded-md cursor-pointer"
                >
                  <X className="size-3" />
                </Button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => setOnlyWithLogo(!onlyWithLogo)}
              className={cn(
                "h-9 rounded-lg text-xs gap-1.5 px-3 shrink-0 w-full sm:w-auto cursor-pointer border-input",
                onlyWithLogo
                  ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary dark:bg-primary/15 dark:hover:bg-primary/20"
                  : "bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              <ImageIcon className="size-3.5" />
              <span>{isRtl ? "دارای لوگو" : "With Logo"}</span>
            </Button>

            <div className="flex items-center h-9 rounded-lg border border-border p-0.5 bg-muted/30 shrink-0 gap-0.5">
              <Button
                type="button"
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => setViewMode("grid")}
                className="h-full w-8 rounded-md cursor-pointer"
                title={isRtl ? "نمایش شبکه‌ای" : "Grid View"}
              >
                <LayoutGrid className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant={viewMode === "table" ? "default" : "ghost"}
                size="icon-xs"
                onClick={() => setViewMode("table")}
                className="h-full w-8 rounded-md cursor-pointer"
                title={isRtl ? "نمایش جدول" : "Table View"}
              >
                <List className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Top Banner / Hero Card */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/60 backdrop-blur-sm p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                <Building2 className="size-3.5" />
                <span>{isRtl ? "بانک اطلاعات کارفرمایان و کارخانجات" : "Enterprise Client Directory"}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {isRtl ? "فهرست کارفرمایان و مشتریان صنعتی" : "Clients & Industrial Customers"}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
                {isRtl
                  ? "مرجع رسمی کارفرمایان صنایع نفت، گاز، پتروشیمی، پالایشگاهی، فولاد، نیروگاهی و تجهیزات فرآیندی طرف قرارداد یورو اسلات پارس."
                  : "Official directory of industrial clients across Oil, Gas, Petrochemical, Steel, Power Plant, and Process Equipment."}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={() => {
                  if (onNavigateToCreate) {
                    onNavigateToCreate();
                  } else {
                    setIsAddModalOpen(true);
                  }
                }}
                className="rounded-xl h-11 px-5 text-sm font-semibold gap-2 shadow-lg shadow-primary/20"
              >
                <Plus className="size-4" />
                <span>{isRtl ? "افزودن کارفرمای جدید" : "Add New Client"}</span>
              </Button>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl border border-border/80 bg-background/80 shadow-2xs space-y-1">
              <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Building2 className="size-3.5 text-primary" />
                <span>{isRtl ? "کل کارفرمایان ثبت‌شده" : "Total Clients"}</span>
              </div>
              <div className={cn("text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
                {formatLocaleNumber(totalCount, isRtl)}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-border/80 bg-background/80 shadow-2xs space-y-1">
              <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Briefcase className="size-3.5 text-amber-500" />
                <span>{isRtl ? "تعداد صنایع" : "Industries"}</span>
              </div>
              <div className={cn("text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
                {formatLocaleNumber(industriesList.length, isRtl)}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-border/80 bg-background/80 shadow-2xs space-y-1">
              <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <MapPin className="size-3.5 text-emerald-500" />
                <span>{isRtl ? "شهرهای تحت پوشش" : "Covered Cities"}</span>
              </div>
              <div className={cn("text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
                {formatLocaleNumber(citiesList.length, isRtl)}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-border/80 bg-background/80 shadow-2xs space-y-1">
              <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <ImageIcon className="size-3.5 text-sky-500" />
                <span>{isRtl ? "دارای نشان / لوگو" : "With Logo"}</span>
              </div>
              <div className={cn("text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
                {formatLocaleNumber(440, isRtl)}+
              </div>
            </div>
          </div>
        </div>
        {/* Search & Filter Toolbar */}
        <div className="p-4 rounded-2xl border border-border bg-card shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 w-full">
              <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isRtl
                    ? "جستجو در نام فارسی، نام انگلیسی، شهر، شناسه ملی یا کد اقتصادی..."
                    : "Search by company title, English name, city, national ID..."
                }
                className="ps-10 pe-10 h-11 text-sm rounded-xl bg-background"
              />
              {search && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setSearch("")}
                  className="absolute end-2 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-foreground rounded-lg cursor-pointer"
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>

            {/* City Filter */}
            <div className="w-full sm:w-48">
              <Combobox
                value={selectedCity}
                onChange={setSelectedCity}
                size="lg"
                options={[
                  { value: "ALL", label: isRtl ? "همه شهرها" : "All Cities" },
                  ...citiesList.map((cty) => ({
                    value: cty,
                    label: getCustomerDisplayCity(cty, isRtl) || cty,
                  })),
                ]}
              />
            </div>

            {/* Logo Toggle */}
            <Button
              type="button"
              variant={onlyWithLogo ? "default" : "outline"}
              onClick={() => setOnlyWithLogo(!onlyWithLogo)}
              className="h-11 rounded-xl text-xs gap-1.5 px-3.5 shrink-0 w-full sm:w-auto"
            >
              <ImageIcon className="size-3.5" />
              <span>{isRtl ? "فقط دارای لوگو" : "With Logo Only"}</span>
            </Button>

            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl border border-border p-1 bg-muted/30 shrink-0 gap-1">
              <Button
                type="button"
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="icon-sm"
                onClick={() => setViewMode("grid")}
                className="size-8 rounded-lg cursor-pointer"
                title={isRtl ? "نمایش شبکه‌ای" : "Grid View"}
              >
                <LayoutGrid className="size-4" />
              </Button>
              <Button
                type="button"
                variant={viewMode === "table" ? "default" : "ghost"}
                size="icon-sm"
                onClick={() => setViewMode("table")}
                className="size-8 rounded-lg cursor-pointer"
                title={isRtl ? "نمایش جدول" : "Table View"}
              >
                <List className="size-4" />
              </Button>
            </div>
          </div>

          {/* Industry Pills */}
          {!hideIndustryFilter && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
              <Button
                type="button"
                variant={selectedIndustry === "ALL" ? "default" : "outline"}
                size="xs"
                onClick={() => setSelectedIndustry("ALL")}
                className="rounded-full text-xs font-medium shrink-0 h-7 px-3 tabular-nums cursor-pointer"
              >
                {isRtl ? "همه صنایع" : "All Industries"} ({formatLocaleNumber(totalCount, isRtl)})
              </Button>
              {industriesList.slice(0, 10).map((ind) => (
                <Button
                  key={ind.name}
                  type="button"
                  variant={selectedIndustry === ind.name ? "default" : "outline"}
                  size="xs"
                  onClick={() => setSelectedIndustry(ind.name)}
                  className="rounded-full text-xs font-medium shrink-0 h-7 px-3 tabular-nums cursor-pointer"
                >
                  {getCustomerDisplayIndustry(ind.name, isRtl) || ind.name} ({formatLocaleNumber(ind.count, isRtl)})
                </Button>
              ))}
            </div>
          )}
        </div>
        </>
      )}

        {/* Results Header */}
        <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
          <div>
            {isRtl ? (
              <span>
                نمایش <strong>{customers.length}</strong> از <strong>{totalCount}</strong> کارفرما
              </span>
            ) : (
              <span>
                Showing <strong>{customers.length}</strong> of <strong>{totalCount}</strong> clients
              </span>
            )}
          </div>
          {isLoading && (
            <div className="flex items-center gap-1.5 text-primary">
              <Loader2 className="size-3.5 animate-spin" />
              <span>{isRtl ? "در حال دریافت داده‌ها..." : "Loading data..."}</span>
            </div>
          )}
        </div>

        {/* Empty State */}
        {!isLoading && customers.length === 0 && (
          <div className="p-12 text-center border border-dashed border-border rounded-2xl bg-card/50 space-y-4">
            <div className="size-14 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <Building2 className="size-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">
                {isRtl ? "کارفرمایی با این مشخصات یافت نشد" : "No clients match your criteria"}
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {isRtl
                  ? "می‌توانید عبارت جستجو را تغییر دهید یا کارفرمای جدیدی به سامانه اضافه کنید."
                  : "Try adjusting your search filters or add a new client to the directory."}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setSelectedIndustry("ALL");
                  setSelectedCity("ALL");
                  setOnlyWithLogo(false);
                }}
                className="rounded-xl text-xs h-9"
              >
                {isRtl ? "پاکسازی فیلترها" : "Reset Filters"}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (onNavigateToCreate) {
                    onNavigateToCreate();
                  } else {
                    setIsAddModalOpen(true);
                  }
                }}
                className="rounded-xl text-xs h-9 gap-1.5"
              >
                <Plus className="size-3.5" />
                <span>{isRtl ? "افزودن کارفرمای جدید" : "Add Customer"}</span>
              </Button>
            </div>
          </div>
        )}

        {/* Grid View */}
        {viewMode === "grid" && customers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {customers.map((c) => {
              const displayName = getCustomerDisplayName(c, isRtl);
              const displaySubtitle = getCustomerDisplaySubtitle(c, isRtl);
              const badge = getCustomerDisplayProcessBadge(c, isRtl);
              const displayCity = getCustomerDisplayCity(c.city, isRtl);

              return (
                <div
                  key={c.id}
                  onClick={() => setDetailCustomer(c)}
                  className="group rounded-2xl border border-border/80 hover:border-primary/50 bg-card p-4 sm:p-5 flex flex-col justify-between transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer text-start relative overflow-hidden"
                >
                  <div className="space-y-4">
                    {/* 1. Holdings-Style Large Crisp Logo Showcase with Auto Dark BG & Hover Actions */}
                    <div className="relative group/logo-thumb w-full">
                      <CustomerCardLogo
                        logoUrl={c.logo_url}
                        initialDarkBg={Boolean(c.logo_dark_bg)}
                        bgMode={c.logo_bg_mode}
                        displayName={displayName}
                        abbrv={c.company_abbrv}
                      />

                      {/* Admin-Only Quick Edit Logo Button */}
                      {isAdmin && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingLogoCustomer(c);
                          }}
                          className="size-7 rounded-lg absolute top-2.5 start-2.5 bg-background/90 backdrop-blur-xs border border-border shadow-xs opacity-0 group-hover:opacity-100 hover:bg-primary hover:text-primary-foreground transition-all cursor-pointer z-10"
                          title={isRtl ? "ویرایش لوگو (ادمین)" : "Edit Logo (Admin)"}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                      )}

                      {/* Quick Logo Download Button */}
                      {c.logo_url && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon-xs"
                          onClick={async (e) => {
                            e.stopPropagation();
                            const ok = await downloadLogo(c.logo_url || "", displayName);
                            if (ok) {
                              toast.success(isRtl ? "لوگو با موفقیت دانلود شد." : "Logo downloaded successfully.");
                            }
                          }}
                          className="size-7 rounded-lg absolute top-2.5 end-2.5 bg-background/90 backdrop-blur-xs border border-border shadow-xs opacity-0 group-hover:opacity-100 hover:bg-primary hover:text-primary-foreground transition-all cursor-pointer z-10"
                          title={isRtl ? "دانلود فایل باکیفیت لوگو" : "Download Logo"}
                        >
                          <DownloadSimple className="size-3.5" />
                        </Button>
                      )}
                    </div>

                    {/* 2. Badges & City */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      {badge && (
                        <Badge
                          variant={badge.isPetro ? "outline" : "secondary"}
                          className={cn(
                            "text-[10px] sm:text-[10.5px] px-2.5 py-0.5 max-w-[180px] truncate font-medium",
                            badge.isPetro && "bg-primary/10 text-primary border-primary/30 font-semibold gap-1"
                          )}
                          title={badge.label}
                        >
                          {badge.isPetro && <Factory className="size-3 shrink-0" />}
                          <span className="truncate">{badge.label}</span>
                        </Badge>
                      )}
                      {displayCity && (
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium ms-auto">
                          <MapPin className="size-3 text-muted-foreground/80 shrink-0" />
                          <span className="truncate max-w-[150px]">{highlightText(displayCity, search)}</span>
                        </span>
                      )}
                    </div>

                    {/* 3. Company Titles & Multi-Category Tags */}
                    <div className="space-y-1">
                      <h3 className="text-sm sm:text-base font-bold text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                        {highlightText(displayName, search)}
                      </h3>
                      {displaySubtitle && (
                        <p className="text-xs text-muted-foreground font-sans line-clamp-1">
                          {highlightText(displaySubtitle, search)}
                        </p>
                      )}
                      {Array.isArray(c.tags) && c.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1.5">
                          {c.tags.slice(0, 3).map((tag) => (
                            <Badge
                              key={tag}
                              variant="outline"
                              className="text-[10px] px-1.5 py-0 h-5 font-normal bg-muted/40 border-border/60 text-muted-foreground"
                            >
                              {tag}
                            </Badge>
                          ))}
                          {c.tags.length > 3 && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-1.5 py-0 h-5 font-normal bg-muted/30 border-border/60 text-muted-foreground"
                            >
                              +{c.tags.length - 3}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer: Quick Info & Action */}
                  <div className="pt-3.5 mt-4 border-t border-border/60 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      {c.website && (
                        <a
                          href={c.website.startsWith("http") ? c.website : `https://${c.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                          title={c.website}
                        >
                          <Globe className="size-3.5" />
                        </a>
                      )}
                      {c.tel_code1 && (
                        <a
                          href={`tel:${c.tel_code1.replace(/[^0-9+]/g, "")}`}
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10 transition-colors"
                          title={c.tel_code1}
                        >
                          <Phone className="size-3.5" />
                        </a>
                      )}
                      <Link
                        href={`/customers?tab=phonebook&company=${encodeURIComponent(displayName)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                        title={isRtl ? "دفترچه تلفن و مخاطبین شرکت" : "Company Contacts in Phonebook"}
                      >
                        <BookUser className="size-3.5 text-primary" />
                      </Link>
                    </div>

                    <div className="flex items-center gap-3">
                      {isAdmin && (
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingCustomer(c);
                          }}
                          className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                          title={isRtl ? "ویرایش مشخصات کارفرما (ادمین)" : "Edit Client Details (Admin)"}
                        >
                          <Pencil className="size-3" />
                          <span>{isRtl ? "ویرایش" : "Edit"}</span>
                        </span>
                      )}
                      <span className="text-xs font-semibold text-primary group-hover:underline flex items-center gap-1">
                        <span>{isRtl ? "مشاهده جزئیات" : "View Details"}</span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Table View */}
        {viewMode === "table" && customers.length > 0 && (
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold">
                  <tr>
                    <th className="py-3 px-4 text-start">{isRtl ? "لوگو" : "Logo"}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? "نام شرکت" : "Company Name"}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? "نام تجاری / حوزه" : "Abbrv / Category"}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? "صنعت" : "Industry"}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? "شهر" : "City"}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? "وب‌سایت" : "Website"}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? "تماس" : "Phone"}</th>
                    <th className="py-3 px-4 text-center">{isRtl ? "عملیات" : "Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {customers.map((c) => {
                    const displayName = getCustomerDisplayName(c, isRtl);
                    const displayCity = getCustomerDisplayCity(c.city, isRtl);
                    const badge = getCustomerDisplayProcessBadge(c, isRtl);
                    const displaySubtitle = getCustomerDisplaySubtitle(c, isRtl);

                    return (
                      <tr
                        key={c.id}
                        onClick={() => setDetailCustomer(c)}
                        className="hover:bg-muted/30 transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 px-4">
                          <div className="size-10 rounded-lg border border-border/80 bg-white dark:bg-zinc-900 p-1 flex items-center justify-center shrink-0 shadow-2xs">
                            {c.logo_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={c.logo_url}
                                alt={displayName}
                                className="object-contain size-full"
                                loading="lazy"
                              />
                            ) : (
                              <Building2 className="size-4 text-muted-foreground/60" />
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 font-bold text-foreground">
                          {highlightText(displayName, search)}
                        </td>
                        <td className="py-2.5 px-4 font-sans text-muted-foreground">
                          {displaySubtitle ? highlightText(displaySubtitle, search) : "—"}
                        </td>
                        <td className="py-2.5 px-4">
                          {badge ? (
                            <Badge
                              variant={badge.isPetro ? "outline" : "secondary"}
                              className={cn(
                                "text-[10px]",
                                badge.isPetro && "bg-primary/10 text-primary border-primary/30 font-semibold gap-1"
                              )}
                            >
                              {badge.isPetro && <Factory className="size-3" />}
                              <span>{badge.label}</span>
                            </Badge>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-muted-foreground">{displayCity ? highlightText(displayCity, search) : "—"}</td>
                        <td className="py-2.5 px-4 text-xs font-sans">
                          {c.website ? (
                            <a
                              href={c.website.startsWith("http") ? c.website : `https://${c.website}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-primary hover:underline flex items-center gap-1"
                            >
                              <span className="truncate max-w-[120px] block">{c.website.replace("https://", "").replace("http://", "")}</span>
                              <ExternalLink className="size-3 shrink-0" />
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-xs tabular-nums" dir="ltr">
                          {c.tel_code1 || "—"}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Link
                              href={`/customers?tab=phonebook&company=${encodeURIComponent(displayName)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="size-7 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 flex items-center justify-center transition-colors"
                              title={isRtl ? "مخاطبین شرکت در دفترچه تلفن" : "Company Contacts in Phonebook"}
                            >
                              <BookUser className="size-3.5" />
                            </Link>
                            {isAdmin && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingCustomer(c);
                                }}
                                className="h-7 text-xs rounded-lg px-2 text-amber-600 hover:bg-amber-500/10 dark:text-amber-400 gap-1"
                                title={isRtl ? "ویرایش کارفرما (ادمین)" : "Edit Customer (Admin)"}
                              >
                                <Pencil className="size-3" />
                                <span>{isRtl ? "ویرایش" : "Edit"}</span>
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailCustomer(c);
                              }}
                              className="h-7 text-xs rounded-lg px-2 text-primary"
                            >
                              {isRtl ? "جزئیات" : "View"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Infinite Scroll Sentinel */}
        {hasMore && (
          <div
            ref={loadMoreSentinelRef}
            className="pt-6 pb-2 flex items-center justify-center min-h-[48px] text-xs text-muted-foreground gap-2"
          >
            {isLoadingMore ? (
              <>
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>{isRtl ? "در حال دریافت موارد بیشتر..." : "Loading more..."}</span>
              </>
            ) : (
              <span className="opacity-70">
                {isRtl
                  ? `${totalCount - customers.length} مورد دیگر با اسکرول بارگذاری می‌شود`
                  : `Scroll for ${totalCount - customers.length} more`}
              </span>
            )}
          </div>
        )}

      {/* Add Customer Modal */}
      <AddCustomerModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onCustomerAdded={handleCustomerAdded}
      />

      {/* Detail Modal */}
      <CustomerDetailModal
        customer={detailCustomer}
        isOpen={!!detailCustomer}
        onClose={() => setDetailCustomer(null)}
        isAdmin={isAdmin}
        onEdit={(c) => {
          setDetailCustomer(null);
          setEditingCustomer(c);
        }}
      />

      {/* Edit Customer Modal (Admin Only) */}
      <EditCustomerModal
        customer={editingCustomer}
        isOpen={!!editingCustomer}
        onClose={() => setEditingCustomer(null)}
        onCustomerUpdated={handleCustomerUpdatedInternal}
      />

      {/* Logo Editor Popup (Admin Only) */}
      <EditLogoDialog
        open={!!editingLogoCustomer}
        onOpenChange={(open) => !open && setEditingLogoCustomer(null)}
        title={
          editingLogoCustomer
            ? getCustomerDisplayName(editingLogoCustomer, isRtl)
            : ""
        }
        initialLogoUrl={editingLogoCustomer?.logo_url}
        initialBgMode={editingLogoCustomer?.logo_bg_mode}
        initialDarkBg={editingLogoCustomer?.logo_dark_bg}
        isRtl={isRtl}
        onSave={async ({ logoUrl, bgMode, darkBg }) => {
          if (!editingLogoCustomer) return;
          try {
            const updated = await customersService.updateCustomer(
              editingLogoCustomer.id,
              {
                logo_url: logoUrl || undefined,
                logo_bg_mode: bgMode,
                logo_dark_bg: darkBg,
              } as any
            );
            handleCustomerUpdatedInternal({
              ...updated,
              logo_url: logoUrl || null,
              logo_bg_mode: bgMode,
              logo_dark_bg: darkBg,
            });
            toast.success(isRtl ? "لوگو با موفقیت ذخیره شد." : "Logo updated successfully.");
          } catch (err: any) {
            toast.error(err?.message || (isRtl ? "خطا در ذخیره لوگو" : "Failed to save logo"));
          }
        }}
      />
    </div>
  );
}

