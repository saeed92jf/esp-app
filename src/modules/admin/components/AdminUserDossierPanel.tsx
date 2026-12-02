"use client";

import React, { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  UserCircle2,
  Briefcase,
  FileText,
  HeartPulse,
  GraduationCap,
  Building2,
  MapPin,
  Phone,
  Mail,
  Calendar,
  CreditCard,
  KeyRound,
  Edit2,
  Check,
  X,
  Save,
  Loader2,
  Hash,
  Award,
  Sparkles,
  Lock,
  Eye,
  EyeOff,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Combobox } from "@/components/ui/combobox";
import { DatePicker, getJalaliDate } from "@/components/ui/date-picker";
import { computeTenureDays, parseFlexibleDateToUtcMs } from "../utils/tenure";
import { toast } from "sonner";
import { api } from "@/services";
import { cn } from "@/lib/utils";
import { User } from "../types/admin.types";
import { formatPersonName } from "@/lib/person-names";
import {
  getOrganizationDepartmentOptions,
  getOrganizationRoleOptions,
  getOrganizationRoleCode,
  resolveOrganizationDepartment,
  resolveOrganizationRole,
  isManagerialRole,
} from "@/config/organization";
import { useOrganizationStructure } from "@/lib/hooks/use-organization";
import {
  getLocalizedDepartmentName,
  getLocalizedJobTitle,
  getLocalizedDirectManagerName,
  formatPhoneNumber,
  formatCorporateEmailDisplay,
  isPlaceholderOrMissingEmail,
} from "./AdminUsersTable";
import {
  getDegreeOptions,
  getStudyFieldOptions,
  getUniversityOptions,
  resolveDegreeLabel,
  resolveStudyFieldLabel,
  resolveUniversityLabel,
} from "@/config/profile-options";
import {
  ESP_DEPARTMENTS,
  ESP_LOCATIONS,
  ESP_EMPLOYMENT_STATUSES,
  ESP_CONTRACT_TYPES,
  ESP_DEGREES,
  ESP_BASIC_INSURANCES,
  ESP_SUPPLEMENTARY_PLANS,
  ESP_SUPPLEMENTARY_PROVIDERS,
  ESP_MARITAL_STATUSES,
  ESP_MILITARY_STATUSES,
  normalizeWorkLocation,
  normalizeContractType,
  toComboboxOptions,
} from "../data/esp-master-lists";

export type DossierCategory =
  | "personal"
  | "organizational"
  | "contract"
  | "insurance"
  | "education";

export interface AdminUserDossierPanelProps {
  user: User;
  allUsers?: User[];
  onUserUpdated: (updatedUser: User) => void;
  onClose?: () => void;
}

/**
 * تشخیص هوشمند جنسیت خانم بر اساس فیلد gender و نام‌های شاخص بانوان
 */
export function isUserFemale(u: User | Partial<User> | null | undefined): boolean {
  if (!u) return false;
  const raw = u as any;
  const g = (u.gender || raw.gender || "").toLowerCase().trim();
  if (g === "female" || g === "زن" || g === "خانم" || g === "f" || g === "woman") return true;

  const rawMilitary = (raw.militaryStatus || raw.militaryDuty || "").toLowerCase();
  if (rawMilitary.includes("بانوان") || rawMilitary.includes("female")) return true;

  // بررسی نام‌های شاخص بانوان در شرکت یوروسلات
  const fullName = (u.fullNameFa || u.name || raw.firstNameFa || raw.fullName || "").toLowerCase().trim();
  const femaleNames = [
    "زهرا", "مریم", "فاطمه", "سارا", "نیلوفر", "مهسا", "الهام", "نسترن",
    "پریسا", "نرگس", "سمیرا", "ندا", "شیما", "مونا", "آیدا", "شیرین",
    "نگار", "رویا", "ساناز", "پروانه", "لیلا", "سمیه", "فرزانه", "بهاره",
    "zahra", "maryam", "fatemeh", "sara", "niloofar", "mahsa", "elham"
  ];
  return femaleNames.some((fn) => fullName.includes(fn));
}

/**
 * بومی‌سازی وضعیت نظام وظیفه با پشتیبانی کامل از بانوان
 */
export function getLocalizedMilitaryStatus(status: string | null | undefined, isFemale: boolean, locale: string = "fa"): string {
  const isEn = locale === "en";
  if (isFemale) {
    return isEn ? "Not Applicable (Female)" : "عدم شمول قانون (بانوان)";
  }
  const clean = (status || "").trim();
  if (!clean || clean === "پایان خدمت" || clean === "completed") {
    return isEn ? "Completed Military Service" : "کارت پایان خدمت";
  }
  if (clean.includes("دائم") || clean === "exempt" || clean === "permanent") {
    return isEn ? "Permanent Exemption" : "معافیت دائم (پزشکی / کفالت)";
  }
  if (clean.includes("تحصیلی") || clean === "educational") {
    return isEn ? "Educational Exemption" : "معافیت تحصیلی";
  }
  if (clean.includes("مشمول") || clean === "eligible") {
    return isEn ? "Eligible for Service" : "مشمول خدمت نظام وظیفه";
  }
  if (clean.includes("بانوان") || clean.includes("female")) {
    return isEn ? "Not Applicable (Female)" : "عدم شمول قانون (بانوان)";
  }
  return clean;
}

/**
 * بومی‌سازی وضعیت تأهل و تعداد فرزندان
 */
export function getLocalizedMaritalStatus(status: string | null | undefined, childrenCount: number | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const s = (status || "").toLowerCase();
  const isMarried = s === "married" || s === "متاهل" || s === "متأهل";
  const count = childrenCount ?? 0;

  if (isEn) {
    const statusText = isMarried ? "Married" : "Single";
    const childText = count > 0 ? ` • ${count} ${count === 1 ? "child" : "children"}` : " • No children";
    return `${statusText}${childText}`;
  }

  const statusText = isMarried ? "متأهل" : "مجرد";
  const childText = count > 0 ? ` • ${count} فرزند` : " • بدون فرزند";
  return `${statusText}${childText}`;
}

/**
 * بومی‌سازی محل خدمت (منحصراً کارخانه و دفتر)
 */
export function getLocalizedWorkLocation(location: string | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const clean = (location || "").trim().toLowerCase();
  if (clean.includes("کارخانه") || clean.includes("پرند") || clean.includes("factory") || clean.includes("plant") || clean.includes("صفادشت")) {
    return isEn ? "Factory" : "کارخانه";
  }
  return isEn ? "Office" : "دفتر";
}

/**
 * بومی‌سازی نوع قرارداد
 */
export function getLocalizedContractType(contract: string | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const clean = (contract || "").toLowerCase().trim();
  if (!clean || clean.includes("تمام") || clean.includes("full")) return isEn ? "Full-Time" : "تمام وقت";
  if (clean.includes("پاره") || clean.includes("part")) return isEn ? "Part-Time" : "پاره وقت";
  if (clean.includes("قرارداد") || clean.includes("فصل") || clean.includes("contract")) return isEn ? "Contractual" : "قراردادی";
  if (clean.includes("پروژه") || clean.includes("project")) return isEn ? "Project-Based" : "پروژه‌ای";
  if (clean.includes("آزمایش") || clean.includes("probation")) return isEn ? "Probationary" : "آزمایشی";
  return isEn ? "Full-Time" : "تمام وقت";
}

/**
 * بومی‌سازی نوع بیمه پایه
 */
export function getLocalizedInsuranceType(type: string | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const clean = (type || "").toLowerCase().trim();
  if (!clean || clean.includes("تأمین") || clean.includes("تامین") || clean.includes("sso")) {
    return isEn ? "Social Security (SSO)" : "تأمین اجتماعی";
  }
  if (clean.includes("سلامت")) return isEn ? "Salamat Health Insurance" : "بیمه سلامت";
  if (clean.includes("خدمات")) return isEn ? "Health Services" : "خدمات درمانی";
  if (clean.includes("نیرو")) return isEn ? "Armed Forces Insurance" : "نیروهای مسلح";
  return type || (isEn ? "Social Security" : "تأمین اجتماعی");
}

/**
 * بومی‌سازی طرح بیمه تکمیلی
 */
export function getLocalizedSupplementaryPlan(plan: string | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const clean = (plan || "").toLowerCase().trim();
  if (clean.includes("طلا") || clean.includes("gold")) return isEn ? "Golden Plan" : "طرح طلایی (Golden)";
  if (clean.includes("نقره") || clean.includes("silver")) return isEn ? "Silver Plan" : "طرح نقره‌ای (Silver)";
  if (clean.includes("برنز") || clean.includes("bronze")) return isEn ? "Bronze Plan" : "طرح برنزی (Bronze)";
  return plan || (isEn ? "Golden Plan" : "طرح طلایی (Golden)");
}

/**
 * بومی‌سازی شرکت بیمه‌گر تکمیلی
 */
export function getLocalizedSupplementaryProvider(provider: string | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const clean = (provider || "").toLowerCase().trim();
  if (clean.includes("sos") || clean.includes("کمک")) return isEn ? "Iran Assistance (SOS)" : "SOS (کمک رسان ایران)";
  if (clean.includes("دانا") || clean.includes("dana")) return isEn ? "Dana Insurance" : "بیمه دانا";
  if (clean.includes("آسیا") || clean.includes("asia")) return isEn ? "Asia Insurance" : "بیمه آسیا";
  if (clean.includes("البرز") || clean.includes("alborz")) return isEn ? "Alborz Insurance" : "بیمه البرز";
  return provider || (isEn ? "Iran Assistance (SOS)" : "SOS (کمک رسان ایران)");
}

/**
 * بومی‌سازی نقش سیستمی
 */
export function getLocalizedSystemRole(role: string | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const r = (role || "").toLowerCase().trim();
  if (r === "superadmin" || r === "super_admin") return isEn ? "Super Admin" : "مدیر ارشد سامانه";
  if (r === "admin") return isEn ? "Admin" : "مدیر سیستم";
  if (r === "engineer") return isEn ? "Engineer" : "کارشناس مهندسی";
  if (r === "manager") return isEn ? "Manager" : "مدیر دپارتمان";
  if (r === "operator") return isEn ? "Operator" : "اپراتور فنی";
  if (r === "technician") return isEn ? "Technician" : "تکنسین";
  return role || (isEn ? "Staff" : "کاربر");
}

/**
 * استخراج و پیش‌مقداردهی هوشمند و کامل کلیه فیلدهای پرونده کاربری
 * با فال‌بک‌های عمیق از آبجکت کاربر جهت جلوگیری کامل از اینپوت‌های خالی
 */
export function buildUserFormData(u: User, locale: string = "fa"): Partial<User> {
  if (!u) return {};
  const raw = u as any;

  // تفکیک هوشمند نام و نام خانوادگی فارسی و انگلیسی
  const nameFaParts = (u.fullNameFa || u.name || "").trim().split(/\s+/);
  const firstNameFa = u.firstNameFa || nameFaParts[0] || "";
  const lastNameFa = u.lastNameFa || nameFaParts.slice(1).join(" ") || "";

  const fallbackEnFullName = formatPersonName(u.fullNameFa || u.name, "en") || u.name || "";
  const fallbackEnParts = fallbackEnFullName.trim().split(/\s+/);

  const nameEnParts = (u.fullName || "").trim().split(/\s+/);
  const firstNameEn = u.firstName || (nameEnParts[0] && nameEnParts[0] !== u.name ? nameEnParts[0] : fallbackEnParts[0]) || "";
  const lastNameEn = u.lastName || (nameEnParts.slice(1).join(" ") ? nameEnParts.slice(1).join(" ") : fallbackEnParts.slice(1).join(" ")) || "";
  const resolvedFullNameEn = u.fullName || `${firstNameEn} ${lastNameEn}`.trim() || fallbackEnFullName;

  // تشخیص هوشمند جنسیت و وضعیت نظام وظیفه (برای بانوان عدم شمول قانون ثبت می‌گردد)
  const isFemale = isUserFemale(u);
  const resolvedGender = isFemale ? "خانم" : (u.gender || raw.gender || "آقا");
  const resolvedMilitary = isFemale
    ? "عدم شمول (بانوان)"
    : (raw.militaryStatus || raw.militaryDuty || "پایان خدمت");

  // شماره تماس
  const phoneVal = u.phone || u.mobile || raw.phone || raw.mobile || "";

  // تطبیق دپارتمان با کاتالوگ دپارتمان‌ها
  const resolvedDeptDef = resolveOrganizationDepartment(u.department || raw.departmentFa || raw.subUnit);
  const resolvedDept = resolvedDeptDef ? resolvedDeptDef.nameFa : (u.department || "مهندسی و طراحی");

  // تطبیق نقش سازمانی با کاتالوگ نقش‌ها
  const resolvedRoleDef = resolveOrganizationRole(u.orgPositionId || u.jobTitle || raw.jobPosition || raw.jobPositionEn, resolvedDept);
  const resolvedJobTitle = resolvedRoleDef ? resolvedRoleDef.titleFa : (u.jobTitle || raw.jobPosition || "");

  // مقاطع و رشته تحصیلی با استانداردهای دوزبانه
  const resolvedDegree = resolveDegreeLabel(u.educationDegree || raw.education, locale) || u.educationDegree || raw.education || "کارشناسی";
  const resolvedField = resolveStudyFieldLabel(u.educationField || raw.fieldOfStudy, locale) || u.educationField || raw.fieldOfStudy || "";
  const resolvedUni = resolveUniversityLabel(u.university, locale) || u.university || "";

  // کد پرسنلی و کد بیمه و شبا
  const resolvedEmpId = u.employeeId || (raw.personnelCode ? `ESP-${raw.personnelCode}` : "") || "";
  const resolvedPersonnelCode = raw.personnelCode || u.employeeId || "";
  const resolvedManager = u.manager || raw.directManager || "";

  // وضعیت شغلی و قرارداد
  const empStatus = u.employmentStatus || (u.accountStatus === "inactive" ? "قطع همکاری" : "فعال");
  const contract = u.contractType || "تمام وقت";
  const salaryVal = u.salary ?? raw.monthlySalary ?? 350000000;

  return {
    name: u.name || u.fullNameFa || u.fullName || "",
    fullNameFa: u.fullNameFa || `${firstNameFa} ${lastNameFa}`.trim(),
    fullName: resolvedFullNameEn,
    firstNameFa,
    lastNameFa,
    firstName: firstNameEn,
    lastName: lastNameEn,
    nationalId: u.nationalId || raw.melliCode || "",
    phone: phoneVal,
    mobile: phoneVal,
    birthDate: u.birthDate || "",
    age: u.age || 30,
    gender: resolvedGender,
    maritalStatus: u.maritalStatus || raw.maritalStatusFa || "مجرد",
    childrenCount: u.childrenCount ?? raw.dependentsCount ?? 0,
    militaryStatus: resolvedMilitary,
    address: u.address || "تهران / کارخانه پرند یورواسلات",

    // سازمانی
    department: resolvedDept,
    jobTitle: resolvedJobTitle,
    employeeId: resolvedEmpId,
    personnelCode: resolvedPersonnelCode,
    manager: resolvedManager,
    directManager: resolvedManager,
    workLocation: normalizeWorkLocation(u.workLocation || (raw as any).location),
    joinedAt: u.joinedAt || raw.employmentDate || raw.hireDate || u.createdAt || "",
    extensionNumber: raw.extensionNumber || "101",

    // قرارداد
    employmentStatus: empStatus,
    accountStatus: u.accountStatus || (empStatus === "قطع همکاری" ? "inactive" : "active"),
    contractType: normalizeContractType(contract),
    salary: salaryVal,
    hasOvertime: u.hasOvertime ?? true,
    maxOvertimeHours: u.maxOvertimeHours ?? 40,

    // بیمه
    insuranceType: u.insuranceType || "تأمین اجتماعی",
    insuranceCode: u.insuranceCode || raw.insuranceNumber || "",
    supplementaryPlan: raw.supplementaryPlan || "طلایی (Golden)",
    supplementaryProvider: raw.supplementaryProvider || "SOS (کمک رسان ایران)",
    shebaNumber: u.shebaNumber || raw.bankAccount || "",

    // تحصیلات
    educationDegree: resolvedDegree,
    educationField: resolvedField,
    university: resolvedUni,
    graduationYear: raw.graduationYear || raw.graduationDate || "",

    // سیستم
    role: u.role || "engineer",
    email: u.email || "",
  };
}

export function AdminUserDossierPanel({
  user,
  allUsers = [],
  onUserUpdated,
  onClose,
}: AdminUserDossierPanelProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const isFemale = isUserFemale(user);
  const { departments: liveDepartments } = useOrganizationStructure();

  const [activeTab, setActiveTab] = useState<DossierCategory>("personal");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [joinDateIsJalali, setJoinDateIsJalali] = useState(true);

  const resolveManagerRoleValue = React.useCallback(
    (rawMgr?: string | null) => {
      const trimmed = (rawMgr || "").trim();
      if (!trimmed || trimmed === "-") return "";

      // 1. Direct match to a role in catalog
      const directRole = resolveOrganizationRole(
        trimmed,
        user.department,
        liveDepartments
      );
      if (directRole && isManagerialRole(directRole)) {
        return directRole.titleFa;
      }

      // 2. Legacy person-name value: map to that person's managerial role title if possible
      const norm = trimmed.toLowerCase().replace(/[\u200c\s]/g, "");
      const matchedHolder = allUsers.find((u) => {
        if (u.accountStatus === "inactive" || u.status === "inactive") {
          return false;
        }
        const uFa = (u.fullNameFa || u.name || "")
          .toLowerCase()
          .replace(/[\u200c\s]/g, "");
        const uEn = (
          u.fullName ||
          `${u.firstName || ""} ${u.lastName || ""}`.trim() ||
          u.name ||
          ""
        )
          .toLowerCase()
          .replace(/[\u200c\s]/g, "");
        return (
          (uFa && (uFa === norm || norm.includes(uFa) || uFa.includes(norm))) ||
          (uEn && (uEn === norm || norm.includes(uEn) || uEn.includes(norm)))
        );
      });

      if (matchedHolder) {
        const holderRole = resolveOrganizationRole(
          matchedHolder.orgPositionId ||
            matchedHolder.jobTitle ||
            matchedHolder.jobPosition,
          matchedHolder.department,
          liveDepartments
        );
        if (holderRole && isManagerialRole(holderRole)) {
          return holderRole.titleFa;
        }
      }

      return trimmed;
    },
    [allUsers, liveDepartments, user.department]
  );

  // Editable Form Data state (populated immediately on mount from user)
  const [formData, setFormData] = useState<Partial<User>>(() => buildUserFormData(user, locale));
  const isFormFemale = isUserFemale(formData);

  // Sync form data whenever user changes
  const currentUserIdRef = React.useRef(user.id);
  React.useEffect(() => {
    if (currentUserIdRef.current !== user.id) {
      currentUserIdRef.current = user.id;
      const next = buildUserFormData(user, locale);
      const mgrRole = resolveManagerRoleValue(next.manager || next.directManager);
      setFormData({ ...next, manager: mgrRole, directManager: mgrRole });
      setIsEditing(false);
    } else if (!isEditing) {
      const next = buildUserFormData(user, locale);
      const mgrRole = resolveManagerRoleValue(next.manager || next.directManager);
      setFormData({ ...next, manager: mgrRole, directManager: mgrRole });
    }
  }, [user, locale, isEditing, resolveManagerRoleValue]);

  const handleStartEditing = React.useCallback(() => {
    setIsEditing(true);
  }, []);

  const handleCancelEdit = React.useCallback(() => {
    const next = buildUserFormData(user, locale);
    const mgrRole = resolveManagerRoleValue(next.manager || next.directManager);
    setFormData({ ...next, manager: mgrRole, directManager: mgrRole });
    setIsEditing(false);
  }, [user, locale, resolveManagerRoleValue]);

  // Safe Options for Comboboxes with Existing Values Preserved
  const currentDeptOptions = React.useMemo(() => {
    const baseOptions = getOrganizationDepartmentOptions(isRtl, liveDepartments);
    if (formData.department && !baseOptions.some((o) => o.value === formData.department)) {
      return [
        {
          value: formData.department,
          label: formData.department,
          hint: isRtl ? "دپارتمان فعلی" : "Current Dept",
        },
        ...baseOptions,
      ];
    }
    return baseOptions;
  }, [formData.department, isRtl, liveDepartments]);

  const currentRoleOptions = React.useMemo(() => {
    const baseOptions = getOrganizationRoleOptions(formData.department, isRtl, liveDepartments);
    if (formData.jobTitle && !baseOptions.some((o) => o.value === formData.jobTitle)) {
      return [
        {
          value: formData.jobTitle,
          label: formData.jobTitle,
          hint: isRtl ? "سمت فعلی" : "Current Role",
        },
        ...baseOptions,
      ];
    }
    return baseOptions;
  }, [formData.department, formData.jobTitle, isRtl, liveDepartments]);

  const activeHoldersByRoleId = React.useMemo(() => {
    const map = new Map<string, User>();
    for (const u of allUsers) {
      if (
        u.status === "inactive" ||
        u.accountStatus === "inactive" ||
        u.employmentStatus === "قطع همکاری"
      ) {
        continue;
      }
      if (u.orgPositionId?.trim() && !map.has(u.orgPositionId.trim())) {
        map.set(u.orgPositionId.trim(), u);
      }
      const t1 = (u.jobTitle || u.jobPosition || "").trim();
      if (t1) {
        const resolvedId = resolveOrganizationRole(t1, u.department, liveDepartments)?.id;
        if (resolvedId && !map.has(resolvedId)) {
          map.set(resolvedId, u);
        }
      }
      if (Array.isArray(u.extraPositions)) {
        for (const ep of u.extraPositions) {
          const epRoleId = ep?.roleId?.trim()
            ? ep.roleId.trim()
            : ep?.position
              ? resolveOrganizationRole(ep.position, ep.department, liveDepartments)?.id
              : undefined;
          if (epRoleId && !map.has(epRoleId)) {
            map.set(epRoleId, u);
          }
        }
      }
    }
    return map;
  }, [allUsers, liveDepartments]);

  const baseManagerOptions = React.useMemo(() => {
    const seen = new Set<string>();
    const options: Array<{ value: string; label: string; hint?: string; searchTerms?: string[] }> = [];

    for (const dept of liveDepartments) {
      if (dept.id === "shareholders") continue;
      for (const role of dept.roles || []) {
        if (!isManagerialRole(role)) continue;
        const val = role.titleFa?.trim();
        if (!val || seen.has(val)) continue;
        seen.add(val);

        const holder = activeHoldersByRoleId.get(role.id);
        options.push({
          value: val,
          label: isRtl ? role.titleFa : role.titleEn || role.titleFa,
          hint: isRtl ? dept.nameFa : dept.nameEn,
          searchTerms: [
            role.titleFa,
            role.titleEn,
            dept.nameFa,
            dept.nameEn,
            holder?.fullNameFa || "",
            holder?.fullName || "",
            holder?.name || "",
          ].filter(Boolean),
        });
      }
    }

    return options;
  }, [activeHoldersByRoleId, liveDepartments, isRtl]);

  const currentManagerOptions = React.useMemo(() => {
    const currentMgr = (formData.manager || "").trim();
    if (!currentMgr || baseManagerOptions.some((o) => o.value === currentMgr)) {
      return baseManagerOptions;
    }
    return [
      {
        value: currentMgr,
        label: currentMgr,
        hint: isRtl ? "مقدار فعلی" : "Current",
        searchTerms: [currentMgr],
      },
      ...baseManagerOptions,
    ];
  }, [baseManagerOptions, formData.manager, isRtl]);

  const currentDegreeOptions = React.useMemo(() => {
    const baseOptions = getDegreeOptions(locale);
    if (formData.educationDegree && !baseOptions.some((o) => o.value === formData.educationDegree)) {
      return [
        {
          value: formData.educationDegree,
          label: formData.educationDegree,
        },
        ...baseOptions,
      ];
    }
    return baseOptions;
  }, [formData.educationDegree, locale]);

  const currentStudyFieldOptions = React.useMemo(() => {
    const baseOptions = getStudyFieldOptions(locale);
    if (formData.educationField && !baseOptions.some((o) => o.value === formData.educationField)) {
      return [
        {
          value: formData.educationField,
          label: formData.educationField,
        },
        ...baseOptions,
      ];
    }
    return baseOptions;
  }, [formData.educationField, locale]);

  const currentUniversityOptions = React.useMemo(() => {
    const baseOptions = getUniversityOptions(locale);
    if (formData.university && !baseOptions.some((o) => o.value === formData.university)) {
      return [
        {
          value: formData.university,
          label: formData.university,
        },
        ...baseOptions,
      ];
    }
    return baseOptions;
  }, [formData.university, locale]);

  const handleSaveCurrentCategory = async () => {
    setIsSaving(true);
    try {
      const updates: Partial<User> = { ...formData };

      // Auto-compute full names
      if (updates.firstNameFa || updates.lastNameFa) {
        updates.fullNameFa = `${updates.firstNameFa || ""} ${updates.lastNameFa || ""}`.trim();
        updates.name = updates.fullNameFa;
      }
      if (updates.firstName || updates.lastName) {
        updates.fullName = `${updates.firstName || ""} ${updates.lastName || ""}`.trim();
      }

      // Sync status
      if (updates.employmentStatus) {
        if (updates.employmentStatus.includes("غیرفعال") || updates.employmentStatus.includes("قطع")) {
          updates.accountStatus = "inactive" as any;
          updates.status = "offline";
        } else {
          updates.accountStatus = "active" as any;
        }
      }

      if (updates.workLocation) {
        updates.workLocation = normalizeWorkLocation(updates.workLocation);
        updates.location = updates.workLocation;
      }
      if (updates.contractType) {
        updates.contractType = normalizeContractType(updates.contractType);
      }

      if (updates.email !== undefined) {
        updates.email = updates.email.trim();
      }

      // Sync organizational position code & ID and directManager when editing organizational tab
      if (activeTab === "organizational") {
        const deptObj = updates.department
          ? resolveOrganizationDepartment(updates.department, liveDepartments)
          : null;
        const resolvedDeptFa = deptObj?.nameFa || updates.department || "";
        const roleDef = updates.jobTitle
          ? resolveOrganizationRole(updates.jobTitle, resolvedDeptFa, liveDepartments)
          : undefined;
        updates.department = resolvedDeptFa;
        updates.jobPosition = updates.jobTitle || "";
        updates.orgPositionId = roleDef?.id || "";
        updates.orgPositionCode = roleDef ? getOrganizationRoleCode(roleDef, liveDepartments) : "";
        updates.directManager = updates.manager ?? "";
      }

      if (activeTab === "contract") {
        const joinStr = (updates.joinedAt || "").trim();
        updates.joinedAt = joinStr;
        (updates as any).employmentDate = joinStr;
        (updates as any).hireDate = joinStr;
        updates.daysInCompany = computeTenureDays({
          ...user,
          ...updates,
          joinedAt: joinStr,
          employmentDate: joinStr,
          hireDate: joinStr,
        });
      }

      await api.admin.updateUser(user.id, updates);
      const mergedUser: User = { ...user, ...updates };
      onUserUpdated(mergedUser);
      setIsEditing(false);
      toast.success(
        isRtl ? "تغییرات با موفقیت در پایگاه داده ذخیره شد." : "Changes saved successfully."
      );
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ذخیره تغییرات" : "Failed to save changes"));
    } finally {
      setIsSaving(false);
    }
  };

  // 5 Categorized Tabs Configuration with Icons
  const CATEGORIES = [
    { id: "personal" as const, labelFa: "هویتی و فردی", labelEn: "Personal", icon: UserCircle2, color: "text-blue-600 dark:text-blue-400" },
    { id: "organizational" as const, labelFa: "سازمانی و شغلی", labelEn: "Organizational", icon: Briefcase, color: "text-emerald-600 dark:text-emerald-400" },
    { id: "contract" as const, labelFa: "قرارداد و همکاری", labelEn: "Contract & Status", icon: FileText, color: "text-amber-600 dark:text-amber-400" },
    { id: "insurance" as const, labelFa: "بیمه و درمان", labelEn: "Insurance", icon: HeartPulse, color: "text-rose-600 dark:text-rose-400" },
    { id: "education" as const, labelFa: "تحصیلات و سوابق", labelEn: "Education", icon: GraduationCap, color: "text-purple-600 dark:text-purple-400" },
  ];

  return (
    <div className="flex flex-col gap-3.5 w-full text-xs">
      {/* ── Top Bar: User Identity Summary + Actions ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-border/40">
        <div className="flex items-center gap-3">
          {user.avatar || (user as any).photoUrl ? (
            <img
              src={user.avatar || (user as any).photoUrl}
              alt={user.name}
              className="size-11 rounded-2xl object-cover shrink-0 border border-border/60 shadow-xs"
            />
          ) : (
            <div
              className="size-11 rounded-full flex items-center justify-center font-bold text-sm text-white shrink-0 shadow-xs"
              style={{ backgroundColor: user.avatarColor || "#0284c7" }}
            >
              {(() => {
                const displayStr = isRtl
                  ? user.fullNameFa || user.name || ""
                  : user.fullName || formatPersonName(user.fullNameFa || user.name, "en") || user.name || "";
                return displayStr ? displayStr.trim().slice(0, 2).toUpperCase() : "ESP";
              })()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-foreground">
                {isRtl ? (user.fullNameFa || user.name) : (user.fullName || formatPersonName(user.fullNameFa || user.name, "en") || user.name)}
              </h3>
              <Badge variant="outline" className="text-[10px] h-5 font-sans tabular-nums bg-muted/60 fa-num">
                #{user.employeeId || user.id}
              </Badge>
              <Badge variant="secondary" className="text-[10px] h-5 bg-primary/10 text-primary border-primary/25 font-semibold">
                {isRtl ? "یورواسلات پارس" : "Euroslot Pars"}
              </Badge>
              {user.accountStatus === "inactive" || user.employmentStatus === "قطع همکاری" ? (
                <Badge variant="destructive" className="text-[10px] h-5 bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30">
                  {isRtl ? "قطع همکاری" : "Inactive"}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] h-5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                  {isRtl ? "فعال (شاغل)" : "Active"}
                </Badge>
              )}
            </div>
            <p className={cn("text-[11px] mt-0.5 truncate", isPlaceholderOrMissingEmail(user.email) ? "text-muted-foreground/70 italic" : "text-muted-foreground")} dir="ltr">
              {formatCorporateEmailDisplay(user.email, isRtl).displayText}
            </p>
          </div>
        </div>

        {/* Edit Mode Toggle & Save Buttons */}
        <div className="flex items-center gap-2 self-end sm:self-center">
          {!isEditing ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleStartEditing}
              className="h-8.5 px-3.5 rounded-xl border-primary/30 text-primary bg-primary/5 hover:bg-primary/10 text-xs font-semibold gap-1.5 cursor-pointer transition-all shadow-xs"
            >
              <Edit2 className="size-3.5" />
              <span>{isRtl ? "ویرایش اطلاعات این بخش" : "Edit This Section"}</span>
            </Button>
          ) : (
            <div className="flex items-center gap-1.5 animate-in fade-in duration-150">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCancelEdit}
                disabled={isSaving}
                className="h-8.5 px-3 rounded-xl text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5 me-1" />
                <span>{isRtl ? "انصراف" : "Cancel"}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSaveCurrentCategory}
                disabled={isSaving}
                className="h-8.5 px-4 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-sm cursor-pointer"
              >
                {isSaving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                <span>{isRtl ? "ذخیره تغییرات" : "Save Changes"}</span>
              </Button>
            </div>
          )}

          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onClose}
              className="size-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 cursor-pointer"
              title={isRtl ? "بستن" : "Close"}
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      </div>

      {/* ── Icon Tab Navigation (دسته‌بندی‌های مختلف در لبه آیکون) ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none border-b border-border/30">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeTab === cat.id;
          return (
            <Button
              key={cat.id}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setActiveTab(cat.id);
                setIsEditing(false); // Reset to View Mode on tab switch
              }}
              className={cn(
                "h-9 px-3.5 rounded-xl text-xs font-semibold gap-2 shrink-0 transition-all cursor-pointer",
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/40 hover:bg-muted/80 text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("size-4 shrink-0", isActive ? "text-primary-foreground" : cat.color)} />
              <span>{isRtl ? cat.labelFa : cat.labelEn}</span>
            </Button>
          );
        })}
      </div>

      {/* ── Category Content Body: View Mode vs Edit Mode with Comboboxes ── */}
      <div className="p-4 rounded-2xl bg-background/90 dark:bg-slate-900/40 border border-border/50 shadow-xs">
        {/* ══════════════ TAB 1: PERSONAL / هویتی و فردی ══════════════ */}
        {activeTab === "personal" && (
          <div>
            {!isEditing ? (
              /* View Mode */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "نام و نام خانوادگی (فارسی)" : "Full Name (FA)"}</span>
                  <span className="font-semibold text-foreground text-sm">{user.fullNameFa || user.name || "—"}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "نام و نام خانوادگی (انگلیسی)" : "Full Name (EN)"}</span>
                  <span className="font-semibold text-foreground text-sm" dir="ltr">
                    {user.fullName || formatPersonName(user.fullNameFa || user.name, "en") || user.name || "—"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "جنسیت" : "Gender"}</span>
                  <span className="font-semibold text-foreground">
                    {isFemale ? (isRtl ? "خانم (بانوان)" : "Female") : (isRtl ? "آقا" : "Male")}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "کد ملی" : "National ID"}</span>
                  <span className="font-semibold text-foreground font-sans tabular-nums fa-num">{user.nationalId || "—"}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "شماره موبایل" : "Mobile Number"}</span>
                  <span className={cn("font-semibold text-foreground font-sans tabular-nums select-all", isRtl && "fa-num")} dir="ltr">
                    {formatPhoneNumber(user.phone || user.mobile)}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "وضعیت تأهل و فرزندان" : "Marital Status"}</span>
                  <span className="font-semibold text-foreground">
                    {getLocalizedMaritalStatus(user.maritalStatus, user.childrenCount, locale)}
                  </span>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "وضعیت نظام وظیفه" : "Military Service"}</span>
                  {isFemale ? (
                    <Badge variant="outline" className="text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                      {isRtl ? "عدم شمول قانون (بانوان)" : "Not Applicable (Female)"}
                    </Badge>
                  ) : (
                    <span className="font-semibold text-foreground">
                      {getLocalizedMilitaryStatus((user as any).militaryStatus || (user as any).militaryDuty, false, locale)}
                    </span>
                  )}
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-4">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "آدرس محل سکونت" : "Residential Address"}</span>
                  <span className="font-medium text-foreground">
                    {user.address || (isRtl ? "تهران / کارخانه پرند یورواسلات" : "Tehran / Parand Factory, Euroslot")}
                  </span>
                </div>
              </div>
            ) : (
              /* Edit Mode with Comboboxes */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "نام (فارسی)" : "First Name (FA)"}</Label>
                  <Input
                    value={formData.firstNameFa || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, firstNameFa: e.target.value }))}
                    className="h-8.5 text-xs rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "نام خانوادگی (فارسی)" : "Last Name (FA)"}</Label>
                  <Input
                    value={formData.lastNameFa || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, lastNameFa: e.target.value }))}
                    className="h-8.5 text-xs rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "نام انگلیسی (First Name)" : "First Name (EN)"}</Label>
                  <Input
                    value={formData.firstName || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, firstName: e.target.value }))}
                    dir="ltr"
                    className="h-8.5 text-xs rounded-xl text-start"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "نام خانوادگی انگلیسی (Last Name)" : "Last Name (EN)"}</Label>
                  <Input
                    value={formData.lastName || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, lastName: e.target.value }))}
                    dir="ltr"
                    className="h-8.5 text-xs rounded-xl text-start"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "جنسیت" : "Gender"}</Label>
                  <Combobox
                    options={[
                      { value: "آقا", label: isRtl ? "آقا (مرد)" : "Male" },
                      { value: "خانم", label: isRtl ? "خانم (زن)" : "Female" },
                    ]}
                    value={isFormFemale ? "خانم" : "آقا"}
                    onChange={(val) => {
                      const toFemale = val === "خانم" || val === "female";
                      setFormData((p) => ({
                        ...p,
                        gender: val,
                        militaryStatus: toFemale
                          ? "عدم شمول (بانوان)"
                          : ((p as any).militaryStatus === "عدم شمول (بانوان)" ? "پایان خدمت" : (p as any).militaryStatus || "پایان خدمت"),
                      }));
                    }}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "کد ملی" : "National ID"}</Label>
                  <Input
                    value={formData.nationalId || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, nationalId: e.target.value }))}
                    dir="ltr"
                    className="h-8.5 text-xs rounded-xl font-sans tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "شماره تماس / موبایل" : "Mobile Phone"}</Label>
                  <Input
                    value={formData.phone || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value, mobile: e.target.value }))}
                    dir="ltr"
                    className="h-8.5 text-xs rounded-xl font-sans tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "وضعیت تأهل" : "Marital Status"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_MARITAL_STATUSES, isRtl)}
                    value={formData.maritalStatus || "مجرد"}
                    onChange={(val) => setFormData((p) => ({ ...p, maritalStatus: val as any }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "وضعیت نظام وظیفه" : "Military Status"}</Label>
                  {isFormFemale ? (
                    <div className="h-8.5 px-3 rounded-xl bg-muted/40 border border-emerald-500/30 text-xs flex items-center justify-between">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {isRtl ? "عدم شمول قانون (بانوان)" : "Not Applicable (Female)"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {isRtl ? "معاف قانونی" : "Exempt"}
                      </span>
                    </div>
                  ) : (
                    <Combobox
                      options={toComboboxOptions(ESP_MILITARY_STATUSES.filter(m => m.value !== "عدم شمول (بانوان)"), isRtl)}
                      value={(formData as any).militaryStatus || "پایان خدمت"}
                      onChange={(val) => setFormData((p) => ({ ...p, militaryStatus: val } as any))}
                      allowClear={false}
                      size="sm"
                      triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                    />
                  )}
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <Label className="text-xs">{isRtl ? "نشانی کامل" : "Address"}</Label>
                  <Input
                    value={formData.address || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                    className="h-8.5 text-xs rounded-xl"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════ TAB 2: ORGANIZATIONAL / سازمانی و شغلی ══════════════ */}
        {activeTab === "organizational" && (
          <div>
            {!isEditing ? (
              /* View Mode */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "دپارتمان / واحد سازمانی" : "Department"}</span>
                  <span className="font-bold text-foreground text-sm">{getLocalizedDepartmentName(user.department, locale)}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "عنوان شغلی / سمت" : "Job Title"}</span>
                  <span className="font-semibold text-foreground text-sm">{getLocalizedJobTitle(user.jobTitle || user.jobPosition, user.department, locale, user.orgPositionId)}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "کد پرسنلی" : "Personnel Code"}</span>
                  <span className="font-semibold text-foreground font-sans tabular-nums fa-num">{user.employeeId || (user as any).personnelCode || "—"}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "محل خدمت" : "Work Location"}</span>
                  <span className="font-semibold text-foreground">{getLocalizedWorkLocation(user.workLocation, locale)}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "مدیر مستقیم" : "Direct Manager"}</span>
                  <span className="font-semibold text-foreground inline-block" dir={isRtl ? "rtl" : "ltr"}>
                    {getLocalizedDirectManagerName(user.manager || (user as any).directManager, allUsers, locale, { targetUser: user, departments: liveDepartments })}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "شماره داخلی" : "Extension (EXT)"}</span>
                  <span className="font-semibold text-foreground font-sans tabular-nums fa-num">{(user as any).extensionNumber || "101"}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "ایمیل سازمانی" : "Corporate Email"}</span>
                  {(() => {
                    const emailInfo = formatCorporateEmailDisplay(user.email, isRtl);
                    return (
                      <span
                        className={cn(
                          "font-sans text-xs select-all break-all",
                          emailInfo.isPlaceholder ? "text-muted-foreground/70 italic" : "text-foreground font-semibold"
                        )}
                        dir="ltr"
                      >
                        {emailInfo.displayText}
                      </span>
                    );
                  })()}
                </div>
              </div>
            ) : (
              /* Edit Mode with Comboboxes */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "دپارتمان سازمانی" : "Department"}</Label>
                  <Combobox
                    options={currentDeptOptions}
                    value={formData.department || "مهندسی و طراحی"}
                    onChange={(val) => {
                      setFormData((p) => {
                        const roles = getOrganizationRoleOptions(val, isRtl, liveDepartments);
                        const hasRole = roles.some((r) => r.value === p.jobTitle);
                        return {
                          ...p,
                          department: val,
                          jobTitle: hasRole ? p.jobTitle : (roles[0]?.value || p.jobTitle),
                        };
                      });
                    }}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "عنوان شغلی / سمت" : "Job Title / Role"}</Label>
                  <Combobox
                    options={currentRoleOptions}
                    value={formData.jobTitle || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, jobTitle: val }))}
                    allowClear={true}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "کد پرسنلی" : "Personnel Code"}</Label>
                  <Input
                    value={formData.employeeId || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, employeeId: e.target.value, personnelCode: e.target.value }))}
                    className="h-8.5 text-xs rounded-xl font-sans tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "محل خدمت" : "Work Location"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_LOCATIONS, isRtl)}
                    value={normalizeWorkLocation(formData.workLocation)}
                    onChange={(val) => setFormData((p) => ({ ...p, workLocation: normalizeWorkLocation(val) }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "مدیر مستقیم" : "Manager"}</Label>
                  <Combobox
                    options={currentManagerOptions}
                    value={formData.manager || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, manager: val || "", directManager: val || "" }))}
                    allowClear={true}
                    size="sm"
                    placeholder={isRtl ? "انتخاب سمت مدیر مستقیم..." : "Select manager role..."}
                    searchPlaceholder={isRtl ? "جستجوی سمت یا بخش..." : "Search role or department..."}
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "داخلی (EXT)" : "Extension"}</Label>
                  <Input
                    value={(formData as any).extensionNumber || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, extensionNumber: e.target.value } as any))}
                    className="h-8.5 text-xs rounded-xl font-sans tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <Label className="text-xs">{isRtl ? "ایمیل سازمانی" : "Corporate Email"}</Label>
                  <Input
                    type="email"
                    value={formData.email || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                    placeholder="name@euroslotpars.com"
                    dir="ltr"
                    className="h-8.5 text-xs rounded-xl font-sans text-start"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════ TAB 3: CONTRACT / قرارداد و همکاری ══════════════ */}
        {activeTab === "contract" && (
          <div>
            {!isEditing ? (
              /* View Mode */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "وضعیت همکاری" : "Employment Status"}</span>
                  <div>
                    {user.accountStatus === "inactive" || user.employmentStatus === "قطع همکاری" ? (
                      <Badge variant="destructive" className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30">
                        {isRtl ? "غیرفعال (قطع همکاری)" : "Inactive (Terminated)"}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                        {isRtl ? "فعال (شاغل)" : "Active (Employed)"}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "نوع قرارداد" : "Contract Type"}</span>
                  <span className="font-bold text-foreground text-sm">{getLocalizedContractType(user.contractType, locale)}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "حقوق ناخالص ماهیانه" : "Salary"}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 font-sans tabular-nums fa-num text-sm">
                    {(user.salary || 350000000).toLocaleString()} {isRtl ? "ریال" : "IRR"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "وضعیت اضافه کاری" : "Overtime Eligibility"}</span>
                  <span className="font-semibold text-foreground">
                    {user.hasOvertime ? (isRtl ? `مجاز (تا ${user.maxOvertimeHours || 40} ساعت)` : `Eligible (up to ${user.maxOvertimeHours || 40} hrs)`) : (isRtl ? "غیرمجاز" : "Not Eligible")}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "تاریخ استخدام / پیوستن" : "Join Date"}</span>
                  <span className="font-semibold text-foreground font-sans tabular-nums fa-num">
                    {(user as any).employmentDate || (user as any).hireDate || user.joinedAt || "—"}
                  </span>
                </div>
              </div>
            ) : (
              /* Edit Mode with Comboboxes & DatePicker */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "وضعیت همکاری" : "Employment Status"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_EMPLOYMENT_STATUSES, isRtl)}
                    value={formData.employmentStatus || "فعال"}
                    onChange={(val) => setFormData((p) => ({ ...p, employmentStatus: val }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "نوع قرارداد" : "Contract Type"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_CONTRACT_TYPES, isRtl)}
                    value={normalizeContractType(formData.contractType)}
                    onChange={(val) => setFormData((p) => ({ ...p, contractType: normalizeContractType(val) }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "حقوق ناخالص (ریال)" : "Salary (IRR)"}</Label>
                  <Input
                    type="number"
                    value={formData.salary || 0}
                    onChange={(e) => setFormData((p) => ({ ...p, salary: Number(e.target.value) }))}
                    dir="ltr"
                    className="h-8.5 text-xs rounded-xl font-sans tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "تاریخ استخدام / پیوستن" : "Join Date"}</Label>
                  <DatePicker
                    value={(() => {
                      const ms = parseFlexibleDateToUtcMs(formData.joinedAt);
                      if (ms === null) return undefined;
                      const d = new Date(ms);
                      return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0, 0);
                    })()}
                    onChange={(selected) => {
                      if (!selected) {
                        setFormData((p) => ({ ...p, joinedAt: "" }));
                        return;
                      }
                      const formattedDate = joinDateIsJalali
                        ? (() => {
                            const j = getJalaliDate(selected);
                            return `${j.year}/${String(j.month).padStart(2, "0")}/${String(j.day).padStart(2, "0")}`;
                          })()
                        : `${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, "0")}-${String(selected.getDate()).padStart(2, "0")}`;
                      setFormData((p) => ({ ...p, joinedAt: formattedDate }));
                    }}
                    isJalali={joinDateIsJalali}
                    onCalendarTypeChange={setJoinDateIsJalali}
                    placeholder={isRtl ? "انتخاب تاریخ استخدام" : "Select join date"}
                    size="sm"
                    triggerClassName="h-8.5 rounded-xl text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════ TAB 4: INSURANCE / بیمه و درمان ══════════════ */}
        {activeTab === "insurance" && (
          <div>
            {!isEditing ? (
              /* View Mode */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "نوع بیمه پایه" : "Basic Insurance"}</span>
                  <span className="font-bold text-foreground text-sm">{getLocalizedInsuranceType(user.insuranceType, locale)}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "شماره بیمه پایه" : "Insurance Code"}</span>
                  <span className="font-semibold text-foreground font-sans tabular-nums fa-num">{user.insuranceCode || "—"}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "طرح بیمه تکمیلی" : "Supplementary Plan"}</span>
                  <span className="font-bold text-sky-600 dark:text-sky-400">{getLocalizedSupplementaryPlan((user as any).supplementaryPlan, locale)}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "شرکت بیمه‌گر تکمیلی" : "Insurance Provider"}</span>
                  <span className="font-semibold text-foreground">{getLocalizedSupplementaryProvider((user as any).supplementaryProvider, locale)}</span>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "شماره شبا بانکی" : "IBAN / Sheba"}</span>
                  <span className="font-semibold text-foreground font-sans tabular-nums fa-num" dir="ltr">{user.shebaNumber || "IR000000000000000000000000"}</span>
                </div>
              </div>
            ) : (
              /* Edit Mode with Comboboxes */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "بیمه پایه" : "Basic Insurance"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_BASIC_INSURANCES, isRtl)}
                    value={formData.insuranceType || "تأمین اجتماعی"}
                    onChange={(val) => setFormData((p) => ({ ...p, insuranceType: val as any }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "شماره بیمه" : "Insurance Code"}</Label>
                  <Input
                    value={formData.insuranceCode || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, insuranceCode: e.target.value }))}
                    className="h-8.5 text-xs rounded-xl font-sans tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "طرح بیمه تکمیلی" : "Supplementary Plan"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_SUPPLEMENTARY_PLANS, isRtl)}
                    value={(formData as any).supplementaryPlan || "طلایی (Golden)"}
                    onChange={(val) => setFormData((p) => ({ ...p, supplementaryPlan: val } as any))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "بیمه‌گر تکمیلی" : "Provider"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_SUPPLEMENTARY_PROVIDERS, isRtl)}
                    value={(formData as any).supplementaryProvider || "SOS (کمک رسان ایران)"}
                    onChange={(val) => setFormData((p) => ({ ...p, supplementaryProvider: val } as any))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs">{isRtl ? "شماره شبا (IBAN)" : "Sheba Number"}</Label>
                  <Input
                    value={formData.shebaNumber || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, shebaNumber: e.target.value }))}
                    dir="ltr"
                    className="h-8.5 text-xs rounded-xl font-sans tabular-nums fa-num"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════ TAB 5: EDUCATION / تحصیلات و سوابق ══════════════ */}
        {activeTab === "education" && (
          <div>
            {!isEditing ? (
              /* View Mode */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "مدرک تحصیلی" : "Degree"}</span>
                  <span className="font-bold text-foreground text-sm">
                    {resolveDegreeLabel(user.educationDegree || (user as any).education, locale) || (isRtl ? "ثبت نشده" : "Not specified")}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "رشته تحصیلی" : "Field of Study"}</span>
                  <span className="font-semibold text-foreground text-sm">
                    {resolveStudyFieldLabel(user.educationField || (user as any).fieldOfStudy, locale) || (isRtl ? "ثبت نشده" : "Not specified")}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "دانشگاه محل تحصیل" : "University"}</span>
                  <span className="font-semibold text-foreground">
                    {resolveUniversityLabel(user.university, locale) || (isRtl ? "ثبت نشده" : "Not specified")}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "سال فارغ‌التحصیلی" : "Graduation Year"}</span>
                  <span className="font-semibold text-foreground font-sans tabular-nums fa-num">{(user as any).graduationYear || "—"}</span>
                </div>
              </div>
            ) : (
              /* Edit Mode with Comboboxes */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "مدرک تحصیلی" : "Education Degree"}</Label>
                  <Combobox
                    options={currentDegreeOptions}
                    value={formData.educationDegree || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, educationDegree: val }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "رشته تحصیلی" : "Field of Study"}</Label>
                  <Combobox
                    options={currentStudyFieldOptions}
                    value={formData.educationField || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, educationField: val }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "دانشگاه محل تحصیل" : "University"}</Label>
                  <Combobox
                    options={currentUniversityOptions}
                    value={formData.university || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, university: val }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
