'use client';

import React, { useEffect, useRef } from 'react';
import {
  Briefcase,
  ChartBar as BarChart3,
  Table as TableProperties,
  Users,
  ShieldWarning as ShieldAlert,
  Scroll as ScrollText,
  Gear as Settings,
  Graph as Network,
} from '@phosphor-icons/react';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import {
  ModuleMobileSidebarTrigger,
  ModuleSidebarNav,
  ModuleSidebarToggle,
  getModuleSidebarItemClass,
  useModuleSidebarState,
} from '@/components/layout/module-sidebar-toggle';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export type SharedAdminTab =
  | 'executiveDashboard'
  | 'usersTable'
  | 'orgChart'
  | 'home'
  | 'add'
  | 'requests'
  | 'auditLogs'
  | 'settings';

export const SHARED_ADMIN_NAV_ITEMS = [
  {
    id: 'executiveDashboard' as const,
    href: '/admin/dashboard',
    icon: BarChart3,
    labelEn: 'Executive Dashboard',
    labelFa: 'داشبورد مدیریتی',
    superAdminOnly: false,
  },
  {
    id: 'usersTable' as const,
    href: '/admin/users',
    icon: TableProperties,
    labelEn: 'Users Directory',
    labelFa: 'جدول کاربران',
    superAdminOnly: false,
  },
  {
    id: 'orgChart' as const,
    href: '/admin/org-chart',
    icon: Network,
    labelEn: 'Org Chart',
    labelFa: 'چارت سازمانی',
    superAdminOnly: false,
  },
  {
    id: 'home' as const,
    href: '/admin/user-info',
    icon: Briefcase,
    labelEn: 'Personnel Info',
    labelFa: 'اطلاعات پرسنلی',
    superAdminOnly: false,
  },
  {
    id: 'add' as const,
    href: '/admin/config',
    icon: Users,
    labelEn: 'User & Access Config',
    labelFa: 'پیکربندی دسترسی‌ها',
    superAdminOnly: false,
  },
  {
    id: 'requests' as const,
    href: '/admin/requests',
    icon: ShieldAlert,
    labelEn: 'Requests & Approvals',
    labelFa: 'درخواست‌ها و تأییدیه‌ها',
    superAdminOnly: false,
  },
  {
    id: 'auditLogs' as const,
    href: '/admin/audit-logs',
    icon: ScrollText,
    labelEn: 'Audit Logs',
    labelFa: 'لاگ‌های امنیتی',
    superAdminOnly: true,
  },
  {
    id: 'settings' as const,
    href: '/admin/settings',
    icon: Settings,
    labelEn: 'System Settings',
    labelFa: 'تنظیمات سیستم',
    superAdminOnly: false,
  },
] as const;

export interface SharedAdminSidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  activeTab?: SharedAdminTab;
  onSelectTab?: (tab: SharedAdminTab) => void;
  currentUser?: { role?: string; email?: string; id?: string } | null;
  pendingRequestsCount?: number;
}

export function SharedAdminSidebar({
  sidebarOpen,
  setSidebarOpen,
  activeTab,
  onSelectTab,
  currentUser,
  pendingRequestsCount = 0,
}: SharedAdminSidebarProps) {
  const isSuperAdmin =
    !currentUser ||
    currentUser?.role === 'superadmin' ||
    currentUser?.role === 'admin' ||
    currentUser?.email?.toLowerCase().includes('jalili') ||
    currentUser?.id === 'u-saeed';
  const isOfficeAdmin = currentUser?.role === 'office_admin';

  const locale = useLocale();
  const isFa = locale === 'fa';
  const pathname = usePathname();
  const router = useRouter();
  const tooltipSide = isFa ? 'left' : 'right';

  const prefetchedRef = useRef(false);
  useEffect(() => {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    const timer = window.setTimeout(() => {
      for (const item of SHARED_ADMIN_NAV_ITEMS) {
        if (item.superAdminOnly && !isSuperAdmin) continue;
        if (
          isOfficeAdmin &&
          !['executiveDashboard', 'home', 'usersTable', 'add', 'requests'].includes(item.id)
        ) {
          continue;
        }
        try {
          router.prefetch(item.href);
        } catch {}
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [isOfficeAdmin, isSuperAdmin, router]);

  const resolvedActiveTab =
    activeTab ||
    SHARED_ADMIN_NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    )?.id ||
    'executiveDashboard';

  const visibleItems = SHARED_ADMIN_NAV_ITEMS.filter((item) => {
    if (item.superAdminOnly && !isSuperAdmin) return false;
    if (
      isOfficeAdmin &&
      !['executiveDashboard', 'home', 'usersTable', 'add', 'requests'].includes(item.id)
    ) {
      return false;
    }
    return true;
  });

  return (
    <TooltipProvider delayDuration={150}>
      <ModuleMobileSidebarTrigger
        isOpen={sidebarOpen}
        onOpen={() => setSidebarOpen(true)}
      />

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-xs md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'shrink-0 flex flex-col pt-3 pb-4 transition-[width,transform] duration-150 ease-out z-40',
          'fixed md:sticky top-[var(--header-height)] bottom-0 md:top-[var(--header-height)] md:h-[calc(100dvh-var(--header-height)-var(--footer-height))]',
          'bg-background/95 md:bg-transparent backdrop-blur-md md:backdrop-blur-none border-e md:border-e-0 border-border/50',
          sidebarOpen
            ? 'w-[250px] translate-x-0'
            : '-translate-x-full rtl:translate-x-full md:translate-x-0 md:rtl:translate-x-0 md:w-[64px]'
        )}
      >
        <div
          className={cn(
            'flex items-center mb-2 ps-[5px] sm:ps-[11px]',
            sidebarOpen ? 'pe-3 sm:pe-4' : 'pe-[5px] sm:pe-[11px]'
          )}
        >
          <ModuleSidebarToggle
            isOpen={sidebarOpen}
            onToggle={() => setSidebarOpen(!sidebarOpen)}
          />
          {sidebarOpen && (
            <span className="ms-2 text-xs font-bold text-muted-foreground tracking-wider uppercase truncate">
              {isFa ? 'مدیریت سیستم' : 'Admin Console'}
            </span>
          )}
        </div>

        <ModuleSidebarNav
          navKey="admin-sidebar"
          activeKey={resolvedActiveTab}
          isOpen={sidebarOpen}
        >
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = resolvedActiveTab === item.id;
            const label = isFa ? item.labelFa : item.labelEn;

            const linkEl = (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  onSelectTab?.(item.id);
                  if (typeof window !== 'undefined' && window.innerWidth < 768) {
                    setSidebarOpen(false);
                  }
                }}
                className={getModuleSidebarItemClass(
                  sidebarOpen,
                  isActive,
                  sidebarOpen ? 'px-3 gap-2.5' : 'justify-center px-0'
                )}
              >
                <Icon
                  weight={isActive ? 'fill' : 'duotone'}
                  className={cn(
                    'size-[18px] shrink-0 transition-colors',
                    isActive ? 'text-white' : 'text-muted-foreground group-hover:text-foreground'
                  )}
                />
                {sidebarOpen && (
                  <span className="flex-1 truncate text-xs sm:text-[13px] font-medium">
                    {label}
                  </span>
                )}
                {sidebarOpen && item.id === 'requests' && pendingRequestsCount > 0 && (
                  <span
                    className={cn(
                      'px-1.5 py-0.5 text-[10px] font-bold rounded-full fa-num',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    )}
                  >
                    {pendingRequestsCount}
                  </span>
                )}
              </Link>
            );

            if (!sidebarOpen) {
              return (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                  <TooltipContent side={tooltipSide} sideOffset={8}>
                    {label}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return linkEl;
          })}
        </ModuleSidebarNav>
      </aside>
    </TooltipProvider>
  );
}

export function SharedAdminShell({
  children,
  currentUser,
  pendingRequestsCount = 0,
  activeTab,
}: {
  children: React.ReactNode;
  currentUser?: { role?: string; email?: string; id?: string } | null;
  pendingRequestsCount?: number;
  activeTab?: SharedAdminTab;
}) {
  const [sidebarOpen, setSidebarOpen] = useModuleSidebarState('admin-sidebar', true);

  return (
    <div className="flex flex-1 min-h-0 w-full relative bg-background">
      <SharedAdminSidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        activeTab={activeTab}
        currentUser={currentUser}
        pendingRequestsCount={pendingRequestsCount}
      />
      <div className="flex-1 min-w-0 p-3 sm:p-5 lg:p-6 overflow-y-auto animate-in fade-in duration-150">
        {children}
      </div>
    </div>
  );
}
