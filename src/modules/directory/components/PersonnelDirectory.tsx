"use client";

import React, { useState, useEffect, useMemo } from "react";
import { MagnifyingGlass as Search, Users, ArrowsClockwise as RefreshCw, UserCheck, UserMinus as UserX, X, GridFour as Grid, List, Gear as Settings } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AppHeader } from "@/components/layout/app-header";
import { smartMatchesStrings } from "@/core/search";
import {
  ModuleContentSkeleton,
  useModuleRouteTransition,
} from "@/components/layout/module-sidebar-toggle";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { PersonnelCard } from "./PersonnelCard";
import { PersonnelDetailModal } from "./PersonnelDetailModal";
import { DirectorySidebar } from "./DirectorySidebar";
import { CompanyContactsView } from "./CompanyContactsView";
import { useOrganizationStructure } from "@/lib/hooks/use-organization";
import type { PersonnelItem } from "../types";
import {
  getDirectoryDepartmentKey,
  getDirectoryDepartmentLabel,
  getDirectoryFloorLabel,
  getDirectoryLocationLabel,
  getDirectoryValidEmail,
  getLocalizedJobTitle,
  getSingleLocalizedName,
  toDirectoryUsersForLookup,
} from "../utils";

interface DepartmentInfo {
  id: string;
  label: string;
  count: number;
}

type StatusFilter = "active" | "inactive" | "all";

let cachedPersonnelDirectory: PersonnelItem[] | null = null;

export function PersonnelDirectory({ initialTab }: { initialTab?: "directory" | "contacts" | "settings" } = {}) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const t = useTranslations("Directory");
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") || "";
  useOrganizationStructure();

  const isSettingsRoute = pathname.endsWith("/directory/settings") || pathname.endsWith("/settings");
  const isContactsRoute = pathname.endsWith("/directory/contacts") || pathname.endsWith("/contacts");

  const [personnel, setPersonnel] = useState<PersonnelItem[]>(() => cachedPersonnelDirectory || []);
  const [loading, setLoading] = useState(() => !cachedPersonnelDirectory);
  const [searchQuery, setSearchQuery] = useState(urlQuery);

  useEffect(() => {
    if (urlQuery) {
      setSearchQuery(urlQuery);
    }
  }, [urlQuery]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [selectedDept, setSelectedDept] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [selectedPerson, setSelectedPerson] = useState<PersonnelItem | null>(
    null
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const activeTab: "directory" | "contacts" | "settings" =
    initialTab || (isSettingsRoute ? "settings" : isContactsRoute ? "contacts" : "directory");
  const {
    activeKey: displayTab,
    isNavigating,
    navigate,
  } = useModuleRouteTransition<"directory" | "contacts" | "settings">(activeTab);

  // Fetch personnel directory from API
  const fetchDirectory = async () => {
    try {
      if (!cachedPersonnelDirectory) {
        setLoading(true);
      }
      const res = await fetch("/api/directory", { cache: "no-store" });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        cachedPersonnelDirectory = json.data;
        setPersonnel(json.data);
      }
    } catch (err) {
      console.error("Failed to load directory:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectory();
  }, []);

  const allUsersLookup = useMemo(
    () => toDirectoryUsersForLookup(personnel),
    [personnel]
  );

  // Compute Active / Inactive / Total stats
  const stats = useMemo(() => {
    const total = personnel.length;
    const active = personnel.filter((p) => p.isActive).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [personnel]);

  // Personnel matching active status filter (used so department counts reflect selected status)
  const statusScopedPersonnel = useMemo(() => {
    if (statusFilter === "active") return personnel.filter((p) => p.isActive);
    if (statusFilter === "inactive") return personnel.filter((p) => !p.isActive);
    return personnel;
  }, [personnel, statusFilter]);

  // Extract unique canonical departments with localized labels & accurate counts
  const departmentOptions: DepartmentInfo[] = useMemo(() => {
    const deptMap = new Map<string, DepartmentInfo>();
    statusScopedPersonnel.forEach((p) => {
      const key = getDirectoryDepartmentKey(p.department);
      const label = getDirectoryDepartmentLabel(p.department, locale);
      if (key && label) {
        const cur = deptMap.get(key) || {
          id: key,
          label,
          count: 0,
        };
        cur.count++;
        deptMap.set(key, cur);
      }
    });
    return Array.from(deptMap.values()).sort((a, b) => b.count - a.count);
  }, [statusScopedPersonnel, locale]);

  // Bilingual Combobox options for Departments
  const departmentComboboxOptions: ComboboxOption[] = useMemo(() => {
    const allOption: ComboboxOption = {
      value: "all",
      label: t("filters.allDepartments"),
    };
    const options: ComboboxOption[] = departmentOptions.map((dept) => ({
      value: dept.id,
      label: `${dept.label} (${dept.count})`,
    }));
    return [allOption, ...options];
  }, [departmentOptions, t]);

  // Bilingual Combobox options for Status filter as well (used alongside quick pills)
  const statusComboboxOptions: ComboboxOption[] = useMemo(
    () => [
      { value: "active", label: `${t("filters.activeOnly")} (${stats.active})` },
      { value: "inactive", label: `${t("filters.inactiveOnly")} (${stats.inactive})` },
      { value: "all", label: `${t("filters.allPersonnel")} (${stats.total})` },
    ],
    [t, stats.active, stats.inactive, stats.total]
  );

  const selectedDeptLabel = useMemo(() => {
    if (selectedDept === "all") return "";
    return departmentOptions.find((d) => d.id === selectedDept)?.label || selectedDept;
  }, [departmentOptions, selectedDept]);

  // Filtered personnel list
  const filteredPersonnel = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return statusScopedPersonnel.filter((person) => {
      // 1. Department filter
      if (selectedDept !== "all") {
        if (getDirectoryDepartmentKey(person.department) !== selectedDept) {
          return false;
        }
      }

      // 2. Bilingual smart search query (normalization, digits, keyboard layout, fuzzy)
      if (q) {
        const matched = smartMatchesStrings(q, [
          person.fullNameFa,
          person.fullNameEn,
          getSingleLocalizedName(person, "fa"),
          getSingleLocalizedName(person, "en"),
          person.contact.extension,
          person.personnelCode ? String(person.personnelCode) : null,
          person.email,
          person.jobTitleFa,
          person.jobTitleEn,
          getLocalizedJobTitle(person, "fa"),
          getLocalizedJobTitle(person, "en"),
          person.department,
          getDirectoryDepartmentLabel(person.department, "fa"),
          getDirectoryDepartmentLabel(person.department, "en"),
        ]);
        if (!matched) return false;
      }

      return true;
    });
  }, [statusScopedPersonnel, selectedDept, searchQuery]);

  const handleOpenDetails = (person: PersonnelItem) => {
    setSelectedPerson(person);
    setIsModalOpen(true);
  };

  const hasActiveFilters =
    statusFilter !== "active" ||
    selectedDept !== "all" ||
    searchQuery.trim().length > 0;

  const resetAllFilters = () => {
    setStatusFilter("active");
    setSelectedDept("all");
    setSearchQuery("");
  };

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      {/* ── 1. Dedicated Header with Profile-Style Menu Controller ── */}
      <AppHeader
        tag={isFa ? "پرسنل" : "ESP Personnel"}
        variant="panel"
        onToggleMenu={() => setSidebarOpen(!sidebarOpen)}
        isMenuOpen={sidebarOpen}
        showMenuButton={true}
        logoHref="/"
      />

      {/* ── 2. Unified Layout with Profile-Manager Style Sidebar & Wide Content ── */}
      <div className="flex flex-1 w-full relative">
        {/* Profile-Manager Style Side Menu */}
        <DirectorySidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          activeTab={displayTab ?? activeTab}
          onTabChange={(tab) =>
            navigate(tab, () =>
              router.push(
                tab === "settings"
                  ? "/directory/settings"
                  : tab === "contacts"
                  ? "/directory/contacts"
                  : "/directory"
              )
            )
          }
        />

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6">
          <div className="max-w-[1440px] mx-auto w-full space-y-6">
            {isNavigating ? (
              <ModuleContentSkeleton />
            ) : (
              <>
                {/* Minimalist Title Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
              <div className="space-y-1">
                <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                  {t("heroTitle")}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {t("heroDescription")}
                </p>
              </div>

              {/* Quick Summary Status Pill Badges (Active / Inactive / Total) */}
              <div className={cn("flex flex-wrap items-center gap-2 tabular-nums", isFa && "fa-num")}>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 shadow-xs">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                    {t("stats.active")}:
                  </span>
                  <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {stats.active}
                  </span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 shadow-xs">
                  <UserX className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span className="text-xs text-rose-700 dark:text-rose-300 font-medium">
                    {t("stats.inactive")}:
                  </span>
                  <span className="text-sm font-bold text-rose-700 dark:text-rose-300">
                    {stats.inactive}
                  </span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-card border border-border/60 shadow-xs">
                  <span className="text-xs text-muted-foreground font-medium">
                    {t("stats.total")}:
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {stats.total}
                  </span>
                </div>
              </div>
            </div>

            {/* Main Tabs View: Contacts Tab vs Settings Tab vs Directory Tab */}
            {activeTab === "contacts" ? (
              <CompanyContactsView />
            ) : activeTab === "settings" ? (
              <div className="flex flex-col items-center justify-center p-12 sm:p-16 text-center rounded-3xl border border-dashed border-border/70 bg-card/40 backdrop-blur-md">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4 shadow-sm">
                  <Settings className="w-8 h-8" />
                </div>
                <Badge
                  variant="secondary"
                  className="mb-3 text-xs rounded-full px-3 py-0.5"
                >
                  {t("settings.comingSoon")}
                </Badge>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {t("settings.title")}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-md mb-6 leading-relaxed">
                  {t("settings.description")}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="rounded-xl text-xs cursor-pointer"
                >
                  <Link href="/directory">
                    {t("settings.backToDirectory")}
                  </Link>
                </Button>
              </div>
            ) : (
              <>
                {/* ── Filter Bar Above Cards: Status Filter + Search + Department & Status Comboboxes ── */}
                <div className="space-y-3 p-4 rounded-2xl border border-border/50 bg-card/70 backdrop-blur-md shadow-xs">
                  {/* Row 1: Collaboration Status Filter Pills (Default: Active) + View Switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-border/40">
                    <div className={cn("flex flex-wrap items-center gap-2 tabular-nums", isFa && "fa-num")}>
                      <span className="text-xs font-semibold text-muted-foreground me-1">
                        {t("filters.statusLabel")}
                      </span>

                      {/* Active (Default) */}
                      <Button
                        variant={statusFilter === "active" ? "default" : "outline"}
                        size="sm"
                        className={cn(
                          "rounded-xl text-xs h-8 px-3 font-medium transition-all cursor-pointer",
                          statusFilter === "active"
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                        )}
                        onClick={() => setStatusFilter("active")}
                      >
                        <UserCheck className="w-3.5 h-3.5 me-1.5" />
                        {t("filters.activeOnly")} ({stats.active})
                      </Button>

                      {/* Inactive / Terminated */}
                      <Button
                        variant={statusFilter === "inactive" ? "default" : "outline"}
                        size="sm"
                        className={cn(
                          "rounded-xl text-xs h-8 px-3 font-medium transition-all cursor-pointer",
                          statusFilter === "inactive"
                            ? "bg-rose-600 hover:bg-rose-700 text-white"
                            : "border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                        )}
                        onClick={() => setStatusFilter("inactive")}
                      >
                        <UserX className="w-3.5 h-3.5 me-1.5" />
                        {t("filters.inactiveOnly")} ({stats.inactive})
                      </Button>

                      {/* All Personnel */}
                      <Button
                        variant={statusFilter === "all" ? "default" : "outline"}
                        size="sm"
                        className="rounded-xl text-xs h-8 px-3 font-medium transition-all cursor-pointer"
                        onClick={() => setStatusFilter("all")}
                      >
                        {t("filters.allPersonnel")} ({stats.total})
                      </Button>
                    </div>

                    {/* View Switcher (Grid / Table) */}
                    <div className="flex items-center rounded-xl border border-border/50 p-0.5 bg-muted/40">
                      <Button
                        variant={viewMode === "grid" ? "default" : "ghost"}
                        size="icon"
                        className="h-7 w-7 rounded-lg"
                        onClick={() => setViewMode("grid")}
                        title={t("views.grid")}
                      >
                        <Grid className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant={viewMode === "table" ? "default" : "ghost"}
                        size="icon"
                        className="h-7 w-7 rounded-lg"
                        onClick={() => setViewMode("table")}
                        title={t("views.table")}
                      >
                        <List className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Row 2: Search Input + Status Combobox (mobile/quick) + Department Combobox + Reset */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    {/* Search Box */}
                    <div className="relative flex-1">
                      <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                      <Input
                        type="text"
                        placeholder={t("search.placeholder")}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="ps-9 pe-14 rounded-xl bg-background border-border/60 text-xs sm:text-sm h-10 shadow-none focus-visible:ring-1"
                      />
                      {searchQuery && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => setSearchQuery("")}
                          className="absolute end-2 top-1/2 -translate-y-1/2 h-6 px-2 text-xs text-muted-foreground hover:text-foreground font-medium cursor-pointer"
                        >
                          {t("search.clear")}
                        </Button>
                      )}
                    </div>

                    {/* Status Combobox (Bilingual) */}
                    <div className="w-full sm:w-48 shrink-0">
                      <Combobox
                        options={statusComboboxOptions}
                        value={statusFilter}
                        onChange={(val) => setStatusFilter((val as StatusFilter) || "active")}
                        placeholder={t("filters.statusLabel")}
                        searchPlaceholder={t("filters.searchStatus")}
                        emptyText={t("filters.noStatusFound")}
                        allowClear={false}
                        className="w-full"
                        triggerClassName={cn("h-10 rounded-xl bg-background border-border/60 text-xs font-medium", isFa && "fa-num")}
                      />
                    </div>

                    {/* Department Selection Combobox (Bilingual) */}
                    <div className="w-full sm:w-64 shrink-0">
                      <Combobox
                        options={departmentComboboxOptions}
                        value={selectedDept}
                        onChange={(val) => setSelectedDept(val || "all")}
                        placeholder={t("filters.allDepartments")}
                        searchPlaceholder={t("filters.searchDepartment")}
                        emptyText={t("filters.noDepartmentFound")}
                        allowClear={false}
                        className="w-full"
                        triggerClassName={cn("h-10 rounded-xl bg-background border-border/60 text-xs font-medium", isFa && "fa-num")}
                      />
                    </div>

                    {/* Reset & Refresh Actions */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      {hasActiveFilters && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={resetAllFilters}
                          className="h-10 text-xs text-muted-foreground hover:text-foreground gap-1 rounded-xl px-2.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t("filters.reset")}</span>
                        </Button>
                      )}

                      <Button
                        variant="outline"
                        size="icon"
                        className="h-10 w-10 rounded-xl shrink-0 bg-background cursor-pointer"
                        onClick={fetchDirectory}
                        title={t("views.refresh")}
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
                        />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Results Count Banner */}
                <div className={cn("flex items-center justify-between text-xs text-muted-foreground px-1 tabular-nums", isFa && "fa-num")}>
                  <div>
                    {t("resultsCount", {
                      count: filteredPersonnel.length,
                      total: statusScopedPersonnel.length,
                    })}
                  </div>

                  {selectedDept !== "all" && selectedDeptLabel && (
                    <Badge variant="outline" className="text-xs bg-card/60">
                      {t("departmentTag", { name: selectedDeptLabel })}
                    </Badge>
                  )}
                </div>

                {/* Main Personnel Content */}
                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-72 rounded-2xl border border-border/50 p-5 space-y-4 bg-white dark:bg-card shadow-xs"
                      >
                        <Skeleton className="h-14 w-14 rounded-full" />
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-14 w-full rounded-xl" />
                        <Skeleton className="h-9 w-full rounded-xl" />
                      </div>
                    ))}
                  </div>
                ) : filteredPersonnel.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl border border-dashed border-border/70 bg-card/30">
                    <div className="w-16 h-16 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-4">
                      <Users className="w-8 h-8 opacity-50" />
                    </div>
                    <h3 className="text-base font-bold text-foreground mb-1">
                      {t("empty.title")}
                    </h3>
                    <p className="text-xs text-muted-foreground max-w-sm mb-4">
                      {t("empty.desc")}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={resetAllFilters}
                      className="rounded-xl text-xs cursor-pointer"
                    >
                      {t("filters.reset")}
                    </Button>
                  </div>
                ) : viewMode === "grid" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
                    {filteredPersonnel.map((person, idx) => (
                      <div
                        key={person.id}
                        data-person-id={person.id}
                        ref={
                          urlQuery && idx === 0
                            ? (el) => {
                                if (el) {
                                  requestAnimationFrame(() =>
                                    el.scrollIntoView({ behavior: "smooth", block: "center" })
                                  );
                                }
                              }
                            : undefined
                        }
                        className={cn(
                          urlQuery && idx === 0 && "rounded-2xl ring-2 ring-primary/50 ring-offset-2"
                        )}
                      >
                        <PersonnelCard
                          person={person}
                          allUsersLookup={allUsersLookup}
                          onOpenDetails={handleOpenDetails}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  /* Table View */
                  <div className="overflow-x-auto rounded-2xl border border-border/50 bg-white dark:bg-card shadow-xs">
                    <table className="w-full text-xs text-start border-collapse">
                      <thead>
                        <tr className="bg-muted/40 border-b border-border/50 text-muted-foreground font-semibold">
                          <th className="p-3.5 text-start">{t("table.fullName")}</th>
                          <th className="p-3.5 text-start">{t("table.status")}</th>
                          <th className="p-3.5 text-start">{t("table.jobTitle")}</th>
                          <th className="p-3.5 text-start">{t("table.department")}</th>
                          <th className="p-3.5 text-center">{t("table.extension")}</th>
                          <th className="p-3.5 text-start">{t("table.email")}</th>
                          <th className="p-3.5 text-start">{t("table.location")}</th>
                          <th className="p-3.5 text-center">{t("table.actions")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/30">
                        {filteredPersonnel.map((person) => {
                          const displayName = getSingleLocalizedName(person, locale);
                          const localizedTitle = getLocalizedJobTitle(person, locale);
                          const localizedDept = getDirectoryDepartmentLabel(person.department, locale);
                          const validEmail = getDirectoryValidEmail(person.email);
                          const loc = getDirectoryLocationLabel(person.contact.workLocation, locale);
                          const floor = getDirectoryFloorLabel(person.contact.floor, locale);

                          return (
                            <tr
                              key={person.id}
                              className="hover:bg-muted/30 transition-colors"
                            >
                              <td className="p-3.5 font-bold text-foreground">
                                <div className="flex items-center gap-2.5">
                                  <div
                                    className="w-8 h-8 rounded-full text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm"
                                    style={{
                                      backgroundColor:
                                        person.avatarColor || "#0284c7",
                                    }}
                                  >
                                    {(displayName || "E")
                                      .slice(0, 1)
                                      .toUpperCase()}
                                  </div>
                                  <div className="font-semibold text-foreground">
                                    {displayName}
                                  </div>
                                </div>
                              </td>
                              <td className="p-3.5">
                                {person.isActive ? (
                                  <Badge
                                    variant="outline"
                                    className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] gap-1"
                                  >
                                    <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                                    <span>{t("card.activeBadge")}</span>
                                  </Badge>
                                ) : (
                                  <Badge
                                    variant="outline"
                                    className="bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30 text-[10px] gap-1"
                                  >
                                    <span className="size-1.5 rounded-full bg-rose-500 shrink-0" />
                                    <span>{t("card.inactiveBadge")}</span>
                                  </Badge>
                                )}
                              </td>
                              <td className="p-3.5">
                                {localizedTitle || "--"}
                              </td>
                              <td className="p-3.5 text-muted-foreground">
                                {localizedDept || "--"}
                              </td>
                              <td className={cn("p-3.5 text-center font-bold text-primary tabular-nums", isFa && "fa-num")}>
                                {person.contact.extension || "--"}
                              </td>
                              <td className="p-3.5 text-[11px] text-muted-foreground dir-ltr text-start">
                                {validEmail || t("card.noEmail")}
                              </td>
                              <td className={cn("p-3.5 text-muted-foreground tabular-nums", isFa && "fa-num")}>
                                {loc}
                                {floor ? ` (${floor})` : ""}
                              </td>
                              <td className="p-3.5 text-center">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleOpenDetails(person)}
                                  className="rounded-lg text-xs h-7 px-2 cursor-pointer"
                                >
                                  {t("table.profile")}
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Details Modal */}
      <PersonnelDetailModal
        person={selectedPerson}
        allUsersLookup={allUsersLookup}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}
