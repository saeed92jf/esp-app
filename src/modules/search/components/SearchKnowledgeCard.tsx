// src/modules/search/components/SearchKnowledgeCard.tsx
"use client";

import React from "react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  TreeStructure,
  Kanban,
  ListChecks,
  Buildings,
  FileMagnifyingGlass,
  BookOpenText,
  Lightbulb,
  VideoCamera,
  Lifebuoy,
  AddressBook,
  ChatCircleDots,
  House,
  ShieldCheck,
  Archive,
  Gauge,
  Warehouse,
  Database,
  Images,
  Users,
} from "@phosphor-icons/react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { AppIcon } from "@/components/ui/app-icon";
import { IconGradients } from "@/components/ui/icon-gradients";
import { NAVIGATION, resolveNavIconGradient, type NavColor } from "@/config/navigation";
import { HighlightMatch } from "@/components/ui/highlight-match";
import { cn } from "@/lib/utils";
import type { SearchItem } from "../types/search.types";

interface Sitelink {
  labelFa: string;
  labelEn: string;
  href: string;
}

interface ModuleConfig {
  icon: PhosphorIcon;
  color: NavColor;
  badgeFa: string;
  badgeEn: string;
  sitelinks: Sitelink[];
}

const MODULE_REGISTRY: Record<string, ModuleConfig> = {
  "/ESP-Flow": {
    icon: TreeStructure,
    color: "violet",
    badgeFa: "ماژول اصلی محاسبات فرایندی",
    badgeEn: "Process Simulation & Vessel Design",
    sitelinks: [
      { labelFa: "محاسبات مخازن ASME", labelEn: "ASME Calculations", href: "/ESP-Flow" },
      { labelFa: "شبیه‌سازی جریان فرایند", labelEn: "Process Simulation", href: "/ESP-Flow" },
      { labelFa: "هندسه، هد و متریال", labelEn: "Geometry & Materials", href: "/ESP-Flow" },
    ],
  },
  "/projects": {
    icon: Kanban,
    color: "blue",
    badgeFa: "سامانه جامع مدیریت پروژه‌ها",
    badgeEn: "Engineering Projects & VDIS",
    sitelinks: [
      { labelFa: "فهرست پروژه‌های فعال", labelEn: "Active Projects", href: "/projects" },
      { labelFa: "ثبت و تعریف پروژه جدید", labelEn: "New Project", href: "/projects/new" },
      { labelFa: "کارتابل ترنسمیتال و نامه‌ها", labelEn: "Letters & Transmittals", href: "/projects/letters" },
    ],
  },
  "/tasks": {
    icon: ListChecks,
    color: "sky",
    badgeFa: "سامانه مدیریت وظایف و تسک‌ها",
    badgeEn: "Tasks & Kanban Workflow",
    sitelinks: [
      { labelFa: "تخته کانبان تسک‌ها", labelEn: "Kanban Board", href: "/tasks" },
      { labelFa: "ثبت تسک جدید", labelEn: "New Task", href: "/tasks/new" },
      { labelFa: "تسک‌های یورواسلات پارس", labelEn: "Euroslot Tasks", href: "/tasks?company=euroslot" },
      { labelFa: "تسک‌های نانو پالایش سرام", labelEn: "Nano Ceram Tasks", href: "/tasks?company=nano" },
    ],
  },
  "/customers": {
    icon: Buildings,
    color: "teal",
    badgeFa: "اطلس جامع صنایع و لایسنسورها (ESP Customers)",
    badgeEn: "ESP Customers - Clients & Licensors",
    sitelinks: [
      { labelFa: "مشتریان و صنایع", labelEn: "Clients & Complexes", href: "/customers" },
      { labelFa: "دایرکتوری لایسنسورها", labelEn: "Licensors Directory", href: "/customers?tab=licensors" },
      { labelFa: "ثبت کارفرمای جدید", labelEn: "Add Customer", href: "/customers/new" },
    ],
  },
  "/assets": {
    icon: Gauge,
    color: "cyan",
    badgeFa: "مدیریت ماشین‌آلات و تجهیزات (ESP Asset)",
    badgeEn: "ESP Asset - Industrial Machinery",
    sitelinks: [
      { labelFa: "شناسنامه ماشین‌آلات", labelEn: "Machinery Registry", href: "/assets" },
      { labelFa: "دسته‌بندی تجهیزات", labelEn: "Asset Categories", href: "/assets" },
      { labelFa: "موقعیت‌های استقرار", labelEn: "Plant Locations", href: "/assets" },
    ],
  },
  "/warehouse": {
    icon: Warehouse,
    color: "amber",
    badgeFa: "انبارداری و قطعات کارخانه (ESP Warehouse)",
    badgeEn: "ESP Warehouse - Factory Inventory",
    sitelinks: [
      { labelFa: "موجودی قطعات و اقلام", labelEn: "Inventory & SKUs", href: "/warehouse" },
      { labelFa: "قفسه‌بندی و جایگاه‌ها", labelEn: "Bays & Locations", href: "/warehouse" },
      { labelFa: "گردش کالا و ترانزاکشن", labelEn: "Stock Transactions", href: "/warehouse" },
    ],
  },
  "/datasheet-ai": {
    icon: FileMagnifyingGlass,
    color: "cyan",
    badgeFa: "سامانه هوش مصنوعی استخراج دیتاشیت",
    badgeEn: "Datasheet AI Extractor",
    sitelinks: [
      { labelFa: "بارگذاری دیتاشیت PDF", labelEn: "Upload Datasheet", href: "/datasheet-ai" },
      { labelFa: "تحلیل پارامترها و جداول", labelEn: "Parameters & Tables", href: "/datasheet-ai" },
    ],
  },
  "/dictionary": {
    icon: BookOpenText,
    color: "emerald",
    badgeFa: "واژه‌نامه تخصصی مهندسی و استانداردها",
    badgeEn: "Engineering Dictionary & Standards",
    sitelinks: [
      { labelFa: "جستجوی واژگان تخصصی", labelEn: "Search Terms", href: "/dictionary" },
      { labelFa: "کدهای استاندارد ASME / API", labelEn: "ASME & API Codes", href: "/dictionary" },
    ],
  },
  "/did-you-know": {
    icon: Lightbulb,
    color: "amber",
    badgeFa: "دانستنی‌های علمی و فرمول‌های مهندسی",
    badgeEn: "Scientific & Engineering Insights",
    sitelinks: [
      { labelFa: "کارت‌های علمی و دانستنی‌ها", labelEn: "Science Insights", href: "/did-you-know" },
    ],
  },
  "/aparat": {
    icon: VideoCamera,
    color: "rose",
    badgeFa: "ویدیوها و دوره‌های آموزشی مهندسی",
    badgeEn: "Video Tutorials & Webinars",
    sitelinks: [
      { labelFa: "ویدیوها و آموزش‌های آپارات", labelEn: "Video Tutorials", href: "/aparat" },
    ],
  },
  "/bug-reports": {
    icon: Lifebuoy,
    color: "rose",
    badgeFa: "مرکز گزارش خطا و ایشو سنتر",
    badgeEn: "System Issue Center",
    sitelinks: [
      { labelFa: "ثبت گزارش باگ جدید", labelEn: "Report Issue", href: "/bug-reports" },
      { labelFa: "پیگیری گزارش‌های من", labelEn: "My Bug Reports", href: "/bug-reports" },
    ],
  },
  "/directory": {
    icon: AddressBook,
    color: "sky",
    badgeFa: "دفترچه تلفن پرسنل و چارت سازمانی",
    badgeEn: "Personnel Directory",
    sitelinks: [
      { labelFa: "شماره‌های داخلی پرسنل", labelEn: "Internal Extensions", href: "/directory" },
      { labelFa: "چارت سازمانی", labelEn: "Organization Chart", href: "/directory" },
    ],
  },
  "/community": {
    icon: ChatCircleDots,
    color: "indigo",
    badgeFa: "تالار گفتگو و پرسش و پاسخ تخصصی",
    badgeEn: "Engineering Community & Q&A",
    sitelinks: [
      { labelFa: "پرسش‌های فنی اخیر", labelEn: "Recent Questions", href: "/community" },
      { labelFa: "ثبت پرسش جدید", labelEn: "Ask Question", href: "/community" },
    ],
  },
  "/dashboard": {
    icon: House,
    color: "blue",
    badgeFa: "میز کار و داشبورد مرکزی",
    badgeEn: "Central Management Dashboard",
    sitelinks: [
      { labelFa: "پروژه‌های من", labelEn: "My Projects", href: "/dashboard?tab=projects" },
      { labelFa: "تسک‌های من", labelEn: "My Tasks", href: "/dashboard?tab=tasks" },
      { labelFa: "تقویم کاری", labelEn: "Work Calendar", href: "/dashboard?tab=calendar" },
    ],
  },
  "/engineering/esp-coding": {
    icon: TreeStructure,
    color: "emerald",
    badgeFa: "کدگذاری قطعات و محصولات (ESP Coding)",
    badgeEn: "ESP Coding - Equipment & Product Codification",
    sitelinks: [
      { labelFa: "ورک‌بنچ کدگذاری", labelEn: "Coding Workbench", href: "/engineering/esp-coding/workbench" },
      { labelFa: "محصولات ثبت‌شده", labelEn: "Registered Products", href: "/engineering/esp-coding/products" },
      { labelFa: "کدگذاری فرم و متریال", labelEn: "Form & Material Coding", href: "/engineering/esp-coding/form-coding" },
    ],
  },
  "/engineering/esp-material": {
    icon: Database,
    color: "teal",
    badgeFa: "مستر دیتای متریال (ESP Material)",
    badgeEn: "ESP Material - Master Material Database",
    sitelinks: [
      { labelFa: "مستر متریال", labelEn: "Material Master", href: "/engineering/esp-material/master" },
      { labelFa: "طبقه‌بندی متریال", labelEn: "Material Classification", href: "/engineering/esp-material/classification" },
    ],
  },
  "/projects/experience": {
    icon: FileMagnifyingGlass,
    color: "indigo",
    badgeFa: "بانک سوابق پروژه‌ها (ESP Experience)",
    badgeEn: "ESP Experience - Project Track Record",
    sitelinks: [
      { labelFa: "سوابق پروژه‌های شرکت", labelEn: "Experience List", href: "/projects/experience" },
    ],
  },
  "/projects/gallery": {
    icon: Images,
    color: "teal",
    badgeFa: "گالری تصاویر پروژه‌ها (ESP Gallery)",
    badgeEn: "ESP Gallery - Project Photo Archive",
    sitelinks: [
      { labelFa: "گالری تصاویر پروژه‌ها", labelEn: "All Project Photos", href: "/projects/gallery" },
    ],
  },
  "/admin": {
    icon: ShieldCheck,
    color: "slate",
    badgeFa: "پنل مدیریت کاربران و سیستم",
    badgeEn: "System Administration Panel",
    sitelinks: [
      { labelFa: "مدیریت کاربران و دسترسی‌ها", labelEn: "User Management", href: "/admin/users" },
      { labelFa: "درخواست‌های عضویت", labelEn: "Registration Requests", href: "/admin/requests" },
      { labelFa: "لاگ‌ها و مانیتورینگ", labelEn: "Audit Logs", href: "/admin/audit-logs" },
    ],
  },
};

interface SearchKnowledgeCardProps {
  item: SearchItem;
  query: string;
  locale: string;
  isRtl: boolean;
}

export function SearchKnowledgeCard({
  item,
  query,
  locale,
  isRtl,
}: SearchKnowledgeCardProps) {
  const isQueryEn = /[a-zA-Z]/.test(query) && !/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(query);
  const isQueryFa = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(query);
  const showEnglish = isQueryEn || (locale === "en" && !isQueryFa);

  // Match module configuration by normalized path or dynamically from NAVIGATION
  const normalizedHref = item.href.split("?")[0].replace(/\/+$/, "");
  const navMatch = NAVIGATION.flatMap((g) => g.items.map((it) => ({ item: it, group: g }))).find(
    ({ item: navItem }) =>
      navItem.href.toLowerCase() === item.href.toLowerCase() ||
      navItem.href.split("?")[0].toLowerCase() === normalizedHref.toLowerCase()
  );

  const modConfig =
    MODULE_REGISTRY[item.href] ||
    MODULE_REGISTRY[normalizedHref] ||
    Object.entries(MODULE_REGISTRY).find(([key]) =>
      normalizedHref.toLowerCase() === key.toLowerCase()
    )?.[1];

  const isModule = Boolean(
    modConfig ||
    navMatch ||
    item.category === "modules" ||
    item.id.startsWith("mod-")
  );

  const displayTitle = showEnglish && item.titleEn ? item.titleEn : item.title;

  // Icon & color determination
  const PhosphorIconComponent: PhosphorIcon = modConfig
    ? modConfig.icon
    : navMatch?.item.icon || navMatch?.group.icon
    ? (navMatch.item.icon || navMatch.group.icon)!
    : item.category === "projects"
    ? Archive
    : item.category === "customers"
    ? Buildings
    : item.category === "assets"
    ? Gauge
    : item.category === "warehouse"
    ? Warehouse
    : item.category === "coding"
    ? TreeStructure
    : item.category === "personnel"
    ? Users
    : item.category === "community"
    ? ChatCircleDots
    : item.category === "gallery"
    ? Images
    : item.category === "videos"
    ? VideoCamera
    : item.category === "dictionary"
    ? BookOpenText
    : item.category === "tasks"
    ? ListChecks
    : TreeStructure;

  const colorToken: NavColor = modConfig
    ? modConfig.color
    : navMatch
    ? (navMatch.item.color || navMatch.group.color || "blue")
    : item.category === "projects"
    ? "blue"
    : item.category === "customers" || item.category === "gallery"
    ? "teal"
    : item.category === "assets"
    ? "cyan"
    : item.category === "warehouse"
    ? "amber"
    : item.category === "coding" || item.category === "dictionary"
    ? "emerald"
    : item.category === "videos"
    ? "rose"
    : item.category === "tasks" || item.category === "personnel"
    ? "sky"
    : item.category === "community"
    ? "indigo"
    : "violet";

  const actionText = showEnglish ? "Open" : "ورود";
  const pathPreview = `esp.app${item.href.split("?")[0]}`;

  return (
    <div
      dir={showEnglish ? "ltr" : isRtl ? "rtl" : "ltr"}
      className={cn(
        "mb-4 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/80 px-3.5 py-2.5 transition-colors hover:border-border",
        showEnglish ? "text-left" : isRtl ? "text-right" : "text-left"
      )}
    >
      <IconGradients />

      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div
          className={cn(
            "size-9 rounded-lg flex items-center justify-center shrink-0 border border-border/60 bg-muted/40",
            resolveNavIconGradient(colorToken)
          )}
        >
          <AppIcon icon={PhosphorIconComponent} className="size-5" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-[14.5px] sm:text-[15px] font-medium leading-tight truncate">
            <Link
              href={item.href}
              className="text-[#1a0dab] hover:underline dark:text-[#8ab4f8] focus:outline-none focus:underline"
            >
              <HighlightMatch
                text={displayTitle}
                query={query}
                highlightClassName="font-bold text-[#1a0dab] dark:text-[#8ab4f8]"
              />
            </Link>
          </h2>
          <p className="text-[11.5px] text-[#4d5156] dark:text-[#9aa0a6] truncate mt-0.5 font-mono">
            {pathPreview}
          </p>
        </div>
      </div>

      <Button
        asChild
        size="sm"
        variant="outline"
        className="h-8 rounded-lg px-3 text-xs font-medium shrink-0 gap-1 text-[#1a0dab] dark:text-[#8ab4f8] border-border/70 hover:bg-muted/60"
      >
        <Link href={item.href}>
          <span>{actionText}</span>
          <ArrowUpRight className="size-3.5 rtl:rotate-[-90deg] ltr:rotate-0" />
        </Link>
      </Button>
    </div>
  );
}
