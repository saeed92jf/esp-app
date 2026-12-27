"use client";

import React, { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  SquaresFour,
  FolderSimple,
  FileText,
  Cube,
  Factory,
  Toolbox,
  Spiral,
  Crosshair,
  ArrowsLeftRight,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { Link, useRouter } from "@/i18n/navigation";
import {
  ESP_BANK_NODE_BY_ROUTE,
  ESP_BANK_TREE,
  type EspBankNode,
} from "@/config/esp-bank-navigation";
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
import { EspBankBreadcrumbs } from "./EspBankBreadcrumbs";
import { FactoryMachinesView } from "./FactoryMachinesView";
import { FactoryToolsView } from "./FactoryToolsView";
import { PunchLaserLogsView } from "./PunchLaserLogsView";
import { ToolHandoversView } from "./ToolHandoversView";
import { WindingToolsView } from "@/modules/equipment/components/WindingToolsView";

const NODE_ICON_MAP: Record<string, PhosphorIcon> = {
  "equipment-all": SquaresFour,
  "equipment-factory-machine": Factory,
  "equipment-factory-tools": Toolbox,
  "equipment-winding-tools": Spiral,
  "equipment-punch-laser-logs": Crosshair,
  "equipment-tool-handovers": ArrowsLeftRight,
};

interface EspBankPlaceholderPageProps {
  route: string;
}

function findPrimaryCategory(route: string): EspBankNode | undefined {
  return ESP_BANK_TREE.children.find(
    (primary) =>
      primary.route === route ||
      primary.children.some(
        (child) =>
          child.route === route ||
          child.children.some((grand) => grand.route === route)
      )
  );
}

function collectSidebarNodes(node: EspBankNode): EspBankNode[] {
  const list: EspBankNode[] = [];
  for (const child of node.children) {
    if (child.type !== "group_heading" && child.route) {
      list.push(child);
    }
    if (child.children.length > 0) {
      list.push(...collectSidebarNodes(child));
    }
  }
  return list;
}

export function EspBankPlaceholderPage({ route }: EspBankPlaceholderPageProps) {
  const t = useTranslations("EspBank");
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();

  const node = ESP_BANK_NODE_BY_ROUTE[route];
  const title = node ? t(`nodes.${node.titleKey}`) : route;

  const primaryCategory = useMemo(() => findPrimaryCategory(route), [route]);
  const [sidebarOpen, setSidebarOpen] = useModuleSidebarState(
    `esp-bank-${primaryCategory?.id ?? "default"}`,
    false
  );
  const sidebarItems = useMemo(
    () => (primaryCategory ? collectSidebarNodes(primaryCategory) : []),
    [primaryCategory]
  );

  const {
    activeKey: displayNavKey,
    isNavigating,
    handleLinkClick,
  } = useModuleRouteTransition<string>(node?.id ?? route);

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      <div className="flex flex-1 w-full relative">
        {sidebarItems.length > 0 && (
          <>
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
                  navKey={`esp-bank-${primaryCategory?.id ?? "default"}`}
                  activeKey={displayNavKey}
                  isOpen={sidebarOpen}
                >
                  <ModuleSidebarToggle
                    isOpen={sidebarOpen}
                    onToggle={() => setSidebarOpen((v) => !v)}
                  />
                  {sidebarItems.map((item, idx) => {
                    if (!item.route) return null;
                    const isActive = displayNavKey === item.id;
                    const label = t(`nodes.${item.titleKey}`);
                    const NavIcon =
                      NODE_ICON_MAP[item.id] ??
                      (item.titleKey === "all"
                        ? SquaresFour
                        : item.type === "tertiary"
                          ? FileText
                          : idx % 2 === 0
                            ? Cube
                            : FolderSimple);

                    const buttonElement = (
                      <Link
                        key={item.id}
                        href={item.route}
                        data-sidebar-active={isActive ? "true" : undefined}
                        onMouseEnter={() => {
                          if (item.route) router.prefetch(item.route);
                        }}
                        onFocus={() => {
                          if (item.route) router.prefetch(item.route);
                        }}
                        onClick={(e) =>
                          handleLinkClick(
                            e,
                            item.id,
                            () => {
                              if (item.route) router.push(item.route);
                            },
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
          </>
        )}

        <main
          className={cn(
            "flex-1 bg-transparent w-full relative z-10 px-4 sm:px-8 max-w-7xl mx-auto animate-in fade-in duration-150",
            route === "/esp-bank/equipment/winding-tools"
              ? "py-2 sm:py-2.5 flex flex-col min-h-0"
              : "py-4 sm:py-5"
          )}
        >
          <div
            className={
              route === "/esp-bank/equipment/winding-tools"
                ? "mb-1.5 shrink-0"
                : "mb-4"
            }
          >
            <EspBankBreadcrumbs route={route} />
          </div>

          {isNavigating ? (
            <ModuleContentSkeleton />
          ) : route === "/esp-bank/equipment/factory-machine" ? (
            <FactoryMachinesView titleOverride={title} />
          ) : route === "/esp-bank/equipment/factory-tools" ? (
            <FactoryToolsView titleOverride={title} />
          ) : route === "/esp-bank/equipment/punch-laser-logs" ? (
            <PunchLaserLogsView titleOverride={title} />
          ) : route === "/esp-bank/equipment/tool-handovers" ? (
            <ToolHandoversView titleOverride={title} />
          ) : route === "/esp-bank/equipment/winding-tools" ? (
            <WindingToolsView titleOverride={title} />
          ) : (
            <>
              <div className="border-b border-border/60 pb-4">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  {title}
                </h1>
              </div>
              <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center text-sm text-muted-foreground">
                {t("emptyState")}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
