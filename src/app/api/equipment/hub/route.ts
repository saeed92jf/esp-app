import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";

export const dynamic = "force-dynamic";

function resolveDataDir(): string | null {
  const candidates = [
    process.env.ESP_DATA_DIR || "",
    "D:\\ESP_DATA\\live\\data",
    "/app/data_store",
  ].filter(Boolean);
  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return dir;
    } catch {}
  }
  return null;
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf-8").replace(/^\uFEFF/, "");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function buildFallbackHubPayload() {
  const dataDir = resolveDataDir();
  if (!dataDir) return null;

  const machines = readJsonFile<Array<Record<string, unknown>>>(path.join(dataDir, "factory_machines.json"), []);
  const factoryTools = readJsonFile<Array<Record<string, unknown>>>(path.join(dataDir, "factory_tools.json"), []);
  const windingData = readJsonFile<{ tools?: Array<Record<string, unknown>>; profiles?: Array<Record<string, unknown>> }>(
    path.join(dataDir, "winding_tools.json"),
    { tools: [], profiles: [] }
  );
  const windingTools = windingData.tools || [];
  const profiles = windingData.profiles || [];
  const punchLogs = readJsonFile<Array<Record<string, unknown>>>(path.join(dataDir, "punch_laser_logs.json"), []);
  const handovers = readJsonFile<Array<Record<string, unknown>>>(path.join(dataDir, "tool_handovers.json"), []);

  const catMap = new Map<string, number>();
  const locMap = new Map<string, number>();
  for (const m of machines) {
    const cat = String(m.category || "Other").trim() || "Other";
    const loc = String(m.location_factory || "Unassigned").trim() || "Unassigned";
    catMap.set(cat, (catMap.get(cat) || 0) + 1);
    locMap.set(loc, (locMap.get(loc) || 0) + 1);
  }

  const windingByMachine = new Map<string, number>();
  let wOk = 0;
  let wRepair = 0;
  let wNotOk = 0;
  for (const t of windingTools) {
    if (t.machineNo != null) {
      const k = String(t.machineNo);
      windingByMachine.set(k, (windingByMachine.get(k) || 0) + 1);
    }
    const st = String(t.status || "").toLowerCase();
    if (st === "ok") wOk++;
    else if (st.includes("repair")) wRepair++;
    else if (st.includes("not")) wNotOk++;
  }

  const ftTypeMap = new Map<string, number>();
  for (const t of factoryTools) {
    const k = String(t.tool_type || "OTHER").trim() || "OTHER";
    ftTypeMap.set(k, (ftTypeMap.get(k) || 0) + 1);
  }

  const linkedMachines: Array<Record<string, unknown>> = [];
  for (const m of machines) {
    const code = String(m.code || "").trim().toUpperCase();
    let toolFamilyId = "";
    let toolRoute = "";
    let linkedCount = 0;
    let linkLabelEn = "";
    let linkLabelFa = "";

    if (code === "ESP-EQ-WIM-001") {
      toolFamilyId = "winding-tools";
      toolRoute = "/esp-bank/equipment/winding-tools";
      linkedCount = windingByMachine.get("1") || 0;
      linkLabelEn = "Winding Tools (M1)";
      linkLabelFa = "ابزارهای وایندینگ (دستگاه ۱)";
    } else if (code === "ESP-EQ-WIM-002") {
      toolFamilyId = "winding-tools";
      toolRoute = "/esp-bank/equipment/winding-tools";
      linkedCount = windingByMachine.get("2") || 0;
      linkLabelEn = "Winding Tools (M2)";
      linkLabelFa = "ابزارهای وایندینگ (دستگاه ۲)";
    } else if (code === "ESP-EQ-PUC-001" || code === "ESP-EQ-PUC-002") {
      toolFamilyId = "punch-die-tools";
      toolRoute = "/esp-bank/equipment/factory-tools/punch-die";
      linkedCount = factoryTools.length;
      linkLabelEn = "CNC Punch & Die Tools";
      linkLabelFa = "ابزارهای پانچ و دای CNC";
    } else if (code === "ESP-EQ-LZR-001" || code === "ESP-EQ-ENL-001") {
      toolFamilyId = "punch-laser-logs";
      toolRoute = "/esp-bank/equipment/punch-laser-logs";
      linkedCount = punchLogs.length;
      linkLabelEn = "Punch & Laser Logs";
      linkLabelFa = "گزارش کارکرد پانچ و لیزر";
    } else if (
      code === "ESP-EQ-HPC-001" ||
      code === "ESP-EQ-HPM-001" ||
      code === "ESP-EQ-PUM-001"
    ) {
      toolFamilyId = "press-brake-dies";
      toolRoute = "/esp-bank/equipment/factory-tools/press-brake-dies";
      linkedCount = handovers.length;
      linkLabelEn = "Press Brake V-Dies & Blades";
      linkLabelFa = "سنبه و ماتریس پرس برک";
    } else if (
      code === "ESP-EQ-P45-001" ||
      code === "ESP-EQ-P45-002" ||
      code === "ESP-EQ-P50-001" ||
      code === "ESP-EQ-P50-002" ||
      code === "ESP-EQ-P60-001" ||
      code === "ESP-EQ-P60-002" ||
      code === "ESP-EQ-P80-001" ||
      code === "ESP-EQ-P100-001" ||
      code === "ESP-EQ-HPR-001" ||
      code === "ESP-EQ-VBM-001"
    ) {
      toolFamilyId = "packing-press-dies";
      toolRoute = "/esp-bank/equipment/factory-tools/packing-press-dies";
      linkedCount = handovers.length;
      linkLabelEn = "Press Dies & Molds";
      linkLabelFa = "قالب‌ها و ابزار پرس";
    } else if (
      code === "ESP-EQ-GCM-001" ||
      code === "ESP-EQ-D100-001" ||
      code === "ESP-EQ-SUW-001" ||
      code === "ESP-EQ-SPF-001" ||
      code === "ESP-EQ-RM1-001"
    ) {
      toolFamilyId = "tool-handovers";
      toolRoute = "/esp-bank/equipment/factory-machine";
      linkedCount = handovers.length;
      linkLabelEn = "Workshop Equipment Bank";
      linkLabelFa = "بانک ماشین‌آلات کارگاه";
    }

    if (toolFamilyId) {
      linkedMachines.push({
        id: m.id || code,
        code,
        doc_no: m.doc_no || "",
        name_en: m.name_en || code,
        name_fa: m.name_fa || m.name_en || code,
        category: m.category || "",
        location: m.location_factory || "",
        manufacturer: m.manufacturer || "",
        model: m.model || "",
        origin: m.origin || "",
        scope: m.scope || "",
        serial_no: m.serial_no || "",
        year: m.year || m.mfg_year || "",
        power: m.power || "",
        capacity: m.capacity || "",
        dimension: m.dimension || "",
        weight: m.weight || "",
        image_url: m.image_url || null,
        tool_family_id: toolFamilyId,
        tool_route: toolRoute,
        linked_tools_count: linkedCount,
        link_label_en: linkLabelEn,
        link_label_fa: linkLabelFa,
      });
    }
  }

  return {
    summary: {
      total_machines: machines.length,
      total_machine_categories: catMap.size,
      total_factory_tools: factoryTools.length,
      total_winding_tools: windingTools.length,
      total_profiles: profiles.length,
      total_tools_combined: factoryTools.length + windingTools.length,
      linked_machines_count: linkedMachines.length,
      winding_ok: wOk,
      winding_repair: wRepair,
      winding_not_ok: wNotOk,
      punch_die_low_stock: 0,
      total_punch_laser_logs: punchLogs.length,
      total_handovers: handovers.length,
    },
    winding_by_machine: {
      "1": windingByMachine.get("1") || 0,
      "2": windingByMachine.get("2") || 0,
      "3": windingByMachine.get("3") || 0,
      "4": windingByMachine.get("4") || 0,
      unassigned: windingTools.filter((t) => t.machineNo == null).length,
    },
    tool_families: [
      {
        id: "punch-die-tools",
        title_en: "CNC Punch & Die Tools",
        title_fa: "ابزارهای پانچ و دای CNC",
        description_en: "Complete bank of turret punches, dies, strippers, holders, and accessories with stock status and CAD drawings.",
        description_fa: "بانک کامل ابزارهای پانچ، دای، استریپر، هولدر و متعلقات همراه با وضعیت موجودی و نقشه‌های فنی.",
        route: "/esp-bank/equipment/factory-tools/punch-die",
        count: factoryTools.length,
        secondary_count: 0,
        secondary_label_en: "Low / Out Stock",
        secondary_label_fa: "کسری / ناموجود",
        accent: "cyan",
        linked_machines: ["ESP-EQ-PUC-001", "ESP-EQ-PUC-002"],
      },
      {
        id: "winding-tools",
        title_en: "Winding Tools & Profiles",
        title_fa: "ابزارهای وایندینگ و پروفیل‌ها",
        description_en: "V-Wire & rod profiles with SVG schematics, DXF CAD viewer, 3D GLB models, and M1–M4 machine assignments.",
        description_fa: "پروفیل‌های ROD و Wire با شماتیک SVG، نمایشگر CAD (DXF)، مدل سه‌بعدی و تخصیص به دستگاه‌های M1 تا M4.",
        route: "/esp-bank/equipment/winding-tools",
        count: windingTools.length,
        secondary_count: profiles.length,
        secondary_label_en: "Profiles",
        secondary_label_fa: "پروفیل",
        accent: "blue",
        linked_machines: ["ESP-EQ-WIM-001", "ESP-EQ-WIM-002"],
      },
      {
        id: "packing-press-dies",
        title_en: "Random Packing Press Dies & Molds",
        title_fa: "قالب‌ها و ابزار پرس رندوم پکینگ",
        description_en: "Progressive & blanking molds for Pall Ring, Raschig Ring, Intalox Saddle, and IMTP random tower packing.",
        description_fa: "قالب‌های برش، فرم‌دهی و پرس برای تولید پال‌رینگ، راشیگ‌رینگ، اینتالوکس سدل و رندوم پکینگ برج.",
        route: "/esp-bank/equipment/factory-tools/packing-press-dies",
        count: 16,
        secondary_count: 4,
        secondary_label_en: "Active Sizes",
        secondary_label_fa: "سایز فعال",
        accent: "emerald",
        linked_machines: ["ESP-EQ-P100-001", "ESP-EQ-HPR-001"],
      },
      {
        id: "press-brake-dies",
        title_en: "Press Brake V-Dies & Blades",
        title_fa: "سنبه و ماتریس پرس برک",
        description_en: "Upper gooseneck punches, multi-V lower dies, radius tooling, and segmented hydraulic clamp sets.",
        description_fa: "سنبه‌های بالایی، ماتریس‌های V-Die چندشیاره، ابزار خم شعاعی و کلمپ‌های هیدرولیک تکه‌تکه.",
        route: "/esp-bank/equipment/factory-tools/press-brake-dies",
        count: 14,
        secondary_count: 2,
        secondary_label_en: "Machines",
        secondary_label_fa: "دستگاه",
        accent: "violet",
        linked_machines: ["ESP-EQ-HPC-001", "ESP-EQ-HPM-001"],
      },
      {
        id: "shear-blades",
        title_en: "Guillotine Shear Blades",
        title_fa: "تیغه‌های گیوتین و برش ورق",
        description_en: "Hardened upper/lower shear blade sets, gap shims, and CNC backgauge stops for stainless & carbon sheets.",
        description_fa: "ست‌های تیغه بالا و پایین آبکاری‌شده، شیم تنظیم لقی و متوقف‌کننده‌های بک‌گیج CNC.",
        route: "/esp-bank/equipment/factory-tools/shear-blades",
        count: 6,
        secondary_count: 1,
        secondary_label_en: "Shear Unit",
        secondary_label_fa: "گیوتین",
        accent: "rose",
        linked_machines: ["ESP-EQ-GCM-001"],
      },
      {
        id: "drilling-tooling",
        title_en: "CNC Drilling Bits & Clamps",
        title_fa: "مته‌ها و ابزار دریل CNC",
        description_en: "Indexable carbide drill bits, multi-spindle collet chucks, and heavy T-slot plate clamping kits.",
        description_fa: "مته‌های کاربایدی، کولت‌چاک‌های چنداسپیندله و کیت‌های کلمپ تخت برای دریل‌های CNC.",
        route: "/esp-bank/equipment/factory-tools/drilling-tooling",
        count: 28,
        secondary_count: 8,
        secondary_label_en: "Spindles",
        secondary_label_fa: "اسپیندل",
        accent: "sky",
        linked_machines: ["ESP-EQ-D100-001", "ESP-EQ-D68-001"],
      },
      {
        id: "punch-laser-logs",
        title_en: "Punch & Laser Logs",
        title_fa: "ثبت کارکرد پانچ و لیزر",
        description_en: "Operational stroke counts, project usage logs, and wear tracking across CNC punch and laser machines.",
        description_fa: "ثبت تعداد ضربات، مصرف پروژه‌ای و پایش استهلاک روی دستگاه‌های پانچ و لیزر CNC.",
        route: "/esp-bank/equipment/punch-laser-logs",
        count: punchLogs.length,
        secondary_count: 0,
        secondary_label_en: "Logs",
        secondary_label_fa: "رکورد",
        accent: "amber",
        linked_machines: ["ESP-EQ-PUC-001", "ESP-EQ-LZR-001", "ESP-EQ-ENL-001"],
      },
      {
        id: "tool-handovers",
        title_en: "Tool Handovers",
        title_fa: "تحویل و عودت ابزار",
        description_en: "Workshop issue, custody tracking, condition checks, and return records between store and operators.",
        description_fa: "ثبت تحویل، امانت، بررسی وضعیت و عودت ابزار بین انبار ابزار و اپراتورهای کارگاه.",
        route: "/esp-bank/equipment/tool-handovers",
        count: handovers.length,
        secondary_count: 0,
        secondary_label_en: "Handovers",
        secondary_label_fa: "تحویل",
        accent: "emerald",
        linked_machines: [],
      },
    ],
    linked_machines: linkedMachines,
    machine_categories: Array.from(catMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    locations: Array.from(locMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    factory_tool_types: Array.from(ftTypeMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
  };
}

export async function GET(req: NextRequest) {
  try {
    const auth = req.headers.get("authorization");
    const headers: Record<string, string> = { Accept: "application/json" };
    if (auth) headers["Authorization"] = auth;
    const res = await fetch(`${BACKEND_API_URL}/equipment/hub`, {
      headers,
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      const fallback = buildFallbackHubPayload();
      if (fallback) {
        const existing = Array.isArray(data?.linked_machines)
          ? (data.linked_machines as Array<Record<string, unknown>>)
          : [];
        const byCode = new Map<string, Record<string, unknown>>();
        for (const item of existing) {
          const c = String(item.code || "").trim().toUpperCase();
          if (c) byCode.set(c, item);
        }
        for (const fb of fallback.linked_machines) {
          const c = String(fb.code || "").trim().toUpperCase();
          if (!c) continue;
          const prev = byCode.get(c);
          if (!prev) {
            existing.push(fb);
            byCode.set(c, fb);
          } else if (!prev.image_url && fb.image_url) {
            prev.image_url = fb.image_url;
          }
        }
        data.linked_machines = existing;
      }
      return NextResponse.json(data, { headers: { "Cache-Control": "no-store, max-age=0" } });
    }
  } catch {
    // Fall back to direct ESP_DATA read below
  }

  const fallback = buildFallbackHubPayload();
  if (fallback) {
    return NextResponse.json(fallback, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }
  return NextResponse.json({ error: "Equipment hub data unavailable" }, { status: 500 });
}
