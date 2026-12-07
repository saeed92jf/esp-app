"use client";

import React, { useEffect, useRef } from "react";
import {
  Briefcase,
  BarChart3,
  TableProperties,
  Users,
  ShieldAlert,
  KeyRound,
  ScrollText,
  Settings,
  ShieldCheck,
  Network,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useTranslations, useLocale } from "next-intl";
import { cn } from "@/lib/utils";
import {
  ModuleMobileSidebarTrigger,
  ModuleSidebarNav,
  ModuleSidebarToggle,
  getModuleSidebarItemClass,
} from "@/components/layout/module-sidebar-toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AdminTab } from "../context/AdminContext";

export interface AdminSidebarProps {
  sidebarOpen?: boolean;
  setSidebarOpen?: (open: boolean) => void;
  activeTab?: AdminTab;
  setActiveTab?: (tab: AdminTab) => void;
  currentUser?: any;
}

export const ADMIN_NAV_ITEMS = [
  {
    id: "executiveDashboard" as const,
    href: "/admin/dashboard",
    exact: false,
    icon: BarChart3,
    labelKey: "executiveDashboard",
    superAdminOnly: false,
  },
  {
    id: "usersTable" as const,
    href: "/admin/users",
    exact: false,
    icon: TableProperties,
    labelKey: "usersTable",
    superAdminOnly: false,
  },
  {
    id: "orgChart" as const,
    href: "/admin/org-chart",
    exact: false,
    icon: Network,
    labelKey: "orgChart",
    superAdminOnly: false,
  },
  {
    id: "home" as const,
    href: "/admin/user-info",
    exact: false,
    icon: Briefcase,
    labelKey: "userInfo",
    superAdminOnly: false,
  },
  {
    id: "add" as const,
    href: "/admin/config",
    exact: false,
    icon: Users,
    labelKey: "userConfig",
    superAdminOnly: false,
  },
  {
    id: "requests" as const,
    href: "/admin/requests",
    exact: false,
    icon: ShieldAlert,
    labelKey: "sidebarReq",
    superAdminOnly: false,
  },
  {
    id: "moduleRequests" as const,
    href: "/admin/module-requests",
    exact: false,
    icon: KeyRound,
    labelKey: "moduleRequests",
    superAdminOnly: false,
  },
  {
    id: "auditLogs" as const,
    href: "/admin/audit-logs",
    exact: false,
    icon: ScrollText,
    labelKey: "auditLogs",
    superAdminOnly: true,
  },
  {
    id: "settings" as const,
    href: "/admin/settings",
    exact: false,
    icon: Settings,
    labelKey: "sidebarSettings",
    superAdminOnly: false,
  },
] as const;

export function AdminSidebar({
  sidebarOpen = false,
  setSidebarOpen,
  activeTab,
  setActiveTab,
  currentUser,
}: AdminSidebarProps) {
  const isSuperAdmin =
    currentUser?.role === "superadmin" ||
    currentUser?.email?.toLowerCase().includes("jalili") ||
    currentUser?.id === "u-saeed";
  const isOfficeAdmin = currentUser?.role === "office_admin";
  const t = useTranslations("Admin");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const tooltipSide = locale === "fa" ? "left" : "right";

  const prefetchedRef = useRef(false);
  useEffect(() => {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    const timer = window.setTimeout(() => {
      for (const item of ADMIN_NAV_ITEMS) {
        if (item.superAdminOnly && !isSuperAdmin) continue;
        if (
          isOfficeAdmin &&
          !["executiveDashboard", "home", "usersTable", "add", "requests"].includes(item.id)
        ) {
          continue;
        }
        try {
          router.prefetch(item.href);
        } catch {}
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [isOfficeAdmin, isSuperAdmin, router]);
  const resolvedActiveTab =
    activeTab ||
    ADMIN_NAV_ITEMS.find((item) => {
      if (item.superAdminOnly && !isSuperAdmin) return false;
      if (
        isOfficeAdmin &&
        !["executiveDashboard", "home", "usersTable", "add", "requests"].includes(item.id)
      ) {
        return false;
      }
      return item.exact
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`);
    })?.id ||
    null;

  return (
    <>
      <ModuleMobileSidebarTrigger isOpen={sidebarOpen} onOpen={() => setSidebarOpen?.(true)} />
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-20 md:hidden"
          onClick={() => setSidebarOpen?.(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "flex flex-col shrink-0 sticky top-[var(--header-height)] self-start max-h-[calc(100dvh-var(--header-height)-var(--footer-height))] bg-white/95 dark:bg-background/95 max-md:backdrop-blur-xl md:bg-transparent z-30 transition-[width,transform,opacity] duration-150 ease-out overflow-y-auto overflow-x-hidden border-none py-6",
          "absolute md:sticky start-0 top-0 md:top-[var(--header-height)]",
          sidebarOpen
            ? "w-64 translate-x-0 opacity-100 shadow-xl md:shadow-none"
            : "max-md:-translate-x-full max-md:rtl:translate-x-full max-md:opacity-0 max-md:pointer-events-none md:translate-x-0 md:rtl:translate-x-0 rtl:md:translate-x-0 md:opacity-100 md:pointer-events-auto w-[52px] sm:w-[64px]"
        )}
      >
        <TooltipProvider>
          <ModuleSidebarNav
            navKey="admin"
            activeKey={resolvedActiveTab}
            isOpen={sidebarOpen}
          >
            {setSidebarOpen && (
              <ModuleSidebarToggle isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
            )}
            {ADMIN_NAV_ITEMS.map((item) => {
              if (item.superAdminOnly && !isSuperAdmin) {
                return null;
              }
              if (
                isOfficeAdmin &&
                !["executiveDashboard", "home", "usersTable", "add", "requests"].includes(item.id)
              ) {
                return null;
              }

              const Icon = item.icon;
              // Check route-based active state synchronized with browser URL
              const isRouteActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const isActive = activeTab ? activeTab === item.id : isRouteActive;

              const label =
                item.id === "executiveDashboard"
                  ? locale === "fa"
                    ? "داشبورد مدیریتی"
                    : "Executive Dashboard"
                  : item.id === "auditLogs"
                    ? locale === "fa"
                      ? "لاگ‌های سیستم"
                      : "Audit Logs"
                    : t(item.labelKey);

              const linkElement = (
                <Link
                  key={item.id}
                  href={item.href}
                  data-sidebar-active={isActive ? "true" : undefined}
                  onMouseEnter={() => router.prefetch(item.href)}
                  onFocus={() => router.prefetch(item.href)}
                  onClick={(e) => {
                    if (
                      setActiveTab &&
                      e.button === 0 &&
                      !e.metaKey &&
                      !e.ctrlKey &&
                      !e.shiftKey &&
                      !e.altKey
                    ) {
                      e.preventDefault();
                      setActiveTab(item.id);
                    }
                    if (typeof window !== "undefined" && window.innerWidth < 768) {
                      setSidebarOpen?.(false);
                    }
                  }}
                  className={getModuleSidebarItemClass(sidebarOpen, isActive)}
                  aria-label={label}
                  aria-current={isActive ? "page" : undefined}
                >
                  {/* Fixed 42px circle icon - 100% fixed position, aligned with header button */}
                  <div className="size-[42px] shrink-0 flex items-center justify-center">
                    <Icon
                      className={cn(
                        "size-5 shrink-0 transition-colors duration-150",
                        isActive
                          ? "text-white"
                          : "text-foreground/60 group-hover:text-foreground"
                      )}
                    />
                  </div>

                  {/* Smooth horizontal expansion label */}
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
                    <TooltipTrigger asChild>{linkElement}</TooltipTrigger>
                    <TooltipContent
                      side={tooltipSide}
                      className="text-xs font-medium"
                    >
                      {label}
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return linkElement;
            })}
          </ModuleSidebarNav>
        </TooltipProvider>
      </aside>
    </>
  );
}
