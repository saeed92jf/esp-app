import type { User } from "../../types/admin.types";
import { isUserFemale } from "../AdminUserDossierPanel";
import { getLocalizedDepartmentName } from "../AdminUsersTable";

export type DeptCategory = "factory" | "engineering" | "admin" | "sales";

export interface DeptMetric {
  nameFa: string;
  nameEn: string;
  category: DeptCategory;
  active: number;
  inactive: number;
  total: number;
  activeShare: number;
  retentionRate: number;
}

export interface LocationMetric {
  nameFa: string;
  nameEn: string;
  active: number;
  inactive: number;
  total: number;
  retention: number;
  share: number;
}

export interface LabelCountShare {
  labelFa: string;
  labelEn: string;
  count: number;
  share: number;
}

export interface CohortPoint {
  label: string;
  active: number;
  inactive: number;
}

export interface ExecutiveAnalyticsSummary {
  hasData: boolean;
  totalHeadcount: number;
  activeCount: number;
  inactiveCount: number;
  retentionRate: number;
  attritionRate: number;
  maleActive: number;
  femaleActive: number;
  maleRatio: number;
  femaleRatio: number;
  maleTotal: number;
  femaleTotal: number;
  maleTotalRatio: number;
  femaleTotalRatio: number;
  leadershipCount: number;
  leadershipRatio: number;
  maleLeadership: number;
  femaleLeadership: number;
  maleLeadershipRatio: number;
  femaleLeadershipRatio: number;
  insuranceCount: number;
  insuranceRatio: number;
  deptMatrix: DeptMetric[];
  locationData: LocationMetric[];
  contractData: LabelCountShare[];
  degreeData: LabelCountShare[];
  cohortTrend: CohortPoint[];
}

function classifyDeptCategory(deptName: string): DeptCategory {
  const n = deptName.toLowerCase();
  if (
    n.includes("مهندسی") ||
    n.includes("پروژه") ||
    n.includes("تحقیق") ||
    n.includes("engineering") ||
    n.includes("project") ||
    n.includes("r&d")
  ) {
    return "engineering";
  }
  if (
    n.includes("تولید") ||
    n.includes("کارخانه") ||
    n.includes("کیفیت") ||
    n.includes("انبار") ||
    n.includes("نگهداری") ||
    n.includes("ایمنی") ||
    n.includes("تدارکات") ||
    n.includes("factory") ||
    n.includes("qc") ||
    n.includes("warehouse")
  ) {
    return "factory";
  }
  if (n.includes("فروش") || n.includes("بازار") || n.includes("sales") || n.includes("market")) {
    return "sales";
  }
  return "admin";
}

function normalizeDepartmentLabel(raw?: string): { fa: string; en: string } {
  const clean = (raw || "").trim();
  if (!clean) return { fa: "سایر واحدها", en: "Other Units" };
  return {
    fa: getLocalizedDepartmentName(clean, "fa"),
    en: getLocalizedDepartmentName(clean, "en"),
  };
}

function extractJoinYear(user: User): number | null {
  const raw = (user.employmentDate || user.joinedAt || user.createdAt || "").trim();
  if (!raw) return null;
  const jalaliMatch = raw.match(/\b(13[7-9]\d|14[0-2]\d)\b/);
  if (jalaliMatch) return Number(jalaliMatch[1]);
  const gregMatch = raw.match(/\b(20[0-3]\d)\b/);
  if (gregMatch) {
    const gy = Number(gregMatch[1]);
    return gy - 621;
  }
  return null;
}

export function computeExecutiveAnalytics(users: User[]): ExecutiveAnalyticsSummary {
  if (!users || users.length === 0) {
    return {
      hasData: false,
      totalHeadcount: 0,
      activeCount: 0,
      inactiveCount: 0,
      retentionRate: 0,
      attritionRate: 0,
      maleActive: 0,
      femaleActive: 0,
      maleRatio: 0,
      femaleRatio: 0,
      maleTotal: 0,
      femaleTotal: 0,
      maleTotalRatio: 0,
      femaleTotalRatio: 0,
      leadershipCount: 0,
      leadershipRatio: 0,
      maleLeadership: 0,
      femaleLeadership: 0,
      maleLeadershipRatio: 0,
      femaleLeadershipRatio: 0,
      insuranceCount: 0,
      insuranceRatio: 0,
      deptMatrix: [],
      locationData: [],
      contractData: [],
      degreeData: [],
      cohortTrend: [],
    };
  }

  const total = users.length;
  let act = 0;
  let inact = 0;
  let mAct = 0;
  let fAct = 0;
  let mTot = 0;
  let fTot = 0;
  let lead = 0;
  let mLead = 0;
  let fLead = 0;
  let ins = 0;

  const deptMap = new Map<string, { fa: string; en: string; active: number; inactive: number }>();
  const locMap = {
    parand: { active: 0, inactive: 0 },
    tehran: { active: 0, inactive: 0 },
  };
  const contractMap = {
    fullTime: 0,
    probation: 0,
    partTime: 0,
    seasonal: 0,
  };
  const degreeMap = {
    higher: 0,
    bachelor: 0,
    associate: 0,
    diploma: 0,
    belowDiploma: 0,
  };
  const cohortMap = new Map<number, { active: number; inactive: number }>();

  for (const u of users) {
    const isUserActive =
      u.accountStatus !== "inactive" &&
      u.employmentStatus !== "قطع همکاری" &&
      u.status !== "inactive";

    const loc = (u.workLocation || "").toLowerCase();
    const isTehran = loc.includes("تهران") || loc.includes("مرکزی") || loc.includes("office");

    const isFemale = isUserFemale(u);

    if (isFemale) fTot++;
    else mTot++;

    if (isUserActive) {
      act++;
      if (isFemale) {
        fAct++;
      } else {
        mAct++;
      }

      const titleStr = `${u.jobTitle || ""} ${u.jobPosition || ""}`;
      if (
        ["superadmin", "admin", "dept_admin", "manager", "supervisor"].includes(u.role) ||
        titleStr.includes("مدیر") ||
        titleStr.includes("سرپرست") ||
        titleStr.includes("معاون")
      ) {
        lead++;
        if (isFemale) fLead++;
        else mLead++;
      }

      if (u.insuranceType !== "none" && u.supplementaryPlan !== "ندارد") {
        ins++;
      }

      if (isTehran) locMap.tehran.active++;
      else locMap.parand.active++;

      const cType = (u.contractType || "تمام وقت").trim();
      if (cType.includes("آزمایش")) contractMap.probation++;
      else if (cType.includes("پاره")) contractMap.partTime++;
      else if (cType.includes("فصلی") || cType.includes("پروژه")) contractMap.seasonal++;
      else contractMap.fullTime++;

      const degCandidate = [
        u.educationDegree,
        u.education,
        (u as { educationDegreeEn?: string }).educationDegreeEn,
      ].find((v) => {
        const s = (v || "").trim();
        return Boolean(s && s !== "—" && s !== "-" && s !== "--");
      });
      const rawDeg = (degCandidate || "").trim().toLowerCase();
      if (
        rawDeg.includes("دکت") ||
        rawDeg.includes("ارشد") ||
        rawDeg.includes("فوق لیسانس") ||
        rawDeg.includes("master") ||
        rawDeg.includes("doc")
      ) {
        degreeMap.higher++;
      } else if (rawDeg.includes("کارشناس") || rawDeg.includes("لیسانس") || rawDeg.includes("bachelor")) {
        degreeMap.bachelor++;
      } else if (rawDeg.includes("کاردان") || rawDeg.includes("فوق دیپلم") || rawDeg.includes("associate")) {
        degreeMap.associate++;
      } else if (rawDeg.includes("دیپلم") && !rawDeg.includes("زیر")) {
        degreeMap.diploma++;
      } else {
        degreeMap.belowDiploma++;
      }
    } else {
      inact++;
      if (isTehran) locMap.tehran.inactive++;
      else locMap.parand.inactive++;
    }

    const deptLabel = normalizeDepartmentLabel(u.department);
    const curDept = deptMap.get(deptLabel.fa) || {
      fa: deptLabel.fa,
      en: deptLabel.en,
      active: 0,
      inactive: 0,
    };
    if (isUserActive) curDept.active++;
    else curDept.inactive++;
    deptMap.set(deptLabel.fa, curDept);

    const joinYear = extractJoinYear(u);
    if (joinYear && joinYear >= 1390 && joinYear <= 1410) {
      const curCohort = cohortMap.get(joinYear) || { active: 0, inactive: 0 };
      if (isUserActive) curCohort.active++;
      else curCohort.inactive++;
      cohortMap.set(joinYear, curCohort);
    }
  }

  const retentionRate = total > 0 ? (act / total) * 100 : 0;
  const attritionRate = total > 0 ? (inact / total) * 100 : 0;
  const femaleRatio = act > 0 ? (fAct / act) * 100 : 0;
  const maleRatio = act > 0 ? (mAct / act) * 100 : 0;
  const femaleTotalRatio = total > 0 ? (fTot / total) * 100 : 0;
  const maleTotalRatio = total > 0 ? (mTot / total) * 100 : 0;
  const leadershipRatio = act > 0 ? (lead / act) * 100 : 0;
  const femaleLeadershipRatio = lead > 0 ? (fLead / lead) * 100 : 0;
  const maleLeadershipRatio = lead > 0 ? (mLead / lead) * 100 : 0;
  const insuranceRatio = act > 0 ? (ins / act) * 100 : 0;

  const deptMatrix: DeptMetric[] = Array.from(deptMap.values())
    .map((d) => {
      const deptTotal = d.active + d.inactive;
      return {
        nameFa: d.fa,
        nameEn: d.en,
        category: classifyDeptCategory(d.fa),
        active: d.active,
        inactive: d.inactive,
        total: deptTotal,
        activeShare: act > 0 ? (d.active / act) * 100 : 0,
        retentionRate: deptTotal > 0 ? (d.active / deptTotal) * 100 : 0,
      };
    })
    .sort((a, b) => b.active - a.active || b.total - a.total);

  const parandTot = locMap.parand.active + locMap.parand.inactive;
  const tehranTot = locMap.tehran.active + locMap.tehran.inactive;

  const locationData: LocationMetric[] = [
    {
      nameFa: "کارخانه پرند یورواسلات",
      nameEn: "Parand Factory",
      active: locMap.parand.active,
      inactive: locMap.parand.inactive,
      total: parandTot,
      retention: parandTot > 0 ? Math.round((locMap.parand.active / parandTot) * 1000) / 10 : 0,
      share: act > 0 ? Math.round((locMap.parand.active / act) * 1000) / 10 : 0,
    },
    {
      nameFa: "دفتر مرکزی تهران",
      nameEn: "Tehran Head Office",
      active: locMap.tehran.active,
      inactive: locMap.tehran.inactive,
      total: tehranTot,
      retention: tehranTot > 0 ? Math.round((locMap.tehran.active / tehranTot) * 1000) / 10 : 0,
      share: act > 0 ? Math.round((locMap.tehran.active / act) * 1000) / 10 : 0,
    },
  ];

  const contractData: LabelCountShare[] = [
    {
      labelFa: "قرارداد تمام وقت",
      labelEn: "Full-Time",
      count: contractMap.fullTime,
      share: act > 0 ? Math.round((contractMap.fullTime / act) * 1000) / 10 : 0,
    },
    {
      labelFa: "دوره آزمایشی",
      labelEn: "Probationary",
      count: contractMap.probation,
      share: act > 0 ? Math.round((contractMap.probation / act) * 1000) / 10 : 0,
    },
    {
      labelFa: "قرارداد پاره وقت",
      labelEn: "Part-Time",
      count: contractMap.partTime,
      share: act > 0 ? Math.round((contractMap.partTime / act) * 1000) / 10 : 0,
    },
    {
      labelFa: "فصلی / پروژه‌ای",
      labelEn: "Seasonal / Project",
      count: contractMap.seasonal,
      share: act > 0 ? Math.round((contractMap.seasonal / act) * 1000) / 10 : 0,
    },
  ].filter((c) => c.count > 0);

  const degreeData: LabelCountShare[] = [
    {
      labelFa: "کارشناسی ارشد و دکتری",
      labelEn: "Master's & Ph.D.",
      count: degreeMap.higher,
      share: act > 0 ? Math.round((degreeMap.higher / act) * 1000) / 10 : 0,
    },
    {
      labelFa: "کارشناسی (لیسانس)",
      labelEn: "Bachelor's",
      count: degreeMap.bachelor,
      share: act > 0 ? Math.round((degreeMap.bachelor / act) * 1000) / 10 : 0,
    },
    {
      labelFa: "کاردانی (فوق دیپلم)",
      labelEn: "Associate",
      count: degreeMap.associate,
      share: act > 0 ? Math.round((degreeMap.associate / act) * 1000) / 10 : 0,
    },
    {
      labelFa: "دیپلم متوسطه",
      labelEn: "Diploma",
      count: degreeMap.diploma,
      share: act > 0 ? Math.round((degreeMap.diploma / act) * 1000) / 10 : 0,
    },
    {
      labelFa: "زیر دیپلم / مهارتی",
      labelEn: "Below Diploma",
      count: degreeMap.belowDiploma,
      share: act > 0 ? Math.round((degreeMap.belowDiploma / act) * 1000) / 10 : 0,
    },
  ];

  const cohortTrend: CohortPoint[] = Array.from(cohortMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, counts]) => ({
      label: String(year),
      active: counts.active,
      inactive: counts.inactive,
    }));

  return {
    hasData: true,
    totalHeadcount: total,
    activeCount: act,
    inactiveCount: inact,
    retentionRate,
    attritionRate,
    maleActive: mAct,
    femaleActive: fAct,
    maleRatio,
    femaleRatio,
    maleTotal: mTot,
    femaleTotal: fTot,
    maleTotalRatio,
    femaleTotalRatio,
    leadershipCount: lead,
    leadershipRatio,
    maleLeadership: mLead,
    femaleLeadership: fLead,
    maleLeadershipRatio,
    femaleLeadershipRatio,
    insuranceCount: ins,
    insuranceRatio,
    deptMatrix,
    locationData,
    contractData,
    degreeData,
    cohortTrend,
  };
}
