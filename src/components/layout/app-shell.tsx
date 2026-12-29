'use client';

import React from 'react';
import { usePathname } from '@/i18n/navigation';
import { isPanelBackgroundRoute } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { ConditionalHeader } from '@/components/layout/conditional-header';
import { ConditionalFooter } from '@/components/layout/conditional-footer';
import { GlobalConfirmModal } from '@/components/global-confirm-modal';
import { PresenceTracker } from '@/modules/auth/hooks/use-presence';
import { DesktopNotificationManager } from '@/modules/notifications/components/desktop-notification-manager';
import { ModuleAccessGuard } from '@/components/auth/module-access-guard';
import { GlobalSearchProvider, GlobalSearchOverlay } from '@/components/search';
import { GoogleSearchBox } from '@/components/features/search/GoogleSearchBox';
import { useAuth } from '@/modules/auth/hooks/use-auth';

interface AppShellProps {
  children: React.ReactNode;
}

/**
 * Global AppShell wrapper providing seamless background inheritance and flexible layout.
 * Ensures the root container and <main> automatically adapt their background color
 * (e.g., bg-panel for panel routes, bg-background for standard pages), making it
 * mathematically impossible for white body gaps or hairline seams to appear above the footer.
 */
export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const isPanelBg = isPanelBackgroundRoute(pathname);
  const isFullBleed3d =
    pathname === '/esp-bank/equipment-type' ||
    pathname.startsWith('/esp-bank/equipment-type/');
  const { user } = useAuth();

  return (
    <div
      className={cn(
        'relative flex flex-col min-h-dvh w-full transition-colors duration-150',
        isFullBleed3d
          ? 'bg-transparent'
          : isPanelBg
            ? 'bg-panel dark:bg-background'
            : 'bg-background'
      )}
    >
      <GlobalSearchProvider isAuthenticated={Boolean(user)}>
      <ConditionalHeader />
      <main
        className={cn(
          'flex-1 flex flex-col min-h-0 w-full transition-colors duration-150',
          isFullBleed3d
            ? 'bg-transparent'
            : isPanelBg
              ? 'bg-panel dark:bg-background'
              : 'bg-background'
        )}
      >
        {children}
      </main>
      <GlobalConfirmModal />
      <GlobalSearchOverlay
        userId={user?.id || user?.email}
        renderSearchBox={({ value, onQueryChange, onSubmitSearch }) => (
          <GoogleSearchBox
            value={value}
            className="w-full max-w-none"
            onQueryChange={onQueryChange}
            onSubmitSearch={onSubmitSearch}
            compact
            showClearButton
            showAiModeButton={false}
          />
        )}
      />
      <PresenceTracker />
      <DesktopNotificationManager />
      <ModuleAccessGuard />
      <ConditionalFooter />
      </GlobalSearchProvider>
    </div>
  );
}
