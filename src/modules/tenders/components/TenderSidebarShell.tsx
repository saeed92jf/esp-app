"use client";

import React, { type ReactNode } from "react";
import { useLocale } from "next-intl";
import { ClockCountdown, FilePlus, FileText, XCircle } from "@phosphor-icons/react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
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

type TenderSubRoute = "new-indent" | "in-progress" | "quotations" | "declines";

const TENDER_SIDEBAR_ITEMS: {
  id: TenderSubRoute;
  labelEn: string;
  labelFa: string;
  href: string;
  icon: React.ComponentType<{ className?: string; weight?: "duotone" | "bold" | "regular" }>;
}[] = [
  {
    id: "new-indent",
    labelEn: "New Indent",
    labelFa: "ایندنت جدید",
    href: "/tenders/new-indent",
    icon: FilePlus,
  },
  {
    id: "in-progress",
    labelEn: "In Progress",
    labelFa: "در حال بررسی",
    href: "/tenders/in-progress",
    icon: ClockCountdown,
  },
  {
    id: "quotations",
    labelEn: "Quotations",
    labelFa: "کوتیشن‌ها",
    href: "/tenders/quotations",
    icon: FileText,
  },
  {
    id: "declines",
    labelEn: "Declines",
    labelFa: "دکلاین‌ها",
    href: "/tenders/declines",
    icon: XCircle,
  },
];

interface TenderSidebarShellProps {
  children: ReactNode;
}

export function TenderSidebarShell({ children }: TenderSidebarShellProps) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useModuleSidebarState("tenders", true);

  const activeRoute: TenderSubRoute = pathname.includes("/declines")
    ? "declines"
    : pathname.includes("/in-progress")
      ? "in-progress"
      : pathname.includes("/quotations") || pathname.includes("/esp-quotation")
        ? "quotations"
        : "new-indent";

  const { activeKey: displayNavKey, handleLinkClick } =
    useModuleRouteTransition<TenderSubRoute>(activeRoute);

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
              {TENDER_SIDEBAR_ITEMS.map((item) => {
                const NavIcon = item.icon;
                const isActive = displayNavKey === item.id;
                const label = isFa ? item.labelFa : item.labelEn;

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
                        side={isFa ? "left" : "right"}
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

        <main className="flex-1 bg-transparent w-full relative z-10 min-w-0 animate-in fade-in duration-150">
          {children}
        </main>
      </div>
    </div>
  );
}
