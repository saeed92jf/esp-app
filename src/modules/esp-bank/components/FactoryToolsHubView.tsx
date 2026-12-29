"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowsLeftRight,
  Crosshair,
  Cube,
  Hammer,
  MagnifyingGlass,
  Scissors,
  SpinnerGap,
  Spiral,
  Toolbox,
  Wrench,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getAuthToken } from "@/lib/auth/token-storage";
import { cn } from "@/lib/utils";
import type { EquipmentHubPayload } from "./EquipmentDashboardView";

function getFamilyIcon(id: string) {
  switch (id) {
    case "winding-tools":
      return Spiral;
    case "packing-press-dies":
      return Cube;
    case "press-brake-dies":
      return Hammer;
    case "shear-blades":
      return Scissors;
    case "drilling-tooling":
      return Crosshair;
    case "punch-laser-logs":
      return Crosshair;
    case "tool-handovers":
      return ArrowsLeftRight;
    case "punch-die-tools":
    default:
      return Wrench;
  }
}

function getAccentStyles(accent: string) {
  switch (accent) {
    case "blue":
      return {
        icon: "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
      };
    case "amber":
      return {
        icon: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
      };
    case "emerald":
      return {
        icon: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      };
    case "violet":
      return {
        icon: "border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400",
      };
    case "rose":
      return {
        icon: "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
      };
    case "sky":
      return {
        icon: "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
      };
    case "cyan":
    default:
      return {
        icon: "border-cyan-500/20 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
      };
  }
}

export function FactoryToolsHubView({ titleOverride }: { titleOverride?: string } = {}) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const router = useRouter();
  const ArrowIcon = isFa ? ArrowLeft : ArrowRight;

  const [data, setData] = useState<EquipmentHubPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const res = await fetch("/api/equipment/hub", { headers, cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as EquipmentHubPayload;
        if (active) setData(json);
      } catch {
        // Leave empty state gracefully
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const families = data?.tool_families || [];
    const q = search.trim().toLowerCase();
    if (!q) return families;
    return families.filter((f) =>
      [f.title_en, f.title_fa, f.description_en, f.description_fa]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [data?.tool_families, search]);

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-150" dir={isFa ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
            <Toolbox className="size-5" weight="duotone" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
              {titleOverride || (isFa ? "ابزارآلات کارخانه" : "Factory Tools")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isFa
                ? "تمامی بانک‌های ابزار، قالب‌های پرس، ابزار وایندینگ، گزارش کارکرد و سوابق تحویل"
                : "Unified hub for all punch, winding, packing press molds, brake dies, shear blades, and logs"}
            </p>
          </div>
        </div>
        <div className="relative w-60 sm:w-72">
          <MagnifyingGlass className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isFa ? "جستجو در ابزار و قالب..." : "Search tool or mold..."}
            className="h-8 ps-9 text-xs"
          />
        </div>
      </div>

      {/* Minimal Aligned Tool Cards Grid */}
      {loading ? (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 text-muted-foreground">
          <SpinnerGap className="size-7 animate-spin text-primary" />
          <span className="text-xs">{isFa ? "در حال بارگذاری ابزارآلات..." : "Loading tool suites..."}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((fam) => {
            const IconComp = getFamilyIcon(fam.id);
            const styles = getAccentStyles(fam.accent);
            return (
              <Card
                key={fam.id}
                onClick={() => router.push(fam.route)}
                className={cn(
                  "group flex h-full cursor-pointer flex-col overflow-hidden border border-border/60 bg-card transition-all duration-150 hover:border-foreground/25 hover:shadow-sm"
                )}
              >
                <CardHeader className="flex flex-1 flex-col gap-0 p-4 pb-3.5">
                  <div className="flex h-10 items-center justify-between gap-2">
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                        styles.icon
                      )}
                    >
                      <IconComp className="size-[18px]" weight="duotone" />
                    </div>
                    <Badge
                      variant="secondary"
                      className="h-5 whitespace-nowrap px-2 py-0 text-[11px] font-semibold tabular-nums"
                    >
                      {fam.count.toLocaleString(isFa ? "fa-IR" : "en-US")}
                    </Badge>
                  </div>

                  <CardTitle className="mt-3.5 line-clamp-2 min-h-[2.6rem] text-sm font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
                    {isFa ? fam.title_fa : fam.title_en}
                  </CardTitle>

                  <CardDescription className="mt-1.5 line-clamp-2 min-h-[2.25rem] text-xs leading-[1.125rem] text-muted-foreground">
                    {isFa ? fam.description_fa : fam.description_en}
                  </CardDescription>
                </CardHeader>

                <div className="mt-auto flex h-10 items-center justify-between border-t border-border/40 px-4 text-[11px] font-medium text-foreground/75 transition-colors group-hover:text-foreground">
                  <span>{isFa ? "ورود به بخش" : "Open Suite"}</span>
                  <ArrowIcon
                    className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                    weight="bold"
                  />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
