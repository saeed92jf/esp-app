import type { User } from "../../types/admin.types";
import type { OrgChartNodeData } from "./OrganizationalChartTypes";
import { formatPersonName } from "@/lib/person-names";

const AVATAR_PALETTE = [
  "#2563eb",
  "#0284c7",
  "#8b5cf6",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#14b8a6",
  "#6366f1",
];

const DEPT_ACCENT_COLORS: Record<string, string> = {
  shareholders: "#d97706",
  executive_board: "#e11d48",
  ceo_office: "#1d4ed8",
  deputies: "#0284c7",
  consultants_dept: "#6366f1",
  auditing_dept: "#8b5cf6",
  advisory_audit: "#6366f1",
  engineering: "#2563eb",
  project_control: "#4f46e5",
  market_development: "#0d9488",
  factory_manufacturing: "#059669",
  factory_detail: "#0284c7",
  factory_qc: "#7c3aed",
  procurement: "#ea580c",
  it_systems: "#2563eb",
  hseq: "#16a34a",
  finance: "#475569",
  admin_hr: "#64748b",
  warehouse_logistics: "#d97706",
  rnd: "#9333ea",
  iss: "#0891b2",
};

export function escapeHtml(value: string | undefined | null): string {
  if (!value) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getDepartmentAccentHex(deptId: string): string {
  return DEPT_ACCENT_COLORS[deptId] || "#2563eb";
}

export function getNodeAvatarColor(user?: User): string {
  if (!user) return "#2563eb";
  if (user.avatarColor && user.avatarColor.startsWith("#")) return user.avatarColor;
  let hash = 0;
  for (let i = 0; i < user.id.length; i++) {
    hash = user.id.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

export function getNodeUserInitial(user: User | undefined | null, isRtl: boolean): string {
  if (!user) return "?";
  if (!isRtl) {
    const enName = user.firstName || user.fullName || user.name || "";
    const match = enName.match(/[a-zA-Z]/);
    if (match) return match[0].toUpperCase();
    if (user.email) {
      const emMatch = user.email.match(/[a-zA-Z]/);
      if (emMatch) return emMatch[0].toUpperCase();
    }
  } else {
    if (user.firstNameFa?.trim()) return user.firstNameFa.trim().charAt(0);
    if (user.fullNameFa?.trim()) {
      const match = user.fullNameFa.match(/[\u0600-\u06FF]/);
      if (match) return match[0];
    }
  }
  const anyName = user.fullNameFa || user.name || user.fullName || "U";
  return anyName.trim().charAt(0).toUpperCase();
}

export function formatNodePersonName(
  user: User | undefined | null,
  locale: string,
  isRtl: boolean
): string {
  if (!user) return "";
  const rawFa = user.fullNameFa || "";
  const rawEn = user.fullName || user.name || "";
  const faCandidate = rawFa || formatPersonName(rawEn, "fa") || rawEn;
  const enCandidate = rawEn || formatPersonName(rawFa, "en") || rawFa;

  if (!isRtl || locale === "en") {
    return formatPersonName(enCandidate, "en") || enCandidate || faCandidate;
  }
  return formatPersonName(faCandidate, "fa") || faCandidate || enCandidate;
}

export function findMatchingChartNodes(
  nodes: OrgChartNodeData[],
  rawQuery: string
): OrgChartNodeData[] {
  const norm = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[ي]/g, "ی")
      .replace(/[ك]/g, "ک")
      .replace(/[\u200c\s]+/g, " ");

  const q = norm(rawQuery);
  if (!q) return [];

  return nodes.filter((node) => {
    const haystack = norm(
      [
        node.titleFa,
        node.titleEn,
        node.departmentNameFa,
        node.departmentNameEn,
        node.departmentCode,
        node.fullName,
        node.fullNameFa || "",
        node.fullNameEn || "",
        node.employeeId || "",
        ...(node.memberLines || []),
        ...(node.memberEntries || []).map((m) => `${m.text} ${m.roleLabel || ""}`),
        ...node.matchedUsers.flatMap((u) => [
          u.fullNameFa || "",
          u.fullName || "",
          u.name || "",
          u.employeeId || "",
        ]),
      ].join(" ")
    );

    return haystack.includes(q);
  });
}
