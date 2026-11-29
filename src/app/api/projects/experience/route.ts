import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

interface ExperienceDataset {
  fields: Array<{ id: number; name: string; columnNos: number[] }>;
  headers: string[];
  projects: Array<Record<string, string | number>>;
}

let cachedDataset: ExperienceDataset | null = null;
let cachedFieldCounts: Record<string, number> | null = null;

function loadDataset(): {
  dataset: ExperienceDataset;
  fieldCounts: Record<string, number>;
} {
  if (cachedDataset && cachedFieldCounts) {
    return { dataset: cachedDataset, fieldCounts: cachedFieldCounts };
  }
  const filePath = path.join(process.cwd(), "data", "esp-experience.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as ExperienceDataset;
  const counts: Record<string, number> = {};
  for (const p of parsed.projects) {
    const prod = String(p.Production || "").trim();
    if (prod) counts[prod] = (counts[prod] || 0) + 1;
  }
  cachedDataset = parsed;
  cachedFieldCounts = counts;
  return { dataset: cachedDataset, fieldCounts: cachedFieldCounts };
}

export async function GET(request: NextRequest) {
  try {
    const { dataset, fieldCounts } = loadDataset();
    const { searchParams } = request.nextUrl;

    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const fieldsParam = (searchParams.get("fields") || "").trim();
    const diameterParam = (searchParams.get("diameter") || "").trim();
    const tolParam = (searchParams.get("tol") || "").trim();
    const offset = Math.max(0, Number.parseInt(searchParams.get("offset") || "0", 10) || 0);
    const limitRaw = Number.parseInt(searchParams.get("limit") || "100", 10) || 100;
    const limit = Math.min(Math.max(1, limitRaw), 10000);
    const includeMeta = searchParams.get("meta") !== "0";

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
    if (selectedFieldSet || hasDiaFilter || q) {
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
      { error: "Failed to load ESP Project Experience dataset" },
      { status: 500 }
    );
  }
}
