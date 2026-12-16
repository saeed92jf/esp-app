// src/modules/customers/components/HoldingDetailModal.tsx
"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Buildings as Building2, Factory, MapPin, CalendarBlank as Calendar, ShieldCheck, Sparkle as Sparkles, ArrowSquareOut as ExternalLink, DownloadSimple as Download, Phone, ArrowUpRight, X, Stack as Layers, Info, Copy, Check, Camera, PencilSimple as Pencil } from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatLocaleNumber } from "@/lib/format-number";
import { downloadLogo } from "../utils/download-logo";
import type { Holding, HoldingSubsidiary } from "../types/holdings.types";
import { detectImageNeedsDarkBg } from "./EditLogoDialog";
import { getAllUnifiedPlants } from "../utils/petro-unifier";
import { customersService } from "../services/customers.service";
import { CustomerDetailModal } from "./CustomerDetailModal";
import type { Customer } from "../types/customers.types";

interface HoldingDetailModalProps {
  holding: Holding | null;
  isOpen: boolean;
  onClose: () => void;
  onEditLogo?: (holding: Holding) => void;
}

// Helper to resolve subsidiary logo from plant catalog or customer data
function getSubsidiaryLogo(sub: HoldingSubsidiary): string | undefined {
  if (sub.logoUrl) return sub.logoUrl;
  const allPlants = getAllUnifiedPlants();
  if (sub.plantId) {
    const pl = allPlants.find((p) => p.id === sub.plantId);
    if (pl?.logoUrl) return pl.logoUrl;
  }
  const clean = sub.nameFa.replace(/شرکت|پتروشیمی|صنایع/g, "").trim();
  const matched = allPlants.find(
    (p) => p.complexNameFa.includes(clean) || p.nameFa.includes(clean)
  );
  if (matched?.logoUrl) return matched.logoUrl;
  return undefined;
}

export function HoldingDetailModal({
  holding,
  isOpen,
  onClose,
  onEditLogo,
}: HoldingDetailModalProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [activeTab, setActiveTab] = useState<string>("overview");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [selectedSubCustomer, setSelectedSubCustomer] = useState<Customer | null>(null);
  const [loadingSubId, setLoadingSubId] = useState<string | null>(null);

  if (!isOpen || !holding) return null;

  const handleOpenSubsidiary = async (sub: HoldingSubsidiary) => {
    if (loadingSubId) return;
    setLoadingSubId(sub.id);
    try {
      let customer: Customer | null = null;
      if (sub.customerDirectoryId) {
        try {
          customer = await customersService.getCustomer(sub.customerDirectoryId);
        } catch {
          customer = null;
        }
      }
      if (!customer) {
        const res = await customersService.getCustomers({ search: sub.nameFa, limit: 5 });
        customer = res.items?.[0] || null;
      }
      if (!customer) {
        customer = {
          id: sub.customerDirectoryId || `sub_${sub.id}`,
          persian_title_fa: sub.nameFa,
          company_name_en: sub.nameEn || sub.nameFa,
          company_abbrv: sub.companyAbbrv,
          industry: sub.industry,
          city: sub.plantLocation,
          logo_url: getSubsidiaryLogo(sub) || null,
          holding_id: holding.id,
          holding_name_fa: holding.nameFa,
          tse_symbol: sub.tseSymbol,
          main_products_fa: sub.products,
          is_petrochemical: true,
        };
      }
      setSelectedSubCustomer(customer);
    } catch {
      toast.error(isRtl ? "خطا در دریافت اطلاعات شرکت" : "Failed to load company details");
    } finally {
      setLoadingSubId(null);
    }
  };

  const handleCopy = (text: string, fieldId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    toast.success(isRtl ? "کپی شد" : "Copied to clipboard");
    setTimeout(() => setCopiedField(null), 2000);
  };

  const displayName = isRtl ? holding.nameFa : holding.nameEn;
  const displayDescription = isRtl
    ? holding.descriptionFa
    : (holding.descriptionEn || "Major industrial and petrochemical conglomerate managing strategic production assets in Iran.");

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="sm:max-w-4xl md:max-w-4xl lg:max-w-5xl w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] max-h-[92vh] h-[90vh] p-0 gap-0 overflow-hidden flex flex-col bg-card border-border rounded-2xl sm:rounded-3xl shadow-2xl z-[100]"
        showCloseButton={false}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{holding.nameFa}</DialogTitle>
        </DialogHeader>

        {/* ── 1. Modal Top Banner / Header (Sticky) ── */}
        <div className="shrink-0 p-4 sm:p-5 border-b border-border/80 bg-muted/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
            {/* Logo Card */}
            <div className="relative group/logo size-20 sm:size-24 rounded-2xl bg-white dark:bg-zinc-900 border border-border/80 p-2 sm:p-2.5 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
              {holding.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={holding.logoUrl}
                  alt={displayName}
                  className="max-h-full max-w-full object-contain select-none transition-transform duration-200 group-hover/logo:scale-105"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = "none";
                  }}
                />
              ) : (
                <div className="size-full rounded-xl bg-primary/10 text-primary font-bold font-mono text-base flex items-center justify-center">
                  {holding.companyAbbrv.slice(0, 4)}
                </div>
              )}
            </div>

            {/* Holding Title & Tags */}
            <div className="min-w-0 space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="text-[10.5px] py-0 px-2 h-5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-semibold gap-1"
                >
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{isRtl ? "هلدینگ صنعتی فعال" : "Active Conglomerate"}</span>
                </Badge>

                {holding.tseSymbol && (
                  <Badge variant="secondary" className="text-[10px] py-0 px-2 h-5 font-bold bg-primary/10 text-primary border-primary/20">
                    {isRtl ? `نماد بورس: ${holding.tseSymbol}` : `TSE: ${holding.tseSymbol}`}
                  </Badge>
                )}

                <Badge variant="outline" className="text-[10.5px] py-0 px-2 h-5 border-border font-mono font-bold">
                  {holding.companyAbbrv}
                </Badge>
              </div>

              <h2 className="text-base sm:text-xl font-black tracking-tight text-foreground truncate">
                {displayName}
              </h2>
              <p className="text-xs text-muted-foreground truncate font-sans">
                {isRtl ? holding.nameEn : holding.nameFa}
              </p>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
            {onEditLogo && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEditLogo(holding)}
                className="h-8 rounded-xl text-xs gap-1.5 cursor-pointer border-dashed border-primary/40 hover:border-primary hover:bg-primary/[0.04]"
                title={isRtl ? "ویرایش و تغییر لوگوی هلدینگ" : "Edit Logo"}
              >
                <Camera className="size-3.5 text-primary" />
                <span className="hidden sm:inline">{isRtl ? "تغییر لوگو" : "Edit Logo"}</span>
              </Button>
            )}

            {holding.logoUrl && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  const ok = await downloadLogo(holding.logoUrl, holding.nameFa);
                  if (ok) {
                    toast.success(isRtl ? "لوگو دانلود شد." : "Logo downloaded.");
                  }
                }}
                className="h-8 rounded-xl text-xs gap-1.5 cursor-pointer"
                title={isRtl ? "دانلود فایل باکیفیت لوگو" : "Download Logo"}
              >
                <Download className="size-3.5" />
                <span className="hidden sm:inline">{isRtl ? "دانلود لوگو" : "Download"}</span>
              </Button>
            )}

            {holding.codalUrl && (
              <a
                href={holding.codalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-8 px-2.5 rounded-xl border border-border bg-background hover:bg-primary/10 hover:text-primary transition-colors text-xs font-semibold text-muted-foreground gap-1"
                title={isRtl ? "مشاهده در سامانه جامع کدال" : "View on Codal"}
              >
                <span>{isRtl ? "کدال" : "Codal"}</span>
                <ExternalLink className="size-3.5" />
              </a>
            )}

            {holding.website && (
              <a
                href={holding.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center size-8 rounded-xl border border-border bg-background hover:bg-primary/10 hover:text-primary transition-colors text-muted-foreground"
                title={holding.website}
              >
                <ExternalLink className="size-4" />
              </a>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              className="size-8 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-4" />
              <span className="sr-only">Close</span>
            </Button>
          </div>
        </div>

        {/* ── 2. Modal Body with Tabs ── */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="flex-1 flex flex-col min-h-0 gap-0"
          >
            {/* Tabs Navigation Bar */}
            <div className="px-4 sm:px-6 pt-2 bg-background/95 shrink-0">
              <TabsList>
                <TabsTrigger value="overview">
                  <Building2 />
                  <span>{isRtl ? "مشخصات و اطلاعات سازمانی" : "Corporate Overview & Contact"}</span>
                </TabsTrigger>

                <TabsTrigger value="subsidiaries">
                  <Factory />
                  <span>{isRtl ? "شرکت‌ها و مجتمع‌های تابعه" : "Subsidiaries & Plants"}</span>
                  <Badge variant="default" className="text-[10px] py-0 px-1.5 h-4.5 rounded-full font-bold bg-primary text-primary-foreground">
                    {formatLocaleNumber(holding.subsidiaries.length, isRtl)}
                  </Badge>
                </TabsTrigger>

                <TabsTrigger value="sources">
                  <ShieldCheck />
                  <span>{isRtl ? "سامانه کدال و مراجع رسمی" : "Official References"}</span>
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6 scrollbar-thin">
              {/* ── TAB 1: OVERVIEW & CONTACT ── */}
              <TabsContent value="overview" className="space-y-6 mt-0">
                {/* Description Preview */}
                <div className="p-4 rounded-2xl bg-muted/20 border border-border/70 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                    <Info className="size-4 text-primary" />
                    <span>{isRtl ? "معرفی اجمالی هلدینگ" : "Conglomerate Overview"}</span>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground text-justify">
                    {displayDescription}
                  </p>
                </div>

                {/* Corporate Details Table */}
                <div className="space-y-3">
                  <h3 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
                    <Layers className="size-4 text-primary" />
                    <span>{isRtl ? "مشخصات ثبتی و شرکتی" : "Corporate & Registration Specifications"}</span>
                  </h3>

                  <div className="rounded-2xl border border-border/80 overflow-hidden shadow-2xs bg-card">
                    <Table>
                      <TableBody>
                        <TableRow className="border-b border-border/60 hover:bg-transparent">
                          <TableCell className="w-1/3 sm:w-1/4 font-semibold text-xs text-muted-foreground bg-muted/20 py-2.5">
                            {isRtl ? "نام کامل هلدینگ" : "Full Corporate Name"}
                          </TableCell>
                          <TableCell className="text-xs font-bold text-foreground py-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                              <span>{isRtl ? holding.nameFa : holding.nameEn}</span>
                              <Badge variant="outline" className="text-[10px] w-fit font-mono font-bold">
                                {holding.companyAbbrv}
                              </Badge>
                            </div>
                          </TableCell>
                        </TableRow>

                        {holding.tseSymbol && (
                          <TableRow className="border-b border-border/60 hover:bg-transparent">
                            <TableCell className="font-semibold text-xs text-muted-foreground bg-muted/20 py-2.5">
                              {isRtl ? "نماد بازار سرمایه" : "TSE Stock Symbol"}
                            </TableCell>
                            <TableCell className="text-xs py-2.5 font-bold text-foreground">
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="font-bold bg-primary/10 text-primary border-primary/20">
                                  {holding.tseSymbol}
                                </Badge>
                                {holding.codalUrl && (
                                  <a
                                    href={holding.codalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] text-primary hover:underline inline-flex items-center gap-0.5"
                                  >
                                    <span>{isRtl ? "گزارش‌های کدال" : "Codal Reports"}</span>
                                    <ArrowUpRight className="size-3" />
                                  </a>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}

                        {(holding.officeAddressFa || holding.headquartersFa) && (
                          <TableRow className="border-b border-border/60 hover:bg-transparent">
                            <TableCell className="font-semibold text-xs text-muted-foreground bg-muted/20 py-2.5">
                              {isRtl ? "نشانی دفتر مرکزی و ستاد" : "Headquarters Address"}
                            </TableCell>
                            <TableCell className="text-xs py-2.5 text-foreground font-medium leading-relaxed">
                              <div className="flex items-start gap-1.5">
                                <MapPin className="size-3.5 text-primary shrink-0 mt-0.5" />
                                <span>{holding.officeAddressFa || holding.headquartersFa}</span>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}

                        {holding.postalCode && (
                          <TableRow className="border-b border-border/60 hover:bg-transparent">
                            <TableCell className="font-semibold text-xs text-muted-foreground bg-muted/20 py-2.5">
                              {isRtl ? "کد پستی" : "Postal Code"}
                            </TableCell>
                            <TableCell className="text-xs py-2.5 font-mono text-foreground">
                              {holding.postalCode}
                            </TableCell>
                          </TableRow>
                        )}

                        {holding.establishedYear && (
                          <TableRow className="border-b border-border/60 hover:bg-transparent">
                            <TableCell className="font-semibold text-xs text-muted-foreground bg-muted/20 py-2.5">
                              {isRtl ? "سال تأسیس" : "Established Year"}
                            </TableCell>
                            <TableCell className="text-xs py-2.5 text-foreground font-medium">
                              <div className="flex items-center gap-1.5">
                                <Calendar className="size-3.5 text-muted-foreground" />
                                <span className={cn(isRtl && "fa-num")}>{formatLocaleNumber(holding.establishedYear, isRtl)}</span>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}

                        {(holding.nationalIdNumber || holding.registrationNumber) && (
                          <TableRow className="border-b border-border/60 hover:bg-transparent">
                            <TableCell className="font-semibold text-xs text-muted-foreground bg-muted/20 py-2.5">
                              {isRtl ? "شناسه ملی / شماره ثبت" : "National ID / Reg. No."}
                            </TableCell>
                            <TableCell className="text-xs py-2.5 font-mono text-foreground">
                              {holding.nationalIdNumber && <span>{holding.nationalIdNumber}</span>}
                              {holding.registrationNumber && (
                                <span className="text-muted-foreground ms-2">
                                  ({isRtl ? `شماره ثبت: ${holding.registrationNumber}` : `Reg: ${holding.registrationNumber}`})
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        )}

                        {holding.economicCode && (
                          <TableRow className="hover:bg-transparent">
                            <TableCell className="font-semibold text-xs text-muted-foreground bg-muted/20 py-2.5">
                              {isRtl ? "کد اقتصادی" : "Economic Code"}
                            </TableCell>
                            <TableCell className="text-xs py-2.5 font-mono text-foreground">
                              {holding.economicCode}
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Direct Contact Channels */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl border border-border/80 bg-card shadow-2xs space-y-1.5 flex flex-col justify-between">
                    <div className="text-[11px] font-semibold text-muted-foreground flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Phone className="size-3.5 text-primary" />
                        <span>{isRtl ? "تلفن تماس مرکزی" : "Central Telephone"}</span>
                      </span>
                      {holding.officePhone && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={(e) => handleCopy(holding.officePhone || "", "phone", e)}
                          className="size-6 text-muted-foreground hover:text-foreground"
                          title={isRtl ? "کپی شماره" : "Copy"}
                        >
                          {copiedField === "phone" ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                        </Button>
                      )}
                    </div>
                    <div>
                      {holding.officePhone ? (
                        <a
                          href={`tel:${holding.officePhone}`}
                          className="text-xs sm:text-sm font-mono font-bold text-foreground hover:text-primary transition-colors ltr inline-block"
                        >
                          {holding.officePhone}
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground/60 italic">{isRtl ? "ثبت نشده در پرونده" : "Not registered"}</span>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-border/80 bg-card shadow-2xs space-y-1.5 flex flex-col justify-between">
                    <div className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                      <ExternalLink className="size-3.5 text-primary" />
                      <span>{isRtl ? "پایگاه اینترنتی رسمی" : "Official Website"}</span>
                    </div>
                    <div>
                      {holding.website ? (
                        <a
                          href={holding.website.startsWith("http") ? holding.website : `https://${holding.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1 truncate"
                        >
                          <span className="truncate">{holding.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
                          <ArrowUpRight className="size-3.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground/60 italic">{isRtl ? "ثبت نشده در پرونده" : "Not registered"}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Euroslot Pars Engineering Partnership */}
                <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border/80 shadow-2xs space-y-2.5">
                  <div className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
                    <Sparkles className="size-4 text-primary" />
                    <span>{isRtl ? "خدمات و تجهیزات مهندسی یوروصلات پارس" : "Euroslot Pars Engineering Services"}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed text-justify">
                    {isRtl ? (
                      <>
                        شرکت مهندسی <strong>یوروصلات پارس</strong> به عنوان تامین‌کننده دانش‌بنیان، تجهیزات حساس اینترنال رآکتور، توری‌های وِج‌وایر، سنترپایپ‌ها، بسکت‌های کاتالیستی و سیستم‌های فیلتراسیون دقیق را برای مجتمع‌های پتروشیمی و پالایشی تابعه این هلدینگ در مناطق صنعتی عسلویه و ماهشهر بومی‌سازی و تامین می‌نماید.
                      </>
                    ) : (
                      <>
                        <strong>Euroslot Pars</strong> supplies high-precision reactor internals, wedge wire screens, catalyst baskets, center pipes, and filtration packages tailored for the operational complexes of this holding across major petrochemical zones.
                      </>
                    )}
                  </p>
                </div>
              </TabsContent>

              {/* ── TAB 2: SUBSIDIARIES & PLANTS ── */}
              <TabsContent value="subsidiaries" className="space-y-4 mt-0">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
                    <Factory className="size-4 text-primary" />
                    <span>{isRtl ? "فهرست مجتمع‌ها و شرکت‌های تابعه" : "Subsidiary Companies & Complexes"}</span>
                  </h3>
                  <span className="text-xs text-muted-foreground font-medium">
                    {isRtl ? (
                      <span>مجموعاً <strong className="text-primary">{formatLocaleNumber(holding.subsidiaries.length, true)}</strong> شرکت تابعه</span>
                    ) : (
                      <span><strong className="text-primary">{holding.subsidiaries.length}</strong> subsidiaries</span>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {holding.subsidiaries.map((sub) => {
                    const subLogo = getSubsidiaryLogo(sub);
                    const subName = isRtl ? sub.nameFa : (sub.nameEn || sub.nameFa);

                    return (
                      <div
                        key={sub.id}
                        onClick={() => handleOpenSubsidiary(sub)}
                        className="group p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:shadow-md transition-all shadow-2xs space-y-3 flex flex-col justify-between cursor-pointer"
                      >
                        <div className="space-y-3">
                          {/* Large Crisp Logo Showcase */}
                          <div className="w-full h-28 sm:h-32 rounded-xl bg-white dark:bg-zinc-900 border border-border/70 p-3 flex items-center justify-center overflow-hidden shadow-2xs">
                            {subLogo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={subLogo}
                                alt={subName}
                                onLoad={(e) => {
                                  if (detectImageNeedsDarkBg(e.currentTarget, subLogo)) {
                                    e.currentTarget.parentElement?.classList.remove("bg-white", "dark:bg-zinc-900");
                                    e.currentTarget.parentElement?.classList.add("bg-slate-900", "dark:bg-zinc-950");
                                  }
                                }}
                                className="max-h-20 sm:max-h-24 max-w-[85%] object-contain transition-transform duration-200 group-hover:scale-105 select-none"
                              />
                            ) : (
                              <div className="flex flex-col items-center justify-center gap-1 text-muted-foreground/60">
                                <Building2 className="size-7 opacity-60" />
                                <span className="text-[10px] font-semibold uppercase tracking-wider">No Image</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="text-xs sm:text-sm font-bold text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                                {subName}
                              </h4>
                              <div className="text-[11px] text-muted-foreground truncate font-sans mt-0.5">
                                {sub.industry}
                              </div>
                            </div>
                            {sub.tseSymbol && (
                              <Badge variant="outline" className="text-[10px] py-0 px-2 h-5 bg-primary/10 text-primary border-primary/20 font-bold shrink-0">
                                {sub.tseSymbol}
                              </Badge>
                            )}
                          </div>

                          <div className="space-y-1 text-xs">
                            {sub.plantLocation && (
                              <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                                <span>{isRtl ? "موقعیت مجتمع:" : "Location:"}</span>
                                <span className="font-medium text-foreground">{sub.plantLocation}</span>
                              </div>
                            )}
                            {sub.role && (
                              <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                                <span>{isRtl ? "نقش صنعتی:" : "Role:"}</span>
                                <span className="font-medium text-foreground">{sub.role}</span>
                              </div>
                            )}
                          </div>

                          {sub.products && sub.products.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {sub.products.slice(0, 3).map((prod, pIdx) => (
                                <span
                                  key={pIdx}
                                  className="text-[10px] px-1.5 py-0.5 rounded-md bg-muted/60 text-muted-foreground font-medium"
                                >
                                  {prod}
                                </span>
                              ))}
                              {sub.products.length > 3 && (
                                <span className="text-[10px] px-1 py-0.5 rounded-md bg-muted/40 text-muted-foreground/80 font-mono">
                                  +{sub.products.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                          <Link
                            href={`/esp-bank/customer/all?search=${encodeURIComponent(sub.nameFa)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-[11px] font-semibold text-muted-foreground hover:text-primary hover:underline flex items-center gap-1"
                          >
                            <span>{isRtl ? "کارت در همه مشتریان" : "In All Clients"}</span>
                            <ArrowUpRight className="size-3" />
                          </Link>
                          {sub.plantId && (
                            <Link
                              href={`/esp-bank/customer/all?search=${encodeURIComponent(sub.nameFa)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
                            >
                              <span>{isRtl ? "پلنت" : "Plant"}</span>
                              <ArrowUpRight className="size-3" />
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </TabsContent>

              {/* ── TAB 3: OFFICIAL REFERENCES ── */}
              <TabsContent value="sources" className="space-y-4 mt-0">
                <h3 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
                  <ShieldCheck className="size-4 text-emerald-500" />
                  <span>{isRtl ? "اسناد مالی، کدال و مراجع رسمی اطلاعات" : "Official References & Registry"}</span>
                </h3>

                <div className="space-y-3">
                  {holding.codalUrl && (
                    <div className="p-3.5 rounded-2xl bg-card border border-border/80 shadow-2xs flex items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <div className="font-bold text-foreground">{isRtl ? "سامانه جامع اطلاع‌رسانی ناشران (کدال)" : "Codal Disclosure System"}</div>
                        <div className="text-[11px] text-muted-foreground">{isRtl ? `گزارش‌های رسمی و صورت‌های مالی حسابرسی‌شده نماد ${holding.tseSymbol || holding.companyAbbrv}` : "Official audited financial reports"}</div>
                      </div>
                      <a
                        href={holding.codalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1 font-semibold text-xs shrink-0"
                      >
                        <span>{isRtl ? "مشاهده در کدال" : "View on Codal"}</span>
                        <ArrowUpRight className="size-3.5" />
                      </a>
                    </div>
                  )}

                  {holding.tsetmcUrl && (
                    <div className="p-3.5 rounded-2xl bg-card border border-border/80 shadow-2xs flex items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <div className="font-bold text-foreground">{isRtl ? "شرکت مدیریت فناوری بورس تهران (TSETMC)" : "Tehran Stock Exchange Technology Management (TSETMC)"}</div>
                        <div className="text-[11px] text-muted-foreground">{isRtl ? `اطلاعات معاملاتی و تابلوی بورس نماد ${holding.tseSymbol || holding.companyAbbrv}` : "Live market trading and ticker data"}</div>
                      </div>
                      <a
                        href={holding.tsetmcUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1 font-semibold text-xs shrink-0"
                      >
                        <span>{isRtl ? "مشاهده در TSETMC" : "View on TSETMC"}</span>
                        <ArrowUpRight className="size-3.5" />
                      </a>
                    </div>
                  )}

                  {holding.website && (
                    <div className="p-3.5 rounded-2xl bg-card border border-border/80 shadow-2xs flex items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <div className="font-bold text-foreground">{isRtl ? "پایگاه اینترنتی رسمی هلدینگ" : "Official Holding Portal"}</div>
                        <div className="text-[11px] text-muted-foreground">{holding.website}</div>
                      </div>
                      <a
                        href={holding.website.startsWith("http") ? holding.website : `https://${holding.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1 font-semibold text-xs shrink-0"
                      >
                        <span>{isRtl ? "مشاهده وب‌سایت" : "Visit Website"}</span>
                        <ArrowUpRight className="size-3.5" />
                      </a>
                    </div>
                  )}

                  <div className="p-4 rounded-2xl border border-border/80 bg-muted/20 text-xs text-muted-foreground space-y-1">
                    <div>{isRtl ? "منبع اطلاعات شرکتی: پایگاه داده رسمی ثبت شرکت‌ها و اطلاعات تاییدشده سازمانی." : "Source: Official corporate registry and verified enterprise customer records."}</div>
                    <div>{isRtl ? "کلیه اطلاعات بر اساس داده‌های موثق و اسناد ثبتی رسمی تنظیم گردیده‌اند." : "All corporate data is verified against official documentation."}</div>
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* ── 3. Modal Footer ── */}
        <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-border/80 bg-muted/30 flex items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-primary" />
            <span className="hidden sm:inline">
              {isRtl ? "اطلاعات موثق هلدینگ‌های صنعتی و انرژی ایران" : "Iran Verified Energy & Industrial Holdings Directory"}
            </span>
          </div>

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onClose}
            className="rounded-xl text-xs font-semibold px-5 h-8 cursor-pointer"
          >
            {isRtl ? "بستن" : "Close"}
          </Button>
        </div>
      </DialogContent>

      <CustomerDetailModal
        customer={selectedSubCustomer}
        isOpen={!!selectedSubCustomer}
        onClose={() => setSelectedSubCustomer(null)}
      />
    </Dialog>
  );
}
