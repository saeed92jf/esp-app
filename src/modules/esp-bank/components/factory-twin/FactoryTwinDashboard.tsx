"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import {
  ArrowLeft,
  ArrowSquareOut,
  ArrowsLeftRight,
  Cpu,
  Crosshair,
  Factory,
  Shapes,
  SpinnerGap,
  Toolbox,
  Wrench,
  X,
} from "@phosphor-icons/react";
import type { EquipmentHubPayload } from "../EquipmentDashboardView";
import type { TwinMachine, TwinTool } from "./data/machines";

const FactoryTwinCanvas = dynamic(
  () => import("./FactoryTwinCanvas").then((mod) => mod.FactoryTwinCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
        <SpinnerGap className="size-7 animate-spin text-primary" />
        <span className="text-xs font-medium tracking-wide">Initializing 3D Factory Digital Twin...</span>
      </div>
    ),
  }
);

function SemiCircularGauge({
  label,
  completed,
  planned,
  color,
  isDark,
}: {
  label: string;
  completed: number;
  planned: number;
  color: string;
  isDark: boolean;
}) {
  const safePlanned = Math.max(1, planned);
  const pct = Math.max(0, Math.min(100, Math.round((completed / safePlanned) * 100)));
  const r = 34;
  const halfCirc = Math.PI * r;
  const offset = halfCirc - (pct / 100) * halfCirc;

  return (
    <div
      className={`flex flex-col items-center rounded-xl border px-2 py-2 ${
        isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-50/70"
      }`}
    >
      <svg width="90" height="54" viewBox="0 0 90 54">
        <path
          d="M 11 46 A 34 34 0 0 1 79 46"
          fill="none"
          stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(15,23,42,0.12)"}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M 11 46 A 34 34 0 0 1 79 46"
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={halfCirc}
          strokeDashoffset={offset}
        />
        <text
          x="45"
          y="42"
          textAnchor="middle"
          fill={isDark ? "#f8fafc" : "#0f172a"}
          fontSize="14"
          fontWeight="800"
        >
          {pct}%
        </text>
      </svg>
      <div className={`text-[10px] font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{label}</div>
      <div className={`text-[9px] tabular-nums ${isDark ? "text-white/60" : "text-slate-500"}`}>
        {completed} / {planned}
      </div>
    </div>
  );
}

interface LiveTwinMachine extends TwinMachine {
  route: string;
  location: string;
  linkedCount: number;
  group: "winding" | "punch" | "laser" | "press" | "weld";
  subtitle: string;
  imageUrl?: string | null;
  specs: { label: string; value: string }[];
}

export interface FactoryTwinDashboardProps {
  hubData: EquipmentHubPayload;
  isFa?: boolean;
  onNavigate?: (route: string) => void;
}

export function FactoryTwinDashboard({
  hubData,
  isFa = false,
  onNavigate,
}: FactoryTwinDashboardProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : false;

  const [groupFilter, setGroupFilter] = useState<"all" | "winding" | "punch" | "laser" | "press" | "weld">("all");
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const liveMachines = useMemo<LiveTwinMachine[]>(() => {
    const { summary, linked_machines, factory_tool_types, winding_by_machine } = hubData;
    const wByM = winding_by_machine || { "1": 0, "2": 0, "3": 0, "4": 0, unassigned: 0 };
    const byCode = new Map(linked_machines.map((m) => [m.code.toUpperCase(), m]));

    const wOkPct = summary.total_winding_tools
      ? Math.round((summary.winding_ok / summary.total_winding_tools) * 100)
      : 0;
    const stockPct = summary.total_factory_tools
      ? Math.round(((summary.total_factory_tools - summary.punch_die_low_stock) / summary.total_factory_tools) * 100)
      : 100;

    const punchToolBreakdown: TwinTool[] = factory_tool_types.slice(0, 5).map((t) => {
      const share = Math.max(15, Math.min(100, Math.round((t.count / Math.max(1, summary.total_factory_tools)) * 220)));
      return {
        id: `ft-${t.name}`,
        name: `${t.name} (${t.count})`,
        health: share,
        status: share < 30 ? "warning" : "healthy",
      };
    });

    const w1 = byCode.get("ESP-EQ-WIM-001");
    const w2 = byCode.get("ESP-EQ-WIM-002");
    const p1 = byCode.get("ESP-EQ-PUC-001");
    const p2 = byCode.get("ESP-EQ-PUC-002");
    const l1 = byCode.get("ESP-EQ-LZR-001");
    const l2 = byCode.get("ESP-EQ-ENL-001");
    const hpc = byCode.get("ESP-EQ-HPC-001");
    const p45_1 = byCode.get("ESP-EQ-P45-001");
    const p45_2 = byCode.get("ESP-EQ-P45-002");
    const p60_1 = byCode.get("ESP-EQ-P60-001");
    const p60_2 = byCode.get("ESP-EQ-P60-002");
    const p50_1 = byCode.get("ESP-EQ-P50-001");
    const p50_2 = byCode.get("ESP-EQ-P50-002");
    const p80 = byCode.get("ESP-EQ-P80-001");
    const p100 = byCode.get("ESP-EQ-P100-001");
    const hpr = byCode.get("ESP-EQ-HPR-001");
    const hpm = byCode.get("ESP-EQ-HPM-001");
    const pum = byCode.get("ESP-EQ-PUM-001");
    const vbm = byCode.get("ESP-EQ-VBM-001");
    const gcm = byCode.get("ESP-EQ-GCM-001");
    const d100 = byCode.get("ESP-EQ-D100-001");
    const suw = byCode.get("ESP-EQ-SUW-001");
    const spf = byCode.get("ESP-EQ-SPF-001");
    const rm1 = byCode.get("ESP-EQ-RM1-001");

    const buildSpecs = (m: typeof w1 | undefined, fallbackCode: string) => {
      const items: { label: string; value: string }[] = [];
      const add = (label: string, val: unknown) => {
        const s = String(val ?? "").trim();
        if (s) items.push({ label, value: s });
      };
      add(isFa ? "کد دستگاه" : "Code", m?.code || fallbackCode);
      add(isFa ? "شماره سند" : "Doc No", m?.doc_no);
      add(isFa ? "سازنده" : "Maker", m?.manufacturer);
      add(isFa ? "مدل" : "Model", m?.model);
      add(isFa ? "کشور" : "Origin", m?.origin);
      add(isFa ? "سالن" : "Hall", m?.location);
      add(isFa ? "کاربرد" : "Scope", m?.scope);
      add(isFa ? "قدرت" : "Power", m?.power);
      add(isFa ? "ظرفیت" : "Capacity", m?.capacity);
      add(isFa ? "ابعاد" : "Dimension", m?.dimension);
      add(isFa ? "وزن" : "Weight", m?.weight);
      add(isFa ? "سال ساخت" : "Year", m?.year);
      add(isFa ? "سریال" : "Serial", m?.serial_no);
      return items;
    };

    const buildWindingTools = (count: number, label: string): TwinTool[] => [
      { id: `${label}-cnt`, name: `${label} Tools (${count})`, health: count > 0 ? Math.min(100, Math.max(25, wOkPct)) : 0, status: count > 0 ? "healthy" : "critical" },
      { id: `${label}-ok`, name: `Ready / OK (${summary.winding_ok})`, health: wOkPct, status: wOkPct >= 60 ? "healthy" : "warning" },
      { id: `${label}-prof`, name: `Shared Profiles (${summary.total_profiles})`, health: 100, status: "healthy" },
    ];

    return [
      {
        id: "wim-1",
        code: "M1 • WIM-01",
        name: isFa ? w1?.name_fa || "دستگاه وایندینگ M1 (قطر بزرگ)" : "Winding M1 (Large Ø)",
        line: "Line 1",
        group: "winding",
        status: wByM["1"] > 0 ? "working" : "repair",
        efficiency: wByM["1"] > 0 ? Math.max(55, wOkPct) : 0,
        position: [-7.5, 0, -5.2],
        rotationY: 0,
        route: "/esp-bank/equipment/winding-tools",
        location: w1?.location || "Hall No. 1",
        subtitle: [w1?.manufacturer, w1?.model].filter(Boolean).join(" • ") || "ESP-EQ-WIM-001",
        imageUrl: w1?.image_url || null,
        linkedCount: wByM["1"],
        specs: buildSpecs(w1, "ESP-EQ-WIM-001"),
        tools: buildWindingTools(wByM["1"], "M1"),
      },
      {
        id: "wim-2",
        code: "M2 • WIM-02",
        name: isFa ? w2?.name_fa || "دستگاه وایندینگ M2 (قطر متوسط)" : "Winding M2 (Medium Ø)",
        line: "Line 1",
        group: "winding",
        status: wByM["2"] > 0 ? "working" : "repair",
        efficiency: wByM["2"] > 0 ? Math.max(50, wOkPct) : 0,
        position: [-2.5, 0, -5.2],
        rotationY: 0,
        route: "/esp-bank/equipment/winding-tools",
        location: w2?.location || "Hall No. 1",
        subtitle: [w2?.manufacturer, w2?.model].filter(Boolean).join(" • ") || "ESP-EQ-WIM-002",
        imageUrl: w2?.image_url || null,
        linkedCount: wByM["2"],
        specs: buildSpecs(w2, "ESP-EQ-WIM-002"),
        tools: buildWindingTools(wByM["2"], "M2"),
      },
      {
        id: "wim-3",
        code: "M3 • WIM-03",
        name: isFa ? "دستگاه وایندینگ M3 (قطر کوچک-متوسط)" : "Winding M3 (Small-Med Ø)",
        line: "Line 1",
        group: "winding",
        status: wByM["3"] > 0 ? "working" : "repair",
        efficiency: wByM["3"] > 0 ? Math.max(45, wOkPct) : 12,
        position: [2.5, 0, -5.2],
        rotationY: 0,
        route: "/esp-bank/equipment/winding-tools",
        location: "Hall No. 1",
        subtitle: `Unassigned pool: ${wByM.unassigned} tools`,
        imageUrl: w1?.image_url || null,
        linkedCount: wByM["3"],
        specs: buildSpecs(w1, "ESP-EQ-WIM-003"),
        tools: buildWindingTools(wByM["3"], "M3"),
      },
      {
        id: "wim-4",
        code: "M4 • WIM-04",
        name: isFa ? "دستگاه وایندینگ M4 (قطر کوچک)" : "Winding M4 (Compact Ø)",
        line: "Line 1",
        group: "winding",
        status: wByM["4"] > 0 ? "working" : "repair",
        efficiency: wByM["4"] > 0 ? Math.max(40, Math.min(85, wOkPct)) : 15,
        position: [7.5, 0, -5.2],
        rotationY: 0,
        route: "/esp-bank/equipment/winding-tools",
        location: "Hall No. 1",
        subtitle: "Compact diameter line",
        imageUrl: w2?.image_url || null,
        linkedCount: wByM["4"],
        specs: buildSpecs(w2, "ESP-EQ-WIM-004"),
        tools: buildWindingTools(wByM["4"], "M4"),
      },
      {
        id: "puc-1",
        code: "PUC-01",
        name: isFa ? p1?.name_fa || "پانچ CNC شماره ۱" : p1?.name_en || "CNC Punch Machine #1",
        line: "Line 2",
        group: "punch",
        status: summary.punch_die_low_stock > 50 ? "repair" : "working",
        efficiency: stockPct,
        position: [-6.6, 0, -0.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/punch-die",
        location: p1?.location || "Hall No. 3",
        subtitle: [p1?.manufacturer, p1?.model].filter(Boolean).join(" • ") || "ESP-EQ-PUC-001",
        imageUrl: p1?.image_url || null,
        linkedCount: summary.total_factory_tools,
        specs: buildSpecs(p1, "ESP-EQ-PUC-001"),
        tools: punchToolBreakdown,
      },
      {
        id: "puc-2",
        code: "PUC-02",
        name: isFa ? p2?.name_fa || "پانچ CNC شماره ۲" : p2?.name_en || "CNC Punch Machine #2",
        line: "Line 2",
        group: "punch",
        status: "working",
        efficiency: Math.max(70, stockPct),
        position: [-2.1, 0, -0.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/punch-die",
        location: p2?.location || "Hall No. 3",
        subtitle: [p2?.manufacturer, p2?.model].filter(Boolean).join(" • ") || "ESP-EQ-PUC-002",
        imageUrl: p2?.image_url || null,
        linkedCount: summary.total_factory_tools,
        specs: buildSpecs(p2, "ESP-EQ-PUC-002"),
        tools: punchToolBreakdown,
      },
      {
        id: "lzr-1",
        code: "LZR-01",
        name: isFa ? l1?.name_fa || "برش لیزر CNC" : l1?.name_en || "Laser Cutting CNC",
        line: "Line 2",
        group: "laser",
        status: summary.total_punch_laser_logs > 0 ? "working" : "repair",
        efficiency: summary.total_punch_laser_logs > 0 ? 86 : 42,
        position: [2.4, 0, -0.8],
        rotationY: 0,
        route: "/esp-bank/equipment/punch-laser-logs",
        location: l1?.location || "Hall No. 3",
        subtitle: l2 ? `Paired with ${l2.code}` : "ESP-EQ-LZR-001",
        imageUrl: l1?.image_url || l2?.image_url || null,
        linkedCount: summary.total_punch_laser_logs,
        specs: buildSpecs(l1 || l2, "ESP-EQ-LZR-001"),
        tools: [
          { id: "lzr-logs", name: `Laser/Punch Logs (${summary.total_punch_laser_logs})`, health: summary.total_punch_laser_logs > 0 ? 85 : 35, status: summary.total_punch_laser_logs > 0 ? "healthy" : "warning" },
          { id: "lzr-hand", name: `Tool Handovers (${summary.total_handovers})`, health: summary.total_handovers > 0 ? 80 : 40, status: "healthy" },
        ],
      },
      {
        id: "enl-1",
        code: "ENL-01",
        name: isFa ? l2?.name_fa || "حکاکی لیزری" : l2?.name_en || "Laser Engraving",
        line: "Line 2",
        group: "laser",
        status: "working",
        efficiency: 92,
        position: [6.8, 0, -0.8],
        rotationY: 0,
        route: "/esp-bank/equipment/punch-laser-logs",
        location: l2?.location || "Hall No. 3",
        subtitle: [l2?.manufacturer, l2?.model].filter(Boolean).join(" • ") || "ESP-EQ-ENL-001",
        imageUrl: l2?.image_url || null,
        linkedCount: summary.total_punch_laser_logs,
        specs: buildSpecs(l2, "ESP-EQ-ENL-001"),
        tools: [
          { id: "enl-lens", name: "F-Theta Lens", health: 94, status: "healthy" },
          { id: "enl-src", name: "Fiber Laser Source", health: 89, status: "healthy" },
        ],
      },
      // Line 3: BOHN Beige/Purple CNC Presses & Green Eccentric Power Presses
      {
        id: "p45-1",
        code: "P45-01",
        name: isFa ? p45_1?.name_fa || "پرس CNC BXP-45 شماره ۱" : "BOHN Power Press 45T #1",
        line: "Line 3",
        group: "press",
        status: "working",
        efficiency: 86,
        position: [-9.8, 0, 3.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: p45_1?.location || "Bottom Hall",
        subtitle: [p45_1?.manufacturer, p45_1?.model].filter(Boolean).join(" • ") || "ESP-EQ-P45-001",
        imageUrl: p45_1?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(p45_1, "ESP-EQ-P45-001"),
        tools: [
          { id: "p45-1-die", name: "45T Progressive Mold", health: 88, status: "healthy" },
          { id: "p45-1-cur", name: "Light Curtain Guard", health: 95, status: "healthy" },
        ],
      },
      {
        id: "p45-2",
        code: "P45-02",
        name: isFa ? p45_2?.name_fa || "پرس CNC BXP-45 شماره ۲" : "BOHN Power Press 45T #2",
        line: "Line 3",
        group: "press",
        status: "working",
        efficiency: 82,
        position: [-6.9, 0, 3.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: p45_2?.location || "Bottom Hall",
        subtitle: [p45_2?.manufacturer, p45_2?.model].filter(Boolean).join(" • ") || "ESP-EQ-P45-002",
        imageUrl: p45_2?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(p45_2, "ESP-EQ-P45-002"),
        tools: [
          { id: "p45-2-die", name: "45T Blanking Die", health: 84, status: "healthy" },
          { id: "p45-2-fed", name: "Coil Feeder Arm", health: 90, status: "healthy" },
        ],
      },
      {
        id: "p60-1",
        code: "P60-01",
        name: isFa ? p60_1?.name_fa || "پرس CNC BXP-60 شماره ۱" : "BOHN Power Press 60T #1",
        line: "Line 3",
        group: "press",
        status: "working",
        efficiency: 89,
        position: [-3.8, 0, 3.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: p60_1?.location || "Bottom Hall",
        subtitle: [p60_1?.manufacturer, p60_1?.model].filter(Boolean).join(" • ") || "ESP-EQ-P60-001",
        imageUrl: p60_1?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(p60_1, "ESP-EQ-P60-001"),
        tools: [
          { id: "p60-1-die", name: "60T Packing Ring Die", health: 91, status: "healthy" },
          { id: "p60-1-con", name: "Two-Hand Console", health: 96, status: "healthy" },
        ],
      },
      {
        id: "p60-2",
        code: "P60-02",
        name: isFa ? p60_2?.name_fa || "پرس CNC BXP-60 شماره ۲" : "BOHN Power Press 60T #2",
        line: "Line 3",
        group: "press",
        status: "working",
        efficiency: 85,
        position: [-0.6, 0, 3.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: p60_2?.location || "Bottom Hall",
        subtitle: [p60_2?.manufacturer, p60_2?.model].filter(Boolean).join(" • ") || "ESP-EQ-P60-002",
        imageUrl: p60_2?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(p60_2, "ESP-EQ-P60-002"),
        tools: [
          { id: "p60-2-die", name: "60T Forming Mold", health: 86, status: "healthy" },
          { id: "p60-2-cl", name: "Pneumatic Clutch", health: 88, status: "healthy" },
        ],
      },
      {
        id: "p50-1",
        code: "P50-01",
        name: isFa ? p50_1?.name_fa || "پرس ضربه‌ای ۵۰ تن شماره ۱" : "Power Press 50T #1",
        line: "Line 3",
        group: "press",
        status: "working",
        efficiency: 79,
        position: [2.5, 0, 3.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: p50_1?.location || "Bottom Hall",
        subtitle: [p50_1?.manufacturer, p50_1?.model].filter(Boolean).join(" • ") || "ESP-EQ-P50-001",
        imageUrl: p50_1?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(p50_1, "ESP-EQ-P50-001"),
        tools: [
          { id: "p50-1-fw", name: "Flywheel & Belt Drive", health: 82, status: "healthy" },
          { id: "p50-1-bol", name: "Red Bolster Die Set", health: 77, status: "healthy" },
        ],
      },
      {
        id: "p50-2",
        code: "P50-02",
        name: isFa ? p50_2?.name_fa || "پرس ضربه‌ای ۵۰ تن شماره ۲" : "Power Press 50T #2",
        line: "Line 3",
        group: "press",
        status: "working",
        efficiency: 83,
        position: [5.3, 0, 3.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: p50_2?.location || "Bottom Hall",
        subtitle: [p50_2?.manufacturer, p50_2?.model].filter(Boolean).join(" • ") || "ESP-EQ-P50-002",
        imageUrl: p50_2?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(p50_2, "ESP-EQ-P50-002"),
        tools: [
          { id: "p50-2-fw", name: "Blue Drive Motor", health: 85, status: "healthy" },
          { id: "p50-2-ram", name: "Red Ram Slide", health: 81, status: "healthy" },
        ],
      },
      {
        id: "p80-1",
        code: "P80-01",
        name: isFa ? p80?.name_fa || "پرس ضربه‌ای ۸۰ تن" : "Power Press 80T (BXP-80)",
        line: "Line 3",
        group: "press",
        status: "working",
        efficiency: 84,
        position: [8.2, 0, 3.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: p80?.location || "Bottom Hall",
        subtitle: [p80?.manufacturer, p80?.model].filter(Boolean).join(" • ") || "ESP-EQ-P80-001",
        imageUrl: p80?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(p80, "ESP-EQ-P80-001"),
        tools: [
          { id: "p80-gear", name: "Exposed Bull Gear", health: 84, status: "healthy" },
          { id: "p80-die", name: "80T Heavy Die Table", health: 80, status: "healthy" },
        ],
      },
      {
        id: "p100-1",
        code: "P100-01",
        name: isFa ? p100?.name_fa || "پرس ضربه‌ای ۱۰۰ تن" : p100?.name_en || "Power Press 100T",
        line: "Line 3",
        group: "press",
        status: "working",
        efficiency: 81,
        position: [11.2, 0, 3.8],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: p100?.location || "Bottom Hall",
        subtitle: [p100?.manufacturer, p100?.model].filter(Boolean).join(" • ") || "ESP-EQ-P100-001",
        imageUrl: p100?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(p100, "ESP-EQ-P100-001"),
        tools: [
          { id: "p100-fw", name: "Clutch & Flywheel", health: 83, status: "healthy" },
          { id: "p100-bol", name: "Press Die Bolster", health: 78, status: "healthy" },
        ],
      },
      // Line 4: Hydraulic Presses & Press Brake
      {
        id: "hpc-1",
        code: "HPC-01",
        name: isFa ? hpc?.name_fa || "پرس برک هیدرولیک CNC" : hpc?.name_en || "CNC Hydraulic Press Brake",
        line: "Line 4",
        group: "press",
        status: "working",
        efficiency: 87,
        position: [-7.5, 0, 7.9],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/press-brake-dies",
        location: hpc?.location || "Hall No. 3",
        subtitle: [hpc?.manufacturer, hpc?.model].filter(Boolean).join(" • ") || "ESP-EQ-HPC-001",
        imageUrl: hpc?.image_url || null,
        linkedCount: 14,
        specs: buildSpecs(hpc, "ESP-EQ-HPC-001"),
        tools: [
          { id: "hpc-die", name: "V-Die & Bending Blade", health: 88, status: "healthy" },
          { id: "hpc-hyd", name: "Hydraulic Ram Cylinders", health: 91, status: "healthy" },
        ],
      },
      {
        id: "hpr-1",
        code: "HPR-01",
        name: isFa ? hpr?.name_fa || "پرس هیدرولیک ۱۰۰ تن (آبی)" : "Hydraulic Press 100T (H-Frame)",
        line: "Line 4",
        group: "press",
        status: "working",
        efficiency: 90,
        position: [-3.7, 0, 7.9],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: hpr?.location || "Bottom Hall",
        subtitle: [hpr?.manufacturer, hpr?.model].filter(Boolean).join(" • ") || "ESP-EQ-HPR-001",
        imageUrl: hpr?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(hpr, "ESP-EQ-HPR-001"),
        tools: [
          { id: "hpr-cyl", name: "100T Hydraulic Ram", health: 92, status: "healthy" },
          { id: "hpr-blk", name: "V-Block Bolster Pair", health: 89, status: "healthy" },
        ],
      },
      {
        id: "hpm-1",
        code: "HPM-01",
        name: isFa ? hpm?.name_fa || "پرس برک هیدرولیک (نارنجی)" : "Hydraulic Portal Press (E-PB010)",
        line: "Line 4",
        group: "press",
        status: "working",
        efficiency: 88,
        position: [0.2, 0, 7.9],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/press-brake-dies",
        location: hpm?.location || "Hall No. 1",
        subtitle: [hpm?.manufacturer, hpm?.model].filter(Boolean).join(" • ") || "ESP-EQ-HPM-001",
        imageUrl: hpm?.image_url || null,
        linkedCount: 14,
        specs: buildSpecs(hpm, "ESP-EQ-HPM-001"),
        tools: [
          { id: "hpm-cyl", name: "Twin Chrome Cylinders", health: 90, status: "healthy" },
          { id: "hpm-jaw", name: "Red Clamping Jaws", health: 86, status: "healthy" },
        ],
      },
      {
        id: "pum-1",
        code: "PUM-01",
        name: isFa ? pum?.name_fa || "پرس رومیزی هیدرولیک" : "Bench Hydraulic Press (E-PB002)",
        line: "Line 4",
        group: "press",
        status: "working",
        efficiency: 92,
        position: [3.8, 0, 7.9],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/press-brake-dies",
        location: pum?.location || "Hall No. 1",
        subtitle: [pum?.manufacturer, pum?.model].filter(Boolean).join(" • ") || "ESP-EQ-PUM-001",
        imageUrl: pum?.image_url || null,
        linkedCount: 14,
        specs: buildSpecs(pum, "ESP-EQ-PUM-001"),
        tools: [
          { id: "pum-cyl", name: "Top Hydraulic Piston", health: 93, status: "healthy" },
          { id: "pum-pak", name: "Blue Power Pack", health: 90, status: "healthy" },
        ],
      },
      {
        id: "vbm-1",
        code: "VBM-01",
        name: isFa ? vbm?.name_fa || "پرس غلتکی هیدرولیک" : "Twin-Cylinder Roller Press",
        line: "Line 4",
        group: "press",
        status: "working",
        efficiency: 86,
        position: [7.1, 0, 7.9],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        location: vbm?.location || "Hall No. 1",
        subtitle: [vbm?.manufacturer, vbm?.model].filter(Boolean).join(" • ") || "ESP-EQ-VBM-001",
        imageUrl: vbm?.image_url || null,
        linkedCount: 16,
        specs: buildSpecs(vbm, "ESP-EQ-VBM-001"),
        tools: [
          { id: "vbm-rol", name: "Chrome Roller Set", health: 87, status: "healthy" },
          { id: "vbm-cyl", name: "Dual Pressure Cylinders", health: 91, status: "healthy" },
        ],
      },
      // Line 5: Shear, Drilling, Welding & Rolling
      {
        id: "gcm-1",
        code: "GCM-01",
        name: isFa ? gcm?.name_fa || "گیوتین CNC" : gcm?.name_en || "CNC Guillotine Shear",
        line: "Line 5",
        group: "press",
        status: "working",
        efficiency: 90,
        position: [-7.5, 0, 12.1],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/shear-blades",
        location: gcm?.location || "Hall No. 3",
        subtitle: [gcm?.manufacturer, gcm?.model].filter(Boolean).join(" • ") || "ESP-EQ-GCM-001",
        imageUrl: gcm?.image_url || null,
        linkedCount: 6,
        specs: buildSpecs(gcm, "ESP-EQ-GCM-001"),
        tools: [
          { id: "gcm-bld", name: "Shear Blade Set", health: 86, status: "healthy" },
          { id: "gcm-bg", name: "CNC Backgauge", health: 93, status: "healthy" },
        ],
      },
      {
        id: "d100-1",
        code: "D100-01",
        name: isFa ? d100?.name_fa || "دریل CNC تخت" : d100?.name_en || "Flat CNC Drilling",
        line: "Line 5",
        group: "weld",
        status: "working",
        efficiency: 85,
        position: [-3.2, 0, 12.1],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-tools/drilling-tooling",
        location: d100?.location || "Bottom Hall",
        subtitle: [d100?.manufacturer, d100?.model].filter(Boolean).join(" • ") || "ESP-EQ-D100-001",
        imageUrl: d100?.image_url || null,
        linkedCount: 28,
        specs: buildSpecs(d100, "ESP-EQ-D100-001"),
        tools: [
          { id: "d100-sp", name: "CNC Drill Spindle", health: 84, status: "healthy" },
          { id: "d100-tbl", name: "T-Slot Clamp Bed", health: 92, status: "healthy" },
        ],
      },
      {
        id: "suw-1",
        code: "SUW-01",
        name: isFa ? suw?.name_fa || "جوش زیرپودری ستون و بوم" : suw?.name_en || "Column & Boom Welding",
        line: "Line 5",
        group: "weld",
        status: "working",
        efficiency: 88,
        position: [1.2, 0, 12.1],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-machine",
        location: suw?.location || "Hall No. 2",
        subtitle: [suw?.manufacturer, suw?.model].filter(Boolean).join(" • ") || "ESP-EQ-SUW-001",
        imageUrl: suw?.image_url || null,
        linkedCount: summary.total_handovers,
        specs: buildSpecs(suw, "ESP-EQ-SUW-001"),
        tools: [
          { id: "suw-hd", name: "SAW Welding Head", health: 89, status: "healthy" },
          { id: "suw-bm", name: "Telescopic Boom", health: 86, status: "healthy" },
        ],
      },
      {
        id: "spf-1",
        code: "SPF-01",
        name: isFa ? spf?.name_fa || "جوش نقطه‌ای ثابت" : spf?.name_en || "Fixed Spot Welding",
        line: "Line 5",
        group: "weld",
        status: "working",
        efficiency: 91,
        position: [4.9, 0, 12.1],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-machine",
        location: spf?.location || "Hall No. 1",
        subtitle: [spf?.manufacturer, spf?.model].filter(Boolean).join(" • ") || "ESP-EQ-SPF-001",
        imageUrl: spf?.image_url || null,
        linkedCount: summary.total_handovers,
        specs: buildSpecs(spf, "ESP-EQ-SPF-001"),
        tools: [
          { id: "spf-tip", name: "Copper Electrode Pair", health: 84, status: "healthy" },
          { id: "spf-cyl", name: "Pneumatic Clamp Cylinder", health: 93, status: "healthy" },
        ],
      },
      {
        id: "rm1-1",
        code: "RM1-01",
        name: isFa ? rm1?.name_fa || "دستگاه نورد ورق" : rm1?.name_en || "Plate Rolling Machine",
        line: "Line 5",
        group: "press",
        status: "working",
        efficiency: 86,
        position: [8.5, 0, 12.1],
        rotationY: 0,
        route: "/esp-bank/equipment/factory-machine",
        location: rm1?.location || "Hall No. 2",
        subtitle: [rm1?.manufacturer, rm1?.model].filter(Boolean).join(" • ") || "ESP-EQ-RM1-001",
        imageUrl: rm1?.image_url || null,
        linkedCount: summary.total_handovers,
        specs: buildSpecs(rm1, "ESP-EQ-RM1-001"),
        tools: [
          { id: "rm1-roll", name: "3-Roll Pyramid Set", health: 90, status: "healthy" },
          { id: "rm1-drv", name: "Gear Drive Motor", health: 88, status: "healthy" },
        ],
      },
    ];
  }, [hubData, isFa]);

  const visibleMachines = useMemo(
    () => (groupFilter === "all" ? liveMachines : liveMachines.filter((m) => m.group === groupFilter)),
    [liveMachines, groupFilter]
  );

  const focusedMachine = liveMachines.find((m) => m.id === focusedId) || null;
  const { summary } = hubData;

  const glass = isDark
    ? "border-white/10 bg-[#0d1513]/80 text-white"
    : "border-slate-200/90 bg-white/85 text-slate-900 shadow-sm";
  const mutedText = isDark ? "text-white/65" : "text-slate-500";
  const divider = isDark ? "border-white/10" : "border-slate-200";

  return (
    <div
      dir="ltr"
      className="relative h-full min-h-[420px] w-full overflow-hidden bg-transparent"
    >
      {/* Borderless transparent 3D Canvas fading completely into the real page background */}
      <div
        className="absolute inset-0"
        style={{
          WebkitMaskImage: "radial-gradient(ellipse 84% 82% at 50% 50%, #000 56%, transparent 98%)",
          maskImage: "radial-gradient(ellipse 84% 82% at 50% 50%, #000 56%, transparent 98%)",
        }}
      >
        {mounted ? (
          <FactoryTwinCanvas
            machines={visibleMachines}
            selectedMachineId={focusedId}
            focusedMachine={focusedMachine}
            isDark={isDark}
            onSelectMachine={(m) => setFocusedId(m.id)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <SpinnerGap className="size-7 animate-spin text-primary" />
            <span className="text-xs font-medium tracking-wide">
              {isFa ? "در حال بارگذاری محیط سه‌بعدی کارخانه..." : "Initializing 3D Factory Digital Twin..."}
            </span>
          </div>
        )}
      </div>

      {/* Floating Glassmorphic HUD */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-4">
        {/* Top Bar: Back button (when solo-focused) OR Filter Pills + Direct Navigation */}
        <div className="flex items-center justify-between gap-2">
          {focusedMachine ? (
            <button
              type="button"
              onClick={() => setFocusedId(null)}
              className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold backdrop-blur-xl transition-colors cursor-pointer ${glass} hover:border-emerald-500/50`}
            >
              <ArrowLeft className="size-3.5" />
              <span>{isFa ? "بازگشت به همه ماشین‌ها" : "Back to All Machines"}</span>
            </button>
          ) : (
            <div className={`pointer-events-auto mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 py-1.5 backdrop-blur-xl ${glass}`}>
              <div className="flex flex-wrap items-center gap-1">
                {[
                  { id: "all" as const, label: isFa ? "همه (26)" : "All (26)" },
                  { id: "winding" as const, label: isFa ? "وایندینگ (4)" : "Winding (4)" },
                  { id: "punch" as const, label: isFa ? "پانچ (2)" : "Punch (2)" },
                  { id: "laser" as const, label: isFa ? "لیزر (2)" : "Laser (2)" },
                  { id: "press" as const, label: isFa ? "پرس، برش و نورد (15)" : "Press & Roll (15)" },
                  { id: "weld" as const, label: isFa ? "دریل و جوش (3)" : "Drill & Weld (3)" },
                ].map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setGroupFilter(btn.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      groupFilter === btn.id
                        ? isDark
                          ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/40"
                          : "bg-emerald-500/15 text-emerald-700 border border-emerald-500/40"
                        : `${mutedText} border border-transparent hover:bg-black/5 dark:hover:bg-white/10`
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {onNavigate && (
                <div className="hidden items-center gap-1 md:flex">
                  {[
                    { label: isFa ? "ماشین‌آلات" : "Machines", href: "/esp-bank/equipment/factory-machine" },
                    { label: isFa ? "ابزارآلات" : "Factory Tools", href: "/esp-bank/equipment/factory-tools" },
                  ].map((lnk) => (
                    <button
                      key={lnk.href}
                      type="button"
                      onClick={() => onNavigate(lnk.href)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        isDark
                          ? "border-white/10 bg-white/[0.04] text-white/80 hover:border-emerald-400/40 hover:bg-emerald-400/15 hover:text-emerald-300"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-500/40 hover:bg-emerald-50 hover:text-emerald-700"
                      }`}
                    >
                      <span>{lnk.label}</span>
                      <ArrowSquareOut className="size-3" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom & Side Panels */}
        <div className="flex min-h-0 flex-1 items-end justify-between gap-3 pt-3">
          {/* Left Column (hidden in solo mode so machine takes center-left stage) */}
          {!focusedMachine ? (
            <div className="hidden flex-col gap-2.5 sm:flex">
              <div className={`pointer-events-auto w-56 rounded-2xl border p-3 backdrop-blur-xl ${glass}`}>
                <div className={`mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>
                  <Cpu className="size-3.5" weight="duotone" />
                  <span>{isFa ? "آمار زنده کارخانه" : "Live Bank Overview"}</span>
                </div>
                <div className="space-y-1 text-xs">
                  {[
                    { icon: Factory, label: isFa ? "کل ماشین‌آلات" : "Total Machines", val: summary.total_machines, color: isDark ? "text-emerald-400/80" : "text-emerald-600", href: "/esp-bank/equipment/factory-machine" },
                    { icon: Toolbox, label: isFa ? "پانچ و دای" : "Punch & Die", val: summary.total_factory_tools, color: isDark ? "text-cyan-400/90" : "text-cyan-600", href: "/esp-bank/equipment/factory-tools/punch-die" },
                    { icon: Wrench, label: isFa ? "ابزار وایندینگ" : "Winding Tools", val: summary.total_winding_tools, color: isDark ? "text-emerald-400/90" : "text-emerald-600", href: "/esp-bank/equipment/winding-tools" },
                    { icon: Shapes, label: isFa ? "پروفیل‌ها" : "Profiles", val: summary.total_profiles, color: isDark ? "text-orange-400/90" : "text-orange-600", href: "/esp-bank/equipment/winding-tools" },
                    { icon: Crosshair, label: isFa ? "کارکرد پانچ/لیزر" : "Laser/Punch Logs", val: summary.total_punch_laser_logs, color: isDark ? "text-amber-400/90" : "text-amber-600", href: "/esp-bank/equipment/punch-laser-logs" },
                    { icon: ArrowsLeftRight, label: isFa ? "تحویل ابزار" : "Tool Handovers", val: summary.total_handovers, color: isDark ? "text-sky-400/90" : "text-sky-600", href: "/esp-bank/equipment/tool-handovers" },
                  ].map((row) => {
                    const IconComp = row.icon;
                    return (
                      <button
                        key={row.label}
                        type="button"
                        onClick={() => onNavigate?.(row.href)}
                        className={`flex w-full items-center justify-between rounded-lg px-1.5 py-1 text-start transition-colors cursor-pointer ${
                          isDark ? "hover:bg-white/10" : "hover:bg-slate-100"
                        }`}
                      >
                        <span className={`flex items-center gap-1.5 ${mutedText}`}>
                          <IconComp className={`size-3.5 ${row.color}`} />
                          <span>{row.label}</span>
                        </span>
                        <span className="flex items-center gap-1 font-bold tabular-nums">
                          {row.val}
                          <ArrowSquareOut className="size-2.5 opacity-45" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`pointer-events-auto w-56 rounded-2xl border p-3 backdrop-blur-xl ${glass}`}>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider opacity-80">
                  {isFa ? "آمادگی ابزارها" : "Readiness Gauges"}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <SemiCircularGauge
                    label="Winding OK"
                    completed={summary.winding_ok}
                    planned={summary.total_winding_tools}
                    color="#22c55e"
                    isDark={isDark}
                  />
                  <SemiCircularGauge
                    label="Punch Stock"
                    completed={Math.max(0, summary.total_factory_tools - summary.punch_die_low_stock)}
                    planned={summary.total_factory_tools}
                    color="#f97316"
                    isDark={isDark}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div />
          )}

          {/* Right Column: Solo Expanded Machine Card (with Real Photo + Tools + Links) OR Summary Bar */}
          <div className="flex flex-col items-end gap-2.5">
            {focusedMachine ? (
              <div className={`pointer-events-auto flex max-h-[calc(100dvh-210px)] w-[390px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border p-4 backdrop-blur-xl shadow-2xl ${glass}`}>
                <div className={`flex shrink-0 items-start justify-between gap-2 border-b pb-2.5 ${divider}`}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: focusedMachine.status === "repair" ? "#f97316" : "#22c55e",
                          boxShadow: `0 0 8px ${focusedMachine.status === "repair" ? "#f97316" : "#22c55e"}`,
                        }}
                      />
                      <span className="font-mono text-xs font-bold">{focusedMachine.code}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${isDark ? "bg-white/10 text-white/75" : "bg-slate-100 text-slate-600"}`}>
                        {focusedMachine.location}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-base font-extrabold">{focusedMachine.name}</div>
                    <div className={`truncate text-[11px] ${mutedText}`}>{focusedMachine.subtitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFocusedId(null)}
                    className={`rounded-md p-1 transition-colors cursor-pointer ${isDark ? "text-white/50 hover:bg-white/10 hover:text-white" : "text-slate-400 hover:bg-slate-100 hover:text-slate-800"}`}
                    aria-label="Close machine details"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* Scrollable Body: Photo + Full Machine Specs + Tools */}
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto py-2.5 pe-0.5">
                  {focusedMachine.imageUrl && (
                    <div className={`flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border p-2 ${isDark ? "border-white/10 bg-white/95" : "border-slate-200 bg-white"}`}>
                      <img
                        src={focusedMachine.imageUrl}
                        alt={focusedMachine.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}

                  {/* Full Machine Specifications pulled from factory_machines */}
                  {focusedMachine.specs.length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      {focusedMachine.specs.map((sp) => (
                        <div
                          key={sp.label}
                          className={`rounded-lg border px-2 py-1.5 ${
                            isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-50/80"
                          }`}
                        >
                          <div className={`text-[9px] uppercase tracking-wider ${mutedText}`}>{sp.label}</div>
                          <div className="truncate font-semibold">{sp.value}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className={mutedText}>
                      {isFa ? "ابزارهای متصل:" : "Linked Tools:"}{" "}
                      <strong className={`tabular-nums ${isDark ? "text-white" : "text-slate-900"}`}>{focusedMachine.linkedCount}</strong>
                    </span>
                    <span className={`tabular-nums font-bold ${focusedMachine.status === "repair" ? "text-orange-500" : "text-emerald-500"}`}>
                      {focusedMachine.efficiency}% OK
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {focusedMachine.tools.map((tool) => {
                      const barColor = tool.status === "critical" ? "#f97316" : tool.status === "warning" ? "#eab308" : "#22c55e";
                      return (
                        <div key={tool.id} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="truncate opacity-85">{tool.name}</span>
                            <span className="tabular-nums font-semibold" style={{ color: barColor }}>
                              {tool.health}%
                            </span>
                          </div>
                          <div className={`h-1.5 w-full overflow-hidden rounded-full ${isDark ? "bg-white/10" : "bg-slate-200"}`}>
                            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${tool.health}%`, backgroundColor: barColor }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {onNavigate && (
                  <div className="mt-3 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigate(focusedMachine.route)}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        isDark
                          ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300 hover:bg-emerald-400/25"
                          : "border-emerald-600/30 bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      <span>{isFa ? "ورود به بانک ابزار این دستگاه" : "Open Linked Tool Bank"}</span>
                      <ArrowSquareOut className="size-3.5" />
                    </button>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onNavigate("/esp-bank/equipment/factory-machine")}
                        className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                          isDark ? "border-white/15 bg-white/[0.04] text-white/80 hover:bg-white/10" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <Factory className="size-3" />
                        <span>{isFa ? "لیست ماشین‌ها" : "Machines"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate("/esp-bank/equipment/factory-tools")}
                        className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                          isDark ? "border-white/15 bg-white/[0.04] text-white/80 hover:bg-white/10" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <Toolbox className="size-3" />
                        <span>{isFa ? "هاب ابزارآلات" : "Tool Suites"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className={`pointer-events-auto w-72 rounded-2xl border p-2.5 backdrop-blur-xl ${glass}`}>
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  {[
                    { label: isFa ? "ماشین" : "Machines", value: summary.total_machines, color: isDark ? "text-white" : "text-slate-900" },
                    { label: isFa ? "وایندینگ" : "Winding", value: summary.total_winding_tools, color: isDark ? "text-emerald-400" : "text-emerald-600" },
                    { label: isFa ? "پانچ" : "Punch", value: summary.total_factory_tools, color: isDark ? "text-cyan-400" : "text-cyan-600" },
                    { label: isFa ? "تعمیر" : "Repair", value: summary.winding_repair, color: isDark ? "text-orange-400" : "text-orange-600" },
                  ].map((item) => (
                    <div key={item.label} className={`rounded-lg border px-1 py-1.5 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-50"}`}>
                      <div className={`text-sm font-extrabold tabular-nums ${item.color}`}>{item.value}</div>
                      <div className={`text-[9px] ${mutedText}`}>{item.label}</div>
                    </div>
                  ))}
                </div>
                <div className={`mt-1.5 text-center text-[10px] ${mutedText}`}>
                  {isFa ? "روی هر ماشین کلیک کنید تا زوم و جزئیات کامل نمایش داده شود" : "Click any machine to zoom in solo with photo & tools"}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
