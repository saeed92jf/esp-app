// src/modules/projects/data/h2-spec-3119.ts
// Exact per-tag specification requirements extracted from AM-60-00-DD-ME-SPC-0002-01
// attachments in E:\ESP 1460\Spec:
//   - 3-11-9: Pressure Vessels, Carbon Steel (SA-516 70 N, SA-516 60)
//   - 3-12-9: Pressure Vessels, Low Alloy Steel (SA-335-P11 / 1¼Cr–½Mo)
//   - 3-15-7: Pressure Vessels, Austenitic Stainless Steel (SA-240 304H, 304/304L)

import type { ProjectTagItem } from "../types/simplified-projects.types";

export type H2RequirementStatus = "mandatory" | "conditional" | "na";
export type GoverningVesselSpec = "3-11-9" | "3-12-9" | "3-15-7";

export interface H2RequirementRow {
  spec: GoverningVesselSpec;
  clause: string;
  page: string;
  categoryEn: string;
  categoryFa: string;
  titleEn: string;
  titleFa: string;
  requirementEn: string;
  requirementFa: string;
  reasonEn: string;
  reasonFa: string;
  status: H2RequirementStatus;
}

export interface ParsedTagOperatingInfo {
  pressure?: string;
  temperature?: string;
  maxTempC: number | null;
  dimensions?: string;
  support?: string;
  specialFlags: string[];
  isHydrogen: boolean;
  isCyclic: boolean;
  isAusteniticSs: boolean;
  isLowAlloy: boolean;
  isCarbonSteel: boolean;
  governingSpec: GoverningVesselSpec;
  governingSpecTitleEn: string;
  governingSpecTitleFa: string;
  is3119Applicable: boolean;
  isHighTemp315: boolean;
  isHighTemp370: boolean;
  isHighTemp440: boolean;
  isHighTemp540: boolean;
}

export function parseTagOperatingInfo(tag: ProjectTagItem): ParsedTagOperatingInfo {
  const raw = tag.notes || "";
  const lower = raw.toLowerCase();
  const matLower = (tag.material || "").toLowerCase();

  const pMatch = raw.match(/P\s*=\s*([^|]+)/i);
  const tMatch = raw.match(/T\s*=\s*([^|]+)/i);
  const dMatch = raw.match(/ID\/TL\s*=\s*([^|]+)/i);
  const sMatch = raw.match(/Support\s*:\s*([^|]+)/i);

  const temperature = tMatch ? tMatch[1].trim() : undefined;
  let maxTempC: number | null = null;
  if (temperature) {
    const nums = Array.from(temperature.matchAll(/(\d+(?:\.\d+)?)/g)).map((m) => Number(m[1]));
    if (nums.length > 0) {
      maxTempC = Math.max(...nums);
    }
  }

  const isHydrogen =
    lower.includes("special: hydrogen") ||
    lower.includes("hydrogen service") ||
    lower.includes("h2 spec 3-11-9");
  const isCyclic = lower.includes("cyclic service") || lower.includes("special: cyclic");

  const isAusteniticSs =
    matLower.includes("304") ||
    matLower.includes("316") ||
    matLower.includes("321") ||
    matLower.includes("347") ||
    matLower.includes("ss.");

  const isLowAlloy =
    matLower.includes("p11") ||
    matLower.includes("p22") ||
    matLower.includes("p12") ||
    matLower.includes("p91") ||
    matLower.includes("sa-387") ||
    matLower.includes("cr-mo") ||
    matLower.includes("cr–mo");

  const isCarbonSteel = !isAusteniticSs && !isLowAlloy;

  const governingSpec: GoverningVesselSpec = isAusteniticSs
    ? "3-15-7"
    : isLowAlloy
    ? "3-12-9"
    : "3-11-9";

  const governingSpecTitleEn =
    governingSpec === "3-15-7"
      ? "3-15-7 — Pressure Vessels, Austenitic Stainless Steel"
      : governingSpec === "3-12-9"
      ? "3-12-9 — Pressure Vessels, Low Alloy Steel"
      : "3-11-9 — Pressure Vessels, Carbon Steel";

  const governingSpecTitleFa =
    governingSpec === "3-15-7"
      ? "3-15-7 — مخازن تحت فشار استنلس استیل آستنیتیک"
      : governingSpec === "3-12-9"
      ? "3-12-9 — مخازن تحت فشار فولاد کم‌آلیاژ (Low Alloy Steel)"
      : "3-11-9 — مخازن تحت فشار کربن استیل";

  const specialFlags: string[] = [];
  if (isHydrogen) specialFlags.push("Hydrogen");
  if (isCyclic) specialFlags.push("Cyclic");

  return {
    pressure: pMatch ? pMatch[1].trim() : undefined,
    temperature,
    maxTempC,
    dimensions: dMatch ? dMatch[1].trim() : undefined,
    support: sMatch ? sMatch[1].trim() : undefined,
    specialFlags,
    isHydrogen,
    isCyclic,
    isAusteniticSs,
    isLowAlloy,
    isCarbonSteel,
    governingSpec,
    governingSpecTitleEn,
    governingSpecTitleFa,
    is3119Applicable: isCarbonSteel && isHydrogen,
    isHighTemp315: maxTempC !== null && maxTempC > 315,
    isHighTemp370: maxTempC !== null && maxTempC > 370,
    isHighTemp440: maxTempC !== null && maxTempC > 440,
    isHighTemp540: maxTempC !== null && maxTempC > 540,
  };
}

export function getTagH2Requirements(tag: ProjectTagItem): {
  info: ParsedTagOperatingInfo;
  rows: H2RequirementRow[];
} {
  const info = parseTagOperatingInfo(tag);
  const rows: H2RequirementRow[] = [];

  // ═══════════════════════════════════════════════════════════
  // 1) AUSTENITIC STAINLESS STEEL — SPEC 3-15-7
  // ═══════════════════════════════════════════════════════════
  if (info.governingSpec === "3-15-7") {
    if (info.isHydrogen) {
      rows.push(
        {
          spec: "3-15-7",
          clause: "3.6.b.(4)",
          page: "8",
          categoryEn: "Design — Flanges",
          categoryFa: "طراحی — فلنج‌ها",
          titleEn: "No Slip-on Flanges",
          titleFa: "ممنوعیت فلنج Slip-on",
          requirementEn:
            "Slip-on flanges are prohibited when P_H2 > 50 psia, in severe cyclic service, or when design temp exceeds 500°F (260°C).",
          requirementFa:
            "فلنج Slip-on در فشار جزئی H₂ بالای 50 psia، سرویس سیکلیک شدید یا دمای بالای 260°C ممنوع است.",
          reasonEn: [
            "Hydrogen Service",
            info.isCyclic ? "Cyclic" : null,
            info.temperature ? `T = ${info.temperature}` : null,
          ]
            .filter(Boolean)
            .join(" + "),
          reasonFa: [
            "سرویس هیدروژن",
            info.isCyclic ? "سیکلیک" : null,
            info.temperature ? `T = ${info.temperature}` : null,
          ]
            .filter(Boolean)
            .join(" + "),
          status: "mandatory",
        },
        {
          spec: "3-15-7",
          clause: "3.6.c.(1)",
          page: "9",
          categoryEn: "Design — Nozzles",
          categoryFa: "طراحی — نازل‌ها",
          titleEn: "Integrally Reinforced Nozzles Only",
          titleFa: "نازل تقویت یکپارچه (بدون پد و گاست)",
          requirementEn:
            "Integrally reinforced or balanced integral reinforcement nozzles are required for hydrogen service. Reinforcing pads and gussets are not permitted.",
          requirementFa:
            "نازل Integrally Reinforced یا Balanced Integral Reinforcement در سرویس هیدروژن الزامی است. پد تقویتی و گاست ممنوع است.",
          reasonEn: "Hydrogen Service",
          reasonFa: "سرویس هیدروژن",
          status: "mandatory",
        },
        {
          spec: "3-15-7",
          clause: "4.1.f.(1)",
          page: "11",
          categoryEn: "Materials — UT",
          categoryFa: "متریال — تست UT",
          titleEn: "100% UT on Plates & Forgings",
          titleFa: "۱۰۰٪ UT ورق و فورج",
          requirementEn:
            "100% ultrasonic scanning: plates before forming (ASME SA-435 + S1) and forgings (ASME SA-388 + Sec. VIII Div. 2 para. 3.3.4).",
          requirementFa:
            "تست ۱۰۰٪ UT روی ورق‌ها قبل از فرم‌دهی (ASME SA-435 + S1) و فورج‌ها (ASME SA-388 + VIII-2 para. 3.3.4).",
          reasonEn: "Hydrogen Service",
          reasonFa: "سرویس هیدروژن",
          status: "mandatory",
        },
        {
          spec: "3-15-7",
          clause: "4.1.f.(2)",
          page: "11",
          categoryEn: "Materials — PT",
          categoryFa: "متریال — تست PT",
          titleEn: "PT on Forgings & Weld Bevels",
          titleFa: "تست PT فورج‌ها و پخ جوش",
          requirementEn:
            "Liquid dye penetrant (PT) on entire surface of finish-machined forgings and formed plate weld bevels plus min. 2 in (50 mm) adjacent.",
          requirementFa:
            "تست PT روی تمام سطح فورج‌های ماشین‌کاری‌شده و پخ جوش ورق‌های فرم‌داده‌شده به‌علاوه حداقل 50 mm سطوح مجاور.",
          reasonEn: "Hydrogen Service",
          reasonFa: "سرویس هیدروژن",
          status: "mandatory",
        },
        {
          spec: "3-15-7",
          clause: "5.1.k",
          page: "16",
          categoryEn: "Fabrication — Attachments",
          categoryFa: "ساخت — اتصالات و ساپورت",
          titleEn: "Full-Pen Attachment Welds",
          titleFa: "جوش نفوذ کامل اتصالات داخلی و خارجی",
          requirementEn:
            "In hydrogen service, all internal and external attachment welds shall be full penetration and free of undercuts.",
          requirementFa:
            "در سرویس هیدروژن، تمام جوش‌های اتصال داخلی و خارجی باید نفوذ کامل (Full Penetration) و بدون Undercut باشند.",
          reasonEn: info.support ? `Support: ${info.support}` : "Hydrogen Service",
          reasonFa: info.support ? `ساپورت: ${info.support}` : "سرویس هیدروژن",
          status: "mandatory",
        },
        {
          spec: "3-15-7",
          clause: "5.1.l",
          page: "16",
          categoryEn: "Fabrication — Grinding",
          categoryFa: "ساخت — سنگ‌زنی جوش",
          titleEn: "Smooth Concave Fillet Welds",
          titleFa: "سنگ‌زنی نرم و مقعر جوش‌های گوشه",
          requirementEn:
            "In hydrogen service, all internal and external fillet welds to pressure-containing components shall be ground to a smooth and generous concave contour.",
          requirementFa:
            "تمام Fillet Weldهای داخلی و خارجی روی قطعات تحت فشار باید با کانتور نرم و مقعر سنگ‌زنی شوند.",
          reasonEn: "Hydrogen Service",
          reasonFa: "سرویس هیدروژن",
          status: "mandatory",
        }
      );
    }

    if (info.isCyclic || info.isHighTemp540) {
      rows.push({
        spec: "3-15-7",
        clause: "3.7 / 5.1.m",
        page: "10 / 16",
        categoryEn: "Design — Creep / Cyclic",
        categoryFa: "طراحی — خزش / سیکلیک",
        titleEn: "Zero Stress Risers & Special Skirt Joint",
        titleFa: "حذف تمرکز تنش و اتصال ویژه‌ی Skirt",
        requirementEn:
          "Above creep threshold (535–620°C) or in severe cyclic service: avoid sharp discontinuities/notches/undercut, grind fillets concave, and design skirt-to-head junction per Project Specification.",
        requirementFa:
          "بالای آستانه‌ی خزش (535–620°C) یا سرویس سیکلیک شدید: حذف ناپیوستگی تیز/Undercut، سنگ‌زنی مقعر جوش‌های گوشه و طراحی ویژه‌ی اتصال Skirt به عدسی مطابق Project Spec.",
        reasonEn: [
          info.isHighTemp540 && info.temperature ? `T = ${info.temperature} (creep range)` : null,
          info.isCyclic ? "Cyclic Service" : null,
        ]
          .filter(Boolean)
          .join(" + "),
        reasonFa: [
          info.isHighTemp540 && info.temperature ? `دما ${info.temperature} (محدوده‌ی خزش)` : null,
          info.isCyclic ? "سرویس سیکلیک" : null,
        ]
          .filter(Boolean)
          .join(" + "),
        status: "mandatory",
      });
    }

    if (info.isHighTemp540) {
      rows.push({
        spec: "3-15-7",
        clause: "4.1.c",
        page: "10",
        categoryEn: "Materials — Carbon Content",
        categoryFa: "متریال — درصد کربن (CMTR)",
        titleEn: "Min. 0.04 wt% Carbon (>540°C)",
        titleFa: "حداقل کربن 0.04 wt% در CMTR",
        requirementEn:
          "For design temperatures exceeding 1000°F (540°C), carbon content of materials AND welding consumables shall be ≥ 0.04 wt% on the CMTR, plus required annealing heat treatment.",
        requirementFa:
          "برای دمای طراحی بالای 540°C، مقدار کربن متریال پایه و مصرفی‌های جوشکاری در CMTR باید حداقل 0.04 wt% باشد و عملیات حرارتی آنیلینگ مطابق کد انجام شود.",
        reasonEn: `T = ${info.temperature} (>540°C)`,
        reasonFa: `دما ${info.temperature} (بالای 540°C)`,
        status: "mandatory",
      });
    }

    rows.push(
      {
        spec: "3-15-7",
        clause: "6.4",
        page: "21",
        categoryEn: "NDE — Consumables",
        categoryFa: "بازرسی — مواد تست PT",
        titleEn: "Halogen/Chloride/Zinc/Sulfur-Free PT",
        titleFa: "مواد PT عاری از هالوژن/کلرید/روی/گوگرد",
        requirementEn:
          "Liquid penetrant materials (and marking fluids per 4.1.d) shall be free of halogens (chlorides), zinc, sulfur, and contaminants detrimental to austenitic SS.",
        requirementFa:
          "مواد تست PT (و جوهر/رنگ مارکینگ مطابق بند 4.1.d) باید کاملاً عاری از هالوژن (کلرید)، روی و گوگرد باشند.",
        reasonEn: `Austenitic SS (${tag.material || "SS"})`,
        reasonFa: `استنلس استیل آستنیتیک (${tag.material || "SS"})`,
        status: "mandatory",
      },
      {
        spec: "3-15-7",
        clause: "7.1.b",
        page: "22",
        categoryEn: "Hydrotest Water",
        categoryFa: "آب تست هیدرواستاتیک",
        titleEn: "Chloride Limit < 50 ppm & No Heat Drying",
        titleFa: "محدودیت کلرید < 50 ppm و منع خشک‌کردن حرارتی",
        requirementEn:
          "Use potable water with chlorides < 50 ppm (50–250 ppm requires 0.5 wt% NaNO₃; >250 ppm prohibited). Drain and thoroughly dry immediately; heat drying is prohibited.",
        requirementFa:
          "کلرید آب تست باید کمتر از 50 ppm باشد (بین 50 تا 250 ppm نیازمند 0.5% NaNO₃؛ بالای 250 ppm ممنوع). تخلیه و خشک‌کردن فوری الزامی است؛ خشک‌کردن با حرارت ممنوع.",
        reasonEn: `Austenitic SS (${tag.material || "SS"})`,
        reasonFa: `استنلس استیل آستنیتیک (${tag.material || "SS"})`,
        status: "mandatory",
      }
    );

    return { info, rows };
  }

  // ═══════════════════════════════════════════════════════════
  // 2) LOW ALLOY STEEL — SPEC 3-12-9
  // ═══════════════════════════════════════════════════════════
  if (info.governingSpec === "3-12-9") {
    if (info.isHighTemp440) {
      rows.push(
        {
          spec: "3-12-9",
          clause: "4.1.n.(1)–(2)",
          page: "13",
          categoryEn: "Materials — Class",
          categoryFa: "متریال — کلاس ورق و فورج",
          titleEn: "Plate Class 1 & Forging Class 2 (>440°C)",
          titleFa: "ورق Class 1 و فورج Class 2 (بالای 440°C)",
          requirementEn:
            "For 1Cr–½Mo / 1¼Cr–½Mo components exceeding 825°F (440°C): plates shall be Class 1 and forgings shall be Class 2.",
          requirementFa:
            "برای قطعات 1¼Cr–½Mo در دمای بالای 440°C، متریال ورق باید Class 1 و متریال فورج باید Class 2 باشد.",
          reasonEn: `${tag.material} at T = ${info.temperature} (>440°C)`,
          reasonFa: `${tag.material} در دمای ${info.temperature} (بالای 440°C)`,
          status: "mandatory",
        },
        {
          spec: "3-12-9",
          clause: "4.1.n.(3)",
          page: "13",
          categoryEn: "Materials — Chemistry",
          categoryFa: "متریال — آنالیز شیمیایی",
          titleEn: "Max Carbon ≤ 0.13 wt% (Base Metal)",
          titleFa: "حداکثر کربن متریال پایه ≤ 0.13 wt%",
          requirementEn:
            "Carbon content of all product forms (plates, forgings, pipes) shall not exceed 0.13 weight percent.",
          requirementFa:
            "مقدار کربن در تمام فرم‌های متریال (ورق، فورج، لوله) نباید از 0.13 درصد وزنی بیشتر شود.",
          reasonEn: `${tag.material} at T = ${info.temperature} (>440°C)`,
          reasonFa: `${tag.material} در دمای ${info.temperature} (بالای 440°C)`,
          status: "mandatory",
        },
        {
          spec: "3-12-9",
          clause: "4.1.n.(4)",
          page: "13",
          categoryEn: "Materials — Sn & P",
          categoryFa: "متریال — قلع و فسفر",
          titleEn: "Sn ≤ 0.015% & P ≤ 0.007% (Heat Analysis)",
          titleFa: "Sn ≤ 0.015% و P ≤ 0.007% (متریال و الکترود)",
          requirementEn:
            "Heat analysis content of tin (Sn) ≤ 0.015 wt% and phosphorus (P) ≤ 0.007 wt% for all pressure-containing parts and welding consumables.",
          requirementFa:
            "مقدار قلع (Sn ≤ 0.015 wt%) و فسفر (P ≤ 0.007 wt%) در آنالیز ذوب تمام قطعات تحت فشار و مصرفی‌های جوشکاری کنترل شود.",
          reasonEn: `${tag.material} at T = ${info.temperature} (>440°C)`,
          reasonFa: `${tag.material} در دمای ${info.temperature} (بالای 440°C)`,
          status: "mandatory",
        },
        {
          spec: "3-12-9",
          clause: "4.1.n.(5)",
          page: "13",
          categoryEn: "Welding Consumables",
          categoryFa: "مصرفی‌های جوشکاری",
          titleEn: "Weld Metal Carbon ≤ 0.10 wt%",
          titleFa: "حداکثر کربن مصرفی جوش ≤ 0.10 wt%",
          requirementEn:
            "Heat analysis carbon content of all 1Cr–½Mo and 1¼Cr–½Mo welding consumables shall not exceed 0.10 weight percent.",
          requirementFa:
            "مقدار کربن در آنالیز ذوب تمام مصرفی‌های جوشکاری 1¼Cr–½Mo نباید از 0.10 درصد وزنی بیشتر شود.",
          reasonEn: `${tag.material} at T = ${info.temperature} (>440°C)`,
          reasonFa: `${tag.material} در دمای ${info.temperature} (بالای 440°C)`,
          status: "mandatory",
        }
      );
    }

    rows.push({
      spec: "3-12-9",
      clause: "4.1.m",
      page: "13",
      categoryEn: "Materials — H₂ / Thick",
      categoryFa: "متریال — هیدروژن / ضخامت بالا",
      titleEn: "100% UT + PT/MT (If H₂ or t > 50 mm)",
      titleFa: "تست ۱۰۰٪ UT + PT/MT (در صورت H₂ یا ضخامت >50 mm)",
      requirementEn:
        "Applies if pressure-containing plates/forgings are in hydrogen service or exceed 2 in (50 mm) thickness.",
      requirementFa:
        "در صورت قرارگیری در سرویس هیدروژن یا ضخامت بیش از 50 mm الزامی است.",
      reasonEn: info.isHydrogen
        ? "Hydrogen Service"
        : "Conditional — non-H₂ (check if t > 50 mm)",
      reasonFa: info.isHydrogen
        ? "سرویس هیدروژن"
        : "مشروط — غیرهیدروژنی (در صورت ضخامت >50 mm)",
      status: info.isHydrogen ? "mandatory" : "conditional",
    });

    return { info, rows };
  }

  // ═══════════════════════════════════════════════════════════
  // 3) CARBON STEEL — SPEC 3-11-9
  // ═══════════════════════════════════════════════════════════
  if (info.isHydrogen) {
    rows.push(
      {
        spec: "3-11-9",
        clause: "3.6.b.(4)(a)",
        page: "8",
        categoryEn: "Design — Flanges",
        categoryFa: "طراحی — فلنج‌ها",
        titleEn: "No Slip-on Flanges",
        titleFa: "ممنوعیت فلنج Slip-on",
        requirementEn:
          "Slip-on flanges are strictly prohibited where design H₂ partial pressure exceeds 50 psia (3.5 kg/cm²a).",
        requirementFa:
          "استفاده از فلنج Slip-on در فشار جزئی هیدروژن بیش از 50 psia به‌طور کامل ممنوع است (فقط Weld Neck).",
        reasonEn: info.pressure ? `Hydrogen Service (P = ${info.pressure})` : "Hydrogen Service",
        reasonFa: info.pressure ? `سرویس هیدروژن (P = ${info.pressure})` : "سرویس هیدروژن",
        status: "mandatory",
      },
      {
        spec: "3-11-9",
        clause: "3.6.c.(1)",
        page: "10",
        categoryEn: "Design — Nozzles",
        categoryFa: "طراحی — نازل‌ها",
        titleEn: "Integrally Reinforced Nozzles Only",
        titleFa: "نازل تقویت یکپارچه (بدون پد و گاست)",
        requirementEn:
          "Integrally reinforced or balanced integral reinforcement nozzles are mandatory. Reinforcing pads and gussets are prohibited.",
        requirementFa:
          "نازل Integrally Reinforced یا Balanced Integral Reinforcement الزامی است. استفاده از Reinforcing Pad و گاست (Gusset) ممنوع است.",
        reasonEn: "Hydrogen Service",
        reasonFa: "سرویس هیدروژن",
        status: "mandatory",
      },
      {
        spec: "3-11-9",
        clause: "4.1.m.(1)",
        page: "12",
        categoryEn: "Materials — UT",
        categoryFa: "متریال — تست UT",
        titleEn: "100% UT on Plates & Forgings",
        titleFa: "تست ۱۰۰٪ UT ورق و فورج",
        requirementEn:
          "100% UT before forming on plates (ASME SA-435 + Supplement S1) and forgings (ASME SA-388 + Sec. VIII Div. 2 para. 3.3.4).",
        requirementFa:
          "تست ۱۰۰٪ UT روی ورق‌ها قبل از فرم‌دهی (ASME SA-435 + S1) و فورج‌ها (ASME SA-388 + VIII-2 para. 3.3.4).",
        reasonEn: "Hydrogen Service",
        reasonFa: "سرویس هیدروژن",
        status: "mandatory",
      },
      {
        spec: "3-11-9",
        clause: "4.1.m.(2)",
        page: "13",
        categoryEn: "Materials — PT/MT",
        categoryFa: "متریال — تست PT/MT",
        titleEn: "PT / MT on Bevels & Forgings",
        titleFa: "تست سطحی PT / MT لبه‌ها و فورج‌ها",
        requirementEn:
          "PT/MT on all machined forging surfaces, formed plate weld bevels plus min. 2 in (50 mm) adjacent, and all weld-overlay surfaces.",
        requirementFa:
          "تست PT/MT روی تمام سطوح فورج ماشین‌کاری‌شده، پخ جوش ورق‌های فرم‌داده‌شده به‌علاوه حداقل 50 mm اطراف و محل Weld Overlay.",
        reasonEn: "Hydrogen Service",
        reasonFa: "سرویس هیدروژن",
        status: "mandatory",
      },
      {
        spec: "3-11-9",
        clause: "5.1.i",
        page: "17",
        categoryEn: "Fabrication — Supports",
        categoryFa: "ساخت — ساپورت‌ها",
        titleEn: "Full-Pen Support Welds",
        titleFa: "جوش نفوذ کامل ساپورت‌ها",
        requirementEn:
          "All internal and external support welds (rings, lugs, brackets) must be full penetration, undercut-free, and continuous to support side.",
        requirementFa:
          "تمام جوش‌های داخلی و خارجی ساپورت‌ها (رینگ، لاگ، براکت) باید نفوذ کامل (Full Penetration) و کاملاً بدون Undercut باشند.",
        reasonEn: info.support ? `Support: ${info.support}` : "Hydrogen Service",
        reasonFa: info.support ? `ساپورت: ${info.support}` : "سرویس هیدروژن",
        status: "mandatory",
      },
      {
        spec: "3-11-9",
        clause: "5.1.k",
        page: "17",
        categoryEn: "Fabrication — Grinding",
        categoryFa: "ساخت — سنگ‌زنی جوش",
        titleEn: "Smooth Concave Fillet Welds",
        titleFa: "سنگ‌زنی نرم و مقعر جوش‌های گوشه",
        requirementEn:
          "All internal and external fillet welds on pressure-retaining parts must be ground to a smooth and generous concave contour.",
        requirementFa:
          "تمام Fillet Weldهای داخلی و خارجی روی قطعات تحت فشار باید با کانتور نرم و مقعر (Smooth & Concave) سنگ‌زنی شوند.",
        reasonEn: "Hydrogen Service",
        reasonFa: "سرویس هیدروژن",
        status: "mandatory",
      },
      {
        spec: "3-11-9",
        clause: "5.2.c / 5.2.j",
        page: "18–19",
        categoryEn: "Welding Consumables",
        categoryFa: "مصرفی‌های جوشکاری",
        titleEn: "Low-Hydrogen Electrodes & Rod Oven",
        titleFa: "الکترود کم‌هیدروژن و نگهداری در آون",
        requirementEn:
          "All welding consumables must be low-hydrogen type (ASME Sec. II Part C, SFA-5.1), sealed, dried, and held in heated ovens.",
        requirementFa:
          "تمام الکترودها و سیم‌جوش‌ها باید Low-Hydrogen (SFA-5.1) باشند، کاملاً خشک و در آون گرمکن نگهداری شوند.",
        reasonEn: "Hydrogen Service",
        reasonFa: "سرویس هیدروژن",
        status: "mandatory",
      },
      {
        spec: "3-11-9",
        clause: "5.4.a.(6)",
        page: "22",
        categoryEn: "Lining — Nozzle Liner",
        categoryFa: "لاینینگ — لاینر نازل",
        titleEn: "1/8\" NPS Vent Hole on Tubular Liner",
        titleFa: "سوراخ تهویه 1/8\" NPS در لاینر نازل",
        requirementEn:
          "For tubular nozzle liners welded at both ends: provide a 1/8 in NPS drilled & tapped vent hole to liner OD, closed with non-pressure-retaining plug.",
        requirementFa:
          "اگر نازلی دارای لاینر لوله‌ای جوش‌داده‌شده در دو انتها باشد: سوراخ تهویه 1/8\" NPS تا OD لاینر با پلاگ غیرمقاوم در برابر فشار الزامی است.",
        reasonEn: "Conditional — if tubular liner used",
        reasonFa: "مشروط — در صورت وجود لاینر نازل",
        status: "conditional",
      }
    );
  }

  if (info.isCyclic || info.isHighTemp370) {
    rows.push({
      spec: "3-11-9",
      clause: "3.7",
      page: "11",
      categoryEn: "Design — Cyclic / High-Temp",
      categoryFa: "طراحی — سیکلیک / دمای بالا",
      titleEn: "Zero Sharp Stress Risers",
      titleFa: "حذف تمرکز تنش و ناپیوستگی تیز",
      requirementEn:
        "Nozzle, support, and attachment details must avoid abrupt changes in section, notches, undercut, or localized stress risers.",
      requirementFa:
        "جزئیات نازل‌ها، ساپورت‌ها و اتصالات باید فاقد تغییر مقطع ناگهانی، ناپیوستگی تیز، Notch و Undercut باشند.",
      reasonEn: [
        info.isCyclic ? "Cyclic Service" : null,
        info.isHighTemp370 && info.temperature ? `T = ${info.temperature} (>370°C)` : null,
      ]
        .filter(Boolean)
        .join(" + "),
      reasonFa: [
        info.isCyclic ? "سرویس سیکلیک (Cyclic)" : null,
        info.isHighTemp370 && info.temperature ? `دما ${info.temperature} (بالای 370°C)` : null,
      ]
        .filter(Boolean)
        .join(" + "),
      status: "mandatory",
    });
  }

  if (info.isHydrogen) {
    rows.push(
      {
        spec: "3-11-9",
        clause: "6.2.b / 6.2.d",
        page: "28–29",
        categoryEn: "NDE — Overlay / Cladding",
        categoryFa: "بازرسی — Overlay / Cladding",
        titleEn: "100% UT (SA-578 S7) if T > 315°C",
        titleFa: "۱۰۰٪ UT (سطح S7) در صورت دما >315°C",
        requirementEn:
          "If P_H2 > 50 psia & T > 600°F (315°C) with austenitic SS overlay/cladding: 100% UT per SA-578 Level S7 (+10% Spot S6 post-PWHT for cladding).",
        requirementFa:
          "در فشار H₂ بالای 50 psia و دمای بالای 315°C روی Overlay/Cladding آستنیتیک: تست ۱۰۰٪ UT مطابق SA-578 S7.",
        reasonEn: info.isHighTemp315
          ? `T = ${info.temperature} (>315°C)`
          : `N/A — T = ${info.temperature || "—"} (≤315°C)`,
        reasonFa: info.isHighTemp315
          ? `دما ${info.temperature} (>315°C)`
          : `عدم شمول — دما ${info.temperature || "—"} (≤315°C)`,
        status: info.isHighTemp315 ? "mandatory" : "na",
      },
      {
        spec: "3-11-9",
        clause: "5.4.c.(7)",
        page: "25",
        categoryEn: "Lining — Disbonding",
        categoryFa: "لاینینگ — تست Disbonding",
        titleEn: "ASTM G 146 Disbonding Test if T > 370°C",
        titleFa: "تست جداشدگی ASTM G 146 (بالای 370°C)",
        requirementEn:
          "For austenitic SS weld deposit overlay operating above 700°F (370°C) in H₂ service, vendor must qualify disbonding resistance per ASTM G 146.",
        requirementFa:
          "برای Weld Overlay آستنیتیک در دمای بالای 370°C و سرویس هیدروژن، تست ASTM G 146 الزامی است.",
        reasonEn: info.isHighTemp370
          ? `T = ${info.temperature} (>370°C)`
          : `N/A — T = ${info.temperature || "—"} (≤370°C)`,
        reasonFa: info.isHighTemp370
          ? `دما ${info.temperature} (>370°C)`
          : `عدم شمول — دما ${info.temperature || "—"} (≤370°C)`,
        status: info.isHighTemp370 ? "mandatory" : "na",
      },
      {
        spec: "3-11-9",
        clause: "4.1.g / 5.3.m",
        page: "12 / 21",
        categoryEn: "Strength & Hardness",
        categoryFa: "استحکام و سختی",
        titleEn: "Max 100 ksi UTS & 200 HB (Post-PWHT)",
        titleFa: "حداکثر استحکام 100 ksi و سختی 200 HB",
        requirementEn:
          "Room-temp tensile strength max 100,000 psi (7030 kg/cm²). Where PWHT applies, max hardness 200 HB on shell, heads, nozzles & welds.",
        requirementFa:
          "حداکثر استحکام کششی 100,000 psi در دمای محیط و حداکثر سختی 200 HB پس از PWHT روی بدنه، عدسی، نازل‌ها و جوش‌ها.",
        reasonEn: "Carbon Steel PWHT check",
        reasonFa: "کنترل در صورت اعمال PWHT روی Carbon Steel",
        status: "mandatory",
      }
    );
  } else {
    rows.push({
      spec: "3-11-9",
      clause: "4.1.g / 5.3.m",
      page: "12 / 21",
      categoryEn: "Strength & Hardness",
      categoryFa: "استحکام و سختی",
      titleEn: "Max 100 ksi UTS & 200 HB (if PWHT)",
      titleFa: "حداکثر استحکام 100 ksi و سختی 200 HB (در صورت PWHT)",
      requirementEn:
        "General Carbon Steel rule: room-temp tensile strength max 100,000 psi. If PWHT applies, max hardness 200 HB.",
      requirementFa:
        "الزام عمومی کربن استیل: حداکثر استحکام کششی 100,000 psi و در صورت اعمال PWHT حداکثر سختی 200 HB.",
      reasonEn: `Carbon Steel (${tag.material || "CS"})`,
      reasonFa: `کربن استیل (${tag.material || "CS"})`,
      status: "conditional",
    });
  }

  return { info, rows };
}
