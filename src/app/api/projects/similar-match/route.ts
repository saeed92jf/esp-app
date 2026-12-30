// src/app/api/projects/similar-match/route.ts
import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { resolveEspDataDir } from "@/lib/server/esp-data-dir";
import {
  EQUIPMENT_MATCHING_PROFILES,
  type MatchingFieldDef,
} from "@/modules/projects/data/equipment-matching-schema";
import { BACKEND_API_URL } from "@/lib/server/backend-config";

interface ExperienceDataset {
  headers: string[];
  projects: Array<Record<string, string | number>>;
}

let cachedData: ExperienceDataset | null = null;
let cachedMtime = 0;
let cachedPgAt = 0;

async function loadExperience(): Promise<ExperienceDataset> {
  if (cachedData && Date.now() - cachedPgAt < 60_000) return cachedData;
  try {
    const base = BACKEND_API_URL.replace(/\/+$/, "");
    const pgRes = await fetch(`${base}/esp-stores/experience`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (pgRes.ok) {
      const pgData = (await pgRes.json()) as ExperienceDataset;
      if (pgData && Array.isArray(pgData.projects) && pgData.projects.length > 0) {
        cachedData = pgData;
        cachedPgAt = Date.now();
        return pgData;
      }
    }
  } catch {
    // Fallback to disk JSON
  }
  const filePath = path.join(resolveEspDataDir(), "esp-experience.json");
  const stat = fs.statSync(filePath);
  if (cachedData && cachedMtime === stat.mtimeMs) return cachedData;
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8")) as ExperienceDataset;
  cachedData = parsed;
  cachedMtime = stat.mtimeMs;
  return parsed;
}

function norm(v: unknown): string {
  return String(v ?? "")
    .toLowerCase()
    .replace(/[‐‑–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function parseFirstNumber(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const m = String(v ?? "").replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}

function scoreNumeric(targetVal: number, candidateVal: number | null): { ratio: number; label: string } {
  if (!candidateVal || candidateVal <= 0 || targetVal <= 0) return { ratio: 0, label: "" };
  const diffPct = Math.abs(targetVal - candidateVal) / targetVal;
  if (diffPct <= 0.05) return { ratio: 1.0, label: `±${Math.round(diffPct * 100)}%` };
  if (diffPct <= 0.12) return { ratio: 0.85, label: `±${Math.round(diffPct * 100)}%` };
  if (diffPct <= 0.25) return { ratio: 0.55, label: `±${Math.round(diffPct * 100)}%` };
  if (diffPct <= 0.4) return { ratio: 0.25, label: `±${Math.round(diffPct * 100)}%` };
  return { ratio: 0, label: "" };
}

function fieldCandidates(field: MatchingFieldDef, row: Record<string, string | number>): unknown[] {
  switch (field.key) {
    case "trayType":
      // Strict: ONLY real Tray_Type and Production (never Remark/Service to avoid matching filters!)
      return [row.Tray_Type, row.Production];
    case "diameterMm":
      return [row.Vessel_Diameter, row.Demister_Dia_Width, row.VanePack_OD_Length, row.Filter_Element_OD];
    case "valveType":
      return [row.Valve_Code, row.Tray_Type];
    case "passes":
      return [row.Pass_No];
    case "traySpacingMm":
      return [row.Tray_Spacing];
    case "material":
      return [row.Material, row.Support_Material];
    case "downcomerType":
      return [row.DownComer_Type];
    case "plantUnit":
      return [row.Plant, row.Service, row.Activity_Field];
    case "specialReq":
      return [row.Remark, row.Service, row.Fluid_Type];
    case "equipmentType":
      return [row.Production, row.Packing_Type, row.Distributor_Type, row.VanePack_Type, row.FDiffuser_Type, row.Filter_Shape, row.Service];
    case "packingModel":
      return [row.Packing_Type, row.Packing_Size, row.Distributor_Type, row.Support_Code];
    case "bedHeightMm":
      return [row.Bed_Height, row.Layers_Height];
    case "meshStyle":
      return [row.Demister_Geometric, row.Demister_York, row.Demister_ESP_Code, row.VanePack_Code, row.VanePack_Type];
    case "padThicknessMm":
      return [row.Demister_Pad_THK, row.VanePack_Pad_THK];
    case "slotSize":
      return [row.Sepration_Size_Micron, row.Remark];
    case "flowDirection":
    case "flowType":
      return [row.Flow_Direction, row.VanePack_FlowDirection];
    case "connectionType":
      return [row.Inlet_Outlet_Nozzle, row.Nozzle_Class, row.Internal_Flange_Size];
    case "phaseService":
    case "fluidService":
      return [row.Fluid_Type, row.Fluid, row.Service];
    case "designConditions":
      return [row.Fluid_Temp_C, row.Flow_Rate, row.Remark];
    case "capacity":
      return [row.Flow_Rate, row.FlowRate_kgh];
    default:
      return [row.Service, row.Remark, row.Production, row.Plant];
  }
}

function normalizeMaterialTokens(s: string): string[] {
  const n = norm(s);
  const out: string[] = [];
  if (/316/.test(n)) out.push("316");
  if (/304/.test(n)) out.push("304");
  if (/410/.test(n)) out.push("410");
  if (/321/.test(n)) out.push("321");
  if (/347/.test(n)) out.push("347");
  if (/904/.test(n)) out.push("904");
  if (/duplex|2205|2507/.test(n)) out.push("duplex");
  if (/monel/.test(n)) out.push("monel");
  if (/inconel/.test(n)) out.push("inconel");
  if (/hastelloy/.test(n)) out.push("hastelloy");
  if (/titanium|ti\b/.test(n)) out.push("titanium");
  if (/\bcs\b|carbon|a516|a283|a36/.test(n)) out.push("cs");
  if (/\bpp\b|polyprop/.test(n)) out.push("pp");
  return out;
}

function normalizeTrayToken(s: string): string[] {
  const n = norm(s);
  const out: string[] = [];
  if (/ffv|fixed\s*valve|\bsvg\b/.test(n)) out.push("fixed valve", "valve");
  else if (/hmfv|mfv|moving.*valve|d-valve|nose-hole\s*valve|\bvt\b|valve/.test(n)) out.push("moving valve", "valve");
  if (/sieve|\bst\b/.test(n)) out.push("sieve");
  if (/bubble|bct/.test(n)) out.push("bubble cap");
  if (/chimney|\bct\b/.test(n)) out.push("chimney");
  if (/dual[\s-]*flow/.test(n)) out.push("dual-flow");
  if (/baffle|shower/.test(n)) out.push("baffle");
  return out;
}

function scoreField(
  field: MatchingFieldDef,
  rawTarget: string | number,
  row: Record<string, string | number>,
  isRtl: boolean
): { score: number; matched: boolean; reason?: string } {
  const cands = fieldCandidates(field, row);
  const candText = cands.map((c) => norm(c)).filter((s) => s && s !== "--" && s !== "0").join(" ");
  if (!candText) return { score: 0, matched: false };

  if (field.type === "number") {
    const tNum = parseFirstNumber(rawTarget);
    if (!tNum) return { score: 0, matched: false };
    let best = { ratio: 0, label: "" };
    for (const c of cands) {
      const cNum = parseFirstNumber(c);
      if (cNum) {
        const res = scoreNumeric(tNum, cNum);
        if (res.ratio > best.ratio) best = res;
      }
    }
    if (best.ratio > 0) {
      return {
        score: field.weight * best.ratio,
        matched: true,
        reason: `${isRtl ? field.labelFa : field.labelEn} (${best.label})`,
      };
    }
    return { score: 0, matched: false };
  }

  const tNorm = norm(rawTarget);
  if (!tNorm) return { score: 0, matched: false };

  if (field.key === "material") {
    const tToks = normalizeMaterialTokens(tNorm);
    const cToks = normalizeMaterialTokens(candText);
    if (tToks.some((t) => cToks.includes(t))) {
      return {
        score: field.weight,
        matched: true,
        reason: `${isRtl ? "متریال" : "Material"}: ${String(rawTarget)}`,
      };
    }
  }

  if (field.key === "trayType" || field.key === "valveType") {
    const tToks = normalizeTrayToken(tNorm);
    const cToks = normalizeTrayToken(candText);
    if (tToks.some((t) => cToks.includes(t))) {
      return {
        score: field.weight,
        matched: true,
        reason: `${isRtl ? field.labelFa : field.labelEn}: ${String(rawTarget)}`,
      };
    }
  }

  if (field.key === "passes") {
    const tNum = parseFirstNumber(tNorm);
    const cNum = parseFirstNumber(row.Pass_No);
    if (tNum && cNum && tNum === cNum) {
      return {
        score: field.weight,
        matched: true,
        reason: `${cNum} Pass`,
      };
    }
    return { score: 0, matched: false };
  }

  // Exact substring or multi-token overlap
  if (candText.includes(tNorm)) {
    return {
      score: field.weight,
      matched: true,
      reason: `${isRtl ? field.labelFa : field.labelEn}`,
    };
  }
  const tokens = tNorm.split(/[\s/,&-]+/).filter((t) => t.length >= 2);
  if (tokens.length > 0) {
    const hits = tokens.filter((t) => candText.includes(t)).length;
    if (hits > 0) {
      const ratio = hits / tokens.length;
      return {
        score: field.weight * Math.min(1, 0.5 + ratio * 0.5),
        matched: ratio >= 0.5,
        reason: ratio >= 0.5 ? `${isRtl ? field.labelFa : field.labelEn}` : undefined,
      };
    }
  }
  return { score: 0, matched: false };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const profileId = String(body.profileId || "col_trays");
    const params: Record<string, string | number> = body.params || {};
    const excludeEsp = norm(body.excludeEsp || "");
    const clientHint = norm(body.client || "");
    const isRtl = Boolean(body.isRtl);
    const useAi = Boolean(body.useAi);
    const limit = Math.min(30, Math.max(5, Number(body.limit) || 15));

    const profile =
      EQUIPMENT_MATCHING_PROFILES.find((p) => p.id === profileId) ||
      EQUIPMENT_MATCHING_PROFILES[0];

    const activeFields = profile.fields.filter((f) => {
      const v = params[f.key];
      return v !== undefined && v !== null && String(v).trim() !== "";
    });

    if (activeFields.length === 0) {
      return NextResponse.json({
        results: [],
        aiUsed: false,
        message: isRtl
          ? "حداقل یک پارامتر فنی برای تطبیق وارد کنید."
          : "Enter at least one technical parameter to match.",
      });
    }

    const totalActiveWeight = activeFields.reduce((acc, f) => acc + f.weight, 0);
    const dataset = await loadExperience();

    // Group best matching row per ESP_Job_No
    const bestByJob = new Map<string, any>();

    for (const row of dataset.projects) {
      const jobNo = String(row.ESP_Job_No || "").trim();
      if (!jobNo) continue;
      if (excludeEsp && norm(jobNo).replace(/\s+/g, "") === excludeEsp.replace(/\s+/g, "")) {
        continue;
      }

      // Equipment-family gate: when matching Trays, skip non-tray equipment (filters, demisters, etc.)
      if (profile.id === "col_trays") {
        const prodLow = norm(row.Production);
        const trayLow = norm(row.Tray_Type);
        const svcLow = norm(row.Service);
        const isActualTray =
          prodLow.includes("tray") ||
          (Boolean(trayLow) && trayLow !== "--" && trayLow !== "0");
        const isClearlyOther =
          /filter|strainer|demister|vane\s*pack|coalescer|cyclone/.test(prodLow) ||
          (/guard\s*filter|basket\s*strainer|demister\s*pad/.test(svcLow) && !isActualTray);
        if (!isActualTray || isClearlyOther) {
          continue;
        }
      }

      let earned = 0;
      const matchedFactors: string[] = [];

      for (const field of activeFields) {
        const res = scoreField(field, params[field.key], row, isRtl);
        earned += res.score;
        if (res.matched && res.reason) {
          matchedFactors.push(res.reason);
        }
      }

      if (clientHint && norm(row.Client).includes(clientHint.slice(0, 10))) {
        earned += totalActiveWeight * 0.06;
        matchedFactors.push(isRtl ? "کارفرمای مشابه" : "Same Client");
      }

      const pct = Math.min(100, Math.round((earned / Math.max(1, totalActiveWeight)) * 100));
      if (pct < 20) continue;

      const prev = bestByJob.get(jobNo);
      if (!prev || pct > prev.score) {
        const tier: "exact" | "close" | "partial" =
          pct >= 80 ? "exact" : pct >= 60 ? "close" : "partial";
        const specsSummary = [
          row.Production && String(row.Production) !== "--" ? String(row.Production) : "",
          row.Tray_Type && String(row.Tray_Type) !== "--" ? String(row.Tray_Type) : "",
          row.Vessel_Diameter && String(row.Vessel_Diameter) !== "0" ? `Ø${row.Vessel_Diameter}mm` : "",
          row.Pass_No && String(row.Pass_No) !== "0" ? `${row.Pass_No}P` : "",
          row.Material && String(row.Material) !== "--" ? String(row.Material) : "",
          row.Plant && String(row.Plant) !== "--" ? String(row.Plant) : "",
        ]
          .filter(Boolean)
          .join(" · ");

        bestByJob.set(jobNo, {
          espJobNo: jobNo,
          client: String(row.Client || "").trim(),
          endUser: String(row.End_User || "").trim(),
          tagNo: String(row.Tag_No || "").trim(),
          description: [row.Service, row.Production, row.Tag_No ? `(${row.Tag_No})` : ""]
            .filter((s) => s && String(s).trim() && String(s) !== "--")
            .join(" — "),
          specsSummary,
          category: String(row.Production || row.Activity_Field || "").trim(),
          score: pct,
          tier,
          matchedFactors: Array.from(new Set(matchedFactors)),
          matchReason: matchedFactors.slice(0, 3).join(" · "),
          docRefUrl: row.Quotation_Ref_Name
            ? `/api/media/projects/${encodeURIComponent(jobNo)}/DocRefs/${encodeURIComponent(String(row.Quotation_Ref_Name))}`
            : undefined,
          hasDrawing: Boolean(row.General_Drawing_Ref_Name || row.Main_Drawing_Ref_Name),
          hasCalc: Boolean(row.Hydraulic_Calc_Ref_Name || row.Mechanical_Cal_Ref_Name),
        });
      }
    }

    const sorted = Array.from(bestByJob.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    let aiUsed = false;
    let inferredParams: Record<string, string> | undefined;
    // Optional AI engineering note / parameter inference via FastAPI Gemini settings
    if (useAi && sorted.length > 0) {
      try {
        const cookieToken =
          req.cookies.get("esp-auth-token")?.value ||
          req.cookies.get("auth_token")?.value ||
          req.cookies.get("access_token")?.value;
        const authHeader =
          req.headers.get("authorization") ||
          (cookieToken ? `Bearer ${decodeURIComponent(cookieToken.trim())}` : null);
        const aiRes = await fetch(`${BACKEND_API_URL}/projects/ai/similar-match`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(authHeader ? { Authorization: authHeader } : {}),
          },
          body: JSON.stringify({
            profileLabel: profile.labelEn,
            params,
            projectContext: body.projectContext || {},
            isRtl,
            candidates: sorted.slice(0, 12).map((c) => ({
              espJobNo: c.espJobNo,
              client: c.client,
              specsSummary: c.specsSummary,
              description: c.description,
              score: c.score,
              matchedFactors: c.matchedFactors,
            })),
          }),
          signal: AbortSignal.timeout(18000),
        });
        if (aiRes.ok) {
          const aiData = await aiRes.json();
          if (aiData?.ok) {
            aiUsed = true;
            if (aiData.notes && typeof aiData.notes === "object") {
              for (const r of sorted) {
                if (aiData.notes[r.espJobNo]) {
                  r.aiReason = String(aiData.notes[r.espJobNo]);
                }
              }
            }
            if (aiData.inferredParams && typeof aiData.inferredParams === "object") {
              inferredParams = aiData.inferredParams;
            }
          }
        }
      } catch {
        // Graceful fallback to deterministic scoring
      }
    }

    return NextResponse.json({
      results: sorted,
      totalMatched: bestByJob.size,
      aiUsed,
      inferredParams,
      profileId: profile.id,
    });
  } catch (err: any) {
    console.error("POST /api/projects/similar-match error:", err);
    return NextResponse.json(
      { error: err?.message || "Matching failed", results: [], aiUsed: false },
      { status: 500 }
    );
  }
}
