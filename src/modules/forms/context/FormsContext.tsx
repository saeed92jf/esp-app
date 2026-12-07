"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { FormsService } from "../services/forms.service";
import type { FormsBootstrapData, FormsTab } from "../types/forms.types";

interface FormsContextValue {
  locale: string;
  isFa: boolean;
  bootstrap: FormsBootstrapData | null;
  loadingBootstrap: boolean;
  bootstrapError: string | null;
  refreshBootstrap: () => Promise<void>;
  canDesignForms: boolean;
  canManageArchive: boolean;
  isAdmin: boolean;
  localized: (en?: string | null, fa?: string | null) => string;
  formatDateTime: (iso?: string | null, withTime?: boolean) => string;
  navigateTab: (tab: FormsTab, query?: Record<string, string | undefined>) => void;
}

const FormsContext = createContext<FormsContextValue | null>(null);

export function FormsProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const router = useRouter();
  const { user: authUser } = useAuth();

  const [bootstrap, setBootstrap] = useState<FormsBootstrapData | null>(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState<boolean>(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const refreshBootstrap = useCallback(async () => {
    setLoadingBootstrap(true);
    setBootstrapError(null);
    try {
      const data = await FormsService.getBootstrap();
      setBootstrap(data);
    } catch (err) {
      setBootstrapError(err instanceof Error ? err.message : "Failed to load forms workspace");
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const user = bootstrap?.user;
  const authRole = (authUser?.role || "").toLowerCase();
  const authIsAdmin = authRole === "superadmin" || authRole === "admin";
  const isAdmin = Boolean(user?.is_super_admin || user?.is_forms_admin || authIsAdmin);
  const canDesignForms = isAdmin;
  const canManageArchive = Boolean(isAdmin || user?.is_archive_manager);

  const localized = useCallback(
    (en?: string | null, fa?: string | null) => {
      if (isFa) return (fa && fa.trim()) || (en && en.trim()) || "";
      return (en && en.trim()) || (fa && fa.trim()) || "";
    },
    [isFa]
  );

  const formatDateTime = useCallback(
    (iso?: string | null, withTime = false) => {
      if (!iso) return "—";
      const parsed = new Date(iso);
      if (Number.isNaN(parsed.getTime())) return iso;
      try {
        if (isFa) {
          return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
          }).format(parsed);
        }
        return new Intl.DateTimeFormat("en-GB", {
          year: "numeric",
          month: "short",
          day: "2-digit",
          ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
        }).format(parsed);
      } catch {
        return iso.slice(0, withTime ? 16 : 10);
      }
    },
    [isFa]
  );

  const navigateTab = useCallback(
    (tab: FormsTab, query?: Record<string, string | undefined>) => {
      const base = tab === "overview" ? "/forms" : `/forms/${tab}`;
      const qs = new URLSearchParams();
      if (query) {
        Object.entries(query).forEach(([k, v]) => {
          if (v !== undefined && v !== "") qs.set(k, v);
        });
      }
      const queryStr = qs.toString();
      router.push(queryStr ? `${base}?${queryStr}` : base);
    },
    [router]
  );

  const value = useMemo<FormsContextValue>(
    () => ({
      locale,
      isFa,
      bootstrap,
      loadingBootstrap,
      bootstrapError,
      refreshBootstrap,
      canDesignForms,
      canManageArchive,
      isAdmin,
      localized,
      formatDateTime,
      navigateTab,
    }),
    [
      locale,
      isFa,
      bootstrap,
      loadingBootstrap,
      bootstrapError,
      refreshBootstrap,
      canDesignForms,
      canManageArchive,
      isAdmin,
      localized,
      formatDateTime,
      navigateTab,
    ]
  );

  return <FormsContext.Provider value={value}>{children}</FormsContext.Provider>;
}

export function useFormsContext(): FormsContextValue {
  const ctx = useContext(FormsContext);
  if (!ctx) {
    throw new Error("useFormsContext must be used inside FormsProvider");
  }
  return ctx;
}

export function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "approved":
    case "published":
      return "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25";
    case "submitted":
    case "under_review":
    case "pending":
      return "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25";
    case "returned":
      return "bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25";
    case "rejected":
    case "revoked":
      return "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25";
    case "archived":
      return "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25";
    case "cancelled":
    case "draft":
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}
