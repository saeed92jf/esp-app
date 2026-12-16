// src/modules/customers/hooks/useSyncedHoldings.ts
"use client";

import { useEffect, useMemo, useState } from "react";
import { getAuthToken } from "@/lib/auth/token-storage";
import type { ComboboxOption } from "@/components/ui/combobox";
import { IRANIAN_HOLDINGS } from "../data/holdings.data";
import type { Holding } from "../types/holdings.types";

export function useSyncedHoldings() {
  const [customHoldings, setCustomHoldings] = useState<Holding[]>([]);
  const [holdingOverrides, setHoldingOverrides] = useState<Record<string, Partial<Holding>>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedHoldings = localStorage.getItem("esp_custom_holdings_v1");
      if (storedHoldings) {
        const parsed = JSON.parse(storedHoldings);
        if (Array.isArray(parsed)) setCustomHoldings(parsed);
      }
      const storedOverrides = localStorage.getItem("esp_holding_overrides_v1");
      if (storedOverrides) {
        const parsed = JSON.parse(storedOverrides);
        if (parsed && typeof parsed === "object") setHoldingOverrides(parsed);
      }
    } catch {}

    const token = getAuthToken();
    const headers: HeadersInit = {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    Promise.all([
      fetch("/api/customers/overrides/custom_holdings", { headers, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
      fetch("/api/customers/overrides/holdings_overrides", { headers, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
    ])
      .then(([customRows, overrideRows]) => {
        if (Array.isArray(customRows) && customRows.length > 0) {
          setCustomHoldings((prev) => {
            const byId = new Map<string, Holding>();
            for (const item of customRows) {
              if (item?.id) byId.set(String(item.id), item as Holding);
            }
            for (const item of prev) {
              if (item?.id && !byId.has(String(item.id))) byId.set(String(item.id), item);
            }
            return Array.from(byId.values());
          });
        }

        if (Array.isArray(overrideRows) && overrideRows.length > 0) {
          const nextOverrides: Record<string, Partial<Holding>> = {};
          for (const row of overrideRows) {
            if (!row?.id) continue;
            const meta: Partial<Holding> = {};
            for (const k of [
              "nameFa",
              "nameEn",
              "companyAbbrv",
              "establishedYear",
              "website",
              "descriptionFa",
              "descriptionEn",
            ] as const) {
              if (row[k] !== undefined) (meta as Record<string, unknown>)[k] = row[k];
            }
            if (Object.keys(meta).length > 0) {
              nextOverrides[String(row.id)] = meta;
            }
          }
          if (Object.keys(nextOverrides).length > 0) {
            setHoldingOverrides((prev) => ({ ...prev, ...nextOverrides }));
          }
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const holdings = useMemo(() => {
    const merged = [...customHoldings, ...IRANIAN_HOLDINGS];
    const seen = new Set<string>();
    const unique: Holding[] = [];
    for (const h of merged) {
      if (!h?.id || seen.has(h.id)) continue;
      seen.add(h.id);
      unique.push(holdingOverrides[h.id] ? { ...h, ...holdingOverrides[h.id] } : h);
    }
    return unique;
  }, [customHoldings, holdingOverrides]);

  return {
    holdings,
    customHoldings,
    setCustomHoldings,
    holdingOverrides,
    setHoldingOverrides,
    isLoading,
  };
}

export function toHoldingComboboxOptions(
  holdings: Holding[],
  isRtl: boolean,
  includeOwnershipSectors = false
): ComboboxOption[] {
  const options: ComboboxOption[] = holdings.map((h) => ({
    value: h.id,
    label: isRtl ? h.nameFa : h.nameEn || h.nameFa,
    hint: h.companyAbbrv || undefined,
    searchTerms: [h.nameFa, h.nameEn, h.companyAbbrv, h.tseSymbol].filter(Boolean) as string[],
  }));

  if (includeOwnershipSectors) {
    options.push(
      {
        value: "private",
        label: isRtl ? "بخش خصوصی" : "Private Sector",
        searchTerms: ["private", "خصوصی", "بخش خصوصی"],
      },
      {
        value: "governmental",
        label: isRtl ? "بخش دولتی" : "Governmental Sector",
        searchTerms: ["governmental", "state", "دولتی", "بخش دولتی"],
      }
    );
  }

  return options;
}
