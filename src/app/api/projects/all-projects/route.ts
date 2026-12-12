import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { resolveEspDataDir } from "@/lib/server/esp-data-dir";

interface ExperienceDataset {
  fields: Array<{ id: number; name: string; columnNos: number[] }>;
  headers: string[];
  projects: Array<Record<string, string | number>>;
}

let cachedDataset: ExperienceDataset | null = null;
let cachedFieldCounts: Record<string, number> | null = null;
let cachedOrientations: string[] | null = null;
let cachedProductions: string[] | null = null;

function loadDataset(): {
  dataset: ExperienceDataset;
  fieldCounts: Record<string, number>;
  uniqueOrientations: string[];
  uniqueProductions: string[];
} {
  if (cachedDataset && cachedFieldCounts && cachedOrientations && cachedProductions) {
    return {
      dataset: cachedDataset,
      fieldCounts: cachedFieldCounts,
      uniqueOrientations: cachedOrientations,
      uniqueProductions: cachedProductions,
    };
  }
  const filePath = path.join(resolveEspDataDir(), "esp-experience.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as ExperienceDataset;
  const counts: Record<string, number> = {};
  const orientSet = new Set<string>();
  const prodSet = new Set<string>();
  for (const p of parsed.projects) {
    const prod = String(p.Production || "").trim();
    if (prod && prod !== "--") {
      counts[prod] = (counts[prod] || 0) + 1;
      prodSet.add(prod);
    }
    const orient = String(p.Orientation || "").trim();
    if (orient && orient !== "--") orientSet.add(orient);
  }
  cachedDataset = parsed;
  cachedFieldCounts = counts;
  cachedOrientations = Array.from(orientSet).sort();
  cachedProductions = Array.from(prodSet).sort();
  return {
    dataset: cachedDataset,
    fieldCounts: cachedFieldCounts,
    uniqueOrientations: cachedOrientations,
    uniqueProductions: cachedProductions,
  };
}

export async function GET(request: NextRequest) {
  try {
    const { dataset, fieldCounts, uniqueOrientations, uniqueProductions } = loadDataset();
    const { searchParams } = request.nextUrl;

    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const fieldsParam = (searchParams.get("fields") || "").trim();
    const diameterParam = (searchParams.get("diameter") || "").trim();
    const tolParam = (searchParams.get("tol") || "").trim();
    const colFiltersParam = (searchParams.get("colFilters") || "").trim();
    const offset = Math.max(0, Number.parseInt(searchParams.get("offset") || "0", 10) || 0);
    const limitRaw = Number.parseInt(searchParams.get("limit") || "100", 10) || 100;
    const limit = Math.min(Math.max(1, limitRaw), 10000);
    const includeMeta = searchParams.get("meta") !== "0";

    let parsedColFilters: Array<{ id: string; value: string }> = [];
    if (colFiltersParam) {
      try {
        const rawArr = JSON.parse(colFiltersParam);
        if (Array.isArray(rawArr)) {
          parsedColFilters = rawArr.filter(
            (cf): cf is { id: string; value: string } =>
              Boolean(cf?.id) && cf?.value !== undefined && String(cf.value).trim() !== ""
          );
        }
      } catch {
        parsedColFilters = [];
      }
    }

    const selectedFieldSet = fieldsParam
      ? new Set(
          fieldsParam
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        )
      : null;

    const diaNum = Number(diameterParam);
    const tolNum = Number(tolParam);
    const hasDiaFilter = diameterParam !== "" && !Number.isNaN(diaNum);
    const tol = tolParam !== "" && !Number.isNaN(tolNum) ? Math.abs(tolNum) : 0;

    let filtered = dataset.projects;
    if (selectedFieldSet || hasDiaFilter || q || parsedColFilters.length > 0) {
      filtered = dataset.projects.filter((p) => {
        if (selectedFieldSet) {
          const prod = String(p.Production || "").trim();
          if (!selectedFieldSet.has(prod)) return false;
        }
        if (hasDiaFilter) {
          const vd = Number(p.Vessel_Diameter);
          if (Number.isNaN(vd)) return false;
          if (vd < diaNum - tol || vd > diaNum + tol) return false;
        }
        for (const cf of parsedColFilters) {
          const cellVal = p[cf.id];
          const needle = String(cf.value).trim().toLowerCase();
          if (needle === "__empty__") {
            const isEmpty =
              cellVal === null ||
              cellVal === undefined ||
              String(cellVal).trim() === "" ||
              String(cellVal).trim() === "--";
            if (!isEmpty) return false;
            continue;
          }
          if (cellVal === null || cellVal === undefined) return false;
          if (cf.id === "Orientation" || cf.id === "Production") {
            if (String(cellVal).trim().toLowerCase() !== needle) return false;
          } else if (!String(cellVal).toLowerCase().includes(needle)) {
            return false;
          }
        }
        if (q) {
          let matched = false;
          for (const val of Object.values(p)) {
            if (val !== null && val !== undefined && String(val).toLowerCase().includes(q)) {
              matched = true;
              break;
            }
          }
          if (!matched) return false;
        }
        return true;
      });
    }

    const sliced = filtered.slice(offset, offset + limit);

    return NextResponse.json({
      ...(includeMeta
        ? {
            fields: dataset.fields,
            headers: dataset.headers,
            fieldCounts,
            uniqueOrientations,
            uniqueProductions,
          }
        : {}),
      totalCount: dataset.projects.length,
      filteredCount: filtered.length,
      offset,
      limit,
      hasMore: offset + sliced.length < filtered.length,
      projects: sliced,
    });
  } catch (err) {
    console.error("Failed to load esp-experience.json:", err);
    return NextResponse.json(
      { error: "Failed to load ESP All Projects dataset" },
      { status: 500 }
    );
  }
}
