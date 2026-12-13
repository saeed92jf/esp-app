"use client";

import React, { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  Gavel,
  SquaresFour,
  Clock,
  PaperPlaneTilt,
  Trophy,
  Archive,
  MagnifyingGlass,
  X,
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
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { formatLocaleNumber } from "@/lib/format-number";

type TenderStatusKey = "all" | "active" | "submitted" | "awarded" | "archived";

const TENDER_NAV_ITEMS: {
  id: TenderStatusKey;
  labelEn: string;
  labelFa: string;
  icon: React.ComponentType<{ className?: string; weight?: "duotone" | "bold" | "regular" }>;
  href: string;
}[] = [
  { id: "all", labelEn: "All Tenders", labelFa: "همه مناقصات", icon: SquaresFour, href: "/tenders" },
  { id: "active", labelEn: "Active", labelFa: "در جریان", icon: Clock, href: "/tenders?status=active" },
  { id: "submitted", labelEn: "Submitted", labelFa: "ارسال شده", icon: PaperPlaneTilt, href: "/tenders?status=submitted" },
  { id: "awarded", labelEn: "Awarded", labelFa: "برنده شده", icon: Trophy, href: "/tenders?status=awarded" },
  { id: "archived", labelEn: "Archived", labelFa: "بایگانی", icon: Archive, href: "/tenders?status=archived" },
];

export function TendersPageContainer() {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status") as TenderStatusKey | null;

  const activeStatus: TenderStatusKey = useMemo(() => {
    if (
      statusParam === "active" ||
      statusParam === "submitted" ||
      statusParam === "awarded" ||
      statusParam === "archived"
    ) {
      return statusParam;
    }
    return "all";
  }, [statusParam]);

  const [sidebarOpen, setSidebarOpen] = useModuleSidebarState("tenders", false);
  const [searchQuery, setSearchQuery] = useState("");

  const {
    activeKey: displayNavKey,
    isNavigating,
    handleLinkClick,
  } = useModuleRouteTransition<TenderStatusKey>(activeStatus);

  const activeMeta =
    TENDER_NAV_ITEMS.find((item) => item.id === activeStatus) ??
    TENDER_NAV_ITEMS[0];

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      <div className="flex flex-1 w-full relative">
        <ModuleMobileSidebarTrigger
          isOpen={sidebarOpen}
          onOpen={() => setSidebarOpen(true)}
        />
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
              navKey="tenders"
              activeKey={displayNavKey}
              isOpen={sidebarOpen}
            >
              <ModuleSidebarToggle
                isOpen={sidebarOpen}
                onToggle={() => setSidebarOpen((v) => !v)}
              />
              {TENDER_NAV_ITEMS.map((item) => {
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
                          if (
                            typeof window !== "undefined" &&
                            window.innerWidth < 768
                          ) {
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
                          isActive
                            ? "text-white"
                            : "text-slate-500 dark:text-slate-400 group-hover:text-foreground"
                        )}
                      />
                    </div>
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
                      <TooltipTrigger asChild>{buttonElement}</TooltipTrigger>
                      <TooltipContent
                        side={isRtl ? "left" : "right"}
                        className="text-xs font-medium"
                      >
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

        <main className="flex-1 bg-transparent w-full relative z-10 px-4 sm:px-8 pb-6 pt-0 max-w-7xl mx-auto">
          {isNavigating ? (
            <ModuleContentSkeleton />
          ) : (
            <div className="space-y-5 w-full" dir={isRtl ? "rtl" : "ltr"}>
              <div className="sticky top-[var(--header-height)] z-20 -mx-4 px-4 sm:-mx-8 sm:px-8 pt-3 pb-3 bg-panel/95 dark:bg-background/95 backdrop-blur-md border-b border-border/50 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
                      {isRtl ? activeMeta.labelFa : activeMeta.labelEn}
                    </h1>
                    <Badge variant="secondary" className={cn("text-xs tabular-nums shrink-0", isRtl && "fa-num")}>
                      {formatLocaleNumber(0, isRtl)}
                    </Badge>
                  </div>
                </div>

                <div className="relative w-full">
                  <MagnifyingGlass className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isRtl
                        ? "جستجو در عنوان مناقصه، شماره استعلام یا کارفرما..."
                        : "Search tender title, inquiry number, or client..."
                    }
                    className="ps-9 pe-8 h-9 text-xs rounded-lg bg-background"
                  />
                  {searchQuery && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setSearchQuery("")}
                      className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground hover:text-foreground rounded-md cursor-pointer"
                    >
                      <X className="size-3" />
                    </Button>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-dashed border-border bg-card/70 p-10 text-center space-y-3">
                <Gavel
                  weight="duotone"
                  className="size-10 mx-auto text-slate-500 dark:text-slate-400"
                />
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-foreground">
                    {isRtl
                      ? "ماژول اختصاصی مدیریت مناقصات (ESP Tender)"
                      : "Dedicated Tender Management Workspace"}
                  </h2>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    {isRtl
                      ? "این صفحه به‌صورت مستقل برای ثبت، پیگیری اسناد استعلام، پیشنهاد فنی و مالی و وضعیت مناقصات آماده شده است."
                      : "This dedicated workspace is ready for tracking inquiries, technical/commercial proposals, and tender outcomes."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
