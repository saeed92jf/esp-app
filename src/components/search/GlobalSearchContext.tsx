// src/components/search/GlobalSearchContext.tsx
"use client";

import * as React from "react";
import { useAuth } from "@/modules/auth/hooks/use-auth";

interface GlobalSearchContextValue {
  isOpen: boolean;
  initialQuery: string;
  openGlobalSearch: (initialQuery?: string) => void;
  closeGlobalSearch: () => void;
  toggleGlobalSearch: () => void;
}

const GlobalSearchContext = React.createContext<GlobalSearchContextValue | null>(null);

export function GlobalSearchProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = React.useState(false);
  const [initialQuery, setInitialQuery] = React.useState("");
  const lastFocusedRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!user && isOpen) {
      setIsOpen(false);
    }
  }, [user, isOpen]);

  const openGlobalSearch = React.useCallback((q?: string) => {
    if (!user) return;
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      lastFocusedRef.current = document.activeElement;
    }
    if (typeof q === "string") setInitialQuery(q);
    setIsOpen(true);
  }, [user]);

  const closeGlobalSearch = React.useCallback(() => {
    setIsOpen(false);
    // Restore previous focus on next frame so page state & form context stay intact
    requestAnimationFrame(() => {
      if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === "function") {
        lastFocusedRef.current.focus();
      }
    });
  }, []);

  const toggleGlobalSearch = React.useCallback(() => {
    if (!user) return;
    setIsOpen((prev) => {
      if (!prev && typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
        lastFocusedRef.current = document.activeElement;
      }
      return !prev;
    });
  }, [user]);

  // Global Ctrl+K / Cmd+K keyboard shortcut (capture phase + e.code for FA/EN layouts)
  React.useEffect(() => {
    if (!user) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const isK = e.code === "KeyK" || e.key.toLowerCase() === "k";
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && isK) {
        const target = e.target as HTMLElement | null;
        // Do not hijack Ctrl+K inside rich-text contenteditable editors
        if (target?.isContentEditable) return;
        e.preventDefault();
        e.stopPropagation();
        toggleGlobalSearch();
      }
    };
    document.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => document.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [user, toggleGlobalSearch]);

  const value = React.useMemo(
    () => ({
      isOpen,
      initialQuery,
      openGlobalSearch,
      closeGlobalSearch,
      toggleGlobalSearch,
    }),
    [isOpen, initialQuery, openGlobalSearch, closeGlobalSearch, toggleGlobalSearch]
  );

  return (
    <GlobalSearchContext.Provider value={value}>
      {children}
    </GlobalSearchContext.Provider>
  );
}

export function useGlobalSearch() {
  const ctx = React.useContext(GlobalSearchContext);
  if (!ctx) {
    return {
      isOpen: false,
      initialQuery: "",
      openGlobalSearch: () => {},
      closeGlobalSearch: () => {},
      toggleGlobalSearch: () => {},
    };
  }
  return ctx;
}
