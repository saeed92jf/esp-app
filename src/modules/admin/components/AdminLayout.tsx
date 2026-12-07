"use client";

import React, { ReactNode, useCallback } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AdminSidebar } from "./AdminSidebar";
import type { AdminTab } from "../context/AdminContext";
import { useAdmin } from "../hooks/useAdmin";
import { AdminTabSkeleton } from "./AdminTabSkeleton";
import { useModuleRouteTransition } from "@/components/layout/module-sidebar-toggle";
import {
  ServerConnectionError,
} from "@/components/ui/server-connection-error";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080/api/v1";

export function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isViewportLocked =
    pathname === "/admin/users" ||
    pathname.startsWith("/admin/users/") ||
    pathname === "/admin/audit-logs" ||
    pathname.startsWith("/admin/audit-logs/");
  const {
    sidebarOpen,
    setSidebarOpen,
    currentUser,
    loading,
    users,
    requests,
    connectionError,
    setConnectionError,
    fetchData,
    isRetrying,
    activeTab,
    navigateToTab,
  } = useAdmin();

  const {
    activeKey: displayTab,
    isNavigating,
    navigate,
  } = useModuleRouteTransition<AdminTab>(activeTab);

  const handleAdminTabChange = useCallback(
    (tab: AdminTab) => {
      navigate(tab, () => navigateToTab(tab));
    },
    [navigate, navigateToTab]
  );

  return (
    <div
      className={cn(
        "flex flex-col flex-1 min-h-0 bg-background font-sans w-full relative",
        isViewportLocked &&
          "h-[calc(100dvh-var(--footer-height))] max-h-[calc(100dvh-var(--footer-height))] overflow-hidden"
      )}
    >
      {/* Top Header */}
      <AppHeader
        tag="ESP Admin"
        onToggleMenu={() => setSidebarOpen((prev) => !prev)}
        isMenuOpen={sidebarOpen}
        logoHref="/"
      />

      <div className="flex flex-1 min-h-0 w-full relative">
        {/* Sidebar Navigation */}
        <AdminSidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          activeTab={displayTab ?? activeTab}
          setActiveTab={handleAdminTabChange}
          currentUser={currentUser}
        />

        {/* Main Content Area */}
        <div className="flex-1 bg-transparent w-full relative z-10 p-2 sm:p-3 lg:p-3.5 xl:p-4 flex flex-col min-h-0">
          {loading && users.length === 0 && requests.length === 0 ? (
            <div
              key="admin-loading-skeleton"
              className="w-full flex-1 min-h-0"
            >
              <AdminTabSkeleton tab={displayTab ?? activeTab} />
            </div>
          ) : connectionError && users.length === 0 && requests.length === 0 ? (
            <ServerConnectionError
              key="server-connection-error-full"
              error={connectionError}
              onRetry={fetchData}
              isRetrying={isRetrying}
              targetUrl={BACKEND_URL}
              variant="full"
            />
          ) : isNavigating ? (
            <div
              key="admin-route-transition-skeleton"
              className="w-full flex-1 min-h-0"
            >
              <AdminTabSkeleton tab={displayTab ?? activeTab} />
            </div>
          ) : (
            <div
              className={cn(
                "w-full flex flex-col flex-1 min-h-0 animate-in fade-in duration-150",
                isViewportLocked && "overflow-hidden"
              )}
            >
              {connectionError && (
                <ServerConnectionError
                  error={connectionError}
                  onRetry={fetchData}
                  isRetrying={isRetrying}
                  targetUrl={BACKEND_URL}
                  variant="banner"
                  className="mb-4"
                  onDismiss={() => setConnectionError(null)}
                />
              )}
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
