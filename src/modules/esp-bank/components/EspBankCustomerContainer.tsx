"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  Buildings,
  Bank as Landmark,
  HardHat,
  Wrench,
  Briefcase,
  UserCheck,
  ShieldCheck,
  DotsThreeCircle,
  PlusCircle,
  SquaresFour,
} from "@phosphor-icons/react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import {
  ModuleContentSkeleton,
  ModuleMobileSidebarTrigger,
  ModuleSidebarNav,
  ModuleSidebarToggle,
  getModuleSidebarItemClass,
  useModuleRouteTransition,
  useModuleSidebarState,
} from "@/components/layout/module-sidebar-toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { formatLocaleNumber } from "@/lib/format-number";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { CustomersDirectoryView } from "@/modules/customers/components/CustomersDirectoryView";
import { HoldingsDirectoryView } from "@/modules/customers/components/HoldingsDirectoryView";
import { CreateCustomerView } from "@/modules/customers/components/CreateCustomerView";
import { CreateHoldingView } from "@/modules/customers/components/CreateHoldingView";
import { customersService } from "@/modules/customers/services/customers.service";
import { useSyncedHoldings } from "@/modules/customers/hooks/useSyncedHoldings";

type CustomerNavKey =
  | "all"
  | "industry"
  | "holding"
  | "end-user"
  | "contractor"
  | "manufacturer"
  | "consultant"
  | "commercial"
  | "gov-finance"
  | "others"
  | "create";

interface CustomerNavItem {
  id: CustomerNavKey;
  labelFa: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string; weight?: "duotone" | "bold" | "regular" }>;
  href: string;
}

const CUSTOMER_NAV_ITEMS: CustomerNavItem[] = [
  { id: "all", labelFa: "همه مشتریان", labelEn: "All Clients", icon: SquaresFour, href: "/esp-bank/customer/all" },
  { id: "holding", labelFa: "هلدینگ‌ها", labelEn: "Holdings", icon: Landmark, href: "/esp-bank/customer/holding" },
  { id: "industry", labelFa: "صنعت", labelEn: "Industry", icon: Buildings, href: "/esp-bank/customer/industry" },
  { id: "end-user", labelFa: "کارفرمای نهایی", labelEn: "End User", icon: UserCheck, href: "/esp-bank/customer/end-user" },
  { id: "contractor", labelFa: "پیمانکار", labelEn: "Contractor", icon: HardHat, href: "/esp-bank/customer/contractor" },
  { id: "manufacturer", labelFa: "سازنده", labelEn: "Manufacturer", icon: Wrench, href: "/esp-bank/customer/manufacturer" },
  { id: "consultant", labelFa: "مشاور", labelEn: "Consultant", icon: Briefcase, href: "/esp-bank/customer/consultant" },
  { id: "commercial", labelFa: "بازرگانی", labelEn: "Commercial", icon: Briefcase, href: "/esp-bank/customer/commercial" },
  { id: "gov-finance", labelFa: "ادارات، بانک و بیمه", labelEn: "Gov., Banks & Insurance", icon: ShieldCheck, href: "/esp-bank/customer/gov-finance" },
  { id: "others", labelFa: "سایر", labelEn: "Others", icon: DotsThreeCircle, href: "/esp-bank/customer/others" },
  { id: "create", labelFa: "ساخت مورد جدید", labelEn: "Create New", icon: PlusCircle, href: "/esp-bank/customer?action=new" },
];

function resolveNavKey(route: string, action: string | null): CustomerNavKey {
  if (action === "new") return "create";
  if (route.endsWith("/holding")) return "holding";
  if (route.endsWith("/industry")) return "industry";
  if (route.endsWith("/end-user")) return "end-user";
  if (route.endsWith("/contractor")) return "contractor";
  if (route.endsWith("/manufacturer")) return "manufacturer";
  if (route.endsWith("/consultant")) return "consultant";
  if (route.endsWith("/commercial")) return "commercial";
  if (route.endsWith("/gov-finance")) return "gov-finance";
  if (route.endsWith("/others")) return "others";
  return "all";
}

function resolveInitialIndustry(navKey: CustomerNavKey): string | undefined {
  switch (navKey) {
    case "industry":
      return "cat:industry";
    case "end-user":
      return "cat:end_user";
    case "contractor":
      return "cat:contractor";
    case "manufacturer":
      return "cat:manufacturer";
    case "consultant":
      return "cat:consultant";
    case "commercial":
      return "cat:commercial";
    case "gov-finance":
      return "cat:gov_finance";
    case "others":
      return "cat:others";
    default:
      return undefined;
  }
}

export function EspBankCustomerContainer({ route }: { route: string }) {
  const { user } = useAuth();
  const locale = useLocale();
  const isRtl = locale === "fa";
  const isAdmin = user?.role === "superadmin" || user?.role === "admin";
  const router = useRouter();
  const searchParams = useSearchParams();
  const actionQuery = searchParams.get("action");
  const typeQuery = searchParams.get("type");
  const { holdings: syncedHoldings } = useSyncedHoldings();

  const [sidebarOpen, setSidebarOpen] = useModuleSidebarState("esp-bank-customer", true);

  const cachedMeta = useMemo(
    () => customersService.getCachedCustomers({ limit: 48, offset: 0 }),
    []
  );
  const [totalClients, setTotalClients] = useState<number>(() => cachedMeta?.total ?? 0);
  const [industriesList, setIndustriesList] = useState<{ name: string; count: number }[]>(
    () => cachedMeta?.industries ?? []
  );
  const [backendCategoryCounts, setBackendCategoryCounts] = useState<
    Record<string, number> | undefined
  >(() => cachedMeta?.category_counts);

  useEffect(() => {
    if (backendCategoryCounts && totalClients > 0) return;
    let active = true;
    customersService
      .getCustomers({ limit: 1, offset: 0 })
      .then((res) => {
        if (!active) return;
        setTotalClients(res.total || 0);
        if (res.industries?.length) setIndustriesList(res.industries);
        if (res.category_counts) setBackendCategoryCounts(res.category_counts);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [backendCategoryCounts, totalClients]);

  const categoryCounts = useMemo(() => {
    if (backendCategoryCounts) {
      return {
        all: backendCategoryCounts.all ?? totalClients,
        holding: syncedHoldings.length,
        industry: backendCategoryCounts.industry ?? 0,
        "end-user": backendCategoryCounts.end_user ?? 0,
        contractor: backendCategoryCounts.contractor ?? 0,
        manufacturer: backendCategoryCounts.manufacturer ?? 0,
        consultant: backendCategoryCounts.consultant ?? 0,
        commercial: backendCategoryCounts.commercial ?? 0,
        "gov-finance": backendCategoryCounts.gov_finance ?? 0,
        others: backendCategoryCounts.others ?? 0,
      } as Partial<Record<CustomerNavKey, number>>;
    }
    const sumMatching = (needle: string) => {
      const q = needle.toLowerCase();
      return industriesList
        .filter((ind) => ind.name.toLowerCase().includes(q))
        .reduce((acc, ind) => acc + ind.count, 0);
    };
    return {
      all: totalClients,
      holding: syncedHoldings.length,
      industry: sumMatching("Industry"),
      "end-user": sumMatching("Petrochemical"),
      contractor: sumMatching("Contracting"),
      manufacturer: sumMatching("Manufacture"),
      consultant: sumMatching("Consultant"),
      commercial: sumMatching("Trading"),
      "gov-finance": sumMatching("Financial"),
      others: sumMatching("سایر صنایع"),
    } as Partial<Record<CustomerNavKey, number>>;
  }, [backendCategoryCounts, industriesList, totalClients, syncedHoldings.length]);

  const resolvedNavKey = useMemo(
    () => resolveNavKey(route, actionQuery),
    [route, actionQuery]
  );

  const {
    activeKey: displayNavKey,
    isNavigating,
    handleLinkClick,
  } = useModuleRouteTransition<CustomerNavKey>(resolvedNavKey);

  const isHoldingRoute = route.endsWith("/holding");
  const isCreateAction = actionQuery === "new";
  const isCreateHolding =
    isCreateAction && (typeQuery === "holding" || (isHoldingRoute && typeQuery !== "client"));
  const initialIndustry = useMemo(
    () => resolveInitialIndustry(resolvedNavKey),
    [resolvedNavKey]
  );

  const createTypeSwitcher = isCreateAction ? (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-muted/70 border border-border/70">
      <Button
        type="button"
        variant={!isCreateHolding ? "default" : "ghost"}
        size="sm"
        onClick={() => router.replace("/esp-bank/customer?action=new&type=client")}
        className="h-7 px-3 rounded-lg text-xs font-semibold gap-1.5"
      >
        <Buildings className="size-3.5" />
        <span>{isRtl ? "کلاینت / شرکت" : "Client"}</span>
      </Button>
      <Button
        type="button"
        variant={isCreateHolding ? "default" : "ghost"}
        size="sm"
        onClick={() => router.replace("/esp-bank/customer?action=new&type=holding")}
        className="h-7 px-3 rounded-lg text-xs font-semibold gap-1.5"
      >
        <Landmark className="size-3.5" />
        <span>{isRtl ? "هلدینگ" : "Holding"}</span>
      </Button>
    </div>
  ) : null;

  const activeNavMeta = CUSTOMER_NAV_ITEMS.find((i) => i.id === resolvedNavKey);
  const activeTitle = activeNavMeta
    ? isRtl
      ? activeNavMeta.labelFa
      : activeNavMeta.labelEn
    : undefined;

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      <div className="flex flex-1 w-full relative">
        <ModuleMobileSidebarTrigger isOpen={sidebarOpen} onOpen={() => setSidebarOpen(true)} />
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
              navKey="esp-bank-customer"
              activeKey={displayNavKey}
              isOpen={sidebarOpen}
            >
              <ModuleSidebarToggle isOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
              {CUSTOMER_NAV_ITEMS.map((item) => {
                const NavIcon = item.icon;
                const isActive = displayNavKey === item.id;
                const label = isRtl ? item.labelFa : item.labelEn;
                const count = categoryCounts[item.id];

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
                          if (typeof window !== "undefined" && window.innerWidth < 768) {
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
                          isActive ? "text-white" : "text-slate-500 dark:text-slate-400 group-hover:text-foreground"
                        )}
                      />
                    </div>
                    <span
                      className={cn(
                        "inline-flex flex-1 items-center justify-between gap-2 text-sm whitespace-nowrap truncate overflow-hidden transition-[max-width,opacity,padding] duration-150 ease-out select-none",
                        isActive ? "font-semibold text-white" : "font-medium text-foreground/75 group-hover:text-foreground",
                        sidebarOpen
                          ? "opacity-100 max-w-[180px] pe-3 ps-1"
                          : "opacity-0 max-w-0 pe-0 ps-0 pointer-events-none"
                      )}
                    >
                      <span className="truncate">{label}</span>
                      {typeof count === "number" && count > 0 && (
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none",
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-muted text-muted-foreground",
                            isRtl && "fa-num"
                          )}
                        >
                          {formatLocaleNumber(count, isRtl)}
                        </span>
                      )}
                    </span>
                  </Link>
                );

                if (!sidebarOpen) {
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>{buttonElement}</TooltipTrigger>
                      <TooltipContent side={isRtl ? "left" : "right"} className="text-xs font-medium">
                        {typeof count === "number" && count > 0
                          ? `${label} (${formatLocaleNumber(count, isRtl)})`
                          : label}
                      </TooltipContent>
                    </Tooltip>
                  );
                }

                return buttonElement;
              })}
            </ModuleSidebarNav>
          </TooltipProvider>
        </aside>

        <main className="flex-1 min-w-0 bg-transparent w-full px-4 sm:px-6 pb-4 pt-0 max-w-[1440px] mx-auto">
          {isNavigating ? (
            <ModuleContentSkeleton />
          ) : isCreateHolding ? (
            <CreateHoldingView
              headerActions={createTypeSwitcher}
              onHoldingCreated={() => router.push("/esp-bank/customer/holding")}
              onCancel={() => router.push(isHoldingRoute ? "/esp-bank/customer/holding" : "/esp-bank/customer/all")}
            />
          ) : isHoldingRoute ? (
            <HoldingsDirectoryView
              compactStickyHeader={true}
              titleOverride={activeTitle}
              onNavigateToCreate={() => router.push("/esp-bank/customer/holding?action=new")}
            />
          ) : isCreateAction ? (
            <CreateCustomerView
              headerActions={createTypeSwitcher}
              onCustomerCreated={() => router.push("/esp-bank/customer/all")}
              onCancel={() => router.push("/esp-bank/customer/all")}
            />
          ) : (
            <CustomersDirectoryView
              isAdmin={isAdmin}
              initialIndustry={initialIndustry}
              compactStickyHeader={true}
              hideIndustryFilter={true}
              titleOverride={activeTitle}
              onNavigateToCreate={() => router.push("/esp-bank/customer?action=new")}
              onCategoryChange={(catKey) => {
                const routeMap: Record<string, string> = {
                  all: "/esp-bank/customer/all",
                  industry: "/esp-bank/customer/industry",
                  end_user: "/esp-bank/customer/end-user",
                  contractor: "/esp-bank/customer/contractor",
                  manufacturer: "/esp-bank/customer/manufacturer",
                  consultant: "/esp-bank/customer/consultant",
                  commercial: "/esp-bank/customer/commercial",
                  gov_finance: "/esp-bank/customer/gov-finance",
                  others: "/esp-bank/customer/others",
                };
                router.push(routeMap[catKey] || "/esp-bank/customer/all");
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
