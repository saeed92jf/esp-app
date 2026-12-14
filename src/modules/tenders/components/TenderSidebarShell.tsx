"use client";

import React, { type ReactNode } from "react";
import { useLocale } from "next-intl";
import { FilePlus, FileText } from "@phosphor-icons/react";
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

type TenderSubRoute = "new-quotation" | "esp-quotation";

const TENDER_SIDEBAR_ITEMS: {
  id: TenderSubRoute;
  labelEn: string;
  labelFa: string;
  href: string;
  icon: React.ComponentType<{ className?: string; weight?: "duotone" | "bold" | "regular" }>;
}[] = [
  {
    id: "new-quotation",
    labelEn: "New Quotation",
    labelFa: "کوتیشن جدید",
    href: "/tenders/new-quotation",
    icon: FilePlus,
  },
  {
    id: "esp-quotation",
    labelEn: "ESP Quotation",
    labelFa: "کوتیشن‌ها",
    href: "/tenders/esp-quotation",
    icon: FileText,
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

  const activeRoute: TenderSubRoute = pathname.includes("/esp-quotation")
    ? "esp-quotation"
    : "new-quotation";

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
                const Icon = item.icon;
                const isActive = displayNavKey === item.id;
                const label = isFa ? item.labelFa : item.labelEn;

                const linkContent = (
                  <Link
                    href={item.href}
                    prefetch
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
                    className={getModuleSidebarItemClass(isActive, sidebarOpen)}
                  >
                    <Icon
                      className={cn(
                        "size-[18px] shrink-0",
                        isActive ? "text-primary" : "text-muted-foreground"
                      )}
                      weight={isActive ? "duotone" : "regular"}
                    />
                    {sidebarOpen && (
                      <span className="truncate text-sm font-medium">
                        {label}
                      </span>
                    )}
                  </Link>
                );

                if (sidebarOpen) {
                  return <div key={item.id}>{linkContent}</div>;
                }

                return (
                  <Tooltip key={item.id} delayDuration={100}>
                    <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                    <TooltipContent side={isFa ? "left" : "right"}>
                      {label}
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </ModuleSidebarNav>
          </TooltipProvider>
        </aside>

        <main className="flex-1 min-w-0 animate-in fade-in duration-150">
          {children}
        </main>
      </div>
    </div>
  );
}
