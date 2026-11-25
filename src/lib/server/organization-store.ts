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

function loadDiskDepartments(): OrganizationDepartmentDefinition[] {
  try {
    for (const filePath of getCandidatePaths()) {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf-8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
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
