// src/modules/projects/components/projects-shell.tsx
"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocale } from "next-intl";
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { PROJECTS_SIDE_NAV_ITEMS, type ProjectNavKey } from "../config/projects-nav";

interface ProjectsShellContextValue {
  isInShell: boolean;
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  projectDetailOpen: boolean;
  setProjectDetailOpen: (open: boolean) => void;
  clearProjectDetailSeq: number;
  queryTabOverride: ProjectNavKey | null;
  setQueryTabOverride: (tab: ProjectNavKey | null) => void;
}

const ProjectsShellContext = createContext<ProjectsShellContextValue>({
  isInShell: false,
  sidebarOpen: false,
  setSidebarOpen: () => {},
  projectDetailOpen: false,
  setProjectDetailOpen: () => {},
  clearProjectDetailSeq: 0,
  queryTabOverride: null,
  setQueryTabOverride: () => {},
});

export function useProjectsShell() {
  return useContext(ProjectsShellContext);
}

/**
 * Persistent application shell for all ESP Projects routes (/projects, /projects/all-projects,
 * /projects/letters, /projects/new). Excludes /projects/gallery and /projects/[id]/gallery
 * which use ESP Gallery's dedicated shell.
 */
export function ProjectsShell({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const pathname = usePathname();
  const router = useRouter();

  const isGalleryRoute =
    pathname === "/projects/gallery" ||
    pathname.startsWith("/projects/gallery/") ||
    /^\/projects\/[^/]+\/gallery(?:\/|$)/.test(pathname);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projectDetailOpen, setProjectDetailOpen] = useState(false);
  const [clearProjectDetailSeq, setClearProjectDetailSeq] = useState(0);
  const [queryTabOverride, setQueryTabOverride] = useState<ProjectNavKey | null>(null);

  const routeTab: ProjectNavKey =
    pathname.startsWith("/projects/all-projects") ||
    pathname.startsWith("/projects/experience")
      ? "all"
      : pathname.startsWith("/projects/letters")
        ? "letters"
        : pathname.startsWith("/projects/new")
          ? "create"
          : queryTabOverride ?? "roadmap";

  const resolvedActiveKey: ProjectNavKey | null = projectDetailOpen ? null : routeTab;

  const {
    activeKey: displayTab,
    isNavigating,
    handleLinkClick,
  } = useModuleRouteTransition<ProjectNavKey>(resolvedActiveKey);

  // Delay content skeleton slightly so prefetched instant switches don't flash skeleton boxes
  const [showNavSkeleton, setShowNavSkeleton] = useState(false);
  useEffect(() => {
    if (!isNavigating) {
      setShowNavSkeleton(false);
      return;
    }
    const timer = setTimeout(() => setShowNavSkeleton(true), 120);
    return () => clearTimeout(timer);
  }, [isNavigating]);

  // Reset route-specific overrides whenever active pathname changes
  const prevPathnameRef = useRef(pathname);
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      setProjectDetailOpen(false);
      setQueryTabOverride(null);
      if (typeof window !== "undefined" && window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }
    }
  }, [pathname]);

  // Prefetch sibling project routes once cleanly after mount
  const prefetchedRef = useRef<Set<string>>(new Set());
  const prefetchOnce = useCallback(
    (href: string) => {
      if (prefetchedRef.current.has(href)) return;
      prefetchedRef.current.add(href);
      router.prefetch(href);
    },
    [router]
  );

  useEffect(() => {
    if (isGalleryRoute) return;
    const timer = setTimeout(() => {
      for (const item of PROJECTS_SIDE_NAV_ITEMS) {
        if (item.href !== pathname) {
          prefetchOnce(item.href);
        }
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [isGalleryRoute, pathname, prefetchOnce]);

  if (isGalleryRoute) {
    return <>{children}</>;
  }

  return (
    <ProjectsShellContext.Provider
      value={{
        isInShell: true,
        sidebarOpen,
        setSidebarOpen,
        projectDetailOpen,
        setProjectDetailOpen,
        clearProjectDetailSeq,
        queryTabOverride,
        setQueryTabOverride,
      }}
    >
      <div className="flex flex-col flex-1 min-h-0 bg-panel dark:bg-background font-sans w-full relative">
        <AppHeader
          tag="ESP Projects"
          onToggleMenu={() => setSidebarOpen((prev) => !prev)}
          isMenuOpen={sidebarOpen}
          logoHref="/"
        />

        <div className="flex flex-1 min-h-0 w-full relative">
          <ModuleMobileSidebarTrigger isOpen={sidebarOpen} onOpen={() => setSidebarOpen(true)} />
          {sidebarOpen && (
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-xs z-20 md:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
          )}

          <aside
            className={cn(
              "flex flex-col shrink-0 sticky top-[var(--header-height)] self-start max-h-[calc(100dvh-var(--header-height)-var(--footer-height))] bg-panel/95 max-md:backdrop-blur-xl md:bg-transparent z-30 transition-[width,transform,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-y-auto overflow-x-hidden border-none py-6",
              "absolute md:sticky start-0 top-0 md:top-[var(--header-height)]",
              sidebarOpen
                ? "w-64 translate-x-0 opacity-100 shadow-xl md:shadow-none"
                : "max-md:-translate-x-full max-md:rtl:translate-x-full max-md:opacity-0 max-md:pointer-events-none md:translate-x-0 md:rtl:translate-x-0 md:opacity-100 md:pointer-events-auto w-[52px] sm:w-[64px]"
            )}
          >
            <TooltipProvider>
              <ModuleSidebarNav
                navKey="projects"
                activeKey={displayTab}
                isOpen={sidebarOpen}
              >
                <ModuleSidebarToggle
                  isOpen={sidebarOpen}
                  onToggle={() => setSidebarOpen((v) => !v)}
                />
                {PROJECTS_SIDE_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = displayTab === item.id;
                  const label = isRtl ? item.labelFa : item.labelEn;

                  const linkEl = (
                    <Link
                      key={item.id}
                      href={item.href}
                      scroll={false}
                      prefetch={false}
                      data-sidebar-active={isActive ? "true" : undefined}
                      onMouseEnter={() => prefetchOnce(item.href)}
                      onFocus={() => prefetchOnce(item.href)}
                      onClick={(e) => {
                        if (item.id === "roadmap" && pathname === "/projects" && projectDetailOpen) {
                          e.preventDefault();
                          setProjectDetailOpen(false);
                          setClearProjectDetailSeq((n) => n + 1);
                          if (typeof window !== "undefined" && window.innerWidth < 768) {
                            setSidebarOpen(false);
                          }
                          return;
                        }
                        handleLinkClick(
                          e,
                          item.id,
                          () => router.push(item.href, { scroll: false }),
                          () => {
                            setProjectDetailOpen(false);
                            setClearProjectDetailSeq((n) => n + 1);
                            if (typeof window !== "undefined" && window.innerWidth < 768) {
                              setSidebarOpen(false);
                            }
                          }
                        );
                      }}
                      className={getModuleSidebarItemClass(sidebarOpen, isActive)}
                      aria-label={label}
                    >
                      <div className="size-[42px] shrink-0 flex items-center justify-center">
                        <Icon
                          className={cn(
                            "size-5 shrink-0 transition-colors duration-150",
                            isActive ? "text-white" : "text-foreground/60 group-hover:text-foreground"
                          )}
                        />
                      </div>

                      <span
                        className={cn(
                          "inline-block text-sm whitespace-nowrap truncate overflow-hidden transition-[max-width,opacity,padding] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] select-none",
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
                        <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                        <TooltipContent side={isRtl ? "left" : "right"} className="text-xs font-medium">
                          {label}
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  return linkEl;
                })}
              </ModuleSidebarNav>
            </TooltipProvider>
          </aside>

          <main className="flex-1 min-w-0 min-h-[calc(100dvh-var(--header-height)-var(--footer-height))] w-full relative z-10 flex flex-col">
            {showNavSkeleton ? (
              <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 flex-1">
                <ModuleContentSkeleton />
              </div>
            ) : (
              children
            )}
          </main>
        </div>
      </div>
    </ProjectsShellContext.Provider>
  );
}
