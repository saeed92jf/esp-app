"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Archive,
  CheckSquare,
  FileCode2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  PencilRuler,
  Settings2,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { AppHeader } from "@/components/layout/app-header";
import {
  ModuleContentSkeleton,
  ModuleMobileSidebarTrigger,
  ModuleSidebarNav,
  ModuleSidebarToggle,
  getModuleSidebarItemClass,
  useModuleRouteTransition,
} from "@/components/layout/module-sidebar-toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { FormsProvider, useFormsContext } from "../context/FormsContext";
import { VALID_FORMS_TABS, type FormsTab } from "../types/forms.types";
import { ApprovalsView } from "./ApprovalsView";
import { ArchiveView } from "./ArchiveView";
import { FormDesignerView } from "./FormDesignerView";
import { FormLibraryView } from "./FormLibraryView";
import { FormsOverviewView } from "./FormsOverviewView";
import { FormsSettingsView } from "./FormsSettingsView";
import { PdfTemplatesView } from "./PdfTemplatesView";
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
  const locale = useLocale();
  const isFa = locale === "fa";
  const t = useTranslations("Forms");
  const pathname = usePathname();
  const router = useRouter();
  const { canDesignForms, isAdmin } = useFormsContext();

  const resolvedTab = useMemo(() => getTabFromPathname(pathname), [pathname]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { activeKey, isNavigating, handleLinkClick } = useModuleRouteTransition<FormsTab>(resolvedTab);
  const displayTab = activeKey || resolvedTab;

  const navItems = useMemo<
    Array<{ id: FormsTab; label: string; icon: React.ComponentType<{ className?: string }> }>
  >(() => {
    const base: Array<{ id: FormsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: "overview", label: t("nav.overview"), icon: LayoutDashboard },
      { id: "library", label: t("nav.library"), icon: FolderOpen },
      { id: "submissions", label: t("nav.submissions"), icon: FileText },
      { id: "approvals", label: t("nav.approvals"), icon: CheckSquare },
      { id: "archive", label: t("nav.archive"), icon: Archive },
    ];
    if (canDesignForms) {
      base.push(
        { id: "designer", label: t("nav.designer"), icon: PencilRuler },
        { id: "templates", label: t("nav.templates"), icon: FileCode2 }
      );
    }
    if (isAdmin) {
      base.push({ id: "settings", label: t("nav.settings"), icon: Settings2 });
    }
    return base;
  }, [t, canDesignForms, isAdmin]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [resolvedTab]);

  const handlePrefetch = useCallback(
    (tabId: FormsTab) => {
      try {
        router.prefetch(getTabHref(tabId));
      } catch {}
    },
    [router]
  );

  const renderNavLink = (
    item: { id: FormsTab; label: string; icon: React.ComponentType<{ className?: string }> },
    openState: boolean,
    onDone?: () => void
  ) => {
    const Icon = item.icon;
    const isActive = displayTab === item.id;
    const href = getTabHref(item.id);

    const linkEl = (
      <Link
        key={item.id}
        href={href}
        onMouseEnter={() => handlePrefetch(item.id)}
        onFocus={() => handlePrefetch(item.id)}
        onClick={(e) =>
          handleLinkClick(e, item.id, () => router.push(href), onDone)
        }
        className={getModuleSidebarItemClass(openState, isActive)}
      >
        <span className="flex items-center justify-center size-[40px] shrink-0">
          <Icon className="size-[18px]" />
        </span>
        {openState && <span className="text-xs font-medium truncate pe-3">{item.label}</span>}
      </Link>
    );

    if (openState) return linkEl;

    return (
      <Tooltip key={item.id}>
        <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
        <TooltipContent side={isFa ? "left" : "right"} className="text-xs font-medium">
          {item.label}
        </TooltipContent>
      </Tooltip>
    );
  };

  const renderContentView = () => {
    if (isNavigating) {
      return <ModuleContentSkeleton />;
    }
    switch (displayTab) {
      case "library":
        return <FormLibraryView />;
      case "submissions":
        return <SubmissionsView />;
      case "approvals":
        return <ApprovalsView />;
      case "archive":
        return <ArchiveView />;
      case "designer":
        return <FormDesignerView />;
      case "templates":
        return <PdfTemplatesView />;
      case "settings":
        return <FormsSettingsView />;
      case "overview":
      default:
        return <FormsOverviewView />;
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <AppHeader variant="panel" tag="ESP Forms" />

      <div className="relative flex flex-1 min-h-0">
        {/* Desktop Persistent Collapsible Sidebar */}
        <aside
          className={cn(
            "hidden md:flex flex-col shrink-0 border-e border-border/50 bg-background/40 transition-[width] duration-150 ease-out pt-3 pb-6 sticky top-[var(--header-height)] h-[calc(100dvh-var(--header-height))] overflow-y-auto no-scrollbar",
            sidebarOpen ? "w-56" : "w-[64px]"
          )}
        >
          <div className="px-[5px] sm:px-[11px] mb-2">
            <ModuleSidebarToggle isOpen={sidebarOpen} onToggle={() => setSidebarOpen((o) => !o)} />
          </div>

          <ModuleSidebarNav navKey="forms-nav" activeKey={displayTab} isOpen={sidebarOpen}>
            {navItems.map((item) => renderNavLink(item, sidebarOpen))}
          </ModuleSidebarNav>
        </aside>

        {/* Mobile Floating Drawer Trigger + Slide-over Sidebar */}
        <ModuleMobileSidebarTrigger isOpen={mobileMenuOpen} onOpen={() => setMobileMenuOpen(true)} />

        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-40 flex">
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-50 w-64 max-w-[82vw] bg-background h-full border-e border-border pt-[calc(var(--header-height)+12px)] pb-6 overflow-y-auto">
              <div className="px-3 mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold">{t("moduleTitle")}</span>
                <ModuleSidebarToggle isOpen={true} onToggle={() => setMobileMenuOpen(false)} />
              </div>
              <ModuleSidebarNav navKey="forms-mobile-nav" activeKey={displayTab} isOpen={true}>
                {navItems.map((item) => renderNavLink(item, true, () => setMobileMenuOpen(false)))}
              </ModuleSidebarNav>
            </div>
          </div>
        )}

        {/* Active Route Content Area — Pure Opacity Fade (Rule F) */}
        <main
          key={displayTab}
          className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 animate-in fade-in duration-150"
        >
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Content Heading at Top of Body (Rule 5) */}
            <header className="space-y-1 border-b border-border/50 pb-4">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {t(`nav.${displayTab}` as Parameters<typeof t>[0])}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {t(`navDesc.${displayTab}` as Parameters<typeof t>[0])}
              </p>
            </header>

            {renderContentView()}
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
