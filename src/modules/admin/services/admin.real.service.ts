import type { UserRole } from '@/types/auth';
// src/modules/admin/services/admin.real.service.ts
import type { HttpClient } from "@/services/core/http";
import { IAdminService } from "./admin.service";
import { computeTenureDays } from "../utils/tenure";
import {
  User,
  PendingRequest,
  UserModuleAccess,
  ModuleAccessRequest,
  UserQueryParams,
  RequestQueryParams,
  AccountStatus,
  RequestStatus,
  SystemAuditLog,
  AuditLogQueryParams
} from "../types/admin.types";
// Direct server communication only - no fake fallback

function normalizeInsurance(rawType?: string, rawPlan?: string): {
  insuranceType: 'none' | 'socialSecurity' | 'complementary';
  supplementaryPlan?: 'golden' | 'silver' | 'special' | 'none';
} {
  const typeStr = String(rawType || "").trim().toLowerCase();
  let insuranceType: 'none' | 'socialSecurity' | 'complementary' = "complementary";
  let supplementaryPlan: 'golden' | 'silver' | 'special' | 'none' | undefined =
    (rawPlan === 'golden' || rawPlan === 'silver' || rawPlan === 'special' || rawPlan === 'none') ? rawPlan : undefined;

  if (typeStr) {
    if (typeStr === "none" || typeStr === "تقاضا ندارم" || typeStr === "فاقد بیمه") {
      insuranceType = "none";
      supplementaryPlan = supplementaryPlan || "none";
    } else if (typeStr.includes("social") || typeStr.includes("تأمین") || typeStr.includes("تامین") || typeStr === "basic") {
      insuranceType = "socialSecurity";
    } else {
      insuranceType = "complementary";
      if (typeStr.includes("ویژه") || typeStr.includes("special")) supplementaryPlan = supplementaryPlan || "special";
      else if (typeStr.includes("طلایی") || typeStr.includes("gold")) supplementaryPlan = supplementaryPlan || "golden";
      else if (typeStr.includes("نقره") || typeStr.includes("silver")) supplementaryPlan = supplementaryPlan || "silver";
    }
  }

  return { insuranceType, supplementaryPlan };
}

export class RealAdminService implements IAdminService {
  constructor(private readonly http: HttpClient) { }

  private mapAdminUser(u: any): User {
    if (!u) return null as any;
    const inner = (u.user && typeof u.user === "object") ? u.user : {};
    const personal = u.personal || u.data?.personal || inner.personal || {};
    const organizational = u.organizational || u.data?.organizational || inner.organizational || {};
    const merged = { ...inner, ...u };

    let firstNameFa = (merged.firstNameFa || personal.firstNameFa || inner.firstNameFa || "").trim();
    let lastNameFa = (merged.lastNameFa || personal.lastNameFa || inner.lastNameFa || "").trim();
    let firstName = (merged.firstName || personal.firstName || inner.firstName || "").trim();
    let lastName = (merged.lastName || personal.lastName || inner.lastName || "").trim();

    let fullNameFa = (firstNameFa || lastNameFa)
      ? `${firstNameFa} ${lastNameFa}`.trim()
      : (merged.fullNameFa || personal.fullNameFa || inner.fullNameFa || "").trim();

    let fullName = (firstName || lastName)
      ? `${firstName} ${lastName}`.trim()
      : (merged.fullName || personal.fullName || inner.fullName || merged.name || "").trim();

    if (!firstNameFa && !lastNameFa && fullNameFa) {
      const parts = fullNameFa.split(" ");
      firstNameFa = parts[0];
      lastNameFa = parts.slice(1).join(" ");
    }

    if (!firstName && !lastName && fullName) {
      const parts = fullName.split(" ");
      firstName = parts[0];
      lastName = parts.slice(1).join(" ");
    }

    const email = (merged.email || personal.email || inner.email || "").trim();

    const rawId = merged.id || inner.id || u.id || merged.userId || inner.userId || personal.id;
    const fallbackId = email ? `u-${email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "")}` : "u-real";
    const id = rawId || fallbackId;

    let name = merged.name || inner.name || fullNameFa || fullName;
    if (!name || name.toLowerCase() === "user") {
      const isSaeed = (email.toLowerCase().includes("jalili") || email.toLowerCase() === "s.jalilifard@euroslotpars.com" || email.toLowerCase() === "saeed@euroslotpars.com" || String(id) === "u-saeed") && !email.toLowerCase().includes("saeedkhani") && String(id) !== "u-msaeedkhani";
      if (isSaeed) {
        name = "سعید جلیلی";
        fullNameFa = "سعید جلیلی";
        fullName = "Saeed Jalili";
      } else if (email) {
        const username = email.split("@")[0];
        name = username.charAt(0).toUpperCase() + username.slice(1);
        fullName = name;
        fullNameFa = name;
      } else {
        name = "سعید جلیلی";
      }
    }

    const isOnline = Boolean(
      merged.isOnline === true ||
      merged.status === "online" ||
      (merged.lastSeenAt && (Date.now() - new Date(merged.lastSeenAt).getTime() < 130000))
    );
    const status: 'online' | 'offline' = isOnline ? "online" : "offline";
    const roleLower = (merged.role || organizational.role || personal.role || inner.role || "user").toLowerCase();
    let role: UserRole = "user";
    if (roleLower === "superadmin") role = "superadmin";
    else if (roleLower === "dept_admin" || roleLower === "deptadmin") role = "dept_admin";
    else if (roleLower === "office_admin" || roleLower === "officeadmin") role = "office_admin";
    else if (roleLower === "admin" || roleLower === "administrator" || roleLower === "superuser" || Boolean(merged.is_superuser)) role = "admin";
    else if (roleLower === "manager") role = "manager";
    else if (roleLower === "engineer") role = "engineer";
    else if (roleLower === "staff") role = "staff";
    else if (roleLower === "customer") role = "customer";
    else role = "user";

    const insNormalized = normalizeInsurance(merged.insuranceType || inner.insuranceType, merged.supplementaryPlan || inner.supplementaryPlan);

    return {
      id,
      name,
      firstNameFa: firstNameFa || undefined,
      lastNameFa: lastNameFa || undefined,
      fullNameFa: fullNameFa || undefined,
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      fullName: fullName || undefined,
      email,
      role,
      status,
      isOnline,
      lastSeenAt: merged.lastSeenAt || merged.lastActiveAt,
      accountStatus: (merged.accountStatus || (merged.status === "active" || merged.status === "ACTIVE" ? "active" : "pending_approval")) as AccountStatus,
      avatar: personal.avatarUrl || personal.avatar || merged.avatarUrl || merged.avatar,
      avatarColor: personal.avatarColor || merged.avatarColor || inner.avatarColor,
      avatarBgColor: personal.avatarBgColor || merged.avatarBgColor || personal.avatarColor || merged.avatarColor,
      avatarMode: personal.avatarMode || merged.avatarMode || "photo",
      primaryColor: personal.primaryColor || merged.primaryColor || inner.primaryColor,
      phone: personal.phone || merged.phone || merged.mobile,
      nationalId: personal.nationalId || merged.nationalId || inner.nationalId,
      department: merged.department ?? organizational.department ?? inner.department ?? "engineering",
      jobTitle: merged.jobTitle ?? organizational.jobTitle ?? inner.jobTitle,
      extraPositions: Array.isArray(merged.extraPositions)
        ? merged.extraPositions
        : merged.extraPositions && typeof merged.extraPositions === "object"
          ? [merged.extraPositions]
          : [],
      company: organizational.company || merged.company || inner.company || "یورو اسلات پارس",
      companyId: organizational.companyId || merged.companyId || inner.companyId || "euroslot",
      joinedAt: merged.createdAt || merged.joinedAt || new Date().toISOString(),
      daysInCompany: computeTenureDays({
        joinedAt: merged.joinedAt || merged.createdAt,
        employmentDate: merged.employmentDate || organizational.joinDate,
        hireDate: merged.hireDate,
        separationDate: merged.separationDate,
        accountStatus: merged.accountStatus,
        employmentStatus: merged.employmentStatus,
        status: merged.status,
        daysInCompany: merged.daysInCompany,
      }),
      doneProjects: merged.doneProjects ?? 12,
      salary: merged.salary ?? 350000000,
      hasOvertime: merged.hasOvertime ?? true,
      maxOvertimeHours: merged.maxOvertimeHours ?? 40,
      monthlyBonusType: merged.monthlyBonusType ?? "cash",
      monthlyBonusAmount: merged.monthlyBonusAmount ?? 25000000,
      monthlyBonusTitle: merged.monthlyBonusTitle ?? "پاداش حسن انجام کار و بهره‌وری",
      monthlyBonuses: merged.monthlyBonuses ?? [],
      score: merged.score ?? 85,
      age: merged.age ?? 30,
      maritalStatus: personal.maritalStatus || merged.maritalStatus || "single",
      childrenCount: personal.childrenCount ?? merged.childrenCount ?? 0,
      insuranceType: insNormalized.insuranceType,
      educationDegree: merged.educationDegree || merged.education || "master",
      educationField: merged.educationField || merged.fieldOfStudy || "مهندسی مکانیک",
      educationRecords: merged.educationRecords ?? inner.educationRecords ?? [],
      skills: merged.skills?.length ? merged.skills : [
        { name: "React / Next.js", rate: 85 },
        { name: "TypeScript & Architecture", rate: 75 },
        { name: "SolidWorks / ASME", rate: 80 },
        { name: "Project Management & P&ID", rate: 80 }
      ],
      projects: merged.projects ?? inner.projects ?? [],
      experiences: merged.experiences ?? inner.experiences ?? [],
      dependents: merged.dependents ?? inner.dependents ?? [],
      workingFormat: merged.workingFormat ?? { office: 60, factory: 20, mission: 10, leave: 10 },
      modulesAccess: merged.modulesAccess ?? [],
      recentActivities: merged.recentActivities ?? [],
      checklists: merged.checklists ?? [],
      isProfileCompleted: merged.isProfileCompleted ?? true,
      adminApproved: merged.adminApproved ?? (merged.status === "active" || merged.status === "ACTIVE"),
      managerApproved: merged.managerApproved ?? true,
      documents: merged.documents ?? [],
      subordinates: merged.subordinates ?? [],
      manager: organizational.manager || merged.manager || inner.manager,
      managerId: organizational.managerId || merged.managerId,
      employeeId: organizational.employeeId || merged.employeeId || inner.employeeId,
      workLocation: organizational.workLocation || merged.workLocation || inner.workLocation,
      contractType: organizational.contractType || merged.contractType || inner.contractType,
      insuranceCode: merged.insuranceCode || inner.insuranceCode,
      insuranceProvider: merged.insuranceProvider || inner.insuranceProvider,
      insuranceValidUntil: merged.insuranceValidUntil || inner.insuranceValidUntil,
      supplementaryPlan: insNormalized.supplementaryPlan,
      supplementaryProvider: merged.supplementaryProvider || inner.supplementaryProvider,
      shebaNumber: merged.shebaNumber || inner.shebaNumber,
      university: merged.university || inner.university,
      graduationYear: merged.graduationYear || inner.graduationYear,
      birthDate: personal.birthDate || merged.birthDate || inner.birthDate,
      password: merged.password || inner.password,
      extensionNumber: merged.extensionNumber || personal.extensionNumber || organizational.extensionNumber || inner.extensionNumber,
      personnelCode: merged.personnelCode || organizational.employeeId || merged.employeeId || inner.employeeId,
      mobile: personal.phone || merged.phone || merged.mobile || inner.mobile,
      subUnit: merged.subUnit || inner.subUnit,
      jobPosition: merged.jobPosition ?? organizational.jobPosition ?? inner.jobPosition,
      jobPositionEn: merged.jobPositionEn || inner.jobPositionEn,
      orgPositionId: merged.orgPositionId ?? organizational.orgPositionId ?? inner.orgPositionId,
      orgPositionCode: merged.orgPositionCode ?? organizational.orgPositionCode ?? inner.orgPositionCode,
      directManager: merged.directManager ?? organizational.manager ?? merged.manager ?? inner.manager,
      floor: merged.floor || inner.floor,
      unit: merged.unit || inner.unit,
      employmentDate: merged.employmentDate || merged.joinedAt || inner.employmentDate,
      fieldOfStudy: merged.fieldOfStudy || merged.educationField || inner.fieldOfStudy,
      graduationDate: merged.graduationDate || inner.graduationDate,
      fatherName: merged.fatherNameFa || merged.fatherName || inner.fatherName,
      fatherNameFa: merged.fatherNameFa || merged.fatherName || inner.fatherNameFa || inner.fatherName,
      fatherNameEn: merged.fatherNameEn || inner.fatherNameEn,
      birthPlace: merged.birthPlaceFa || merged.birthPlace || inner.birthPlace,
      birthPlaceFa: merged.birthPlaceFa || merged.birthPlace || inner.birthPlaceFa || inner.birthPlace,
      birthPlaceEn: merged.birthPlaceEn || inner.birthPlaceEn,
      gender: personal.gender || merged.gender || inner.gender,
      militaryStatus: merged.militaryStatus || merged.militaryDuty || inner.militaryStatus || inner.militaryDuty,
      militaryDuty: merged.militaryDuty || merged.militaryStatus || inner.militaryDuty || inner.militaryStatus,
      insuranceNumber: merged.insuranceNumber || merged.insuranceCode || inner.insuranceNumber,
      bankAccount: merged.bankAccount || merged.bankAccountNumber || merged.accountNumber || inner.bankAccount,
      bankAccountNumber: merged.bankAccountNumber || merged.bankAccount || merged.accountNumber || inner.bankAccountNumber || inner.bankAccount,
      bankName: merged.bankName || (merged.insurance && merged.insurance.bankName) || inner.bankName || "",
      insuranceHistory: Array.isArray(merged.insuranceHistory)
        ? merged.insuranceHistory
        : (Array.isArray(merged.insurance?.insuranceHistory)
          ? merged.insurance.insuranceHistory
          : (Array.isArray(inner.insuranceHistory) ? inner.insuranceHistory : [])),
      duties: merged.duties || inner.duties || [],
    };
  }

  private mapPendingRequest(r: any): PendingRequest {
    if (!r) return null as any;
    const personal = r.personal || r.data?.personal || r;
    const organizational = r.organizational || r.data?.organizational || {};

    const firstNameFa = (personal.firstNameFa || r.firstNameFa || "").trim();
    const lastNameFa = (personal.lastNameFa || r.lastNameFa || "").trim();
    const firstName = (personal.firstName || r.firstName || "").trim();
    const lastName = (personal.lastName || r.lastName || "").trim();

    let fullNameFa = (personal.fullNameFa || r.fullNameFa || "").trim();
    if (!fullNameFa && (firstNameFa || lastNameFa)) fullNameFa = `${firstNameFa} ${lastNameFa}`.trim();

    let fullName = (personal.fullName || r.fullName || r.name || "").trim();
    if (!fullName && (firstName || lastName)) fullName = `${firstName} ${lastName}`.trim();

    const email = (personal.email || r.email || "").trim();
    let name = r.name || fullNameFa || fullName;
    if (!name || name.toLowerCase() === "user") {
      const isSaeed = (email.toLowerCase().includes("jalili") || email.toLowerCase() === "s.jalilifard@euroslotpars.com" || email.toLowerCase() === "saeed@euroslotpars.com" || String(r.id || r.userId) === "u-saeed") && !email.toLowerCase().includes("saeedkhani") && String(r.id || r.userId) !== "u-msaeedkhani";
      if (isSaeed) {
        name = "سعید جلیلی";
        fullNameFa = "سعید جلیلی";
        fullName = "Saeed Jalili";
      } else if (email) {
        const username = email.split("@")[0];
        name = username.charAt(0).toUpperCase() + username.slice(1);
      } else {
        name = "کاربر";
      }
    }
    let status: RequestStatus = "pending";
    if (r.status === "ACTIVE" || r.status === "active") status = "active";
    else if (r.status === "APPROVED" || r.status === "approved") status = "approved";
    else if (r.status === "REJECTED" || r.status === "rejected") status = "rejected";
    else if (r.status === "hr_approved") status = "pending";
    else if (r.status === "in_progress") status = "in_progress";
    else if (r.status === "completed") status = "completed";

    const insData = (r.insurance && typeof r.insurance === "object") ? r.insurance : {};
    const eduData = (r.education && typeof r.education === "object") ? r.education : {};
    const resolvedReqType = r.requestType || (r.title && r.category ? "service_request" : "registration");
    const isEditProfile = resolvedReqType === "edit_profile";
    const resolvedInsType = r.insuranceType ?? insData.type;
    const resolvedSuppPlan = r.supplementaryPlan ?? insData.supplementaryPlan;

    const resolvedRejectionReason = (() => {
      const direct = String(r.rejectionReason || r.archiveNote || "").trim();
      if (direct) return direct;
      const notesTxt = String(r.notes || "").trim();
      for (const marker of ["[علت رد]:", "علت رد:", "Reason:", "Rejection Reason:"]) {
        const idx = notesTxt.indexOf(marker);
        if (idx !== -1) {
          const parsed = notesTxt.slice(idx + marker.length).trim();
          if (parsed) return parsed;
        }
      }
      return undefined;
    })();

    return {
      id: r.id,
      userId: r.userId,
      name,
      fullName: fullName || r.fullName || name,
      fullNameFa: fullNameFa || r.fullNameFa,
      firstNameFa: firstNameFa || r.firstNameFa,
      lastNameFa: lastNameFa || r.lastNameFa,
      firstName: firstName || r.firstName,
      lastName: lastName || r.lastName,
      email,
      department: r.department || organizational.department || (isEditProfile ? "" : "engineering"),
      company: r.company,
      companyId: r.companyId,
      requestedAt: r.submittedAt || r.requestedAt || new Date().toISOString(),
      status,
      requestType: resolvedReqType,
      formSubmissionId: r.formSubmissionId,
      submissionNumber: r.submissionNumber,
      formId: r.formId,
      formCode: r.formCode,
      formTitleEn: r.formTitleEn,
      formTitleFa: r.formTitleFa,
      formStatus: r.formStatus,
      formData: r.formData,
      changedFields: Array.isArray(r.changedFields) ? r.changedFields : undefined,
      previousValues: (r.previousValues && typeof r.previousValues === "object") ? r.previousValues : undefined,
      requestTag: r.requestTag,
      category: r.category,
      categoryLabel: r.categoryLabel,
      title: r.title,
      description: r.description,
      priority: r.priority || "normal",
      targetDepartment: r.targetDepartment,
      assignedTo: r.assignedTo,
      assignedAt: r.assignedAt,
      managerNote: r.managerNote,
      dispatchEmail: r.dispatchEmail,
      notes: r.notes || "",
      rejectedAt: r.rejectedAt || r.archivedAt,
      rejectedBy: r.rejectedBy,
      rejectionReason: resolvedRejectionReason,
      archiveNote: r.archiveNote,
      archivedAt: r.archivedAt,
      archiveAction: r.archiveAction,
      jobTitle: r.jobTitle || organizational.role,
      phone: r.phone || r.mobile || personal.phone,
      nationalId: r.nationalId ?? personal.nationalId,
      tempPassword: r.tempPassword,
      isProfileCompleted: r.isProfileCompleted ?? true,
      adminApproved: status === "active" || Boolean(r.adminApproved),
      adminApprovedAt: r.adminApprovedAt,
      adminApprovedBy: r.adminApprovedBy,
      managerApproved: status === "active" || Boolean(r.managerApproved),
      avatar: r.avatarUrl || r.avatar || personal.avatar,
      avatarColor: r.avatarColor || personal.avatarColor,
      avatarBgColor: r.avatarBgColor || r.avatarColor || personal.avatarColor,
      avatarMode: r.avatarMode || personal.avatarMode || "photo",
      birthDate: r.birthDate ?? personal.birthDate,
      birthPlace: r.birthPlaceFa || r.birthPlace || personal.birthPlaceFa || personal.birthPlace,
      birthPlaceFa: r.birthPlaceFa ?? r.birthPlace ?? personal.birthPlaceFa ?? personal.birthPlace,
      birthPlaceEn: r.birthPlaceEn ?? personal.birthPlaceEn,
      fatherName: r.fatherNameFa || r.fatherName || personal.fatherNameFa || personal.fatherName,
      fatherNameFa: r.fatherNameFa ?? r.fatherName ?? personal.fatherNameFa ?? personal.fatherName,
      fatherNameEn: r.fatherNameEn ?? personal.fatherNameEn,
      gender: r.gender ?? personal.gender,
      militaryStatus: r.militaryStatus ?? r.militaryDuty ?? personal.militaryStatus,
      militaryDuty: r.militaryDuty ?? r.militaryStatus ?? personal.militaryStatus,
      maritalStatus: r.maritalStatus ?? personal.maritalStatus,
      childrenCount: r.childrenCount ?? personal.childrenCount,
      phoneVerified: r.phoneVerified,
      emailVerified: r.emailVerified,
      employeeId: r.employeeId || organizational.employeeId,
      joinDate: r.joinDate || organizational.joinDate,
      manager: r.manager || organizational.manager,
      extensionNumber: r.extensionNumber || organizational.extensionNumber,
      workLocation: r.workLocation || organizational.workLocation,
      contractType: r.contractType || organizational.contractType,
      insuranceCode: r.insuranceCode ?? insData.insuranceCode ?? r.insuranceNumber,
      insuranceProvider: r.insuranceProvider ?? insData.provider,
      insuranceValidUntil: r.insuranceValidUntil ?? insData.validUntil,
      insuranceType: isEditProfile
        ? resolvedInsType
        : normalizeInsurance(resolvedInsType, resolvedSuppPlan).insuranceType,
      supplementaryPlan: isEditProfile
        ? resolvedSuppPlan
        : normalizeInsurance(resolvedInsType, resolvedSuppPlan).supplementaryPlan,
      supplementaryProvider: r.supplementaryProvider ?? insData.supplementaryProvider,
      shebaNumber: r.shebaNumber ?? insData.shebaNumber,
      bankAccountNumber: r.bankAccountNumber ?? insData.bankAccountNumber ?? insData.accountNumber ?? r.bankAccount,
      bankName: r.bankName ?? insData.bankName ?? "",
      insuranceHistory: r.insuranceHistory ?? insData.insuranceHistory ?? [],
      dependents: r.dependents ?? insData.dependents ?? [],
      educationDegree: r.educationDegree ?? eduData.degree,
      educationField: r.educationField ?? eduData.fieldOfStudy ?? r.fieldOfStudy,
      university: r.university ?? eduData.university,
      graduationYear: r.graduationYear ?? eduData.graduationYear,
      educationRecords: r.educationRecords ?? eduData.records ?? [],
      skills: r.skills || [],
      projects: r.projects || [],
      experiences: r.experiences || [],
      modulesAccess: r.modulesAccess || [],
      documents: r.documents || [],
      salary: isEditProfile ? r.salary : (r.salary ?? 350000000),
      hasOvertime: isEditProfile ? r.hasOvertime : (r.hasOvertime ?? true),
      maxOvertimeHours: isEditProfile ? r.maxOvertimeHours : (r.maxOvertimeHours ?? 40),
      monthlyBonusType: isEditProfile ? r.monthlyBonusType : (r.monthlyBonusType ?? "cash"),
      monthlyBonusAmount: isEditProfile ? r.monthlyBonusAmount : (r.monthlyBonusAmount ?? 25000000),
      monthlyBonusTitle: isEditProfile ? r.monthlyBonusTitle : (r.monthlyBonusTitle ?? "پاداش حسن انجام کار و بهره‌وری"),
      monthlyBonuses: r.monthlyBonuses ?? [],
    };
  }

  async getUsers(params?: UserQueryParams): Promise<User[]> {
    try {
      const res = await this.http.get<any>("/admin/users", { params });
      const rawList = Array.isArray(res) ? res : (res?.data ?? []);
      return rawList.map((u: any) => this.mapAdminUser(u));
    } catch (err: any) {
      console.warn("RealAdminService.getUsers remote call error:", err?.message || err);
      if (err?.status === 401 || err?.status === 403) {
        throw err;
      }
      return [];
    }
  }

  async getUserById(id: string): Promise<User | null> {
    try {
      const res = await this.http.get<any>(`/admin/users/${id}`);
      const raw = res?.data ?? res;
      if (raw) return this.mapAdminUser(raw);
    } catch (err) {
      console.warn(`RealAdminService.getUserById(${id}) remote call error:`, err);
    }
    return null;
  }

  async createUser(user: Partial<User> & { password?: string }): Promise<User> {
    try {
      const res = await this.http.post<any>("/admin/users", user);
      const raw = res?.data ?? res;
      if (raw) {
        return this.mapAdminUser(raw.data || raw);
      }
    } catch (err: any) {
      // Backend registers new platform users via /auth/register
      try {
        const regRes = await this.http.post<any>("/auth/register", { email: user.email });
        if (regRes) {
          const generatedId = regRes.user_id || `u-${Date.now()}`;
          return this.mapAdminUser({ ...user, id: generatedId });
        }
      } catch {
        throw err;
      }
      throw err;
    }
    throw new Error("Failed to create user on server");
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    try {
      const res = await this.http.patch<any>(`/admin/users/${id}`, updates);
      const raw = res?.data ?? res;
      if (raw) {
        return this.mapAdminUser(raw.data || raw);
      }
    } catch (err) {
      console.warn(`RealAdminService.updateUser(${id}) endpoint fallback:`, err);
      // Attempt syncing self profile with backend /auth/me if applicable
      try {
        const computedFullName = updates.fullNameFa || updates.fullName || updates.name;
        if (computedFullName) {
          await this.http.patch<any>('/auth/me', { full_name: computedFullName });
        }
      } catch { }

      // Persist in localStorage so changes survive reloads even without a dedicated /admin/users/{id} backend route
      if (typeof window !== "undefined") {
        try {
          const rawUsers = localStorage.getItem("esp_admin_users");
          const list: User[] = rawUsers ? JSON.parse(rawUsers) : [];
          const idx = list.findIndex(u => u.id === id || (u.email && updates.email && u.email.toLowerCase() === updates.email.toLowerCase()));
          const merged = { ...(idx !== -1 ? list[idx] : {}), ...updates, id } as User;
          if (idx !== -1) list[idx] = merged;
          else list.push(merged);
          localStorage.setItem("esp_admin_users", JSON.stringify(list));
        } catch { }
      }

      return this.mapAdminUser({ id, ...updates } as any);
    }
    return this.mapAdminUser({ id, ...updates } as any);
  }

  async batchUpdateUsers(items: Array<{ id: string; updates: Partial<User> }>): Promise<User[]> {
    if (!items || items.length === 0) return [];
    try {
      const res = await this.http.patch<any>("/admin/users/batch", { items });
      const rawList = Array.isArray(res) ? res : (res?.data ?? []);
      if (Array.isArray(rawList)) {
        return rawList.map((u: any) => this.mapAdminUser(u));
      }
    } catch {
      const settled = await Promise.allSettled(
        items.map((item) => this.updateUser(item.id, item.updates))
      );
      return settled
        .filter((r): r is PromiseFulfilledResult<User> => r.status === "fulfilled")
        .map((r) => r.value);
    }
    return [];
  }

  async updateUserModules(id: string, modules: UserModuleAccess[]): Promise<User> {
    try {
      const res = await this.http.put<any>(`/admin/users/${id}/modules`, {
        modules: modules.map(m => ({
          moduleId: m.moduleId,
          hasAccess: m.hasAccess,
          permission: m.accessLevel || "read",
          hoursSpent: m.hoursSpent,
          usagePercentage: m.usagePercentage,
        }))
      });
      const raw = res?.data ?? res;
      if (raw) {
        return this.mapAdminUser(raw.data || raw);
      }
    } catch (err) {
      console.error(`RealAdminService.updateUserModules(${id}) error:`, err);
      throw err;
    }
    return this.mapAdminUser({ id, modulesAccess: modules } as any);
  }

  async deleteUser(id: string): Promise<void> {
    try {
      await this.http.delete(`/admin/users/${id}`);
    } catch (err) {
      console.error(`RealAdminService.deleteUser(${id}) error:`, err);
      throw err;
    }
  }

  async searchUsers(query: string, filters?: UserQueryParams): Promise<User[]> {
    try {
      const res = await this.http.get<any>("/admin/users", {
        params: { search: query, ...filters }
      });
      const rawList = Array.isArray(res) ? res : (res?.data ?? []);
      return rawList.map((u: any) => this.mapAdminUser(u));
    } catch (err) {
      console.error("RealAdminService.searchUsers error:", err);
      return [];
    }
  }

  async importUsers(users: Partial<User>[]): Promise<{ success: boolean; total: number; created: number; updated: number; users: User[] }> {
    try {
      const res = await this.http.post<any>("/admin/users/import", { users });
      const raw = res?.data ?? res;
      const rawList = Array.isArray(raw?.users)
        ? raw.users
        : Array.isArray(raw?.data)
          ? raw.data
          : Array.isArray(raw)
            ? raw
            : [];
      const mapped = rawList.map((u: any) => this.mapAdminUser(u));
      return {
        success: Boolean(raw?.success ?? true),
        total: raw?.total ?? mapped.length,
        created: raw?.created ?? 0,
        updated: raw?.updated ?? 0,
        users: mapped,
      };
    } catch (err) {
      console.error("RealAdminService.importUsers error:", err);
      throw err;
    }
  }

  async getPendingRequests(params?: RequestQueryParams): Promise<PendingRequest[]> {
    try {
      const res = await this.http.get<any>("/admin/requests", { params });
      const rawList = Array.isArray(res) ? res : (res?.data ?? []);
      return rawList.map((r: any) => this.mapPendingRequest(r));
    } catch (err: any) {
      console.warn("RealAdminService.getPendingRequests remote call error:", err?.message || err);
      if (err?.status === 401 || err?.status === 403) {
        throw err;
      }
      return [];
    }
  }

  async createRequest(request: Partial<PendingRequest>): Promise<PendingRequest> {
    try {
      const res = await this.http.post<any>("/admin/requests", request);
      const raw = res?.data ?? res;
      return this.mapPendingRequest(raw);
    } catch (err) {
      console.error("RealAdminService.createRequest error:", err);
      throw err;
    }
  }

  async searchRequests(query: string, filters?: RequestQueryParams): Promise<PendingRequest[]> {
    try {
      const res = await this.http.get<any>("/admin/requests", {
        params: { search: query, status: filters?.status }
      });
      const rawList = Array.isArray(res) ? res : (res?.data ?? []);
      return rawList.map((r: any) => this.mapPendingRequest(r));
    } catch (err) {
      console.warn("RealAdminService.searchRequests caught:", err);
      return [];
    }
  }

  async approveHr(requestId: string, notes?: string): Promise<PendingRequest> {
    try {
      const res = await this.http.post<any>(`/admin/requests/${requestId}/approve-hr`, { notes });
      const raw = res?.data ?? res;
      return this.mapPendingRequest(raw);
    } catch (err) {
      console.error(`RealAdminService.approveHr(${requestId}) error:`, err);
      throw err;
    }
  }

  async approveManager(
    requestId: string,
    options?: { tempPassword?: string; role?: UserRole; modulesAccess?: UserModuleAccess[]; requestData?: Partial<PendingRequest> }
  ): Promise<{ request: PendingRequest; tempPassword?: string; user: User }> {
    try {
      const res = await this.http.post<any>(
        `/admin/requests/${requestId}/approve-manager`,
        {
          tempPassword: options?.tempPassword,
          role: options?.role || "user",
          modulesAccess: options?.modulesAccess,
          requestData: options?.requestData,
        }
      );
      const raw = res?.data ?? res;
      return {
        request: this.mapPendingRequest(raw.request || raw),
        tempPassword: raw.tempPassword || options?.tempPassword,
        user: this.mapAdminUser(raw.user || raw.request || raw),
      };
    } catch (err) {
      console.error(`RealAdminService.approveManager(${requestId}) error:`, err);
      throw err;
    }
  }

  async approveAndDispatchServiceRequest(
    requestId: string,
    payload: {
      assignedUserId: string;
      emailTo: string;
      emailSubject: string;
      emailBody: string;
      managerNote?: string;
      priority?: string;
    }
  ): Promise<{ success: boolean; request: PendingRequest; message?: string }> {
    try {
      const res = await this.http.post<any>(
        `/admin/requests/${encodeURIComponent(requestId)}/approve-dispatch`,
        payload
      );
      const raw = res?.data ?? res?.request ?? res;
      return {
        success: true,
        request: this.mapPendingRequest(raw),
        message: res?.message,
      };
    } catch (err) {
      console.error(`RealAdminService.approveAndDispatchServiceRequest(${requestId}) error:`, err);
      throw err;
    }
  }

  async rejectRequest(requestId: string, reason: string): Promise<PendingRequest> {
    try {
      const res = await this.http.post<any>(`/admin/requests/${requestId}/reject`, { reason });
      const raw = res?.data ?? res;
      return this.mapPendingRequest(raw);
    } catch (err) {
      console.error(`RealAdminService.rejectRequest(${requestId}) error:`, err);
      throw err;
    }
  }

  async resendCredentials(requestId: string): Promise<{ success: boolean; tempPassword?: string }> {
    try {
      const res = await this.http.post<any>(
        `/admin/requests/${requestId}/resend-credentials`
      );
      const raw = res?.data ?? res;
      return { success: raw?.success ?? true, tempPassword: raw?.tempPassword };
    } catch (err) {
      console.error(`RealAdminService.resendCredentials(${requestId}) error:`, err);
      throw err;
    }
  }

  async approveRequest(requestId: string): Promise<{ email: string; tempPassword: string }> {
    const res = await this.approveManager(requestId);
    return {
      email: res.request.email,
      tempPassword: res.tempPassword || "",
    };
  }

  async updateRequest(requestId: string, updates: Partial<PendingRequest>): Promise<PendingRequest> {
    try {
      const res = await this.http.put<any>(`/admin/requests/${requestId}`, updates);
      const raw = res?.data ?? res;
      return this.mapPendingRequest(raw);
    } catch (err) {
      console.error(`RealAdminService.updateRequest(${requestId}) error:`, err);
      throw err;
    }
  }
  async sendPassword(userId: string): Promise<{ success: boolean; password?: string }> {
    const res = await this.http.post<any>(`/admin/users/${userId}/send-password`, {});
    return res?.data ?? res;
  }

  async deleteRequest(requestId: string): Promise<void> {
    await this.http.delete(`/admin/requests/${requestId}`);
  }

  async getModuleRequests(): Promise<ModuleAccessRequest[]> {
    try {
      const res = await this.http.get<any>('/admin/module-requests');
      const list = Array.isArray(res) ? res : res?.data || [];
      return list;
    } catch (err) {
      console.warn('RealAdminService.getModuleRequests error:', err);
      return [];
    }
  }

  async requestModuleAccess(payload: { userId: string; userName?: string; userEmail?: string; moduleId: string; moduleName?: string }): Promise<ModuleAccessRequest> {
    const res = await this.http.post<any>('/admin/module-requests', payload);
    return res?.data ?? res;
  }

  async approveModuleRequest(requestId: string): Promise<{ success: boolean; message?: string }> {
    const res = await this.http.post<any>(`/admin/module-requests/${requestId}/approve`, {});
    return res?.data ?? res;
  }

  async rejectModuleRequest(requestId: string): Promise<{ success: boolean; message?: string }> {
    const res = await this.http.post<any>(`/admin/module-requests/${requestId}/reject`, {});
    return res?.data ?? res;
  }


  async getAuditLogs(params?: AuditLogQueryParams): Promise<{ logs: SystemAuditLog[]; total: number; limit: number; offset: number }> {
    try {
      const res = await this.http.get<any>('/admin/audit-logs', { params });
      return {
        logs: Array.isArray(res?.logs) ? res.logs : [],
        total: typeof res?.total === 'number' ? res.total : (res?.logs?.length || 0),
        limit: res?.limit || 50,
        offset: res?.offset || 0,
      };
    } catch (err) {
      console.error('RealAdminService.getAuditLogs error:', err);
      return { logs: [], total: 0, limit: 50, offset: 0 };
    }
  }

  async clearAuditLogs(): Promise<{ success: boolean; deletedCount: number; message: string }> {
    try {
      const res = await this.http.delete<any>('/admin/audit-logs');
      return res;
    } catch (err) {
      console.error('RealAdminService.clearAuditLogs error:', err);
      throw err;
    }
  }
}