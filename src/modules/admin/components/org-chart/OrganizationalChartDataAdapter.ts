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
  major_shareholder: ["سهامدار عمده", "مجمع سهامداران", "مجمع عمومی سهامداران", "major shareholder"],
  shareholder: ["سهامدار", "عضو مجمع", "مجمع سهامداران", "مجمع عمومی سهامداران", "shareholder"],
  chairman: ["رئیس هیئت مدیره", "رئیس هیئت", "chairman of the board", "chairman"],
  vice_chairman: ["نایب رئیس هیئت مدیره", "vice chairman"],
  board_member: ["عضو هیئت مدیره", "هیئت مدیره", "هیئت‌مدیره", "سهامدار و عضو هیئت مدیره", "board member"],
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

const CONSOLIDATED_GOVERNANCE_ROLE_IDS = new Set([
  "major_shareholder",
  "shareholder",
  "chairman",
  "vice_chairman",
  "board_member",
]);

const GOVERNANCE_SUBTITLES: Record<string, { fa: string; en: string }> = {
  chairman: {
    fa: "رئیس جلسات و دارای اختیارات قانونی و اساسنامه‌ای",
    en: "Chair of meetings with statutory & legal authority",
  },
  ceo: {
    fa: "مسئول اداره اجرایی شرکت در حدود اختیارات تفویض‌شده",
    en: "Responsible for executive management within delegated authority",
  },
};

function dedupeUsersById(users: User[]): User[] {
  const seen = new Set<string>();
  const result: User[] = [];
  for (const u of users) {
    if (!seen.has(u.id)) {
      seen.add(u.id);
      result.push(u);
    }
  }
  return result;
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
            d.id === "shareholders" ||
            d.id === "executive_board" ||
            d.id === "ceo_office"
        )
      : departments;

  // Gather consolidated users for General Assembly of Shareholders & Board of Directors
  const shareholdersDept = departments.find((d) => d.id === "shareholders");
  const boardDept = departments.find((d) => d.id === "executive_board");
  const ceoOfficeDept = departments.find((d) => d.id === "ceo_office");

  const shareholderUsers = dedupeUsersById(
    (shareholdersDept?.roles || []).flatMap((r) =>
      matchUsersForKeywords(activeUsers, getKeywordsForRole(r))
    )
  );

  const chairmanRole = boardDept?.roles?.find((r) => r.id === "chairman");
  const viceChairmanRole = boardDept?.roles?.find((r) => r.id === "vice_chairman");
  const chairmanUsers = chairmanRole
    ? matchUsersForKeywords(activeUsers, getKeywordsForRole(chairmanRole))
    : [];
  const viceChairmanUsers = viceChairmanRole
    ? matchUsersForKeywords(activeUsers, getKeywordsForRole(viceChairmanRole))
    : [];
  const otherBoardUsers = (boardDept?.roles || [])
    .filter((r) => r.id !== "chairman" && r.id !== "vice_chairman")
    .flatMap((r) => matchUsersForKeywords(activeUsers, getKeywordsForRole(r)));

  const boardUsers = dedupeUsersById([
    ...chairmanUsers,
    ...viceChairmanUsers,
    ...otherBoardUsers,
  ]);

  const hasCeo = targetDepts.some((d) => d.roles?.some((r) => r.id === "ceo"));

  const SHAREHOLDERS_ID = "__gov_shareholders__";
  const BOARD_ID = "__gov_board__";
  const SENIOR_MGMT_ID = "__gov_senior_mgmt__";
  const rootId = SHAREHOLDERS_ID;

  const primaryShareholder = shareholderUsers[0];
  const primaryBoardMember = boardUsers[0];

  const boardDisplayParts: string[] = [];
  if (chairmanUsers[0]) {
    const chairName = formatNodePersonName(chairmanUsers[0], locale, isRtl);
    boardDisplayParts.push(isRtl ? `رئیس: ${chairName}` : `Chair: ${chairName}`);
  }
  if (viceChairmanUsers[0]) {
    const viceName = formatNodePersonName(viceChairmanUsers[0], locale, isRtl);
    boardDisplayParts.push(isRtl ? `نایب رئیس: ${viceName}` : `Vice: ${viceName}`);
  }
  const boardSummaryName =
    boardDisplayParts.length > 0
      ? boardDisplayParts.join(" • ")
      : primaryBoardMember
      ? formatNodePersonName(primaryBoardMember, locale, isRtl)
      : "";

  // Tier 1: مجمع عمومی سهامداران
  seenIds.add(SHAREHOLDERS_ID);
  rawNodes.push({
    id: SHAREHOLDERS_ID,
    parentId: null,
    titleFa: "مجمع عمومی سهامداران",
    titleEn: "General Assembly of Shareholders",
    subtitleFa: "بالاترین مرجع تصمیم‌گیری شرکتی در حدود صلاحیت قانونی",
    subtitleEn: "Highest corporate decision-making authority",
    departmentId: "shareholders",
    departmentNameFa: shareholdersDept?.nameFa || "سهامداران",
    departmentNameEn: shareholdersDept?.nameEn || "Shareholders",
    departmentCode: shareholdersDept?.code || "SHD",
    level: "executive",
    isManagerial: true,
    isVacant: shareholderUsers.length === 0,
    isGovernanceSpine: true,
    isStructuralGroup: true,
    fullName: primaryShareholder ? formatNodePersonName(primaryShareholder, locale, isRtl) : "",
    fullNameFa: primaryShareholder?.fullNameFa,
    fullNameEn: primaryShareholder?.fullName || primaryShareholder?.name,
    avatarUrl: primaryShareholder?.avatar,
    avatarColor: getNodeAvatarColor(primaryShareholder),
    avatarInitial: primaryShareholder ? getNodeUserInitial(primaryShareholder, isRtl) : "م",
    accentColor: "#2563eb",
    user: primaryShareholder,
    matchedUsers: shareholderUsers,
    departmentDef: shareholdersDept,
  });

  // Tier 2: هیئت‌مدیره
  seenIds.add(BOARD_ID);
  rawNodes.push({
    id: BOARD_ID,
    parentId: SHAREHOLDERS_ID,
    titleFa: "هیئت‌مدیره",
    titleEn: "Board of Directors",
    subtitleFa: "منتخب مجمع عمومی",
    subtitleEn: "Elected by the General Assembly",
    departmentId: "executive_board",
    departmentNameFa: boardDept?.nameFa || "هیئت مدیره",
    departmentNameEn: boardDept?.nameEn || "Board of Directors",
    departmentCode: boardDept?.code || "BOD",
    level: "executive",
    isManagerial: true,
    isVacant: boardUsers.length === 0,
    isGovernanceSpine: true,
    isStructuralGroup: true,
    fullName: boardSummaryName,
    fullNameFa: primaryBoardMember?.fullNameFa,
    fullNameEn: primaryBoardMember?.fullName || primaryBoardMember?.name,
    avatarUrl: primaryBoardMember?.avatar,
    avatarColor: getNodeAvatarColor(primaryBoardMember),
    avatarInitial: primaryBoardMember ? getNodeUserInitial(primaryBoardMember, isRtl) : "هـ",
    accentColor: "#2563eb",
    user: primaryBoardMember,
    matchedUsers: boardUsers,
    departmentDef: boardDept,
  });

  // Tier 4: مدیران ارشد و مدیران واحدها (parented to CEO if present, else Board)
  const seniorMgmtParent = hasCeo ? "ceo" : BOARD_ID;
  seenIds.add(SENIOR_MGMT_ID);
  rawNodes.push({
    id: SENIOR_MGMT_ID,
    parentId: seniorMgmtParent,
    titleFa: "مدیران ارشد و مدیران واحدها",
    titleEn: "Senior Managers & Unit Heads",
    subtitleFa: "معاونت‌ها و مدیران دپارتمان‌های تخصصی",
    subtitleEn: "Executive deputies & department heads",
    departmentId: "ceo_office",
    departmentNameFa: ceoOfficeDept?.nameFa || "مدیریت اجرایی",
    departmentNameEn: ceoOfficeDept?.nameEn || "Executive Management",
    departmentCode: "EXEC",
    level: "executive",
    isManagerial: true,
    isVacant: false,
    isGovernanceSpine: true,
    isStructuralGroup: true,
    fullName: "",
    avatarColor: "#059669",
    avatarInitial: isRtl ? "م" : "M",
    accentColor: "#059669",
    matchedUsers: [],
    departmentDef: ceoOfficeDept,
  });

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
      if (!role.id || seenIds.has(role.id) || CONSOLIDATED_GOVERNANCE_ROLE_IDS.has(role.id)) {
        continue;
      }
      seenIds.add(role.id);

      const keywords = getKeywordsForRole(role);
      const matched = matchUsersForKeywords(activeUsers, keywords);
      const primaryUser = matched[0];

      let parentId: string | null = null;
      if (role.id === "ceo") {
        // Tier 3: مدیرعامل (CEO) directly under Board of Directors
        parentId = BOARD_ID;
      } else if (role.parentRoleId && role.parentRoleId !== role.id) {
        parentId =
          role.parentRoleId === "ceo" ? SENIOR_MGMT_ID : role.parentRoleId;
      } else if (dept.id === "ceo_office") {
        parentId = SENIOR_MGMT_ID;
      } else if (deptHead && role.id === deptHead.id) {
        parentId = SENIOR_MGMT_ID;
      } else if (deptHead && deptRoleIds.has(deptHead.id)) {
        parentId = deptHead.id;
      } else {
        parentId = SENIOR_MGMT_ID;
      }

      const fullName = primaryUser
        ? formatNodePersonName(primaryUser, locale, isRtl)
        : "";
      const govSubtitle = GOVERNANCE_SUBTITLES[role.id];

      rawNodes.push({
        id: role.id,
        parentId,
        titleFa: role.id === "ceo" ? "مدیرعامل (CEO)" : role.titleFa,
        titleEn: role.titleEn || role.titleFa,
        subtitleFa: govSubtitle?.fa,
        subtitleEn: govSubtitle?.en,
        departmentId: dept.id,
        departmentNameFa: dept.nameFa,
        departmentNameEn: dept.nameEn || dept.nameFa,
        departmentCode: dept.code,
        level: role.level,
        isManagerial: Boolean(role.isManagerial),
        isVacant: !primaryUser,
        isGovernanceSpine: role.id === "chairman" || role.id === "ceo",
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
        accentColor: role.id === "ceo" ? "#059669" : accentColor,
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
  const fallbackParent = SENIOR_MGMT_ID;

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

  // Safely filter out vacant non-spine nodes and re-parent their children to nearest visible ancestor
  const visibleNodes = rawNodes.filter(
    (n) => n.id === rootId || n.isGovernanceSpine || !n.isVacant
  );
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
