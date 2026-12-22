'use client';

import * as React from 'react';

interface GlobalSearchContextValue {
  isOpen: boolean;
  isAuthenticated: boolean;
  initialQuery: string;
  openGlobalSearch: (initialQuery?: string) => void;
  closeGlobalSearch: () => void;
  toggleGlobalSearch: () => void;
}

const GlobalSearchContext = React.createContext<GlobalSearchContextValue | null>(null);

export function GlobalSearchProvider({
  children,
  isAuthenticated = true,
}: {
  children: React.ReactNode;
  isAuthenticated?: boolean;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [initialQuery, setInitialQuery] = React.useState('');
  const lastFocusedRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!isAuthenticated && isOpen) {
      setIsOpen(false);
    }
  }, [isAuthenticated, isOpen]);

  const openGlobalSearch = React.useCallback(
    (q?: string) => {
      if (!isAuthenticated) return;
      if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
        lastFocusedRef.current = document.activeElement;
      }
      if (typeof q === 'string') setInitialQuery(q);
      setIsOpen(true);
    },
    [isAuthenticated]
  );

  const closeGlobalSearch = React.useCallback(() => {
    setIsOpen(false);
    requestAnimationFrame(() => {
      if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === 'function') {
        lastFocusedRef.current.focus();
      }
    });
  }, []);

  const toggleGlobalSearch = React.useCallback(() => {
    if (!isAuthenticated) return;
    setIsOpen((prev) => {
      if (!prev && typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
        lastFocusedRef.current = document.activeElement;
      }
      return !prev;
    });
  }, [isAuthenticated]);

  // Global Ctrl+K / Cmd+K keyboard shortcut (capture phase + e.code for FA/EN layouts)
  React.useEffect(() => {
    if (!isAuthenticated) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const isK = e.code === 'KeyK' || e.key.toLowerCase() === 'k';
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && isK) {
        const target = e.target as HTMLElement | null;
        if (target?.isContentEditable) return;
        e.preventDefault();
        e.stopPropagation();
        toggleGlobalSearch();
      }
    };
    document.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => document.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [isAuthenticated, toggleGlobalSearch]);

  const value = React.useMemo(
    () => ({
      isOpen,
      isAuthenticated,
      initialQuery,
      openGlobalSearch,
      closeGlobalSearch,
      toggleGlobalSearch,
    }),
    [isOpen, isAuthenticated, initialQuery, openGlobalSearch, closeGlobalSearch, toggleGlobalSearch]
  );

  return (
    <GlobalSearchContext.Provider value={value}>
      {children}
    </GlobalSearchContext.Provider>
  );
}

export function useGlobalSearch(): GlobalSearchContextValue {
  const ctx = React.useContext(GlobalSearchContext);
  if (!ctx) {
    return {
      isOpen: false,
      isAuthenticated: false,
      initialQuery: '',
      openGlobalSearch: () => {},
      closeGlobalSearch: () => {},
      toggleGlobalSearch: () => {},
    };
  }
  return ctx;
}
