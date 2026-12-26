"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Binary, Stack as Layers, Database, SquaresFour as LayoutDashboard, MagnifyingGlass as ScanSearch, Atom, Shapes, Images } from "@phosphor-icons/react";
import { AppHeader } from "@/components/layout/app-header";
import {
  ModuleContentSkeleton,
  ModuleMobileSidebarTrigger,
  ModuleSidebarNav,
  ModuleSidebarToggle,
  getModuleSidebarItemClass,
  useModuleRouteTransition,
} from "@/components/layout/module-sidebar-toggle";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
}

export default function EspCodingLayout({ children }: LayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const isRtl = locale === "fa";
  const t = useTranslations("espCoding.nav");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    {
      id: "workbench",
      label: isRtl ? "میزکار یکپارچه کدگذاری" : "Unified Engineering Coding Workbench",
      href: "/engineering/esp-coding/workbench",
      icon: LayoutDashboard,
      isActive: pathname.startsWith("/engineering/esp-coding/workbench"),
    },
    {
      id: "decoding",
      label: isRtl ? "دیکدینگ (رمزگشایی کد)" : "Code Decoding (Reverse Lookup)",
      href: "/engineering/esp-coding/decoding",
      icon: ScanSearch,
      isActive: pathname.startsWith("/engineering/esp-coding/decoding"),
    },
    {
      id: "media",
      label: isRtl ? "گالری و تصاویر کدینگ" : "Coding Media",
      href: "/engineering/esp-coding/media",
      icon: Images,
      isActive: pathname.startsWith("/engineering/esp-coding/media"),
    },
  ];
  const resolvedTab = navItems.find((i) => i.isActive)?.id ?? null;
  const {
    activeKey: displayTab,
    isNavigating,
    navigate,
  } = useModuleRouteTransition(resolvedTab);

  const prefetchedRef = useRef(false);
  useEffect(() => {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    const timer = window.setTimeout(() => {
      for (const item of navItems) {
        try {
          router.prefetch(item.href);
        } catch {}
      }
    }, 200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      {/* ── 1. Top Unified Header (Stable Module Title: ESP Coding - NO subTag) ── */}
      <AppHeader
        tag={isRtl ? "کدینگ" : "ESP Coding"}
        variant="panel"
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
          <TooltipProvider delayDuration={150}>
            <ModuleSidebarNav
              navKey="esp-coding"
              activeKey={displayTab}
              isOpen={sidebarOpen}
            >
              <ModuleSidebarToggle isOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
              {navItems.map((item) => {
                const isActive = displayTab ? displayTab === item.id : item.isActive;
                const Icon = item.icon;

                const buttonEl = (
                  <button
                    key={item.id}
                    type="button"
                    data-sidebar-active={isActive ? "true" : undefined}
                    onMouseEnter={() => router.prefetch(item.href)}
                    onFocus={() => router.prefetch(item.href)}
                    onClick={() => {
                      navigate(item.id, () => router.push(item.href));
                      if (typeof window !== "undefined" && window.innerWidth < 768) {
                        setSidebarOpen(false);
                      }
                    }}
                    className={getModuleSidebarItemClass(sidebarOpen, isActive)}
                    aria-label={item.label}
                  >
                    {/* Fixed 42px circle icon - 100% fixed position, aligned with header button */}
                    <div className="size-[42px] shrink-0 flex items-center justify-center">
                      <Icon weight="duotone" className={cn("size-5 shrink-0 transition-colors duration-150", isActive ? "text-white" : "text-foreground/60 group-hover:text-foreground")} />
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
                      {item.label}
                    </span>
                  </button>
                );

                if (!sidebarOpen) {
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>{buttonEl}</TooltipTrigger>
                      <TooltipContent side={isRtl ? "left" : "right"} className="text-xs font-medium">
                        {item.label}
                      </TooltipContent>
                    </Tooltip>
                  );
                }

                return buttonEl;
              })}
            </ModuleSidebarNav>
          </TooltipProvider>
        </aside>

        {/* ── 3. Main Content Container (Rule F: Pure Opacity Fade, No Vertical Slide) ── */}
        <main className="flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8 animate-in fade-in duration-150 overflow-x-hidden">
          <div className="w-full mx-auto max-w-7xl 2xl:max-w-[1720px]">
            {isNavigating ? <ModuleContentSkeleton /> : children}
          </div>
        </main>
      </div>
    </div>
  );
}
