import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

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

export async function GET() {
  try {
    // 1. Resolve path to admin_users.json and user_profiles.json
    const possibleUserPaths = [
      "C:\\ESP_DATA\\live\\data\\admin_users.json",
      path.join(process.cwd(), "..", "ESP-Web-Backend", "app", "data", "admin_users.json"),
    ];

    const possibleProfilePaths = [
      "C:\\ESP_DATA\\live\\data\\user_profiles.json",
      path.join(process.cwd(), "..", "ESP-Web-Backend", "app", "data", "user_profiles.json"),
    ];

    let users: UserRecord[] = [];
    for (const p of possibleUserPaths) {
      if (fs.existsSync(p)) {
        try {
          const raw = fs.readFileSync(p, "utf-8");
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            users = parsed;
            break;
          }
        } catch {
          // continue
        }
      }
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
        avatar: pers.avatar || u.avatar || null,
        avatarColor: pers.avatarColor || u.avatarColor || "#0284c7",
        role: u.role || "staff",
        isActive,
        accountStatus: u.accountStatus || (isActive ? "active" : "inactive"),
        employmentStatus: u.employmentStatus || (isActive ? "فعال" : "قطع همکاری"),
        status: u.status || "offline",
        personnelCode: u.personnelCode || u.personnelCodeEsp || u.employeeId || null,
        orgPositionId: u.orgPositionId || null,
        jobTitleFa: u.jobTitle || u.espJobTitle || u.jobPosition || null,
        jobTitleEn: u.jobTitleEn || u.espJobTitleEn || u.jobPositionEn || null,
        jobPosition: u.jobPosition || null,
        jobPositionEn: u.jobPositionEn || null,
        department: u.department || org.department || org.departmentEsp || u.subUnit || null,
        manager: u.directManager || u.manager || u.managerEsp || null,
        email: u.email || null,
        duties: org.duties || org.dutiesEsp || null,
        contact: {
          extension: u.extensionNumber || "",
          mobile: u.phone || u.mobile || pers.phone || "",
          workLocation: u.workLocation || org.workLocation || "دفتر تهران / Tehran Office",
          floor: u.floor || org.floor || "",
        },
        education: {
          degree: edu.degree || (u.educationDegree as string) || (u.education as string) || "",
          fieldOfStudy: edu.fieldOfStudy || (u.educationField as string) || (u.fieldOfStudy as string) || "",
          university: edu.university || (u.university as string) || "",
        },
      };
    });

    return NextResponse.json({
      success: true,
      count: directory.length,
      data: directory,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json(
      { success: false, error: errorMsg },
      { status: 500 }
    );
  }
}

