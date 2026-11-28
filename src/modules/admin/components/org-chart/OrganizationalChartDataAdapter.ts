import type { OrganizationDepartmentDefinition, OrganizationRoleDefinition } from "@/config/organization";
import type { User } from "../../types/admin.types";
import { isOrgUserActive, matchUsersForKeywords } from "../../data/corporate-org-chart";
import type { OrgChartNodeData } from "./OrganizationalChartTypes";
import {
  formatNodePersonName,
  getDepartmentAccentHex,
  getNodeAvatarColor,
  getNodeUserInitial,
} from "./OrganizationalChartUtils";

const ROLE_EXTRA_KEYWORDS: Record<string, string[]> = {
  chairman: ["رئیس هیئت مدیره", "رئیس هیئت", "chairman of the board", "chairman"],
  vice_chairman: ["نایب رئیس هیئت مدیره", "vice chairman"],
  board_member: ["عضو هیئت مدیره", "سهامدار و عضو هیئت مدیره", "board member"],
  ceo: ["مدیر عامل", "مدیرعامل", "managing director", "ceo", "chief executive officer"],
  executive_deputy: ["معاونت اجرایی", "معاون اجرایی", "executive deputy", "coo", "قائم مقام"],
  vp_engineering: ["معاونت مهندسی و پژوهش", "معاون مهندسی و پژوهش", "vp of engineering"],
  vp_projects: ["معاونت اجرایی پروژه‌ها", "vp of projects"],
  ceo_office_head: ["رئیس دفتر مدیر عامل", "مسئول دفتر", "head of ceo office", "ceo office"],
  auditing_firm: ["موسسه حسابرسی", "حسابرسی", "auditing firm", "audit"],
  consultants: ["مشاوران", "مشاور", "consultants", "consultant", "advisor"],
  eng_manager: ["مدیر مهندسی", "مدیر دپارتمان مهندسی", "engineering manager"],
  factory_manager: ["مدیر کارخانه", "مدیر کارخانه و تولید", "factory manager"],
};

function getKeywordsForRole(role: OrganizationRoleDefinition): string[] {
  const extra = ROLE_EXTRA_KEYWORDS[role.id] || [];
  return Array.from(new Set([role.titleFa, role.titleEn, ...extra].filter(Boolean)));
}

/**
 * Adapts live corporate departments and active personnel into a valid,
 * cycle-free, single-root hierarchy array compatible with d3-org-chart.
 */
export function adaptOrganizationToD3Tree(
  departments: OrganizationDepartmentDefinition[],
  users: User[],
  isRtl: boolean,
  locale: string,
  departmentFilterId: string = "all",
  hideVacant: boolean = false
): OrgChartNodeData[] {
  if (!departments || departments.length === 0) return [];

  const activeUsers = users.filter(isOrgUserActive);
  const rawNodes: OrgChartNodeData[] = [];
  const seenIds = new Set<string>();

  const targetDepts =
    departmentFilterId && departmentFilterId !== "all"
      ? departments.filter(
          (d) =>
            d.id === departmentFilterId ||
            d.id === "executive_board" ||
            d.id === "ceo_office"
        )
      : departments;

  // Identify top governance anchors
  const hasChairman = targetDepts.some((d) => d.roles?.some((r) => r.id === "chairman"));
  const hasCeo = targetDepts.some((d) => d.roles?.some((r) => r.id === "ceo"));
  const rootId = hasChairman ? "chairman" : hasCeo ? "ceo" : targetDepts[0]?.roles?.[0]?.id || "root";

  for (const dept of targetDepts) {
    const roles = dept.roles || [];
    if (roles.length === 0) continue;

    const deptRoleIds = new Set(roles.map((r) => r.id));
    const accentColor = getDepartmentAccentHex(dept.id);

    // Determine department head for roles without explicit parentRoleId
    const deptHead =
      roles.find((r) => r.level === "executive" && !r.parentRoleId) ||
      roles.find((r) => r.level === "management" && !r.parentRoleId) ||
      roles.find((r) => r.level === "management") ||
      roles.find((r) => r.level === "supervisor") ||
      roles[0];

    for (const role of roles) {
      if (!role.id || seenIds.has(role.id)) continue;
      seenIds.add(role.id);

      const keywords = getKeywordsForRole(role);
      const matched = matchUsersForKeywords(activeUsers, keywords);
      const primaryUser = matched[0];

      let parentId: string | null = null;
      if (role.id === rootId) {
        parentId = null;
      } else if (role.parentRoleId && role.parentRoleId !== role.id) {
        parentId = role.parentRoleId;
      } else if (dept.id === "shareholders") {
        parentId = rootId;
      } else if (dept.id === "executive_board") {
        parentId = rootId;
      } else if (dept.id === "ceo_office") {
        parentId = role.id === "ceo" ? rootId : hasCeo ? "ceo" : rootId;
      } else if (deptHead && role.id === deptHead.id) {
        // Top role of each operational department reports to CEO (or root)
        parentId = hasCeo ? "ceo" : rootId;
      } else if (deptHead && deptRoleIds.has(deptHead.id)) {
        parentId = deptHead.id;
      } else {
        parentId = hasCeo ? "ceo" : rootId;
      }

      const fullName = primaryUser
        ? formatNodePersonName(primaryUser, locale, isRtl)
        : "";

      rawNodes.push({
        id: role.id,
        parentId,
        titleFa: role.titleFa,
        titleEn: role.titleEn || role.titleFa,
        departmentId: dept.id,
        departmentNameFa: dept.nameFa,
        departmentNameEn: dept.nameEn || dept.nameFa,
        departmentCode: dept.code,
        level: role.level,
        isManagerial: Boolean(role.isManagerial),
        isVacant: !primaryUser,
        fullName,
        fullNameFa: primaryUser?.fullNameFa,
        fullNameEn: primaryUser?.fullName || primaryUser?.name,
        employeeId: primaryUser?.employeeId,
        avatarUrl: primaryUser?.avatar,
        avatarColor: getNodeAvatarColor(primaryUser),
        avatarInitial: getNodeUserInitial(primaryUser, isRtl),
        email: primaryUser?.email,
        phone: primaryUser?.phone,
        workLocation: primaryUser?.workLocation,
        accentColor,
        user: primaryUser,
        matchedUsers: matched,
        roleDef: role,
        departmentDef: dept,
      });
    }
  }

  if (rawNodes.length === 0) return [];

  // Validate all parentIds exist and break any circular references
  const nodeMap = new Map(rawNodes.map((n) => [n.id, n]));
  const fallbackParent = nodeMap.has("ceo") ? "ceo" : rootId;

  for (const node of rawNodes) {
    if (node.id === rootId) {
      node.parentId = null;
      continue;
    }
    if (!node.parentId || !nodeMap.has(node.parentId) || node.parentId === node.id) {
      node.parentId = fallbackParent === node.id ? null : fallbackParent;
    }
  }

  // Break cycles safely
  for (const node of rawNodes) {
    if (node.id === rootId) continue;
    const visited = new Set<string>([node.id]);
    let currId = node.parentId;
    while (currId) {
      if (visited.has(currId)) {
        node.parentId = fallbackParent === node.id ? rootId : fallbackParent;
        break;
      }
      visited.add(currId);
      currId = nodeMap.get(currId)?.parentId ?? null;
    }
  }

  if (!hideVacant) {
    return rawNodes;
  }

  // Safely filter out vacant non-root nodes and re-parent their children to nearest visible ancestor
  const visibleNodes = rawNodes.filter((n) => n.id === rootId || !n.isVacant);
  const visibleSet = new Set(visibleNodes.map((n) => n.id));

  for (const node of visibleNodes) {
    if (node.id === rootId) continue;
    let curr = node.parentId;
    const visited = new Set<string>([node.id]);
    while (curr && !visibleSet.has(curr) && !visited.has(curr)) {
      visited.add(curr);
      curr = nodeMap.get(curr)?.parentId ?? null;
    }
    node.parentId = curr && visibleSet.has(curr) ? curr : rootId;
  }

  return visibleNodes;
}
