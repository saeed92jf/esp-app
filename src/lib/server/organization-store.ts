// src/lib/server/organization-store.ts
import fs from "fs";
import path from "path";
import { resolveEspDataDir } from "@/lib/server/esp-data-dir";
import {
  ORGANIZATION_DEPARTMENTS,
  setLiveOrganizationDepartments,
  type OrganizationDepartmentDefinition,
  type OrganizationRoleDefinition,
} from "@/config/organization";

declare global {
  // eslint-disable-next-line no-var
  var __espServerOrganizationDepartments: OrganizationDepartmentDefinition[] | undefined;
}

function getCandidatePaths(): string[] {
  return [
    process.env.ORGANIZATION_DEPARTMENTS_FILE,
    path.join(resolveEspDataDir(), "organization_departments.json"),
    path.join(process.cwd(), "..", "..", "ESP_DATA", "live", "data", "organization_departments.json"),
    path.join(process.cwd(), "data", "organization_departments.json"),
  ].filter(Boolean) as string[];
}

function getPrimaryWritePath(): string {
  const liveDir = resolveEspDataDir();
  if (fs.existsSync(liveDir)) {
    return path.join(liveDir, "organization_departments.json");
  }
  const fallbackDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(fallbackDir)) {
    try {
      fs.mkdirSync(fallbackDir, { recursive: true });
    } catch {
      // ignore
    }
  }
  return path.join(fallbackDir, "organization_departments.json");
}

function normalizeLoadedDepartments(
  departments: OrganizationDepartmentDefinition[]
): OrganizationDepartmentDefinition[] {
  const result = departments.map((d) => ({ ...d, roles: [...(d.roles || [])] }));
  const ceoOffice = result.find((d) => d.id === "ceo_office");
  const deputyRoleIds = new Set(["executive_deputy", "vp_engineering", "vp_projects"]);

  if (ceoOffice && !ceoOffice.roles.some((r) => r.id === "ceo_assistant")) {
    const headIdx = ceoOffice.roles.findIndex((r) => r.id === "ceo_office_head");
    const assistantRole: OrganizationRoleDefinition = {
      id: "ceo_assistant",
      departmentId: "ceo_office",
      titleFa: "دستیار مدیرعامل",
      titleEn: "CEO Assistant",
      level: "specialist",
      parentRoleId: headIdx >= 0 ? "ceo_office_head" : "ceo",
    };
    if (headIdx >= 0) {
      ceoOffice.roles.splice(headIdx + 1, 0, assistantRole);
    } else {
      ceoOffice.roles.push(assistantRole);
    }
  }

  if (!result.some((d) => d.id === "deputies")) {
    const movedRoles: OrganizationRoleDefinition[] = [];
    if (ceoOffice) {
      ceoOffice.roles = ceoOffice.roles.filter((r) => {
        if (deputyRoleIds.has(r.id)) {
          movedRoles.push({ ...r, departmentId: "deputies" });
          return false;
        }
        return true;
      });
    }
    const defaultDeputies = ORGANIZATION_DEPARTMENTS.find((d) => d.id === "deputies");
    const deputiesDept: OrganizationDepartmentDefinition = {
      id: "deputies",
      code: "DEP",
      nameFa: "معاونت‌ها",
      nameEn: "Executive Deputies",
      badgeClass: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
      roles: movedRoles.length > 0 ? movedRoles : [...(defaultDeputies?.roles || [])],
    };
    const ceoIdx = result.findIndex((d) => d.id === "ceo_office");
    if (ceoIdx >= 0) {
      result.splice(ceoIdx + 1, 0, deputiesDept);
    } else {
      result.push(deputiesDept);
    }
  }

  // Split advisory_audit (or legacy ceo_office roles) into separate consultants_dept and auditing_dept
  const advDeptIdx = result.findIndex((d) => d.id === "advisory_audit");
  let existingConsultants: OrganizationRoleDefinition[] = [];
  let existingAuditing: OrganizationRoleDefinition[] = [];

  if (advDeptIdx >= 0) {
    const advDept = result[advDeptIdx];
    existingConsultants = advDept.roles
      .filter((r) => r.id === "consultants")
      .map((r) => ({ ...r, departmentId: "consultants_dept" }));
    existingAuditing = advDept.roles
      .filter((r) => r.id === "auditing_firm")
      .map((r) => ({ ...r, departmentId: "auditing_dept" }));
    result.splice(advDeptIdx, 1);
  }
  if (ceoOffice) {
    ceoOffice.roles = ceoOffice.roles.filter((r) => {
      if (r.id === "consultants") {
        existingConsultants.push({ ...r, departmentId: "consultants_dept" });
        return false;
      }
      if (r.id === "auditing_firm") {
        existingAuditing.push({ ...r, departmentId: "auditing_dept" });
        return false;
      }
      return true;
    });
  }

  if (!result.some((d) => d.id === "consultants_dept")) {
    const defaultCon = ORGANIZATION_DEPARTMENTS.find((d) => d.id === "consultants_dept");
    const conDept: OrganizationDepartmentDefinition = {
      id: "consultants_dept",
      code: "CON",
      nameFa: "مشاوران",
      nameEn: "Consultants",
      badgeClass: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25",
      roles: existingConsultants.length > 0 ? existingConsultants : [...(defaultCon?.roles || [])],
    };
    const depIdx = result.findIndex((d) => d.id === "deputies");
    if (depIdx >= 0) {
      result.splice(depIdx + 1, 0, conDept);
    } else {
      result.push(conDept);
    }
  }

  if (!result.some((d) => d.id === "auditing_dept")) {
    const defaultAud = ORGANIZATION_DEPARTMENTS.find((d) => d.id === "auditing_dept");
    const audDept: OrganizationDepartmentDefinition = {
      id: "auditing_dept",
      code: "AUD",
      nameFa: "موسسه حسابرسی",
      nameEn: "Auditing Firm",
      badgeClass: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
      roles: existingAuditing.length > 0 ? existingAuditing : [...(defaultAud?.roles || [])],
    };
    const conIdx = result.findIndex((d) => d.id === "consultants_dept");
    if (conIdx >= 0) {
      result.splice(conIdx + 1, 0, audDept);
    } else {
      result.push(audDept);
    }
  }

  const rndDept = result.find((d) => d.id === "rnd");
  if (rndDept && rndDept.nameFa === "تحقیق و توسعه") {
    rndDept.nameFa = "تحقیق و توسعه دفتر";
    rndDept.nameEn = "Head Office R&D";
  }

  const mktDept = result.find((d) => d.id === "market_development");
  if (mktDept && !mktDept.roles.some((r) => r.id === "mkt_secretary")) {
    const mgrIdx = mktDept.roles.findIndex((r) => r.id === "mkt_manager");
    const secRole: OrganizationRoleDefinition = {
      id: "mkt_secretary",
      departmentId: "market_development",
      titleFa: "منشی مدیر توسعه بازار",
      titleEn: "Market Development Manager Secretary",
      level: "specialist",
      parentRoleId: "mkt_manager",
    };
    if (mgrIdx >= 0) {
      mktDept.roles.splice(mgrIdx + 1, 0, secRole);
    } else {
      mktDept.roles.push(secRole);
    }
  }

  const engDept = result.find((d) => d.id === "engineering");
  const needsInitialEngMigration = Boolean(engDept && !engDept.roles.some((r) => r.id === "eng_package"));
  if (engDept) {
    const defaultEng = ORGANIZATION_DEPARTMENTS.find((d) => d.id === "engineering");
    if (defaultEng) {
      const unitTitleUpdates: Record<string, { titleFa: string; titleEn: string; level: OrganizationRoleDefinition["level"]; parentRoleId?: string }> = {
        eng_package: { titleFa: "مدیر واحد پکیج", titleEn: "Package Unit Manager", level: "management", parentRoleId: "eng_mech_manager" },
        eng_mass_transfer: { titleFa: "مدیر واحد انتقال جرم و جداسازی", titleEn: "Mass Transfer / Separation Unit Manager", level: "management", parentRoleId: "eng_mech_manager" },
        eng_reactor_filtration: { titleFa: "مدیر واحد تجهیزات داخلی راکتور و فیلتراسیون", titleEn: "Reactor Int. / Filtration Unit Manager", level: "management", parentRoleId: "eng_mech_manager" },
      };
      const pkgDisciplineIds = new Set([
        "pkg_rotary_sup",
        "pkg_instrument_sup",
        "pkg_piping_sup",
        "pkg_electrical_sup",
        "pkg_civil_sup",
        "pkg_structural_sup",
        "pkg_plc_sup",
      ]);

      if (needsInitialEngMigration) {
        const diskById = new Map(
          engDept.roles.filter((r) => r.id !== "pkg_other_dep").map((r) => [r.id, r])
        );
        const mergedRoles: OrganizationRoleDefinition[] = [];
        const seenRoleIds = new Set<string>();

        for (const defRole of defaultEng.roles) {
          const fromDisk = diskById.get(defRole.id);
          const merged = fromDisk
            ? {
                ...fromDisk,
                ...(unitTitleUpdates[defRole.id] || {}),
                ...(pkgDisciplineIds.has(defRole.id) ? { parentRoleId: "eng_package" } : {}),
              }
            : { ...defRole };
          mergedRoles.push(merged);
          seenRoleIds.add(defRole.id);
        }

        for (const diskRole of engDept.roles) {
          if (diskRole.id !== "pkg_other_dep" && !seenRoleIds.has(diskRole.id)) {
            mergedRoles.push(diskRole);
            seenRoleIds.add(diskRole.id);
          }
        }

        engDept.roles = mergedRoles;
      } else {
        engDept.roles = engDept.roles
          .filter((r) => r.id !== "pkg_other_dep")
          .map((r) => ({
            ...r,
            ...(unitTitleUpdates[r.id] || {}),
            ...(pkgDisciplineIds.has(r.id) ? { parentRoleId: "eng_package" } : {}),
          }));
      }
    }
  }

  // Merge newly added canonical roles only on initial migration so deleted roles stay deleted
  if (needsInitialEngMigration) {
    for (const syncDeptId of ["finance", "admin_hr"]) {
      const liveD = result.find((d) => d.id === syncDeptId);
      const defD = ORGANIZATION_DEPARTMENTS.find((d) => d.id === syncDeptId);
      if (liveD && defD) {
        const existingIds = new Set((liveD.roles || []).map((r) => r.id));
        for (const r of defD.roles) {
          if (!existingIds.has(r.id)) {
            liveD.roles.push({ ...r });
            existingIds.add(r.id);
          }
        }
      }
    }
  }

  const detailDept = result.find((d) => d.id === "factory_detail");
  if (detailDept) {
    detailDept.roles = detailDept.roles.map((r) =>
      r.id === "tech_office_sup" && !r.parentRoleId ? { ...r, parentRoleId: "factory_manager" } : r
    );
  }
  const whDept = result.find((d) => d.id === "warehouse_logistics");
  if (whDept) {
    whDept.roles = whDept.roles.map((r) =>
      r.id === "warehouse_sup" && !r.parentRoleId ? { ...r, parentRoleId: "factory_manager" } : r
    );
  }
  const hrDept = result.find((d) => d.id === "admin_hr");
  const defaultHr = ORGANIZATION_DEPARTMENTS.find((d) => d.id === "admin_hr");
  if (hrDept && defaultHr) {
    const defaultParentMap = new Map(defaultHr.roles.map((r) => [r.id, r.parentRoleId]));
    hrDept.roles = hrDept.roles.map((r) =>
      !r.parentRoleId && defaultParentMap.get(r.id)
        ? { ...r, parentRoleId: defaultParentMap.get(r.id) }
        : r
    );
  }

  return result;
}

function loadDiskDepartments(): OrganizationDepartmentDefinition[] {
  try {
    for (const filePath of getCandidatePaths()) {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf-8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return normalizeLoadedDepartments(parsed);
        }
      }
    }
  } catch (err) {
    console.warn("[organization-store] Failed to read disk departments, falling back to default:", err);
  }

  // If file doesn't exist yet, seed it with the official default structure
  try {
    const targetFile = getPrimaryWritePath();
    const dir = path.dirname(targetFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(targetFile, JSON.stringify(ORGANIZATION_DEPARTMENTS, null, 2), "utf-8");
  } catch (seedErr) {
    console.warn("[organization-store] Failed to seed initial organization file:", seedErr);
  }

  return JSON.parse(JSON.stringify(ORGANIZATION_DEPARTMENTS));
}

export function getServerOrganizationDepartments(): OrganizationDepartmentDefinition[] {
  if (!global.__espServerOrganizationDepartments) {
    global.__espServerOrganizationDepartments = loadDiskDepartments();
    // Synchronize the server-side module singleton
    setLiveOrganizationDepartments(global.__espServerOrganizationDepartments);
  }
  return global.__espServerOrganizationDepartments;
}

export function saveServerOrganizationDepartments(
  departments: OrganizationDepartmentDefinition[]
): boolean {
  if (!Array.isArray(departments) || departments.length === 0) {
    return false;
  }

  global.__espServerOrganizationDepartments = departments;
  setLiveOrganizationDepartments(departments);

  try {
    const targetFile = getPrimaryWritePath();
    const dir = path.dirname(targetFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Create backup before writing
    if (fs.existsSync(targetFile)) {
      try {
        fs.copyFileSync(targetFile, `${targetFile}.bak`);
      } catch {
        // ignore backup error
      }
    }

    fs.writeFileSync(targetFile, JSON.stringify(departments, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("[organization-store] Failed to save departments to disk:", err);
    return false;
  }
}

export function addServerDepartment(
  newDept: OrganizationDepartmentDefinition
): OrganizationDepartmentDefinition {
  const current = getServerOrganizationDepartments();
  const exists = current.some((d) => d.id === newDept.id || d.code.toLowerCase() === newDept.code.toLowerCase());
  if (exists) {
    throw new Error(`دپارتمانی با شناسه ${newDept.id} یا کد ${newDept.code} از قبل وجود دارد.`);
  }

  const updated = [...current, newDept];
  saveServerOrganizationDepartments(updated);
  return newDept;
}

export function updateServerDepartment(
  deptId: string,
  updates: Partial<OrganizationDepartmentDefinition>
): OrganizationDepartmentDefinition | null {
  const current = getServerOrganizationDepartments();
  const index = current.findIndex((d) => d.id === deptId);
  if (index === -1) return null;

  const target = current[index];
  const merged: OrganizationDepartmentDefinition = {
    ...target,
    ...updates,
    id: target.id, // ID must remain immutable
    roles: updates.roles ? updates.roles : target.roles,
  };

  const updated = [...current];
  updated[index] = merged;
  saveServerOrganizationDepartments(updated);
  return merged;
}

export function deleteServerDepartment(deptId: string): boolean {
  const current = getServerOrganizationDepartments();
  const filtered = current.filter((d) => d.id !== deptId);
  if (filtered.length === current.length) return false;

  return saveServerOrganizationDepartments(filtered);
}

export function addServerRole(
  deptId: string,
  newRole: OrganizationRoleDefinition
): OrganizationRoleDefinition | null {
  const current = getServerOrganizationDepartments();
  const deptIndex = current.findIndex((d) => d.id === deptId);
  if (deptIndex === -1) return null;

  const dept = current[deptIndex];
  const roleExists = dept.roles.some((r) => r.id === newRole.id);
  const finalRole: OrganizationRoleDefinition = {
    ...newRole,
    id: roleExists ? `${newRole.id}_${Date.now()}` : newRole.id,
    departmentId: dept.id,
  };

  const updatedDept: OrganizationDepartmentDefinition = {
    ...dept,
    roles: [...dept.roles, finalRole],
  };

  const updatedList = [...current];
  updatedList[deptIndex] = updatedDept;
  saveServerOrganizationDepartments(updatedList);
  return finalRole;
}

export function updateServerRole(
  deptId: string,
  roleId: string,
  updates: Partial<OrganizationRoleDefinition>
): OrganizationRoleDefinition | null {
  const current = getServerOrganizationDepartments();
  const deptIndex = current.findIndex((d) => d.id === deptId);
  if (deptIndex === -1) return null;

  const dept = current[deptIndex];
  const roleIndex = dept.roles.findIndex((r) => r.id === roleId);
  if (roleIndex === -1) return null;

  const existingRole = dept.roles[roleIndex];
  const mergedRole: OrganizationRoleDefinition = {
    ...existingRole,
    ...updates,
    id: existingRole.id,
    departmentId: dept.id,
  };

  const updatedRoles = [...dept.roles];
  updatedRoles[roleIndex] = mergedRole;

  const updatedDept: OrganizationDepartmentDefinition = {
    ...dept,
    roles: updatedRoles,
  };

  const updatedList = [...current];
  updatedList[deptIndex] = updatedDept;
  saveServerOrganizationDepartments(updatedList);
  return mergedRole;
}

export function deleteServerRole(deptId: string, roleId: string): boolean {
  const current = getServerOrganizationDepartments();
  const deptIndex = current.findIndex((d) => d.id === deptId);
  if (deptIndex === -1) return false;

  const dept = current[deptIndex];
  const deletedRole = dept.roles.find((r) => r.id === roleId);
  if (!deletedRole) {
    // Synthesized user_role_* or already-removed roles succeed cleanly as idempotent delete
    return roleId.startsWith("user_role_");
  }

  const fallbackParent = deletedRole.parentRoleId;
  const filteredRoles = dept.roles
    .filter((r) => r.id !== roleId)
    .map((r) =>
      r.parentRoleId === roleId ? { ...r, parentRoleId: fallbackParent } : r
    );

  const updatedDept: OrganizationDepartmentDefinition = {
    ...dept,
    roles: filteredRoles,
  };

  const updatedList = [...current];
  updatedList[deptIndex] = updatedDept;
  return saveServerOrganizationDepartments(updatedList);
}
