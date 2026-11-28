// src/lib/server/organization-store.ts
import fs from "fs";
import path from "path";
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
    "C:\\ESP_DATA\\live\\data\\organization_departments.json",
    path.join(process.cwd(), "..", "..", "ESP_DATA", "live", "data", "organization_departments.json"),
    path.join(process.cwd(), "data", "organization_departments.json"),
  ].filter(Boolean) as string[];
}

function getPrimaryWritePath(): string {
  const liveDir = "C:\\ESP_DATA\\live\\data";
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

  if (!result.some((d) => d.id === "advisory_audit")) {
    const advisoryIds = new Set(["consultants", "auditing_firm"]);
    const movedAdvisory: OrganizationRoleDefinition[] = [];
    if (ceoOffice) {
      ceoOffice.roles = ceoOffice.roles.filter((r) => {
        if (advisoryIds.has(r.id)) {
          movedAdvisory.push({ ...r, departmentId: "advisory_audit" });
          return false;
        }
        return true;
      });
    }
    const defaultAdv = ORGANIZATION_DEPARTMENTS.find((d) => d.id === "advisory_audit");
    const advDept: OrganizationDepartmentDefinition = {
      id: "advisory_audit",
      code: "ADV",
      nameFa: "مشاوران و حسابرسی",
      nameEn: "Advisory & Audit",
      badgeClass: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25",
      roles: movedAdvisory.length > 0 ? movedAdvisory : [...(defaultAdv?.roles || [])],
    };
    const depIdx = result.findIndex((d) => d.id === "deputies");
    if (depIdx >= 0) {
      result.splice(depIdx + 1, 0, advDept);
    } else {
      result.push(advDept);
    }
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
  const filteredRoles = dept.roles.filter((r) => r.id !== roleId);
  if (filteredRoles.length === dept.roles.length) return false;

  const updatedDept: OrganizationDepartmentDefinition = {
    ...dept,
    roles: filteredRoles,
  };

  const updatedList = [...current];
  updatedList[deptIndex] = updatedDept;
  return saveServerOrganizationDepartments(updatedList);
}
