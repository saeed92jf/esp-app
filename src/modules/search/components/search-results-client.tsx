"use client";

import React, { useState, useEffect, useTransition, useMemo, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Link, useRouter } from "@/i18n/navigation";
import {
  SlidersHorizontal,
  ChevronDown,
  Database,
  RotateCcw,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { GoogleSearchBox } from "@/components/features/search/GoogleSearchBox";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LocaleSwitcher } from "@/components/ui/locale-switcher";
import { HelpPopover } from "@/components/layout/help-popover";
import { NotificationsPopover } from "@/modules/dashboard/components/notifications/notifications-popover";
import { AppsPopover } from "@/components/layout/apps-popover";
import { DashboardAvatar } from "@/modules/dashboard/components/dashboard-avatar";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { HEADER_ICON_BUTTON_CLASS, HEADER_ICON_CLASS } from "@/lib/constants";
import { HighlightMatch } from "@/components/ui/highlight-match";
import { cn } from "@/lib/utils";
import { SearchEmptyState } from "./search-empty-state";
import { Footer } from "@/components/layout/footer";
import { SideMenu } from "@/components/layout/side-menu";
import { SearchKnowledgeCard } from "./SearchKnowledgeCard";
import { SearchDbManagerDialog } from "./SearchDbManagerDialog";
import { ALL_AUTO_MODULE_DOCS } from "@/lib/navigation-search";
import { useUniversalSearch } from "../hooks/use-universal-search";
import type { SearchCategory, SearchItem } from "../types/search.types";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";

const START_OFFSET_CLASS = "sm:w-[220px] md:w-[240px] shrink-0";

export function SearchResultsClient() {
  const t = useTranslations("Search");
  const tAuth = useTranslations("Auth");
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const urlQuery = searchParams.get("q") || "";
  const urlCategory = (searchParams.get("category") as SearchCategory) || "all";

  const {
    query,
    setQuery,
    category,
    setCategory,
    response,
    isSearching,
    refresh,
  } = useUniversalSearch({
    initialQuery: urlQuery,
    initialCategory: urlCategory,
  });

  const [isSearchDbOpen, setIsSearchDbOpen] = useState(false);
  const isAdminUser = user?.role === "admin" || user?.role === "superadmin";

  const [, startTransition] = useTransition();

  // Sync state if URL changes externally
  useEffect(() => {
    if (urlQuery !== query) {
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  const handleSearchSubmit = (searchQuery?: string) => {
    const trimmed = searchQuery?.trim() || query.trim();
    if (!trimmed) return;

    setQuery(trimmed);
    startTransition(() => {
      const params = new URLSearchParams();
      params.set("q", trimmed);
      if (category !== "all") params.set("category", category);
      router.push(`/search?${params.toString()}`);
    });
  };

  const handleCategoryChange = (cat: SearchCategory) => {
    setCategory(cat);
    startTransition(() => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (cat !== "all") params.set("category", cat);
      router.push(`/search?${params.toString()}`);
    });
  };

  const handleRelatedClick = (term: string) => {
    setQuery(term);
    startTransition(() => {
      const params = new URLSearchParams();
      params.set("q", term);
      if (category !== "all") params.set("category", category);
      router.push(`/search?${params.toString()}`);
    });
  };

  const [isAdvancedMenuOpen, setIsAdvancedMenuOpen] = useState(false);
  const [sortBy, setSortBy] = useState<"most_relevant" | "newest" | "oldest">("most_relevant");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const settingsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAdvancedMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-slot="popover-content"]')) return;
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(target)) {
        setIsAdvancedMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isAdvancedMenuOpen]);

  const allCategoryDefs: { id: SearchCategory; label: string; alwaysShow?: boolean }[] = [
    { id: "all", label: t("tabs.all"), alwaysShow: true },
    { id: "modules", label: isRtl ? "ماژول‌ها" : "Modules", alwaysShow: true },
    { id: "projects", label: t("tabs.projects"), alwaysShow: true },
    { id: "tasks", label: t("tabs.tasks"), alwaysShow: true },
    { id: "customers", label: isRtl ? "کارفرمایان" : "Clients" },
    { id: "assets", label: isRtl ? "تجهیزات" : "Assets" },
    { id: "warehouse", label: isRtl ? "انبار" : "Warehouse" },
    { id: "coding", label: isRtl ? "کدینگ" : "Coding" },
    { id: "personnel", label: isRtl ? "پرسنل" : "Personnel" },
    { id: "gallery", label: isRtl ? "گالری" : "Gallery" },
    { id: "community", label: isRtl ? "انجمن" : "Community" },
    { id: "videos", label: t("tabs.videos"), alwaysShow: true },
    { id: "dictionary", label: isRtl ? "واژه‌نامه" : "Dictionary" },
  ];

  const categoryTabs = allCategoryDefs.filter(
    (tab) => tab.alwaysShow || category === tab.id || (response.categoryCounts[tab.id] ?? 0) > 0
  );

  const moduleOptions: ComboboxOption[] = useMemo(
    () => [
      { value: "all", label: t("filterModule.allModules") },
      ...ALL_AUTO_MODULE_DOCS.map((m) => ({
        value: m.href,
        label: isRtl ? m.titleFa : m.titleEn,
      })),
    ],
    [isRtl, t]
  );

  const displayedResults = useMemo<SearchItem[]>(() => {
    let list = [...response.results];

    // Module filter from Combobox (matches dynamically against module href prefix or category)
    if (selectedModule && selectedModule !== "all") {
      const needle = selectedModule.split("?")[0].toLowerCase();
      list = list.filter((item) => {
        const h = (item.href || "").toLowerCase();
        if (h === selectedModule.toLowerCase() || h.startsWith(needle)) return true;
        if (needle === "/projects" && item.category === "projects") return true;
        if (needle === "/tasks" && item.category === "tasks") return true;
        if (needle === "/customers" && item.category === "customers") return true;
        if (needle === "/assets" && item.category === "assets") return true;
        if (needle === "/warehouse" && item.category === "warehouse") return true;
        if (needle === "/engineering/esp-coding" && item.category === "coding") return true;
        if (needle === "/directory" && item.category === "personnel") return true;
        if (needle === "/projects/gallery" && item.category === "gallery") return true;
        if (needle === "/community" && item.category === "community") return true;
        if (needle === "/dictionary" && item.category === "dictionary") return true;
        if (needle === "/did-you-know" && item.category === "didYouKnow") return true;
        if (needle === "/aparat" && item.category === "videos") return true;
        return false;
      });
    }

    // Sorting: most_relevant, newest, oldest
    if (sortBy === "newest") {
      list.sort((a, b) => {
        const dateA = a.metadata?.date || "";
        const dateB = b.metadata?.date || "";
        if (dateA && dateB) return dateB.localeCompare(dateA);
        if (dateA) return -1;
        if (dateB) return 1;
        return (b.score || 0) - (a.score || 0);
      });
    } else if (sortBy === "oldest") {
      list.sort((a, b) => {
        const dateA = a.metadata?.date || "";
        const dateB = b.metadata?.date || "";
        if (dateA && dateB) return dateA.localeCompare(dateB);
        if (dateA) return 1;
        if (dateB) return -1;
        return (a.score || 0) - (b.score || 0);
      });
    }

    return list;
  }, [response.results, selectedModule, sortBy]);

  const [visibleCount, setVisibleCount] = useState<number>(10);

  // Reset pagination when query, category or filters change
  useEffect(() => {
    setVisibleCount(10);
  }, [response.query, category, sortBy, selectedModule]);

  const paginatedResults = useMemo(() => {
    return displayedResults.slice(0, visibleCount);
  }, [displayedResults, visibleCount]);

  // Google-Style Knowledge / Entity Card for "all" category
  const featuredEntity = useMemo(() => {
    if (category !== "all" || displayedResults.length === 0 || !response.query.trim()) {
      return null;
    }

    // 1. Prioritize any module match (per user instruction)
    const matchingModule = displayedResults.find(
      (item) => item.category === "modules" || item.id.startsWith("mod-")
    );
    if (matchingModule) return matchingModule;

    // 2. Otherwise, check top result if it represents a distinct primary section
    const top = displayedResults[0];
    if (
      top.category === "projects" ||
      top.category === "tasks" ||
      top.category === "customers" ||
      top.category === "assets" ||
      top.category === "coding" ||
      top.category === "videos" ||
      top.category === "dictionary"
    ) {
      return top;
    }

    return null;
  }, [category, displayedResults, response.query]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors selection:bg-primary/20">
      {/* ──────────────────────────────────────────────────────────── */}
      {/* 1. HEADER (Borderless at top, line attaches upon scrolling)  */}
      {/* ──────────────────────────────────────────────────────────── */}
      <header
        className={cn(
          "sticky top-0 z-40 w-full h-[var(--header-height)] min-h-[var(--header-height)] max-h-[var(--header-height)] bg-background/95 backdrop-blur-md border-none box-border transition-colors duration-150"
        )}
      >
        <div className="w-full h-full px-2.5 sm:px-6 flex items-center justify-between gap-2.5 sm:gap-6">
          {/* Start Section: Positioned Logo + Search Box */}
          <div className="flex items-center flex-1 min-w-0">
            {/* Logo + Main App Side Menu Trigger */}
            <div className={cn("flex items-center", START_OFFSET_CLASS)}>
              <div className="me-1.5 sm:me-2.5 shrink-0">
                <SideMenu />
              </div>

              <Link
                href="/"
                dir="ltr"
                className="flex items-center select-none outline-none cursor-pointer transition-opacity duration-150 hover:opacity-90 shrink-0"
              >
                <Logo compact short className="text-[13px] sm:text-[15px]" />
              </Link>
            </div>

            {/* Header Search Box: Starts right after logo with slight distance, identical capabilities to hero home */}
            <div className="flex-1 max-w-2xl min-w-0">
              <GoogleSearchBox
                compact
                showAiModeButton={false}
                showClearButton={true}
                initialQuery={query}
                onSubmitSearch={handleSearchSubmit}
                placeholder={t("placeholder")}
                className="w-full max-w-2xl"
              />
            </div>
          </div>

          {/* End Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 origin-right rtl:origin-left">
            <ThemeToggle />
            <LocaleSwitcher />
            {user ? (
              <>
                <HelpPopover
                  triggerClassName={HEADER_ICON_BUTTON_CLASS}
                  iconClassName={HEADER_ICON_CLASS}
                />
                <NotificationsPopover
                  triggerClassName={HEADER_ICON_BUTTON_CLASS}
                  iconClassName="size-5 shrink-0"
                />
                <AppsPopover
                  triggerClassName={cn(HEADER_ICON_BUTTON_CLASS, "hidden sm:inline-flex")}
                  iconClassName={HEADER_ICON_CLASS}
                />
                <DashboardAvatar />
              </>
            ) : (
              <Button asChild size="sm" variant="outline" className="rounded-full text-xs h-8 px-3">
                <Link href="/login">{tAuth("login")}</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* ──────────────────────────────────────────────────────────── */}
      {/* 2. CATEGORY TABS (Scrolls naturally with page content)       */}
      {/* ──────────────────────────────────────────────────────────── */}
      <div className="w-full bg-background pt-1 sm:pt-1.5 transition-colors">
        <div className="w-full px-2.5 sm:px-6">
          <div className="flex items-center">
            {/* Spacer to align categories vertically with search box */}
            <div className={cn("hidden sm:block", START_OFFSET_CLASS)} aria-hidden="true" />

            <nav
              aria-label="Search Categories"
              className="flex flex-1 min-w-0 items-center space-x-1 sm:space-x-2 overflow-x-auto no-scrollbar rtl:space-x-reverse"
            >
              {categoryTabs.map((tab) => {
                const isActive = category === tab.id;
                const count = response.categoryCounts[tab.id] ?? 0;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleCategoryChange(tab.id)}
                    className={cn(
                      "group relative flex shrink-0 items-center gap-1.5 py-2.5 px-3 text-[13px] sm:text-[13.5px] font-medium transition-colors cursor-pointer select-none",
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>{tab.label}</span>
                    {count > 0 && (
                      <span
                        className={cn(
                          "ms-0.5 rounded-full px-1.5 py-0.2 text-[11px] tabular-nums font-semibold fa-num transition-colors",
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground group-hover:bg-muted/80"
                        )}
                      >
                        {count}
                      </span>
                    )}

                    {/* Underline Indicator */}
                    {isActive && (
                      <span className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-t-full bg-primary" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Dedicated Search Settings Trigger on the Left (RTL end / explicit left side) with Animated Menu + Inside Search DB */}
            <div ref={settingsMenuRef} className="ms-auto relative shrink-0 ps-2">
              <Button
                type="button"
                size="sm"
                variant={isAdvancedMenuOpen ? "secondary" : "outline"}
                onClick={() => setIsAdvancedMenuOpen((prev) => !prev)}
                className={cn(
                  "h-8 rounded-full px-3 text-xs gap-1.5 shrink-0 border-border/70",
                  isAdvancedMenuOpen && "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                )}
                aria-expanded={isAdvancedMenuOpen}
                aria-label={isRtl ? "تنظیمات سرچ" : "Search Settings"}
              >
                <SlidersHorizontal className="size-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {isRtl ? "تنظیمات سرچ" : "Search Settings"}
                </span>
              </Button>

              <AnimatePresence>
                {isAdvancedMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className={cn(
                      "absolute top-full mt-2 z-50 w-[280px] rounded-2xl border border-border/75 bg-popover/95 backdrop-blur-xl shadow-2xl p-3.5 space-y-3.5",
                      isRtl ? "left-0" : "right-0"
                    )}
                  >
                    {/* Section 1: Sort Options */}
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, delay: 0.03, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-1.5"
                    >
                      <div className="px-1 text-[11px] font-semibold text-muted-foreground">
                        {isRtl ? "مرتب‌سازی نتایج" : "Sort Results"}
                      </div>
                      <div className="space-y-1">
                        {[
                          { id: "most_relevant", label: t("sort.mostRelevant") },
                          { id: "newest", label: t("sort.newest") },
                          { id: "oldest", label: t("sort.oldest") },
                        ].map((opt, idx) => (
                          <motion.div
                            key={opt.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.22,
                              delay: 0.05 + idx * 0.035,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setSortBy(opt.id as typeof sortBy)}
                              className={cn(
                                "w-full justify-between px-2.5 h-8 rounded-lg text-xs font-medium",
                                sortBy === opt.id
                                  ? "bg-primary/10 text-primary font-semibold hover:bg-primary/15"
                                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                              )}
                            >
                              <span>{opt.label}</span>
                              {sortBy === opt.id && (
                                <span className="size-1.5 rounded-full bg-primary" />
                              )}
                            </Button>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>

                    {/* Section 2: Module Filter Combobox */}
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-1.5 pt-2 border-t border-border/50"
                    >
                      <div className="px-1 text-[11px] font-semibold text-muted-foreground">
                        {isRtl ? "فیلتر بر اساس ماژول" : "Filter by Module"}
                      </div>
                      <Combobox
                        options={moduleOptions}
                        value={selectedModule}
                        onChange={(val) => setSelectedModule(val || "all")}
                        placeholder={t("filterModule.placeholder")}
                        searchPlaceholder={t("filterModule.placeholder")}
                        size="sm"
                        className="w-full"
                        triggerClassName="w-full justify-between rtl:text-right text-xs h-8.5"
                        align={isRtl ? "end" : "start"}
                        allowClear={false}
                      />
                    </motion.div>

                    {/* Section 3: Search DB Inside Search Settings (for Admins) */}
                    {isAdminUser && (
                      <motion.div
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: 0.19, ease: [0.16, 1, 0.3, 1] }}
                        className="pt-2 border-t border-border/50"
                      >
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setIsAdvancedMenuOpen(false);
                            setIsSearchDbOpen(true);
                          }}
                          className="w-full justify-between h-9 rounded-xl px-3 text-xs font-medium border-border/70 bg-background/70 hover:bg-muted/70"
                        >
                          <span className="flex items-center gap-2">
                            <Database className="size-3.5 text-primary shrink-0" />
                            <span>{isRtl ? "مدیریت دیتابیس سرچ (Search DB)" : "Manage Search DB"}</span>
                          </span>
                        </Button>
                      </motion.div>
                    )}

                    {/* Section 4: Reset Filters */}
                    {(sortBy !== "most_relevant" || selectedModule !== "all") && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: 0.23, ease: [0.16, 1, 0.3, 1] }}
                        className="pt-1 border-t border-border/50"
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            setSortBy("most_relevant");
                            setSelectedModule("all");
                          }}
                          className="w-full justify-center gap-1.5 text-[11px] text-primary hover:text-primary"
                        >
                          <RotateCcw className="size-3" />
                          <span>{t("resetFilters")}</span>
                        </Button>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Pinned border line under header upon scroll */}
      <div
        className="sticky top-[var(--header-height)] z-30 w-full h-px bg-border/60 dark:bg-border/40"
        aria-hidden="true"
      />

      {/* ──────────────────────────────────────────────────────────── */}
      {/* 3. RESULTS AREA (Vertically aligned with Search Box)        */}
      {/* ──────────────────────────────────────────────────────────── */}
      <main className="w-full flex-1 px-2.5 sm:px-6 py-5">
        <div className="flex flex-col sm:flex-row items-start w-full">
          {/* Spacer aligned with Logo + SideMenu so results stay under header search box */}
          <div className={cn("hidden sm:block", START_OFFSET_CLASS)} aria-hidden="true" />

          <div className="w-full max-w-3xl min-w-0">
            {/* Search Stats Line (Google Style) */}
            <div className="mb-4 text-[13px] text-muted-foreground select-none fa-num">
              {isSearching ? (
                <span className="inline-flex items-center gap-2">
                  <span className="size-2 rounded-full bg-primary animate-ping" />
                  {isRtl ? "در حال جستجو..." : "Searching..."}
                </span>
              ) : response.query.trim().length > 0 ? (
                t("resultsStats", {
                  count: response.total,
                  time: response.executionTime,
                })
              ) : null}
            </div>

          {/* ──────────────────────────────────────────────────────────── */}
          {/* RESULTS LIST                                                 */}
          {/* ──────────────────────────────────────────────────────────── */}
          {displayedResults.length > 0 ? (
            <div className="space-y-5 w-full">
              {/* Google-like Knowledge / Entity Card for "ALL" category */}
              {featuredEntity && (
                <SearchKnowledgeCard
                  item={featuredEntity}
                  query={response.query}
                  locale={locale}
                  isRtl={isRtl}
                />
              )}

              {paginatedResults.map((item, idx) => {
                const midpointIndex = Math.min(3, Math.max(1, Math.floor(paginatedResults.length / 2)));
                const showRelatedHere = response.relatedSearches.length > 0 && idx === midpointIndex - 1;

                return (
                  <React.Fragment key={item.id}>
                    <SearchResultCard
                      item={item}
                      query={response.query}
                      locale={locale}
                      isRtl={isRtl}
                    />

                    {/* Engineering-Style Related Searches (In the middle of results, No Icons, No Fillet / Sharp Corners) */}
                    {showRelatedHere && (
                      <div className="my-7 sm:my-9 rounded-none border border-border/80 bg-muted/20 dark:bg-muted/10 p-4 sm:p-5 backdrop-blur-xs">
                        <div className="mb-3 flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          <span>{t("relatedSearches")}</span>
                          <span className="text-[11px] font-mono text-muted-foreground/60 fa-num">
                            {response.relatedSearches.length} {isRtl ? "مورد" : "items"}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {response.relatedSearches.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => handleRelatedClick(term)}
                              className="px-3 py-1.5 rounded-none border border-border/80 bg-background/90 hover:bg-muted/70 text-foreground/90 hover:text-foreground text-xs font-medium transition-colors cursor-pointer hover:border-primary/50 shadow-2xs"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {/* Load More Button for Speed & High Performance */}
              {displayedResults.length > visibleCount && (
                <div className="pt-4 pb-2 flex flex-col items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setVisibleCount((prev) => prev + 10)}
                    className="h-10 px-6 rounded-full border border-border/80 bg-background hover:bg-muted font-medium text-xs shadow-xs hover:border-primary/50 transition-all cursor-pointer"
                  >
                    <ChevronDown className="size-4 me-1.5" />
                    <span>{isRtl ? "بارگذاری موارد بیشتر" : "Load More Results"}</span>
                    <span className="ms-1.5 text-muted-foreground text-[11px] fa-num">
                      ({displayedResults.length - visibleCount} {isRtl ? "مورد دیگر" : "more"})
                    </span>
                  </Button>
                  <span className="text-[11px] text-muted-foreground fa-num">
                    {isRtl
                      ? `نمایش ۱ تا ${Math.min(visibleCount, displayedResults.length)} از ${displayedResults.length} نتیجه`
                      : `Showing 1 - ${Math.min(visibleCount, displayedResults.length)} of ${displayedResults.length} results`}
                  </span>
                </div>
              )}
            </div>
          ) : (
            /* ──────────────────────────────────────────────────────────── */
            /* EMPTY STATE: NO RESULTS (Google Style + Animated Robot SVG) */
            /* ──────────────────────────────────────────────────────────── */
            !isSearching && response.query.trim().length > 0 && (
              <SearchEmptyState
                query={response.query}
                isRtl={isRtl}
                t={t}
              />
            )
          )}
        </div>
      </div>
    </main>

    {/* ──────────────────────────────────────────────────────────── */}
    {/* 4. MAIN APPLICATION FOOTER                                  */}
    {/* ──────────────────────────────────────────────────────────── */}
    <Footer startOffsetClass={START_OFFSET_CLASS} className="px-2.5 sm:px-6" />
    {isAdminUser && (
      <SearchDbManagerDialog
        open={isSearchDbOpen}
        onOpenChange={setIsSearchDbOpen}
        onMutated={refresh}
      />
    )}
    </div>
  );
}

/**
 * Individual Google Search Result Card (Blue & Grey Google Search palette)
 */
function SearchResultCard({
  item,
  query,
  locale,
  isRtl,
}: {
  item: SearchItem;
  query: string;
  locale: string;
  isRtl: boolean;
}) {
  const isQueryEn = /[a-zA-Z]/.test(query) && !/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(query);
  const isQueryFa = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(query);
  const showEnglish = isQueryEn || (locale === "en" && !isQueryFa);

  const displayTitle = showEnglish && item.titleEn ? item.titleEn : item.title;
  const displaySnippet = showEnglish && item.snippetEn ? item.snippetEn : item.snippet;
  const displayBreadcrumbs =
    showEnglish && item.breadcrumbsEn && item.breadcrumbsEn.length > 0
      ? item.breadcrumbsEn
      : item.breadcrumbs;
  const displayBadge = showEnglish && item.badgeEn ? item.badgeEn : item.badge;
  const cardDir = showEnglish ? "ltr" : isRtl ? "rtl" : "ltr";

  const metaParts = [
    displayBadge,
    item.metadata?.standard,
    item.metadata?.duration,
    item.metadata?.status,
  ].filter(Boolean);

  return (
    <article
      dir={cardDir}
      className={cn(
        "group/card flex flex-col w-full text-start",
        showEnglish ? "text-left" : isRtl ? "text-right" : "text-left"
      )}
    >
      {/* 1. Breadcrumbs / URL Source Line (Classic Google Grey) */}
      <div className="flex items-center gap-1.5 text-[12px] text-[#4d5156] dark:text-[#9aa0a6] mb-0.5">
        <span className="font-medium text-[#202124] dark:text-[#dadce0]">esp.app</span>
        {displayBreadcrumbs.map((crumb, idx) => (
          <React.Fragment key={idx}>
            <span className="opacity-60">›</span>
            <span className="truncate max-w-[140px] sm:max-w-[200px]">{crumb}</span>
          </React.Fragment>
        ))}
      </div>

      {/* 2. Link Title (Google Search Blue) */}
      <h3 className="text-[18px] sm:text-[19px] font-normal leading-snug">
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
      </h3>

      {/* 3. Snippet / Excerpt (Classic Google Grey) */}
      {displaySnippet && (
        <p className="mt-1 text-[13.5px] sm:text-[14px] leading-[1.58] text-[#4d5156] dark:text-[#bdc1c6] max-w-3xl line-clamp-2">
          <HighlightMatch
            text={displaySnippet}
            query={query}
            highlightClassName="font-semibold text-[#202124] dark:text-[#e8eaed]"
          />
        </p>
      )}

      {/* 4. Subtle Grey Meta Line */}
      {metaParts.length > 0 && (
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#70757a] dark:text-[#9aa0a6]">
          {metaParts.map((part, idx) => (
            <React.Fragment key={`${part}-${idx}`}>
              {idx > 0 && <span aria-hidden="true">·</span>}
              <span>{part}</span>
            </React.Fragment>
          ))}
        </div>
      )}
    </article>
  );
}
