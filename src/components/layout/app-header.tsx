"use client";

import * as React from "react";
import { useTranslations, useLocale } from "next-intl";
import { CaretRight as ChevronRight } from "@phosphor-icons/react";
import { Link, usePathname } from "@/i18n/navigation";
import { AnimatedHamburger } from "@/components/ui/animated-hamburger";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { SideMenu } from "@/components/layout/side-menu";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LocaleSwitcher } from "@/components/ui/locale-switcher";
import { HelpPopover } from "@/components/layout/help-popover";
import { AppsPopover } from "@/components/layout/apps-popover";
import { GlobalSearchTrigger } from "@/components/search";
import { NotificationsPopover } from "@/modules/dashboard/components/notifications/notifications-popover";
import { DashboardAvatar } from "@/modules/dashboard/components/dashboard-avatar";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import {
  HEADER_ICON_BUTTON_CLASS,
  HEADER_ICON_CLASS,
  isPanelBackgroundRoute,
} from "@/lib/constants";

export interface AppHeaderProps {
  /** Optional background variant: 'panel' for non-white pages, 'default' for standard white. Auto-detected from route if omitted. */
  variant?: "default" | "panel";
  /** Optional page tag / badge displayed in front of the logo in a simple font (e.g. "dashboard", "admin panel", "account") */
  tag?: React.ReactNode;
  /** Optional secondary sub-tag displayed after tag with a breadcrumb arrow (e.g. "overview") */
  subTag?: React.ReactNode;
  /** Custom click handler for toggling the page's side menu */
  onToggleMenu?: () => void;
  /** Whether the side menu is currently open */
  isMenuOpen?: boolean;
  /** Whether to show the side menu button on the left (default: true) */
  showMenuButton?: boolean;
  /** Custom menu trigger component (e.g. <SideMenu /> on Home) */
  menuTrigger?: React.ReactNode;
  /** Custom link URL for the brand logo (default: "/") */
  logoHref?: string;
  /** Whether to display abbreviated brand logo (ESP CORE instead of EUROSLOT PARS CORE) */
  logoShort?: boolean;
  /** Custom actions on the right side. Defaults to ThemeToggle, LocaleSwitcher, Help, Apps, Avatar */
  rightActions?: React.ReactNode;
  /** Children rendered between left group and right controls */
  children?: React.ReactNode;
  /** Position style of the header: 'sticky' | 'absolute' | 'fixed' (default: 'sticky') */
  position?: 'sticky' | 'absolute' | 'fixed';
  /** Extra container className */
  className?: string;
  /** Whether to show notifications popover when logged in (default: true) */
  showNotifications?: boolean;
}

const HEADER_TAG_PERSIAN_MAP: Record<string, string> = {
  "dashboard": "داشبورد",
  "esp dashboard": "داشبورد",
  "warehouse": "انبار",
  "esp warehouse": "انبار",
  "asset": "اموال و دارایی‌ها",
  "assets": "اموال و دارایی‌ها",
  "espasset": "اموال و دارایی‌ها",
  "esp asset": "اموال و دارایی‌ها",
  "esp assets": "اموال و دارایی‌ها",
  "projects": "پروژه‌ها",
  "esp projects": "پروژه‌ها",
  "gallery": "گالری پروژه‌ها",
  "esp gallery": "گالری پروژه‌ها",
  "esp experience": "همه پروژه‌ها",
  "experience": "همه پروژه‌ها",
  "esp all projects": "همه پروژه‌ها",
  "all projects": "همه پروژه‌ها",
  "recent projects": "پروژه‌های اخیر",
  "tasks": "وظایف",
  "esp tasks": "وظایف",
  "admin": "مدیریت سیستم",
  "esp admin": "مدیریت سیستم",
  "directory": "پرسنل",
  "esp directory": "پرسنل",
  "personnel": "پرسنل",
  "esp personnel": "پرسنل",
  "dictionary": "واژه‌نامه تخصصی",
  "esp dictionary": "واژه‌نامه تخصصی",
  "insights": "نکات و دانستنی‌ها",
  "didyouknow": "نکات و دانستنی‌ها",
  "esp insights": "نکات و دانستنی‌ها",
  "customers": "مشتریان و واحدها",
  "esp customers": "مشتریان و واحدها",
  "esp atlas": "اطلس",
  "clients": "کلاینت‌ها",
  "esp clients": "کلاینت‌ها",
  "holdings": "هولدینگ‌ها",
  "esp holdings": "هولدینگ‌ها",
  "licensors": "لایسنسورها",
  "esp licensors": "لایسنسورها",
  "phonebook": "دفترچه تلفن",
  "esp phonebook": "دفترچه تلفن",
  "community": "جامعه و گفتگو",
  "esp community": "جامعه و گفتگو",
  "coding": "سیستم کدینگ",
  "esp coding": "سیستم کدینگ",
  "material": "مهندسی متریال",
  "esp material": "مهندسی متریال",
  "flow": "فلوچارت فرآیندها",
  "esp flow": "فلوچارت فرآیندها",
  "profile": "پروفایل",
  "esp profile": "پروفایل",
  "docs": "مستندات",
  "esp docs": "مستندات",
  "support": "پشتیبانی و خطا",
  "esp support": "پشتیبانی و خطا",
  "bug reports": "گزارش خطا",
  "bugreports": "گزارش خطا",
  "esp bug reports": "گزارش خطا",
  "sitemap": "نقشه سایت",
  "esp sitemap": "نقشه سایت",
  "account": "حساب کاربری",
  "esp account": "حساب کاربری",
  "settings": "تنظیمات",
  "esp settings": "تنظیمات",
  "pending": "در انتظار تایید",
  "approval": "در انتظار تایید",
  "esp approval": "در انتظار تایید",
  "datasheet": "دیتاشیت هوشمند",
  "esp datasheet": "دیتاشیت هوشمند",
  "datasheet ai": "دیتاشیت هوشمند",
  "esp datasheet ai": "دیتاشیت هوشمند",
  "search": "جستجو",
  "esp search": "جستجو",
  "factory": "کارخانه",
  "esp factory": "کارخانه",
  "atlas": "اطلس",
  "forms": "فرم‌های سازمانی",
  "esp forms": "فرم‌های سازمانی",
  "espforms": "فرم‌های سازمانی",
  "organizational forms": "فرم‌های سازمانی",
};

/**
 * Unified Base Header for all application pages (Home, Dashboard, Profile, Admin, etc.)
 */
export function AppHeader({
  variant,
  tag,
  subTag,
  onToggleMenu,
  isMenuOpen,
  showMenuButton = true,
  menuTrigger,
  logoHref = "/",
  logoShort = true,
  rightActions,
  children,
  position = 'sticky',
  className,
  showNotifications = true,
}: AppHeaderProps) {
  const { user } = useAuth();
  const tHeader = useTranslations("Header");
  const locale = useLocale();
  const isFa = locale === "fa";
  const pathname = usePathname();

  const isPanelBg =
    variant !== undefined
      ? variant === "panel"
      : isPanelBackgroundRoute(pathname);

  let displayTag: React.ReactNode = tag;
  if (displayTag === undefined && pathname && pathname !== "/") {
    if (pathname === "/esp-bank/customer" || pathname.startsWith("/esp-bank/customer/")) {
      displayTag = isFa ? "مشتریان" : "ESP Customer";
    } else if (pathname === "/esp-bank/product" || pathname.startsWith("/esp-bank/product/")) {
      displayTag = isFa ? "محصولات" : "ESP Product";
    } else if (pathname === "/esp-bank/equipment" || pathname.startsWith("/esp-bank/equipment/")) {
      displayTag = isFa ? "ماشین‌آلات و ابزارآلات" : "ESP Machine & Tools";
    } else if (pathname === "/esp-bank/warehouse" || pathname.startsWith("/esp-bank/warehouse/")) {
      displayTag = isFa ? "انبار" : "ESP Warehouse";
    } else if (pathname === "/esp-bank/cooperative" || pathname.startsWith("/esp-bank/cooperative/")) {
      displayTag = isFa ? "همکاران و پیمانکاران" : "ESP Cooperative";
    } else if (pathname === "/guidelines" || pathname.startsWith("/guidelines/")) {
      displayTag = isFa ? "دستورالعمل‌ها" : "Guidelines";
    } else if (pathname === "/tenders" || pathname.startsWith("/tenders/")) {
      displayTag = isFa ? "مناقصات" : "ESP Tender";
    } else if (pathname === "/esp-bank" || pathname.startsWith("/esp-bank/")) {
      displayTag = isFa ? "بانک اطلاعات" : "ESP Bank";
    }
  }
  if (typeof displayTag === "string") {
    const rawTag = displayTag;
    const cleanKey = rawTag.toLowerCase().trim().replace(/^\.+/, "");
    const strippedKey = cleanKey.replace(/^esp\s+/, "");

    if (isFa) {
      if (HEADER_TAG_PERSIAN_MAP[cleanKey]) {
        displayTag = HEADER_TAG_PERSIAN_MAP[cleanKey];
      } else if (HEADER_TAG_PERSIAN_MAP[strippedKey]) {
        displayTag = HEADER_TAG_PERSIAN_MAP[strippedKey];
      } else if (tHeader.has(`tags.${cleanKey}`)) {
        displayTag = tHeader(`tags.${cleanKey}`);
      } else if (tHeader.has(`tags.${strippedKey}`)) {
        displayTag = tHeader(`tags.${strippedKey}`);
      } else {
        displayTag = rawTag.replace(/^esp\s+/i, "");
      }
    } else {
      if (tHeader.has(`tags.${cleanKey}`)) {
        displayTag = tHeader(`tags.${cleanKey}`);
      } else if (tHeader.has(`tags.${strippedKey}`)) {
        displayTag = tHeader(`tags.${strippedKey}`);
      } else {
        displayTag = rawTag;
      }
      if (typeof displayTag === "string") {
        displayTag = displayTag.toUpperCase();
      }
    }
  }

  let displaySubTag: React.ReactNode = subTag;
  if (typeof subTag === "string") {
    const cleanSubKey = subTag.toLowerCase().trim().replace(/^\.+/, "");
    const strippedSubKey = cleanSubKey.replace(/^esp\s+/, "");

    if (isFa) {
      if (HEADER_TAG_PERSIAN_MAP[cleanSubKey]) {
        displaySubTag = HEADER_TAG_PERSIAN_MAP[cleanSubKey];
      } else if (HEADER_TAG_PERSIAN_MAP[strippedSubKey]) {
        displaySubTag = HEADER_TAG_PERSIAN_MAP[strippedSubKey];
      } else if (tHeader.has(`tags.${cleanSubKey}`)) {
        displaySubTag = tHeader(`tags.${cleanSubKey}`);
      } else if (tHeader.has(`tags.${strippedSubKey}`)) {
        displaySubTag = tHeader(`tags.${strippedSubKey}`);
      } else {
        displaySubTag = subTag.replace(/^esp\s+/i, "");
      }
    } else {
      if (tHeader.has(`tags.${cleanSubKey}`)) {
        displaySubTag = tHeader(`tags.${cleanSubKey}`);
      } else if (tHeader.has(`tags.${strippedSubKey}`)) {
        displaySubTag = tHeader(`tags.${strippedSubKey}`);
      } else {
        displaySubTag = subTag;
      }
      if (typeof displaySubTag === "string") {
        displaySubTag = displaySubTag.toUpperCase();
      }
    }
  }

  return (
    <header
      className={cn(
        "top-0 z-40 left-0 right-0 w-full h-[var(--header-height)] min-h-[var(--header-height)] max-h-[var(--header-height)] flex items-center justify-between shrink-0 backdrop-blur-xl border-none transition-colors shadow-none box-border",
        (menuTrigger || showMenuButton) ? "ps-0 pe-2.5 sm:pe-6" : "px-4 sm:px-6",
        position === 'absolute' ? 'absolute' : position === 'fixed' ? 'fixed' : 'sticky',
        isPanelBg
          ? "bg-panel/80 dark:bg-background/80"
          : "bg-background/80 dark:bg-background/80",
        className
      )}
    >
      {/* ── Left Side: Global Main Side Menu Button + Logo + Page Tag ── */}
      <div className="flex items-center min-w-0 flex-1 me-2 sm:me-3 overflow-hidden">
        {(menuTrigger || showMenuButton) && (
          <div className="w-[52px] sm:w-[64px] h-[var(--header-height)] flex items-center justify-center shrink-0">
            {menuTrigger ?? <SideMenu />}
          </div>
        )}

        {/* Brand Logo (in Anta font) */}
        <Link
          href={logoHref}
          className={cn(
            "flex items-center select-none outline-none cursor-pointer transition-opacity duration-150 hover:opacity-90 shrink-0",
            (menuTrigger || showMenuButton) && "ms-0.5 sm:ms-1"
          )}
        >
          <Logo compact short={logoShort} className="text-[13px] sm:text-[15px]" />
        </Link>

        {/* Centralized Page Tag: Breadcrumb Arrow > and Tag Name (Responsive auto-shrinking with ellipsis & hidden on narrow mobile) */}
        {displayTag && (
          <div className="hidden xs:inline-flex items-center gap-1 sm:gap-1.5 min-w-0 flex-shrink select-none ms-1.5 sm:ms-2.5 self-center overflow-hidden">
            <ChevronRight
              weight="bold"
              className="size-3.5 sm:size-4 text-muted-foreground/60 rtl:rotate-180 shrink-0"
              aria-hidden="true"
            />
            <span
              className={cn(
                "text-[12px] sm:text-[14px] text-foreground font-bold select-none truncate min-w-0 max-w-[120px] xs:max-w-[150px] sm:max-w-[220px] md:max-w-[320px] lg:max-w-none",
                isFa
                  ? "relative -top-[1.5px] sm:-top-[2px] tracking-normal leading-tight"
                  : "uppercase tracking-[0.06em] leading-none"
              )}
              title={typeof displayTag === "string" ? displayTag : undefined}
            >
              {displayTag}
            </span>
            {subTag && (
              <>
                <ChevronRight
                  weight="bold"
                  className="size-3.5 sm:size-4 text-muted-foreground/60 rtl:rotate-180 shrink-0"
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "text-[12px] sm:text-[14px] text-foreground font-bold select-none truncate min-w-0 max-w-[100px] xs:max-w-[130px] sm:max-w-[180px] md:max-w-[260px] lg:max-w-none",
                    isFa
                      ? "relative -top-[1.5px] sm:-top-[2px] tracking-normal leading-tight"
                      : "uppercase tracking-[0.06em] leading-none"
                  )}
                  title={typeof displaySubTag === "string" ? displaySubTag : undefined}
                >
                  {displaySubTag}
                </span>
              </>
            )}
          </div>
        )}

        {children}
      </div>

      {/* ── Right Side: Controls & User Menu ── */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 origin-right rtl:origin-left">
        {rightActions ? (
          rightActions
        ) : (
          <>
            <GlobalSearchTrigger
              triggerClassName={HEADER_ICON_BUTTON_CLASS}
              iconClassName={HEADER_ICON_CLASS}
            />
            <ThemeToggle />
            <LocaleSwitcher />
            <HelpPopover
              triggerClassName={HEADER_ICON_BUTTON_CLASS}
              iconClassName={HEADER_ICON_CLASS}
            />
            {showNotifications && (
              <NotificationsPopover
                triggerClassName={HEADER_ICON_BUTTON_CLASS}
                iconClassName={HEADER_ICON_CLASS}
              />
            )}
            <AppsPopover
              triggerClassName={cn(HEADER_ICON_BUTTON_CLASS, "hidden xs:inline-flex")}
              iconClassName={HEADER_ICON_CLASS}
            />
            <DashboardAvatar />
          </>
        )}
      </div>
    </header>
  );
}
