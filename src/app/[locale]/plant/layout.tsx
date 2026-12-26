"use client";

import React, { useEffect, useMemo } from "react";
import { useLocale } from "next-intl";
import { Factory, Medal } from "@phosphor-icons/react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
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
import { cn } from "@/lib/utils";

type PlantNavKey = "licensors" | "plants";

export default function PlantLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const pathname = usePathname();
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useModuleSidebarState("plant");

  const activeKey: PlantNavKey = useMemo(
    () => (pathname.startsWith("/plant/licensors") ? "licensors" : "plants"),
    [pathname]
  );

  const { activeKey: displayNavKey, isNavigating, handleLinkClick } = useModuleRouteTransition<PlantNavKey>(activeKey);

  const headerTag = isRtl ? "اطلاعات پلنت" : "Plant Info";

  const navItems = useMemo(
    () => [
      {
        id: "licensors" as PlantNavKey,
        labelFa: "لایسنسورها",
        labelEn: "Licensors",
        icon: Medal,
        href: "/plant/licensors",
      },
      {
        id: "plants" as PlantNavKey,
        labelFa: "پلنت‌های صنعتی",
        labelEn: "Industrial Plants",
        icon: Factory,
        href: "/plant/plants",
      },
    ],
    []
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      for (const item of navItems) {
        try {
          router.prefetch(item.href);
        } catch {}
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [navItems, router]);

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      {/* ── 1. Top Unified Header (Fixed Module Title - NO subTag) ── */}
      <AppHeader
        tag={headerTag}
        onToggleMenu={() => setSidebarOpen(!sidebarOpen)}
        isMenuOpen={sidebarOpen}
        logoHref="/"
      />

      <div className="flex flex-1 w-full relative">
        <ModuleMobileSidebarTrigger isOpen={sidebarOpen} onOpen={() => setSidebarOpen(true)} />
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
            <ModuleSidebarNav navKey="plant" activeKey={displayNavKey} isOpen={sidebarOpen}>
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
                    <div className="size-[42px] shrink-0 flex items-center justify-center">
                      <Icon
                        weight="duotone"
                        className={cn(
                          "size-5 shrink-0 transition-colors duration-150",
                          isActive ? "text-white" : "text-foreground/60 group-hover:text-foreground"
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

        {/* ── 3. Main Content Area ── */}
        <main className="flex-1 bg-transparent w-full relative z-10 px-4 sm:px-8 py-4 sm:py-5 max-w-7xl mx-auto animate-in fade-in duration-150">
          {isNavigating ? <ModuleContentSkeleton /> : children}
        </main>
      </div>
    </div>
  );
}
