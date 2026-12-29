// src/components/layout/header.tsx
"use client";

import { useTranslations } from "next-intl";
import { SignIn } from "@phosphor-icons/react";
import { Link, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/modules/auth/hooks/use-auth";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { AppHeader } from "@/components/layout/app-header";
import { DashboardAvatar } from "@/modules/dashboard/components/dashboard-avatar";
import { HelpPopover } from "@/components/layout/help-popover";
import { NotificationsPopover } from "@/modules/dashboard/components/notifications/notifications-popover";
import { AppsPopover } from "@/components/layout/apps-popover";
import { GlobalSearchTrigger } from "@/components/search";
import { HEADER_ICON_BUTTON_CLASS, HEADER_ICON_CLASS } from "@/lib/constants";
import { SideMenu } from "@/components/layout/side-menu";
import { LocaleSwitcher } from "@/components/ui/locale-switcher";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function Header() {
  const t = useTranslations("Auth");
  const { user, loading } = useAuth();
  const pathname = usePathname();

  const isAuthPage =
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/register" ||
    pathname.startsWith("/register/") ||
    pathname === "/forgot-password" ||
    pathname.startsWith("/forgot-password/") ||
    pathname === "/reset-password" ||
    pathname.startsWith("/reset-password/") ||
    pathname === "/set-new-password" ||
    pathname.startsWith("/set-new-password/") ||
    pathname === "/welcome" ||
    pathname.startsWith("/welcome/");

  // On all authentication pages: clean minimal header with Theme and Locale toggle (no skeleton, no clutter)
  if (isAuthPage) {
    return (
      <AppHeader
        showMenuButton={false}
        menuTrigger={null}
        logoHref="/"
        rightActions={
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <GlobalSearchTrigger
        triggerClassName={HEADER_ICON_BUTTON_CLASS}
        iconClassName={HEADER_ICON_CLASS}
      />
      <ThemeToggle />
            <LocaleSwitcher />
          </div>
        }
      />
    );
  }

  const rightActions = loading ? (
    <div className="flex items-center gap-1.5 sm:gap-2.5">
      <Skeleton className="size-8 sm:size-9 rounded-full" />
      <Skeleton className="size-8 sm:size-9 rounded-full" />
      <Skeleton className="size-8 sm:size-9 rounded-full" />
      <Skeleton className="h-8 sm:h-9 w-24 sm:w-28 rounded-full hidden sm:block" />
    </div>
  ) : (
    <div className="flex items-center gap-1.5 sm:gap-2.5">
      <GlobalSearchTrigger
        triggerClassName={HEADER_ICON_BUTTON_CLASS}
        iconClassName={HEADER_ICON_CLASS}
      />
      <ThemeToggle />
      <LocaleSwitcher />
      {user ? (
        <>
          <HelpPopover 
            triggerClassName={HEADER_ICON_BUTTON_CLASS}
            iconClassName={HEADER_ICON_CLASS}
          />
          <NotificationsPopover
            triggerClassName={HEADER_ICON_BUTTON_CLASS}
            iconClassName="size-5 shrink-0"
          />
          <AppsPopover
            triggerClassName={cn(HEADER_ICON_BUTTON_CLASS, "hidden xs:inline-flex")}
            iconClassName={HEADER_ICON_CLASS}
          />
          <DashboardAvatar />
        </>
      ) : (
        <TooltipProvider>
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Link href="/login" className={cn(HEADER_ICON_BUTTON_CLASS, "flex")} aria-label={t("loginTooltip")}>
                  <SignIn className={HEADER_ICON_CLASS} weight="bold" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs font-medium shadow-md">
                {t("loginTooltip")}
              </TooltipContent>
            </Tooltip>

            <Button asChild className="group hidden sm:flex text-[13px] h-[32px] sm:h-[36px] px-5 rounded-full bg-foreground text-background hover:bg-foreground/90 transition-colors border border-transparent">
              <Link href="/register" className="flex items-center justify-center">
                <span className="relative flex items-center justify-center h-[20px] [perspective:800px]">
                  <span className="opacity-0 grid place-items-center h-full pointer-events-none whitespace-nowrap font-medium">
                    <span className="col-start-1 row-start-1">{t("createAccount")}</span>
                    <span className="col-start-1 row-start-1">{t("registerTooltip")}</span>
                  </span>

                  <span className="absolute inset-0 w-full h-full transition-transform duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] [transform-style:preserve-3d] group-hover:[transform:rotateX(90deg)]">
                    <span className="absolute inset-0 flex items-center justify-center font-medium whitespace-nowrap [transform:translateZ(10px)] [backface-visibility:hidden]">
                      {t("createAccount")}
                    </span>

                    <span className="absolute inset-0 flex items-center justify-center font-medium whitespace-nowrap [transform:rotateX(-90deg)_translateZ(10px)] [backface-visibility:hidden]">
                      {t("registerTooltip")}
                    </span>
                  </span>
                </span>
              </Link>
            </Button>
          </div>
        </TooltipProvider>
      )}
    </div>
  );

  const isSitemapPage = pathname === "/sitemap" || pathname.startsWith("/sitemap/");
  const isCustomersPage = pathname === "/esp-bank/customer" || pathname.startsWith("/esp-bank/customer/");
  const isDirectoryPage = pathname === "/directory" || pathname.startsWith("/directory/");
  const isWarehousePage = pathname === "/warehouse" || pathname.startsWith("/warehouse/");
  const isFullBleed3d =
    pathname === "/esp-bank/equipment-type" ||
    pathname.startsWith("/esp-bank/equipment-type/");

  return (
    <AppHeader
      className={
        isFullBleed3d
          ? "bg-transparent border-b-0 shadow-none backdrop-blur-none"
          : undefined
      }
      tag={
        isSitemapPage
          ? "sitemap"
          : isCustomersPage
          ? "customers"
          : isDirectoryPage
          ? "directory"
          : isWarehousePage
          ? "warehouse"
          : undefined
      }
      menuTrigger={<SideMenu />}
      logoHref="/"
      rightActions={rightActions}
    />
  );
}
