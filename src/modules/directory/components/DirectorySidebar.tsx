"use client";

import React, { useEffect, useRef } from "react";
import { Users, Buildings, Gear as Settings } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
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

export interface DirectorySidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  activeTab: "directory" | "contacts" | "settings";
  onTabChange?: (tab: "directory" | "contacts" | "settings") => void;
}

export function DirectorySidebar({
  sidebarOpen,
  setSidebarOpen,
  activeTab,
  onTabChange,
}: DirectorySidebarProps) {
  const router = useRouter();
  const locale = useLocale();
  const isFa = locale === "fa";
  const t = useTranslations("Directory");
  const tooltipSide = isFa ? "left" : "right";

  const prefetchedRef = useRef(false);
  useEffect(() => {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    const timer = window.setTimeout(() => {
      try {
        router.prefetch("/directory");
        router.prefetch("/directory/contacts");
        router.prefetch("/directory/settings");
      } catch {}
    }, 200);
    return () => window.clearTimeout(timer);
  }, [router]);

  const navItems = [
    {
      id: "directory" as const,
      label: t("sidebar.directory"),
      icon: Users,
      href: "/directory",
      isActive: activeTab === "directory",
    },
    {
      id: "contacts" as const,
      label: t("sidebar.contacts"),
      icon: Buildings,
      href: "/directory/contacts",
      isActive: activeTab === "contacts",
    },
    {
      id: "settings" as const,
      label: t("sidebar.settings"),
      icon: Settings,
      href: "/directory/settings",
      isActive: activeTab === "settings",
    },
  ];

  return (
    <>
      <ModuleMobileSidebarTrigger isOpen={sidebarOpen} onOpen={() => setSidebarOpen(true)} />
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Profile-Manager Style Sidebar Navigation */}
      <aside
        className={cn(
          "flex flex-col shrink-0 sticky top-[var(--header-height)] self-start max-h-[calc(100dvh-var(--header-height)-var(--footer-height))] bg-panel/95 max-md:backdrop-blur-xl md:bg-transparent z-30 transition-[width,transform,opacity] duration-150 ease-out overflow-y-auto overflow-x-hidden border-none py-6 font-sans",
          "absolute md:sticky start-0 top-0 md:top-[var(--header-height)]",
          sidebarOpen
            ? "w-64 translate-x-0 opacity-100 shadow-xl md:shadow-none"
            : "max-md:-translate-x-full max-md:rtl:translate-x-full max-md:opacity-0 max-md:pointer-events-none md:translate-x-0 md:rtl:translate-x-0 rtl:md:translate-x-0 md:opacity-100 md:pointer-events-auto w-[52px] sm:w-[64px]"
        )}
      >
        <TooltipProvider>
          <ModuleSidebarNav
            navKey="directory"
            activeKey={activeTab}
            isOpen={sidebarOpen}
          >
            <ModuleSidebarToggle isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.isActive;

              const buttonContent = (
                <Link
                  key={item.id}
                  href={item.href}
                  data-sidebar-active={isActive ? "true" : undefined}
                  onMouseEnter={() => router.prefetch(item.href)}
                  onFocus={() => router.prefetch(item.href)}
                  onClick={(e) => {
                    if (
                      onTabChange &&
                      e.button === 0 &&
                      !e.metaKey &&
                      !e.ctrlKey &&
                      !e.shiftKey &&
                      !e.altKey
                    ) {
                      e.preventDefault();
                      onTabChange(item.id);
                    }
                    if (
                      typeof window !== "undefined" &&
                      window.innerWidth < 768
                    ) {
                      setSidebarOpen(false);
                    }
                  }}
                  className={getModuleSidebarItemClass(sidebarOpen, isActive, "text-start")}
                  aria-label={item.label}
                >
                  {/* Fixed 42px Circle Icon - 100% aligned with header menu button */}
                  <div className="size-[42px] shrink-0 flex items-center justify-center">
                    <Icon weight="duotone"
                      className={cn(
                        "size-5 shrink-0 transition-colors duration-150",
                        isActive
                          ? "text-white"
                          : "text-foreground/60 group-hover:text-foreground"
                      )}
                    />
                  </div>

                  {/* Smooth Horizontal Expansion Label */}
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
                    {item.label}
                  </span>
                </Link>
              );

              if (!sidebarOpen) {
                return (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>{buttonContent}</TooltipTrigger>
                    <TooltipContent
                      side={tooltipSide}
                      className="text-xs font-medium"
                    >
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return buttonContent;
            })}
          </ModuleSidebarNav>
        </TooltipProvider>
      </aside>
    </>
  );
}
