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
import { Link } from "@/i18n/navigation";
import { AppIcon } from "@/components/ui/app-icon";
import { IconGradients } from "@/components/ui/icon-gradients";
import { NAVIGATION, resolveNavIconGradient, type NavColor } from "@/config/navigation";
import { HighlightMatch } from "@/components/ui/highlight-match";
import { cn } from "@/lib/utils";
import type { SearchItem } from "../types/search.types";

interface ModuleConfig {
  icon: PhosphorIcon;
  color: NavColor;
  shortFa?: string;
  shortEn?: string;
}

const MODULE_REGISTRY: Record<string, ModuleConfig> = {
  "/ESP-Flow": { icon: TreeStructure, color: "violet", shortFa: "ESP Flow", shortEn: "ESP Flow" },
  "/projects": { icon: Kanban, color: "blue", shortFa: "پروژه‌ها", shortEn: "ESP Projects" },
  "/tasks": { icon: ListChecks, color: "sky", shortFa: "وظایف", shortEn: "ESP Tasks" },
  "/esp-bank/customer/all": { icon: Buildings, color: "teal", shortFa: "اطلس صنایع", shortEn: "ESP Atlas" },
  "/assets": { icon: Gauge, color: "cyan", shortFa: "تجهیزات", shortEn: "ESP Asset" },
  "/warehouse": { icon: Warehouse, color: "amber", shortFa: "انبار", shortEn: "ESP Warehouse" },
  "/engineering/esp-coding": { icon: TreeStructure, color: "emerald", shortFa: "کدینگ", shortEn: "ESP Coding" },
  "/engineering/esp-material": { icon: Database, color: "teal", shortFa: "متریال", shortEn: "ESP Material" },
  "/projects/all-projects": { icon: Database, color: "indigo", shortFa: "همه پروژه‌ها", shortEn: "ESP All Projects" },
  "/projects/experience": { icon: Database, color: "indigo", shortFa: "همه پروژه‌ها", shortEn: "ESP All Projects" },
  "/projects/gallery": { icon: Images, color: "teal", shortFa: "گالری", shortEn: "ESP Gallery" },
  "/datasheet-ai": { icon: FileMagnifyingGlass, color: "cyan", shortFa: "دیتاشیت AI", shortEn: "ESP Datasheet" },
  "/dictionary": { icon: BookOpenText, color: "emerald", shortFa: "واژه‌نامه", shortEn: "ESP Dictionary" },
  "/did-you-know": { icon: Lightbulb, color: "amber", shortFa: "دانستنی‌ها", shortEn: "ESP Insights" },
  "/aparat": { icon: VideoCamera, color: "rose", shortFa: "ویدیوها", shortEn: "ESP Videos" },
  "/bug-reports": { icon: Lifebuoy, color: "rose", shortFa: "گزارش خطا", shortEn: "Issue Center" },
  "/directory": { icon: AddressBook, color: "sky", shortFa: "پرسنل", shortEn: "ESP Personnel" },
  "/community": { icon: ChatCircleDots, color: "indigo", shortFa: "تالار گفتگو", shortEn: "ESP Community" },
  "/dashboard": { icon: House, color: "blue", shortFa: "داشبورد", shortEn: "ESP Dashboard" },
  "/admin": { icon: ShieldCheck, color: "slate", shortFa: "مدیریت سیستم", shortEn: "ESP Admin" },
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

  const displayTitle = showEnglish && item.titleEn ? item.titleEn : item.title;
  const displaySnippet = showEnglish && item.snippetEn ? item.snippetEn : item.snippet;

  // Crisp short name inside the vertical module card
  const rawShort = showEnglish
    ? modConfig?.shortEn || navMatch?.item.title || displayTitle.split("—")[0].split(":")[0]
    : modConfig?.shortFa ||
      (navMatch?.item.titleFa && navMatch.item.titleFa !== navMatch.item.title
        ? navMatch.item.titleFa
        : displayTitle.split("—")[0].split("(")[0]);
  const shortCardName = (rawShort || displayTitle).trim();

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

  const pathPreview = `esp.app${item.href.split("?")[0]}`;

  return (
    <div
      dir={showEnglish ? "ltr" : isRtl ? "rtl" : "ltr"}
      className={cn(
        "mb-5 flex flex-row items-center gap-3.5 sm:gap-5",
        showEnglish ? "text-left" : isRtl ? "text-right" : "text-left"
      )}
    >
      <IconGradients />

      {/* Quick-Access Styled Module Tile (exact dimensions & hover/bubble styling) */}
      <Link
        href={item.href}
        title={shortCardName}
        className="group relative flex flex-col items-center justify-start w-[84px] sm:w-[104px] h-[96px] sm:h-[116px] shrink-0 focus:outline-none text-center rounded-[12px] sm:rounded-[14px] overflow-hidden bg-transparent active:scale-95 transition-transform duration-150 transform-gpu cursor-pointer"
      >
        <span
          className="absolute inset-0 rounded-[inherit] bg-accent opacity-0 transition-opacity duration-100 ease-out group-hover:opacity-100 group-hover:duration-0 pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col items-center justify-start w-full h-full pt-3 sm:pt-4 pointer-events-none">
          <div className="flex size-10 sm:size-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 shadow-xs">
            <AppIcon
              icon={PhosphorIconComponent}
              className={cn("size-5 sm:size-6", resolveNavIconGradient(colorToken))}
              aria-hidden="true"
            />
          </div>
          <span className="mt-2 sm:mt-3 text-[11px] sm:text-[12.5px] font-medium tracking-normal text-foreground/90 leading-tight block w-full max-w-[68px] sm:max-w-[84px] truncate text-center">
            {shortCardName}
          </span>
        </div>
      </Link>

      {/* Title, Path & Description OUTSIDE next to the Module Card */}
      <div className="min-w-0 flex-1 flex flex-col justify-center gap-1">
        <span className="text-[12px] text-[#4d5156] dark:text-[#9aa0a6] font-mono truncate">
          {pathPreview}
        </span>

        <h2 className="text-[16px] sm:text-[17.5px] font-normal leading-snug">
          <Link
            href={item.href}
            className="text-[#1a0dab] hover:text-[#1558d6] dark:text-[#8ab4f8] dark:hover:text-[#aecbfa] hover:underline focus:outline-none focus:underline"
          >
            <HighlightMatch
              text={displayTitle}
              query={query}
              highlightClassName="font-semibold text-[#1a0dab] dark:text-[#8ab4f8]"
            />
          </Link>
        </h2>

        {displaySnippet && (
          <p className="text-[13px] sm:text-[13.5px] leading-[1.58] text-[#4d5156] dark:text-[#bdc1c6] line-clamp-2 max-w-2xl">
            <HighlightMatch
              text={displaySnippet}
              query={query}
              highlightClassName="font-semibold text-[#202124] dark:text-[#e8eaed]"
            />
          </p>
        )}
      </div>
    </div>
  );
}
