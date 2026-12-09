import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import { resolveEspDataDir } from "@/lib/server/esp-data-dir";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface UserRecord {
  id: string;
  name?: string;
  fullName?: string;
  fullNameFa?: string;
  firstName?: string;
  lastName?: string;
  firstNameFa?: string;
  lastNameFa?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  role?: string;
  accountStatus?: string;
  employmentStatus?: string;
  status?: string;
  department?: string;
  subUnit?: string;
  orgPositionId?: string;
  jobTitle?: string;
  jobTitleEn?: string;
  jobPosition?: string;
  jobPositionEn?: string;
  espJobTitle?: string;
  espJobTitleEn?: string;
  personnelCode?: string | number;
  personnelCodeEsp?: string | number;
  employeeId?: string;
  extensionNumber?: string;
  workLocation?: string;
  floor?: string;
  manager?: string;
  directManager?: string;
  managerEsp?: string;
  avatarColor?: string;
  avatar?: string | null;
  joinedAt?: string;
  [key: string]: unknown;
}

interface ProfileRecord {
  personal?: {
    avatar?: string | null;
    avatarColor?: string;
    avatarMode?: string;
    phone?: string;
    [key: string]: unknown;
  };
  organizational?: {
    dutiesEsp?: string;
    duties?: string;
    departmentEsp?: string;
    department?: string;
    workLocation?: string;
    floor?: string;
    [key: string]: unknown;
  };
  education?: {
    degree?: string;
    fieldOfStudy?: string;
    university?: string;
    graduationYear?: string;
  };
}

export async function GET(req: NextRequest) {
  try {
    // 0. Check both live Backend API (Primary Authoritative User DB) and disk fallback
    const authHeader = req.headers.get("authorization");
    let rawUsers: unknown[] = [];
    let loadedFromBackend = false;

    try {
      const remoteRes = await fetch(`${BACKEND_API_URL}/admin/users?limit=5000`, {
        headers: {
          ...(authHeader ? { Authorization: authHeader } : {}),
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (remoteRes.ok) {
        const remoteJson = await remoteRes.json();
        const remoteList = Array.isArray(remoteJson) ? remoteJson : remoteJson?.data;
        if (Array.isArray(remoteList) && remoteList.length > 0) {
          rawUsers = remoteList;
          loadedFromBackend = true;
        }
      }
    } catch {
      // Fallback transparently to persistent disk files below
    }

    const dataDir = resolveEspDataDir();
    const possibleUserPaths = [
      process.env.ADMIN_USERS_FILE || "",
      path.join(dataDir, "admin_users.json"),
      path.join(process.cwd(), "..", "esp-core-api", "app", "data", "admin_users.json"),
    ].filter(Boolean);

    const possibleProfilePaths = [
      process.env.USER_PROFILES_FILE || "",
      path.join(dataDir, "user_profiles.json"),
      path.join(process.cwd(), "..", "esp-core-api", "app", "data", "user_profiles.json"),
    ].filter(Boolean);

    if (!loadedFromBackend) {
      for (const p of possibleUserPaths) {
        if (fs.existsSync(p)) {
          try {
            const raw = fs.readFileSync(p, "utf-8");
            const parsed = JSON.parse(raw);
            const list = Array.isArray(parsed) ? parsed : parsed?.data;
            if (Array.isArray(list) && list.length > 0) {
              rawUsers = list;
              break;
            }
          } catch {
            // continue
          }
        }
      }
    }

    // Normalize wrapped `{ user: {...}, email, mobile }` records and deduplicate by id
    const seenIds = new Set<string>();
    const users: UserRecord[] = [];
    for (const item of rawUsers) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const inner = obj.user && typeof obj.user === "object" ? (obj.user as Record<string, unknown>) : {};
      const merged = { ...inner, ...obj } as UserRecord;
      delete merged.user;
      const uid = String(merged.id || inner.id || "").trim();
      if (!uid || seenIds.has(uid)) continue;
      seenIds.add(uid);
      merged.id = uid;
      users.push(merged);
    }

    let profiles: Record<string, ProfileRecord> = {};
    for (const p of possibleProfilePaths) {
      if (fs.existsSync(p)) {
        try {
          const raw = fs.readFileSync(p, "utf-8");
          profiles = JSON.parse(raw);
          if (profiles && typeof profiles === "object") {
            break;
          }
        } catch {
          // continue
        }
      }
    }

    // 2. Format unified single-organization personnel items safely
    const directory = users.map((u) => {
      const prof = profiles[u.id] || profiles[u.email?.toLowerCase() || ""] || {};
      const pers = prof.personal || {};
      const org = prof.organizational || {};
      const edu = prof.education || {};

      const isInactive =
        u.accountStatus === "inactive" ||
        u.employmentStatus === "قطع همکاری" ||
        u.status === "inactive";
      const isActive = !isInactive;

      const resolvedNameFa =
        u.fullNameFa ||
        (u.firstNameFa && u.lastNameFa ? `${u.firstNameFa} ${u.lastNameFa}`.trim() : "") ||
        u.name ||
        "همکار";
      const resolvedNameEn =
        (u.firstName && u.lastName ? `${u.firstName} ${u.lastName}`.trim() : "") ||
        u.fullName ||
        u.name ||
        "Staff Member";

      return {
        id: u.id,
        fullNameFa: resolvedNameFa,
        fullNameEn: resolvedNameEn,
        firstNameFa: u.firstNameFa,
        lastNameFa: u.lastNameFa,
        firstName: u.firstName,
        lastName: u.lastName,
        avatar: (pers.avatarUrl as string | undefined) || pers.avatar || (u.avatarUrl as string | undefined) || u.avatar || null,
        avatarColor: pers.avatarColor || u.avatarColor || "#0284c7",
        role: u.role || "staff",
        isActive,
        accountStatus: u.accountStatus || (isActive ? "active" : "inactive"),
        employmentStatus: u.employmentStatus || (isActive ? "فعال" : "قطع همکاری"),
        status: u.status || "offline",
        personnelCode: u.personnelCode || u.personnelCodeEsp || (org.employeeId as string | undefined) || u.employeeId || null,
        orgPositionId: u.orgPositionId || null,
        jobTitleFa: u.jobTitle || u.espJobTitle || u.jobPosition || (org.role as string | undefined) || null,
        jobTitleEn: u.jobTitleEn || u.espJobTitleEn || u.jobPositionEn || null,
        jobPosition: u.jobPosition || null,
        jobPositionEn: u.jobPositionEn || null,
        department: u.department || org.department || org.departmentEsp || u.subUnit || null,
        manager: u.directManager || u.manager || (org.manager as string | undefined) || u.managerEsp || null,
        email: u.email || (pers.email as string | undefined) || null,
        duties: org.duties || org.dutiesEsp || null,
        contact: {
          extension: u.extensionNumber || (org.extensionNumber as string | undefined) || "",
          mobile: u.phone || u.mobile || pers.phone || "",
          workLocation: u.workLocation || org.workLocation || "",
          floor: u.floor || org.floor || "",
        },
        education: {
          degree: edu.degree || (u.educationDegree as string) || (u.education as string) || "",
          fieldOfStudy: edu.fieldOfStudy || (u.educationField as string) || (u.fieldOfStudy as string) || "",
          university: edu.university || (u.university as string) || "",
        },
      };
    });

    return NextResponse.json(
      {
        success: true,
        source: loadedFromBackend ? "backend" : "disk",
        count: directory.length,
        data: directory,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json(
      { success: false, error: errorMsg },
      { status: 500 }
    );
  }
}

