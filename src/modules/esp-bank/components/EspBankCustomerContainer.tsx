"use client";

import React, { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  Buildings,
  Bank as Landmark,
  Factory,
  HardHat,
  Wrench,
  Briefcase,
  UserCheck,
  DotsThreeCircle,
  PlusCircle,
  SquaresFour,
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { EspBankBreadcrumbs } from "./EspBankBreadcrumbs";
import { CustomersDirectoryView } from "@/modules/customers/components/CustomersDirectoryView";
import { HoldingsDirectoryView } from "@/modules/customers/components/HoldingsDirectoryView";
import { PlantsDirectoryView } from "@/modules/customers/components/PlantsDirectoryView";
import { CreateCustomerView } from "@/modules/customers/components/CreateCustomerView";
import { CreateHoldingView } from "@/modules/customers/components/CreateHoldingView";

type CustomerNavKey =
  | "all"
  | "industry"
  | "holding"
  | "plants"
  | "end-user"
  | "contractor"
  | "manufacturer"
  | "consultant"
  | "commercial"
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
  { id: "plants", labelFa: "پلنت‌ها", labelEn: "Plants", icon: Factory, href: "/esp-bank/customer?tab=plants" },
  { id: "industry", labelFa: "صنعت", labelEn: "Industry", icon: Buildings, href: "/esp-bank/customer/industry" },
  { id: "end-user", labelFa: "کارفرمای نهایی", labelEn: "End User", icon: UserCheck, href: "/esp-bank/customer/end-user" },
  { id: "contractor", labelFa: "پیمانکار", labelEn: "Contractor", icon: HardHat, href: "/esp-bank/customer/contractor" },
  { id: "manufacturer", labelFa: "سازنده", labelEn: "Manufacturer", icon: Wrench, href: "/esp-bank/customer/manufacturer" },
  { id: "consultant", labelFa: "مشاور", labelEn: "Consultant", icon: Briefcase, href: "/esp-bank/customer/consultant" },
  { id: "commercial", labelFa: "بازرگانی", labelEn: "Commercial", icon: Briefcase, href: "/esp-bank/customer/commercial" },
  { id: "others", labelFa: "سایر", labelEn: "Others", icon: DotsThreeCircle, href: "/esp-bank/customer/others" },
  { id: "create", labelFa: "ساخت مورد جدید", labelEn: "Create New", icon: PlusCircle, href: "/esp-bank/customer?action=new" },
];

function resolveNavKey(route: string, tab: string | null, action: string | null): CustomerNavKey {
  if (action === "new") return "create";
  if (tab === "plants") return "plants";
  if (route.endsWith("/holding")) return "holding";
  if (route.endsWith("/industry")) return "industry";
  if (route.endsWith("/end-user")) return "end-user";
  if (route.endsWith("/contractor")) return "contractor";
  if (route.endsWith("/manufacturer")) return "manufacturer";
  if (route.endsWith("/consultant")) return "consultant";
  if (route.endsWith("/commercial")) return "commercial";
  if (route.endsWith("/others")) return "others";
  return "all";
}

function resolveInitialIndustry(navKey: CustomerNavKey): string | undefined {
  switch (navKey) {
    case "industry":
      return "Industry";
    case "end-user":
      return "Petrochemical";
    case "contractor":
      return "Contracting";
    case "manufacturer":
      return "Manufacture";
    case "consultant":
      return "Consultant";
    case "commercial":
      return "Trading";
    case "others":
      return "سایر صنایع";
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
  const tabQuery = searchParams.get("tab");
  const actionQuery = searchParams.get("action");

  const [sidebarOpen, setSidebarOpen] = useModuleSidebarState("esp-bank-customer", false);

  const resolvedNavKey = useMemo(
    () => resolveNavKey(route, tabQuery, actionQuery),
    [route, tabQuery, actionQuery]
  );

  const {
    activeKey: displayNavKey,
    isNavigating,
    handleLinkClick,
  } = useModuleRouteTransition<CustomerNavKey>(resolvedNavKey);

  const isHoldingRoute = route.endsWith("/holding");
  const isPlantsTab = tabQuery === "plants";
  const isCreateAction = actionQuery === "new";
  const initialIndustry = useMemo(
    () => resolveInitialIndustry(resolvedNavKey),
    [resolvedNavKey]
  );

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
                        "inline-block text-sm whitespace-nowrap truncate overflow-hidden transition-[max-width,opacity,padding] duration-150 ease-out select-none",
                        isActive ? "font-semibold text-white" : "font-medium text-foreground/75 group-hover:text-foreground",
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
                      <TooltipContent side={isRtl ? "left" : "right"} className="text-xs font-medium">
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

        <main className="flex-1 bg-transparent w-full relative z-10 px-4 sm:px-8 py-4 sm:py-5 max-w-7xl mx-auto animate-in fade-in duration-150">
          <div className="mb-4">
            <EspBankBreadcrumbs route={route} />
          </div>

          {isNavigating ? (
            <ModuleContentSkeleton />
          ) : isHoldingRoute && isCreateAction ? (
            <CreateHoldingView
              onHoldingCreated={() => router.push("/esp-bank/customer/holding")}
              onCancel={() => router.push("/esp-bank/customer/holding")}
            />
          ) : isHoldingRoute ? (
            <HoldingsDirectoryView />
          ) : isPlantsTab ? (
            <PlantsDirectoryView />
          ) : isCreateAction ? (
            <CreateCustomerView
              onCustomerCreated={() => router.push("/esp-bank/customer")}
              onCancel={() => router.push("/esp-bank/customer")}
            />
          ) : (
            <CustomersDirectoryView
              isAdmin={isAdmin}
              initialIndustry={initialIndustry}
              onNavigateToCreate={() => router.push("/esp-bank/customer?action=new")}
            />
          )}
        </main>
      </div>
    </div>
  );
}
