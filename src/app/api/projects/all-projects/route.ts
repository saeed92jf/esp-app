import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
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
let cachedMtimeMs = 0;
let cachedPgAt = 0;

function computeDatasetMeta(parsed: ExperienceDataset) {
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
}

async function loadDataset(): Promise<{
  dataset: ExperienceDataset;
  fieldCounts: Record<string, number>;
  uniqueOrientations: string[];
  uniqueProductions: string[];
}> {
  if (
    cachedDataset &&
    cachedFieldCounts &&
    cachedOrientations &&
    cachedProductions &&
    Date.now() - cachedPgAt < 60_000
  ) {
    return {
      dataset: cachedDataset,
      fieldCounts: cachedFieldCounts,
      uniqueOrientations: cachedOrientations,
      uniqueProductions: cachedProductions,
    };
  }
  try {
    const base = BACKEND_API_URL.replace(/\/+$/, "");
    const pgRes = await fetch(`${base}/esp-stores/experience`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (pgRes.ok) {
      const pgData = (await pgRes.json()) as ExperienceDataset;
      if (pgData && Array.isArray(pgData.projects) && pgData.projects.length > 0) {
        computeDatasetMeta(pgData);
        cachedPgAt = Date.now();
        return {
          dataset: cachedDataset!,
          fieldCounts: cachedFieldCounts!,
          uniqueOrientations: cachedOrientations!,
          uniqueProductions: cachedProductions!,
        };
      }
    }
  } catch {
    // Fallback to disk JSON
  }
  const filePath = path.join(resolveEspDataDir(), "esp-experience.json");
  const stat = fs.statSync(filePath);
  if (
    cachedDataset &&
    cachedFieldCounts &&
    cachedOrientations &&
    cachedProductions &&
    cachedMtimeMs === stat.mtimeMs
  ) {
    return {
      dataset: cachedDataset,
      fieldCounts: cachedFieldCounts,
      uniqueOrientations: cachedOrientations,
      uniqueProductions: cachedProductions,
    };
  }
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as ExperienceDataset;
  computeDatasetMeta(parsed);
  cachedMtimeMs = stat.mtimeMs;
  return {
    dataset: cachedDataset!,
    fieldCounts: cachedFieldCounts!,
    uniqueOrientations: cachedOrientations!,
    uniqueProductions: cachedProductions!,
  };
}

const PROJECT_LEVEL_KEYS = [
  "ESP_Job_No",
  "Quotation_No",
  "Client",
  "End_User",
  "Plant",
  "Activity_Field",
  "Service",
  "Remark",
] as const;

function normJobKey(val: unknown): string {
  const s = String(val || "").trim().toUpperCase().replace(/[\s-]+/g, "");
  const m = s.match(/^ESP0*(\d+)(.*)$/);
  if (m) return `ESP${m[1].padStart(4, "0")}${m[2]}`;
  return s;
}

function rowMatchesQuery(
  row: Record<string, string | number>,
  q: string,
  includeTags: boolean
): boolean {
  if (!q) return true;
  if (includeTags) {
    for (const val of Object.values(row)) {
      if (val !== null && val !== undefined && String(val).toLowerCase().includes(q)) {
        return true;
      }
    }
    return false;
  }
  for (const k of PROJECT_LEVEL_KEYS) {
    const val = row[k];
    if (val !== null && val !== undefined && String(val).toLowerCase().includes(q)) {
      return true;
    }
  }
  return false;
}

export async function GET(request: NextRequest) {
  try {
    const { dataset, fieldCounts, uniqueOrientations, uniqueProductions } = await loadDataset();
    const { searchParams } = request.nextUrl;

    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const fieldsParam = (searchParams.get("fields") || "").trim();
    const diameterParam = (searchParams.get("diameter") || "").trim();
    const tolParam = (searchParams.get("tol") || "").trim();
    const colFiltersParam = (searchParams.get("colFilters") || "").trim();
    const groupBy = (searchParams.get("groupBy") || "").trim().toLowerCase();
    const searchInTags = searchParams.get("searchInTags") !== "0";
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

    if (groupBy === "project") {
      // Group all rows by normalized ESP_Job_No
      const groupsMap = new Map<string, Array<Record<string, string | number>>>();
      for (const row of dataset.projects) {
        const jobKey = normJobKey(row.ESP_Job_No);
        if (!jobKey) continue;
        const arr = groupsMap.get(jobKey);
        if (arr) arr.push(row);
        else groupsMap.set(jobKey, [row]);
      }

      const totalProjectsCount = groupsMap.size;
      const groupedResults: Array<Record<string, unknown>> = [];

      for (const [jobKey, rows] of groupsMap.entries()) {
        // Structural filters (field activity, diameter, column filters) apply to child rows
        let activeRows = rows;
        if (selectedFieldSet || hasDiaFilter || parsedColFilters.length > 0) {
          activeRows = rows.filter((p) => {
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
            return true;
          });
        }
        if (activeRows.length === 0) continue;

        const first = activeRows[0];
        let matchedInHeader = true;
        let matchedTagIndices: number[] = [];

        if (q) {
          matchedInHeader = rowMatchesQuery(first, q, false);
          if (!matchedInHeader) {
            matchedInHeader = activeRows.some((r) => rowMatchesQuery(r, q, false));
          }
          if (searchInTags) {
            matchedTagIndices = activeRows
              .map((r, idx) => (rowMatchesQuery(r, q, true) ? idx : -1))
              .filter((idx) => idx >= 0);
            if (!matchedInHeader && matchedTagIndices.length === 0) continue;
          } else {
            if (!matchedInHeader) continue;
          }
        }

        // Collect unique productions and non-empty pick helpers
        const prodSet = new Set<string>();
        const orientSet = new Set<string>();
        const pickFirst = (key: string) => {
          for (const r of activeRows) {
            const v = String(r[key] ?? "").trim();
            if (v && v !== "--") return v;
          }
          return "";
        };
        let realTagCount = 0;
        for (const r of activeRows) {
          const prod = String(r.Production || "").trim();
          if (prod && prod !== "--") prodSet.add(prod);
          const orient = String(r.Orientation || "").trim();
          if (orient && orient !== "--") orientSet.add(orient);
          const tag = String(r.Tag_No || "").trim();
          if (tag && tag !== "--") realTagCount += 1;
        }

        groupedResults.push({
          ...first,
          ESP_Job_No: String(first.ESP_Job_No || jobKey).trim(),
          Quotation_No: pickFirst("Quotation_No"),
          Client: pickFirst("Client"),
          End_User: pickFirst("End_User"),
          Plant: pickFirst("Plant"),
          Activity_Field: pickFirst("Activity_Field"),
          Service: pickFirst("Service"),
          _jobKey: jobKey,
          _tagCount: realTagCount,
          _rowCount: activeRows.length,
          _productions: Array.from(prodSet),
          _orientations: Array.from(orientSet),
          _tags: activeRows,
          _matchedInHeader: matchedInHeader,
          _matchedTagCount: matchedTagIndices.length,
          _matchedInTagsOnly: Boolean(q && searchInTags && !matchedInHeader && matchedTagIndices.length > 0),
        });
      }

      // Sort newest job numbers first when default browsing? Keep natural dataset order (ESP0002A.. or existing)
      // Actually existing dataset order starts with ESP0061, ESP0071... keep descending numeric or existing order.
      // Let's keep existing order so nothing jumps unexpectedly.
      const slicedGroups = groupedResults.slice(offset, offset + limit);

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
        groupBy: "project",
        totalCount: totalProjectsCount,
        totalRows: dataset.projects.length,
        filteredCount: groupedResults.length,
        offset,
        limit,
        hasMore: offset + slicedGroups.length < groupedResults.length,
        projects: slicedGroups,
      });
    }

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
        if (q && !rowMatchesQuery(p, q, searchInTags)) {
          return false;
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
      totalRows: dataset.projects.length,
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
