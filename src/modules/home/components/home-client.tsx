"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { motion, type Variants } from "motion/react";
import {
  Bank,
  BookOpenText,
  Gavel,
  Kanban,
  ListChecks,
} from "@phosphor-icons/react";
import { Logo } from "@/components/brand/logo";
import { SiteSearch } from "@/components/features/search/site-search";
import { HomeFixedCards, type FixedHomeCardItem } from "@/components/home/HomeFixedCards";
import { GuestWelcomeView } from "@/components/home/GuestWelcomeView";
import { HomeSidebar } from "@/modules/home/components/home-sidebar";
import { useHomeSidebar } from "@/modules/home/hooks/use-home-sidebar";
import { useAuth } from "@/modules/auth/hooks/use-auth";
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

export function HomeClient() {
  const t = useTranslations("Home");
  const tCommon = useTranslations("Common");
  const tAuth = useTranslations("Auth");

  const { user } = useAuth();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("esp-auth-token");
      return Boolean(token && user);
    }
    return false;
  });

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

  const [, setIsSearchOpen] = useState(false);

  useEffect(() => {
    syncNavigationModulesToDb();
  }, []);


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
                      />
                    </motion.div>

                    {/* 5 Fixed Centered Executive Cards under Search (Distinct from Quick Access) */}
                    <HomeFixedCards
                      variants={fadeUp}
                      cards={[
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
                          href: "/tenders",
                          titleEn: "ESP Tender",
                          titleFa: "مناقصات",
                          subtitleEn: "Proposals",
                          subtitleFa: "پیگیری",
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
                      ] satisfies FixedHomeCardItem[]}
                    />
                  </div>
                </motion.div>
              </div>
            </div>
          ) : (
            /* ======================================================== */
            /* 2. GUEST / UNAUTHENTICATED STATIC SUPPORT & AUTH VIEW    */
            /* ======================================================== */
            <div className="relative w-full flex-1 flex flex-col h-full min-h-0 items-center justify-center overflow-y-auto custom-scrollbar px-2 sm:px-4 py-6">
              <GuestWelcomeView
                loginHref="/login"
                registerHref="/register"
                supportEmail="ESP.Technical.Support@euroslotpars.com"
                loginLabel={tCommon("login")}
                registerLabel={tAuth("createAccount")}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
