"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { SpinnerGap } from "@phosphor-icons/react";
import { Card } from "@/components/ui/card";
import { getAuthToken } from "@/lib/auth/token-storage";
import { FactoryTwinDashboard } from "./factory-twin/FactoryTwinDashboard";

export interface EquipmentHubSummary {
  total_machines: number;
  total_machine_categories: number;
  total_factory_tools: number;
  total_winding_tools: number;
  total_profiles: number;
  total_tools_combined: number;
  linked_machines_count: number;
  winding_ok: number;
  winding_repair: number;
  winding_not_ok: number;
  punch_die_low_stock: number;
  total_punch_laser_logs: number;
  total_handovers: number;
}

export interface EquipmentToolFamily {
  id: string;
  title_en: string;
  title_fa: string;
  description_en: string;
  description_fa: string;
  route: string;
  count: number;
  secondary_count: number;
  secondary_label_en: string;
  secondary_label_fa: string;
  accent: string;
  linked_machines: string[];
}

export interface LinkedMachineItem {
  id: string;
  code: string;
  doc_no?: string;
  name_en: string;
  name_fa: string;
  category: string;
  location: string;
  manufacturer: string;
  model: string;
  origin?: string;
  scope?: string;
  serial_no?: string;
  year?: string | number;
  power?: string;
  capacity?: string;
  dimension?: string;
  weight?: string;
  image_url?: string | null;
  tool_family_id: string;
  tool_route: string;
  linked_tools_count: number;
  link_label_en: string;
  link_label_fa: string;
}

export interface EquipmentHubPayload {
  summary: EquipmentHubSummary;
  winding_by_machine?: {
    "1": number;
    "2": number;
    "3": number;
    "4": number;
    unassigned: number;
  };
  tool_families: EquipmentToolFamily[];
  linked_machines: LinkedMachineItem[];
  machine_categories: { name: string; count: number }[];
  locations: { name: string; count: number }[];
  factory_tool_types: { name: string; count: number }[];
}

export function EquipmentDashboardView(_props: { titleOverride?: string } = {}) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const router = useRouter();

  const [data, setData] = useState<EquipmentHubPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load equipment hub");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex h-[calc(100dvh-160px)] min-h-[460px] w-full flex-col items-center justify-center gap-2 bg-transparent text-muted-foreground">
        <SpinnerGap className="size-7 animate-spin text-primary" />
        <span className="text-xs font-medium">
          {isFa ? "در حال بارگذاری محیط سه‌بعدی کارخانه..." : "Loading 3D Factory Digital Twin..."}
        </span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center">
        <p className="text-sm font-medium text-destructive">{error || "Data unavailable"}</p>
      </Card>
    );
  }

  return (
    <div className="h-[calc(100dvh-160px)] min-h-[480px] w-full animate-in fade-in duration-150">
      <FactoryTwinDashboard
        hubData={data}
        isFa={isFa}
        onNavigate={(href) => router.push(href)}
      />
    </div>
  );
}
