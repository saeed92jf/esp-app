"use client";

import React, { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { UserCircle as UserCircle2, Briefcase, FileText, Heartbeat as HeartPulse, GraduationCap, Buildings as Building2, MapPin, Phone, Envelope as Mail, CalendarBlank as Calendar, CreditCard, Key as KeyRound, PencilSimple as Edit2, Check, X, FloppyDisk as Save, SpinnerGap as Loader2, Hash, Medal as Award, Sparkle as Sparkles, Lock, Eye, EyeSlash as EyeOff, Copy, Plus, Clock, PenNib as PenTool, UploadSimple as Upload, Trash as Trash2 } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { FormsService } from "@/modules/forms/services/forms.service";
import type { PersonalSignatureState } from "@/modules/forms/types/forms.types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Combobox } from "@/components/ui/combobox";
import { DatePicker, getJalaliDate } from "@/components/ui/date-picker";
import { computeTenureDays, parseFlexibleDateToUtcMs } from "../utils/tenure";
import { toast } from "sonner";
import { api } from "@/services";
import { cn } from "@/lib/utils";
import { User, type InsuranceHistoryRecord } from "../types/admin.types";
import { detectBankFromSheba } from "@/utils/shebaValidator";
import { formatPersonName } from "@/lib/person-names";
import { isActivePersonnel } from "@/lib/active-personnel";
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
  getBankNameOptions,
  resolveBankNameLabel,
  getInsuranceHistoryYearOptions,
  getInsuranceHistoryMonthsOptions,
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
export function getLocalizedMilitaryStatus(status: string | null | undefined, _isFemale: boolean, locale: string = "fa"): string {
  const isEn = locale === "en";
  const clean = (status || "").trim();
  if (!clean) {
    return "—";
  }
  if (clean === "پایان خدمت" || clean === "کارت پایان خدمت" || clean === "completed") {
    return isEn ? "Completed Military Service" : "کارت پایان خدمت";
  }
  if (clean.includes("دائم") || clean.includes("پزشکی") || clean.includes("کفالت") || clean === "exempt" || clean === "permanent") {
    return isEn ? "Permanent Exemption (Medical / Sponsorship / Special)" : "معافیت دائم (پزشکی / کفالت / موارد خاص)";
  }
  if (clean.includes("تحصیلی") || clean === "educational" || clean === "educational_exempt") {
    return isEn ? "Educational Exemption" : "معافیت تحصیلی";
  }
  if (clean === "در حال خدمت" || clean === "in_service") {
    return isEn ? "In Service" : "در حال خدمت";
  }
  if (clean.includes("مشمول") || clean === "eligible") {
    return isEn ? "Eligible for Service" : "مشمول خدمت نظام وظیفه";
  }
  if (clean.includes("بانوان") || clean.includes("female") || clean === "not_applicable") {
    return isEn ? "Not Applicable (Female)" : "عدم شمول (بانوان)";
  }
  return clean;
}

/**
 * بومی‌سازی وضعیت تأهل و تعداد فرزندان
 */
export function getLocalizedMaritalStatus(status: string | null | undefined, childrenCount: number | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const s = (status || "").toLowerCase().trim();
  if (!s) return "—";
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
  if (!clean) return "—";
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
  if (!clean) return "—";
  if (clean.includes("تمام") || clean.includes("full")) return isEn ? "Full-Time" : "تمام وقت";
  if (clean.includes("پاره") || clean.includes("part")) return isEn ? "Part-Time" : "پاره وقت";
  if (clean.includes("قرارداد") || clean.includes("فصل") || clean.includes("contract")) return isEn ? "Contractual" : "قراردادی";
  if (clean.includes("پروژه") || clean.includes("project")) return isEn ? "Project-Based" : "پروژه‌ای";
  if (clean.includes("آزمایش") || clean.includes("probation")) return isEn ? "Probationary" : "آزمایشی";
  return contract || "—";
}

/**
 * بومی‌سازی نوع بیمه پایه
 */
export function getLocalizedInsuranceType(type: string | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const clean = (type || "").toLowerCase().trim();
  if (!clean) return "—";
  if (clean.includes("تأمین") || clean.includes("تامین") || clean.includes("sso")) {
    return isEn ? "Social Security (SSO)" : "تأمین اجتماعی";
  }
  if (clean.includes("سلامت")) return isEn ? "Salamat Health Insurance" : "بیمه سلامت";
  if (clean.includes("خدمات")) return isEn ? "Health Services" : "خدمات درمانی";
  if (clean.includes("نیرو")) return isEn ? "Armed Forces Insurance" : "نیروهای مسلح";
  return type || "—";
}

/**
 * بومی‌سازی طرح بیمه تکمیلی
 */
export function getLocalizedSupplementaryPlan(plan: string | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const clean = (plan || "").toLowerCase().trim();
  if (!clean) return "—";
  if (clean.includes("طلا") || clean.includes("gold")) return isEn ? "Golden Plan" : "طرح طلایی (Golden)";
  if (clean.includes("نقره") || clean.includes("silver")) return isEn ? "Silver Plan" : "طرح نقره‌ای (Silver)";
  if (clean.includes("برنز") || clean.includes("bronze")) return isEn ? "Bronze Plan" : "طرح برنزی (Bronze)";
  return plan || "—";
}

/**
 * بومی‌سازی شرکت بیمه‌گر تکمیلی
 */
export function getLocalizedSupplementaryProvider(provider: string | null | undefined, locale: string = "fa"): string {
  const isEn = locale === "en";
  const clean = (provider || "").toLowerCase().trim();
  if (!clean) return "—";
  if (clean.includes("sos") || clean.includes("کمک")) return isEn ? "Iran Assistance (SOS)" : "SOS (کمک رسان ایران)";
  if (clean.includes("دانا") || clean.includes("dana")) return isEn ? "Dana Insurance" : "بیمه دانا";
  if (clean.includes("آسیا") || clean.includes("asia")) return isEn ? "Asia Insurance" : "بیمه آسیا";
  if (clean.includes("البرز") || clean.includes("alborz")) return isEn ? "Alborz Insurance" : "بیمه البرز";
  return provider || "—";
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

  // وضعیت جنسیت و نظام وظیفه بدون مقداردهی جعلی پیش‌فرض
  const isFemale = isUserFemale(u);
  const resolvedGender = u.gender || raw.gender || (isFemale ? "خانم" : "");
  const resolvedMilitary = raw.militaryStatus || raw.militaryDuty || "";

  // شماره تماس
  const phoneVal = u.phone || u.mobile || raw.phone || raw.mobile || "";

  // تطبیق دپارتمان با کاتالوگ دپارتمان‌ها (در صورت ثبت‌شدن)
  const rawDeptInput = (u.department || raw.departmentFa || raw.subUnit || "").trim();
  const resolvedDeptDef = rawDeptInput ? resolveOrganizationDepartment(rawDeptInput) : undefined;
  const resolvedDept = resolvedDeptDef ? resolvedDeptDef.nameFa : rawDeptInput;

  // تطبیق نقش سازمانی با کاتالوگ نقش‌ها
  const rawRoleInput = (u.orgPositionId || u.jobTitle || raw.jobPosition || raw.jobPositionEn || "").trim();
  const resolvedRoleDef = rawRoleInput ? resolveOrganizationRole(rawRoleInput, resolvedDept) : undefined;
  const resolvedJobTitle = resolvedRoleDef ? resolvedRoleDef.titleFa : rawRoleInput;

  // مقاطع و رشته تحصیلی با استانداردهای دوزبانه
  const rawDegInput = (u.educationDegree || raw.education || "").trim();
  const resolvedDegree = rawDegInput ? (resolveDegreeLabel(rawDegInput, locale) || rawDegInput) : "";
  const resolvedField = resolveStudyFieldLabel(u.educationField || raw.fieldOfStudy, locale) || u.educationField || raw.fieldOfStudy || "";
  const resolvedUni = resolveUniversityLabel(u.university, locale) || u.university || "";

  // کد پرسنلی و کد بیمه و شبا
  const resolvedEmpId = u.employeeId || (raw.personnelCode ? `ESP-${raw.personnelCode}` : "") || "";
  const resolvedPersonnelCode = raw.personnelCode || u.employeeId || "";
  const resolvedManager = u.manager || raw.directManager || "";

  // وضعیت شغلی و قرارداد (بدون جایگزینی مقدار جعلی در صورت خالی بودن)
  const empStatus = u.employmentStatus || (u.accountStatus === "inactive" ? "قطع همکاری" : "فعال");
  const contract = u.contractType || "";
  const salaryVal = u.salary ?? raw.monthlySalary;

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
    age: u.age,
    gender: resolvedGender,
    maritalStatus: u.maritalStatus || raw.maritalStatusFa || "",
    childrenCount: u.childrenCount ?? raw.dependentsCount ?? 0,
    militaryStatus: resolvedMilitary,

    // سازمانی
    department: resolvedDept,
    jobTitle: resolvedJobTitle,
    employeeId: resolvedEmpId,
    personnelCode: resolvedPersonnelCode,
    manager: resolvedManager,
    directManager: resolvedManager,
    workLocation: u.workLocation || (raw as any).location ? normalizeWorkLocation(u.workLocation || (raw as any).location) : "",
    joinedAt: u.joinedAt || raw.employmentDate || raw.hireDate || u.createdAt || "",
    extensionNumber: u.extensionNumber || raw.extensionNumber || "",

    // قرارداد
    employmentStatus: empStatus,
    accountStatus: u.accountStatus || (empStatus === "قطع همکاری" ? "inactive" : "active"),
    contractType: contract ? normalizeContractType(contract) : "",
    salary: salaryVal,
    hasOvertime: u.hasOvertime ?? false,
    maxOvertimeHours: u.maxOvertimeHours ?? 0,

    // بیمه
    insuranceType: u.insuranceType || "",
    insuranceCode: u.insuranceCode || raw.insuranceNumber || "",
    supplementaryPlan: raw.supplementaryPlan || "",
    supplementaryProvider: raw.supplementaryProvider || "",
    shebaNumber: u.shebaNumber || "",
    bankAccountNumber: u.bankAccountNumber || raw.bankAccount || "",
    bankName: raw.bankName || "",
    insuranceHistory: Array.isArray(raw.insuranceHistory) ? raw.insuranceHistory : [],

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
  const [newInsHistYear, setNewInsHistYear] = useState("1405");
  const [newInsHistMonths, setNewInsHistMonths] = useState("12");
  const [newInsHistNote, setNewInsHistNote] = useState("");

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
  const [userSigState, setUserSigState] = useState<PersonalSignatureState | null>(null);
  const [uploadingUserSig, setUploadingUserSig] = useState(false);
  const sigPngInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    let active = true;
    FormsService.getUserSignatureAdmin(user.id)
      .then((res) => {
        if (active) setUserSigState(res);
      })
      .catch(() => {
        if (active) setUserSigState(null);
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  const handleAdminUploadPngSignature = (file: File | null) => {
    if (!file) return;
    if (file.type !== "image/png" && !file.name.toLowerCase().endsWith(".png")) {
      toast.error(isRtl ? "فقط فایل با فرمت PNG مجاز است." : "Only PNG files are allowed.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error(isRtl ? "حداکثر حجم فایل PNG باید کمتر از ۲ مگابایت باشد." : "Max PNG size is 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      setUploadingUserSig(true);
      try {
        const res = await FormsService.uploadUserSignatureAdmin(user.id, dataUrl);
        setUserSigState(res);
        toast.success(
          isRtl
            ? "فایل امضای PNG با موفقیت برای کاربر بارگذاری و فعال شد."
            : "PNG signature uploaded and activated for user."
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to upload PNG signature");
      } finally {
        setUploadingUserSig(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAdminDeleteSignature = async () => {
    setUploadingUserSig(true);
    try {
      const res = await FormsService.deleteUserSignatureAdmin(user.id);
      setUserSigState(res);
      toast.success(isRtl ? "امضای کاربر حذف شد." : "User signature removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove signature");
    } finally {
      setUploadingUserSig(false);
    }
  };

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
      if (!isActivePersonnel(u)) {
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
      if ((updates as any).bankAccountNumber !== undefined) {
        (updates as any).bankAccount = (updates as any).bankAccountNumber;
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
                    {!user.gender ? "—" : isFemale ? (isRtl ? "خانم (بانوان)" : "Female") : (isRtl ? "آقا" : "Male")}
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
                  <span className="font-semibold text-foreground">
                    {getLocalizedMilitaryStatus((user as any).militaryStatus || (user as any).militaryDuty, isFemale, locale)}
                  </span>
                </div>
                {/* Official PNG Electronic Signature (Admin Upload) */}
                <div className="sm:col-span-2 lg:col-span-4 mt-2 pt-3 border-t border-border/50">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/20 p-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <PenTool className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-foreground">
                            {isRtl ? "امضای الکترونیک رسمی کاربر (PNG)" : "Official User E-Signature (PNG)"}
                          </span>
                          {userSigState?.pending_request && (
                            <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-700 border-amber-500/30">
                              {isRtl ? "درخواست ثبت امضا از پروفایل" : "Requested from Profile"}
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {userSigState?.has_signature
                            ? isRtl
                              ? "امضای PNG فعال است و کاربر در فرم‌ها می‌تواند آن را درج کند."
                              : "Active PNG signature ready for user in forms."
                            : isRtl
                            ? "فقط مدیر می‌تواند فایل PNG امضا را برای کاربر بارگذاری کند."
                            : "Only administrators can upload a PNG signature for this user."}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {userSigState?.has_signature && userSigState.data_url && (
                        <img
                          src={userSigState.data_url}
                          alt="User PNG Signature"
                          className="h-10 max-w-[130px] object-contain rounded border border-border bg-white p-1"
                        />
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={uploadingUserSig}
                        onClick={() => sigPngInputRef.current?.click()}
                      >
                        {uploadingUserSig ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
                        <span>{isRtl ? "بارگذاری PNG امضا" : "Upload PNG"}</span>
                      </Button>
                      {userSigState?.has_signature && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          disabled={uploadingUserSig}
                          onClick={() => void handleAdminDeleteSignature()}
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                        </Button>
                      )}
                      <input
                        ref={sigPngInputRef}
                        type="file"
                        accept="image/png"
                        className="hidden"
                        onChange={(e) => {
                          handleAdminUploadPngSignature(e.target.files?.[0] || null);
                          e.target.value = "";
                        }}
                      />
                    </div>
                  </div>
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
                    value={formData.gender ? (isFormFemale ? "خانم" : "آقا") : ""}
                    onChange={(val) => {
                      const toFemale = val === "خانم" || val === "female";
                      setFormData((p) => ({
                        ...p,
                        gender: val,
                        militaryStatus: toFemale
                          ? "عدم شمول (بانوان)"
                          : ((p as any).militaryStatus === "عدم شمول (بانوان)" ? "" : (p as any).militaryStatus || ""),
                      }));
                    }}
                    allowClear={true}
                    placeholder={isRtl ? "انتخاب جنسیت..." : "Select gender..."}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "کد ملی" : "National ID"}</Label>
                  <Input
                    format="national_code"
                    value={formData.nationalId || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, nationalId: e.target.value }))}
                    dir="ltr"
                    className="h-8.5 text-xs rounded-xl font-sans tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "شماره تماس / موبایل" : "Mobile Phone"}</Label>
                  <Input
                    format="mobile_ir"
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
                    value={formData.maritalStatus || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, maritalStatus: val as any }))}
                    allowClear={true}
                    placeholder={isRtl ? "انتخاب وضعیت..." : "Select status..."}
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
                      options={toComboboxOptions(ESP_MILITARY_STATUSES, isRtl)}
                      value={(formData as any).militaryStatus || ""}
                      onChange={(val) => setFormData((p) => ({ ...p, militaryStatus: val || "", militaryDuty: val || "" } as any))}
                      allowClear={true}
                      size="sm"
                      placeholder={isRtl ? "انتخاب وضعیت..." : "Select status..."}
                      triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                    />
                  )}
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
                  <span className="font-semibold text-foreground font-sans tabular-nums fa-num">{(user as any).extensionNumber || "—"}</span>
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
                    value={formData.department || ""}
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
                    allowClear={true}
                    placeholder={isRtl ? "انتخاب دپارتمان..." : "Select department..."}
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
                    value={formData.workLocation ? normalizeWorkLocation(formData.workLocation) : ""}
                    onChange={(val) => setFormData((p) => ({ ...p, workLocation: val ? normalizeWorkLocation(val) : "" }))}
                    allowClear={true}
                    placeholder={isRtl ? "انتخاب محل خدمت..." : "Select location..."}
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
                    {user.salary ? `${user.salary.toLocaleString()} ${isRtl ? "ریال" : "IRR"}` : "—"}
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
                    value={formData.contractType ? normalizeContractType(formData.contractType) : ""}
                    onChange={(val) => setFormData((p) => ({ ...p, contractType: val ? normalizeContractType(val) : "" }))}
                    allowClear={true}
                    placeholder={isRtl ? "انتخاب نوع قرارداد..." : "Select contract type..."}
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
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "نام بانک" : "Bank Name"}</span>
                  <span className="font-semibold text-foreground">
                    {(user as any).bankName
                      ? resolveBankNameLabel((user as any).bankName, locale)
                      : detectBankFromSheba(user.shebaNumber)
                        ? (isRtl ? detectBankFromSheba(user.shebaNumber)!.nameFa : detectBankFromSheba(user.shebaNumber)!.nameEn)
                        : "—"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "شماره حساب بانکی" : "Bank Account"}</span>
                  <span className="font-semibold text-foreground font-mono tabular-nums fa-num" dir="ltr">
                    {user.bankAccountNumber || (user as any).bankAccount || "—"}
                  </span>
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "شماره شبا بانکی" : "IBAN / Sheba"}</span>
                  <span className="font-semibold text-foreground font-mono tabular-nums fa-num" dir="ltr">{user.shebaNumber || "—"}</span>
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3 pt-2 border-t border-border/30">
                  <span className="text-[10px] text-muted-foreground block">{isRtl ? "سوابق بیمه (بر اساس سال)" : "Insurance History (By Year)"}</span>
                  {Array.isArray((user as any).insuranceHistory) && (user as any).insuranceHistory.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {(user as any).insuranceHistory.map((h: InsuranceHistoryRecord, idx: number) => (
                        <Badge
                          key={h.id || h.year || idx}
                          variant="outline"
                          className="fa-num text-[11px] font-semibold border-primary/30 text-primary bg-primary/5"
                        >
                          {isRtl ? `سال ${h.year}` : h.year}
                          {h.months ? (isRtl ? ` (${h.months} ماه)` : ` (${h.months}m)`) : ""}
                          {h.note ? ` · ${h.note}` : ""}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="font-semibold text-foreground">—</span>
                  )}
                </div>
              </div>
            ) : (
              /* Edit Mode with Comboboxes */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "بیمه پایه" : "Basic Insurance"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_BASIC_INSURANCES, isRtl)}
                    value={formData.insuranceType || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, insuranceType: val as any }))}
                    allowClear={true}
                    placeholder={isRtl ? "انتخاب بیمه پایه..." : "Select basic insurance..."}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "شماره بیمه" : "Insurance Code"}</Label>
                  <Input
                    inputMode="numeric"
                    dir="ltr"
                    value={formData.insuranceCode || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, insuranceCode: e.target.value }))}
                    className="h-8.5 text-xs rounded-xl font-mono tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "طرح بیمه تکمیلی" : "Supplementary Plan"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_SUPPLEMENTARY_PLANS, isRtl)}
                    value={(formData as any).supplementaryPlan || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, supplementaryPlan: val } as any))}
                    allowClear={true}
                    placeholder={isRtl ? "انتخاب طرح تکمیلی..." : "Select plan..."}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "بیمه‌گر تکمیلی" : "Provider"}</Label>
                  <Combobox
                    options={toComboboxOptions(ESP_SUPPLEMENTARY_PROVIDERS, isRtl)}
                    value={(formData as any).supplementaryProvider || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, supplementaryProvider: val } as any))}
                    allowClear={true}
                    placeholder={isRtl ? "انتخاب بیمه‌گر..." : "Select provider..."}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "نام بانک" : "Bank Name"}</Label>
                  <Combobox
                    options={getBankNameOptions(locale)}
                    value={(formData as any).bankName || ""}
                    onChange={(val) => setFormData((p) => ({ ...p, bankName: val } as any))}
                    allowClear={true}
                    placeholder={isRtl ? "انتخاب نام بانک..." : "Select bank..."}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "شماره حساب بانکی" : "Bank Account Number"}</Label>
                  <Input
                    format="bank_account"
                    inputMode="numeric"
                    dir="ltr"
                    value={(formData as any).bankAccountNumber || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, bankAccountNumber: e.target.value, bankAccount: e.target.value } as any))}
                    placeholder="883-888-3502687-1"
                    className="h-8.5 text-xs rounded-xl font-mono tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <Label className="text-xs">{isRtl ? "شماره شبا (IBAN)" : "Sheba Number"}</Label>
                  <Input
                    format="iban"
                    inputMode="numeric"
                    value={formData.shebaNumber || ""}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      const detected = detectBankFromSheba(val);
                      setFormData((p) => ({
                        ...p,
                        shebaNumber: val,
                        ...(!(p as any).bankName && detected ? { bankName: detected.nameFa } : {}),
                      } as any));
                    }}
                    dir="ltr"
                    className="h-8.5 text-xs rounded-xl font-mono tabular-nums fa-num"
                  />
                </div>
                <div className="space-y-2.5 sm:col-span-2 lg:col-span-3 pt-2 border-t border-border/30">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs font-bold flex items-center gap-1.5">
                      <Clock className="size-3.5 text-primary" />
                      <span>{isRtl ? "سوابق بیمه (بر اساس سال)" : "Insurance History (By Year)"}</span>
                    </Label>
                    <Badge variant="outline" className="fa-num text-[10px]">
                      {Array.isArray((formData as any).insuranceHistory) ? (formData as any).insuranceHistory.length : 0} {isRtl ? "سال" : "years"}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                    <Combobox
                      options={getInsuranceHistoryYearOptions(locale)}
                      value={newInsHistYear}
                      onChange={(val) => setNewInsHistYear(val)}
                      placeholder={isRtl ? "انتخاب سال..." : "Select year..."}
                      size="sm"
                      triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                    />
                    <Combobox
                      options={getInsuranceHistoryMonthsOptions(locale)}
                      value={newInsHistMonths}
                      onChange={(val) => setNewInsHistMonths(val)}
                      size="sm"
                      triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs"
                    />
                    <Input
                      value={newInsHistNote}
                      onChange={(e) => setNewInsHistNote(e.target.value)}
                      placeholder={isRtl ? "توضیحات / بیمه‌گر..." : "Insurer / note..."}
                      className="h-8.5 text-xs rounded-xl"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const yr = (newInsHistYear || "").trim();
                        if (!yr) return;
                        const curList: InsuranceHistoryRecord[] = Array.isArray((formData as any).insuranceHistory)
                          ? (formData as any).insuranceHistory
                          : [];
                        if (curList.some((h) => String(h.year).trim() === yr)) {
                          toast.error(isRtl ? "این سال قبلاً ثبت شده است." : "This year already exists.");
                          return;
                        }
                        const updated = [
                          ...curList,
                          {
                            id: `ins_yr_${Date.now()}`,
                            year: yr,
                            months: Number(newInsHistMonths || 12),
                            note: newInsHistNote.trim() || undefined,
                          },
                        ].sort((a, b) => String(b.year).localeCompare(String(a.year)));
                        setFormData((p) => ({ ...p, insuranceHistory: updated } as any));
                        setNewInsHistNote("");
                      }}
                      className="h-8.5 rounded-xl text-xs gap-1"
                    >
                      <Plus className="size-3.5" />
                      <span>{isRtl ? "افزودن سال" : "Add Year"}</span>
                    </Button>
                  </div>
                  {Array.isArray((formData as any).insuranceHistory) && (formData as any).insuranceHistory.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {(formData as any).insuranceHistory.map((rec: InsuranceHistoryRecord) => (
                        <div
                          key={rec.id || rec.year}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-muted/50 border border-border/60 text-xs"
                        >
                          <span className="font-bold text-primary fa-num">{isRtl ? `سال ${rec.year}` : rec.year}</span>
                          <span className="text-muted-foreground fa-num">({isRtl ? `${rec.months ?? 12} ماه` : `${rec.months ?? 12}m`})</span>
                          {rec.note && <span className="text-muted-foreground">· {rec.note}</span>}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              const updated = ((formData as any).insuranceHistory || []).filter(
                                (item: InsuranceHistoryRecord) => (item.id && rec.id ? item.id !== rec.id : item.year !== rec.year)
                              );
                              setFormData((p) => ({ ...p, insuranceHistory: updated } as any));
                            }}
                            className="size-4 rounded text-muted-foreground hover:text-destructive"
                          >
                            <X className="size-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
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
