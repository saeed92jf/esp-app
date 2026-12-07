// src/lib/server/admin-store.ts
import fs from "fs";
import path from "path";
import {
  generateSecureTempPassword,
  hashPasswordPbkdf2,
  stripSensitiveUserFields,
} from "@/lib/server/password-utils";
import type {
  User,
  PendingRequest,
  UserModuleAccess,
  UserQueryParams,
  RequestQueryParams,
  RequestStatus,
  AccountStatus,
} from "@/modules/admin/types/admin.types";

// In-memory persistent server singleton across hot-reloads
declare global {
  // eslint-disable-next-line no-var
  var __espServerAdminUsers: User[] | undefined;
  // eslint-disable-next-line no-var
  var __espServerAdminRequests: PendingRequest[] | undefined;
  // eslint-disable-next-line no-var
  var __espServerAdminRejectedRequests: PendingRequest[] | undefined;
}

const DEFAULT_SERVER_ADMIN_USERS: User[] = [
  {
    id: "u-saeed",
    name: "سعید جلیلی فرد",
    fullName: "Saeed Jalili Fard",
    fullNameFa: "سعید جلیلی فرد",
    firstName: "Saeed",
    lastName: "Jalili Fard",
    firstNameFa: "سعید",
    lastNameFa: "جلیلی فرد",
    email: "s.jalilifard@euroslotpars.com",
    phone: "09123480872",
    nationalId: "0012345678",
    role: "superadmin",
    status: "online",
    accountStatus: "active",
    company: "یورواسلات پارس",
    companyId: "euroslot",
    department: "Engineering",
    jobTitle: "مدیر ارشد و سوپر ادمین سیستم",
    avatarColor: "#0284c7",
    primaryColor: "blue",
    avatarMode: "photo",
    joinedAt: "1401/01/15",
    daysInCompany: 1100,
    doneProjects: 0,
    salary: 650000000,
    hasOvertime: true,
    maxOvertimeHours: 40,
    workLocation: "office",
    contractType: "full_time",
    employeeId: "ESP-001",
    extensionNumber: "101",
    manager: "مدیرعامل",
    workingFormat: { office: 60, factory: 20, mission: 10, leave: 10 },
    modulesAccess: [],
    isProfileCompleted: true,
    adminApproved: true,
    managerApproved: true,
    hrApproved: true,
    documents: [],
    subordinates: [],
    skills: [],
    monthlyBonuses: [],
  },
  {
    id: "u-shafiee",
    name: "مرتضی شفیعی",
    fullName: "Morteza Shafiee",
    fullNameFa: "مرتضی شفیعی",
    firstName: "Morteza",
    lastName: "Shafiee",
    firstNameFa: "مرتضی",
    lastNameFa: "شفیعی",
    email: "mshafiee@euroslotpars.com",
    phone: "09123480872",
    nationalId: "0000000000",
    role: "admin",
    status: "offline",
    accountStatus: "active",
    company: "Euroslot Pars",
    companyId: "euroslot",
    department: "engineering",
    jobTitle: "Engineering Manager",
    avatarColor: "#8b5cf6",
    primaryColor: "purple",
    avatarMode: "photo",
    joinedAt: "1403/01/01",
    daysInCompany: 300,
    doneProjects: 0,
    salary: 620000000,
    hasOvertime: false,
    maxOvertimeHours: 0,
    workLocation: "office",
    contractType: "full_time",
    employeeId: "ESP-002",
    extensionNumber: "125",
    workingFormat: { office: 70, factory: 20, mission: 5, leave: 5 },
    modulesAccess: [],
    isProfileCompleted: true,
    adminApproved: true,
    managerApproved: true,
    hrApproved: true,
    documents: [],
    subordinates: [],
    skills: [],
    monthlyBonuses: [],
  },
  {
    id: "u-msaeedkhani",
    name: "Mohammad Saeed Khani",
    fullName: "Mohammad Saeed Khani",
    fullNameFa: "محمد سعید خانی",
    firstName: "Mohammad",
    lastName: "Saeed Khani",
    firstNameFa: "محمد",
    lastNameFa: "سعید خانی",
    email: "m.saeedkhani@euroslotpars.com",
    phone: "98 935 958 5445",
    nationalId: "6180004641",
    role: "engineer",
    status: "offline",
    accountStatus: "active",
    company: "یورو اسلات پارس",
    companyId: "euroslot",
    department: "marketDevelopment",
    jobTitle: "کارشناس",
    employeeId: "144",
    extensionNumber: "154",
    workLocation: "office",
    joinedAt: "1399/11/02",
    daysInCompany: 1400,
    doneProjects: 0,
    salary: 380000000,
    hasOvertime: true,
    maxOvertimeHours: 40,
    modulesAccess: [],
    isProfileCompleted: true,
    adminApproved: true,
    managerApproved: true,
    hrApproved: true,
    documents: [],
    subordinates: [],
    skills: [],
    monthlyBonuses: [],
  },
];

function loadPersistentDiskAdminUsers(): User[] {
  try {
    const candidates = [
      process.env.ADMIN_USERS_FILE,
      "C:\\ESP_DATA\\live\\data\\admin_users.json",
      path.join(process.cwd(), "..", "..", "ESP_DATA", "live", "data", "admin_users.json"),
      path.join(process.cwd(), "src", "data", "mock", "admin-users.json"),
    ].filter(Boolean) as string[];

    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf-8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: any) => {
            const inner = (item.user && typeof item.user === "object") ? item.user : {};
            const merged = { ...inner, ...item };
            const email = (merged.email || "").trim();
            const rawId = merged.id || inner.id || item.id;
            const fallbackId = email ? `u-${email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "")}` : `u-${Date.now()}`;
            const id = rawId || fallbackId;
            const name = merged.name || merged.fullNameFa || merged.fullName || (email ? email.split("@")[0] : "کاربر");
            return {
              ...stripSensitiveUserFields(merged),
              id,
              name,
              firstNameFa: merged.firstNameFa,
              lastNameFa: merged.lastNameFa,
              fullNameFa: merged.fullNameFa || name,
              firstName: merged.firstName,
              lastName: merged.lastName,
              fullName: merged.fullName || name,
              email,
              role: (merged.role || "user").toLowerCase() as any,
              status: (merged.status === "online" ? "online" : "offline") as any,
              accountStatus: merged.accountStatus || "active",
              phone: merged.phone || merged.mobile,
              nationalId: merged.nationalId,
              department: merged.department || "engineering",
              jobTitle: merged.jobTitle || "کارشناس",
              company: merged.company || "یورو اسلات پارس",
              companyId: merged.companyId || "euroslot",
              avatarColor: merged.avatarColor || "#0284c7",
              primaryColor: merged.primaryColor || "blue",
              avatarMode: merged.avatarMode || "initials",
              joinedAt: merged.joinedAt || new Date().toISOString(),
              daysInCompany: merged.daysInCompany ?? 365,
              doneProjects: merged.doneProjects ?? 0,
              salary: merged.salary ?? 350000000,
              hasOvertime: merged.hasOvertime ?? true,
              maxOvertimeHours: merged.maxOvertimeHours ?? 40,
              workingFormat: merged.workingFormat || { office: 60, factory: 20, mission: 10, leave: 10 },
              modulesAccess: merged.modulesAccess || [],
              isProfileCompleted: true,
              adminApproved: true,
              managerApproved: true,
              hrApproved: true,
              ...(merged.password_hash ? { password_hash: merged.password_hash } : {}),
              documents: [],
              subordinates: [],
              skills: merged.skills || [],
              monthlyBonuses: [],
            } as User;
          });
        }
      }
    }
  } catch (err) {
    console.error("Failed to load persistent disk admin users:", err);
  }
  return [];
}

// Initialize store with persistent disk or seed users
const diskUsers = loadPersistentDiskAdminUsers();
const baseSeed = diskUsers.length > 0 ? diskUsers : DEFAULT_SERVER_ADMIN_USERS;

if (!globalThis.__espServerAdminUsers || globalThis.__espServerAdminUsers.length < baseSeed.length) {
  globalThis.__espServerAdminUsers = [...baseSeed];
} else {
  for (const defU of baseSeed) {
    if (!globalThis.__espServerAdminUsers.some(u => u.id === defU.id || (u.email && defU.email && u.email.toLowerCase() === defU.email.toLowerCase()))) {
      globalThis.__espServerAdminUsers.push(defU);
    }
  }
}

if (!globalThis.__espServerAdminRequests) {
  globalThis.__espServerAdminRequests = [];
}

function normalizeSearchText(text?: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .trim()
    .replace(/[ي]/g, "ی")
    .replace(/[ك]/g, "ک");
}

// ─── Users API Store ─────────────────────────────────────────────────────────

export function getServerAdminUsers(filters?: UserQueryParams): { data: User[]; total: number } {
  let list = [...(globalThis.__espServerAdminUsers || [])];

  if (filters?.role && filters.role !== "all") {
    list = list.filter((u) => u.role === filters.role);
  }

  if (filters?.status && filters.status !== "all") {
    list = list.filter((u) => u.status === filters.status);
  }

  if (filters?.department && filters.department !== "all") {
    list = list.filter(
      (u) => u.department?.toLowerCase() === filters.department?.toLowerCase()
    );
  }

  if (filters?.company && filters.company !== "all") {
    list = list.filter(
      (u) =>
        u.company === filters.company ||
        u.companyId === filters.company ||
        (filters.company === "euroslot" && (u.company?.includes("یورو") || u.email?.endsWith("@euroslotpars.com"))) ||
        (filters.company === "npceram" && (u.company?.includes("سرام") || u.email?.endsWith("@npceram.com")))
    );
  }

  if (filters?.search && filters.search.trim()) {
    const q = normalizeSearchText(filters.search);
    list = list.filter((u) => {
      const name = normalizeSearchText(u.name || `${u.firstNameFa || ""} ${u.lastNameFa || ""}`);
      const email = normalizeSearchText(u.email);
      const phone = normalizeSearchText(u.phone);
      const natId = normalizeSearchText(u.nationalId);
      const dept = normalizeSearchText(u.department);
      const title = normalizeSearchText(u.jobTitle);
      return (
        name.includes(q) ||
        email.includes(q) ||
        phone.includes(q) ||
        natId.includes(q) ||
        dept.includes(q) ||
        title.includes(q)
      );
    });
  }

  const total = list.length;
  const page = Number(filters?.page) || 1;
  const limit = Number(filters?.limit) || 2000;
  const startIndex = (page - 1) * limit;
  const paginated = list.slice(startIndex, startIndex + limit).map((u) => stripSensitiveUserFields(u) as User);

  return { data: paginated, total };
}

export function getServerAdminUserById(id: string): User | null {
  const users = globalThis.__espServerAdminUsers || [];
  const found = users.find((u) => u.id === id || u.email === id) || null;
  return found ? (stripSensitiveUserFields(found) as User) : null;
}

export function createServerAdminUser(payload: Partial<User> & { password?: string; password_hash?: string; fullNameFa?: string }): User {
  const users = globalThis.__espServerAdminUsers || [];
  const fullNameFa = payload.fullNameFa || (payload.firstNameFa && payload.lastNameFa ? `${payload.firstNameFa} ${payload.lastNameFa}` : payload.name || "کاربر جدید");
  const isCorporateEuroslot = payload.email?.endsWith("@euroslotpars.com");
  const rawPwd = typeof payload.password === "string" ? payload.password.trim() : "";
  const resolvedHash = payload.password_hash || hashPasswordPbkdf2(rawPwd || generateSecureTempPassword());

  const newUser: User = {
    id: payload.id || `u-${Date.now()}`,
    name: fullNameFa,
    firstNameFa: payload.firstNameFa || fullNameFa.split(" ")[0] || "کاربر",
    lastNameFa: payload.lastNameFa || fullNameFa.split(" ").slice(1).join(" ") || "جدید",
    firstName: payload.firstName || "New",
    lastName: payload.lastName || "User",
    email: payload.email || `user_${Date.now()}@euroslotpars.com`,
    role: payload.role || "user",
    status: payload.status || "online",
    accountStatus: payload.accountStatus || "active",
    avatar: payload.avatar,
    avatarColor: payload.avatarColor || (isCorporateEuroslot ? "#0284c7" : "#0d9488"),
    avatarBgColor: payload.avatarBgColor || (isCorporateEuroslot ? "#0284c7" : "#0d9488"),
    avatarMode: payload.avatarMode || "photo",
    primaryColor: payload.primaryColor || (isCorporateEuroslot ? "blue" : "teal"),
    phone: payload.phone || "09120000000",
    nationalId: payload.nationalId || "0012345678",
    department: payload.department || "engineering",
    jobTitle: payload.jobTitle || "کارشناس مهندسی",
    company: payload.company || (isCorporateEuroslot ? "یورو اسلات پارس" : "نوین پژوهان سرام"),
    companyId: payload.companyId || (isCorporateEuroslot ? "euroslot" : "npceram"),
    joinedAt: payload.joinedAt || new Date().toISOString(),
    daysInCompany: payload.daysInCompany ?? 1,
    doneProjects: payload.doneProjects ?? 0,
    salary: payload.salary ?? 380000000,
    hasOvertime: payload.hasOvertime ?? true,
    maxOvertimeHours: payload.maxOvertimeHours ?? 40,
    monthlyBonusType: payload.monthlyBonusType ?? "cash",
    monthlyBonusAmount: payload.monthlyBonusAmount ?? 25000000,
    monthlyBonusTitle: payload.monthlyBonusTitle ?? "پاداش حسن انجام کار و بهره‌وری",
    monthlyBonuses: payload.monthlyBonuses ?? [],
    score: payload.score ?? 85,
    age: payload.age ?? 30,
    maritalStatus: payload.maritalStatus ?? "single",
    childrenCount: payload.childrenCount ?? 0,
    insuranceType: payload.insuranceType ?? "complementary",
    educationDegree: payload.educationDegree ?? "master",
    educationField: payload.educationField ?? "مهندسی مکانیک",
    skills: payload.skills?.length ? payload.skills : [
      { name: "SolidWorks & AutoCAD", rate: 85 },
      { name: "P&ID / ASME Design", rate: 80 },
      { name: "Stress Analysis & Finite Element", rate: 70 },
      { name: "Project Management", rate: 75 }
    ],
    workingFormat: payload.workingFormat ?? { office: 70, factory: 20, mission: 10, leave: 0 },
    modulesAccess: payload.modulesAccess ?? [],
    recentActivities: payload.recentActivities ?? [],
    checklists: payload.checklists ?? [],
    isProfileCompleted: payload.isProfileCompleted ?? true,
    adminApproved: true,
    adminApprovedAt: new Date().toISOString(),
    managerApproved: true,
    documents: payload.documents ?? [],
    subordinates: payload.subordinates ?? [],
    manager: payload.manager,
    managerId: payload.managerId,
    employeeId: payload.employeeId || `ESP-${Math.floor(1000 + Math.random() * 9000)}`,
    workLocation: payload.workLocation || "office",
    contractType: payload.contractType || "full_time",
    password_hash: resolvedHash,
  } as any;

  users.unshift(newUser);
  globalThis.__espServerAdminUsers = users;
  persistAdminUsersToDisk(users);
  return stripSensitiveUserFields(newUser) as User;
}

function persistAdminUsersToDisk(users: User[]) {
  try {
    const liveDir = "C:\\ESP_DATA\\live\\data";
    const liveFile = path.join(liveDir, "admin_users.json");
    if (fs.existsSync(liveDir)) {
      fs.writeFileSync(liveFile, JSON.stringify(users, null, 2), "utf-8");
    }
  } catch (err) {
    console.error("Failed to persist admin_users to disk:", err);
  }
}

export function updateServerAdminUser(id: string, updates: Partial<User>): User | null {
  const users = globalThis.__espServerAdminUsers || [];
  const index = users.findIndex((u) => u.id === id || u.email.toLowerCase() === id.toLowerCase());
  if (index === -1) return null;

  const current = users[index];
  const cleanUpdates: Record<string, any> = { ...updates };
  if (typeof cleanUpdates.password === "string" && cleanUpdates.password.trim()) {
    cleanUpdates.password_hash = hashPasswordPbkdf2(cleanUpdates.password.trim());
  }
  delete cleanUpdates.password;

  const updated: User = {
    ...current,
    ...cleanUpdates,
    id: current.id, // Immutable ID
  };
  delete (updated as any).password;

  users[index] = updated;
  globalThis.__espServerAdminUsers = users;
  persistAdminUsersToDisk(users);
  return stripSensitiveUserFields(updated) as User;
}

export function batchUpdateServerAdminUsers(
  batch: Array<{ id: string; updates: Partial<User> }>
): { updatedCount: number; updatedUsers: User[] } {
  const users = globalThis.__espServerAdminUsers || [];
  const updatedUsers: User[] = [];

  for (const item of batch) {
    const index = users.findIndex(
      (u) => u.id === item.id || (u.email && item.id && u.email.toLowerCase() === item.id.toLowerCase())
    );
    if (index !== -1) {
      const current = users[index];
      const cleanUpdates: Record<string, any> = { ...item.updates };
      if (typeof cleanUpdates.password === "string" && cleanUpdates.password.trim()) {
        cleanUpdates.password_hash = hashPasswordPbkdf2(cleanUpdates.password.trim());
      }
      delete cleanUpdates.password;
      const updated: User = {
        ...current,
        ...cleanUpdates,
        id: current.id,
      };
      delete (updated as any).password;
      users[index] = updated;
      updatedUsers.push(stripSensitiveUserFields(updated) as User);
    }
  }

  globalThis.__espServerAdminUsers = users;
  persistAdminUsersToDisk(users);
  return { updatedCount: updatedUsers.length, updatedUsers };
}

export function updateServerUserModules(id: string, modules: UserModuleAccess[]): User | null {
  const users = globalThis.__espServerAdminUsers || [];
  const index = users.findIndex((u) => u.id === id);
  if (index === -1) return null;

  users[index].modulesAccess = modules;
  globalThis.__espServerAdminUsers = users;
  return users[index];
}

export function deleteServerAdminUser(id: string): boolean {
  const users = globalThis.__espServerAdminUsers || [];
  const index = users.findIndex((u) => u.id === id);
  if (index === -1) return false;

  users.splice(index, 1);
  globalThis.__espServerAdminUsers = users;
  return true;
}

// ─── Requests API Store ──────────────────────────────────────────────────────

export function getServerAdminRequests(filters?: RequestQueryParams): { data: PendingRequest[]; total: number } {
  let list = [...(globalThis.__espServerAdminRequests || [])];

  if (filters?.includeRejected || filters?.status === "rejected") {
    const rejectedList = [...(globalThis.__espServerAdminRejectedRequests || [])];
    const seen = new Set(list.map((r) => r.id));
    for (const item of rejectedList) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        list.push(item);
      }
    }
  }

  if (filters?.userId && filters.userId.trim()) {
    const uStr = filters.userId.trim().toLowerCase();
    list = list.filter(
      (r) =>
        String(r.userId || "").trim().toLowerCase() === uStr ||
        String(r.email || "").trim().toLowerCase() === uStr
    );
  }

  if (filters?.requestType && filters.requestType !== "all") {
    list = list.filter((r) => r.requestType === filters.requestType);
  }

  if (filters?.status && filters.status !== "all") {
    list = list.filter((r) => r.status === filters.status);
  }

  if (filters?.search && filters.search.trim()) {
    const q = normalizeSearchText(filters.search);
    list = list.filter((r) => {
      const name = normalizeSearchText(r.name || r.fullName || "");
      const email = normalizeSearchText(r.email);
      const phone = normalizeSearchText(r.phone);
      const dept = normalizeSearchText(r.department);
      const title = normalizeSearchText(r.title);
      const desc = normalizeSearchText(r.description);
      const reason = normalizeSearchText(r.rejectionReason || r.archiveNote);
      return (
        name.includes(q) ||
        email.includes(q) ||
        phone.includes(q) ||
        dept.includes(q) ||
        title.includes(q) ||
        desc.includes(q) ||
        reason.includes(q)
      );
    });
  }

  return { data: list, total: list.length };
}

export function getServerAdminRequestById(id: string): PendingRequest | null {
  const reqs = globalThis.__espServerAdminRequests || [];
  return reqs.find((r) => r.id === id) || null;
}

export function createServerAdminRequest(payload: Partial<PendingRequest>): PendingRequest {
  const reqs = globalThis.__espServerAdminRequests || [];
  const isEditProfile = payload.requestType === "edit_profile";
  const newReq: PendingRequest = {
    ...(payload as any),
    id: payload.id || `req-${Date.now()}`,
    userId: payload.userId || `u-${Date.now()}`,
    name: payload.name || payload.fullName || "متقاضی جدید",
    fullName: payload.fullName || payload.name || "متقاضی جدید",
    firstNameFa: payload.firstNameFa,
    lastNameFa: payload.lastNameFa,
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email || `applicant_${Date.now()}@euroslotpars.com`,
    phone: payload.phone || (isEditProfile ? "" : "09120000000"),
    nationalId: payload.nationalId || (isEditProfile ? "" : "0012345678"),
    department: payload.department || "engineering",
    company: payload.company || "یورو اسلات پارس",
    companyId: payload.companyId || "euroslot",
    jobTitle: payload.jobTitle || (isEditProfile ? "" : "کارشناس مهندسی مکانیک"),
    requestedAt: payload.requestedAt || new Date().toISOString(),
    status: (payload.status as RequestStatus) || "pending",
    requestType: payload.requestType || (payload.title && payload.category ? "service_request" : "edit_profile"),
    changedFields: payload.changedFields,
    previousValues: payload.previousValues,
    requestTag: payload.requestTag || (payload.requestType === "service_request" ? "درخواست سازمانی" : undefined),
    category: payload.category,
    categoryLabel: payload.categoryLabel,
    title: payload.title,
    description: payload.description,
    priority: payload.priority || "normal",
    targetDepartment: payload.targetDepartment,
    assignedTo: payload.assignedTo,
    assignedAt: payload.assignedAt,
    managerNote: payload.managerNote,
    dispatchEmail: payload.dispatchEmail,
    notes: payload.notes || "",
    salary: isEditProfile ? payload.salary : (payload.salary ?? 350000000),
    hasOvertime: isEditProfile ? payload.hasOvertime : (payload.hasOvertime ?? true),
    maxOvertimeHours: isEditProfile ? payload.maxOvertimeHours : (payload.maxOvertimeHours ?? 40),
    monthlyBonusType: isEditProfile ? payload.monthlyBonusType : (payload.monthlyBonusType ?? "cash"),
    monthlyBonusAmount: isEditProfile ? payload.monthlyBonusAmount : (payload.monthlyBonusAmount ?? 25000000),
    monthlyBonusTitle: isEditProfile ? payload.monthlyBonusTitle : (payload.monthlyBonusTitle ?? "پاداش بهره‌وری و حسن انجام کار"),
    monthlyBonuses: payload.monthlyBonuses ?? [],
    modulesAccess: payload.modulesAccess ?? [],
    documents: payload.documents ?? [],
    isProfileCompleted: true,
    adminApproved: false,
    managerApproved: false,
    avatarColor: payload.avatarColor || "#0284c7",
    avatarBgColor: payload.avatarBgColor || "#0284c7",
    avatarMode: payload.avatarMode || "photo",
  };

  reqs.unshift(newReq);
  globalThis.__espServerAdminRequests = reqs;
  return newReq;
}

export function updateServerAdminRequest(id: string, updates: Partial<PendingRequest>): PendingRequest | null {
  const reqs = globalThis.__espServerAdminRequests || [];
  const index = reqs.findIndex((r) => r.id === id);
  if (index === -1) {
    if (updates.email || updates.name || updates.userId) {
      const newReq = createServerAdminRequest({ ...updates, id });
      return newReq;
    }
    return null;
  }

  const updated: PendingRequest = {
    ...reqs[index],
    ...updates,
    id: reqs[index].id,
  };

  reqs[index] = updated;
  globalThis.__espServerAdminRequests = reqs;
  return updated;
}

export function approveServerAdminRequestHr(id: string, notes?: string): PendingRequest | null {
  const reqs = globalThis.__espServerAdminRequests || [];
  const req = reqs.find((r) => r.id === id);
  if (!req) return null;

  req.adminApproved = true;
  req.adminApprovedAt = new Date().toISOString();
  req.adminApprovedBy = "سعید جلیلی فرد (ادمین)";
  if (notes) req.notes = (req.notes ? `${req.notes} | ` : "") + notes;

  globalThis.__espServerAdminRequests = reqs;
  return req;
}

export function approveServerAdminRequestManager(
  id: string,
  options?: { tempPassword?: string; role?: any; modulesAccess?: UserModuleAccess[]; requestData?: Partial<PendingRequest>; userId?: string; email?: string }
): { request: PendingRequest; tempPassword: string; user: User } | null {
  const reqs = globalThis.__espServerAdminRequests || [];
  let req = reqs.find((r) => r.id === id);
  if (!req && (options?.requestData || options?.email || options?.userId)) {
    req = createServerAdminRequest({
      id,
      userId: options?.userId || options?.requestData?.userId,
      email: options?.email || options?.requestData?.email,
      ...options?.requestData,
    });
  }
  if (!req) return null;

  const reqPasswordHash = (req as any).password_hash;
  const tempPassword = reqPasswordHash ? "" : (options?.tempPassword || generateSecureTempPassword());

  const targetRole = options?.role || req.role || "user";
  req.role = targetRole;
  req.status = "active";
  req.adminApproved = true;
  req.adminApprovedAt = new Date().toISOString();
  req.managerApproved = true;
  if (tempPassword) {
    (req as any).password_hash = hashPasswordPbkdf2(tempPassword);
  }
  delete (req as any).tempPassword;
  if (options?.modulesAccess !== undefined) {
    req.modulesAccess = options.modulesAccess;
  } else {
    req.modulesAccess = req.modulesAccess || [];
  }

  // Check if user already exists or provision into active users list
  const users = globalThis.__espServerAdminUsers || [];
  const existingIndex = users.findIndex(
    (u) => u.email.toLowerCase() === req.email.toLowerCase() || (req.userId && u.id === req.userId)
  );

  let user: User;
  if (existingIndex !== -1) {
    const isSuperAdmin = users[existingIndex].role === "superadmin" || users[existingIndex].id === "u-saeed" || users[existingIndex].email.includes("jalili");
    const safeRole = isSuperAdmin ? "superadmin" : (users[existingIndex].role === "admin" && targetRole === "user" ? "admin" : targetRole);
    const mergedData: any = { ...(req || {}), ...(options?.requestData || {}) };
    const isEditProfileReq = req.requestType === "edit_profile";
    const changedSet = new Set<string>(Array.isArray(mergedData.changedFields) ? mergedData.changedFields : []);

    if (isEditProfileReq && changedSet.size > 0) {
      const patch: Record<string, any> = {};
      const applyKey = (k: string, val: any) => {
        if (val !== undefined) patch[k] = val;
      };
      if (changedSet.has("firstNameFa")) applyKey("firstNameFa", mergedData.firstNameFa);
      if (changedSet.has("lastNameFa")) applyKey("lastNameFa", mergedData.lastNameFa);
      if (changedSet.has("firstName")) applyKey("firstName", mergedData.firstName);
      if (changedSet.has("lastName")) applyKey("lastName", mergedData.lastName);
      if (changedSet.has("firstNameFa") || changedSet.has("lastNameFa")) {
        const fnFa = (mergedData.firstNameFa ?? users[existingIndex].firstNameFa ?? "").trim();
        const lnFa = (mergedData.lastNameFa ?? users[existingIndex].lastNameFa ?? "").trim();
        patch.fullNameFa = `${fnFa} ${lnFa}`.trim();
        patch.name = patch.fullNameFa || users[existingIndex].name;
      }
      if (changedSet.has("firstName") || changedSet.has("lastName")) {
        const fn = (mergedData.firstName ?? users[existingIndex].firstName ?? "").trim();
        const ln = (mergedData.lastName ?? users[existingIndex].lastName ?? "").trim();
        patch.fullName = `${fn} ${ln}`.trim();
      }
      if (changedSet.has("fatherNameFa")) {
        applyKey("fatherNameFa", mergedData.fatherNameFa ?? mergedData.fatherName);
        applyKey("fatherName", mergedData.fatherNameFa ?? mergedData.fatherName);
      }
      if (changedSet.has("fatherNameEn")) applyKey("fatherNameEn", mergedData.fatherNameEn);
      if (changedSet.has("nationalId")) applyKey("nationalId", mergedData.nationalId);
      if (changedSet.has("phone")) {
        applyKey("phone", mergedData.phone);
        applyKey("mobile", mergedData.phone);
      }
      if (changedSet.has("birthDate")) applyKey("birthDate", mergedData.birthDate);
      if (changedSet.has("birthPlaceFa")) {
        applyKey("birthPlaceFa", mergedData.birthPlaceFa ?? mergedData.birthPlace);
        applyKey("birthPlace", mergedData.birthPlaceFa ?? mergedData.birthPlace);
      }
      if (changedSet.has("birthPlaceEn")) applyKey("birthPlaceEn", mergedData.birthPlaceEn);
      if (changedSet.has("gender")) applyKey("gender", mergedData.gender);
      if (changedSet.has("militaryStatus")) applyKey("militaryStatus", mergedData.militaryStatus);
      if (changedSet.has("maritalStatus")) applyKey("maritalStatus", mergedData.maritalStatus);
      if (changedSet.has("childrenCount")) applyKey("childrenCount", mergedData.childrenCount);
      if (changedSet.has("educationDegree")) {
        applyKey("educationDegree", mergedData.educationDegree);
        applyKey("education", mergedData.educationDegree);
      }
      if (changedSet.has("educationField")) {
        applyKey("educationField", mergedData.educationField);
        applyKey("fieldOfStudy", mergedData.educationField);
      }
      if (changedSet.has("university")) applyKey("university", mergedData.university);
      if (changedSet.has("graduationYear")) applyKey("graduationYear", mergedData.graduationYear);
      if (changedSet.has("educationRecords")) {
        applyKey("educationRecords", mergedData.educationRecords);
      } else if (
        (changedSet.has("educationDegree") ||
          changedSet.has("educationField") ||
          changedSet.has("university") ||
          changedSet.has("graduationYear")) &&
        Array.isArray((users[existingIndex] as any).educationRecords) &&
        (users[existingIndex] as any).educationRecords.length === 1
      ) {
        const rec0 = { ...((users[existingIndex] as any).educationRecords[0] || {}) };
        if (changedSet.has("educationDegree")) rec0.degree = patch.educationDegree ?? rec0.degree;
        if (changedSet.has("educationField")) rec0.fieldOfStudy = patch.educationField ?? rec0.fieldOfStudy;
        if (changedSet.has("university")) rec0.university = patch.university ?? rec0.university;
        if (changedSet.has("graduationYear")) rec0.graduationYear = patch.graduationYear ?? rec0.graduationYear;
        patch.educationRecords = [rec0];
      }
      if (changedSet.has("insuranceProvider")) applyKey("insuranceProvider", mergedData.insuranceProvider);
      if (changedSet.has("insuranceType")) applyKey("insuranceType", mergedData.insuranceType);
      if (changedSet.has("insuranceCode")) {
        applyKey("insuranceCode", mergedData.insuranceCode);
        applyKey("insuranceNumber", mergedData.insuranceCode);
      }
      if (changedSet.has("insuranceValidUntil")) applyKey("insuranceValidUntil", mergedData.insuranceValidUntil);
      if (changedSet.has("supplementaryProvider")) applyKey("supplementaryProvider", mergedData.supplementaryProvider);
      if (changedSet.has("supplementaryPlan")) applyKey("supplementaryPlan", mergedData.supplementaryPlan);
      if (changedSet.has("shebaNumber")) applyKey("shebaNumber", mergedData.shebaNumber);
      if (changedSet.has("bankAccountNumber")) {
        applyKey("bankAccountNumber", mergedData.bankAccountNumber);
        applyKey("bankAccount", mergedData.bankAccountNumber);
      }
      if (changedSet.has("bankName")) applyKey("bankName", mergedData.bankName);
      if (changedSet.has("insuranceHistory")) applyKey("insuranceHistory", mergedData.insuranceHistory);
      if (changedSet.has("dependents")) applyKey("dependents", mergedData.dependents);
      if (changedSet.has("skills")) {
        patch.skills = (mergedData.skills || []).map((s: any) => ({
          ...s,
          name: s.name,
          rate: typeof s.rate === "number" ? s.rate : (s.level || 3) * 20,
        }));
      }
      if (changedSet.has("projects")) applyKey("projects", mergedData.projects);
      if (changedSet.has("experiences")) applyKey("experiences", mergedData.experiences);
      if (changedSet.has("documents")) applyKey("documents", mergedData.documents);

      users[existingIndex] = {
        ...users[existingIndex],
        ...patch,
        accountStatus: "active",
        role: safeRole,
        adminApproved: true,
        managerApproved: true,
      };
    } else {
      users[existingIndex] = {
        ...users[existingIndex],
        accountStatus: "active",
        role: safeRole,
        modulesAccess: options?.modulesAccess || mergedData.modulesAccess || users[existingIndex].modulesAccess,
        adminApproved: true,
        managerApproved: true,
        ...(mergedData.name && { name: mergedData.name }),
        ...(mergedData.fullName && { fullName: mergedData.fullName }),
        ...(mergedData.fullNameFa && { fullNameFa: mergedData.fullNameFa }),
        ...(mergedData.firstName && { firstName: mergedData.firstName }),
        ...(mergedData.lastName && { lastName: mergedData.lastName }),
        ...(mergedData.firstNameFa && { firstNameFa: mergedData.firstNameFa }),
        ...(mergedData.lastNameFa && { lastNameFa: mergedData.lastNameFa }),
        ...(!isEditProfileReq && mergedData.department && { department: mergedData.department }),
        ...(!isEditProfileReq && mergedData.jobTitle && { jobTitle: mergedData.jobTitle }),
        ...(mergedData.phone && { phone: mergedData.phone }),
        ...(mergedData.nationalId && { nationalId: mergedData.nationalId }),
        ...(!isEditProfileReq && mergedData.workLocation && { workLocation: mergedData.workLocation }),
        ...(!isEditProfileReq && mergedData.contractType && { contractType: mergedData.contractType }),
        ...(!isEditProfileReq && mergedData.employeeId && { employeeId: mergedData.employeeId }),
        ...(!isEditProfileReq && mergedData.extensionNumber && { extensionNumber: mergedData.extensionNumber }),
        ...(!isEditProfileReq && mergedData.manager && { manager: mergedData.manager }),
        ...(!isEditProfileReq && mergedData.salary !== undefined && { salary: mergedData.salary }),
        ...(!isEditProfileReq && mergedData.hasOvertime !== undefined && { hasOvertime: mergedData.hasOvertime }),
        ...(!isEditProfileReq && mergedData.maxOvertimeHours !== undefined && { maxOvertimeHours: mergedData.maxOvertimeHours }),
        ...(!isEditProfileReq && mergedData.monthlyBonusType && { monthlyBonusType: mergedData.monthlyBonusType }),
        ...(!isEditProfileReq && mergedData.monthlyBonusAmount !== undefined && { monthlyBonusAmount: mergedData.monthlyBonusAmount }),
        ...(!isEditProfileReq && mergedData.monthlyBonusTitle && { monthlyBonusTitle: mergedData.monthlyBonusTitle }),
        ...(!isEditProfileReq && mergedData.monthlyBonuses && { monthlyBonuses: mergedData.monthlyBonuses }),
        ...(mergedData.skills && (!isEditProfileReq || mergedData.skills.length > 0) && {
          skills: mergedData.skills.map((s: any) => ({
            ...s,
            name: s.name,
            rate: typeof s.rate === "number" ? s.rate : (s.level || 3) * 20,
          })),
        }),
        ...(mergedData.documents && (!isEditProfileReq || mergedData.documents.length > 0) && { documents: mergedData.documents }),
      };
    }
    user = users[existingIndex];
    globalThis.__espServerAdminUsers = users;
  } else {
    user = createServerAdminUser({
      id: req.userId || `u-${req.id.replace('req-', '')}`,
      name: req.fullName || req.name,
      firstNameFa: req.firstNameFa,
      lastNameFa: req.lastNameFa,
      firstName: req.firstName,
      lastName: req.lastName,
      email: req.email,
      phone: req.phone,
      nationalId: req.nationalId,
      role: targetRole,
      status: "online",
      accountStatus: "active",
      department: req.department,
      jobTitle: req.jobTitle,
      company: req.company,
      companyId: req.companyId,
      salary: req.salary,
      hasOvertime: req.hasOvertime,
      maxOvertimeHours: req.maxOvertimeHours,
      monthlyBonusType: req.monthlyBonusType,
      monthlyBonusAmount: req.monthlyBonusAmount,
      monthlyBonusTitle: req.monthlyBonusTitle,
      monthlyBonuses: req.monthlyBonuses,
      modulesAccess: req.modulesAccess,
      documents: req.documents,
      avatar: req.avatar,
      avatarColor: req.avatarColor,
      avatarBgColor: req.avatarBgColor,
      avatarMode: req.avatarMode,
      isProfileCompleted: true,
      adminApproved: true,
      managerApproved: true,
    });
  }

  globalThis.__espServerAdminRequests = reqs.filter((r) => r.id !== id);
  return { request: req, tempPassword, user: stripSensitiveUserFields(user) as User };
}

export function approveServerAdminRequestDispatch(
  id: string,
  payload: {
    assignedUserId: string;
    emailTo: string;
    emailSubject: string;
    emailBody: string;
    managerNote?: string;
    priority?: string;
  }
): { success: boolean; request: PendingRequest; message?: string } | null {
  const reqs = globalThis.__espServerAdminRequests || [];
  const req = reqs.find((r) => r.id === id);
  if (!req) return null;

  const users = globalThis.__espServerAdminUsers || [];
  const assignedUser = users.find(
    (u) => u.id === payload.assignedUserId || u.email.toLowerCase() === payload.emailTo.toLowerCase()
  );

  req.status = "approved";
  req.adminApproved = true;
  req.managerApproved = true;
  req.assignedTo = {
    id: assignedUser?.id || payload.assignedUserId,
    name: assignedUser?.name || payload.emailTo.split("@")[0],
    email: payload.emailTo,
    department: assignedUser?.department,
    jobTitle: assignedUser?.jobTitle,
  };
  req.assignedAt = new Date().toISOString();
  if (payload.managerNote) req.managerNote = payload.managerNote;
  if (payload.priority) req.priority = payload.priority as any;
  req.dispatchEmail = {
    to: payload.emailTo,
    subject: payload.emailSubject,
    body: payload.emailBody,
    sentAt: new Date().toISOString(),
    sentStatus: "sent",
  };

  globalThis.__espServerAdminRequests = reqs;
  return { success: true, request: req, message: "درخواست با موفقیت تأیید شد و ابلاغیه ارسال گردید." };
}

export function rejectServerAdminRequest(id: string, reason: string): PendingRequest | null {
  const reqs = globalThis.__espServerAdminRequests || [];
  const req = reqs.find((r) => r.id === id);
  if (!req) return null;

  const rejectedAt = new Date().toISOString();
  req.status = "rejected";
  req.rejectionReason = reason;
  req.rejectedAt = rejectedAt;
  req.archiveAction = "rejected";
  req.archiveNote = reason;
  req.archivedAt = rejectedAt;
  req.notes = (req.notes ? `${req.notes} | ` : "") + `علت رد: ${reason}`;
  globalThis.__espServerAdminRequests = reqs.filter((r) => r.id !== id);
  const archived = globalThis.__espServerAdminRejectedRequests || [];
  globalThis.__espServerAdminRejectedRequests = [{ ...req }, ...archived.filter((r) => r.id !== id)];
  return req;
}

export function resendServerAdminRequestCredentials(id: string): { success: boolean; tempPassword: string } | null {
  const reqs = globalThis.__espServerAdminRequests || [];
  const req = reqs.find((r) => r.id === id);
  if (!req) return null;

  const tempPassword = generateSecureTempPassword();
  (req as any).password_hash = hashPasswordPbkdf2(tempPassword);
  delete (req as any).tempPassword;
  globalThis.__espServerAdminRequests = reqs;
  return { success: true, tempPassword };
}

export function deleteServerAdminRequest(id: string): boolean {
  const reqs = globalThis.__espServerAdminRequests || [];
  const initialLen = reqs.length;
  globalThis.__espServerAdminRequests = reqs.filter((r) => r.id !== id);
  return globalThis.__espServerAdminRequests.length < initialLen;
}
