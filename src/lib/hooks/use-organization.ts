// src/lib/hooks/use-organization.ts
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ORGANIZATION_DEPARTMENTS,
  setLiveOrganizationDepartments,
  getLiveOrganizationDepartments,
  getOrganizationDepartmentOptions,
  getOrganizationRoleOptions,
  resolveOrganizationDepartment,
  resolveOrganizationRole,
  type OrganizationDepartmentDefinition,
  type OrganizationRoleDefinition,
} from "@/config/organization";
import type { ComboboxOption } from "@/components/ui/combobox";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";

export function useOrganizationStructure() {
  const [departments, setDepartments] = useState<OrganizationDepartmentDefinition[]>(() => {
    return getLiveOrganizationDepartments();
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDepartments = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await fetch("/api/admin/organization", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load organization structure");
      const data = await res.json();
      if (data.success && Array.isArray(data.departments)) {
        setDepartments(data.departments);
        setLiveOrganizationDepartments(data.departments);
      }
    } catch (err: any) {
      console.warn("[useOrganizationStructure] Error loading, using fallback:", err);
      setError(err.message || "Failed to load");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDepartments();

    // Listen to local synchronization events
    const handleUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setDepartments(e.detail);
      }
    };

    window.addEventListener("esp_organization_updated", handleUpdate);
    return () => window.removeEventListener("esp_organization_updated", handleUpdate);
  }, [fetchDepartments]);

  const roles = useMemo(() => {
    return departments.flatMap((d) => d.roles || []);
  }, [departments]);

  // Combobox helpers backed by live state
  const departmentOptions = useCallback(
    (isRtl: boolean = true): ComboboxOption[] => {
      return getOrganizationDepartmentOptions(isRtl, departments);
    },
    [departments]
  );

  const roleOptions = useCallback(
    (deptNameOrId?: string, isRtl: boolean = true): ComboboxOption[] => {
      return getOrganizationRoleOptions(deptNameOrId, isRtl, departments);
    },
    [departments]
  );

  const resolveDept = useCallback(
    (raw?: string): OrganizationDepartmentDefinition => {
      return resolveOrganizationDepartment(raw, departments);
    },
    [departments]
  );

  const resolveRole = useCallback(
    (rawTitle?: string, deptHint?: string): OrganizationRoleDefinition | undefined => {
      return resolveOrganizationRole(rawTitle, deptHint, departments);
    },
    [departments]
  );

  // CRUD Mutations
  const addDepartment = async (newDept: Omit<OrganizationDepartmentDefinition, "roles"> & { roles?: OrganizationRoleDefinition[] }) => {
    const res = await fetchWithTimeout("/api/admin/organization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_department",
        payload: { department: newDept },
      }),
    }, 20000);
    const data = await res.json();
    if (!data.success) throw new Error(data.message || "خطا در افزودن دپارتمان");
    if (data.departments) {
      setDepartments(data.departments);
      setLiveOrganizationDepartments(data.departments);
    }
    return data.department;
  };

  const updateDepartment = async (deptId: string, updates: Partial<OrganizationDepartmentDefinition>) => {
    const res = await fetchWithTimeout("/api/admin/organization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_department",
        payload: { departmentId: deptId, updates },
      }),
    }, 20000);
    const data = await res.json();
    if (!data.success) throw new Error(data.message || "خطا در ویرایش دپارتمان");
    if (data.departments) {
      setDepartments(data.departments);
      setLiveOrganizationDepartments(data.departments);
    }
    return data.department;
  };

  const deleteDepartment = async (deptId: string) => {
    const res = await fetchWithTimeout("/api/admin/organization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete_department",
        payload: { departmentId: deptId },
      }),
    }, 20000);
    const data = await res.json();
    if (!data.success) throw new Error(data.message || "خطا در حذف دپارتمان");
    if (data.departments) {
      setDepartments(data.departments);
      setLiveOrganizationDepartments(data.departments);
    }
    return true;
  };

  const addRole = async (deptId: string, newRole: Omit<OrganizationRoleDefinition, "id" | "departmentId"> & { id?: string }) => {
    const res = await fetchWithTimeout("/api/admin/organization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_role",
        payload: { departmentId: deptId, role: newRole },
      }),
    }, 20000);
    const data = await res.json();
    if (!data.success) throw new Error(data.message || "خطا در افزودن سمت سازمانی");
    if (data.departments) {
      setDepartments(data.departments);
      setLiveOrganizationDepartments(data.departments);
    }
    return data.role;
  };

  const updateRole = async (deptId: string, roleId: string, updates: Partial<OrganizationRoleDefinition>) => {
    const res = await fetchWithTimeout("/api/admin/organization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_role",
        payload: { departmentId: deptId, roleId, updates },
      }),
    }, 20000);
    const data = await res.json();
    if (!data.success) throw new Error(data.message || "خطا در ویرایش سمت سازمانی");
    if (data.departments) {
      setDepartments(data.departments);
      setLiveOrganizationDepartments(data.departments);
    }
    return data.role;
  };

  const deleteRole = async (deptId: string, roleId: string) => {
    const res = await fetchWithTimeout("/api/admin/organization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete_role",
        payload: { departmentId: deptId, roleId },
      }),
    }, 20000);
    const data = await res.json();
    if (!data.success) throw new Error(data.message || "خطا در حذف سمت سازمانی");
    if (data.departments) {
      setDepartments(data.departments);
      setLiveOrganizationDepartments(data.departments);
    }
    return true;
  };

  const saveAllDepartments = async (
    nextDepartments: OrganizationDepartmentDefinition[]
  ) => {
    setDepartments(nextDepartments);
    setLiveOrganizationDepartments(nextDepartments);

    const res = await fetchWithTimeout("/api/admin/organization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_all",
        payload: { departments: nextDepartments },
      }),
    }, 20000);
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.message || "خطا در ذخیره ساختار درختی سازمان");
    }
    if (data.departments) {
      setDepartments(data.departments);
      setLiveOrganizationDepartments(data.departments);
    }
    return data.departments as OrganizationDepartmentDefinition[];
  };

  return {
    departments,
    roles,
    isLoading,
    error,
    refresh: fetchDepartments,
    departmentOptions,
    roleOptions,
    resolveDept,
    resolveRole,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    addRole,
    updateRole,
    deleteRole,
    saveAllDepartments,
  };
}
