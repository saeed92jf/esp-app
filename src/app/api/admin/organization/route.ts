// src/app/api/admin/organization/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  getServerOrganizationDepartments,
  saveServerOrganizationDepartments,
  addServerDepartment,
  updateServerDepartment,
  deleteServerDepartment,
  addServerRole,
  updateServerRole,
  deleteServerRole,
} from "@/lib/server/organization-store";
import type { OrganizationDepartmentDefinition, OrganizationRoleDefinition } from "@/config/organization";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const departments = getServerOrganizationDepartments();
    return NextResponse.json({
      success: true,
      data: departments,
      departments,
      totalDepartments: departments.length,
      totalRoles: departments.reduce((acc, d) => acc + (d.roles?.length || 0), 0),
    });
  } catch (error: any) {
    console.error("[api/admin/organization] GET error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load organization structure" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, payload } = body;

    switch (action) {
      case "save_all": {
        const { departments } = payload;
        if (!Array.isArray(departments)) {
          return NextResponse.json({ success: false, message: "دپارتمان‌ها باید به صورت آرایه ارسال شوند." }, { status: 400 });
        }
        const ok = saveServerOrganizationDepartments(departments);
        return NextResponse.json({ success: ok, departments: getServerOrganizationDepartments() });
      }

      case "add_department": {
        const { department } = payload;
        if (!department || !department.id || !department.nameFa) {
          return NextResponse.json({ success: false, message: "شناسه و نام فارسی دپارتمان الزامی است." }, { status: 400 });
        }
        const newDept: OrganizationDepartmentDefinition = {
          id: department.id.trim(),
          code: (department.code || department.id.slice(0, 4)).toUpperCase().trim(),
          nameFa: department.nameFa.trim(),
          nameEn: (department.nameEn || department.nameFa).trim(),
          badgeClass: department.badgeClass || "bg-primary/10 text-primary border-primary/25",
          roles: Array.isArray(department.roles) ? department.roles : [],
        };
        const added = addServerDepartment(newDept);
        return NextResponse.json({ success: true, department: added, departments: getServerOrganizationDepartments() });
      }

      case "update_department": {
        const { departmentId, updates } = payload;
        if (!departmentId) {
          return NextResponse.json({ success: false, message: "شناسه دپارتمان الزامی است." }, { status: 400 });
        }
        const updated = updateServerDepartment(departmentId, updates);
        if (!updated) {
          return NextResponse.json({ success: false, message: "دپارتمان یافت نشد." }, { status: 404 });
        }
        return NextResponse.json({ success: true, department: updated, departments: getServerOrganizationDepartments() });
      }

      case "delete_department": {
        const { departmentId } = payload;
        if (!departmentId) {
          return NextResponse.json({ success: false, message: "شناسه دپارتمان الزامی است." }, { status: 400 });
        }
        const ok = deleteServerDepartment(departmentId);
        return NextResponse.json({ success: ok, departments: getServerOrganizationDepartments() });
      }

      case "add_role": {
        const { departmentId, role } = payload;
        if (!departmentId || !role || !role.titleFa) {
          return NextResponse.json({ success: false, message: "دپارتمان و عنوان فارسی سمت الزامی است." }, { status: 400 });
        }
        const roleId = role.id || `role_${Date.now()}`;
        const newRole: OrganizationRoleDefinition = {
          id: roleId.trim(),
          departmentId: departmentId.trim(),
          titleFa: role.titleFa.trim(),
          titleEn: (role.titleEn || role.titleFa).trim(),
          level: role.level || "specialist",
          isManagerial: Boolean(role.isManagerial),
          ...(role.parentRoleId ? { parentRoleId: String(role.parentRoleId).trim() } : {}),
        };
        const addedRole = addServerRole(departmentId, newRole);
        return NextResponse.json({ success: true, role: addedRole, departments: getServerOrganizationDepartments() });
      }

      case "update_role": {
        const { departmentId, roleId, updates } = payload;
        if (!departmentId || !roleId) {
          return NextResponse.json({ success: false, message: "شناسه دپارتمان و نقش الزامی است." }, { status: 400 });
        }
        const updatedRole = updateServerRole(departmentId, roleId, updates);
        if (!updatedRole) {
          return NextResponse.json({ success: false, message: "نقش یا دپارتمان یافت نشد." }, { status: 404 });
        }
        return NextResponse.json({ success: true, role: updatedRole, departments: getServerOrganizationDepartments() });
      }

      case "delete_role": {
        const { departmentId, roleId } = payload;
        if (!departmentId || !roleId) {
          return NextResponse.json({ success: false, message: "شناسه دپارتمان و نقش الزامی است." }, { status: 400 });
        }
        const ok = deleteServerRole(departmentId, roleId);
        return NextResponse.json({ success: ok, departments: getServerOrganizationDepartments() });
      }

      default:
        return NextResponse.json({ success: false, message: "عملیات نامعتبر است." }, { status: 400 });
    }
  } catch (error: any) {
    console.error("[api/admin/organization] POST error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process organization update" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const departments = body.departments || body;
    if (!Array.isArray(departments)) {
      return NextResponse.json({ success: false, message: "فرمت نامعتبر است." }, { status: 400 });
    }
    const ok = saveServerOrganizationDepartments(departments);
    return NextResponse.json({ success: ok, departments: getServerOrganizationDepartments() });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
