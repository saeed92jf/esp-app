// src/modules/customers/components/HoldingsDirectoryView.tsx
"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Buildings as Building2, MagnifyingGlass as Search, Factory, TrendUp as TrendingUp, ChartPie as PieChart, CalendarBlank as Calendar, ArrowUpRight, ArrowsDownUp as ArrowUpDown, X, DownloadSimple as Download, Info, PencilSimple as Pencil, Trash as Trash2, CloudArrowUp as UploadCloud, Check, Camera, Plus } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatLocaleNumber } from "@/lib/format-number";
import { downloadLogo } from "../utils/download-logo";
import { customersService } from "../services/customers.service";
import { IRANIAN_HOLDINGS } from "../data/holdings.data";
import { HoldingDetailModal } from "./HoldingDetailModal";
import {
  getHoldingDisplayName,
  getHoldingDisplayDescription,
} from "../utils/holding-translations";
import type { Holding } from "../types/holdings.types";

export type HoldingSortOption = "default" | "subs_desc" | "year_desc" | "year_asc" | "name_asc";

export interface HoldingsDirectoryViewProps {
  compactStickyHeader?: boolean;
  titleOverride?: string;
  onNavigateToCreate?: () => void;
}

export function HoldingsDirectoryView({
  compactStickyHeader = false,
  titleOverride,
  onNavigateToCreate,
}: HoldingsDirectoryViewProps = {}) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const searchParams = useSearchParams();
  const urlHoldingId = searchParams.get("id");

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<HoldingSortOption>("default");
  const [detailHolding, setDetailHolding] = useState<Holding | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Custom Created Holdings (localStorage persistence)
  const [customHoldings, setCustomHoldings] = useState<Holding[]>([]);

  // Logo upload & editing states
  const [customLogos, setCustomLogos] = useState<Record<string, string>>({});
  const [editingLogoHolding, setEditingLogoHolding] = useState<Holding | null>(null);
  const [logoInputValue, setLogoInputValue] = useState("");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved custom logos from localStorage
  useEffect(() => {
    try {
      const storedLogos = localStorage.getItem("esp_holding_logos_override");
      if (storedLogos) {
        setCustomLogos(JSON.parse(storedLogos));
      }
      const storedHoldings = localStorage.getItem("esp_custom_holdings_v1");
      if (storedHoldings) {
        setCustomHoldings(JSON.parse(storedHoldings));
      }
    } catch {}
  }, []);

  const allHoldings = useMemo(() => {
    return [...customHoldings, ...IRANIAN_HOLDINGS];
  }, [customHoldings]);

  const getHoldingLogo = (holding: Holding): string => {
    if (customLogos[holding.id] !== undefined) {
      return customLogos[holding.id];
    }
    return holding.logoUrl || "";
  };

  const openEditLogo = (holding: Holding) => {
    setEditingLogoHolding(holding);
    setLogoInputValue(getHoldingLogo(holding));
  };

  const saveCustomLogo = (holdingId: string, url: string) => {
    const updated = { ...customLogos, [holdingId]: url };
    setCustomLogos(updated);
    try {
      localStorage.setItem("esp_holding_logos_override", JSON.stringify(updated));
    } catch {}
  };

  const handleLogoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingLogoHolding) return;

    // Immediately convert to data URL for instantaneous client preview & local persistence
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setLogoInputValue(dataUrl);
        saveCustomLogo(editingLogoHolding.id, dataUrl);
      }
    };
    reader.readAsDataURL(file);

    // Also attempt uploading to backend storage if reachable
    setIsUploadingLogo(true);
    try {
      const res = await customersService.uploadLogo(file);
      if (res?.url) {
        setLogoInputValue(res.url);
        saveCustomLogo(editingLogoHolding.id, res.url);
      }
      toast.success(isRtl ? "لوگو با موفقیت بارگذاری شد." : "Logo uploaded successfully.");
    } catch {
      toast.success(isRtl ? "لوگو به صورت محلی ذخیره شد." : "Logo saved locally.");
    } finally {
      setIsUploadingLogo(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSaveLogo = () => {
    if (!editingLogoHolding) return;
    saveCustomLogo(editingLogoHolding.id, logoInputValue.trim());
    toast.success(isRtl ? "تغییرات لوگو ذخیره شد." : "Logo changes saved.");
    setEditingLogoHolding(null);
  };

  const handleClearLogo = () => {
    if (!editingLogoHolding) return;
    saveCustomLogo(editingLogoHolding.id, "");
    setLogoInputValue("");
    toast.info(isRtl ? "لوگو خالی شد." : "Logo cleared.");
    setEditingLogoHolding(null);
  };

  // Auto-open modal if URL has ?id=xxx
  useEffect(() => {
    if (urlHoldingId) {
      const found = allHoldings.find((h) => h.id === urlHoldingId);
      if (found) {
        setDetailHolding(found);
        setIsDetailModalOpen(true);
      }
    }
  }, [urlHoldingId, allHoldings]);

  const handleOpenDetail = (holding: Holding) => {
    setDetailHolding(holding);
    setIsDetailModalOpen(true);
  };

  const filteredHoldings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allHoldings.filter((h) => {
      if (!q) return true;

      const matchName =
        h.nameFa.toLowerCase().includes(q) ||
        h.nameEn.toLowerCase().includes(q) ||
        h.companyAbbrv.toLowerCase().includes(q) ||
        (h.tseSymbol && h.tseSymbol.toLowerCase().includes(q)) ||
        (h.headquartersFa && h.headquartersFa.toLowerCase().includes(q)) ||
        (h.officeAddressFa && h.officeAddressFa.toLowerCase().includes(q)) ||
        (h.officePhone && h.officePhone.toLowerCase().includes(q)) ||
        (h.postalCode && h.postalCode.toLowerCase().includes(q)) ||
        (h.nationalIdNumber && h.nationalIdNumber.toLowerCase().includes(q));

      const matchSubs = h.subsidiaries.some(
        (s) =>
          s.nameFa.toLowerCase().includes(q) ||
          (s.nameEn && s.nameEn.toLowerCase().includes(q)) ||
          (s.tseSymbol && s.tseSymbol.toLowerCase().includes(q)) ||
          s.products?.some((p) => p.toLowerCase().includes(q))
      );

      const matchTags = h.tags.some((t) => t.toLowerCase().includes(q));

      return matchName || matchSubs || matchTags;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "subs_desc":
          return b.subsidiaries.length - a.subsidiaries.length;
        case "year_desc":
          return (b.establishedYear ?? 0) - (a.establishedYear ?? 0);
        case "year_asc":
          return (a.establishedYear ?? 0) - (b.establishedYear ?? 0);
        case "name_asc":
          return isRtl
            ? a.nameFa.localeCompare(b.nameFa, "fa")
            : a.nameEn.localeCompare(b.nameEn, "en");
        case "default":
        default:
          return 0;
      }
    });
  }, [search, sortBy, isRtl, allHoldings]);

  // Aggregate Metrics
  const totalHoldings = allHoldings.length;
  const totalSubsidiaries = useMemo(() => {
    return allHoldings.reduce((sum, h) => sum + h.subsidiaries.length, 0);
  }, [allHoldings]);
  const listedHoldingsCount = useMemo(() => {
    return allHoldings.filter((h) => !!h.tseSymbol).length;
  }, [allHoldings]);
  const totalLinkedPlants = useMemo(() => {
    return allHoldings.reduce(
      (sum, h) => sum + h.subsidiaries.filter((s) => !!s.plantId).length,
      0
    );
  }, [allHoldings]);

  const handleExportHoldingsCsv = () => {
    if (filteredHoldings.length === 0) {
      toast.info(isRtl ? "موردی برای خروجی یافت نشد" : "No holdings to export");
      return;
    }
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["English Name", "Persian Name", "Abbr", "TSE Symbol", "Established Year", "Subsidiaries Count", "Website", "Phone"].join(",");
    const body = filteredHoldings.map((h) =>
      [
        esc(h.nameEn),
        esc(h.nameFa),
        esc(h.companyAbbrv),
        esc(h.tseSymbol),
        esc(h.establishedYear),
        esc(h.subsidiaries.length),
        esc(h.website),
        esc(h.officePhone),
      ].join(",")
    );
    const csv = "\uFEFF" + [header, ...body].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "esp-holdings.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(isRtl ? `خروجی ${formatLocaleNumber(filteredHoldings.length, true)} هلدینگ دریافت شد` : `Exported ${filteredHoldings.length} holdings`);
  };

  return (
    <div className="space-y-5 w-full text-start">
      {compactStickyHeader ? (
        <div className="sticky top-[var(--header-height)] z-20 -mx-4 px-4 sm:-mx-8 sm:px-8 pt-3 pb-3 bg-panel/95 dark:bg-background/95 backdrop-blur-md border-b border-border/50 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
                {titleOverride || (isRtl ? "هلدینگ‌ها" : "Holdings")}
              </h1>
              <Badge variant="secondary" className={cn("text-xs tabular-nums shrink-0", isRtl && "fa-num")}>
                {formatLocaleNumber(filteredHoldings.length, isRtl)}
              </Badge>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportHoldingsCsv}
                className="h-8 rounded-lg text-xs gap-1.5 px-3 cursor-pointer"
              >
                <Download className="size-3.5" />
                <span>{isRtl ? "خروجی اکسل" : "Export"}</span>
              </Button>
              {onNavigateToCreate && (
                <Button
                  size="sm"
                  onClick={onNavigateToCreate}
                  className="h-8 rounded-lg text-xs font-semibold gap-1.5 px-3 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>{isRtl ? "افزودن" : "Add New"}</span>
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1 w-full">
              <Search className="size-3.5 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isRtl
                    ? "جستجو در نام هلدینگ، نماد بورس، شرکت‌های تابعه..."
                    : "Search holding name, symbol, subsidiaries..."
                }
                className="ps-9 pe-8 h-9 rounded-lg text-xs bg-background"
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

            <Combobox
              value={sortBy}
              onChange={(v) => setSortBy(v as HoldingSortOption)}
              size="sm"
              fullWidth={false}
              className="w-full sm:w-52 h-9"
              options={[
                { value: "default", label: isRtl ? "اهمیت صنعتی و پیش‌فرض" : "Industrial Importance" },
                { value: "subs_desc", label: isRtl ? "بیشترین شرکت‌های زیرمجموعه" : "Most Subsidiaries" },
                { value: "year_desc", label: isRtl ? "جدیدترین سال تاسیس" : "Newest Est." },
                { value: "year_asc", label: isRtl ? "با سابقه‌ترین و قدیمی‌ترین" : "Oldest Est." },
                { value: "name_asc", label: isRtl ? "نام هلدینگ (الفبایی)" : "Alphabetical (A-Z)" },
              ]}
            />
          </div>
        </div>
      ) : (
        <>
          {/* ── 1. Top Metrics Banner ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-3">
          <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Building2 className="size-5.5" />
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isRtl ? "هلدینگ‌های پیشرو کشور" : "Major Conglomerates"}
            </div>
            <div className={cn("text-lg sm:text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
              {formatLocaleNumber(totalHoldings, isRtl)}{" "}
              <span className="text-xs font-normal text-muted-foreground font-sans">{isRtl ? "هلدینگ مگا" : "Holdings"}</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-3">
          <div className="size-11 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Factory className="size-5.5" />
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isRtl ? "شرکت‌ها و مجتمع‌های تابعه" : "Subsidiary Companies"}
            </div>
            <div className={cn("text-lg sm:text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
              {formatLocaleNumber(totalSubsidiaries, isRtl)}+{" "}
              <span className="text-xs font-normal text-muted-foreground font-sans">{isRtl ? "مجتمع صنعتی" : "Complexes"}</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-3">
          <div className="size-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <TrendingUp className="size-5.5" />
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isRtl ? "هلدینگ‌های شفاف بورسی" : "Listed on Stock Exchange"}
            </div>
            <div className={cn("text-lg sm:text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
              {formatLocaleNumber(listedHoldingsCount, isRtl)}{" "}
              <span className="text-xs font-normal text-muted-foreground font-sans">{isRtl ? "نماد بورسی TSE" : "TSE Listed"}</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-3">
          <div className="size-11 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <PieChart className="size-5.5" />
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isRtl ? "مجتمع‌های متصل به دایرکتوری" : "Plant-Linked Complexes"}
            </div>
            <div className={cn("text-lg sm:text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
              {formatLocaleNumber(totalLinkedPlants, isRtl)}{" "}
              <span className="text-xs font-normal text-muted-foreground font-sans">{isRtl ? "پلنت صنعتی" : "Verified Plants"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Search & Controls Bar ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border/80 shadow-xs">
        <div className="relative flex-1 max-w-lg">
          <Search className="size-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isRtl
                ? "جستجو در نام هلدینگ، نماد بورس (فارس، تاپیکو، پارسان)، شرکت‌های تابعه..."
                : "Search holding name, symbol (PGPIC, TAPPICO, Parsan), subsidiaries..."
            }
            className="ps-10 pe-9 h-10 rounded-xl text-xs sm:text-sm bg-background border-border/70"
          />
          {search && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setSearch("")}
              className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>

        {/* Counter and Sort Controls */}
        <div className="flex items-center gap-3 self-start sm:self-center shrink-0 flex-wrap">
          <div className="text-xs text-muted-foreground">
            {isRtl ? (
              <span>نمایش <strong className="text-foreground">{formatLocaleNumber(filteredHoldings.length, true)}</strong> هلدینگ</span>
            ) : (
              <span>Showing <strong className="text-foreground">{filteredHoldings.length}</strong> holdings</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground text-[11px] flex items-center gap-1 shrink-0 font-medium">
              <ArrowUpDown className="size-3.5 text-primary" />
              <span>{isRtl ? "مرتب‌سازی:" : "Sort:"}</span>
            </span>
            <Combobox
              value={sortBy}
              onChange={(v) => setSortBy(v as HoldingSortOption)}
              size="md"
              fullWidth={false}
              className="w-56"
              options={[
                { value: "default", label: isRtl ? "اهمیت صنعتی و پیش‌فرض" : "Industrial Importance" },
                { value: "subs_desc", label: isRtl ? "بیشترین شرکت‌های زیرمجموعه" : "Most Subsidiaries" },
                { value: "year_desc", label: isRtl ? "جدیدترین سال تاسیس" : "Newest Est." },
                { value: "year_asc", label: isRtl ? "با سابقه‌ترین و قدیمی‌ترین" : "Oldest Est." },
                { value: "name_asc", label: isRtl ? "نام هلدینگ (الفبایی)" : "Alphabetical (A-Z)" },
              ]}
            />
          </div>
        </div>
      </div>
      </>
      )}

      {/* ── 3. Holdings Cards Grid (همون کارتی و خوشگل مثل لایسنسورها) ── */}
      {filteredHoldings.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card space-y-3">
          <Building2 className="size-12 mx-auto text-muted-foreground/40" />
          <h3 className="text-sm font-bold text-foreground">
            {isRtl ? "هلدینگی با این مشخصات یافت نشد." : "No holdings found"}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {isRtl
              ? "عبارت جستجو یا فیلترهای اعمال شده را تغییر دهید."
              : "Try adjusting your search criteria."}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSearch("")}
            className="rounded-xl text-xs"
          >
            {isRtl ? "پاک کردن جستجو" : "Reset Search"}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredHoldings.map((holding) => {
            const displayName = getHoldingDisplayName(holding, isRtl);
            const displayDescription = getHoldingDisplayDescription(holding, isRtl);

            return (
              <div
                key={holding.id}
                onClick={() => handleOpenDetail(holding)}
                className="group rounded-2xl border border-border/80 hover:border-primary/50 bg-card p-4 sm:p-5 flex flex-col justify-between transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer text-start relative overflow-hidden"
              >
                {/* Top Section: Logo & Core Info */}
                <div className="space-y-4">
                  {/* 1. Large Crisp Logo Showcase */}
                  <div className="relative group/logo-thumb w-full">
                    <div className="w-full h-36 sm:h-40 rounded-xl sm:rounded-2xl bg-white dark:bg-zinc-900 border border-border/70 p-4 sm:p-5 flex items-center justify-center overflow-hidden shadow-2xs group-hover:border-primary/40 group-hover:shadow-xs transition-all">
                      {getHoldingLogo(holding) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={getHoldingLogo(holding)}
                          alt={displayName}
                          className="max-h-24 sm:max-h-28 max-w-[85%] object-contain transition-transform duration-200 group-hover:scale-105 select-none"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center gap-1.5 text-primary/70 group-hover:text-primary transition-colors">
                          <Building2 className="size-10" />
                          <span className="text-sm font-bold font-mono tracking-wider">{holding.companyAbbrv}</span>
                        </div>
                      )}
                    </div>

                    {/* Quick In-Card Edit / Upload Logo Button */}
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditLogo(holding);
                      }}
                      className="size-7 rounded-lg absolute top-2.5 start-2.5 bg-background/90 backdrop-blur-xs border border-border shadow-xs opacity-0 group-hover:opacity-100 hover:bg-primary hover:text-primary-foreground transition-all cursor-pointer z-10"
                      title={isRtl ? "ویرایش و آپلود لوگوی هلدینگ" : "Edit / Upload Holding Logo"}
                    >
                      <Pencil className="size-3.5" />
                    </Button>

                    {/* Quick Logo Download Button */}
                    {getHoldingLogo(holding) && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon-xs"
                        onClick={async (e) => {
                          e.stopPropagation();
                          const ok = await downloadLogo(getHoldingLogo(holding), holding.nameFa);
                          if (ok) {
                            toast.success(isRtl ? "لوگو با موفقیت دانلود شد." : "Logo downloaded successfully.");
                          }
                        }}
                        className="size-7 rounded-lg absolute top-2.5 end-2.5 bg-background/90 backdrop-blur-xs border border-border shadow-xs opacity-0 group-hover:opacity-100 hover:bg-primary hover:text-primary-foreground transition-all cursor-pointer z-10"
                        title={isRtl ? "دانلود فایل باکیفیت لوگو" : "Download Logo"}
                      >
                        <Download className="size-3.5" />
                      </Button>
                    )}
                  </div>

                  {/* 2. Top Badges Row */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 px-2 h-5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-semibold gap-1"
                    >
                      <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span>{isRtl ? "هلدینگ مگا و فعال" : "Major Conglomerate"}</span>
                    </Badge>

                    {holding.tseSymbol ? (
                      <Badge
                        variant="secondary"
                        className="text-[10px] py-0 px-2 h-5 font-bold bg-primary/10 text-primary border-primary/20"
                      >
                        {isRtl ? `نماد: ${holding.tseSymbol}` : `TSE: ${holding.companyAbbrv}`}
                      </Badge>
                    ) : (
                      <Badge
                        variant="secondary"
                        className="text-[10px] py-0 px-2 h-5 font-medium bg-muted text-muted-foreground"
                      >
                        {isRtl ? "سهامی خاص / بین‌المللی" : "Global / Private"}
                      </Badge>
                    )}

                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 px-1.5 h-5 font-mono font-bold text-muted-foreground ms-auto"
                    >
                      {holding.companyAbbrv}
                    </Badge>
                  </div>

                  {/* 3. Holding Title & Subtitle */}
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors truncate">
                      {displayName}
                    </h3>
                    <p className="text-xs text-muted-foreground truncate mt-0.5 font-sans">
                      {isRtl ? holding.nameEn : holding.companyAbbrv}
                    </p>
                  </div>

                  {/* 4. Description (2 lines maximum) */}
                  <p className="text-xs text-muted-foreground/90 line-clamp-2 leading-relaxed">
                    {displayDescription}
                  </p>
                </div>

                {/* Bottom Section: Key Stats & CTA */}
                <div className="pt-4 mt-4 border-t border-border/60 space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground gap-2">
                    {/* Subsidiaries count */}
                    <span className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums">
                      <Factory className="size-3.5 text-primary shrink-0" />
                      <span>{formatLocaleNumber(holding.subsidiaries.length, isRtl)} {isRtl ? "شرکت تابعه" : "Subsidiaries"}</span>
                    </span>

                    {/* Est. Year */}
                    {holding.establishedYear ? (
                      <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-muted-foreground">
                        <Calendar className="size-3 text-muted-foreground/70 shrink-0" />
                        <span>{isRtl ? `تاسیس ${formatLocaleNumber(holding.establishedYear, true)}` : `Est. ${holding.establishedYear}`}</span>
                      </span>
                    ) : null}
                  </div>

                  {/* View Details Action Button */}
                  <div className="w-full h-8.5 rounded-xl bg-muted/40 group-hover:bg-primary group-hover:text-primary-foreground border border-border/70 group-hover:border-primary flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground transition-all shadow-2xs">
                    <Info className="size-3.5" />
                    <span>{isRtl ? "مشاهده جزئیات و شرکت‌های تابعه" : "View Details & Subsidiaries"}</span>
                    <ArrowUpRight className="size-3.5 ms-0.5 opacity-70 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 4. Luxury Tabbed Holding Detail Popup Modal ── */}
      <HoldingDetailModal
        holding={
          detailHolding
            ? { ...detailHolding, logoUrl: getHoldingLogo(detailHolding) }
            : null
        }
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setDetailHolding(null);
        }}
        onEditLogo={openEditLogo}
      />

      {/* ── 5. Edit / Upload Holding Logo Dialog ── */}
      {editingLogoHolding && (
        <Dialog
          open={!!editingLogoHolding}
          onOpenChange={(open) => !open && setEditingLogoHolding(null)}
        >
          <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden bg-card border-border rounded-2xl shadow-2xl z-[120]">
            <DialogHeader className="p-4 sm:p-5 border-b border-border/80 bg-muted/20 text-start">
              <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                <Camera className="size-4.5 text-primary shrink-0" />
                <span>
                  {isRtl
                    ? `تغییر و آپلود لوگوی ${editingLogoHolding.nameFa}`
                    : `Edit Logo: ${editingLogoHolding.companyAbbrv}`}
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-1">
                {isRtl
                  ? "می‌توانید فایل لوگوی اختصاصی را از کامپیوتر آپلود کنید یا آدرس تصویر (URL) را وارد نمایید."
                  : "Upload a logo image file from your system or enter a direct image URL."}
              </DialogDescription>
            </DialogHeader>

            <div className="p-5 space-y-4">
              {/* Live Preview Box */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isRtl ? "پیش‌نمایش لوگو:" : "Logo Preview:"}
                </Label>
                <div className="w-full h-32 rounded-xl bg-white dark:bg-zinc-900 border border-border flex items-center justify-center p-3 relative overflow-hidden">
                  {logoInputValue ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoInputValue}
                      alt="Preview"
                      className="max-h-24 max-w-[85%] object-contain select-none"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="text-center text-xs text-muted-foreground flex flex-col items-center gap-1">
                      <Camera className="size-6 text-muted-foreground/50" />
                      <span>{isRtl ? "لوگویی برای نمایش وجود ندارد (خالی)" : "No logo set (Empty)"}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Upload File Button */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isRtl ? "بارگذاری فایل از سیستم:" : "Upload from Computer:"}
                </Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  className="hidden"
                  onChange={handleLogoFileSelect}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingLogo}
                  className="w-full h-9 rounded-xl text-xs gap-2 border-dashed border-primary/40 hover:border-primary hover:bg-primary/[0.04] cursor-pointer"
                >
                  {isUploadingLogo ? (
                    <span className="inline-block size-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <UploadCloud className="size-4 text-primary" />
                  )}
                  <span>{isRtl ? "انتخاب و آپلود فایل عکس لوگو..." : "Choose & Upload Logo Image..."}</span>
                </Button>
              </div>

              {/* URL Input */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isRtl ? "یا وارد کردن آدرس اینترنتی لوگو (URL):" : "Or Enter Logo URL:"}
                </Label>
                <Input
                  value={logoInputValue}
                  onChange={(e) => setLogoInputValue(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="h-9 rounded-xl text-xs"
                  dir="ltr"
                />
              </div>
            </div>

            <DialogFooter className="p-4 border-t border-border/60 bg-muted/10 flex items-center justify-between sm:justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearLogo}
                className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl"
              >
                <Trash2 className="size-3.5 me-1" />
                <span>{isRtl ? "خالی کردن لوگو" : "Remove Logo"}</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingLogoHolding(null)}
                  className="text-xs rounded-xl"
                >
                  {isRtl ? "انصراف" : "Cancel"}
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={handleSaveLogo}
                  className="text-xs rounded-xl"
                >
                  <Check className="size-3.5 me-1" />
                  <span>{isRtl ? "ذخیره تغییرات" : "Save Changes"}</span>
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
