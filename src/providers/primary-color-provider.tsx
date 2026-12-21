'use client';

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import {
  DEFAULT_PRIMARY_COLOR,
  PRIMARY_COLORS,
  type PrimaryColorId,
} from '@/config/settings';

const GLOBAL_STORAGE_KEY = 'esp-global-primary-color';
const ALL_COLOR_CLASSES = PRIMARY_COLORS.map((c) => `primary-color-${c.id}`);

function applyColorClass(id: PrimaryColorId) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove(...ALL_COLOR_CLASSES);
  root.classList.add(`primary-color-${id}`);
  if (document.body) {
    document.body.classList.remove(...ALL_COLOR_CLASSES);
    document.body.classList.add(`primary-color-${id}`);
  }
}

type PrimaryColorContextType = {
  colorId: PrimaryColorId;
  setColor: (id: PrimaryColorId) => void;
  presets: typeof PRIMARY_COLORS;
};

const PrimaryColorContext = createContext<PrimaryColorContextType | undefined>(undefined);

export function PrimaryColorProvider({ children }: { children: ReactNode }) {
  const colorId: PrimaryColorId = DEFAULT_PRIMARY_COLOR;

  useEffect(() => {
    applyColorClass(DEFAULT_PRIMARY_COLOR);
  }, []);

  const setColor = useCallback((_id: PrimaryColorId) => {
    applyColorClass(DEFAULT_PRIMARY_COLOR);
  }, []);

  return (
    <PrimaryColorContext.Provider value={{ colorId, setColor, presets: PRIMARY_COLORS }}>
      {children}
    </PrimaryColorContext.Provider>
  );
}

export function usePrimaryColor() {
  const context = useContext(PrimaryColorContext);
  if (!context) {
    throw new Error('usePrimaryColor must be used within a PrimaryColorProvider');
  }
  return context;
}
