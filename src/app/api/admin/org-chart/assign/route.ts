// src/app/api/admin/org-chart/assign/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  getServerAdminUsers,
  batchUpdateServerAdminUsers,
} from "@/lib/server/admin-store";
import { getServerOrganizationDepartments } from "@/lib/server/organization-store";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import {
  resolveOrganizationRole,
  resolveOrganizationDepartment,
  getOrganizationRoleCode,
  isMultiHolderOrgRole,
  isSameOrgPosition,
} from "@/config/organization";
import type { User } from "@/modules/admin/types/admin.types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      userId,
      department,
      jobTitle,
      role,
      manager,
      directManager,
      managerId,
      autoCascadeSubordinates = true,
      preserveExistingPositions = true,
    } = body;

    if (!userId || !department || !jobTitle) {
      return NextResponse.json(
        { error_code: "VALIDATION_ERROR", message: "شناسه کاربر، دپارتمان و سمت شغلی الزامی است." },
        { status: 422 }
      );
    }

    const { data: allUsers } = getServerAdminUsers();
    const targetUser = allUsers.find((u) => u.id === userId);
    if (!targetUser) {
      return NextResponse.json(
        { error_code: "NOT_FOUND", message: `کاربر با شناسه ${userId} یافت نشد.` },
        { status: 404 }
      );
    }

    const liveDepts = getServerOrganizationDepartments();
    const deptDef = resolveOrganizationDepartment(department, liveDepts);
    const roleDef = resolveOrganizationRole(jobTitle, deptDef.nameFa, liveDepts);
    const roleCode = roleDef ? getOrganizationRoleCode(roleDef, liveDepts) : "";
    const isMultiHolder = isMultiHolderOrgRole(roleDef, jobTitle);
    const isManagerial = !isMultiHolder;

    const batchUpdates: Array<{ id: string; updates: Partial<User> }> = [];
    const vacatedPreviousHolders: Array<{ id: string; name: string }> = [];
    let affectedSubordinatesCount = 0;

    const targetDisplayName = targetUser.name || targetUser.fullNameFa || targetUser.fullName;

    // Build preserved multi-hat positions for the target user (excluding duplicates of the newly assigned role)
    const targetPosEntry = {
      department: deptDef.nameFa || department,
      position: jobTitle.trim(),
      roleId: roleDef?.id || "",
      roleCode,
    };

    const existingTargetPositions: Array<{ department: string; position: string; roleId?: string; roleCode?: string }> = [];
    if (preserveExistingPositions) {
      const primPos = (targetUser.jobTitle || targetUser.jobPosition || "").trim();
      const primDept = (targetUser.department || "").trim();
      if (primDept && primPos && !isSameOrgPosition({ department: primDept, position: primPos, roleId: targetUser.orgPositionId }, targetPosEntry, liveDepts)) {
        const primRoleDef = resolveOrganizationRole(targetUser.orgPositionId || primPos, primDept, liveDepts);
        existingTargetPositions.push({
          department: primDept,
          position: primPos,
          roleId: targetUser.orgPositionId || primRoleDef?.id || "",
          roleCode: targetUser.orgPositionCode || (primRoleDef ? getOrganizationRoleCode(primRoleDef, liveDepts) : ""),
        });
      }
      for (const ep of targetUser.extraPositions || []) {
        if (ep?.department?.trim() && ep?.position?.trim() && !isSameOrgPosition(ep, targetPosEntry, liveDepts)) {
          if (!existingTargetPositions.some((x) => isSameOrgPosition(x, ep, liveDepts))) {
            const epRoleDef = resolveOrganizationRole(ep.roleId || ep.position, ep.department, liveDepts);
            existingTargetPositions.push({
              department: ep.department.trim(),
              position: ep.position.trim(),
              roleId: ep.roleId || epRoleDef?.id || "",
              roleCode: ep.roleCode || (epRoleDef ? getOrganizationRoleCode(epRoleDef, liveDepts) : ""),
            });
          }
        }
      }
    }

    // For single-holder managerial seats: vacate the same managerial seat from any previous holder
    if (isManagerial) {
      for (const prevUser of allUsers) {
        if (prevUser.id === targetUser.id) continue;
        const prevPrimaryPos = (prevUser.jobTitle || prevUser.jobPosition || "").trim();
        const prevPrimaryDept = (prevUser.department || "").trim();
        const matchesPrimary = Boolean(
          prevPrimaryPos &&
            isSameOrgPosition({ department: prevPrimaryDept, position: prevPrimaryPos, roleId: prevUser.orgPositionId }, targetPosEntry, liveDepts)
        );
        const matchesExtra = (prevUser.extraPositions || []).some((ep) =>
          Boolean(ep?.position?.trim() && isSameOrgPosition(ep, targetPosEntry, liveDepts))
        );
        if (!matchesPrimary && !matchesExtra) continue;

        const remaining: Array<{ department: string; position: string; roleId?: string; roleCode?: string }> = [];
        if (prevPrimaryPos && !matchesPrimary) {
          const pRole = resolveOrganizationRole(prevUser.orgPositionId || prevPrimaryPos, prevPrimaryDept, liveDepts);
          remaining.push({
            department: prevPrimaryDept,
            position: prevPrimaryPos,
            roleId: prevUser.orgPositionId || pRole?.id || "",
            roleCode: prevUser.orgPositionCode || (pRole ? getOrganizationRoleCode(pRole, liveDepts) : ""),
          });
        }
        for (const ep of prevUser.extraPositions || []) {
          if (ep?.position?.trim() && !isSameOrgPosition(ep, targetPosEntry, liveDepts)) {
            remaining.push({
              department: ep.department || "",
              position: ep.position,
              roleId: ep.roleId || "",
              roleCode: ep.roleCode || "",
            });
          }
        }
        const nextPrimary = remaining[0];
        const nextExtra = remaining.slice(1);
        const nextPrimaryRole = nextPrimary
          ? resolveOrganizationRole(nextPrimary.roleId || nextPrimary.position, nextPrimary.department, liveDepts)
          : undefined;
        batchUpdates.push({
          id: prevUser.id,
          updates: {
            department: nextPrimary?.department || "",
            jobTitle: nextPrimary?.position || "",
            jobPosition: nextPrimary?.position || "",
            orgPositionId: nextPrimary?.roleId || nextPrimaryRole?.id || "",
            orgPositionCode: nextPrimary?.roleCode || (nextPrimaryRole ? getOrganizationRoleCode(nextPrimaryRole, liveDepts) : ""),
            extraPositions: nextExtra,
            manager: nextPrimary ? prevUser.manager || "" : "",
            directManager: nextPrimary ? prevUser.directManager || "" : "",
          },
        });
        vacatedPreviousHolders.push({
          id: prevUser.id,
          name: prevUser.fullNameFa || prevUser.name || prevUser.fullName || prevUser.id,
        });
      }
    }

    if (isManagerial && autoCascadeSubordinates) {
      const deptNormalized = deptDef.nameFa.trim().toLowerCase();
      const departmentMembers = allUsers.filter(
        (u) =>
          u.id !== targetUser.id &&
          (u.department?.trim().toLowerCase() === deptNormalized ||
            u.department?.trim().toLowerCase() === department.trim().toLowerCase())
      );

      const subordinateIds = departmentMembers.map((m) => m.id);
      affectedSubordinatesCount = subordinateIds.length;

      for (const member of departmentMembers) {
        const existingIdx = batchUpdates.findIndex((b) => b.id === member.id);
        const mgrUpdates = {
          manager: targetDisplayName,
          directManager: targetDisplayName,
          managerId: targetUser.id,
        };
        if (existingIdx !== -1) {
          batchUpdates[existingIdx].updates = { ...batchUpdates[existingIdx].updates, ...mgrUpdates };
        } else {
          batchUpdates.push({ id: member.id, updates: mgrUpdates });
        }
      }

      batchUpdates.push({
        id: targetUser.id,
        updates: {
          department: targetPosEntry.department,
          jobTitle: targetPosEntry.position,
          jobPosition: targetPosEntry.position,
          orgPositionId: targetPosEntry.roleId,
          orgPositionCode: targetPosEntry.roleCode,
          extraPositions: existingTargetPositions,
          role: role || (roleDef?.level === "executive" ? "admin" : targetUser.role || "manager"),
          manager: manager || targetUser.manager || "مدیر عامل",
          directManager: directManager || manager || targetUser.directManager || "مدیر عامل",
          managerId: managerId || targetUser.managerId,
          subordinates: subordinateIds,
        },
      });
    } else {
      let effectiveManagerName = manager || directManager;
      let effectiveManagerId = managerId;

      if (!effectiveManagerName) {
        const deptNormalized = deptDef.nameFa.trim().toLowerCase();
        const activeDeptManager = allUsers.find(
          (u) =>
            u.id !== targetUser.id &&
            (u.department?.trim().toLowerCase() === deptNormalized ||
              u.department?.trim().toLowerCase() === department.trim().toLowerCase()) &&
            !isMultiHolderOrgRole(resolveOrganizationRole(u.orgPositionId || u.jobTitle, u.department, liveDepts), u.jobTitle)
        );
        if (activeDeptManager) {
          effectiveManagerName = activeDeptManager.name || activeDeptManager.fullNameFa || activeDeptManager.fullName;
          effectiveManagerId = activeDeptManager.id;
        } else {
          effectiveManagerName = "مدیر دپارتمان";
        }
      }

      batchUpdates.push({
        id: targetUser.id,
        updates: {
          department: targetPosEntry.department,
          jobTitle: targetPosEntry.position,
          jobPosition: targetPosEntry.position,
          orgPositionId: targetPosEntry.roleId,
          orgPositionCode: targetPosEntry.roleCode,
          extraPositions: existingTargetPositions,
          role: role || targetUser.role || "user",
          manager: effectiveManagerName,
          directManager: effectiveManagerName,
          managerId: effectiveManagerId,
        },
      });

      if (effectiveManagerId) {
        const managerUser = allUsers.find((u) => u.id === effectiveManagerId);
        if (managerUser) {
          const currentSubs = new Set(managerUser.subordinates || []);
          currentSubs.add(targetUser.id);
          batchUpdates.push({
            id: managerUser.id,
            updates: {
              subordinates: Array.from(currentSubs),
            },
          });
        }
      }
    }

    const { updatedUsers } = batchUpdateServerAdminUsers(batchUpdates);

    // Keep Python backend admin_users.json & user_profiles.json in sync when reachable
    const authHeader = req.headers.get("authorization");
    await Promise.allSettled(
      batchUpdates.map((item) =>
        fetch(`${BACKEND_API_URL}/admin/users/${encodeURIComponent(item.id)}`, {
          method: "PATCH",
          headers: {
            ...(authHeader ? { Authorization: authHeader } : {}),
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(item.updates),
          signal: AbortSignal.timeout(4000),
        })
      )
    );

    return NextResponse.json({
      success: true,
      message: `سمت «${jobTitle}» با موفقیت برای «${targetDisplayName}» ثبت شد.`,
      isManagerial,
      affectedSubordinatesCount,
      vacatedPreviousHolders,
      updatedUsers,
    });
  } catch (err: any) {
    console.error("POST /api/admin/org-chart/assign error:", err);
    return NextResponse.json(
      { error_code: "INTERNAL_ERROR", message: err?.message || "خطا در انتصاب سمت سازمانی" },
      { status: 500 }
    );
  }
}
