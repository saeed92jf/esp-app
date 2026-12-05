// src/modules/customers/components/LicensorsDirectoryView.tsx
"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import {
  Award,
  Search,
  Globe,
  Factory,
  Filter,
  X,
  Cpu,
  Check,
  Camera,
  Pencil,
  Trash2,
  UploadCloud,
  ArrowUpRight,
  Plus,
  AlertTriangle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatLocaleNumber } from "@/lib/format-number";
import { customersService } from "../services/customers.service";
import { IRANIAN_LICENSORS } from "../data/licensors.data";
import { LicensorDetailModal } from "./LicensorDetailModal";
import { AddEditLicensorModal } from "./AddEditLicensorModal";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import type { Licensor, LicensorCategory } from "../types/licensors.types";

const CATEGORY_TABS: { id: LicensorCategory; labelFa: string; labelEn: string }[] = [
  { id: "all", labelFa: "همه لایسنسورها", labelEn: "All Licensors" },
  { id: "polyolefin", labelFa: "پلی‌الفین‌ها (PE/PP)", labelEn: "Polyolefins (PE/PP)" },
  { id: "olefin", labelFa: "الفین و کراکینگ", labelEn: "Olefins & Cracking" },
  { id: "methanol_syngas", labelFa: "متانول و گاز سنتز", labelEn: "Methanol & Syngas" },
  { id: "aromatics", labelFa: "آروماتیک‌ها و بنزن", labelEn: "Aromatics & BTX" },
  { id: "fertilizer_urea", labelFa: "اوره و آمونیاک", labelEn: "Urea & Fertilizer" },
  { id: "chlor_alkali", labelFa: "کلرآلکالی و PVC", labelEn: "Chlor-Alkali & PVC" },
  { id: "refining_gas", labelFa: "پالایش و فرآورش گاز", labelEn: "Refining & Gas" },
  { id: "polymers_rubber", labelFa: "لاستیک و الاستومرها", labelEn: "Rubber & Polymers" },
  { id: "specialty_chemicals", labelFa: "مواد شیمیایی تخصصی", labelEn: "Specialty Chemicals" },
  { id: "general_epc", labelFa: "پیمانکاری عمومی EPC", labelEn: "General EPC" },
];

function getLicensorDisplayName(licensor: Licensor, isRtl: boolean): string {
  if (isRtl) {
    const cleaned = licensor.nameFa.replace(/\s*\([A-Za-z0-9\s/.\-&]+\)/g, "").trim();
    return cleaned || licensor.nameFa;
  }
  return licensor.nameEn || licensor.id;
}

function getLicensorDisplayDescription(licensor: Licensor, isRtl: boolean): string {
  if (isRtl) {
    return licensor.descriptionFa;
  }
  return (
    licensor.descriptionEn ||
    "Global process licensor with established technological references in energy and chemical industries."
  );
}

function getCategoryLabel(category: LicensorCategory, isRtl: boolean): string {
  const found = CATEGORY_TABS.find((t) => t.id === category);
  if (!found) return "";
  return isRtl ? found.labelFa : found.labelEn;
}

export function LicensorsDirectoryView() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "superadmin";
  const locale = useLocale();
  const isRtl = locale === "fa";
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialLicensorId = searchParams.get("id");
  const actionQuery = searchParams.get("action");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<LicensorCategory>("all");
  const [detailLicensor, setDetailLicensor] = useState<Licensor | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Custom Created & Edited Licensors (localStorage persistence)
  const [customLicensors, setCustomLicensors] = useState<Licensor[]>([]);
  const [editingLicensor, setEditingLicensor] = useState<Licensor | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [deletingLicensor, setDeletingLicensor] = useState<Licensor | null>(null);

  // Hidden/Deleted base licensors (persisted in localStorage)
  const [deletedLicensorIds, setDeletedLicensorIds] = useState<string[]>([]);

  // Persistent Custom Logos (localStorage)
  const [customLogos, setCustomLogos] = useState<Record<string, string>>({});
  const [editingLogoLicensor, setEditingLogoLicensor] = useState<Licensor | null>(null);
  const [logoInputValue, setLogoInputValue] = useState("");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load persisted logos, custom licensors and deleted IDs on mount
  useEffect(() => {
    try {
      const storedLogos = localStorage.getItem("esp_licensor_logos_override");
      if (storedLogos) {
        setCustomLogos(JSON.parse(storedLogos));
      }
      const storedLicensors = localStorage.getItem("esp_custom_licensors_v1");
      if (storedLicensors) {
        setCustomLicensors(JSON.parse(storedLicensors));
      }
      const storedDeleted = localStorage.getItem("esp_deleted_licensor_ids_v1");
      if (storedDeleted) {
        setDeletedLicensorIds(JSON.parse(storedDeleted));
      }
    } catch {}
  }, []);

  // Merged Master Licensors List (filtering out deleted items)
  const allLicensors = useMemo(() => {
    const customMap = new Map<string, Licensor>();
    customLicensors.forEach((cl) => customMap.set(cl.id, cl));

    const result: Licensor[] = [];
    const processedIds = new Set<string>();

    // 1. Process base licensors with custom overrides if edited
    IRANIAN_LICENSORS.forEach((base) => {
      processedIds.add(base.id);
      if (customMap.has(base.id)) {
        result.push(customMap.get(base.id)!);
      } else {
        result.push(base);
      }
    });

    // 2. Prepend newly created licensors so they appear first
    customLicensors.forEach((cl) => {
      if (!processedIds.has(cl.id)) {
        result.unshift(cl);
      }
    });

    const deletedSet = new Set(deletedLicensorIds);
    return result.filter((l) => !deletedSet.has(l.id));
  }, [customLicensors, deletedLicensorIds]);

  const handleSaveLicensor = (updated: Licensor) => {
    setCustomLicensors((prev) => {
      const idx = prev.findIndex((l) => l.id === updated.id);
      let next: Licensor[];
      if (idx !== -1) {
        next = [...prev];
        next[idx] = updated;
      } else {
        next = [updated, ...prev];
      }
      try {
        localStorage.setItem("esp_custom_licensors_v1", JSON.stringify(next));
      } catch {}
      return next;
    });

    if (detailLicensor && detailLicensor.id === updated.id) {
      setDetailLicensor(updated);
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingLicensor) return;
    const idToDelete = deletingLicensor.id;

    // 1. Remove from custom licensors if present
    setCustomLicensors((prev) => {
      const next = prev.filter((l) => l.id !== idToDelete);
      try {
        localStorage.setItem("esp_custom_licensors_v1", JSON.stringify(next));
      } catch {}
      return next;
    });

    // 2. Add to deleted IDs list
    setDeletedLicensorIds((prev) => {
      const next = Array.from(new Set([...prev, idToDelete]));
      try {
        localStorage.setItem("esp_deleted_licensor_ids_v1", JSON.stringify(next));
      } catch {}
      return next;
    });

    if (detailLicensor?.id === idToDelete) {
      setIsDetailModalOpen(false);
      setDetailLicensor(null);
    }

    toast.success(isRtl ? "کارت لایسنسور با موفقیت حذف شد." : "Licensor card deleted successfully.");
    setDeletingLicensor(null);
  };

  const handleOpenCreateModal = () => {
    setEditingLicensor(null);
    setIsFormModalOpen(true);
  };

  useEffect(() => {
    if (actionQuery === "new") {
      setEditingLicensor(null);
      setIsFormModalOpen(true);
    }
  }, [actionQuery]);

  const handleOpenEditModal = (licensor: Licensor) => {
    setEditingLicensor(licensor);
    setIsFormModalOpen(true);
  };

  const getLicensorLogo = (licensor: Licensor): string => {
    if (customLogos[licensor.id] !== undefined) {
      return customLogos[licensor.id];
    }
    return licensor.logoUrl || "";
  };

  const openEditLogo = (licensor: Licensor) => {
    setEditingLogoLicensor(licensor);
    setLogoInputValue(getLicensorLogo(licensor));
  };

  const saveCustomLogo = (licensorId: string, url: string) => {
    const trimmedUrl = url.trim();
    const updated = { ...customLogos, [licensorId]: trimmedUrl };
    setCustomLogos(updated);
    try {
      localStorage.setItem("esp_licensor_logos_override", JSON.stringify(updated));
    } catch {}

    // Update in customLicensors for instantaneous reactivity
    setCustomLicensors((prev) => {
      const idx = prev.findIndex((l) => l.id === licensorId);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], logoUrl: trimmedUrl };
        try {
          localStorage.setItem("esp_custom_licensors_v1", JSON.stringify(next));
        } catch {}
        return next;
      }
      return prev;
    });

    // Update detailLicensor if open
    if (detailLicensor && detailLicensor.id === licensorId) {
      setDetailLicensor((prev) => (prev ? { ...prev, logoUrl: trimmedUrl } : null));
    }
  };

  const handleLogoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingLogoLicensor) return;

    // Immediately convert to data URL for instantaneous client preview & local persistence
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setLogoInputValue(dataUrl);
        saveCustomLogo(editingLogoLicensor.id, dataUrl);
      }
    };
    reader.readAsDataURL(file);

    // Also attempt uploading to backend storage if reachable
    setIsUploadingLogo(true);
    try {
      const res = await customersService.uploadLogo(file);
      if (res?.url) {
        setLogoInputValue(res.url);
        saveCustomLogo(editingLogoLicensor.id, res.url);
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
    if (!editingLogoLicensor) return;
    saveCustomLogo(editingLogoLicensor.id, logoInputValue.trim());
    toast.success(isRtl ? "تغییرات لوگو ذخیره شد." : "Logo changes saved.");
    setEditingLogoLicensor(null);
  };

  const handleClearLogo = () => {
    if (!editingLogoLicensor) return;
    saveCustomLogo(editingLogoLicensor.id, "");
    setLogoInputValue("");
    toast.info(isRtl ? "لوگو خالی شد." : "Logo cleared.");
    setEditingLogoLicensor(null);
  };

  const handleOpenDetail = (licensor: Licensor) => {
    setDetailLicensor(licensor);
    setIsDetailModalOpen(true);
  };

  useEffect(() => {
    if (initialLicensorId) {
      const found = allLicensors.find((l) => l.id === initialLicensorId);
      if (found) {
        setDetailLicensor(found);
        setIsDetailModalOpen(true);
      }
    }
  }, [initialLicensorId, allLicensors]);

  const filteredLicensors = useMemo(() => {
    const q = search.trim().toLowerCase();

    return allLicensors.filter((licensor) => {
      // Category check
      if (selectedCategory !== "all") {
        if (!licensor.processCategories.includes(selectedCategory)) {
          return false;
        }
      }

      if (!q) return true;

      const matchName =
        licensor.nameFa.toLowerCase().includes(q) ||
        licensor.nameEn.toLowerCase().includes(q) ||
        licensor.countryFa.toLowerCase().includes(q) ||
        licensor.countryEn.toLowerCase().includes(q) ||
        licensor.headquartersFa.toLowerCase().includes(q) ||
        (licensor.headquartersEn && licensor.headquartersEn.toLowerCase().includes(q)) ||
        (licensor.addressEn && licensor.addressEn.toLowerCase().includes(q)) ||
        (licensor.locationEn && licensor.locationEn.toLowerCase().includes(q)) ||
        (licensor.licenseId && String(licensor.licenseId).includes(q));

      const matchTech = licensor.keyTechnologies.some((t) => t.toLowerCase().includes(q));

      const matchPlants = licensor.licensedPlants.some(
        (p) =>
          p.plantNameFa.toLowerCase().includes(q) ||
          p.complexNameFa.toLowerCase().includes(q) ||
          p.unitTypeFa.toLowerCase().includes(q) ||
          (p.holdingNameFa && p.holdingNameFa.toLowerCase().includes(q))
      );

      return matchName || matchTech || matchPlants;
    });
  }, [allLicensors, search, selectedCategory]);

  // Aggregate Metrics
  const totalLicensors = allLicensors.length;
  const uniqueCountries = useMemo(() => {
    return new Set(allLicensors.map((l) => l.countryCode)).size;
  }, [allLicensors]);
  const totalPlantsLicensed = useMemo(() => {
    return allLicensors.reduce((sum, l) => sum + l.licensedPlants.length, 0);
  }, [allLicensors]);
  const totalTechnologies = useMemo(() => {
    return allLicensors.reduce((sum, l) => sum + l.keyTechnologies.length, 0);
  }, [allLicensors]);

  return (
    <div className="space-y-6 w-full text-start animate-in fade-in duration-150">
      {/* ── 1. Top Metrics Banner ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-3">
          <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Award className="size-5.5" />
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isRtl ? "لایسنسورهای معتبر جهان" : "Global Process Licensors"}
            </div>
            <div className={cn("text-lg sm:text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
              {formatLocaleNumber(totalLicensors, isRtl)}{" "}
              <span className="text-xs font-normal text-muted-foreground font-sans">{isRtl ? "شرکت صاحب‌نام" : "Leaders"}</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-3">
          <div className="size-11 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Globe className="size-5.5" />
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isRtl ? "کشورهای صاحب تکنولوژی" : "Countries of Origin"}
            </div>
            <div className={cn("text-lg sm:text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
              {formatLocaleNumber(uniqueCountries, isRtl)}{" "}
              <span className="text-xs font-normal text-muted-foreground font-sans">{isRtl ? "کشور صنعتی" : "Countries"}</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-3">
          <div className="size-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Factory className="size-5.5" />
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isRtl ? "واحدهای لایسنس‌شده ایران" : "Licensed Units in Iran"}
            </div>
            <div className={cn("text-lg sm:text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
              {formatLocaleNumber(totalPlantsLicensed, isRtl)}+{" "}
              <span className="text-xs font-normal text-muted-foreground font-sans">{isRtl ? "پلنت فعال" : "Plants"}</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-3">
          <div className="size-11 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Cpu className="size-5.5" />
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isRtl ? "پکیج‌های فرآیندی ثبت‌شده" : "Key Tech Packages"}
            </div>
            <div className={cn("text-lg sm:text-xl font-bold tracking-tight tabular-nums text-foreground", isRtl && "fa-num")}>
              {formatLocaleNumber(totalTechnologies, isRtl)}+{" "}
              <span className="text-xs font-normal text-muted-foreground font-sans">{isRtl ? "فناوری مهندسی" : "Technologies"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Search & Filter Bar ── */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-card border border-border/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="size-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isRtl
                  ? "جستجوی لایسنسور (کازاله، تویو، تاپسو، باسل، لیندی)، کشور، تکنولوژی..."
                  : "Search licensor (Casale, Toyo, Topsoe, Basell, Linde), tech, country..."
              }
              className="ps-10 h-10 rounded-xl text-xs sm:text-sm bg-background border-border/70"
            />
            {search && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setSearch("")}
                className="absolute end-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-xs text-muted-foreground shrink-0 hidden sm:block">
              {isRtl ? (
                <span>نمایش <strong className="text-foreground">{formatLocaleNumber(filteredLicensors.length, true)}</strong> لایسنسور</span>
              ) : (
                <span>Showing <strong className="text-foreground">{filteredLicensors.length}</strong> licensors</span>
              )}
            </div>

            <Button
              type="button"
              onClick={handleOpenCreateModal}
              className="h-10 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs cursor-pointer shrink-0"
            >
              <Plus className="size-4 stroke-[2.5]" />
              <span>{isRtl ? "ساخت لایسنسور جدید" : "New Licensor"}</span>
            </Button>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
          <span className="text-[11px] text-muted-foreground font-medium shrink-0 flex items-center gap-1 me-1">
            <Filter className="size-3" />
            <span>{isRtl ? "حوزه فرآیند:" : "Category:"}</span>
          </span>

          {CATEGORY_TABS.map((tab) => {
            const isSelected = selectedCategory === tab.id;
            return (
              <Button
                key={tab.id}
                type="button"
                variant={isSelected ? "default" : "outline"}
                size="xs"
                onClick={() => setSelectedCategory(tab.id)}
                className={cn(
                  "h-7 px-3 rounded-xl text-xs font-semibold shrink-0 transition-all",
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-muted/30 text-muted-foreground border-border hover:bg-muted/60"
                )}
              >
                {isRtl ? tab.labelFa : tab.labelEn}
              </Button>
            );
          })}
        </div>
      </div>

      {/* ── 3. Licensors Cards Grid (همون کارتی) ── */}
      {filteredLicensors.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card space-y-3">
          <Award className="size-12 mx-auto text-muted-foreground/40" />
          <h3 className="text-sm font-bold text-foreground">
            {isRtl ? "لایسنسوری با این مشخصات یافت نشد." : "No licensors found"}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {isRtl
              ? "عبارت جستجو یا دسته‌بندی فرآیندی را تغییر دهید."
              : "Try adjusting your search criteria or process category filter."}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch("");
              setSelectedCategory("all");
            }}
            className="rounded-xl text-xs"
          >
            {isRtl ? "پاک کردن فیلترها" : "Reset Filters"}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredLicensors.map((licensor) => {
            const currentLogo = getLicensorLogo(licensor);
            const hasLogo = Boolean(currentLogo);
            const displayName = getLicensorDisplayName(licensor, isRtl);
            const displayDescription = getLicensorDisplayDescription(licensor, isRtl);
            const primaryCategory = licensor.processCategories[0];
            const categoryLabel = primaryCategory ? getCategoryLabel(primaryCategory, isRtl) : null;

            return (
              <div
                key={licensor.id}
                onClick={() => handleOpenDetail(licensor)}
                className="group rounded-2xl border border-border/80 hover:border-primary/50 bg-card p-4 sm:p-5 flex flex-col justify-between transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer text-start relative overflow-hidden"
              >
                {/* Top Section: Logo & Core Info */}
                <div className="space-y-4">
                  {/* 1. Large Crisp Logo Showcase */}
                  <div className="relative group/logo-thumb w-full">
                    <div className="w-full h-36 sm:h-40 rounded-xl sm:rounded-2xl bg-white dark:bg-zinc-900 border border-border/70 p-4 sm:p-5 flex items-center justify-center overflow-hidden shadow-2xs group-hover:border-primary/40 group-hover:shadow-xs transition-all">
                      {hasLogo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={currentLogo}
                          src={currentLogo}
                          alt={displayName}
                          className="max-h-24 sm:max-h-28 max-w-[85%] object-contain transition-transform duration-200 group-hover:scale-105 select-none"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                          onLoad={(e) => {
                            (e.target as HTMLElement).style.display = "block";
                          }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center gap-1.5 text-muted-foreground/50 group-hover:text-primary transition-colors">
                          <Camera className="size-7" />
                          <span className="text-[11px] font-semibold">{isRtl ? "بدون لوگو" : "No Logo"}</span>
                        </div>
                      )}
                    </div>

                    {/* Quick In-Card Edit Button */}
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditLogo(licensor);
                      }}
                      className="size-7 rounded-lg absolute top-2.5 end-2.5 bg-background/90 backdrop-blur-xs border border-border shadow-xs opacity-0 group-hover:opacity-100 hover:bg-primary hover:text-primary-foreground transition-all cursor-pointer"
                      title={isRtl ? "ویرایش و تغییر لوگو" : "Edit / Upload Logo"}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                  </div>

                  {/* 2. Metadata: Country & Status */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="text-[11px] py-0.5 px-2 h-5.5 border-border gap-1.5 font-medium shrink-0">
                        <span>{licensor.countryCode === "IR" ? "🇮🇷" : licensor.countryCode === "DE" ? "🇩🇪" : licensor.countryCode === "NL" ? "🇳🇱" : licensor.countryCode === "IT" ? "🇮🇹" : licensor.countryCode === "JP" ? "🇯🇵" : licensor.countryCode === "US" ? "🇺🇸" : licensor.countryCode === "DK" ? "🇩🇰" : licensor.countryCode === "CH" ? "🇨🇭" : "🌐"}</span>
                        <span>{isRtl ? licensor.countryFa : licensor.countryEn}</span>
                      </Badge>

                      <Badge
                        variant="outline"
                        className="text-[10px] py-0 px-2 h-5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-semibold"
                      >
                        {isRtl ? "فعال" : "Active"}
                      </Badge>
                    </div>

                    {/* Company Title (Strictly Single Language!) */}
                    <h4 className="text-base sm:text-lg font-bold tracking-tight text-foreground group-hover:text-primary transition-colors line-clamp-1">
                      {displayName}
                    </h4>

                    {/* Category Chip (Strictly in Active Language!) */}
                    {categoryLabel && (
                      <div>
                        <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground border border-border/40">
                          {categoryLabel}
                        </span>
                      </div>
                    )}

                    {/* Description (Strictly in Active Language!) */}
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed pt-0.5">
                      {displayDescription}
                    </p>
                  </div>
                </div>

                {/* Bottom Section */}
                <div className="pt-3.5 mt-4 border-t border-border/60 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                    <Factory className="size-4 text-primary shrink-0" />
                    <span>
                      {isRtl
                        ? `${formatLocaleNumber(licensor.licensedPlants.length, true)} واحد فعال در ایران`
                        : `${licensor.licensedPlants.length} Plants in Iran`}
                    </span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    {isAdmin && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingLicensor(licensor);
                        }}
                        className="h-7.5 px-2 rounded-xl text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                        title={isRtl ? "حذف کارت لایسنسور" : "Delete Licensor Card"}
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                        <span className="sr-only">{isRtl ? "حذف" : "Delete"}</span>
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEditModal(licensor);
                      }}
                      className="h-7.5 px-2.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:border-primary/50 gap-1 cursor-pointer"
                    >
                      <Pencil className="size-3" />
                      <span>{isRtl ? "ویرایش" : "Edit"}</span>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDetail(licensor);
                      }}
                      className="h-7.5 px-3 rounded-xl text-xs font-semibold text-primary hover:bg-primary/10 gap-1.5 cursor-pointer"
                    >
                      <span>{isRtl ? "مشاهده جزئیات" : "View Details"}</span>
                      <ArrowUpRight className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 4. Popup Detail Modal with Tabs (روی هدر بیاد و تب‌بندی شده) ── */}
      <LicensorDetailModal
        licensor={detailLicensor}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        onEditLogo={openEditLogo}
        onEditLicensor={handleOpenEditModal}
        customLogo={detailLicensor ? getLicensorLogo(detailLicensor) : undefined}
      />

      {/* ── 5. Edit Logo Modal ── */}
      {editingLogoLicensor && (
        <Dialog open={!!editingLogoLicensor} onOpenChange={(open) => !open && setEditingLogoLicensor(null)}>
          <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden rounded-2xl z-[110]">
            <DialogHeader className="p-5 pb-3 border-b border-border/60 bg-muted/20">
              <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                <Camera className="size-4.5 text-primary" />
                <span>{isRtl ? "ویرایش و بارگذاری لوگوی لایسنسور" : "Edit Licensor Logo"}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {editingLogoLicensor.nameFa} ({editingLogoLicensor.nameEn})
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
                      key={logoInputValue}
                      src={logoInputValue}
                      alt="Preview"
                      className="max-h-24 max-w-[85%] object-contain select-none"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                      onLoad={(e) => {
                        (e.target as HTMLElement).style.display = "block";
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

            <div className="p-4 border-t border-border/60 bg-muted/10 flex items-center justify-between gap-2 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearLogo}
                className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl cursor-pointer"
              >
                <Trash2 className="size-3.5 me-1" />
                <span>{isRtl ? "خالی کردن لوگو" : "Remove Logo"}</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingLogoLicensor(null)}
                  className="text-xs rounded-xl cursor-pointer"
                >
                  {isRtl ? "انصراف" : "Cancel"}
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={handleSaveLogo}
                  className="text-xs rounded-xl cursor-pointer"
                >
                  <Check className="size-3.5 me-1" />
                  <span>{isRtl ? "ذخیره تغییرات" : "Save Changes"}</span>
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ── 6. Delete Licensor Confirmation Modal (Admin Only) ── */}
      {deletingLicensor && (
        <Dialog open={!!deletingLicensor} onOpenChange={(open) => !open && setDeletingLicensor(null)}>
          <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden rounded-2xl z-[120]">
            <DialogHeader className="p-5 pb-3 border-b border-border/60 bg-destructive/10">
              <DialogTitle className="text-base font-bold text-destructive flex items-center gap-2">
                <AlertTriangle className="size-5 text-destructive shrink-0" />
                <span>{isRtl ? "هشدار حذف کارت لایسنسور" : "Delete Licensor Card"}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground pt-1">
                {isRtl
                  ? `آیا از حذف کارت لایسنسور «${getLicensorDisplayName(deletingLicensor, true)}» اطمینان دارید؟`
                  : `Are you sure you want to delete "${deletingLicensor.nameEn}"?`}
              </DialogDescription>
            </DialogHeader>

            <div className="p-5 space-y-2">
              <p className="text-xs leading-relaxed text-foreground/80">
                {isRtl
                  ? "با تأیید این عملیات، کارت لایسنسور از نمای بانک جامع حذف خواهد شد. این اقدام نیازمند مجوز سطح مدیریت است."
                  : "This will remove this licensor card from the directory view. Administrator permission required."}
              </p>
            </div>

            <div className="p-4 border-t border-border/60 bg-muted/10 flex items-center justify-end gap-2.5 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeletingLicensor(null)}
                className="text-xs rounded-xl cursor-pointer"
              >
                {isRtl ? "انصراف" : "Cancel"}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleConfirmDelete}
                className="text-xs rounded-xl cursor-pointer font-semibold gap-1.5"
              >
                <Trash2 className="size-3.5" />
                <span>{isRtl ? "حذف قطعی کارت" : "Delete Card"}</span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ── 7. Create / Edit Licensor Modal ── */}
      <AddEditLicensorModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          if (actionQuery === "new") {
            router.replace("/customers?tab=licensors");
          }
        }}
        onSave={handleSaveLicensor}
        licensor={editingLicensor}
      />
    </div>
  );
}
