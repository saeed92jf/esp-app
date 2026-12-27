"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Archive, CheckSquare, FileText, FolderOpen, SquaresFour as LayoutDashboard, Sliders as Settings2 } from "@phosphor-icons/react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { AppHeader } from "@/components/layout/app-header";
import {
  ModuleContentSkeleton,
  ModuleSidebar,
  type ModuleSidebarItem,
  useModuleRouteTransition,
} from "@/components/layout/module-sidebar-toggle";
import { FormsProvider, useFormsContext } from "../context/FormsContext";
import { VALID_FORMS_TABS, type FormsTab } from "../types/forms.types";
import { ApprovalsView } from "./ApprovalsView";
import { ArchiveView } from "./ArchiveView";
import { FormLibraryView } from "./FormLibraryView";
import { FormsOverviewView } from "./FormsOverviewView";
import { FormsSettingsView } from "./FormsSettingsView";
import { SubmissionsView } from "./SubmissionsView";

function getTabFromPathname(pathname: string): FormsTab {
  const cleaned = pathname.replace(/^\/(fa|en)(?=\/|$)/, "").replace(/\/+$/, "");
  if (cleaned === "/forms" || cleaned === "") return "overview";
  const seg = cleaned.replace(/^\/forms\/?/, "").split("/")[0] as FormsTab;
  return VALID_FORMS_TABS.includes(seg) ? seg : "overview";
}

function getTabHref(tab: FormsTab): string {
  return tab === "overview" ? "/forms" : `/forms/${tab}`;
}

function FormsModuleShellInner() {
  const t = useTranslations("Forms");
  const pathname = usePathname();
  const router = useRouter();
  const { isAdmin } = useFormsContext();

  const resolvedTab = useMemo(() => getTabFromPathname(pathname), [pathname]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { activeKey, isNavigating, navigate } = useModuleRouteTransition<FormsTab>(resolvedTab);
  const displayTab = activeKey || resolvedTab;

  const navItems = useMemo<ModuleSidebarItem<FormsTab>[]>(() => {
    const base: ModuleSidebarItem<FormsTab>[] = [
      { id: "overview", label: t("nav.overview"), href: getTabHref("overview"), icon: LayoutDashboard },
      { id: "library", label: t("nav.library"), href: getTabHref("library"), icon: FolderOpen },
      { id: "submissions", label: t("nav.submissions"), href: getTabHref("submissions"), icon: FileText },
      { id: "approvals", label: t("nav.approvals"), href: getTabHref("approvals"), icon: CheckSquare },
      { id: "archive", label: t("nav.archive"), href: getTabHref("archive"), icon: Archive },
    ];
    if (isAdmin) {
      base.push({ id: "settings", label: t("nav.settings"), href: getTabHref("settings"), icon: Settings2 });
    }
    return base;
  }, [t, isAdmin]);

  const activeNavItem = useMemo(
    () => navItems.find((item) => item.id === displayTab) || navItems[0],
    [navItems, displayTab]
  );
  const ActiveIcon = activeNavItem.icon;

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
  }, [navItems, router]);

  const prevPathRef = useRef(pathname);
  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      if (typeof window !== "undefined" && window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }
    }
  }, [pathname]);

  const handleSelectItem = (item: ModuleSidebarItem<FormsTab>) => {
    navigate(item.id, () => router.push(item.href));
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const renderActiveView = () => {
    switch (resolvedTab) {
      case "library":
        return <FormLibraryView />;
      case "submissions":
        return <SubmissionsView />;
      case "approvals":
        return <ApprovalsView />;
      case "archive":
        return <ArchiveView />;
      case "settings":
        return <FormsSettingsView />;
      case "overview":
      default:
        return <FormsOverviewView />;
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      {/* Top Unified Header (No subTag) */}
      <AppHeader
        tag="ESP Forms"
        onToggleMenu={() => setSidebarOpen((v) => !v)}
        isMenuOpen={sidebarOpen}
        logoHref="/"
      />

      <div className="flex flex-1 w-full relative">
        <ModuleSidebar<FormsTab>
          navKey="forms"
          activeKey={displayTab}
          items={navItems}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onOpenSidebar={() => setSidebarOpen(true)}
          onCloseSidebar={() => setSidebarOpen(false)}
          onSelectItem={handleSelectItem}
          onPrefetchItem={(item) => router.prefetch(item.href)}
        />

        {/* Main Content Container (Persistent, Jump-Free Pure Fade Transition) */}
        <main className="flex-1 min-w-0 p-2.5 sm:p-3.5 lg:p-4 animate-in fade-in duration-150">
          <div className="max-w-[1680px] w-full mx-auto space-y-2.5">
            {isNavigating ? (
              <ModuleContentSkeleton />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-border/40">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="size-7 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <ActiveIcon className="size-3.5" />
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0 min-w-0">
                      <h1 className="text-sm sm:text-base font-bold tracking-tight text-foreground truncate">
                        {activeNavItem.label}
                      </h1>
                      <p className="text-[11px] text-muted-foreground truncate hidden sm:block">
                        {t(`navDesc.${displayTab}` as Parameters<typeof t>[0])}
                      </p>
                    </div>
                  </div>
                </div>

                {renderActiveView()}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export function FormsModuleShell() {
  return (
    <FormsProvider>
      <FormsModuleShellInner />
    </FormsProvider>
  );
}
