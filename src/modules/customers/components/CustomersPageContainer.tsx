// src/modules/customers/components/CustomersPageContainer.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { notFound, useSearchParams } from "next/navigation";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { Buildings as Building2, Bank as Landmark, Factory, PlusCircle, AddressBook as BookUser, Medal as Award } from "@phosphor-icons/react";
import { AppHeader } from "@/components/layout/app-header";
import {
  ModuleContentSkeleton,
  ModuleMobileSidebarTrigger,
  ModuleSidebarNav,
  ModuleSidebarToggle,
  getModuleSidebarItemClass,
  useModuleRouteTransition,
  useModuleSidebarState,
} from "@/components/layout/module-sidebar-toggle";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import type { Customer } from "../types/customers.types";
import { CustomersDirectoryView } from "./CustomersDirectoryView";
import { HoldingsDirectoryView } from "./HoldingsDirectoryView";
import { PlantsDirectoryView } from "./PlantsDirectoryView";
import { CreateCustomerView } from "./CreateCustomerView";
import { CreateHoldingView } from "./CreateHoldingView";
import { CreateLicensorView } from "./CreateLicensorView";
import { CreateContactView } from "./CreateContactView";
import { PhonebookDirectoryView } from "./PhonebookDirectoryView";
import { LicensorsDirectoryView } from "./LicensorsDirectoryView";

type CustomerTab = "directory" | "holdings" | "plants" | "licensors" | "phonebook" | "create";

interface NavItem {
  id: CustomerTab;
  labelFa: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string; weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone" }>;
  href: string;
}

function isAdminRole(role?: string): boolean {
  return role === "superadmin" || role === "admin";
}

export function CustomersPageContainer({ initialTab }: { initialTab?: CustomerTab } = {}) {
  const { user } = useAuth();
  const locale = useLocale();
  const isRtl = locale === "fa";
  const isAdmin = isAdminRole(user?.role);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabQuery = searchParams.get("tab");
  const actionQuery = searchParams.get("action");
  const typeQuery = searchParams.get("type");

  const isNewRoute = pathname.endsWith("/customers/new") || pathname.endsWith("/new");

  const activeTab: CustomerTab = useMemo(() => {
    if (initialTab) return initialTab;
    if (isNewRoute) return "create";
    if (tabQuery === "holdings") return "holdings";
    if (tabQuery === "plants") return "plants";
    if (tabQuery === "licensors") return "licensors";
    return "directory";
  }, [initialTab, isNewRoute, tabQuery]);

  if (!initialTab && (tabQuery === "phonebook" || tabQuery === "contacts")) {
    notFound();
  }

  const [sidebarOpen, setSidebarOpen] = useModuleSidebarState("customers", true);

  const isCreateAction = activeTab === "create" || actionQuery === "new";
  const resolvedNavKey = isCreateAction ? "create" : activeTab;
  const {
    activeKey: displayNavKey,
    isNavigating,
    handleLinkClick,
  } = useModuleRouteTransition<CustomerTab>(resolvedNavKey);

  const headerTag = useMemo(() => {
    if (activeTab === "holdings") return "ESP Holdings";
    if (activeTab === "licensors") return "ESP Licensors";
    if (activeTab === "phonebook") return "ESP Phonebook";
    if (activeTab === "plants") return "ESP Plants";
    return "ESP Clients";
  }, [activeTab]);

  const navItems: NavItem[] = useMemo(() => {
    if (activeTab === "holdings") {
      return [
        { id: "holdings", labelFa: "هولدینگ‌ها", labelEn: "Holdings", icon: Landmark, href: "/customers?tab=holdings" },
        { id: "create", labelFa: "ساخت هولدینگ جدید", labelEn: "New Holding", icon: PlusCircle, href: "/customers?tab=holdings&action=new" },
      ];
    }
    if (activeTab === "licensors") {
      return [
        { id: "licensors", labelFa: "لایسنسورها", labelEn: "Licensors", icon: Award, href: "/customers?tab=licensors" },
        { id: "create", labelFa: "ساخت لایسنسور جدید", labelEn: "New Licensor", icon: PlusCircle, href: "/customers?tab=licensors&action=new" },
      ];
    }
    if (activeTab === "phonebook") {
      return [
        { id: "phonebook", labelFa: "دفترچه تلفن", labelEn: "Phonebook", icon: BookUser, href: "/esp-bank/phonebook" },
        { id: "create", labelFa: "ساخت مخاطب جدید", labelEn: "New Contact", icon: PlusCircle, href: "/esp-bank/phonebook?action=new" },
      ];
    }
    if (activeTab === "plants") {
      return [
        { id: "plants", labelFa: "پلنت‌ها", labelEn: "Plants", icon: Factory, href: "/customers?tab=plants" },
        { id: "create", labelFa: "ساخت کلاینت جدید", labelEn: "New Client", icon: PlusCircle, href: "/customers/new" },
      ];
    }
    return [
      { id: "directory", labelFa: "کلاینت‌ها", labelEn: "Clients", icon: Building2, href: "/customers" },
      { id: "create", labelFa: "ساخت کلاینت جدید", labelEn: "New Client", icon: PlusCircle, href: "/customers/new" },
    ];
  }, [activeTab]);

  const handleCustomerCreated = (_newCustomer: Customer) => {
    router.push("/esp-bank/customer/all");
  };

  const prefetchedRef = useRef(false);
  useEffect(() => {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    const timer = window.setTimeout(() => {
      for (const href of [
        "/customers",
        "/customers/new",
        "/customers?tab=holdings",
        "/customers?tab=plants",
        "/customers?tab=licensors",
      ]) {
        try {
          router.prefetch(href);
        } catch {}
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [router]);

  const prevPathRef = useRef(`${pathname}?${tabQuery || ""}`);
  useEffect(() => {
    const key = `${pathname}?${tabQuery || ""}`;
    if (prevPathRef.current !== key) {
      prevPathRef.current = key;
      if (typeof window !== "undefined" && window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }
    }
  }, [pathname, tabQuery]);

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      {/* ── 1. Top Unified Header (Stable Section Title - NO subTag) ── */}
      <AppHeader
        tag={headerTag}
        onToggleMenu={() => setSidebarOpen(!sidebarOpen)}
        isMenuOpen={sidebarOpen}
        logoHref="/"
      />

      <div className="flex flex-1 w-full relative">
        <ModuleMobileSidebarTrigger isOpen={sidebarOpen} onOpen={() => setSidebarOpen(true)} />
        {/* Mobile Backdrop Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* ── 2. Unified Collapsible Sidebar Navigation ── */}
        <aside
          className={cn(
            "flex flex-col shrink-0 sticky top-[var(--header-height)] self-start max-h-[calc(100dvh-var(--header-height)-var(--footer-height))] bg-panel/95 max-md:backdrop-blur-xl md:bg-transparent z-30 transition-[width,transform,opacity] duration-150 ease-out overflow-y-auto overflow-x-hidden border-none py-6",
            "absolute md:sticky start-0 top-0 md:top-[var(--header-height)]",
            sidebarOpen
              ? "w-64 translate-x-0 opacity-100 shadow-xl md:shadow-none"
              : "max-md:-translate-x-full max-md:rtl:translate-x-full max-md:opacity-0 max-md:pointer-events-none md:translate-x-0 md:rtl:translate-x-0 rtl:md:translate-x-0 md:opacity-100 md:pointer-events-auto w-[52px] sm:w-[64px]"
          )}
        >
          <TooltipProvider>
            <ModuleSidebarNav
              navKey="customers"
              activeKey={displayNavKey}
              isOpen={sidebarOpen}
            >
              <ModuleSidebarToggle isOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
              {navItems.map((item) => {
                const Icon = item.icon;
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
                    {/* Fixed 42px circle icon */}
                    <div className="size-[42px] shrink-0 flex items-center justify-center">
                      <Icon weight="duotone"
                        className={cn(
                          "size-5 shrink-0 transition-colors duration-150",
                          isActive ? "text-white" : "text-foreground/60 group-hover:text-foreground"
                        )}
                      />
                    </div>

                    {/* Smooth horizontal expansion label */}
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

        {/* ── 3. Main Content Area ── */}
        <main className="flex-1 bg-transparent w-full relative z-10 px-4 sm:px-8 py-4 sm:py-5 max-w-7xl mx-auto">
          {isNavigating ? (
            <ModuleContentSkeleton />
          ) : activeTab === "create" || (activeTab === "holdings" && actionQuery === "new") ? (
            (typeQuery === "holding" || (activeTab === "holdings" && typeQuery !== "client")) ? (
              <CreateHoldingView
                headerActions={
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-muted/70 border border-border/70">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => router.replace("/esp-bank/customer?action=new&type=client")}
                      className="h-7 px-3 rounded-lg text-xs font-semibold gap-1.5"
                    >
                      <Building2 className="size-3.5" />
                      <span>{isRtl ? "کلاینت / شرکت" : "Client"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={() => router.replace("/esp-bank/customer?action=new&type=holding")}
                      className="h-7 px-3 rounded-lg text-xs font-semibold gap-1.5"
                    >
                      <Landmark className="size-3.5" />
                      <span>{isRtl ? "هلدینگ" : "Holding"}</span>
                    </Button>
                  </div>
                }
                onHoldingCreated={() => router.push("/esp-bank/customer/holding")}
                onCancel={() => router.push("/esp-bank/customer/holding")}
              />
            ) : (
              <CreateCustomerView
                headerActions={
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-muted/70 border border-border/70">
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={() => router.replace("/esp-bank/customer?action=new&type=client")}
                      className="h-7 px-3 rounded-lg text-xs font-semibold gap-1.5"
                    >
                      <Building2 className="size-3.5" />
                      <span>{isRtl ? "کلاینت / شرکت" : "Client"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => router.replace("/esp-bank/customer?action=new&type=holding")}
                      className="h-7 px-3 rounded-lg text-xs font-semibold gap-1.5"
                    >
                      <Landmark className="size-3.5" />
                      <span>{isRtl ? "هلدینگ" : "Holding"}</span>
                    </Button>
                  </div>
                }
                onCustomerCreated={handleCustomerCreated}
                onCancel={() => router.push("/esp-bank/customer/all")}
              />
            )
          ) : activeTab === "holdings" ? (
            <HoldingsDirectoryView />
          ) : activeTab === "plants" ? (
            <PlantsDirectoryView />
          ) : activeTab === "licensors" && actionQuery === "new" ? (
            <CreateLicensorView
              onLicensorCreated={() => router.push("/esp-bank/customer/all")}
              onCancel={() => router.push("/esp-bank/customer/all")}
            />
          ) : activeTab === "licensors" ? (
            <LicensorsDirectoryView />
          ) : activeTab === "phonebook" && actionQuery === "new" ? (
            <CreateContactView
              onContactCreated={() => router.push("/esp-bank/phonebook")}
              onCancel={() => router.push("/esp-bank/phonebook")}
            />
          ) : activeTab === "phonebook" ? (
            <PhonebookDirectoryView isAdmin={isAdmin} />
          ) : (
            <CustomersDirectoryView
              isAdmin={isAdmin}
              onNavigateToCreate={() => router.push("/esp-bank/customer/all?action=new")}
            />
          )}
        </main>
      </div>
    </div>
  );
}

