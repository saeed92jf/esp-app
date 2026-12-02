import {
  getOrganizationRoleCode,
  isMultiHolderOrgRole,
  resolveOrganizationDepartment,
  type OrganizationDepartmentDefinition,
  type OrganizationRoleDefinition,
} from "@/config/organization";
import { formatJobTitle } from "@/lib/person-names";
import type { User } from "../../types/admin.types";
import { isOrgUserActive, matchUsersForKeywords } from "../../data/corporate-org-chart";
import type { OrgChartNodeData, OrgChartStatusFilter } from "./OrganizationalChartTypes";
import {
  formatNodePersonName,
  getDepartmentAccentHex,
  getNodeAvatarColor,
  getNodeUserInitial,
} from "./OrganizationalChartUtils";

export const ROLE_EXTRA_KEYWORDS: Record<string, string[]> = {
  major_shareholder: ["سهامدار عمده", "مجمع سهامداران", "مجمع عمومی سهامداران", "major shareholder"],
  shareholder: ["سهامدار", "عضو مجمع", "مجمع سهامداران", "مجمع عمومی سهامداران", "shareholder"],
  chairman: ["رئیس هیئت مدیره", "رئیس هیئت", "chairman of the board", "chairman"],
  vice_chairman: ["نایب رئیس هیئت مدیره", "vice chairman"],
  board_member: ["عضو هیئت مدیره", "سهامدار و عضو هیئت مدیره", "board member"],
  ceo: ["مدیر عامل", "مدیرعامل", "managing director", "ceo", "chief executive officer"],
  executive_deputy: ["معاونت اجرایی", "معاون اجرایی", "executive deputy", "coo", "قائم مقام"],
  vp_engineering: ["معاونت مهندسی و پژوهش", "معاون مهندسی و پژوهش", "vp of engineering"],
  vp_projects: ["معاونت اجرایی پروژه‌ها", "vp of projects"],
  ceo_office_head: ["رئیس دفتر مدیر عامل", "مسئول دفتر", "head of ceo office", "ceo office"],
  ceo_assistant: ["دستیار مدیرعامل", "دستیار مدیر عامل", "ceo assistant", "executive assistant"],
  auditing_firm: ["موسسه حسابرسی", "حسابرسی", "auditing firm", "audit"],
  consultants: ["مشاوران", "مشاور", "consultants", "consultant", "advisor"],
  eng_manager: ["مدیر مهندسی", "مدیر دپارتمان مهندسی", "engineering manager"],
  eng_mech_manager: ["مدیر مهندسی مکانیک", "mechanical engineering manager"],
  eng_proc_manager: ["مدیر مهندسی فرآیند", "مدیر مهندسی فرایند", "process engineering manager"],
  factory_manager: ["مدیر کارخانه", "مدیر کارخانه و تولید", "factory manager"],
  project_manager: ["مدیر پروژه", "مدیر کنترل پروژه و برنامه ریزی", "مدیر کنترل پروژه", "project manager"],
  finance_sup: ["سرپرست اداری و مالی", "سرپرست امور مالی و اداری", "finance & admin supervisor"],
  finance_admin_sup: ["سرپرست امور مالی و اداری", "سرپرست اداری و مالی", "finance & admin supervisor"],
  accountant: ["حسابدار", "کارشناس حسابداری و مالی", "accountant"],
  accounting_finance_specialist: ["کارشناس حسابداری و مالی", "حسابدار", "accounting & finance specialist"],
  hr_accounting_specialist: ["کارشناس حسابداری و مالی", "accounting & finance specialist"],
  graphic_designer: ["طراح و گرافیست", "graphic designer"],
  mech_engineer: ["کارشناس مهندسی مکانیک", "mechanical engineer"],
  cad_designer: ["طراح و نقشه‌کش صنعتی", "industrial design & cad specialist"],
  it_sup: ["سرپرست فناوری اطلاعات", "it supervisor"],
  it_specialist: ["کارشناس فناوری اطلاعات", "کارمند فناوری اطلاعات", "it specialist"],
  head_chef: ["سر آشپز", "آشپزخانه", "head chef"],
  asst_cook: ["کمک آشپز", "assistant cook"],
};

export function getKeywordsForRole(role: OrganizationRoleDefinition): string[] {
  const extra = ROLE_EXTRA_KEYWORDS[role.id] || [];
  return Array.from(new Set([role.titleFa, role.titleEn, ...extra].filter(Boolean)));
}

function getUserTitlesList(u: User): string[] {
  const list: string[] = [];
  if (u.jobTitle) list.push(u.jobTitle);
  if (u.jobPosition) list.push(u.jobPosition);
  if (u.jobTitleEn) list.push(u.jobTitleEn);
  if (Array.isArray(u.extraPositions)) {
    for (const ep of u.extraPositions) {
      if (ep?.position) list.push(ep.position);
    }
  } else if (u.extraPositions && typeof u.extraPositions === "object" && (u.extraPositions as { position?: string }).position) {
    list.push((u.extraPositions as { position?: string }).position || "");
  }
  return list.map((s) => s.trim().toLowerCase()).filter(Boolean);
}

/**
 * Shared single-source-of-truth role holder matcher used identically by both
 * the 4-Tier Org Chart (d3-org-chart) and Dept Graph (Registry Studio).
 */
export function matchUsersForOrgRole(
  role: OrganizationRoleDefinition,
  dept: OrganizationDepartmentDefinition,
  users: User[],
  includeInactive: boolean = false
): User[] {
  const keywords = getKeywordsForRole(role);
  const isAssistantRole =
    role.id.includes("assistant") || role.titleFa.includes("دستیار");
  const requiredDeptHint =
    dept.id === "shareholders" ||
    dept.id === "executive_board" ||
    dept.id === "ceo_office" ||
    dept.id === "deputies" ||
    dept.id === "consultants_dept" ||
    dept.id === "auditing_dept" ||
    dept.id === "advisory_audit"
      ? undefined
      : dept.nameFa;

  const rawMatched = matchUsersForKeywords(
    users,
    keywords,
    requiredDeptHint,
    role.id,
    includeInactive
  );

  const filteredMatched =
    role.id === "ceo"
      ? rawMatched.filter((u) => {
          const titles = getUserTitlesList(u);
          return titles.some(
            (t) =>
              (t === "مدیر عامل" ||
                t === "مدیرعامل" ||
                t.includes("chief executive") ||
                t === "ceo") &&
              !t.includes("رئیس دفتر") &&
              !t.includes("دستیار") &&
              !t.includes("office") &&
              !t.includes("assistant")
          );
        })
      : role.id === "chairman"
      ? rawMatched.filter((u) => {
          if (u.orgPositionId === role.id) return true;
          const titles = getUserTitlesList(u);
          return titles.some(
            (t) =>
              (t.includes("رئیس هیئت") || t.includes("chairman")) &&
              !t.includes("نایب") &&
              !t.includes("vice")
          );
        })
      : isAssistantRole
      ? rawMatched
      : rawMatched.filter((u) => {
          const hasExactExtra = (u.extraPositions || []).some(
            (ep) => ep.roleId === role.id || ep.position?.trim() === role.titleFa
          );
          if (hasExactExtra) return true;
          if (role.id === "eng_manager" && u.orgPositionId && u.orgPositionId !== "eng_manager") {
            return false;
          }
          const pTitle = (u.jobTitle || u.jobPosition || "").trim();
          if (
            role.id === "eng_manager" &&
            (pTitle.includes("مکانیک") || pTitle.includes("فرآیند") || pTitle.includes("فرایند"))
          ) {
            return false;
          }
          return !pTitle.includes("دستیار") && !pTitle.toLowerCase().includes("assistant");
        });

  return !isMultiHolderOrgRole(role) ? filteredMatched.slice(0, 1) : filteredMatched;
}

const CONSOLIDATED_GOVERNANCE_ROLE_IDS = new Set([
  "major_shareholder",
  "shareholder",
  "chairman",
  "vice_chairman",
  "board_member",
  "ceo_office_head",
  "ceo_assistant",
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
  hideVacant: boolean = false,
  statusFilter: OrgChartStatusFilter = "active"
): OrgChartNodeData[] {
  if (!departments || departments.length === 0) return [];

  const includeInactive = statusFilter !== "active";
  const activeUsers =
    statusFilter === "active"
      ? users.filter(isOrgUserActive)
      : statusFilter === "inactive"
      ? users.filter((u) => !isOrgUserActive(u))
      : users;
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
  const deputiesDept = departments.find((d) => d.id === "deputies");

  const majorShareholderRole = shareholdersDept?.roles?.find((r) => r.id === "major_shareholder");
  const majorShareholderUsers = majorShareholderRole
    ? matchUsersForKeywords(activeUsers, getKeywordsForRole(majorShareholderRole), undefined, majorShareholderRole.id, includeInactive)
    : [];
  const deptShareholderUsers = activeUsers.filter((u) => {
    const dep = (u.department || "").trim();
    if (dep === "سهامداران" || dep.toLowerCase() === "shareholders") return true;
    return (u.extraPositions || []).some(
      (ep) =>
        ep?.department?.trim() === "سهامداران" ||
        ep?.position?.includes("مجمع عمومی سهامداران") ||
        ep?.position?.includes("مجمع سهامداران")
    );
  });
  const majorShareholderIds = new Set(majorShareholderUsers.map((u) => u.id));
  const otherShareholderUsers = dedupeUsersById([
    ...(shareholdersDept?.roles || [])
      .filter((r) => r.id !== "major_shareholder")
      .flatMap((r) => matchUsersForKeywords(activeUsers, getKeywordsForRole(r), undefined, r.id, includeInactive)),
    ...deptShareholderUsers,
  ]).filter((u) => !majorShareholderIds.has(u.id));

  const shareholderUsers = dedupeUsersById([
    ...majorShareholderUsers,
    ...otherShareholderUsers,
  ]);

  const chairmanRole = boardDept?.roles?.find((r) => r.id === "chairman");
  const viceChairmanRole = boardDept?.roles?.find((r) => r.id === "vice_chairman");

  const chairmanUsers = chairmanRole
    ? matchUsersForOrgRole(chairmanRole, boardDept!, activeUsers, includeInactive)
    : [];
  const chairmanIds = new Set(chairmanUsers.map((u) => u.id));
  const viceChairmanUsers = viceChairmanRole
    ? matchUsersForKeywords(activeUsers, getKeywordsForRole(viceChairmanRole), undefined, viceChairmanRole.id, includeInactive)
        .filter((u) => !chairmanIds.has(u.id))
        .slice(0, 1)
    : [];
  const boardLeadershipIds = new Set([
    ...chairmanUsers.map((u) => u.id),
    ...viceChairmanUsers.map((u) => u.id),
  ]);
  const otherBoardUsers = dedupeUsersById(
    (boardDept?.roles || [])
      .filter((r) => r.id !== "chairman" && r.id !== "vice_chairman")
      .flatMap((r) => matchUsersForKeywords(activeUsers, getKeywordsForRole(r), undefined, r.id, includeInactive))
  ).filter((u) => !boardLeadershipIds.has(u.id));

  const boardUsers = dedupeUsersById([
    ...chairmanUsers,
    ...viceChairmanUsers,
    ...otherBoardUsers,
  ]);

  const hasCeo = targetDepts.some((d) => d.roles?.some((r) => r.id === "ceo"));

  const SHAREHOLDERS_ID = "__gov_shareholders__";
  const BOARD_ID = "__gov_board__";
  const CEO_OFFICE_ID = "__gov_ceo_office__";
  const DEPUTIES_ID = "__gov_deputies__";
  const rootId = SHAREHOLDERS_ID;

  const primaryShareholder = shareholderUsers[0];
  const primaryBoardMember = boardUsers[0];

  type MemberEntryItem = NonNullable<OrgChartNodeData["memberEntries"]>[number];
  const toMemberEntry = (u: User, roleLabel?: string): MemberEntryItem => ({
    text: formatNodePersonName(u, locale, isRtl),
    roleLabel,
    isInactive: !isOrgUserActive(u),
    avatarUrl: u.avatar,
    avatarColor: getNodeAvatarColor(u),
    avatarInitial: getNodeUserInitial(u, isRtl),
  });

  const joinNames = (list: User[]) =>
    list.map((u) => formatNodePersonName(u, locale, isRtl)).join(isRtl ? "، " : ", ");

  const shareholderLines: string[] = [];
  const shareholderEntries: MemberEntryItem[] = [
    ...majorShareholderUsers.map((u) => toMemberEntry(u, isRtl ? "سهامدار عمده" : "Major")),
    ...otherShareholderUsers.map((u) => toMemberEntry(u, isRtl ? "سهامدار" : "Shareholder")),
  ];
  if (majorShareholderUsers.length > 0) {
    shareholderLines.push(
      isRtl
        ? `سهامدار عمده: ${joinNames(majorShareholderUsers)}`
        : `Major: ${joinNames(majorShareholderUsers)}`
    );
  }
  if (otherShareholderUsers.length > 0) {
    shareholderLines.push(
      isRtl
        ? `سهامداران: ${joinNames(otherShareholderUsers)}`
        : `Shareholders: ${joinNames(otherShareholderUsers)}`
    );
  }
  const shareholdersSummaryName = shareholderLines.join(" • ");

  const boardLines: string[] = [];
  const boardEntries: MemberEntryItem[] = [
    ...chairmanUsers.map((u) => toMemberEntry(u, isRtl ? "رئیس" : "Chair")),
    ...viceChairmanUsers.map((u) => toMemberEntry(u, isRtl ? "نایب رئیس" : "Vice")),
    ...otherBoardUsers.map((u) => toMemberEntry(u, isRtl ? "عضو" : "Member")),
  ];
  if (chairmanUsers[0]) {
    const chairName = formatNodePersonName(chairmanUsers[0], locale, isRtl);
    boardLines.push(isRtl ? `رئیس: ${chairName}` : `Chair: ${chairName}`);
  }
  if (viceChairmanUsers[0]) {
    const viceName = formatNodePersonName(viceChairmanUsers[0], locale, isRtl);
    boardLines.push(isRtl ? `نایب رئیس: ${viceName}` : `Vice: ${viceName}`);
  }
  if (otherBoardUsers.length > 0) {
    boardLines.push(
      isRtl
        ? `اعضا: ${joinNames(otherBoardUsers)}`
        : `Members: ${joinNames(otherBoardUsers)}`
    );
  }
  const boardSummaryName = boardLines.join(" • ");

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
    fullName: shareholdersSummaryName,
    memberLines: shareholderLines,
    memberEntries: shareholderEntries.length > 0 ? shareholderEntries : undefined,
    memberDetails: [
      ...majorShareholderUsers.map((u) => ({
        user: u,
        roleTitleFa: majorShareholderRole?.titleFa || "سهامدار عمده",
        roleTitleEn: majorShareholderRole?.titleEn || "Major Shareholder",
      })),
      ...otherShareholderUsers.map((u) => ({
        user: u,
        roleTitleFa: u.jobTitle || "سهامدار",
        roleTitleEn: "Shareholder",
      })),
    ],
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
    memberLines: boardLines,
    memberEntries: boardEntries.length > 0 ? boardEntries : undefined,
    memberDetails: [
      ...chairmanUsers.map((u) => ({
        user: u,
        roleTitleFa: chairmanRole?.titleFa || "رئیس هیئت مدیره",
        roleTitleEn: chairmanRole?.titleEn || "Chairman of the Board",
      })),
      ...viceChairmanUsers.map((u) => ({
        user: u,
        roleTitleFa: viceChairmanRole?.titleFa || "نایب رئیس هیئت مدیره",
        roleTitleEn: viceChairmanRole?.titleEn || "Vice Chairman",
      })),
      ...otherBoardUsers.map((u) => ({
        user: u,
        roleTitleFa: u.jobTitle || "عضو هیئت مدیره",
        roleTitleEn: "Board Member",
      })),
    ],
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

  const directUnderCeoParent = hasCeo ? "ceo" : BOARD_ID;

  // Consolidated Card: دفتر مدیر عامل (رئیس دفتر + دستیار مدیرعامل) directly under CEO
  const ceoOfficeHeadRole = ceoOfficeDept?.roles?.find((r) => r.id === "ceo_office_head");
  const ceoAssistantRole = ceoOfficeDept?.roles?.find((r) => r.id === "ceo_assistant");
  const ceoOfficeHeadUsers = ceoOfficeHeadRole
    ? matchUsersForKeywords(activeUsers, getKeywordsForRole(ceoOfficeHeadRole), undefined, ceoOfficeHeadRole.id, includeInactive)
    : [];
  const ceoAssistantUsers = ceoAssistantRole
    ? matchUsersForKeywords(activeUsers, getKeywordsForRole(ceoAssistantRole), undefined, ceoAssistantRole.id, includeInactive)
    : [];
  const ceoOfficeStaffUsers = dedupeUsersById([...ceoOfficeHeadUsers, ...ceoAssistantUsers]);
  const ceoOfficeLines: string[] = [
    isRtl
      ? `رئیس دفتر: ${ceoOfficeHeadUsers.length > 0 ? joinNames(ceoOfficeHeadUsers) : "بلاتصدی"}`
      : `Head: ${ceoOfficeHeadUsers.length > 0 ? joinNames(ceoOfficeHeadUsers) : "Vacant"}`,
    isRtl
      ? `دستیار مدیرعامل: ${ceoAssistantUsers.length > 0 ? joinNames(ceoAssistantUsers) : "بلاتصدی"}`
      : `Assistant: ${ceoAssistantUsers.length > 0 ? joinNames(ceoAssistantUsers) : "Vacant"}`,
  ];
  const ceoOfficeEntries: MemberEntryItem[] = [
    ...(ceoOfficeHeadUsers.length > 0
      ? ceoOfficeHeadUsers.map((u) => toMemberEntry(u, isRtl ? "رئیس دفتر" : "Head"))
      : [{ text: isRtl ? "بلاتصدی" : "Vacant", roleLabel: isRtl ? "رئیس دفتر" : "Head", isInactive: false, isVacant: true }]),
    ...(ceoAssistantUsers.length > 0
      ? ceoAssistantUsers.map((u) => toMemberEntry(u, isRtl ? "دستیار مدیرعامل" : "Assistant"))
      : [{ text: isRtl ? "بلاتصدی" : "Vacant", roleLabel: isRtl ? "دستیار مدیرعامل" : "Assistant", isInactive: false, isVacant: true }]),
  ];
  seenIds.add(CEO_OFFICE_ID);
  rawNodes.push({
    id: CEO_OFFICE_ID,
    parentId: directUnderCeoParent,
    titleFa: "دفتر مدیر عامل",
    titleEn: "CEO Office",
    departmentId: "ceo_office",
    departmentNameFa: ceoOfficeDept?.nameFa || "دفتر مدیر عامل",
    departmentNameEn: ceoOfficeDept?.nameEn || "CEO Office",
    departmentCode: ceoOfficeDept?.code || "CEO",
    level: "management",
    isManagerial: true,
    isVacant: ceoOfficeStaffUsers.length === 0,
    isGovernanceSpine: true,
    isStructuralGroup: true,
    fullName: ceoOfficeLines.join(" • "),
    memberLines: ceoOfficeLines,
    memberEntries: ceoOfficeEntries,
    memberDetails: [
      ...ceoOfficeHeadUsers.map((u) => ({
        user: u,
        roleTitleFa: ceoOfficeHeadRole?.titleFa || "رئیس دفتر مدیر عامل",
        roleTitleEn: ceoOfficeHeadRole?.titleEn || "Head of CEO Office",
      })),
      ...ceoAssistantUsers.map((u) => ({
        user: u,
        roleTitleFa: ceoAssistantRole?.titleFa || "دستیار مدیرعامل",
        roleTitleEn: ceoAssistantRole?.titleEn || "CEO Assistant",
      })),
    ],
    avatarUrl: ceoOfficeStaffUsers[0]?.avatar,
    avatarColor: getNodeAvatarColor(ceoOfficeStaffUsers[0]),
    avatarInitial: ceoOfficeStaffUsers[0] ? getNodeUserInitial(ceoOfficeStaffUsers[0], isRtl) : "د",
    accentColor: getDepartmentAccentHex("ceo_office"),
    user: ceoOfficeStaffUsers[0],
    matchedUsers: ceoOfficeStaffUsers,
    departmentDef: ceoOfficeDept,
  });

  // Consolidated Card: معاونت‌ها (each deputy role on its own line) directly under CEO
  if (deputiesDept && deputiesDept.roles.length > 0) {
    const deputyLines: string[] = [];
    const deputyEntries: MemberEntryItem[] = [];
    const deputyAllUsers: User[] = [];
    const deputyDetails: Array<{ user: User; roleTitleFa: string; roleTitleEn: string }> = [];
    for (const r of deputiesDept.roles) {
      seenIds.add(r.id);
      const rUsers = matchUsersForKeywords(activeUsers, getKeywordsForRole(r), undefined, r.id, includeInactive);
      deputyAllUsers.push(...rUsers);
      for (const u of rUsers) {
        deputyDetails.push({
          user: u,
          roleTitleFa: r.titleFa,
          roleTitleEn: r.titleEn || r.titleFa,
        });
      }
      const roleLabel = isRtl ? r.titleFa : r.titleEn;
      const namesText = rUsers.length > 0 ? joinNames(rUsers) : isRtl ? "بلاتصدی" : "Vacant";
      deputyLines.push(`${roleLabel}: ${namesText}`);
      if (rUsers.length > 0) {
        for (const u of rUsers) {
          deputyEntries.push(toMemberEntry(u, roleLabel));
        }
      } else {
        deputyEntries.push({
          text: isRtl ? "بلاتصدی" : "Vacant",
          roleLabel,
          isInactive: false,
          isVacant: true,
        });
      }
    }
    const dedupedDeputies = dedupeUsersById(deputyAllUsers);
    seenIds.add(DEPUTIES_ID);
    rawNodes.push({
      id: DEPUTIES_ID,
      parentId: directUnderCeoParent,
      titleFa: "معاونت‌ها",
      titleEn: "Executive Deputies",
      departmentId: "deputies",
      departmentNameFa: deputiesDept.nameFa,
      departmentNameEn: deputiesDept.nameEn,
      departmentCode: deputiesDept.code || "DEP",
      level: "executive",
      isManagerial: true,
      isVacant: dedupedDeputies.length === 0,
      isGovernanceSpine: true,
      isStructuralGroup: true,
      fullName: deputyLines.join(" • "),
      memberLines: deputyLines,
      memberEntries: deputyEntries,
      memberDetails: deputyDetails,
      avatarUrl: dedupedDeputies[0]?.avatar,
      avatarColor: getNodeAvatarColor(dedupedDeputies[0]),
      avatarInitial: dedupedDeputies[0] ? getNodeUserInitial(dedupedDeputies[0], isRtl) : "م",
      accentColor: getDepartmentAccentHex("deputies"),
      user: dedupedDeputies[0],
      matchedUsers: dedupedDeputies,
      departmentDef: deputiesDept,
    });
  }

  const deptHeadByDeptId = new Map<string, string>();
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
    if (deptHead?.id) {
      deptHeadByDeptId.set(dept.id, deptHead.id);
    }

    for (const role of roles) {
      if (!role.id || seenIds.has(role.id) || CONSOLIDATED_GOVERNANCE_ROLE_IDS.has(role.id)) {
        continue;
      }
      seenIds.add(role.id);

      const matched = matchUsersForOrgRole(role, dept, activeUsers, includeInactive);
      const primaryUser = matched[0];

      let parentId: string | null = null;
      if (role.id === "ceo") {
        // Tier 3: مدیرعامل (CEO) directly under Board of Directors
        parentId = BOARD_ID;
      } else if (
        dept.id === "ceo_office" ||
        dept.id === "deputies" ||
        dept.id === "consultants_dept" ||
        dept.id === "auditing_dept" ||
        dept.id === "advisory_audit" ||
        role.id === "consultants" ||
        role.id === "auditing_firm"
      ) {
        // CEO Office, Consultants, Auditing, and Deputies report directly to CEO
        parentId = directUnderCeoParent;
      } else if (role.parentRoleId && role.parentRoleId !== role.id) {
        parentId =
          role.parentRoleId === "ceo" ? directUnderCeoParent : role.parentRoleId;
      } else if (deptHead && role.id === deptHead.id) {
        parentId = directUnderCeoParent;
      } else if (deptHead && deptRoleIds.has(deptHead.id)) {
        parentId = deptHead.id;
      } else {
        parentId = directUnderCeoParent;
      }

      const fullName = primaryUser
        ? formatNodePersonName(primaryUser, locale, isRtl)
        : "";
      const govSubtitle = GOVERNANCE_SUBTITLES[role.id];
      const multiMemberLines =
        (role.id === "consultants" || matched.length > 1) && matched.length > 0
          ? matched.map((u) => formatNodePersonName(u, locale, isRtl))
          : undefined;
      const multiMemberEntries =
        matched.length > 0
          ? matched.map((u) => toMemberEntry(u))
          : undefined;

      rawNodes.push({
        id: role.id,
        parentId,
        titleFa: role.id === "ceo" ? "مدیرعامل (CEO)" : role.titleFa,
        titleEn: role.titleEn || role.titleFa,
        subtitleFa: govSubtitle?.fa,
        subtitleEn: govSubtitle?.en,
        memberLines: multiMemberLines,
        memberEntries: multiMemberEntries,
        departmentId: dept.id,
        departmentNameFa: dept.nameFa,
        departmentNameEn: dept.nameEn || dept.nameFa,
        departmentCode: dept.code,
        roleCode: getOrganizationRoleCode(role, departments),
        level: role.level,
        isManagerial: Boolean(role.isManagerial),
        isVacant: !primaryUser,
        isInactive: primaryUser ? !isOrgUserActive(primaryUser) : false,
        isGovernanceSpine: role.id === "chairman" || role.id === "ceo",
        isStructuralGroup: false,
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

  // Single Source of Truth Sync: ensure every position held by users in the User Table
  // also exists in the Org Chart even if its title/role wasn't in the static catalog yet.
  const normRoleText = (s?: string) =>
    (s || "")
      .trim()
      .toLowerCase()
      .replace(/[ي]/g, "ی")
      .replace(/[ك]/g, "ک")
      .replace(/[\u200c\s]+/g, " ");

  const synthNodesByKey = new Map<string, OrgChartNodeData>();
  const synthUsersByKey = new Map<string, User[]>();

  for (const u of activeUsers) {
    const userPositions: Array<{ deptName: string; title: string; roleId?: string }> = [];
    const primaryTitle = (u.jobTitle || u.jobPosition || "").trim();
    if (primaryTitle) {
      userPositions.push({
        deptName: (u.department || "").trim(),
        title: primaryTitle,
        roleId: u.orgPositionId?.trim() || undefined,
      });
    }
    if (Array.isArray(u.extraPositions)) {
      for (const ep of u.extraPositions) {
        if (ep?.position?.trim()) {
          userPositions.push({
            deptName: (ep.department || u.department || "").trim(),
            title: ep.position.trim(),
            roleId: ep.roleId?.trim() || undefined,
          });
        }
      }
    }

    for (const pos of userPositions) {
      const normTitle = normRoleText(pos.title);
      if (!normTitle) continue;
      const resolvedDept = pos.deptName
        ? resolveOrganizationDepartment(pos.deptName, departments)
        : departments[0];
      if (!resolvedDept) continue;
      // Consolidated governance departments (Shareholders, Board, CEO Office) never spawn child cards under CEO
      if (
        resolvedDept.id === "shareholders" ||
        resolvedDept.id === "executive_board" ||
        normTitle.includes("مجمع عمومی سهامداران") ||
        normTitle.includes("مجمع سهامداران")
      ) {
        continue;
      }
      if (
        departmentFilterId &&
        departmentFilterId !== "all" &&
        resolvedDept.id !== departmentFilterId
      ) {
        continue;
      }

      const alreadyMapped = rawNodes.some((n) => {
        if (!n.matchedUsers.some((mu) => mu.id === u.id)) return false;
        if (pos.roleId && n.id === pos.roleId) return true;
        if (normRoleText(n.titleFa) === normTitle || normRoleText(n.titleEn) === normTitle) return true;
        const extraAliases = ROLE_EXTRA_KEYWORDS[n.id] || [];
        if (extraAliases.some((kw) => normRoleText(kw) === normTitle)) return true;
        if (
          n.isStructuralGroup &&
          n.departmentId === resolvedDept.id &&
          (n.memberDetails || []).some(
            (md) => md.user.id === u.id && normRoleText(md.roleTitleFa) === normTitle
          )
        ) {
          return true;
        }
        return false;
      });
      if (alreadyMapped) continue;

      const synthKey = `${resolvedDept.id}::${normTitle}`;
      let list = synthUsersByKey.get(synthKey);
      if (!list) {
        list = [];
        synthUsersByKey.set(synthKey, list);
      }
      if (!list.some((x) => x.id === u.id)) {
        list.push(u);
      }

      if (!synthNodesByKey.has(synthKey)) {
        const nodeId = `__user_role__${resolvedDept.id}__${synthKey.replace(/[^a-z0-9\u0600-\u06ff]+/gi, "_")}`;
        if (seenIds.has(nodeId)) continue;
        seenIds.add(nodeId);

        const isMgr = normTitle.includes("مدیر") || normTitle.includes("سرپرست") || normTitle.includes("manager") || normTitle.includes("supervisor");
        const inferredLevel: OrganizationRoleDefinition["level"] =
          normTitle.includes("مدیر") || normTitle.includes("manager")
            ? "management"
            : normTitle.includes("سرپرست") || normTitle.includes("supervisor")
            ? "supervisor"
            : "specialist";
        const parentHead = deptHeadByDeptId.get(resolvedDept.id);
        const parentId = parentHead && seenIds.has(parentHead) ? parentHead : directUnderCeoParent;
        const accentColor = getDepartmentAccentHex(resolvedDept.id);

        const synthNode: OrgChartNodeData = {
          id: nodeId,
          parentId,
          titleFa: pos.title,
          titleEn: formatJobTitle(pos.title, "en") || pos.title,
          departmentId: resolvedDept.id,
          departmentNameFa: resolvedDept.nameFa,
          departmentNameEn: resolvedDept.nameEn || resolvedDept.nameFa,
          departmentCode: resolvedDept.code,
          level: inferredLevel,
          isManagerial: isMgr,
          isVacant: false,
          isInactive: false,
          isGovernanceSpine: false,
          isStructuralGroup: false,
          fullName: "",
          accentColor,
          avatarColor: getNodeAvatarColor(u),
          avatarInitial: getNodeUserInitial(u, isRtl),
          matchedUsers: [],
          departmentDef: resolvedDept,
        };
        synthNodesByKey.set(synthKey, synthNode);
        rawNodes.push(synthNode);
      }
    }
  }

  for (const [synthKey, node] of synthNodesByKey.entries()) {
    const usersForNode = synthUsersByKey.get(synthKey) || [];
    const primary = usersForNode[0];
    if (!primary) continue;
    node.matchedUsers = usersForNode;
    node.user = primary;
    node.fullName = formatNodePersonName(primary, locale, isRtl);
    node.fullNameFa = primary.fullNameFa;
    node.fullNameEn = primary.fullName || primary.name;
    node.employeeId = primary.employeeId;
    node.avatarUrl = primary.avatar;
    node.avatarColor = getNodeAvatarColor(primary);
    node.avatarInitial = getNodeUserInitial(primary, isRtl);
    node.email = primary.email;
    node.phone = primary.phone;
    node.workLocation = primary.workLocation;
    node.isInactive = !isOrgUserActive(primary);
    node.memberLines =
      usersForNode.length > 1
        ? usersForNode.map((usr) => formatNodePersonName(usr, locale, isRtl))
        : undefined;
    node.memberEntries = usersForNode.map((usr) => toMemberEntry(usr));
  }

  if (rawNodes.length === 0) return [];

  // Validate all parentIds exist and break any circular references
  const nodeMap = new Map(rawNodes.map((n) => [n.id, n]));
  const fallbackParent = directUnderCeoParent;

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
