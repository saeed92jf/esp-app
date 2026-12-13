"use client";

import React, { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  BookOpenText,
  Compass,
  MagnifyingGlass,
  ShieldCheck,
  SquaresFour,
  Ruler,
  SealCheck,
} from "@phosphor-icons/react";
import { Link, useRouter } from "@/i18n/navigation";
import {
  ModuleContentSkeleton,
  ModuleMobileSidebarTrigger,
  ModuleSidebarNav,
  ModuleSidebarToggle,
  getModuleSidebarItemClass,
  useModuleRouteTransition,
  useModuleSidebarState,
} from "@/components/layout/module-sidebar-toggle";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type GuidelineCategory = "all" | "engineering" | "quality" | "hse" | "design";

interface GuidelineItem {
  id: string;
  code: string;
  category: Exclude<GuidelineCategory, "all">;
  titleEn: string;
  titleFa: string;
  summaryEn: string;
  summaryFa: string;
  revision: string;
}

const GUIDELINE_CATEGORIES: {
  id: GuidelineCategory;
  labelEn: string;
  labelFa: string;
  icon: React.ComponentType<{ className?: string; weight?: "duotone" | "bold" | "regular" }>;
  href: string;
}[] = [
  { id: "all", labelEn: "All Guidelines", labelFa: "همه دستورالعمل‌ها", icon: SquaresFour, href: "/guidelines" },
  { id: "engineering", labelEn: "Engineering Standards", labelFa: "استانداردهای مهندسی", icon: Compass, href: "/guidelines?category=engineering" },
  { id: "quality", labelEn: "Quality & ISO 9001", labelFa: "کیفیت و ایزو ۹۰۰۱", icon: SealCheck, href: "/guidelines?category=quality" },
  { id: "hse", labelEn: "HSE & Safety", labelFa: "ایمنی و بهداشت HSE", icon: ShieldCheck, href: "/guidelines?category=hse" },
  { id: "design", labelEn: "Design & Drafting", labelFa: "طراحی و نقشه‌کشی", icon: Ruler, href: "/guidelines?category=design" },
];

const GUIDELINES_CATALOG: GuidelineItem[] = [
  {
    id: "asme-viii-div1",
    code: "ASME VIII Div. 1",
    category: "engineering",
    titleEn: "Pressure Vessel Mechanical Design Guideline",
    titleFa: "دستورالعمل طراحی مکانیکی مخازن تحت فشار",
    summaryEn: "Design pressure, corrosion allowance, nozzle reinforcement, and hydrotest calculation rules.",
    summaryFa: "ضوابط فشار طراحی، تلرانس خوردگی، تقویت نازل‌ها و محاسبات تست هیدرواستاتیک.",
    revision: "Rev. 2025",
  },
  {
    id: "api-650-620",
    code: "API 650 / 620",
    category: "engineering",
    titleEn: "Atmospheric & Low-Pressure Storage Tank Standard",
    titleFa: "استاندارد مخازن ذخیره اتمسفریک و کم‌فشار",
    summaryEn: "Shell thickness, wind girder sizing, roof design, and weld inspection criteria.",
    summaryFa: "محاسبه ضخامت جداره، رینگ باد، طراحی سقف و معیارهای بازرسی جوش.",
    revision: "Rev. 13",
  },
  {
    id: "tema-exchangers",
    code: "TEMA R / C",
    category: "engineering",
    titleEn: "Shell & Tube Heat Exchanger Mechanical Guideline",
    titleFa: "دستورالعمل مبدل‌های حرارتی پوسته و لوله",
    summaryEn: "Tube sheet layout, baffle spacing, thermal expansion, and vibration checks.",
    summaryFa: "چیدمان تیوب‌شیت، فاصله بافل‌ها، انبساط حرارتی و کنترل ارتعاش.",
    revision: "10th Ed.",
  },
  {
    id: "iso-9001-qms",
    code: "ISO 9001:2015",
    category: "quality",
    titleEn: "Quality Management & Document Control Procedure",
    titleFa: "روش اجرایی مدیریت کیفیت و کنترل اسناد",
    summaryEn: "Document numbering, revision control, approval workflows, and non-conformance handling.",
    summaryFa: "شماره‌گذاری اسناد، کنترل ویرایش، گردش تایید و مدیریت عدم انطباق‌ها.",
    revision: "QM-01",
  },
  {
    id: "itp-welding-ndt",
    code: "QC-ITP-04",
    category: "quality",
    titleEn: "Inspection & Test Plan (ITP) for Fabrication",
    titleFa: "طرح بازرسی و آزمون (ITP) ساخت تجهیزات",
    summaryEn: "Hold, witness, and review points for RT, UT, PT, MT, PMI, and dimensional checks.",
    summaryFa: "نقاط توقف، نظارت و بررسی برای آزمون‌های غیرمخرب و کنترل ابعادی.",
    revision: "Rev. 04",
  },
  {
    id: "hse-workshop",
    code: "HSE-STD-01",
    category: "hse",
    titleEn: "Workshop Lifting, Hot Work & Confined Space Safety",
    titleFa: "دستورالعمل ایمنی لیفتینگ، کار گرم و فضای بسته کارگاه",
    summaryEn: "Permit-to-work requirements, PPE compliance, rigging checks, and emergency response.",
    summaryFa: "الزامات مجوز کار، تجهیزات حفاظت فردی، بازرسی قلاب‌ها و واکنش اضطراری.",
    revision: "Rev. 03",
  },
  {
    id: "drafting-cad-std",
    code: "ENG-CAD-02",
    category: "design",
    titleEn: "Engineering Drawing & Title Block Standard",
    titleFa: "استاندارد نقشه‌های مهندسی و جدول مشخصات (Title Block)",
    summaryEn: "Layer conventions, GD&T tolerances, weld symbols, and BOM formatting for fabrication drawings.",
    summaryFa: "قواعد لایه‌بندی، تلرانس‌های هندسی، علائم جوش و فرمت لیست متریال (BOM).",
    revision: "Rev. 05",
  },
];

export function GuidelinesPageContainer() {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category") as GuidelineCategory | null;

  const activeCategory: GuidelineCategory = useMemo(() => {
    if (
      categoryParam === "engineering" ||
      categoryParam === "quality" ||
      categoryParam === "hse" ||
      categoryParam === "design"
    ) {
      return categoryParam;
    }
    return "all";
  }, [categoryParam]);

  const [sidebarOpen, setSidebarOpen] = useModuleSidebarState("guidelines", false);
  const [searchQuery, setSearchQuery] = useState("");

  const {
    activeKey: displayNavKey,
    isNavigating,
    handleLinkClick,
  } = useModuleRouteTransition<GuidelineCategory>(activeCategory);

  const filteredGuidelines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GUIDELINES_CATALOG.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.titleFa.toLowerCase().includes(q) ||
        item.summaryEn.toLowerCase().includes(q) ||
        item.summaryFa.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const activeMeta =
    GUIDELINE_CATEGORIES.find((c) => c.id === activeCategory) ??
    GUIDELINE_CATEGORIES[0];

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      <div className="flex flex-1 w-full relative">
        <ModuleMobileSidebarTrigger
          isOpen={sidebarOpen}
          onOpen={() => setSidebarOpen(true)}
        />
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={cn(
            "flex flex-col shrink-0 sticky top-[var(--header-height)] self-start max-h-[calc(100dvh-var(--header-height)-var(--footer-height))] bg-panel/95 max-md:backdrop-blur-xl md:bg-transparent z-30 transition-[width,transform,opacity] duration-150 ease-out overflow-y-auto overflow-x-hidden border-none py-6",
            "absolute md:sticky start-0 top-0 md:top-[var(--header-height)]",
            sidebarOpen
              ? "w-64 translate-x-0 opacity-100 shadow-xl md:shadow-none"
              : "max-md:-translate-x-full max-md:rtl:translate-x-full max-md:opacity-0 max-md:pointer-events-none md:translate-x-0 md:rtl:translate-x-0 md:opacity-100 md:pointer-events-auto w-[52px] sm:w-[64px]"
          )}
        >
          <TooltipProvider>
            <ModuleSidebarNav
              navKey="guidelines"
              activeKey={displayNavKey}
              isOpen={sidebarOpen}
            >
              <ModuleSidebarToggle
                isOpen={sidebarOpen}
                onToggle={() => setSidebarOpen((v) => !v)}
              />
              {GUIDELINE_CATEGORIES.map((item) => {
                const NavIcon = item.icon;
                const isActive = displayNavKey === item.id;
                const label = isRtl ? item.labelFa : item.labelEn;

                const buttonElement = (
                  <Link
                    key={item.id}
                    href={item.href}
                    data-sidebar-active={isActive ? "true" : undefined}
                    onMouseEnter={() => router.prefetch(item.href)}
                    onFocus={() => router.prefetch(item.href)}
                    onClick={(e) =>
                      handleLinkClick(
                        e,
                        item.id,
                        () => router.push(item.href),
                        () => {
                          if (
                            typeof window !== "undefined" &&
                            window.innerWidth < 768
                          ) {
                            setSidebarOpen(false);
                          }
                        }
                      )
                    }
                    className={getModuleSidebarItemClass(sidebarOpen, isActive)}
                    aria-label={label}
                  >
                    <div className="size-[42px] shrink-0 flex items-center justify-center">
                      <NavIcon
                        weight="duotone"
                        className={cn(
                          "size-5 shrink-0 transition-colors duration-150",
                          isActive
                            ? "text-white"
                            : "text-slate-500 dark:text-slate-400 group-hover:text-foreground"
                        )}
                      />
                    </div>
                    <span
                      className={cn(
                        "inline-block text-sm whitespace-nowrap truncate overflow-hidden transition-[max-width,opacity,padding] duration-150 ease-out select-none",
                        isActive
                          ? "font-semibold text-white"
                          : "font-medium text-foreground/75 group-hover:text-foreground",
                        sidebarOpen
                          ? "opacity-100 max-w-[170px] pe-3 ps-1"
                          : "opacity-0 max-w-0 pe-0 ps-0 pointer-events-none"
                      )}
                    >
                      {label}
                    </span>
                  </Link>
                );

                if (!sidebarOpen) {
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>{buttonElement}</TooltipTrigger>
                      <TooltipContent
                        side={isRtl ? "left" : "right"}
                        className="text-xs font-medium"
                      >
                        {label}
                      </TooltipContent>
                    </Tooltip>
                  );
                }

                return buttonElement;
              })}
            </ModuleSidebarNav>
          </TooltipProvider>
        </aside>

        <main className="flex-1 bg-transparent w-full relative z-10 px-4 sm:px-8 py-4 sm:py-6 max-w-7xl mx-auto animate-in fade-in duration-150">
          {isNavigating ? (
            <ModuleContentSkeleton />
          ) : (
            <div className="space-y-6">
              {/* Page Heading & Search */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border/60 pb-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <BookOpenText
                      weight="duotone"
                      className="size-6 text-primary shrink-0"
                    />
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                      {isRtl ? activeMeta.labelFa : activeMeta.labelEn}
                    </h1>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {isRtl
                      ? "مرجع دستورالعمل‌های مهندسی، استانداردهای ساخت، کنترل کیفیت و ایمنی کارگاه"
                      : "Reference library for engineering standards, quality procedures, drafting rules, and HSE guidelines."}
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <MagnifyingGlass className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isRtl ? "جستجوی استاندارد یا کد..." : "Search standard or code..."
                    }
                    className="ps-9 bg-background"
                  />
                </div>
              </div>

              {/* Guidelines Grid */}
              {filteredGuidelines.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center text-sm text-muted-foreground">
                  {isRtl
                    ? "موردی مطابق جستجوی شما یافت نشد."
                    : "No guidelines matched your search."}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredGuidelines.map((item) => (
                    <div
                      key={item.id}
                      className="group flex flex-col justify-between gap-4 rounded-2xl border border-border/70 bg-card/90 p-5 shadow-2xs transition-colors hover:border-primary/40 hover:bg-card"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="secondary" className="font-mono text-[11px]">
                            {item.code}
                          </Badge>
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {item.revision}
                          </span>
                        </div>
                        <h2 className="text-sm font-semibold leading-snug text-foreground">
                          {isRtl ? item.titleFa : item.titleEn}
                        </h2>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {isRtl ? item.summaryFa : item.summaryEn}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
