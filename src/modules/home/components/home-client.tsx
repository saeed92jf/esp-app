"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence, type Variants } from "motion/react";
import { BookOpenText as BookA, Database, Headphones, Lightbulb, SignIn as LogIn, UserPlus } from "@phosphor-icons/react";
import {
  Bank,
  BookOpenText,
  Gavel,
  Kanban,
  ListChecks,
  SquaresFour,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { SiteSearch } from "@/components/features/search/site-search";
import { QuickAccessSection } from "@/components/features/quick-access";
import { FeaturedModulesCard } from "@/modules/home/components/featured-modules-card";
import { HomeSidebar } from "@/modules/home/components/home-sidebar";
import { useHomeSidebar } from "@/modules/home/hooks/use-home-sidebar";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { EngineeringDictionary } from "@/modules/home/components/engineering-dictionary";
import { DidYouKnowSection } from "@/modules/home/components/did-you-know-section";
import { SupportSection } from "@/modules/home/components/support-section";
import { MultiButton, MultiButtonGroup } from "@/components/ui/multi-button";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Link, useRouter } from "@/i18n/navigation";
import { SearchDbManagerDialog } from "@/modules/search/components/SearchDbManagerDialog";
import { syncNavigationModulesToDb } from "@/modules/search/services/search.service";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: "easeOut" } },
};

const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

type GuestTab = "dictionary" | "insights" | "featured" | "support";

export function HomeClient() {
  const t = useTranslations("Home");
  const tCommon = useTranslations("Common");
  const tAuth = useTranslations("Auth");
  const locale = useLocale();
  const isRtl = locale === "fa";

  const { user } = useAuth();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("esp-auth-token");
      return Boolean(token && user);
    }
    return false;
  });

  const router = useRouter();

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("esp-auth-token") : null;
    const authed = Boolean(token && user);
    setIsAuthenticated(authed);
  }, [user]);

  const { isOpen, close } = useHomeSidebar();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchDbOpen, setIsSearchDbOpen] = useState(false);
  const [isQuickAccessEditing, setIsQuickAccessEditing] = useState(false);
  const isAdminUser = user?.role === "admin" || user?.role === "superadmin";

  useEffect(() => {
    syncNavigationModulesToDb();
  }, []);

  const [activeGuestTab, setActiveGuestTab] = useState<GuestTab>("insights");
  const guestScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    guestScrollRef.current?.scrollTo({ top: 0, behavior: "instant" });
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [activeGuestTab]);

  const guestTabs = useMemo(() => [
    {
      id: "insights" as const,
      label: t("guestTabs.insights"),
      ariaLabel: t("guestTabs.insightsDesc"),
      icon: Lightbulb,
      onClick: () => setActiveGuestTab("insights"),
    },
    {
      id: "dictionary" as const,
      label: t("guestTabs.dictionary"),
      ariaLabel: t("guestTabs.dictionaryDesc"),
      icon: BookA,
      onClick: () => setActiveGuestTab("dictionary"),
    },
    {
      id: "featured" as const,
      label: t("guestTabs.featured"),
      ariaLabel: t("guestTabs.featuredDesc"),
      icon: SquaresFour,
      onClick: () => setActiveGuestTab("featured"),
    },
    {
      id: "support" as const,
      label: t("guestTabs.support"),
      ariaLabel: t("guestTabs.supportDesc"),
      icon: Headphones,
      onClick: () => setActiveGuestTab("support"),
    },
  ], [t]);


  return (
    <div className="relative w-full flex-1 flex flex-col min-h-[var(--home-height)] h-[var(--home-height)] select-none overflow-hidden">
      {/* Docked Inline Home Sidebar */}
      <HomeSidebar />

      <div className="relative flex w-full flex-1 h-full min-h-0">
        {/* Animated Spacer pushing the content aside on desktop ONLY */}
        <motion.div
          initial={false}
          animate={{
            width: isOpen && !isMobile ? 340 : 0,
          }}
          transition={{
            duration: 0.185,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="shrink-0 overflow-hidden pointer-events-none hidden sm:block"
          aria-hidden="true"
        />

        {/* Center content container */}
        <div className="flex-1 min-w-0 relative flex flex-col self-stretch min-h-0">
          {/* Backdrop click catcher when sidebar is open on desktop */}
          {isOpen && !isMobile && (
            <div
              onClick={close}
              className="absolute inset-0 z-50 cursor-pointer"
              aria-label="Close menu"
            />
          )}

          {isAuthenticated ? (
            /* ======================================================== */
            /* 1. AUTHENTICATED USER VIEW (HERO + SEARCH + QUICK ACCESS) */
            /* ======================================================== */
            <div className="relative w-full flex-1 h-full min-h-0 flex flex-col items-center justify-center p-3 sm:p-6 overflow-y-auto custom-scrollbar">
              <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center my-auto">
                <motion.div
                  initial="hidden"
                  animate="show"
                  variants={staggerContainer}
                  className="w-full flex flex-col items-center justify-center"
                >
                  <div className="w-full max-w-2xl flex flex-col items-center">
                    {/* Google-Inspired Logo */}
                    <motion.div variants={fadeUp} className="mb-4 sm:mb-5 flex justify-center w-full">
                      <Logo
                        className="text-xl sm:text-2xl md:text-3xl lg:text-[34px]"
                        subtitleClassName="text-[0.32em] sm:text-[0.36em] font-semibold"
                      />
                    </motion.div>

                    {/* Google Search Bar */}
                    <motion.div variants={fadeUp} className="w-full">
                      <SiteSearch
                        className="w-full"
                        placeholder={t("hero.searchPlaceholder")}
                        onOpenChange={setIsSearchOpen}
                        showAiModeButton={false}
                        endAdornment={
                          isAdminUser ? (
                            <TooltipProvider delayDuration={150}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setIsSearchDbOpen(true);
                                    }}
                                    aria-label={isRtl ? "دیتابیس سرچ" : "Search DB"}
                                    className="size-8.5 sm:size-9 rounded-full shrink-0 bg-gradient-to-br from-primary/15 via-sky-500/10 to-indigo-500/15 hover:from-primary/25 hover:via-sky-500/20 hover:to-indigo-500/25 dark:from-primary/25 dark:via-sky-400/15 dark:to-indigo-400/25 dark:hover:from-primary/35 dark:hover:via-sky-400/25 dark:hover:to-indigo-400/35 text-primary border border-primary/20 hover:border-primary/40 dark:border-primary/30 dark:hover:border-primary/50 shadow-xs hover:shadow-sm transition-all duration-150 active:scale-95 cursor-pointer"
                                  >
                                    <Database className="size-4 sm:size-[17px] stroke-[2]" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="text-xs font-medium">
                                  {isRtl ? "دیتابیس سرچ" : "Search DB"}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ) : undefined
                        }
                      />
                    </motion.div>

                    {/* 5 Fixed Centered Executive Cards under Search (Distinct from Quick Access) */}
                    <motion.div
                      variants={fadeUp}
                      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5 w-full max-w-[820px] mx-auto mt-5 sm:mt-6"
                    >
                      {[
                        {
                          id: "my-task",
                          href: "/tasks",
                          titleEn: "My Tasks",
                          titleFa: "وظایف من",
                          subtitleEn: "Inbox",
                          subtitleFa: "کارتابل",
                          icon: ListChecks,
                        },
                        {
                          id: "esp-bank",
                          href: "/esp-bank",
                          titleEn: "ESP Bank",
                          titleFa: "بانک اطلاعات",
                          subtitleEn: "Data Bank",
                          subtitleFa: "دسته‌بندی‌ها",
                          icon: Bank,
                        },
                        {
                          id: "esp-tender",
                          href: "/customers",
                          titleEn: "ESP Tender",
                          titleFa: "مناقصات",
                          subtitleEn: "Clients",
                          subtitleFa: "کارفرمایان",
                          icon: Gavel,
                        },
                        {
                          id: "esp-project",
                          href: "/projects",
                          titleEn: "ESP Projects",
                          titleFa: "پروژه‌ها",
                          subtitleEn: "Workspace",
                          subtitleFa: "مدیریت",
                          icon: Kanban,
                        },
                        {
                          id: "guidelines",
                          href: "/guidelines",
                          titleEn: "Guidelines",
                          titleFa: "دستورالعمل‌ها",
                          subtitleEn: "Standards",
                          subtitleFa: "استانداردها",
                          icon: BookOpenText,
                        },
                      ].map((card) => {
                        const CardIcon = card.icon;
                        return (
                          <Link
                            key={card.id}
                            href={card.href}
                            className="relative flex flex-col items-center justify-center text-center gap-2 rounded-2xl border border-border/65 bg-card/85 dark:bg-card/70 hover:bg-accent/80 dark:hover:bg-accent/60 backdrop-blur-md px-3.5 py-4 transition-colors duration-150 overflow-hidden active:scale-[0.98] last:col-span-2 sm:last:col-span-1"
                          >
                            <CardIcon
                              className="size-7 sm:size-8 shrink-0 text-slate-500 dark:text-slate-400"
                              weight="duotone"
                            />
                            <div className="min-w-0 w-full space-y-0.5">
                              <div className="text-[13px] sm:text-sm font-medium tracking-tight text-foreground truncate">
                                {isRtl ? card.titleFa : card.titleEn}
                              </div>
                              <div className="text-[11px] font-normal text-muted-foreground truncate">
                                {isRtl ? card.subtitleFa : card.subtitleEn}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </motion.div>
                  </div>

                  {isAdminUser && (
                    <SearchDbManagerDialog
                      open={isSearchDbOpen}
                      onOpenChange={setIsSearchDbOpen}
                    />
                  )}

                  {/* Quick Access Shortcuts - Spaced harmoniously relative to search and tags */}
                  <motion.div variants={fadeUp} className="mt-6 sm:mt-7 w-full">
                    <QuickAccessSection onEditModeChange={setIsQuickAccessEditing} />
                  </motion.div>
                </motion.div>
              </div>
            </div>
          ) : (
            /* ======================================================== */
            /* 2. GUEST / UNAUTHENTICATED SHOWCASE (4 TABS)             */
            /* ======================================================== */
            <div className="relative w-full flex-1 flex flex-col h-full min-h-0 justify-between overflow-hidden">
              {/* Tab Content Display Area: Vertically Centered Parent Container */}
              <div
                ref={guestScrollRef}
                className="flex-1 w-full relative flex flex-col items-center justify-center min-h-0 overflow-y-auto custom-scrollbar px-2 sm:px-4 py-2"
              >
                <div className="w-full max-w-5xl mx-auto flex flex-col items-center justify-center my-auto">
                  <AnimatePresence mode="wait">
                    {/* TAB 1: DICTIONARY (Specialized Engineering Dictionary & Daily Tips) */}
                    {activeGuestTab === "dictionary" && (
                      <motion.div
                        key="dictionary"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="w-full flex flex-col items-center justify-center"
                      >
                        <EngineeringDictionary className="w-full justify-center" />
                      </motion.div>
                    )}

                    {/* TAB 2: INSIGHTS (Scientific & Engineering Did You Know Cards) */}
                    {activeGuestTab === "insights" && (
                      <motion.div
                        key="insights"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="w-full flex flex-col items-center justify-center"
                      >
                        <DidYouKnowSection className="w-full justify-center" />
                      </motion.div>
                    )}

                    {/* TAB 3: FEATURED (Showcase of latest and most important modules) */}
                    {activeGuestTab === "featured" && (
                      <motion.div
                        key="featured"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="w-full flex flex-col items-center justify-center"
                      >
                        <FeaturedModulesCard className="w-full justify-center" />
                      </motion.div>
                    )}

                    {/* TAB 4: SUPPORT (Direct Support Contact & Overview) */}
                    {activeGuestTab === "support" && (
                      <motion.div
                        key="support"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="w-full flex flex-col items-center justify-center"
                      >
                        <SupportSection className="w-full justify-center" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Bottom Navigation Dock & Action Bar (Cleanly Placed BELOW Content, No Top Border, Transparent Background) */}
              <div className="shrink-0 w-full bg-transparent py-2 sm:py-2.5 px-3 sm:px-6 z-30">
                <div className="w-full max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4">
                  {/* Left/Start: Welcome Navigation Tabs */}
                  <div className="flex items-center justify-center shrink-0">
                    <MultiButtonGroup>
                      <MultiButton
                        items={guestTabs}
                        selectedId={activeGuestTab}
                        onSelect={(val) => setActiveGuestTab(val as GuestTab)}
                        size="md"
                        className="shadow-none border border-border/60 bg-muted/40"
                      />
                    </MultiButtonGroup>
                  </div>

                  {/* Right/End: Flat, Shadowless Auth Buttons Without Primary or Blue Colors */}
                  <div className="flex items-center justify-center gap-2 shrink-0 w-full sm:w-auto">
                    {/* Login Link */}
                    <Link
                      href="/login"
                      className="flex-1 sm:flex-none inline-flex h-9 items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-muted/60 hover:bg-muted text-foreground px-3.5 sm:px-4 text-xs font-medium border border-border/60 shadow-none transition-colors active:scale-95"
                    >
                      <LogIn className="size-3.5 text-muted-foreground" />
                      <span>{tCommon("login")}</span>
                    </Link>

                    {/* Create Account Link (Neutral Monochromatic Flat) */}
                    <Link
                      href="/register"
                      className="flex-1 sm:flex-none inline-flex h-9 items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-foreground text-background hover:bg-foreground/90 px-3.5 sm:px-4 text-xs font-semibold border border-transparent shadow-none transition-colors active:scale-95"
                    >
                      <UserPlus className="size-3.5" />
                      <span>{tAuth("createAccount")}</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
