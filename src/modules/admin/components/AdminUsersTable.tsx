"use client";

import React, { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { User, PendingRequest } from "../types/admin.types";
import type { UserUploadedDocument } from "@/types/auth";
import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  Search, X, Eye, EyeOff, Copy, LayoutDashboard, Plus,
  FileCheck, CheckCheck, XCircle, ZoomIn, ZoomOut, RotateCw, FileText, CheckCircle2,
  TableProperties, Mail, Phone, 
  FolderKanban, Award, Filter,
  ArrowUp, ArrowDown, ArrowUpDown, Check, RotateCcw, ChevronDown,
  AlertCircle, KeyRound, Edit2, ShieldCheck, UserCheck, UserCog, UserX, UserPlus,
  Building, Calendar, Users,
  Building2, Briefcase, DollarSign, Clock, MapPin, Factory, Laptop, Hash,
  Heart, Shield, Layers, Trash2, Lock, Sparkles, Loader2, Send,
  Download, Upload, FileSpreadsheet, FileJson, LogOut, ShieldAlert, Activity, MoreVertical
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useConfirm } from "@/hooks/use-confirm";
import type { UserRole } from "@/types/auth";
import { cn } from "@/lib/utils";
import { formatPersonName, formatRoleName, formatJobTitle, formatWorkLocation, normalizeWorkLocationKey, type WorkLocationCategory } from "@/lib/person-names";
import { getRoleRingClass } from "@/lib/role-avatar";
import { toast } from "sonner";
import { api } from "@/services";
import { NAVIGATION } from "@/config/navigation";
import { getCompanyFromEmail } from "../utils/company";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { getLocalizedDocumentTitle } from "@/modules/profile/utils/document-helpers";
import { addUserNotification } from "@/modules/dashboard/services/dashboard.service";
import {
  ORGANIZATION_DEPARTMENTS,
  getOrganizationDepartmentOptions,
  getOrganizationRoleOptions,
  resolveOrganizationDepartment,
  resolveOrganizationRole,
  getOrganizationRoleByIdOrCode,
  getOrganizationRoleCode,
} from "@/config/organization";
import { useOrganizationStructure } from "@/lib/hooks/use-organization";
import { exportPersonnelToExcel, exportPersonnelToJson } from "../utils/personnel-excel";
import {
  ESP_LOCATIONS,
  ESP_CONTRACT_TYPES,
  normalizeWorkLocation,
  normalizeContractType,
  toComboboxOptions,
} from "../data/esp-master-lists";
import { AdminPersonnelImportModal } from "./AdminPersonnelImportModal";
import { AdminQuickUserModal } from "./AdminQuickUserModal";
import { AdminUserDossierPanel, isUserFemale } from "./AdminUserDossierPanel";

interface AdminUsersTableProps {
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  selectedUser: User | null;
  setSelectedUser: React.Dispatch<React.SetStateAction<User | null>>;
  setUserToEdit?: (u: User | null) => void;
  setActiveTab: (tab: any) => void;
  onRefresh?: () => Promise<void> | void;
}

interface ColumnFilterState {
  // Column 1: User
  userRoles: string[];
  userNameQuery: string;
  alphabetLetter: string;

  // Column 2: Department
  departments: string[];

  // Column: Company
  companies: string[];

  // Column 3: Contact (تلفن و ایمیل سازمانی)
  emailFilter: "all" | "with_email" | "without_email";
  hasEmailOnly: boolean;
  hasPhoneOnly: boolean;
  phoneFilter: "all" | "with_phone" | "without_phone";

  // Column: Extension (EXT)
  extFilter: "all" | "with_ext" | "without_ext";

  // Column: Organizational Position (سمت سازمانی)
  positionFilter: "all" | "with_pos" | "without_pos";

  // Column 4: Projects
  projectRanges: string[];

  // Column 6: Tenure (Days)
  tenureRanges: string[];

  // Column 7: Salary
  salaryRanges: string[];

  // Column 8: Working Format Focus
  workingFormats: string[];

  // Column: Work Location
  workLocations: string[];

  // Column: Contract Type
  contractTypes: string[];

  // Column 9: Status
  statuses: string[];
}

const initialFilters: ColumnFilterState = {
  userRoles: [],
  userNameQuery: "",
  alphabetLetter: "",
  departments: [],
  companies: [],
  emailFilter: "all",
  hasEmailOnly: false,
  hasPhoneOnly: false,
  phoneFilter: "all",
  extFilter: "all",
  positionFilter: "all",
  projectRanges: [],
  tenureRanges: [],
  salaryRanges: [],
  workingFormats: [],
  workLocations: [],
  contractTypes: [],
  statuses: ["active"]
};

const AVATAR_PALETTE = ['#0284c7', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#14b8a6', '#6366f1'];
function getUserAvatarColor(user: User): string {
  if (user.avatarColor && user.avatarColor.startsWith('#')) return user.avatarColor;
  let hash = 0;
  for (let i = 0; i < user.id.length; i++) hash = user.id.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

function matchesUserSearch(user: User, rawQuery: string): boolean {
  if (!rawQuery.trim()) return true;
  const q = rawQuery.toLowerCase().trim();
  const cleanQ = q.replace(/[\u200c\s]/g, "");

  const candidates = [
    user.name,
    user.fullName,
    user.fullNameFa,
    user.firstName,
    user.lastName,
    user.firstNameFa,
    user.lastNameFa,
    user.id,
    user.email,
    user.phone,
    user.mobile,
    user.employeeId,
    user.personnelCode,
    user.nationalId,
  ].filter(Boolean) as string[];

  return candidates.some((c) => {
    const cl = c.toLowerCase();
    if (cl.includes(q)) return true;
    const cleanC = cl.replace(/[\u200c\s]/g, "");
    return cleanC.includes(cleanQ);
  });
}

const PERSIAN_ALPHABET = [
  "آ", "ا", "ب", "پ", "ت", "ث", "ج", "چ", "ح", "خ", "د", "ذ", "ر", "ز", "ژ",
  "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ک", "گ", "ل", "م", "ن", "و", "ه", "ی"
];

const ENGLISH_ALPHABET = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M",
  "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"
];

function matchesAlphabetLetter(user: User, letter: string, isRtl: boolean): boolean {
  if (!letter) return true;
  const nameFa = (user.fullNameFa || user.name || "").trim();
  const nameEn = (user.fullName || user.name || "").trim();
  const firstFa = (user.firstNameFa || "").trim();
  const lastFa = (user.lastNameFa || "").trim();
  const firstEn = (user.firstName || "").trim();
  const lastEn = (user.lastName || "").trim();

  const candidates = isRtl
    ? [nameFa, firstFa, lastFa]
    : [nameEn, firstEn, lastEn];

  return candidates.some((c) => {
    if (!c) return false;
    const clean = c.replace(/^(مهندس|دکتر|آقای|خانم|جناب|استاد)\s+/i, "").trim();
    if (letter === "آ" || letter === "ا") {
      return clean.startsWith("ا") || clean.startsWith("آ") || clean.startsWith("إ") || clean.startsWith("أ");
    }
    return clean.toLowerCase().startsWith(letter.toLowerCase());
  });
}

function formatLastSeen(isoDate?: string, isRtl = false): string {
  if (!isoDate) return isRtl ? "نامشخص" : "Unknown";
  try {
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return isRtl ? "همین الان" : "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return isRtl ? `${diffMin} دقیقه پیش` : `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return isRtl ? `${diffHours} ساعت پیش` : `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return isRtl ? `${diffDays} روز پیش` : `${diffDays}d ago`;
  } catch {
    return isRtl ? "نامشخص" : "Unknown";
  }
}

function formatOnlineDuration(isoDate?: string, isRtl = false): string {
  if (!isoDate) return isRtl ? "همین الان" : "Just now";
  try {
    const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return isRtl ? "همین الان" : "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return isRtl ? `${diffMin} دقیقه` : `${diffMin}m`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) {
      const remMin = diffMin % 60;
      if (remMin > 0) {
        return isRtl ? `${diffHours} ساعت و ${remMin} دقیقه` : `${diffHours}h ${remMin}m`;
      }
      return isRtl ? `${diffHours} ساعت` : `${diffHours}h`;
    }
    const diffDays = Math.floor(diffHours / 24);
    return isRtl ? `${diffDays} روز` : `${diffDays}d`;
  } catch {
    return isRtl ? "همین الان" : "Just now";
  }
}

export function getLocalizedDepartmentName(deptRaw?: string, locale: string = "fa"): string {
  if (!deptRaw || !deptRaw.trim()) {
    return locale === "en" ? "Unassigned" : "ثبت نشده";
  }
  const clean = deptRaw.trim().toLowerCase();
  const found = ORGANIZATION_DEPARTMENTS.find(
    (d) =>
      d.id.toLowerCase() === clean ||
      d.nameFa.toLowerCase() === clean ||
      d.nameEn.toLowerCase() === clean ||
      d.code.toLowerCase() === clean ||
      clean.includes(d.nameFa.toLowerCase()) ||
      d.nameFa.toLowerCase().includes(clean) ||
      clean.includes(d.id.toLowerCase())
  );
  if (found) {
    return locale === "en" ? found.nameEn : found.nameFa;
  }
  return deptRaw;
}

export function getLocalizedJobTitle(
  titleRaw?: string,
  deptRaw?: string,
  locale: string = "fa",
  orgPositionId?: string
): string {
  const isEn = locale === "en";
  if (orgPositionId && orgPositionId.trim()) {
    const byId = getOrganizationRoleByIdOrCode(orgPositionId);
    if (byId) {
      return isEn ? byId.titleEn : byId.titleFa;
    }
  }
  if (!titleRaw || !titleRaw.trim()) {
    return isEn ? "No Position" : "بدون سمت";
  }
  const clean = titleRaw.trim();

  // If already pure Latin/English and locale is en, return directly
  if (isEn && !/[\u0600-\u06FF]/.test(clean)) {
    return clean;
  }

  // Organization catalog lookup (strict, never falls back to department manager)
  const roleDef = resolveOrganizationRole(clean, deptRaw);
  if (roleDef) {
    return isEn ? roleDef.titleEn : roleDef.titleFa;
  }

  return isEn ? "No Position" : "بدون سمت";
}

/**
 * بررسی اینکه آیا ایمیل ثبت‌شده کاربر خالی، ناقص یا ساختگی (مانند u227 یا u227@euroslotpars.com) است
 */
export function isPlaceholderOrMissingEmail(email?: string | null): boolean {
  if (!email || !email.trim()) return true;
  const clean = email.trim().toLowerCase();
  if (clean === "-" || clean === "--" || clean === "none" || clean === "no-email" || clean === "null") return true;
  const username = clean.split("@")[0].trim();
  // Match u followed by digits (e.g. u227, u123, u99)
  if (/^u\d+$/i.test(username)) return true;
  return false;
}

/**
 * نمایش متن ایمیل سازمانی - در صورت ساختگی یا خالی بودن، عنوان دوزبانه بدون ایمیل درج می‌شود
 */
export function formatCorporateEmailDisplay(email?: string | null, isRtl = false): {
  isPlaceholder: boolean;
  displayText: string;
} {
  if (isPlaceholderOrMissingEmail(email)) {
    return {
      isPlaceholder: true,
      displayText: isRtl ? "بدون ایمیل سازمانی" : "No Corporate Email",
    };
  }
  return {
    isPlaceholder: false,
    displayText: email!.trim(),
  };
}

/**
 * ساختار نمایش شماره تلفن برای همه یکسان و به صورت سه رقم سه رقم چهار رقم با فاصله (مثلاً 937 589 5148)
 * همراه با چپ‌چین بودن قطعی (LTR) جهت جلوگیری از به‌هم‌ریختگی در صفحات فارسی و انگلیسی
 */
export function formatPhoneNumber(raw?: string | null): string {
  if (!raw || !raw.trim()) return "-";
  const clean = raw.trim();
  const lower = clean.toLowerCase();
  if (lower === "contact" || clean === "--" || clean === "-" || lower === "none" || lower === "null") {
    return "-";
  }

  // Convert Persian and Arabic numbers to English digits
  const englishDigits = clean
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[^\d]/g, "");

  if (!englishDigits) return "-";

  let digits = englishDigits;
  // If starts with country code 98 and length 12: 989123456789 -> 09123456789
  if (digits.startsWith("98") && digits.length === 12) {
    digits = "0" + digits.slice(2);
  }
  // If 10 digits starting with 9 (missing leading zero): 9123456789 -> 09123456789
  if (digits.length === 10 && digits.startsWith("9")) {
    digits = "0" + digits;
  }

  // Format standard 11-digit Iranian mobile number: 09xx xxx xxxx (e.g. 0912 338 8454)
  if (digits.length === 11 && digits.startsWith("09")) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 11)}`;
  }

  // If 11 digits landline with zero (e.g. 021 8888 1234):
  if (digits.length === 11 && digits.startsWith("0")) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7, 11)}`;
  }

  // If 8 digits (standard Tehran landline without prefix: e.g. 8888 1234):
  if (digits.length === 8) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)}`;
  }

  return clean;
}

export function getLocalizedDirectManagerName(
  rawManager: string | undefined | null,
  allUsers: User[] = [],
  locale: string = "fa"
): string {
  if (!rawManager || !rawManager.trim()) {
    return "-";
  }

  const isEn = locale === "en";

  // If contains delimiter like '|' or '/'
  if (rawManager.includes("|")) {
    return rawManager
      .split("|")
      .map((part) => getLocalizedDirectManagerName(part.trim(), allUsers, locale))
      .filter((p) => p && p !== "-")
      .join(" | ");
  }

  // 1. Strip personnel IDs/codes like "(ESP-001)", "(144)", "(3)", "ESP-002", "#123", leading/trailing numbers
  let cleaned = rawManager
    .replace(/\s*\(\s*(?:ESP-?)?\d+\s*\)/gi, "")
    .replace(/\s*\[\s*(?:ESP-?)?\d+\s*\]/gi, "")
    .replace(/^(?:ESP-?)?\d+[\s\-_:]+/i, "")
    .replace(/[\s\-_:]+(?:ESP-?)?\d+$/i, "")
    .replace(/\b(?:ESP-?)?\d+\b/gi, "")
    .trim();

  if (!cleaned) return "-";

  const norm = cleaned.toLowerCase().replace(/[\u200c\s]/g, "");

  // 2. If rawManager references a corporate role title (e.g. "مدیر عامل", "مدیر مهندسی"),
  // resolve the actual active person holding that role first for 100% consistent display!
  const findHolderByRoleKeyword = (kwList: string[]): User | undefined => {
    return allUsers.find((u) => {
      if (u.status === "inactive") return false;
      const titles: string[] = [];
      if (u.jobTitle) titles.push(u.jobTitle);
      if (u.jobPosition) titles.push(u.jobPosition);
      if (Array.isArray(u.extraPositions)) {
        for (const ep of u.extraPositions) {
          if (ep?.position) titles.push(ep.position);
        }
      }
      return titles.some((t) => {
        const tn = t.toLowerCase().replace(/[\u200c\s]/g, "");
        return kwList.some((kw) => tn === kw || tn.includes(kw));
      });
    });
  };

  if (norm.includes("مدیرعامل") || norm === "ceo" || norm === "managingdirector") {
    const ceoUser = findHolderByRoleKeyword(["مدیرعامل", "ceo"]);
    if (ceoUser) {
      return formatPersonName(
        isEn ? ceoUser.fullName || ceoUser.name : ceoUser.fullNameFa || ceoUser.name,
        locale
      );
    }
    return isEn ? "CEO" : "مدیرعامل";
  }
  if (norm.includes("هیئتمدیره") || norm === "board" || norm === "boardofdirectors") {
    return isEn ? "Board of Directors" : "هیئت مدیره";
  }
  if (norm.includes("مدیردپارتمان") || norm === "departmentmanager") {
    return isEn ? "Department Manager" : "مدیر دپارتمان";
  }

  // Try resolving any other role title (e.g. "مدیر مهندسی", "مدیر کارخانه", "سرپرست ...") to its active holder
  const roleHolder = findHolderByRoleKeyword([norm]);
  if (roleHolder) {
    return formatPersonName(
      isEn ? roleHolder.fullName || roleHolder.name : roleHolder.fullNameFa || roleHolder.name,
      locale
    );
  }

  // 3. Match against allUsers
  const matchedUser = allUsers.find((u) => {
    const uFa = (u.fullNameFa || u.name || "").toLowerCase().replace(/[\u200c\s]/g, "");
    const uEn = (
      u.fullName ||
      `${u.firstName || ""} ${u.lastName || ""}`.trim() ||
      u.name ||
      ""
    )
      .toLowerCase()
      .replace(/[\u200c\s]/g, "");
    const uId = (u.id || "").toLowerCase();
    const uEmp = (u.employeeId || (u as any).personnelCode || "").toLowerCase().trim();

    return (
      (uFa && (uFa === norm || norm.includes(uFa) || uFa.includes(norm))) ||
      (uEn && (uEn === norm || norm.includes(uEn) || uEn.includes(norm))) ||
      (uId && (uId === norm || norm.includes(uId))) ||
      (uEmp && (uEmp === norm || norm.includes(uEmp)))
    );
  });

  if (matchedUser) {
    if (isEn) {
      const enName =
        matchedUser.fullName ||
        `${matchedUser.firstName || ""} ${matchedUser.lastName || ""}`.trim() ||
        matchedUser.name;
      if (/[a-zA-Z]/.test(enName)) {
        return enName.replace(/\s*\(\s*(?:ESP-?)?\d+\s*\)/gi, "").replace(/\b(?:ESP-?)?\d+\b/gi, "").trim();
      }
    } else {
      const faName = matchedUser.fullNameFa || matchedUser.name;
      if (faName && /[\u0600-\u06FF]/.test(faName)) {
        return faName.replace(/\s*\(\s*(?:ESP-?)?\d+\s*\)/gi, "").replace(/\b(?:ESP-?)?\d+\b/gi, "").trim();
      }
    }
  }

  // 4. If locale is en and already in English, return cleaned
  if (isEn && /[a-zA-Z]/.test(cleaned)) {
    return cleaned;
  }

  return cleaned;
}

export function formatDirectManagerEnglishName(
  rawManager: string | undefined | null,
  allUsers: User[] = [],
  locale: string = "en"
): string {
  return getLocalizedDirectManagerName(rawManager, allUsers, locale);
}

export type SimplifiedWorkLocation = "factory" | "office";

export function getSimplifiedLocationKey(loc: string | null | undefined): SimplifiedWorkLocation {
  if (!loc || !loc.trim()) return "office";
  const norm = loc.trim().toLowerCase().replace(/[\u200c\s_-]/g, "");
  if (
    norm.includes("کارخانه") ||
    norm.includes("نانو") ||
    norm.includes("پرند") ||
    norm.includes("صفادشت") ||
    norm.includes("factory") ||
    norm.includes("plant")
  ) {
    return "factory";
  }
  return "office";
}

export function formatSimplifiedLocation(loc: string | null | undefined, locale: string = "fa"): string {
  const key = getSimplifiedLocationKey(loc);
  const isEn = locale === "en";
  if (key === "factory") return isEn ? "Factory" : "کارخانه";
  return isEn ? "Office" : "دفتر";
}

export type ContractTypeCategory = "full_time" | "part_time" | "contractual" | "project" | "probation";

export function normalizeContractTypeKey(contract: string | null | undefined): ContractTypeCategory {
  if (!contract || !contract.trim()) return "full_time";
  const clean = contract.toLowerCase().trim();
  if (clean.includes("تمام") || clean.includes("full")) return "full_time";
  if (clean.includes("پاره") || clean.includes("part")) return "part_time";
  if (clean.includes("قرارداد") || clean.includes("فصل") || clean.includes("contract")) return "contractual";
  if (clean.includes("پروژه") || clean.includes("project")) return "project";
  if (clean.includes("آزمایش") || clean.includes("probation")) return "probation";
  return "full_time";
}

export const CONTRACT_TYPE_OPTIONS: {
  key: ContractTypeCategory;
  labelFa: string;
  labelEn: string;
  badgeClass: string;
}[] = [
  {
    key: "full_time",
    labelFa: "تمام وقت",
    labelEn: "Full-Time",
    badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  },
  {
    key: "part_time",
    labelFa: "پاره وقت",
    labelEn: "Part-Time",
    badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
  },
  {
    key: "contractual",
    labelFa: "قراردادی",
    labelEn: "Contractual",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
  },
  {
    key: "project",
    labelFa: "پروژه‌ای",
    labelEn: "Project-Based",
    badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25",
  },
  {
    key: "probation",
    labelFa: "آزمایشی",
    labelEn: "Probationary",
    badgeClass: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
  },
];

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

interface TableAccordionPanelProps {
  activeType: string;
  isRtl: boolean;
  children: React.ReactNode;
}

function TableAccordionPanel({ activeType, isRtl, children }: TableAccordionPanelProps) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number | undefined>(undefined);

  useIsomorphicLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = el.offsetHeight;
      if (h > 0) {
        setHeight((prev) => (prev === h ? prev : h));
      }
    };

    updateHeight();

    const ro = new ResizeObserver(() => {
      updateHeight();
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, [activeType]);

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: height ?? "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{
        height: { duration: 0.35, ease: [0.16, 1, 0.3, 1] },
        opacity: { duration: 0.22, ease: "easeOut" }
      }}
      dir={isRtl ? "rtl" : "ltr"}
      className={cn(
        "w-full bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-md border-x border-b border-border/50 rounded-t-none overflow-hidden",
        isRtl ? "rounded-br-none rounded-bl-2xl" : "rounded-bl-none rounded-br-2xl",
        "shadow-[inset_0_4px_8px_-3px_rgba(15,23,42,0.08)] dark:shadow-[inset_0_4px_8px_-3px_rgba(0,0,0,0.4)]"
      )}
    >
      <div ref={contentRef} className="p-4 sm:p-5">
        <div className="w-full max-w-5xl mx-auto">
          <motion.div
            key={activeType}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

export const ORDERED_ROLES: {
  value: UserRole;
  labelEn: string;
  labelFa: string;
  descEn: string;
  descFa: string;
  badgeClass: string;
  iconBg: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  {
    value: "superadmin",
    labelEn: "Super Admin",
    labelFa: "Super Admin (مدیر ارشد)",
    descEn: "Full root access to entire system and role configurations",
    descFa: "دسترسی نامحدود و کامل به تمام بخش‌ها، تنظیمات رول‌ها و سیستم",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35 font-bold",
    iconBg: "bg-rose-600",
    icon: ShieldCheck,
  },
  {
    value: "admin",
    labelEn: "System Admin",
    labelFa: "System Admin (مدیر سیستم)",
    descEn: "Technical administrator, manages personnel, requests and module access",
    descFa: "مدیریت فنی، نظارت بر پرسنل، درخواست‌ها و تخصیص ماژول‌ها",
    badgeClass: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35 font-bold",
    iconBg: "bg-amber-600",
    icon: Shield,
  },
  {
    value: "office_admin",
    labelEn: "Office Admin",
    labelFa: "Office Admin (مدیر اداری)",
    descEn: "Administrative management, personnel affairs, and employee records",
    descFa: "مدیریت اداری، کارگزینی، ثبت قراردادها و امور پرسنلی",
    badgeClass: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25",
    iconBg: "bg-teal-600",
    icon: Building2,
  },
  {
    value: "manager",
    labelEn: "Department Manager",
    labelFa: "Department Manager (مدیر دپارتمان)",
    descEn: "Departmental oversight, request approvals, and team management",
    descFa: "تأیید درخواست‌های دپارتمان و نظارت بر پرسنل زیرمجموعه",
    badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25",
    iconBg: "bg-purple-600",
    icon: Users,
  },
  {
    value: "engineer",
    labelEn: "Engineer",
    labelFa: "Engineer (مهندس)",
    descEn: "Specialized engineering tools, assigned projects, and technical workflows",
    descFa: "دسترسی تخصصی به ماژول‌های فنی، پروژه‌ها و کارتابل مهندسی",
    badgeClass: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
    iconBg: "bg-sky-600",
    icon: Briefcase,
  },
  {
    value: "staff",
    labelEn: "Staff",
    labelFa: "Staff (پرسنل / کارمند)",
    descEn: "Operational staff access to assigned daily tasks and documents",
    descFa: "دسترسی به وظایف اداری، کارتابل روزمره و مستندات",
    badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    iconBg: "bg-emerald-600",
    icon: Building,
  },
  {
    value: "customer",
    labelEn: "Client",
    labelFa: "Client (مشتری / کارفرما)",
    descEn: "External client portal to view project milestones and communication",
    descFa: "مشاهده وضعیت پروژه‌ها، تحویل سفارش‌ها و مکاتبات",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    iconBg: "bg-amber-500",
    icon: UserCheck,
  },
  {
    value: "user",
    labelEn: "standard user",
    labelFa: "standard user (کاربر استاندارد)",
    descEn: "Default role with basic access and public modules (Knowledge & Media)",
    descFa: "نقش پیش‌فرض سیستم با دسترسی پایه و باز بودن خودکار ماژول‌های دانش و رسانه",
    badgeClass: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
    iconBg: "bg-slate-600",
    icon: KeyRound,
  },
];

export function AdminUsersTable({
  users,
  setUsers,
  selectedUser,
  setSelectedUser,
  setUserToEdit,
  setActiveTab,
  onRefresh,
}: AdminUsersTableProps) {
  const { user: currentUser, updateUser: updateUserStore } = useAuth();
  const t = useTranslations("Admin");

  const getRoleLabel = (role?: string) => {
    switch (role) {
      case "superadmin": return t("roleSuperadmin");
      case "dept_admin": return t("roleDeptAdmin");
      case "office_admin": return t("roleOfficeAdmin");
      case "admin": return t("roleAdmin");
      case "manager": return t("roleManager");
      case "engineer": return t("roleEngineer");
      case "staff": return t("roleStaff");
      case "customer": return t("roleCustomer");
      case "user": return t("roleUser");
      default: return role || t("roleUser");
    }
  };
  const tMenu = useTranslations("Menu");
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();

  const operatorName = formatPersonName(currentUser?.fullName || currentUser?.fullNameFa || currentUser?.name || "سعید جلیلی فرد", locale);
  const operatorRoleLabel = currentUser?.role === "superadmin"
    ? (isRtl ? "سوپر ادمین" : "Super Admin")
    : currentUser?.role === "dept_admin"
    ? (isRtl ? "ادمین دپارتمان" : "Dept Admin")
    : currentUser?.role === "office_admin"
    ? (isRtl ? "ادمین اداری" : "Office Admin")
    : (isRtl ? "ادمین سیستم" : "Admin");

  // Global search input
  const [globalSearch, setGlobalSearch] = useState("");

  // Column-specific filters
  const [colFilters, setColFilters] = useState<ColumnFilterState>(initialFilters);

  // Sorting (حالت دیفالت: مرتب‌سازی صعودی بر اساس شماره پرسنلی)
  const [sortState, setSortState] = useState<{ field: string; direction: 'asc' | 'desc' }>({
    field: "personnelCode",
    direction: "asc"
  });

  // Salary visibility toggle
  const [showSalaries, setShowSalaries] = useState(false);

  const { confirm } = useConfirm();
  const { departments: liveDepartments } = useOrganizationStructure();
  const [selectedRoleForUser, setSelectedRoleForUser] = useState<UserRole>('user');
  const [isSavingRole, setIsSavingRole] = useState(false);

  // Quick Organizational Position Assignment Modal
  const [posModalUser, setPosModalUser] = useState<User | null>(null);
  const [posDept, setPosDept] = useState<string>("");
  const [posRole, setPosRole] = useState<string>("");
  const [isSavingPos, setIsSavingPos] = useState(false);

  const openQuickPositionModal = (u: User) => {
    setPosModalUser(u);
    const curDept = (u.department || "").trim();
    setPosDept(curDept);
    setPosRole((u.jobTitle || u.jobPosition || "").trim());
  };

  const handleSaveQuickPosition = async (clearPosition: boolean = false) => {
    if (!posModalUser) return;
    setIsSavingPos(true);
    try {
      const deptObj = posDept
        ? resolveOrganizationDepartment(posDept, liveDepartments)
        : null;
      const finalDept = clearPosition ? "" : deptObj?.nameFa || posDept.trim();
      const finalPos = clearPosition ? "" : posRole.trim();

      // Auto-resolve direct manager name from role hierarchy when assigning
      let autoManager = posModalUser.directManager || posModalUser.manager || "";
      const roleDef = clearPosition ? undefined : resolveOrganizationRole(finalPos, finalDept, liveDepartments);
      if (clearPosition) {
        autoManager = "";
      } else if (deptObj) {
        const noManagerDepts = new Set(["shareholders", "executive_board"]);
        if (noManagerDepts.has(deptObj.id) || roleDef?.id === "ceo") {
          autoManager = "";
        } else {
          const allRoles = liveDepartments.flatMap((d) => d.roles || []);
          const parentRole = roleDef?.parentRoleId
            ? allRoles.find((r) => r.id === roleDef.parentRoleId)
            : deptObj.roles?.find((r) => r.id !== roleDef?.id && (r.level === "management" || r.level === "executive"));
          const parentTitle = parentRole?.titleFa || "مدیر عامل";
          const parentHolder = users.find((u) => {
            if (parentRole && u.orgPositionId === parentRole.id) return true;
            const t1 = (u.jobTitle || u.jobPosition || "").trim();
            const hasExtra = (u.extraPositions || []).some((ep) => (parentRole && ep.roleId === parentRole.id) || ep.position?.trim() === parentTitle);
            return t1 === parentTitle || hasExtra;
          });
          autoManager = parentHolder
            ? formatPersonName(parentHolder.fullNameFa || parentHolder.name, locale)
            : parentTitle;
        }
      }

      const updates = {
        department: finalDept,
        jobTitle: finalPos,
        jobPosition: finalPos,
        orgPositionId: clearPosition ? "" : (roleDef?.id || ""),
        orgPositionCode: clearPosition ? "" : (roleDef ? getOrganizationRoleCode(roleDef, liveDepartments) : ""),
        manager: autoManager,
        directManager: autoManager,
        ...(clearPosition ? { extraPositions: [] } : {}),
      };

      await api.admin.updateUser(posModalUser.id, updates);
      setUsers((prev) =>
        prev.map((u) => (u.id === posModalUser.id ? { ...u, ...updates } : u))
      );
      toast.success(
        isRtl
          ? clearPosition
            ? "سمت سازمانی کاربر پاک شد."
            : `سمت سازمانی «${finalPos || "-"}» با موفقیت ثبت شد.`
          : clearPosition
          ? "Position cleared."
          : "Position updated successfully."
      );
      setPosModalUser(null);
    } catch {
      toast.error(isRtl ? "خطا در ذخیره سمت سازمانی" : "Failed to save position");
    } finally {
      setIsSavingPos(false);
    }
  };

  const isSaeed = Boolean(
    currentUser?.id === "u-saeed" ||
    (currentUser?.email && (currentUser.email === "s.jalili@euroslotpars.com" || currentUser.email === "s.jalilifard@euroslotpars.com" || currentUser.email === "saeed@euroslotpars.com"))
  );
  const isSuperAdmin = currentUser?.role === 'superadmin' || isSaeed;
  const canEditModuleAccess = isSuperAdmin || currentUser?.role === 'admin';

  // Load More pagination state
  const [displayLimit, setDisplayLimit] = useState(100);

  // Active accordion per user row
  const [activeAccordion, setActiveAccordion] = useState<{
    userId: string;
    type: 'view' | 'password' | 'role' | 'edit' | 'access' | 'documents' | 'revoke';
  } | null>(null);

  // Session Revocation States (Individual & Global)
  const [isRevokingUser, setIsRevokingUser] = useState<string | null>(null);
  const [isRevokeAllModalOpen, setIsRevokeAllModalOpen] = useState(false);
  const [isRevokingAll, setIsRevokingAll] = useState(false);

  // Track clicked user row to display action icons tray on click (instead of hover)
  const [openTrayUserId, setOpenTrayUserId] = useState<string | null>(null);

  // Quick User Creation Modal State
  const [isQuickUserModalOpen, setIsQuickUserModalOpen] = useState(false);

  // State for Password Change accordion
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isSendingCurrentPassword, setIsSendingCurrentPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [sendNewPasswordEmail, setSendNewPasswordEmail] = useState(true);
  const [lightboxDoc, setLightboxDoc] = useState<{ src: string; title: string; fileName: string } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  // Reset displayLimit on search or filter change
  useEffect(() => {
    setDisplayLimit(100);
  }, [globalSearch, colFilters, sortState]);

  // Escape key listener for lightbox
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxDoc(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleToggleVerifyUserDoc = (userId: string, docId: string) => {
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) return;
    const currentDocs = targetUser.documents || [];
    const updatedDocs = currentDocs.map((doc) => {
      if (doc.id === docId) {
        const nextVerified = !doc.verified;
        toast.success(
          nextVerified
            ? (isRtl ? `مدرک «${doc.title}» تأیید شد.` : `Document "${doc.title}" verified.`)
            : (isRtl ? `تأیید مدرک «${doc.title}» لغو شد.` : `Verification for "${doc.title}" revoked.`)
        );
        return { ...doc, verified: nextVerified };
      }
      return doc;
    });
    const updatedUser = { ...targetUser, documents: updatedDocs };
    setUsers(users.map((u) => (u.id === userId ? updatedUser : u)));
    if (selectedUser?.id === userId) setSelectedUser(updatedUser);
    api.admin.updateUser(userId, updatedUser).catch(() => {});
  };

  const handleVerifyAllUserDocs = (userId: string) => {
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) return;
    const currentDocs = targetUser.documents || [];
    const updatedDocs = currentDocs.map((doc) => ({ ...doc, verified: true }));
    const updatedUser = { ...targetUser, documents: updatedDocs };
    setUsers(users.map((u) => (u.id === userId ? updatedUser : u)));
    if (selectedUser?.id === userId) setSelectedUser(updatedUser);
    api.admin.updateUser(userId, updatedUser).catch(() => {});
    toast.success(isRtl ? "تمامی مدارک پرسنل با موفقیت تأیید شدند." : "All personnel documents verified successfully.");
  };

  const handleRevokeUserSession = async (targetUser: User) => {
    try {
      setIsRevokingUser(targetUser.id);
      const res = await fetch(`/api/real/admin/users/${encodeURIComponent(targetUser.id)}/revoke-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error("Failed to revoke session");

      const uIdLower = String(targetUser.id || "").toLowerCase();
      const uEmailLower = String(targetUser.email || "").toLowerCase();

      // Immediately set user to offline locally
      setUsers((prev) =>
        prev.map((u) => {
          const match =
            String(u.id || "").toLowerCase() === uIdLower ||
            (u.email && String(u.email).toLowerCase() === uEmailLower);
          return match ? { ...u, isOnline: false, status: "offline" } : u;
        })
      );
      if (selectedUser && (selectedUser.id === targetUser.id || selectedUser.email === targetUser.email)) {
        setSelectedUser({ ...selectedUser, isOnline: false, status: "offline" });
      }

      toast.success(
        isRtl
          ? `نشست و توکن‌های ورود «${targetUser.fullNameFa || targetUser.name || targetUser.email}» با موفقیت باطل شد و دسترسی کاربر قطع گردید.`
          : `Session successfully revoked for "${targetUser.fullName || targetUser.name || targetUser.email}".`
      );
      setActiveAccordion(null);
    } catch {
      toast.error(isRtl ? "خطا در ابطال نشست و خروج اجباری کاربر" : "Failed to revoke user session");
    } finally {
      setIsRevokingUser(null);
    }
  };

  const handleRevokeAllSessions = async () => {
    try {
      setIsRevokingAll(true);
      const res = await fetch("/api/real/admin/users/revoke-all-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error("Failed to revoke all sessions");

      // Mark all other users offline locally
      const myIdLower = String(currentUser?.id || "").toLowerCase();
      const myEmailLower = String(currentUser?.email || "").toLowerCase();

      setUsers((prev) =>
        prev.map((u) => {
          const isMe =
            String(u.id || "").toLowerCase() === myIdLower ||
            (u.email && String(u.email).toLowerCase() === myEmailLower);
          return isMe ? u : { ...u, isOnline: false, status: "offline" };
        })
      );

      toast.success(
        isRtl
          ? "فرمان خروج اجباری همگانی صادر شد. تمامی نشست‌های فعال کاربران در سراسر سامانه باطل شدند."
          : "Global session revocation executed. All active user sessions have been terminated."
      );
      setIsRevokeAllModalOpen(false);
    } catch {
      toast.error(isRtl ? "خطا در صدور فرمان خروج اجباری همگانی" : "Failed to execute global revocation");
    } finally {
      setIsRevokingAll(false);
    }
  };

  // State for Quick Edit accordion
  const [editFormData, setEditFormData] = useState<Partial<User>>({});

  // Extract unique departments with counts
  const departmentCounts = useMemo(() => {
    const map: Record<string, number> = {};
    users.forEach(u => {
      const dep = u.department || 'engineering';
      map[dep] = (map[dep] || 0) + 1;
    });
    return map;
  }, [users]);

  const uniqueDepartments = useMemo(() => Object.keys(departmentCounts), [departmentCounts]);

  const workLocationCounts = useMemo(() => {
    const map: Record<string, number> = {
      office: 0,
      factory: 0,
    };
    users.forEach(u => {
      const key = getSimplifiedLocationKey(u.workLocation);
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [users]);

  const workLocationOptions = useMemo(() => {
    return [
      {
        key: "factory" as WorkLocationCategory,
        labelFa: "کارخانه",
        labelEn: "Factory",
        badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
        icon: Factory,
      },
      {
        key: "office" as WorkLocationCategory,
        labelFa: "دفتر",
        labelEn: "Office",
        badgeClass: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
        icon: Building2,
      },
    ];
  }, []);

  const contractTypeCounts = useMemo(() => {
    const map: Record<ContractTypeCategory, number> = {
      full_time: 0,
      part_time: 0,
      contractual: 0,
      project: 0,
      probation: 0,
    };
    users.forEach(u => {
      const key = normalizeContractTypeKey(u.contractType);
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [users]);

  const departmentOptions: ComboboxOption[] = useMemo(() => {
    return uniqueDepartments.map(dep => {
      return {
        value: dep,
        label: getLocalizedDepartmentName(dep, locale),
      };
    });
  }, [uniqueDepartments, locale]);

  const roleOptions: ComboboxOption[] = useMemo(() => {
    return ORDERED_ROLES.map((r) => ({
      value: r.value,
      label: isRtl ? r.labelFa : r.labelEn,
    }));
  }, [isRtl]);

  const toggleArrayItem = (arr: string[], item: string) => {
    return arr.includes(item) ? arr.filter(i => i !== item) : [...arr, item];
  };

  const handleSort = (field: string, forceDirection?: 'asc' | 'desc') => {
    setSortState(prev => {
      if (prev.field === field) {
        const nextDir = forceDirection || (prev.direction === 'asc' ? 'desc' : 'asc');
        return { field, direction: nextDir };
      }
      return { field, direction: forceDirection || 'asc' };
    });
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (colFilters.userRoles.length > 0 || colFilters.userNameQuery.trim().length > 0 || Boolean(colFilters.alphabetLetter)) count++;
    if (colFilters.departments.length > 0) count++;
    if (colFilters.companies.length > 0) count++;
    if (colFilters.emailFilter !== "all" || colFilters.phoneFilter !== "all" || colFilters.hasPhoneOnly || colFilters.hasEmailOnly) count++;
    if (colFilters.extFilter !== "all") count++;
    if (colFilters.positionFilter !== "all") count++;
    if (colFilters.projectRanges.length > 0) count++;
    if (colFilters.tenureRanges.length > 0) count++;
    if (colFilters.salaryRanges.length > 0) count++;
    if (colFilters.workingFormats.length > 0) count++;
    if (colFilters.workLocations.length > 0) count++;
    if (colFilters.contractTypes.length > 0) count++;
    if (colFilters.statuses.length > 0) count++;
    return count;
  }, [colFilters]);

  const isDefaultView = useMemo(() => {
    return (
      colFilters.statuses.length === 1 &&
      colFilters.statuses[0] === "active" &&
      colFilters.userRoles.length === 0 &&
      !colFilters.userNameQuery.trim() &&
      !colFilters.alphabetLetter &&
      colFilters.departments.length === 0 &&
      colFilters.companies.length === 0 &&
      colFilters.emailFilter === "all" &&
      !colFilters.hasEmailOnly &&
      !colFilters.hasPhoneOnly &&
      colFilters.phoneFilter === "all" &&
      colFilters.extFilter === "all" &&
      colFilters.positionFilter === "all" &&
      colFilters.projectRanges.length === 0 &&
      colFilters.tenureRanges.length === 0 &&
      colFilters.salaryRanges.length === 0 &&
      colFilters.workingFormats.length === 0 &&
      colFilters.workLocations.length === 0 &&
      colFilters.contractTypes.length === 0 &&
      sortState.field === "personnelCode" &&
      sortState.direction === "asc" &&
      !globalSearch
    );
  }, [colFilters, sortState, globalSearch]);

  const clearAllFilters = () => {
    setColFilters(initialFilters);
    setSortState({ field: "personnelCode", direction: "asc" });
    setGlobalSearch("");
  };

  const handleResetToDefault = () => {
    setColFilters(initialFilters);
    setSortState({ field: "personnelCode", direction: "asc" });
    setGlobalSearch("");
    toast.success(
      isRtl
        ? "جدول به حالت دیفالت (پرسنل شاغل / فعال به ترتیب شماره پرسنلی) بازنشانی شد."
        : "Table reset to default view (Active staff sorted by ID)."
    );
  };

  const checkIsCurrentUser = useCallback((u?: { id?: string; email?: string } | null): boolean => {
    if (!u || !currentUser) return false;
    const uid = String(u.id || '').trim().toLowerCase();
    const cid = String(currentUser.id || '').trim().toLowerCase();
    if (uid && cid && uid === cid) return true;
    const uemail = String(u.email || '').trim().toLowerCase();
    const cemail = String(currentUser.email || '').trim().toLowerCase();
    if (uemail && cemail && uemail === cemail) return true;
    return false;
  }, [currentUser]);

  // Overall Personnel & Presence Metrics (اطلاعات کلی پرسنل: کل، فعال، غیرفعال، آنلاین، آفلاین - افراد آفلاین از بین کاربران اکتیو و در حال همکاری)
  const userMetrics = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let online = 0;
    let offline = 0;

    users.forEach((user) => {
      const isCurrent = checkIsCurrentUser(user);
      const isUserInactive = user.accountStatus === 'inactive' || user.employmentStatus === 'قطع همکاری' || user.status === 'inactive';
      if (isUserInactive) {
        inactive++;
      } else {
        active++;
        const isUserOnline = isCurrent || user.status === 'online' || Boolean(user.isOnline);
        if (isUserOnline) {
          online++;
        } else {
          offline++;
        }
      }
    });

    return {
      total: users.length,
      active,
      inactive,
      online,
      offline,
    };
  }, [users, checkIsCurrentUser]);

  // Contact info metrics: With Corporate Email vs Without Corporate Email & Phone
  const contactMetrics = useMemo(() => {
    let withEmail = 0;
    let withoutEmail = 0;
    let withPhone = 0;
    let withoutPhone = 0;

    users.forEach((u) => {
      if (isPlaceholderOrMissingEmail(u.email)) {
        withoutEmail++;
      } else {
        withEmail++;
      }
      if ((u.phone || u.mobile) && formatPhoneNumber(u.phone || u.mobile) !== "-") {
        withPhone++;
      } else {
        withoutPhone++;
      }
    });

    return { withEmail, withoutEmail, withPhone, withoutPhone };
  }, [users]);

  // Extension (EXT) metrics: With EXT vs Without EXT
  const extMetrics = useMemo(() => {
    let withExt = 0;
    let withoutExt = 0;

    users.forEach((u) => {
      const rawExt = u.extensionNumber ? String(u.extensionNumber).trim() : "";
      if (rawExt && rawExt !== "--" && rawExt !== "-" && rawExt.toLowerCase() !== "null" && rawExt.toLowerCase() !== "none") {
        withExt++;
      } else {
        withoutExt++;
      }
    });

    return { withExt, withoutExt };
  }, [users]);

  // Organizational Position metrics: With Position vs Without Position
  const positionMetrics = useMemo(() => {
    let withPos = 0;
    let withoutPos = 0;

    users.forEach((u) => {
      const pos = (u.jobTitle || u.jobPosition || "").trim();
      if (pos) {
        withPos++;
      } else {
        withoutPos++;
      }
    });

    return { withPos, withoutPos };
  }, [users]);

  const handleToggleStatusMetricFilter = (statusKey: 'active' | 'inactive' | 'online' | 'offline') => {
    setColFilters((prev) => ({
      ...prev,
      statuses: prev.statuses.includes(statusKey)
        ? prev.statuses.filter((s) => s !== statusKey)
        : [...prev.statuses, statusKey],
    }));
  };

  const handleClearStatusFilters = () => {
    setColFilters((prev) => ({ ...prev, statuses: [] }));
  };

  // Filtered & Sorted Users
  const filteredUsers = useMemo(() => {
    // 🟢 Strict unique user deduplication by canonical user.id
    const seenUserIds = new Set<string>();
    const uniqueUsers = users.filter((u) => {
      if (!u || !u.id) return false;
      const key = String(u.id).toLowerCase().trim();
      if (seenUserIds.has(key)) return false;
      seenUserIds.add(key);
      return true;
    });

    return uniqueUsers.filter((user) => {
      // 0. Role-based Visibility & Permission Scope
      if (currentUser?.role === 'superadmin' || currentUser?.role === 'admin') {
        // Superadmin and Admin have full visibility across all corporate users and administrators
      } else if (currentUser?.role === 'dept_admin') {
        // Dept admin sees themselves and non-admin members of their department
        const isSelf = user.id === currentUser.id || (Boolean(user.email) && Boolean(currentUser.email) && user.email.toLowerCase() === currentUser.email?.toLowerCase());
        if (!isSelf) {
          if (user.role === 'admin' || user.role === 'superadmin') return false;
          const userDept = (user.department || '').toLowerCase();
          const curDept = (currentUser.department || '').toLowerCase();
          if (!userDept || !curDept || userDept !== curDept) {
            return false;
          }
        }
      } else if (currentUser?.role === 'office_admin') {
        // Office admin sees themselves and all non-admin roles across company
        const isSelf = user.id === currentUser.id || (Boolean(user.email) && Boolean(currentUser.email) && user.email.toLowerCase() === currentUser.email?.toLowerCase());
        if (!isSelf && (user.role === 'admin' || user.role === 'superadmin')) {
          return false;
        }
      }

      // 0. Global Search
      if (globalSearch.trim()) {
        const q = globalSearch.toLowerCase().trim();
        const matchName = matchesUserSearch(user, q);
        const matchEmail = user.email?.toLowerCase().includes(q);
        const matchId = user.id?.toLowerCase().includes(q);
        const matchTitle = user.jobTitle?.toLowerCase().includes(q);
        const matchDept = user.department?.toLowerCase().includes(q);
        const matchPhone = user.phone?.includes(q);
        const matchWorkLoc = user.workLocation?.toLowerCase().includes(q) || formatSimplifiedLocation(user.workLocation, locale).toLowerCase().includes(q);
        const userComp = getCompanyFromEmail(user.email);
        const matchCompany = userComp.nameFa.toLowerCase().includes(q) || userComp.nameEn.toLowerCase().includes(q) || userComp.domain.toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchId && !matchTitle && !matchDept && !matchPhone && !matchCompany && !matchWorkLoc) {
          return false;
        }
      }

      // 1. Column 1: User Query & Roles & Alphabet Letter
      if (colFilters.userNameQuery.trim()) {
        if (!matchesUserSearch(user, colFilters.userNameQuery)) {
          return false;
        }
      }
      if (colFilters.alphabetLetter) {
        if (!matchesAlphabetLetter(user, colFilters.alphabetLetter, isRtl)) {
          return false;
        }
      }
      if (colFilters.userRoles.length > 0) {
        if (!colFilters.userRoles.includes(user.role)) return false;
      }

      // 2. Column 2: Departments
      if (colFilters.departments.length > 0) {
        const dep = user.department || 'engineering';
        if (!colFilters.departments.includes(dep)) return false;
      }

      // Column: Company
      if (colFilters.companies.length > 0) {
        const comp = getCompanyFromEmail(user.email);
        if (!colFilters.companies.includes(comp.id)) return false;
      }

      // 3. Column 3: Contact Channels (ایمیل سازمانی و تلفن)
      if (colFilters.emailFilter === "with_email" && isPlaceholderOrMissingEmail(user.email)) return false;
      if (colFilters.emailFilter === "without_email" && !isPlaceholderOrMissingEmail(user.email)) return false;
      if (colFilters.hasEmailOnly && isPlaceholderOrMissingEmail(user.email)) return false;
      if (colFilters.hasPhoneOnly && (!user.phone && !user.mobile || formatPhoneNumber(user.phone || user.mobile) === "-")) return false;
      if (colFilters.phoneFilter === "with_phone" && (!user.phone && !user.mobile || formatPhoneNumber(user.phone || user.mobile) === "-")) return false;
      if (colFilters.phoneFilter === "without_phone" && ((user.phone || user.mobile) && formatPhoneNumber(user.phone || user.mobile) !== "-")) return false;

      // Column: Extension (EXT)
      if (colFilters.extFilter === "with_ext") {
        const rawExt = user.extensionNumber ? String(user.extensionNumber).trim() : "";
        const hasExt = Boolean(rawExt && rawExt !== "--" && rawExt !== "-" && rawExt.toLowerCase() !== "null" && rawExt.toLowerCase() !== "none");
        if (!hasExt) return false;
      } else if (colFilters.extFilter === "without_ext") {
        const rawExt = user.extensionNumber ? String(user.extensionNumber).trim() : "";
        const hasExt = Boolean(rawExt && rawExt !== "--" && rawExt !== "-" && rawExt.toLowerCase() !== "null" && rawExt.toLowerCase() !== "none");
        if (hasExt) return false;
      }

      // Column: Organizational Position (سمت سازمانی - دارای کد یکتا)
      if (colFilters.positionFilter === "with_pos" || colFilters.positionFilter === "without_pos") {
        const rawP = (user.jobTitle || user.jobPosition || "").trim();
        const hasUniqueCode = Boolean(
          user.orgPositionId?.trim() ||
            user.orgPositionCode?.trim() ||
            (rawP && resolveOrganizationRole(rawP, user.department)) ||
            (user.extraPositions || []).some(
              (ep) =>
                Boolean(ep?.roleId?.trim() || ep?.roleCode?.trim()) ||
                Boolean(ep?.position?.trim() && resolveOrganizationRole(ep.position, ep.department))
            )
        );
        if (colFilters.positionFilter === "with_pos" && !hasUniqueCode) return false;
        if (colFilters.positionFilter === "without_pos" && hasUniqueCode) return false;
      }

      // 4. Column 4: Projects Range
      if (colFilters.projectRanges.length > 0) {
        const projects = user.doneProjects || 0;
        const matchesRange = colFilters.projectRanges.some(r => {
          if (r === 'ge10') return projects >= 10;
          if (r === '5to10') return projects >= 5 && projects < 10;
          if (r === 'lt5') return projects < 5;
          return false;
        });
        if (!matchesRange) return false;
      }

      // 6. Column 6: Tenure Range
      if (colFilters.tenureRanges.length > 0) {
        const days = user.daysInCompany || 0;
        const matchesTenure = colFilters.tenureRanges.some(r => {
          if (r === 'ge300') return days >= 300;
          if (r === '100to300') return days >= 100 && days < 300;
          if (r === 'lt100') return days < 100;
          return false;
        });
        if (!matchesTenure) return false;
      }

      // 7. Column 7: Salary Range
      if (colFilters.salaryRanges.length > 0) {
        const sal = user.salary || 0;
        const matchesSalary = colFilters.salaryRanges.some(r => {
          if (r === 'ge15k') return sal >= 500000000;
          if (r === '10to15k') return sal >= 300000000 && sal < 500000000;
          if (r === 'lt10k') return sal < 300000000;
          return false;
        });
        if (!matchesSalary) return false;
      }

      // 8. Column 8: Working Format Focus
      if (colFilters.workingFormats.length > 0) {
        const wf = user.workingFormat || { office: 25, factory: 25, mission: 25, leave: 25 };
        const primaryFocus = Object.entries(wf).sort((a, b) => b[1] - a[1])[0][0];
        if (!colFilters.workingFormats.includes(primaryFocus)) return false;
      }

      // Column: Contract Type
      if (colFilters.contractTypes && colFilters.contractTypes.length > 0) {
        const cKey = normalizeContractTypeKey(user.contractType);
        if (!colFilters.contractTypes.includes(cKey)) return false;
      }

      // Column: Work Location (فقط کارخانه و دفتر)
      if (colFilters.workLocations.length > 0) {
        const locKey = getSimplifiedLocationKey(user.workLocation);
        if (!colFilters.workLocations.includes(locKey)) return false;
      }

      // 9. Column 9: Status (Active, Inactive, Online, Offline evaluation - offline strictly from active personnel)
      if (colFilters.statuses.length > 0) {
        const isCurrent = checkIsCurrentUser(user);
        const isInactive = user.accountStatus === 'inactive' || user.employmentStatus === 'قطع همکاری' || user.status === 'inactive';
        const isOnline = isCurrent || user.status === 'online' || Boolean(user.isOnline);

        // When 'offline' is filtered, only match active users who are currently offline
        const matchesOffline = colFilters.statuses.includes('offline') && !isInactive && !isOnline;
        const matchesOnline = colFilters.statuses.includes('online') && isOnline;
        const matchesActive = colFilters.statuses.includes('active') && !isInactive;
        const matchesInactive = colFilters.statuses.includes('inactive') && isInactive;

        if (!matchesOffline && !matchesOnline && !matchesActive && !matchesInactive) return false;
      }

      return true;
    }).sort((a, b) => {
      // 🟢 Priority 1: Explicit user-driven sorting by name or tenure
      if (sortState.field === 'name' || sortState.field === 'fullName' || sortState.field === 'alphabetical') {
        const nameA = a.fullNameFa || a.name || a.fullName || '';
        const nameB = b.fullNameFa || b.name || b.fullName || '';
        const cmp = nameA.localeCompare(nameB, isRtl ? 'fa' : 'en', { sensitivity: 'base' });
        return sortState.direction === 'asc' ? cmp : -cmp;
      }

      if (sortState.field === 'daysInCompany' || sortState.field === 'tenure') {
        const daysA = Number(a.daysInCompany) || 0;
        const daysB = Number(b.daysInCompany) || 0;
        return sortState.direction === 'asc' ? daysA - daysB : daysB - daysA;
      }

      if (sortState.field === 'personnelCode' || sortState.field === 'employeeId' || sortState.field === 'id') {
        const parseCode = (u: any): number => {
          const raw = String((u as any).personnelCode || u.employeeId || u.id || '').replace(/\D/g, '');
          const val = parseInt(raw, 10);
          return isNaN(val) ? 999999 : val;
        };
        const numA = parseCode(a);
        const numB = parseCode(b);
        if (numA !== numB) {
          return sortState.direction === 'asc' ? numA - numB : numB - numA;
        }
      }

      if (sortState.field === 'department') {
        const deptA = getLocalizedDepartmentName(a.department, locale);
        const deptB = getLocalizedDepartmentName(b.department, locale);
        const cmp = deptA.localeCompare(deptB, isRtl ? 'fa' : 'en', { sensitivity: 'base' });
        return sortState.direction === 'asc' ? cmp : -cmp;
      }

      if (sortState.field === 'directManager' || sortState.field === 'manager') {
        const mgrA = getLocalizedDirectManagerName((a as any).directManager || a.manager, users, locale);
        const mgrB = getLocalizedDirectManagerName((b as any).directManager || b.manager, users, locale);
        const cmp = mgrA.localeCompare(mgrB, isRtl ? 'fa' : 'en', { sensitivity: 'base' });
        return sortState.direction === 'asc' ? cmp : -cmp;
      }

      if (sortState.field === 'workLocation') {
        const locA = formatSimplifiedLocation(a.workLocation, locale) || '';
        const locB = formatSimplifiedLocation(b.workLocation, locale) || '';
        const cmp = locA.localeCompare(locB, isRtl ? 'fa' : 'en', { sensitivity: 'base' });
        return sortState.direction === 'asc' ? cmp : -cmp;
      }

      if (sortState.field === 'contractType') {
        const ctA = normalizeContractTypeKey(a.contractType);
        const ctB = normalizeContractTypeKey(b.contractType);
        const cmp = ctA.localeCompare(ctB);
        return sortState.direction === 'asc' ? cmp : -cmp;
      }

      if (sortState.field === 'phone' || sortState.field === 'contact') {
        const phoneA = formatPhoneNumber(a.phone);
        const phoneB = formatPhoneNumber(b.phone);
        const cmp = phoneA.localeCompare(phoneB, 'en', { sensitivity: 'base' });
        return sortState.direction === 'asc' ? cmp : -cmp;
      }

      // 🟢 Priority 2: Default sorting (Online first, then recent activity)
      const isCurrentA = checkIsCurrentUser(a);
      const isOnlineA = isCurrentA || a.status === 'online' || Boolean(a.isOnline);

      const isCurrentB = checkIsCurrentUser(b);
      const isOnlineB = isCurrentB || b.status === 'online' || Boolean(b.isOnline);

      if (isOnlineA && !isOnlineB) return -1;
      if (!isOnlineA && isOnlineB) return 1;

      const timeA = (a.onlineSince || a.lastSeenAt) ? new Date(a.onlineSince || a.lastSeenAt!).getTime() : 0;
      const timeB = (b.onlineSince || b.lastSeenAt) ? new Date(b.onlineSince || b.lastSeenAt!).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;

      return 0;
    });
  }, [users, globalSearch, colFilters, sortState, isRtl]);

  // Personnel Export & Import Modals State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExportPopoverOpen, setIsExportPopoverOpen] = useState(false);

  const handleExportExcel = () => {
    setIsExportPopoverOpen(false);
    const targetUsers = filteredUsers.length > 0 ? filteredUsers : users;
    exportPersonnelToExcel(targetUsers);
    toast.success(t("exportSuccess"));
  };

  const handleExportJson = () => {
    setIsExportPopoverOpen(false);
    const targetUsers = filteredUsers.length > 0 ? filteredUsers : users;
    exportPersonnelToJson(targetUsers);
    toast.success(t("exportSuccess"));
  };

  const handleSelectAndGoHome = (user: User) => {
    setSelectedUser(user);
    setActiveTab('home');
  };

  // Accordion Toggle
  const toggleAccordion = (userId: string, type: 'view' | 'password' | 'role' | 'edit' | 'access' | 'documents' | 'revoke') => {
    const targetUser = users.find(x => x.id === userId);
    if (targetUser) {
      setSelectedUser(targetUser);
    }
    setOpenTrayUserId(userId);

    if (activeAccordion?.userId === userId && activeAccordion?.type === type) {
      setActiveAccordion(null);
    } else {
      setActiveAccordion({ userId, type });
      setNewPassword("");
      setConfirmPassword("");
      if (type === 'role') {
        if (!isSuperAdmin) {
          toast.error(isRtl ? "تعیین و تغییر نقش فقط توسط مدیر ارشد سیستم (Super Admin) امکان‌پذیر است." : "Role definition and modification is strictly restricted to Super Admin only.");
          return;
        }
        setSelectedRoleForUser((targetUser?.role as UserRole) || 'user');
      }
      if (type === 'password') {
        // Fetch fresh password directly from server
        api.admin.getUserById(userId).then((freshUser) => {
          if (freshUser?.password) {
            setUsers(users.map((u: User) => u.id === userId ? { ...u, password: freshUser.password } : u));
          }
        }).catch(() => {});
      }
      if (type === 'edit') {
        const u = targetUser || users.find(x => x.id === userId);
        if (u) {
          const rawU = u as any;
          const nameFaParts = (u.fullNameFa || u.name || "").trim().split(/\s+/);
          const nameEnParts = (u.fullName || "").trim().split(/\s+/);
          setEditFormData({
            name: u.name || u.fullNameFa || "",
            firstNameFa: u.firstNameFa || nameFaParts[0] || "",
            lastNameFa: u.lastNameFa || nameFaParts.slice(1).join(" ") || "",
            firstName: u.firstName || nameEnParts[0] || "",
            lastName: u.lastName || nameEnParts.slice(1).join(" ") || "",
            email: u.email || "",
            phone: u.phone || u.mobile || rawU.phone || rawU.mobile || "",
            extensionNumber: u.extensionNumber || rawU.extensionNumber || "",
            department: u.department || rawU.departmentFa || "engineering",
            role: u.role || "user",
            jobTitle: u.jobTitle || rawU.jobPosition || rawU.jobPositionEn || "",
            salary: u.salary ?? rawU.monthlySalary ?? 0,
            workLocation: getSimplifiedLocationKey(u.workLocation || rawU.location),
            contractType: normalizeContractType(u.contractType || rawU.contractType),
          });
        }
      }
    }
  };

  const [creatingReqUserId, setCreatingReqUserId] = useState<string | null>(null);

  const handleCreateEditRequest = async (targetUser: User) => {
    try {
      setCreatingReqUserId(targetUser.id);
      const comp = getCompanyFromEmail(targetUser.email);
      const rawUser = targetUser as any;
      const resolvedDept = targetUser.department || rawUser.subUnit || "Engineering";
      const resolvedJoinDate = targetUser.joinDate || targetUser.joinedAt || rawUser.employmentDate || "";
      const resolvedGradYear = targetUser.graduationYear || rawUser.graduationDate || "";
      const resolvedEduDegree = targetUser.educationDegree || rawUser.education || "master";
      const resolvedEduField = targetUser.educationField || rawUser.fieldOfStudy || "";
      const resolvedInsCode = targetUser.insuranceCode || rawUser.insuranceNumber || "";
      const resolvedSheba = targetUser.shebaNumber || rawUser.bankAccount || "";
      const resolvedJobTitle = targetUser.jobTitle || rawUser.jobPosition || rawUser.jobPositionEn || "";
      const resolvedEmpId = targetUser.employeeId || (rawUser.personnelCode ? `ESP-${rawUser.personnelCode}` : "");
      const resolvedManager = targetUser.manager || rawUser.directManager || "";
      const resolvedDuties = rawUser.duties || [];

      const newReqPayload: Partial<PendingRequest> = {
        userId: targetUser.id,
        name: targetUser.name || targetUser.fullNameFa || targetUser.fullName || targetUser.email.split("@")[0],
        fullName: targetUser.fullName || targetUser.name,
        fullNameFa: targetUser.fullNameFa || targetUser.name,
        firstName: targetUser.firstName,
        lastName: targetUser.lastName,
        firstNameFa: targetUser.firstNameFa,
        lastNameFa: targetUser.lastNameFa,
        email: targetUser.email,
        phone: targetUser.phone || rawUser.mobile,
        nationalId: targetUser.nationalId,
        department: resolvedDept,
        company: isRtl ? comp.nameFa : comp.nameEn,
        companyId: comp.id,
        jobTitle: resolvedJobTitle,
        role: targetUser.role,
        workLocation: targetUser.workLocation || "office",
        contractType: targetUser.contractType || "full_time",
        employeeId: resolvedEmpId,
        extensionNumber: targetUser.extensionNumber || "",
        salary: targetUser.salary,
        hasOvertime: targetUser.hasOvertime ?? true,
        maxOvertimeHours: targetUser.maxOvertimeHours ?? 40,
        monthlyBonusType: targetUser.monthlyBonusType || "cash",
        monthlyBonusAmount: targetUser.monthlyBonusAmount ?? 25000000,
        monthlyBonusTitle: targetUser.monthlyBonusTitle,
        monthlyBonuses: targetUser.monthlyBonuses,
        maritalStatus: targetUser.maritalStatus || "single",
        childrenCount: targetUser.childrenCount ?? 0,
        birthDate: targetUser.birthDate || rawUser.birthDate || "",
        birthPlace: targetUser.birthPlace || rawUser.birthPlace || "",
        fatherName: targetUser.fatherName || rawUser.fatherName || "",
        gender: isUserFemale(rawUser) ? "خانم" : (rawUser.gender || "آقا"),
        militaryStatus: isUserFemale(rawUser) ? "عدم شمول (بانوان)" : (rawUser.militaryStatus || rawUser.militaryDuty || "پایان خدمت"),
        joinDate: resolvedJoinDate,
        insuranceType: targetUser.insuranceType || "complementary",
        insuranceCode: resolvedInsCode,
        insuranceProvider: targetUser.insuranceProvider || "تأمین اجتماعی",
        insuranceValidUntil: targetUser.insuranceValidUntil || "",
        supplementaryPlan: (targetUser.supplementaryPlan || rawUser.supplementalInsurance || "special") as any,
        supplementaryProvider: targetUser.supplementaryProvider || "SOS",
        shebaNumber: resolvedSheba,
        educationDegree: resolvedEduDegree,
        educationField: resolvedEduField,
        university: targetUser.university || "",
        graduationYear: resolvedGradYear,
        skills: targetUser.skills as any,
        projects: (targetUser.projects || rawUser.projects || []) as any,
        experiences: (targetUser.experiences || rawUser.experiences || []) as any,
        modulesAccess: targetUser.modulesAccess,
        documents: targetUser.documents,
        duties: resolvedDuties,
        manager: resolvedManager,
        subordinates: targetUser.subordinates || [],
        status: "pending",
        requestType: "edit_profile",
        requestTag: "ویرایش اطلاعات کاربر",
        notes: isRtl
          ? `درخواست بازنگری و ویرایش اطلاعات پرونده پرسنلی برای «${formatPersonName(targetUser.name, locale)}» (#${targetUser.id})`
          : `Profile information update request for ${formatPersonName(targetUser.name, locale)} (#${targetUser.id})`,
      };

      try {
        await api.admin.createRequest(newReqPayload);
      } catch (err: any) {
        // If an active request already exists for this user, gracefully continue
        console.warn("Edit request already open or updated:", err);
      }

      toast.success(
        isRtl
          ? `فرم ویرایش برای «${formatPersonName(targetUser.name, locale)}» بارگذاری شد و به بخش بررسی منتقل شد.`
          : `Edit form for "${formatPersonName(targetUser.name, locale)}" loaded in Requests.`
      );

      if (onRefresh) {
        await onRefresh();
      }
      if (setActiveTab) {
        setActiveTab("requests");
      }
    } catch (err: any) {
      console.error("handleCreateEditRequest error:", err);
      toast.error(isRtl ? "خطا در آماده‌سازی فرم ویرایش اطلاعات." : "Failed to prepare edit form.");
    } finally {
      setCreatingReqUserId(null);
    }
  };

  // Save role by Super Admin only
  const handleSaveRole = async (userId: string, newRole: UserRole) => {
    if (!isSuperAdmin) {
      toast.error(isRtl ? "تعیین رول فقط توسط سوپر ادمین مجاز است." : "Role assignment is restricted to Super Admin only.");
      return;
    }
    setIsSavingRole(true);
    try {
      await api.admin.updateUser(userId, { role: newRole });
      setUsers((prev: User[]) => prev.map((u: User) => u.id === userId ? { ...u, role: newRole } : u));
      if (selectedUser?.id === userId) {
        setSelectedUser((prev: User | null) => prev ? { ...prev, role: newRole } : null);
      }
      if (currentUser?.id === userId) {
        const isCurrentSaeed = currentUser.id === 'u-saeed' || (currentUser.email && currentUser.email.toLowerCase().includes('jalili'));
        updateUserStore({ role: isCurrentSaeed ? 'superadmin' : newRole });
      }
      const roleObj = ORDERED_ROLES.find(r => r.value === newRole);
      const roleLabel = isRtl ? (roleObj?.labelFa || newRole) : (roleObj?.labelEn || newRole);
      toast.success(
        isRtl
          ? `نقش کاربر با موفقیت به «${roleLabel}» تغییر یافت.`
          : `User role successfully updated to "${roleLabel}".`
      );
      setActiveAccordion(null);
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در به‌روزرسانی نقش" : "Failed to update role"));
    } finally {
      setIsSavingRole(false);
    }
  };

  // Deactivation / Terminate Collaboration (قطع همکاری) or Reactivation (فعال‌سازی مجدد)
  const handleToggleEmploymentStatus = (targetUser: User) => {
    const isTargetSaeed = targetUser.id === 'u-saeed' || targetUser.personnelCode === '205';
    if (targetUser.role === 'superadmin' || isTargetSaeed) {
      toast.error(isRtl ? "امکان تغییر وضعیت حساب کاربری مدیر ارشد سیستم وجود ندارد." : "Cannot deactivate Super Admin account.");
      return;
    }

    const isCurrentlyActive = targetUser.accountStatus === 'active' || targetUser.status === 'active' || targetUser.employmentStatus === 'فعال';

    if (isCurrentlyActive) {
      confirm({
        title: isRtl ? `ثبت قطع همکاری با «${formatPersonName(targetUser.name, locale)}»` : `Terminate Collaboration with "${formatPersonName(targetUser.name, locale)}"`,
        description: isRtl
          ? `آیا از تغییر وضعیت حساب کاربری «${formatPersonName(targetUser.name, locale)}» به حالت «غیرفعال (قطع همکاری)» اطمینان دارید؟ با این اقدام، دسترسی کاربر به سیستم مسدود گردیده اما کلیه اطلاعات، پرونده و سوابق وی در پایگاه داده جهت مراجعات قانونی و اداری حفظ خواهند شد.`
          : `Are you sure you want to deactivate "${formatPersonName(targetUser.name, locale)}"? System access will be revoked while preserving all profile records and documents.`,
        confirmText: isRtl ? "ثبت قطع همکاری" : "Deactivate / Terminate",
        cancelText: isRtl ? "انصراف" : "Cancel",
        variant: "destructive",
        onConfirm: async () => {
          try {
            const updates: Partial<User> = {
              accountStatus: 'inactive' as any,
              status: 'offline',
              employmentStatus: 'قطع همکاری',
            };
            await api.admin.updateUser(targetUser.id, updates);
            setUsers((prev: User[]) => prev.map((u: User) => u.id === targetUser.id ? { ...u, ...updates } : u));
            if (selectedUser?.id === targetUser.id) {
              setSelectedUser({ ...selectedUser, ...updates });
            }
            toast.success(
              isRtl
                ? `وضعیت حساب «${formatPersonName(targetUser.name, locale)}» با موفقیت به «غیرفعال (قطع همکاری)» تغییر یافت.`
                : `User "${formatPersonName(targetUser.name, locale)}" deactivated successfully.`
            );
          } catch (err: any) {
            toast.error(err?.message || (isRtl ? "خطا در ثبت قطع همکاری" : "Failed to deactivate user"));
          }
        },
      });
    } else {
      confirm({
        title: isRtl ? `فعال‌سازی مجدد حساب «${formatPersonName(targetUser.name, locale)}»` : `Reactivate Account for "${formatPersonName(targetUser.name, locale)}"`,
        description: isRtl
          ? `آیا مایل به فعال‌سازی مجدد حساب کاربری «${formatPersonName(targetUser.name, locale)}» و برقراری مجدد دسترسی‌های سیستم هستید؟`
          : `Do you want to reactivate "${formatPersonName(targetUser.name, locale)}" account and restore system permissions?`,
        confirmText: isRtl ? "فعال‌سازی حساب" : "Reactivate",
        cancelText: isRtl ? "انصراف" : "Cancel",
        variant: "default",
        onConfirm: async () => {
          try {
            const updates: Partial<User> = {
              accountStatus: 'active' as any,
              status: 'offline',
              employmentStatus: 'فعال',
            };
            await api.admin.updateUser(targetUser.id, updates);
            setUsers((prev: User[]) => prev.map((u: User) => u.id === targetUser.id ? { ...u, ...updates } : u));
            if (selectedUser?.id === targetUser.id) {
              setSelectedUser({ ...selectedUser, ...updates });
            }
            toast.success(
              isRtl
                ? `حساب کاربری «${formatPersonName(targetUser.name, locale)}» با موفقیت فعال شد.`
                : `User "${formatPersonName(targetUser.name, locale)}" reactivated successfully.`
            );
          } catch (err: any) {
            toast.error(err?.message || (isRtl ? "خطا در فعال‌سازی کاربر" : "Failed to reactivate user"));
          }
        },
      });
    }
  };

  // Toggle user module access directly from table accordion
  const handleToggleUserAccess = (userId: string, moduleId: string, checked: boolean) => {
    if (!canEditModuleAccess) {
      toast.error(isRtl ? "تغییر دسترسی ماژول‌ها منحصراً توسط مدیر ارشد سیستم و مدیر سیستم امکان‌پذیر است." : "Module access can only be modified by Super Admin and System Admin.");
      return;
    }
    const availableModules = NAVIGATION.filter(n => n.id !== "main" && n.id !== "dashboard");
    const updatedUsers = users.map(u => {
      if (u.id !== userId) return u;
      const updatedUser = { ...u };
      const currentList = updatedUser.modulesAccess ? [...updatedUser.modulesAccess] : [];

      const setItemAccess = (id: string, hasAccess: boolean) => {
        const idx = currentList.findIndex(m => m.moduleId === id);
        if (idx !== -1) {
          currentList[idx] = { ...currentList[idx], hasAccess };
        } else {
          currentList.push({ moduleId: id, hasAccess, accessLevel: 'read', usagePercentage: 0, hoursSpent: '00:00:00' });
        }
      };

      const parent = availableModules.find(m => m.id === moduleId);
      if (parent) {
        setItemAccess(moduleId, checked);
        parent.items?.forEach((item: any) => {
          setItemAccess(item.href, checked);
        });
      } else {
        setItemAccess(moduleId, checked);
        const parentGroup = availableModules.find(m => m.items?.some((i: any) => i.href === moduleId));
        if (parentGroup) {
          if (checked) {
            setItemAccess(parentGroup.id, true);
          } else {
            const anyItemChecked = parentGroup.items?.some((item: any) => {
              const ex = currentList.find(m => m.moduleId === item.href);
              return ex ? ex.hasAccess : false;
            });
            if (!anyItemChecked) {
              setItemAccess(parentGroup.id, false);
            }
          }
        }
      }

      updatedUser.modulesAccess = currentList;
      if (selectedUser?.id === userId) {
        setSelectedUser(updatedUser);
      }
      return updatedUser;
    });
    setUsers(updatedUsers);
    const targetUser = updatedUsers.find(u => u.id === userId);
    if (targetUser?.modulesAccess) {
      api.admin.updateUserModules(userId, targetUser.modulesAccess).catch(console.error);
    }
    toast.success(t("accessUpdated"));
  };

  // Save Changed Password (Real authenticated token change + optional email dispatch)
  const handleSavePassword = async (userId: string) => {
    if (!newPassword.trim()) return;
    if (newPassword !== confirmPassword) {
      toast.error(t("passwordMismatch"));
      return;
    }
    if (newPassword.length < 6) {
      toast.error(isRtl ? "رمز عبور باید حداقل ۶ کاراکتر باشد." : "Password must be at least 6 characters.");
      return;
    }
    setIsSavingPassword(true);
    try {
      const targetUser = users.find(u => u.id === userId);
      const targetName = targetUser?.name || userId;
      await api.admin.updateUser(userId, { password: newPassword });
      setUsers(users.map(u => (u.id === userId ? { ...u, password: newPassword } : u)));

      // If option to send updated credentials email is enabled
      if (sendNewPasswordEmail) {
        try {
          await api.admin.sendPassword(userId);
        } catch (mailErr) {
          console.warn("Failed to dispatch updated password email:", mailErr);
        }
      }

      addUserNotification({
        title: isRtl ? "تغییر رمز عبور کاربر" : "Password Changed",
        description: isRtl
          ? `رمز عبور کاربر (${targetName}) توسط ${operatorName} (${operatorRoleLabel}) بازنشانی و تغییر یافت.`
          : `Password for ${targetName} was changed by ${operatorName} (${operatorRoleLabel}).`,
        type: "system",
        operatorName,
        operatorRole: operatorRoleLabel,
      });

      toast.success(
        sendNewPasswordEmail
          ? (isRtl ? `رمز عبور با موفقیت ذخیره شد و به ایمیل کاربر (${targetUser?.email || ''}) ارسال گردید.` : t("passwordChangedSuccess"))
          : t("passwordChangedSuccess")
      );
      setActiveAccordion(null);
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ذخیره رمز عبور روی سرور" : "Failed to update password on server"));
    } finally {
      setIsSavingPassword(false);
    }
  };

  // Dispatch Current Password Directly to User Email in Corporate Template
  const handleSendCurrentPassword = async (userId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;
    const targetEmail = targetUser.email;
    if (!targetEmail) {
      toast.error(isRtl ? "این کاربر فاقد آدرس ایمیل معتبر است." : "User has no valid email address.");
      return;
    }
    setIsSendingCurrentPassword(true);
    try {
      const res = await api.admin.sendPassword(userId);
      if (res?.password && !targetUser.password) {
        setUsers(users.map(u => (u.id === userId ? { ...u, password: res.password } : u)));
      }
      toast.success(
        isRtl
          ? `رمز عبور فعلی کاربر در قالب ایمیل سازمانی به آدرس (${targetEmail}) ارسال گردید.`
          : `Current credentials email dispatched to ${targetEmail}.`
      );
      addUserNotification({
        title: isRtl ? "ارسال رمز عبور فعلی" : "Current Password Dispatched",
        description: isRtl
          ? `رمز عبور فعلی کاربر (${targetUser.name || targetEmail}) توسط ${operatorName} به ایمیل وی ارسال شد.`
          : `Current password for ${targetUser.name || targetEmail} was sent by ${operatorName}.`,
        type: "system",
        operatorName,
        operatorRole: operatorRoleLabel,
      });
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ارسال ایمیل حاوی کلمه عبور" : "Failed to send password email"));
    } finally {
      setIsSendingCurrentPassword(false);
    }
  };

  // Save Quick Edited Info
  const handleSaveEdit = async (userId: string) => {
    try {
      const fn = (editFormData.firstName || "").trim();
      const ln = (editFormData.lastName || "").trim();
      const fnFa = (editFormData.firstNameFa || "").trim();
      const lnFa = (editFormData.lastNameFa || "").trim();
      const fullNameEn = (fn || ln) ? `${fn} ${ln}`.trim() : (editFormData.fullName || "");
      const fullNameFa = (fnFa || lnFa) ? `${fnFa} ${lnFa}`.trim() : (editFormData.fullNameFa || "");
      const finalName = isRtl ? (fullNameFa || editFormData.name || fullNameEn) : (fullNameEn || editFormData.name || fullNameFa);

      const normLoc = getSimplifiedLocationKey(editFormData.workLocation);
      const normContract = normalizeContractType(editFormData.contractType);

      const payload: Partial<User> = {
        ...editFormData,
        name: finalName || editFormData.name,
        fullName: fullNameEn || editFormData.fullName,
        fullNameFa: fullNameFa || editFormData.fullNameFa,
        firstName: fn,
        lastName: ln,
        firstNameFa: fnFa,
        lastNameFa: lnFa,
        salary: Number(editFormData.salary) || 0,
        workLocation: normLoc,
        location: normLoc,
        contractType: normContract,
      };

      const updatedUser = await api.admin.updateUser(userId, payload);
      const updatedUsers = users.map(u => {
        if (u.id === userId) {
          const updated = { ...u, ...updatedUser, ...payload };
          if (selectedUser?.id === userId) {
            setSelectedUser(updated);
          }
          return updated;
        }
        return u;
      });
      setUsers(updatedUsers);
      if (onRefresh) await onRefresh();

      // If the edited user is the currently logged in admin, update active session immediately
      if (currentUser && currentUser.id === userId) {
        const isSaeed = currentUser.id === "u-saeed";
        const resolvedRole = isSaeed || currentUser.role === "superadmin" ? "superadmin" : (editFormData.role || currentUser.role);
        updateUserStore({
          name: editFormData.name,
          email: editFormData.email,
          mobile: editFormData.phone,
          department: editFormData.department,
          jobTitle: editFormData.jobTitle,
          role: resolvedRole,
        });
        try {
          const raw = localStorage.getItem("esp_auth_user");
          if (raw) {
            const authObj = JSON.parse(raw);
            const merged = { ...authObj, ...editFormData, mobile: editFormData.phone || authObj.mobile };
            localStorage.setItem("esp_auth_user", JSON.stringify(merged));
            localStorage.setItem("esp-auth-user", JSON.stringify(merged));
          }
        } catch {}
      }

      toast.success(t("userInfoUpdatedSuccess"));
      setActiveAccordion(null);
    } catch (err: any) {
      toast.error(err?.message || "خطا در ذخیره اطلاعات در سرور");
    }
  };

  /* ── Header Cell Component with Excel Filter Popover ── */
  const renderExcelHeader = ({
    title,
    field,
    isFiltered,
    onClear,
    children,
    align = "start",
    className
  }: {
    title: string;
    field: string;
    isFiltered: boolean;
    onClear: () => void;
    children: React.ReactNode;
    align?: "start" | "center";
    className?: string;
  }) => {
    const isSorted = sortState.field === field;
    const sortDir = sortState.direction;

    return (
      <th className={cn(
        "py-2.5 px-2.5 text-xs font-bold select-none group text-slate-800 dark:text-slate-100 first:rounded-ts-2xl first:rounded-bs-none last:rounded-te-2xl last:rounded-be-none rounded-b-none",
        align === "start" ? "text-start" : "text-center",
        isFiltered && "bg-primary/10 text-primary",
        className
      )}>
        <div className={cn(
          "inline-flex items-center gap-1.5",
          align === "start" ? "justify-start" : "justify-center"
        )}>
          {/* Column Title + Quick Sort Toggle */}
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => handleSort(field)}
            className="h-auto p-0 flex items-center gap-1 hover:text-foreground hover:bg-transparent transition-colors cursor-pointer outline-none font-medium text-xs text-muted-foreground"
            title={`${title} - ${t("sortAsc")} / ${t("sortDesc")}`}
          >
            <span>{title}</span>
            {isSorted ? (
              sortDir === 'asc' ? (
                <ArrowUp className="size-3 text-primary stroke-[2.5]" />
              ) : (
                <ArrowDown className="size-3 text-primary stroke-[2.5]" />
              )
            ) : (
              <ArrowUpDown className="size-3 opacity-0 group-hover:opacity-40 transition-opacity" />
            )}
          </Button>

          {/* Excel Filter Funnel Button with Popover */}
          {children ? (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className={cn(
                    "size-5.5 rounded-md p-0 flex items-center justify-center transition-all cursor-pointer outline-none",
                    isFiltered 
                      ? "bg-primary text-primary-foreground shadow-2xs hover:bg-primary/90" 
                      : "text-muted-foreground/50 hover:text-foreground hover:bg-background/80"
                  )}
                  title={t("filterTooltip")}
                >
                  <Filter className="size-3" />
                </Button>
              </PopoverTrigger>

              <PopoverContent
                align={align === 'start' ? 'start' : 'center'}
                sideOffset={6}
                dir={isRtl ? "rtl" : "ltr"}
                className="w-72 sm:w-80 p-3 bg-popover border border-border/60 shadow-xl rounded-2xl text-xs flex flex-col gap-2.5 rtl:text-end"
              >
                {/* Header Title & Sorting options */}
                <div className="flex flex-col gap-1 pb-2 border-b border-border/40">
                  <span className="font-bold text-foreground text-[11px] text-muted-foreground">
                    {title}
                  </span>

                  <div className="flex flex-col gap-0.5 mt-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSort(field, 'asc')}
                      className={cn(
                        "w-full flex items-center justify-between px-2 py-1.5 h-auto rounded-lg text-xs font-medium hover:bg-muted transition-colors cursor-pointer",
                        isSorted && sortDir === 'asc' && "text-primary font-bold bg-primary/10"
                      )}
                    >
                      <span className="flex items-center gap-1.5">
                        <ArrowUp className="size-3.5" />
                        {t("sortAsc")}
                      </span>
                      {isSorted && sortDir === 'asc' && <Check className="size-3.5" />}
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSort(field, 'desc')}
                      className={cn(
                        "w-full flex items-center justify-between px-2 py-1.5 h-auto rounded-lg text-xs font-medium hover:bg-muted transition-colors cursor-pointer",
                        isSorted && sortDir === 'desc' && "text-primary font-bold bg-primary/10"
                      )}
                    >
                      <span className="flex items-center gap-1.5">
                        <ArrowDown className="size-3.5" />
                        {t("sortDesc")}
                      </span>
                      {isSorted && sortDir === 'desc' && <Check className="size-3.5" />}
                    </Button>
                  </div>
                </div>

                {/* Custom Filter Body */}
                <div 
                  className="flex flex-col gap-1.5 max-h-60 overflow-y-auto custom-scrollbar px-2.5 py-1"
                  style={{ scrollbarGutter: 'stable' }}
                >
                  {children}
                </div>

                {/* Popover Footer: Clear column filter */}
                {isFiltered && (
                  <div className="pt-2 border-t border-border/40 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={onClear}
                      className="h-auto p-0 text-[11px] font-semibold text-destructive hover:underline hover:bg-transparent flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="size-3" />
                      <span>{t("clearColumnFilter")}</span>
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          ) : null}
        </div>
      </th>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-100/80 dark:bg-slate-900/40 border border-border/40 rounded-[2rem] p-3.5 sm:p-5 shadow-xs overflow-hidden max-w-[1440px] w-full mx-auto">
      
      {/* ── Top Header & Global Search Bar (Unified in 1 Streamlined Row) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-border/40 shrink-0">
        
        {/* Left Side: Title + Total Count + Search Bar directly beside it */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 flex-1 min-w-[280px]">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="size-9 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <TableProperties className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground leading-tight">
                {t("usersTable")}
              </h2>
              <p className="text-[11px] text-muted-foreground fa-num">
                {t("totalUsersCount", { count: filteredUsers.length })}
              </p>
            </div>
          </div>

          {/* Search Bar placed directly in front of the Title */}
          <div className="relative flex-1 max-w-xs sm:max-w-sm min-w-[180px]">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              type="search"
              name="admin_users_global_search"
              id="admin_users_global_search"
              autoComplete="off"
              data-lpignore="true"
              data-form-type="other"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder={t("searchUsersPlaceholder")}
              className="h-9 text-xs ps-8.5 pe-8 rounded-xl bg-background/90 dark:bg-card/90 border-border/50 focus-visible:ring-1 focus-visible:ring-primary/40 shadow-none transition-all"
            />
            {globalSearch && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setGlobalSearch("")}
                className="size-6 absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded-full cursor-pointer"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>

        </div>

        {/* Right Side: Default View, Clear Filters & 3-Dots Action Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Default View Button (دکمه بازنشانی به حالت دیفالت: کاربران اکتیو به ترتیب پرسنلی) */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetToDefault}
            className={cn(
              "h-9 px-3 rounded-xl border-border/50 text-xs font-semibold gap-1.5 transition-colors cursor-pointer shadow-2xs",
              isDefaultView
                ? "bg-primary/10 border-primary/30 text-primary font-bold hover:bg-primary/15"
                : "bg-background/80 hover:bg-background text-foreground"
            )}
            title={isRtl ? "حالت دیفالت (نمایش کاربران فعال بر اساس شماره پرسنلی)" : "Default View (Active staff sorted by ID)"}
          >
            <RotateCcw className="size-3 text-primary" />
            <span>{isRtl ? "حالت دیفالت" : "Default View"}</span>
          </Button>

          {/* Clear Filters Button (در حالت دیفالت نمایش داده نمی‌شود و غیرفعال است) */}
          {!isDefaultView && (
            <Button
              variant="outline"
              size="sm"
              onClick={clearAllFilters}
              className="h-9 px-3 rounded-xl border-destructive/30 text-destructive text-xs font-semibold gap-1.5 bg-destructive/5 hover:bg-destructive/10 transition-colors cursor-pointer"
              title={t("clearAllFilters")}
            >
              <RotateCcw className="size-3" />
              <span>{t("clearAllFilters")}</span>
              {activeFiltersCount > 0 && (
                <span className="size-4.5 rounded-full bg-destructive/20 text-destructive text-[10px] flex items-center justify-center fa-num font-bold ms-1">
                  {activeFiltersCount}
                </span>
              )}
            </Button>
          )}

          {/* Three-Dots Action Menu (شامل افزودن کاربر، ورود اکسل، خروجی اکسل/JSON و خروج اجباری) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 w-9 p-0 rounded-xl border-border/50 bg-background/80 hover:bg-background text-foreground transition-colors cursor-pointer shadow-2xs flex items-center justify-center"
                title={isRtl ? "عملیات و دسترسی‌های سریع" : "Actions Menu"}
              >
                <MoreVertical className="size-4 text-foreground/80" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-56 p-1.5 rounded-2xl border border-border/60 bg-popover shadow-xl z-50 text-xs"
            >
              {canEditModuleAccess && (
                <DropdownMenuItem
                  onClick={() => router.push("/admin/config")}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                >
                  <UserPlus className="size-4 text-primary" />
                  <span>{isRtl ? "افزودن کاربر جدید" : "Add User"}</span>
                </DropdownMenuItem>
              )}

              <DropdownMenuItem
                onClick={() => setIsImportModalOpen(true)}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-colors"
              >
                <Upload className="size-4 text-primary" />
                <span>{t("importPersonnel")}</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="my-1 bg-border/40" />

              <DropdownMenuItem
                onClick={handleExportExcel}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer font-medium text-foreground hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                <FileSpreadsheet className="size-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t("exportExcel")}</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={handleExportJson}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer font-medium text-foreground hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                <FileJson className="size-4 text-blue-600 dark:text-blue-400" />
                <span>{t("exportJson")}</span>
              </DropdownMenuItem>

              {canEditModuleAccess && (
                <>
                  <DropdownMenuSeparator className="my-1 bg-border/40" />
                  <DropdownMenuItem
                    onClick={() => setIsRevokeAllModalOpen(true)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <ShieldAlert className="size-4 text-rose-500" />
                    <span>{isRtl ? "خروج اجباری همگانی" : "Revoke All"}</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ── Summary KPI Metric Cards (اطلاعات کلی پرسنل: فعال، آنلاین، آفلاین، غیرفعال، کل) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 mt-3 shrink-0">
        
        {/* 1. پرسنل شاغل (فعال) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggleStatusMetricFilter('active')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleToggleStatusMetricFilter('active'); }}
          className={cn(
            "flex items-center justify-between p-2 sm:px-3 sm:py-2 rounded-2xl border transition-all cursor-pointer select-none shadow-2xs",
            colFilters.statuses.includes('active')
              ? "bg-emerald-500/15 border-emerald-500/50 ring-1 ring-emerald-500/30"
              : "bg-background/80 hover:bg-background border-border/50 hover:border-emerald-500/30"
          )}
          title={isRtl ? "پرسنل شاغل و فعال (کلیک برای فیلتر)" : "Active staff (Click to filter)"}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <UserCheck className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-[11px] font-semibold text-muted-foreground truncate">
                  {isRtl ? "شاغل (فعال)" : "Active"}
                </span>
              </div>
              <span className="block text-[10px] text-foreground/70 font-medium truncate">
                {isRtl ? "همکاری جاری" : "Employed"}
              </span>
            </div>
          </div>
          <span className="text-base sm:text-lg font-extrabold text-emerald-600 dark:text-emerald-400 fa-num ms-2">
            {userMetrics.active}
          </span>
        </div>

        {/* 2. آنلاین در سامانه */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggleStatusMetricFilter('online')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleToggleStatusMetricFilter('online'); }}
          className={cn(
            "flex items-center justify-between p-2 sm:px-3 sm:py-2 rounded-2xl border transition-all cursor-pointer select-none shadow-2xs",
            colFilters.statuses.includes('online')
              ? "bg-emerald-500/15 border-emerald-500/50 ring-1 ring-emerald-500/30"
              : "bg-background/80 hover:bg-background border-border/50 hover:border-emerald-500/30"
          )}
          title={isRtl ? "پرسنل هم‌اکنون آنلاین و فعال (کلیک برای فیلتر)" : "Currently online staff (Click to filter)"}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Activity className="size-4 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="text-[11px] font-semibold text-muted-foreground truncate">
                  {isRtl ? "آنلاین" : "Online"}
                </span>
              </div>
              <span className="block text-[10px] text-foreground/70 font-medium truncate">
                {isRtl ? "حضور فعال" : "Active Now"}
              </span>
            </div>
          </div>
          <span className="text-base sm:text-lg font-extrabold text-emerald-600 dark:text-emerald-400 fa-num ms-2">
            {userMetrics.online}
          </span>
        </div>

        {/* 3. آفلاین (شاغل و در حال همکاری) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggleStatusMetricFilter('offline')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleToggleStatusMetricFilter('offline'); }}
          className={cn(
            "flex items-center justify-between p-2 sm:px-3 sm:py-2 rounded-2xl border transition-all cursor-pointer select-none shadow-2xs",
            colFilters.statuses.includes('offline')
              ? "bg-slate-500/15 border-slate-500/50 ring-1 ring-slate-500/30"
              : "bg-background/80 hover:bg-background border-border/50 hover:border-slate-500/30"
          )}
          title={isRtl ? "پرسنل شاغل و در حال همکاری که هم‌اکنون آفلاین هستند (کلیک برای فیلتر)" : "Active collaboration staff currently offline (Click to filter)"}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-xl bg-slate-500/10 text-slate-600 dark:text-slate-400 flex items-center justify-center shrink-0">
              <Clock className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-slate-400 shrink-0" />
                <span className="text-[11px] font-semibold text-muted-foreground truncate">
                  {isRtl ? "آفلاین" : "Offline"}
                </span>
              </div>
              <span className="block text-[10px] text-foreground/70 font-medium truncate">
                {isRtl ? "در حال همکاری" : "Active Staff"}
              </span>
            </div>
          </div>
          <span className="text-base sm:text-lg font-extrabold text-slate-600 dark:text-slate-400 fa-num ms-2">
            {userMetrics.offline}
          </span>
        </div>

        {/* 4. قطع همکاری (غیرفعال) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleToggleStatusMetricFilter('inactive')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleToggleStatusMetricFilter('inactive'); }}
          className={cn(
            "flex items-center justify-between p-2 sm:px-3 sm:py-2 rounded-2xl border transition-all cursor-pointer select-none shadow-2xs",
            colFilters.statuses.includes('inactive')
              ? "bg-rose-500/15 border-rose-500/50 ring-1 ring-rose-500/30"
              : "bg-background/80 hover:bg-background border-border/50 hover:border-rose-500/30"
          )}
          title={isRtl ? "پرسنل غیرفعال و قطع همکاری (کلیک برای فیلتر)" : "Terminated / Inactive (Click to filter)"}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <UserX className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-rose-500 shrink-0" />
                <span className="text-[11px] font-semibold text-muted-foreground truncate">
                  {isRtl ? "قطع همکاری" : "Inactive"}
                </span>
              </div>
              <span className="block text-[10px] text-foreground/70 font-medium truncate">
                {isRtl ? "غیرفعال" : "Terminated"}
              </span>
            </div>
          </div>
          <span className="text-base sm:text-lg font-extrabold text-rose-600 dark:text-rose-400 fa-num ms-2">
            {userMetrics.inactive}
          </span>
        </div>

        {/* 5. کل پرسنل */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleClearStatusFilters}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClearStatusFilters(); }}
          className={cn(
            "flex items-center justify-between p-2 sm:px-3 sm:py-2 rounded-2xl border transition-all cursor-pointer select-none shadow-2xs",
            colFilters.statuses.length === 0
              ? "bg-primary/10 border-primary/40 ring-1 ring-primary/30"
              : "bg-background/80 hover:bg-background border-border/50 hover:border-border"
          )}
          title={isRtl ? "کل پرسنل ثبت‌شده در سامانه (کلیک برای نمایش همه)" : "Total registered personnel (Click to show all)"}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Users className="size-4" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold text-muted-foreground truncate">
                {isRtl ? "کل پرسنل" : "Total Staff"}
              </span>
              <span className="block text-[10px] text-foreground/70 font-medium truncate">
                {isRtl ? "تمام حساب‌ها" : "All Accounts"}
              </span>
            </div>
          </div>
          <span className="text-base sm:text-lg font-extrabold text-foreground fa-num ms-2">
            {userMetrics.total}
          </span>
        </div>

      </div>

      {/* ── Table Container with Perfect Rounded Fillet Corners & Stacking Isolation ── */}
      <div className="flex-1 min-h-0 overflow-auto custom-scrollbar border border-border/50 rounded-2xl bg-card shadow-inner mt-3.5 fa-num isolate">
        <table className="w-full text-sm text-start border-separate border-spacing-0 min-w-[850px]">
          
          {/* Distinct, High-Contrast Table Header */}
          <thead className="bg-slate-200/90 dark:bg-slate-800/95 sticky top-0 z-10 backdrop-blur-md border-b-2 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold shadow-xs rounded-t-2xl rounded-b-none">
            <tr>
              {/* ── Column 1: User ── */}
              {renderExcelHeader({
                title: t("userCol"),
                field: "name",
                align: "start",
                isFiltered:
                  colFilters.userRoles.length > 0 ||
                  colFilters.userNameQuery.trim().length > 0 ||
                  Boolean(colFilters.alphabetLetter) ||
                  colFilters.positionFilter !== "all",
                onClear: () =>
                  setColFilters(prev => ({
                    ...prev,
                    userRoles: [],
                    userNameQuery: "",
                    alphabetLetter: "",
                    positionFilter: "all",
                  })),
                children: (
                  <div className="flex flex-col gap-2 min-w-[272px]">
                    {/* Alphabetical Sort & Letter Filter */}
                    <div className="flex flex-col gap-1.5 pb-2 border-b border-border/40">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground/80 text-[10px]">
                          {isRtl ? "فیلتر الفبا" : "Alphabet Filter"}
                        </span>
                        {colFilters.alphabetLetter && (
                          <button
                            type="button"
                            onClick={() => setColFilters(prev => ({ ...prev, alphabetLetter: "" }))}
                            className="text-[10px] text-destructive hover:underline cursor-pointer"
                          >
                            {isRtl ? "حذف فیلتر الفبا" : "Clear Letter"}
                          </button>
                        )}
                      </div>

                      {/* Alphabet Letters Grid (All letters visible without scroll) */}
                      <div className="grid grid-cols-8 gap-1 p-1.5 bg-muted/40 rounded-xl border border-border/30">
                        {(isRtl ? PERSIAN_ALPHABET : ENGLISH_ALPHABET).map((char) => {
                          const isCharSelected = colFilters.alphabetLetter === char;
                          return (
                            <button
                              key={char}
                              type="button"
                              onClick={() => {
                                setColFilters(prev => ({
                                  ...prev,
                                  alphabetLetter: isCharSelected ? "" : char
                                }));
                              }}
                              className={cn(
                                "h-6 min-w-6 px-1 text-[10px] font-bold rounded-md flex items-center justify-center transition-all cursor-pointer",
                                isCharSelected
                                  ? "bg-primary text-primary-foreground shadow-xs scale-105"
                                  : "hover:bg-primary/10 text-muted-foreground hover:text-foreground"
                              )}
                              title={isRtl ? `فیلتر حرف ${char}` : `Filter by letter ${char}`}
                            >
                              {char}
                            </button>
                          );
                        })}
                      </div>

                      {/* Quick Alphabetical Sort Toggle */}
                      <Button
                        type="button"
                        variant={sortState.field === "name" ? "secondary" : "ghost"}
                        size="xs"
                        onClick={() => handleSort("name")}
                        className="w-full justify-between h-7 text-[11px] font-semibold rounded-lg mt-0.5 cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5">
                          <ArrowUpDown className="size-3 text-primary" />
                          <span>{isRtl ? "مرتب‌سازی بر اساس الفبا" : "Sort Alphabetically"}</span>
                        </span>
                        {sortState.field === "name" && (
                          sortState.direction === "asc" ? <ArrowUp className="size-3 text-primary" /> : <ArrowDown className="size-3 text-primary" />
                        )}
                      </Button>
                    </div>

                    <div className="relative">
                      <Search className="absolute start-2 top-1/2 -translate-y-1/2 size-3 text-muted-foreground" />
                      <Input
                        type="search"
                        name="admin_users_col_name_filter"
                        id="admin_users_col_name_filter"
                        autoComplete="off"
                        data-lpignore="true"
                        data-form-type="other"
                        value={colFilters.userNameQuery}
                        onChange={(e) => setColFilters(prev => ({ ...prev, userNameQuery: e.target.value }))}
                        placeholder={t("searchInColumn")}
                        className="h-7 text-[11px] ps-6 pe-2 rounded-md bg-muted/50 border-border/40"
                      />
                    </div>

                    {/* Organizational Position Filter (نقش سازمانی) */}
                    <div className="flex flex-col gap-1 pb-2 border-b border-border/40">
                      <span className="font-semibold text-foreground/80 text-[10px]">
                        {isRtl ? "نقش سازمانی" : "Organizational Position"}
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {[
                          { key: "all" as const, label: isRtl ? "همه" : "All", count: users.length },
                          { key: "with_pos" as const, label: isRtl ? "دارای سمت" : "Assigned", count: positionMetrics.withPos },
                          { key: "without_pos" as const, label: isRtl ? "بدون سمت" : "None", count: positionMetrics.withoutPos },
                        ].map((item) => {
                          const isSelected = colFilters.positionFilter === item.key;
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => setColFilters(prev => ({ ...prev, positionFilter: item.key }))}
                              className={cn(
                                "px-1.5 py-1 rounded-lg text-[10px] font-semibold flex items-center justify-between gap-1 border transition-colors cursor-pointer",
                                isSelected
                                  ? "bg-primary/10 text-primary border-primary/35"
                                  : "bg-background/70 hover:bg-muted/60 text-foreground border-border/40"
                              )}
                            >
                              <span className="truncate">{item.label}</span>
                              <span className="text-[9px] text-muted-foreground font-mono fa-num">{item.count}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <span className="font-semibold text-foreground/80 text-[10px]">
                      {isRtl ? "نقش سیستمی" : "System Role"}
                    </span>
                    {(['superadmin', 'admin', 'dept_admin', 'office_admin', 'manager', 'engineer', 'staff', 'customer', 'user'] as const)
                      .filter(r => {
                        if (currentUser?.role === 'superadmin') return true;
                        if (currentUser?.role === 'admin') return r !== 'superadmin';
                        return r !== 'superadmin' && r !== 'admin';
                      })
                      .map(role => (
                      <label key={role} className="flex items-center gap-2 cursor-pointer py-1 px-1.5 rounded-lg hover:bg-muted/60 transition-colors">
                        <Checkbox
                          checked={colFilters.userRoles.includes(role)}
                          onCheckedChange={() => setColFilters(prev => ({
                            ...prev,
                            userRoles: toggleArrayItem(prev.userRoles, role)
                          }))}
                        />
                        <span>{getRoleLabel(role)}</span>
                      </label>
                    ))}
                  </div>
                )
              })}

              {/* ── Column 2: Personnel Code (شماره پرسنلی) ── */}
              {renderExcelHeader({
                title: isRtl ? "کد پرسنلی" : "ID",
                field: "personnelCode" as any,
                align: "center",
                className: "w-[80px]",
                isFiltered: false,
                onClear: () => {},
                children: null,
              })}

              {/* ── Column 3: EXT (ستون داخلی بعد از کد پرسنلی) ── */}
              {renderExcelHeader({
                title: isRtl ? "داخلی" : "EXT.",
                field: "extensionNumber" as any,
                align: "center",
                className: "w-[58px]",
                isFiltered: colFilters.extFilter !== "all",
                onClear: () => setColFilters(prev => ({ ...prev, extFilter: "all" })),
                children: (
                  <div className="flex flex-col gap-2 min-w-[170px]">
                    <span className="font-semibold text-foreground/80 text-[10px] uppercase tracking-wider font-mono">
                      {isRtl ? "شماره داخلی" : "Extension (EXT)"}
                    </span>
                    <div className="space-y-1">
                      {[
                        { key: "all" as const, label: isRtl ? "همه کاربران" : "All Users", count: users.length },
                        { key: "with_ext" as const, label: isRtl ? "دارای داخلی" : "With Extension", count: extMetrics.withExt },
                        { key: "without_ext" as const, label: isRtl ? "ندارد (بدون داخلی)" : "No Extension", count: extMetrics.withoutExt },
                      ].map((item) => {
                        const isSelected = colFilters.extFilter === item.key;
                        return (
                          <label
                            key={item.key}
                            onClick={() => setColFilters(prev => ({ ...prev, extFilter: item.key }))}
                            className={cn(
                              "flex items-center justify-between gap-2.5 cursor-pointer py-1.5 px-2 rounded-xl text-xs transition-colors",
                              isSelected
                                ? "bg-primary/10 text-primary font-bold border border-primary/25"
                                : "hover:bg-muted/60 text-foreground"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <div
                                className={cn(
                                  "size-3.5 rounded-full border flex items-center justify-center shrink-0",
                                  isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border"
                                )}
                              >
                                {isSelected && <div className="size-1.5 rounded-full bg-background" />}
                              </div>
                              <span className="truncate">{item.label}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono px-1.5 py-0.5 rounded bg-muted/80 fa-num shrink-0">
                              {item.count}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ),
              })}

              {/* ── Column 4: Contract Type (نوع قرارداد) ── */}
              {renderExcelHeader({
                title: isRtl ? "نوع قرارداد" : "Contract Type",
                field: "contractType" as any,
                align: "start",
                className: "w-[95px]",
                isFiltered: colFilters.contractTypes.length > 0,
                onClear: () => setColFilters(prev => ({ ...prev, contractTypes: [] })),
                children: (
                  <div className="flex flex-col gap-1.5 min-w-[160px]">
                    <span className="font-semibold text-foreground/80 text-[10px]">{t("filterValues")}</span>
                    {CONTRACT_TYPE_OPTIONS.map(opt => {
                      const isChecked = colFilters.contractTypes.includes(opt.key);
                      return (
                        <label key={opt.key} className="flex items-center justify-between gap-2.5 cursor-pointer py-1 px-1.5 rounded-lg hover:bg-muted/60 transition-colors">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => setColFilters(prev => ({
                                ...prev,
                                contractTypes: toggleArrayItem(prev.contractTypes, opt.key)
                              }))}
                            />
                            <span className="truncate">{isRtl ? opt.labelFa : opt.labelEn}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono shrink-0 px-1.5 py-0.5 rounded bg-muted/80 fa-num">
                            {contractTypeCounts[opt.key] || 0}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )
              })}

              {/* ── Column 5: Direct Manager & Department (مدیر مستقیم و دپارتمان) ── */}
              {renderExcelHeader({
                title: isRtl ? "مدیر / دپارتمان" : "Manager / Dept",
                field: "directManager" as any,
                align: "start",
                className: "w-[130px]",
                isFiltered: colFilters.departments.length > 0,
                onClear: () => setColFilters(prev => ({ ...prev, departments: [] })),
                children: (
                  <div className="flex flex-col gap-1.5 min-w-[170px]">
                    <span className="font-semibold text-foreground/80 text-[10px]">{t("department")}</span>
                    {uniqueDepartments.map(dep => {
                      const depName = getLocalizedDepartmentName(dep, locale);
                      return (
                        <label key={dep} className="flex items-center justify-between gap-2.5 cursor-pointer py-1 px-1.5 rounded-lg hover:bg-muted/60 transition-colors">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <Checkbox
                              checked={colFilters.departments.includes(dep)}
                              onCheckedChange={() => setColFilters(prev => ({
                                ...prev,
                                departments: toggleArrayItem(prev.departments, dep)
                              }))}
                            />
                            <span className="truncate">{depName}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono shrink-0 px-1.5 py-0.5 rounded bg-muted/80 fa-num">
                            {departmentCounts[dep] || 0}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )
              })}

              {/* ── Column 6: Location (لوکیشن: کارخانه و دفتر) ── */}
              {renderExcelHeader({
                title: isRtl ? "لوکیشن" : "Location",
                field: "workLocation",
                align: "start",
                className: "w-[75px]",
                isFiltered: colFilters.workLocations.length > 0,
                onClear: () => setColFilters(prev => ({ ...prev, workLocations: [] })),
                children: (
                  <div className="flex flex-col gap-1.5 min-w-[150px]">
                    <span className="font-semibold text-foreground/80 text-[10px]">{t("filterValues")}</span>
                    {workLocationOptions.map(opt => {
                      const Icon = opt.icon;
                      return (
                        <label key={opt.key} className="flex items-center justify-between gap-2.5 cursor-pointer py-1 px-1.5 rounded-lg hover:bg-muted/60 transition-colors">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <Checkbox
                              checked={colFilters.workLocations.includes(opt.key)}
                              onCheckedChange={() => setColFilters(prev => ({
                                ...prev,
                                workLocations: toggleArrayItem(prev.workLocations, opt.key)
                              }))}
                            />
                            <Icon className="size-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate">{isRtl ? opt.labelFa : opt.labelEn}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono shrink-0 px-1.5 py-0.5 rounded bg-muted/80 fa-num">
                            {workLocationCounts[opt.key] || 0}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )
              })}

              {/* ── Column 7: Contact (تلفن و ایمیل) ── */}
              {renderExcelHeader({
                title: t("contactCol"),
                field: "phone",
                align: "start",
                className: "w-[145px]",
                isFiltered: colFilters.phoneFilter !== "all" || colFilters.emailFilter !== "all" || colFilters.hasPhoneOnly,
                onClear: () => setColFilters(prev => ({ ...prev, phoneFilter: "all", hasPhoneOnly: false, emailFilter: "all", hasEmailOnly: false })),
                children: (
                  <div className="flex flex-col gap-2 min-w-[210px]">
                    <span className="font-semibold text-foreground/80 text-[10px] uppercase tracking-wider font-mono">
                      {isRtl ? "ایمیل سازمانی" : "Corporate Email"}
                    </span>
                    <div className="space-y-1">
                      {[
                        { key: "all" as const, label: isRtl ? "همه کاربران" : "All Users", count: users.length },
                        { key: "with_email" as const, label: isRtl ? "دارای ایمیل سازمانی" : "With Corporate Email", count: contactMetrics.withEmail },
                        { key: "without_email" as const, label: isRtl ? "بدون ایمیل سازمانی" : "No Corporate Email", count: contactMetrics.withoutEmail },
                      ].map((item) => {
                        const isSelected = colFilters.emailFilter === item.key;
                        return (
                          <label
                            key={item.key}
                            onClick={() => setColFilters(prev => ({ ...prev, emailFilter: item.key }))}
                            className={cn(
                              "flex items-center justify-between gap-2.5 cursor-pointer py-1.5 px-2 rounded-xl text-xs transition-colors",
                              isSelected
                                ? "bg-primary/10 text-primary font-bold border border-primary/25"
                                : "hover:bg-muted/60 text-foreground"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <div
                                className={cn(
                                  "size-3.5 rounded-full border flex items-center justify-center shrink-0",
                                  isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border"
                                )}
                              >
                                {isSelected && <div className="size-1.5 rounded-full bg-background" />}
                              </div>
                              <span className="truncate">{item.label}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono px-1.5 py-0.5 rounded bg-muted/80 fa-num shrink-0">
                              {item.count}
                            </span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-border/40 space-y-1">
                      <span className="font-semibold text-foreground/80 text-[10px] uppercase tracking-wider font-mono block">
                        {isRtl ? "شماره تماس" : "Phone Number"}
                      </span>
                      <div className="space-y-1">
                        {[
                          { key: "all" as const, label: isRtl ? "همه کاربران" : "All Users", count: users.length },
                          { key: "with_phone" as const, label: isRtl ? "دارای شماره تماس" : "With Phone Number", count: contactMetrics.withPhone },
                          { key: "without_phone" as const, label: isRtl ? "بدون شماره تماس" : "No Phone Number", count: contactMetrics.withoutPhone },
                        ].map((item) => {
                          const isSelected = colFilters.phoneFilter === item.key;
                          return (
                            <label
                              key={item.key}
                              onClick={() => setColFilters(prev => ({ ...prev, phoneFilter: item.key }))}
                              className={cn(
                                "flex items-center justify-between gap-2.5 cursor-pointer py-1.5 px-2 rounded-xl text-xs transition-colors",
                                isSelected
                                  ? "bg-primary/10 text-primary font-bold border border-primary/25"
                                  : "hover:bg-muted/60 text-foreground"
                              )}
                            >
                              <div className="flex items-center gap-2">
                                <div
                                  className={cn(
                                    "size-3.5 rounded-full border flex items-center justify-center shrink-0",
                                    isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border"
                                  )}
                                >
                                  {isSelected && <div className="size-1.5 rounded-full bg-background" />}
                                </div>
                                <span className="truncate">{item.label}</span>
                              </div>
                              <span className="text-[10px] text-muted-foreground font-mono px-1.5 py-0.5 rounded bg-muted/80 fa-num shrink-0">
                                {item.count}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )
              })}

              {/* ── Column 8: Tenure (روزهای سابقه) ── */}
              {renderExcelHeader({
                title: isRtl ? "سابقه" : "Tenure",
                field: "daysInCompany",
                align: "center",
                className: "w-[58px]",
                isFiltered: colFilters.tenureRanges.length > 0,
                onClear: () => setColFilters(prev => ({ ...prev, tenureRanges: [] })),
                children: (
                  <div className="flex flex-col gap-1.5">
                    <span className="font-semibold text-foreground/80 text-[10px]">{t("filterValues")}</span>
                    {[
                      { key: 'ge300', label: t("tenureGe300") },
                      { key: '100to300', label: t("tenure100to300") },
                      { key: 'lt100', label: t("tenureLt100") }
                    ].map(item => (
                      <label key={item.key} className="flex items-center gap-2 cursor-pointer py-1 px-1.5 rounded-lg hover:bg-muted/60 transition-colors">
                        <Checkbox
                          checked={colFilters.tenureRanges.includes(item.key)}
                          onCheckedChange={() => setColFilters(prev => ({
                            ...prev,
                            tenureRanges: toggleArrayItem(prev.tenureRanges, item.key)
                          }))}
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                )
              })}

              {/* ── Column 9: Status ── */}
              {renderExcelHeader({
                title: t("statusCol"),
                field: "status",
                align: "start",
                className: "w-[95px]",
                isFiltered: colFilters.statuses.length > 0,
                onClear: () => setColFilters(prev => ({ ...prev, statuses: [] })),
                children: (
                  <div className="flex flex-col gap-1.5">
                    <span className="font-semibold text-foreground/80 text-[10px]">{t("filterValues")}</span>
                    {[
                      { key: 'active', label: isRtl ? "شاغل (فعال)" : "Active Staff", dot: "bg-emerald-500" },
                      { key: 'inactive', label: isRtl ? "قطع همکاری (غیرفعال)" : "Terminated / Inactive", dot: "bg-rose-500" },
                      { key: 'online', label: t("online"), dot: "bg-emerald-500" },
                      { key: 'offline', label: t("offline"), dot: "bg-slate-400" }
                    ].map(item => (
                      <label key={item.key} className="flex items-center gap-2 cursor-pointer py-1 px-1.5 rounded-lg hover:bg-muted/60 transition-colors">
                        <Checkbox
                          checked={colFilters.statuses.includes(item.key)}
                          onCheckedChange={() => setColFilters(prev => ({
                            ...prev,
                            statuses: toggleArrayItem(prev.statuses, item.key)
                          }))}
                        />
                        <div className="flex items-center gap-1.5">
                          <span className={cn("size-2 rounded-full", item.dot)} />
                          <span>{item.label}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                )
              })}
            </tr>
          </thead>

          {filteredUsers.length === 0 ? (
            <tbody className="divide-y divide-border/20">
              <tr>
                <td colSpan={9} className="py-16 text-center text-muted-foreground text-xs">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <AlertCircle className="size-6 text-muted-foreground/60" />
                    <span>{t("noUsersFound")}</span>
                    {activeFiltersCount > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearAllFilters}
                        className="mt-1 text-xs text-primary hover:underline cursor-pointer"
                      >
                        {t("clearAllFilters")}
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            filteredUsers.slice(0, displayLimit).map((user) => {
              const isSelected = selectedUser?.id === user.id;
              const wf = user.workingFormat || { office: 25, factory: 25, mission: 25, leave: 25 };
              const departmentDisplayName = getLocalizedDepartmentName(user.department, locale);
              const jobTitleDisplayName = getLocalizedJobTitle(user.jobTitle || (user as any).jobPosition, user.department, locale, user.orgPositionId);
              const directManagerDisplayName = getLocalizedDirectManagerName((user as any).directManager || user.manager, users, locale);

              const isAccordionOpen = activeAccordion?.userId === user.id;
              const isTrayOpen = openTrayUserId === user.id;
              const isRowActive = isAccordionOpen || isTrayOpen;

              // Determine presence & employment status badge on avatar (Online, Offline, Active, Deactivated)
              const getAvatarStatusBadge = () => {
                const isCurrent = checkIsCurrentUser(user);
                const isUserInactive = user.accountStatus === 'inactive' || user.employmentStatus === 'قطع همکاری' || user.status === 'inactive';
                const isUserOnline = !isUserInactive && (isCurrent || user.status === 'online' || Boolean(user.isOnline));

                if (isUserInactive) {
                  return {
                    colorClass: "bg-rose-500 shadow-rose-500/30",
                    isOnline: false,
                    isInactive: true,
                    label: isRtl ? "قطع همکاری (غیرفعال)" : "Inactive / Deactivated",
                    tooltip: isRtl ? "وضعیت حساب: غیرفعال و قطع همکاری" : "Status: Deactivated / Inactive",
                  };
                }

                if (isUserOnline) {
                  return {
                    colorClass: "bg-emerald-500 shadow-emerald-500/40",
                    isOnline: true,
                    isInactive: false,
                    label: isRtl ? "آنلاین (حضور فعال)" : "Online (Active Now)",
                    tooltip: isRtl ? "وضعیت حساب: شاغل (آنلاین در سامانه)" : "Status: Active & Online",
                  };
                }

                return {
                  colorClass: "bg-slate-400 dark:bg-slate-500 shadow-slate-500/20",
                  isOnline: false,
                  isInactive: false,
                  label: isRtl ? "آفلاین (شاغل)" : "Offline",
                  tooltip: isRtl ? "وضعیت حساب: شاغل (آفلاین)" : "Status: Active (Offline)",
                };
              };
              const avatarStatusBadge = getAvatarStatusBadge();

              const enName = (user.firstName || user.lastName)
                ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
                : (user.fullName || user.name || user.email?.split('@')[0] || "-");

              const faName = (user.firstNameFa || user.lastNameFa)
                ? `${user.firstNameFa || ''} ${user.lastNameFa || ''}`.trim()
                : (user.fullNameFa || user.name || enName);

              const userDisplayName = formatPersonName(isRtl ? faName : enName, locale);

              // Initial letter tailored to current locale (Persian vs English)
              const getInitialLetter = () => {
                if (isRtl) {
                  if (user.firstNameFa?.trim()) return user.firstNameFa.trim().charAt(0);
                  const match = userDisplayName.match(/[\u0600-\u06FF]/);
                  return match ? match[0] : (userDisplayName.trim().charAt(0) || "ک");
                } else {
                  if (user.firstName?.trim()) return user.firstName.trim().charAt(0).toUpperCase();
                  const match = userDisplayName.match(/[a-zA-Z]/);
                  return match ? match[0].toUpperCase() : (userDisplayName.trim().charAt(0) || "U").toUpperCase();
                }
              };
              const userInitial = getInitialLetter();
              const avatarBg = getUserAvatarColor(user);

              return (
                <tbody
                  key={user.id}
                  className="group/row"
                >
                    
                    {/* ── 1. Main User Data Row ── */}
                    <tr
                      onClick={() => {
                        setSelectedUser(user);
                        setOpenTrayUserId(prev => prev === user.id ? null : user.id);
                        if (activeAccordion && activeAccordion.userId !== user.id) {
                          setActiveAccordion(null);
                        }
                      }}
                      className={cn(
                        "transition-colors duration-150 group cursor-pointer",
                        isRowActive
                          ? "bg-primary/[0.08] dark:bg-primary/20 [&>td]:border-b [&>td]:border-primary/25 dark:[&>td]:border-primary/35 [&>td]:relative [&>td]:z-20"
                          : "bg-card hover:bg-slate-50/80 dark:hover:bg-slate-800/40 [&>td]:border-b [&>td]:border-border/30"
                      )}
                    >
                      {/* Column 1: User (خط اول: نام بولد / خط دوم: مدرک تحصیلی) */}
                      <td className="py-2.5 px-2.5 text-start align-middle">
                        <div className="flex items-center gap-2.5">
                          {/* Avatar with unclipped location tag (ring removed) */}
                          <div className="relative size-9 shrink-0 rounded-full flex items-center justify-center">
                            {user.avatar || (user as any).photoUrl || (user as any).imageUrl ? (
                              <img
                                src={user.avatar || (user as any).photoUrl || (user as any).imageUrl}
                                alt={userDisplayName}
                                className="size-full rounded-full object-cover select-none shadow-xs border border-white/20 dark:border-white/10"
                              />
                            ) : (
                              <div 
                                className="size-full rounded-full flex items-center justify-center select-none shadow-xs text-white font-bold text-xs border border-white/20 dark:border-white/10"
                                style={{ backgroundColor: avatarBg }}
                              >
                                <span className="leading-none">{userInitial}</span>
                              </div>
                            )}
                            <span
                              className={cn(
                                "absolute -bottom-0.5 -end-0.5 size-3 rounded-full border-2 border-background z-10 pointer-events-none shadow-2xs transition-all flex items-center justify-center",
                                avatarStatusBadge.colorClass
                              )}
                              title={avatarStatusBadge.tooltip}
                            >
                              {avatarStatusBadge.isOnline && (
                                <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                              )}
                            </span>
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-xs text-foreground truncate max-w-[160px] leading-snug">
                              {userDisplayName}
                            </span>
                            {(() => {
                              const rawPos = (user.jobTitle || user.jobPosition || "").trim();
                              const extraList = Array.isArray(user.extraPositions) ? user.extraPositions : [];
                              const primaryRole = user.orgPositionId?.trim()
                                ? getOrganizationRoleByIdOrCode(user.orgPositionId)
                                : rawPos
                                ? resolveOrganizationRole(rawPos, user.department)
                                : undefined;

                              const allRoleLabels = Array.from(
                                new Set(
                                  [
                                    ...(primaryRole ? [isRtl ? primaryRole.titleFa : primaryRole.titleEn] : []),
                                    ...extraList
                                      .map((ep) => {
                                        const r = ep?.roleId?.trim()
                                          ? getOrganizationRoleByIdOrCode(ep.roleId)
                                          : ep?.position?.trim()
                                          ? resolveOrganizationRole(ep.position, ep.department)
                                          : undefined;
                                        return r ? (isRtl ? r.titleFa : r.titleEn) : "";
                                      })
                                      .filter(Boolean),
                                  ].filter((lbl) => lbl && lbl !== "-")
                                )
                              );

                              if (allRoleLabels.length === 0) {
                                return (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openQuickPositionModal(user);
                                    }}
                                    title={
                                      rawPos
                                        ? isRtl
                                          ? `بدون کد یکتا (عنوان قبلی: ${rawPos}) • کلیک برای تعریف سمت`
                                          : `No unique org code (legacy: ${rawPos}) • Click to assign`
                                        : isRtl
                                        ? "کلیک برای تعریف سمت"
                                        : "Click to assign position"
                                    }
                                    className="inline-flex items-center gap-1 self-start text-[10px] font-semibold text-amber-700 dark:text-amber-300 hover:underline mt-0.5 cursor-pointer"
                                  >
                                    <Plus className="size-2.5" />
                                    <span>{isRtl ? "بدون سمت" : "No Position"}</span>
                                  </button>
                                );
                              }
                              const combinedRolesText = allRoleLabels.join(" / ");
                              return (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openQuickPositionModal(user);
                                  }}
                                  className="inline-flex items-center gap-1 self-start text-start text-[11px] text-muted-foreground hover:text-primary truncate max-w-[185px] font-normal leading-tight mt-0.5 cursor-pointer transition-colors"
                                  title={isRtl ? `${combinedRolesText} (کلیک برای تغییر سمت)` : `${combinedRolesText} (Click to change)`}
                                >
                                  <span className="truncate">{combinedRolesText}</span>
                                </button>
                              );
                            })()}
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Personnel Code (شماره پرسنلی) */}
                      <td className="py-2.5 px-1.5 text-center align-middle w-[80px]">
                        {((user as any).personnelCode || user.employeeId) ? (
                          <span 
                            className={cn(
                              "inline-flex items-center justify-center font-mono font-bold text-xs px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 shadow-2xs",
                              isRtl && "fa-num"
                            )}
                            dir="ltr"
                          >
                            {(user as any).personnelCode || user.employeeId}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground/40 font-mono">-</span>
                        )}
                      </td>

                      {/* Column 3: EXT (داخلی) */}
                      <td className="py-2.5 px-1.5 text-center align-middle w-[58px]">
                        {(() => {
                          const rawExt = user.extensionNumber ? String(user.extensionNumber).trim() : "";
                          const hasExt = Boolean(rawExt && rawExt !== "--" && rawExt !== "-" && rawExt.toLowerCase() !== "null" && rawExt.toLowerCase() !== "none");
                          if (hasExt) {
                            return (
                              <span 
                                className={cn(
                                  "inline-flex items-center justify-center font-mono font-bold text-xs px-2 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20 shadow-2xs",
                                  isRtl && "fa-num"
                                )}
                                dir="ltr"
                              >
                                {rawExt}
                              </span>
                            );
                          }
                          return (
                            <span className="text-[10px] text-muted-foreground/60 font-medium">
                              {isRtl ? "ندارد" : "None"}
                            </span>
                          );
                        })()}
                      </td>

                      {/* Column 4: Contract Type (نوع قرارداد) */}
                      <td className="py-2.5 px-2 text-start align-middle w-[95px]">
                        {(() => {
                          const contractKey = normalizeContractTypeKey(user.contractType);
                          const opt = CONTRACT_TYPE_OPTIONS.find(o => o.key === contractKey) || CONTRACT_TYPE_OPTIONS[0];
                          const displayLabel = isRtl ? opt.labelFa : opt.labelEn;
                          return (
                            <span
                              className={cn(
                                "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border shadow-2xs select-none max-w-[130px]",
                                opt.badgeClass
                              )}
                              title={displayLabel}
                            >
                              <span className="truncate">{displayLabel}</span>
                            </span>
                          );
                        })()}
                      </td>

                      {/* Column 5: Direct Manager & Department (بالا اسم مدیر و زیرش دپارتمان) */}
                      <td className="py-2.5 px-2.5 text-start align-middle w-[130px]">
                        <div className="flex flex-col min-w-0">
                          <span 
                            className="text-xs font-bold text-foreground truncate max-w-[135px] leading-snug" 
                            title={directManagerDisplayName}
                          >
                            {directManagerDisplayName}
                          </span>
                          <span 
                            className="text-[10px] font-medium text-muted-foreground truncate max-w-[135px] leading-tight mt-0.5" 
                            title={departmentDisplayName}
                          >
                            {departmentDisplayName}
                          </span>
                        </div>
                      </td>

                      {/* Column 6: Location (لوکیشن: کارخانه و دفتر - فشرده و کم‌عرض) */}
                      <td className="py-2.5 px-1.5 text-start align-middle w-[75px]">
                        {(() => {
                          const locKey = getSimplifiedLocationKey(user.workLocation);
                          const isFactory = locKey === "factory";
                          const displayLabel = isFactory 
                            ? (isRtl ? "کارخانه" : "Factory") 
                            : (isRtl ? "دفتر" : "Office");
                          const badgeClass = isFactory
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
                            : "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25";

                          return (
                            <span
                              className={cn(
                                "inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-semibold border shadow-2xs select-none truncate max-w-[70px]",
                                badgeClass
                              )}
                              title={displayLabel}
                            >
                              <span className="truncate">{displayLabel}</span>
                            </span>
                          );
                        })()}
                      </td>

                      {/* Column 7: Contact (تلفن و ایمیل) */}
                      <td className="py-2.5 px-2 text-start align-middle w-[145px]">
                        <div className="flex flex-col items-start text-start min-w-0" dir="ltr">
                          {(() => {
                            const formattedPhone = formatPhoneNumber(user.phone || user.mobile);
                            const hasValidPhone = formattedPhone !== "-";
                            const emailDisplay = formatCorporateEmailDisplay(user.email, isRtl);

                            return (
                              <>
                                {hasValidPhone ? (
                                  <span
                                    className="text-xs font-semibold text-foreground tracking-normal select-all leading-snug"
                                    title={formattedPhone}
                                  >
                                    {formattedPhone}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-muted-foreground/60 italic font-normal leading-snug">
                                    {isRtl ? "بدون شماره تماس" : "No Phone Number"}
                                  </span>
                                )}

                                {!emailDisplay.isPlaceholder ? (
                                  <a
                                    href={`mailto:${user.email}`}
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-[11px] text-muted-foreground hover:text-primary transition-colors truncate max-w-[145px] font-normal leading-tight mt-0.5"
                                    title={user.email}
                                  >
                                    {user.email}
                                  </a>
                                ) : (
                                  <span
                                    className="text-[10px] text-muted-foreground/70 font-normal italic leading-tight mt-0.5 truncate max-w-[145px]"
                                    title={emailDisplay.displayText}
                                  >
                                    {emailDisplay.displayText}
                                  </span>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      </td>

                      {/* Column 8: Tenure (روزهای سابقه) */}
                      <td className="py-2.5 px-1.5 text-center align-middle w-[58px]">
                        <span className={cn("text-xs font-bold text-foreground font-mono leading-none", isRtl && "fa-num")}>
                          {user.daysInCompany || 0}
                        </span>
                      </td>

                      {/* Column 9: Status (وضعیت اشتغال / قطع همکاری و آنلاین بودن) */}
                      <td className="py-2.5 px-2 text-start align-middle w-[95px]">
                        {(() => {
                          const isInactive = user.accountStatus === 'inactive' || user.employmentStatus === 'قطع همکاری';
                          if (isInactive) {
                            return (
                              <div className="flex items-center">
                                <span
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 select-none shadow-2xs"
                                  title={isRtl ? "پرسنل غیرفعال / خاتمه همکاری" : "Terminated / Inactive Staff"}
                                >
                                  <span className="size-2 rounded-full bg-rose-500 shrink-0" />
                                  <span>{isRtl ? "قطع همکاری" : "Inactive"}</span>
                                </span>
                              </div>
                            );
                          }

                          const isCurrent = checkIsCurrentUser(user);
                          const isOnline = isCurrent || user.status === 'online' || Boolean(user.isOnline);

                          return (
                            <div className="flex items-center">
                              {isOnline ? (
                                <span
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-2xs select-none"
                                  title={isRtl ? "کاربر هم‌اکنون در سامانه آنلاین و فعال است" : "User is active and online in the system"}
                                >
                                  <span className="relative flex size-2 shrink-0">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                    <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
                                  </span>
                                  <span>{t("online")}</span>
                                  <span className="text-[11px] font-normal opacity-90 fa-num">
                                    ({formatOnlineDuration(user.onlineSince || user.lastSeenAt, isRtl)})
                                  </span>
                                </span>
                              ) : (
                                <span
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-muted/70 text-muted-foreground border border-border/60 select-none"
                                  title={user.lastSeenAt ? (isRtl ? `آخرین فعالیت: ${formatLastSeen(user.lastSeenAt, isRtl)}` : `Last active: ${formatLastSeen(user.lastSeenAt, isRtl)}`) : undefined}
                                >
                                  <span className="size-2 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0" />
                                  <span>{t("offline")}</span>
                                  {user.lastSeenAt && (
                                    <span className="text-[11px] opacity-80 fa-num">
                                      ({formatLastSeen(user.lastSeenAt, isRtl)})
                                    </span>
                                  )}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                    </tr>

                    {/* ── 2. Paper Pull-out & Folder Tab (سمت راست در فارسی، سمت چپ در انگلیسی) ── */}
                    <tr className="border-0 relative z-0">
                      <td colSpan={9} className="p-0 border-0">
                        <div 
                          className={cn(
                            "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
                            isAccordionOpen || isTrayOpen
                              ? "grid-rows-[1fr] opacity-100" 
                              : "grid-rows-[0fr] opacity-0 pointer-events-none"
                          )}
                        >
                          <div className="overflow-hidden min-h-0">
                            <div 
                              className={cn(
                                "w-full flex flex-col px-3 sm:px-4 relative",
                                isRtl ? "items-end" : "items-start",
                                isAccordionOpen ? "pb-4" : "pb-2.5"
                              )} 
                              dir="ltr"
                            >
                              {/* ── Fixed Continuous Bottom Shadow across the whole row ── */}
                              <div className="w-full h-1.5 bg-gradient-to-b from-slate-900/[0.06] dark:from-black/30 to-transparent pointer-events-none absolute top-0 inset-x-0 z-10" />

                          {/* ── A. Content Container on Top (فول واید هم‌اندازه سطر، بدون فیلت در بالا) ── */}
                          <AnimatePresence initial={false}>
                            {isAccordionOpen && activeAccordion && (
                              <TableAccordionPanel
                                key={`acc-panel-${user.id}`}
                                activeType={activeAccordion.type}
                                isRtl={isRtl}
                              >
                                {/* ── Mode A: Categorized View & Edit Dossier with Icon Tabs & Comboboxes ── */}
                                {activeAccordion.type === 'view' && (
                                  <AdminUserDossierPanel
                                    user={user}
                                    onUserUpdated={(updatedUser) => {
                                      setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
                                      if (selectedUser?.id === updatedUser.id) {
                                        setSelectedUser(updatedUser);
                                      }
                                    }}
                                    onClose={() => setActiveAccordion(null)}
                                  />
                                )}

                                {/* ── Mode B: Change Password & Resend Credentials (تغییر رمز عبور و ارسال رمز فعلی) ── */}
                                {activeAccordion.type === 'password' && (
                                  <div className="flex flex-col gap-3.5">
                                    {/* Header */}
                                    <div className="flex items-center justify-between pb-2.5 border-b border-border/40">
                                      <div className="flex items-center gap-2.5">
                                        <div className="size-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                                          <KeyRound size={17} />
                                        </div>
                                        <div>
                                          <h4 className="text-xs font-bold text-foreground">
                                            {isRtl ? "مدیریت و بازنشانی رمز عبور" : "Password Management"} — {userDisplayName}
                                          </h4>
                                          <p className="text-[10px] text-muted-foreground mt-0.5">
                                            {isRtl ? "مشاهده رمز فعلی، ارسال به ایمیل کاربر در قالب سازمانی و یا تعیین رمز جدید" : "View current credentials, dispatch corporate email, or set a new password"}
                                          </p>
                                        </div>
                                      </div>
                                      <Button 
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={() => setActiveAccordion(null)}
                                        className="size-7 text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-muted/80 cursor-pointer transition-colors"
                                        title={t("cancel")}
                                        aria-label={t("cancel")}
                                      >
                                        <X size={15} />
                                      </Button>
                                    </div>

                                    {/* Section 1: Hashed Password Security Banner & Fresh Credentials Dispatch */}
                                    <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className="size-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-xs">
                                          <ShieldCheck size={18} />
                                        </div>
                                        <div className="min-w-0">
                                          <span className="text-[11px] font-bold text-foreground block">
                                            {isRtl ? "امنیت رمز عبور: محافظت با استاندارد هش یک‌طرفه (Hashed)" : "Password Security: Protected by one-way secure hash"}
                                          </span>
                                          <span className="text-[10px] text-muted-foreground block mt-0.5 leading-tight">
                                            {isRtl
                                              ? isPlaceholderOrMissingEmail(user.email)
                                                ? "برای این کاربر ایمیل سازمانی ثبت نشده است؛ در صورت نیاز ابتدا ایمیل سازمانی کاربر را در پرونده پرسنلی ثبت نمایید."
                                                : `برای ورود کاربر به سامانه، می‌توانید مستقیماً یک رمز عبور جدید امن صادر و به ایمیل سازمانی وی (${user.email}) ارسال نمایید.`
                                              : isPlaceholderOrMissingEmail(user.email)
                                                ? "No corporate email registered for this user."
                                                : `You can generate and email a fresh secure password to ${user.email}.`}
                                          </span>
                                        </div>
                                      </div>

                                      <Button
                                        type="button"
                                        variant="default"
                                        size="sm"
                                        onClick={() => handleSendCurrentPassword(user.id)}
                                        disabled={isSendingCurrentPassword || isSavingPassword}
                                        className="h-9 px-4 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white gap-2 cursor-pointer shrink-0 w-full sm:w-auto shadow-xs transition-all"
                                      >
                                        {isSendingCurrentPassword ? (
                                          <Loader2 size={14} className="animate-spin text-white" />
                                        ) : (
                                          <Mail size={14} className="text-white" />
                                        )}
                                        <span>
                                          {isSendingCurrentPassword
                                            ? (isRtl ? "در حال ایجاد و ارسال..." : "Generating & Sending...")
                                            : (isRtl ? "ریست و ارسال رمز جدید به ایمیل کاربر" : "Reset & Email New Password")}
                                        </span>
                                      </Button>
                                    </div>

                                    {/* Section 2: Set New Password Form */}
                                    <form 
                                      onSubmit={(e) => {
                                        e.preventDefault();
                                        handleSavePassword(user.id);
                                      }}
                                      autoComplete="off"
                                      className="flex flex-col gap-3 pt-1"
                                    >
                                      {/* Hidden dummy inputs to safely absorb browser password manager autofill heuristics */}
                                      <Input 
                                        type="text" 
                                        name="fake_username_prevention" 
                                        tabIndex={-1} 
                                        className="sr-only"
                                        aria-hidden="true"
                                        autoComplete="username" 
                                      />
                                      <Input 
                                        type="password" 
                                        name="fake_password_prevention" 
                                        tabIndex={-1} 
                                        className="sr-only"
                                        aria-hidden="true"
                                        autoComplete="current-password" 
                                      />

                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-2xl">
                                        <div className="space-y-1.5">
                                          <Label htmlFor={`new_pwd_${user.id}`} className="text-xs font-medium text-foreground">
                                            {t("newPassword")}
                                          </Label>
                                          <PasswordInput
                                            id={`new_pwd_${user.id}`}
                                            name={`new_pwd_${user.id}`}
                                            autoComplete="new-password"
                                            data-lpignore="true"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="h-9 text-xs bg-background rounded-xl border-border/50"
                                            dir="ltr"
                                          />
                                        </div>

                                        <div className="space-y-1.5">
                                          <Label htmlFor={`confirm_pwd_${user.id}`} className="text-xs font-medium text-foreground">
                                            {t("confirmPassword")}
                                          </Label>
                                          <PasswordInput
                                            id={`confirm_pwd_${user.id}`}
                                            name={`confirm_pwd_${user.id}`}
                                            autoComplete="new-password"
                                            data-lpignore="true"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="h-9 text-xs bg-background rounded-xl border-border/50"
                                            dir="ltr"
                                          />
                                        </div>
                                      </div>

                                      {/* Option to also email the new password upon saving */}
                                      <div className="flex items-center gap-2 pt-1">
                                        <Checkbox
                                          id={`email_new_pwd_${user.id}`}
                                          checked={sendNewPasswordEmail}
                                          onCheckedChange={(checked) => setSendNewPasswordEmail(Boolean(checked))}
                                        />
                                        <label
                                          htmlFor={`email_new_pwd_${user.id}`}
                                          className="text-xs text-foreground cursor-pointer select-none font-medium flex items-center gap-1.5"
                                        >
                                          <Mail size={13} className="text-muted-foreground" />
                                          <span>
                                            {isPlaceholderOrMissingEmail(user.email)
                                              ? (isRtl ? "ارسال رمز به ایمیل (بدون ایمیل سازمانی)" : "Email credentials (No corporate email)")
                                              : (isRtl ? `ارسال رمز جدید به ایمیل کاربر (${user.email}) پس از ذخیره` : `Email new credentials to user (${user.email}) upon save`)}
                                          </span>
                                        </label>
                                      </div>

                                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/30">
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => setActiveAccordion(null)}
                                          disabled={isSavingPassword || isSendingCurrentPassword}
                                          className="h-8.5 px-3.5 rounded-xl text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                                        >
                                          {t("cancel")}
                                        </Button>
                                        <Button
                                          type="submit"
                                          size="sm"
                                          disabled={isSavingPassword || isSendingCurrentPassword || !newPassword.trim()}
                                          className="h-8.5 px-4 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer shadow-xs transition-colors gap-1.5"
                                        >
                                          {isSavingPassword ? (
                                            <>
                                              <Loader2 size={13} className="animate-spin" />
                                              <span>{isRtl ? "در حال ذخیره..." : "Saving..."}</span>
                                            </>
                                          ) : (
                                            <>
                                              <Check size={13} />
                                              <span>{t("save")}</span>
                                            </>
                                          )}
                                        </Button>
                                      </div>
                                    </form>
                                  </div>
                                )}

                                {/* ── Mode C: Quick Edit User Info (ویرایش مشخصات با استفاده از کامپوننت‌های پروژه) ── */}
                                {activeAccordion.type === 'edit' && (
                                  <div className="flex flex-col gap-3.5">
                                    <div className="flex items-center justify-between pb-2.5 border-b border-border/40">
                                      <div className="flex items-center gap-2.5">
                                        <div className="size-8 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                                          <Edit2 size={16} />
                                        </div>
                                        <div>
                                          <h4 className="text-xs font-bold text-foreground">
                                            {t("editUserInfo")} - {user.name}
                                          </h4>
                                          <p className="text-[10px] text-muted-foreground mt-0.5">
                                            {t("editUserDesc")}
                                          </p>
                                        </div>
                                      </div>
                                      <Button 
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={() => setActiveAccordion(null)}
                                        className="size-7 text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-muted/80 cursor-pointer transition-colors"
                                        title={t("cancel")}
                                        aria-label={t("cancel")}
                                      >
                                        <X size={15} />
                                      </Button>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {isRtl ? "نام انگلیسی (First Name)" : "First Name"}
                                        </Label>
                                        <Input
                                          value={editFormData.firstName || ""}
                                          onChange={(e) => setEditFormData(prev => ({ ...prev, firstName: e.target.value }))}
                                          dir="ltr"
                                          placeholder="e.g. Morteza"
                                          className="h-8.5 text-xs bg-background rounded-xl border-border/50 text-start"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {isRtl ? "نام خانوادگی انگلیسی (Last Name)" : "Last Name"}
                                        </Label>
                                        <Input
                                          value={editFormData.lastName || ""}
                                          onChange={(e) => setEditFormData(prev => ({ ...prev, lastName: e.target.value }))}
                                          dir="ltr"
                                          placeholder="e.g. Shafiee"
                                          className="h-8.5 text-xs bg-background rounded-xl border-border/50 text-start"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {isRtl ? "نام فارسی" : "First Name (FA)"}
                                        </Label>
                                        <Input
                                          value={editFormData.firstNameFa || ""}
                                          onChange={(e) => setEditFormData(prev => ({ ...prev, firstNameFa: e.target.value }))}
                                          placeholder="مثلاً مرتضی"
                                          className="h-8.5 text-xs bg-background rounded-xl border-border/50"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {isRtl ? "نام خانوادگی فارسی" : "Last Name (FA)"}
                                        </Label>
                                        <Input
                                          value={editFormData.lastNameFa || ""}
                                          onChange={(e) => setEditFormData(prev => ({ ...prev, lastNameFa: e.target.value }))}
                                          placeholder="مثلاً شفیعی"
                                          className="h-8.5 text-xs bg-background rounded-xl border-border/50"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {t("email")}
                                        </Label>
                                        <Input
                                          value={editFormData.email || ""}
                                          onChange={(e) => setEditFormData(prev => ({ ...prev, email: e.target.value }))}
                                          dir="ltr"
                                          className="h-8.5 text-xs bg-background rounded-xl border-border/50 text-start"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {t("phoneLabel")}
                                        </Label>
                                        <Input
                                          value={editFormData.phone || ""}
                                          onChange={(e) => setEditFormData(prev => ({ ...prev, phone: e.target.value }))}
                                          dir="ltr"
                                          className="h-8.5 text-xs bg-background rounded-xl border-border/50 text-start fa-num"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {isRtl ? "شماره داخلی (EXT)" : "Extension (EXT)"}
                                        </Label>
                                        <Input
                                          value={editFormData.extensionNumber || ""}
                                          onChange={(e) => setEditFormData(prev => ({ ...prev, extensionNumber: e.target.value }))}
                                          dir="ltr"
                                          placeholder="101"
                                          className="h-8.5 text-xs bg-background rounded-xl border-border/50 text-start fa-num"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {isRtl ? "حقوق ماهیانه (ریال)" : "Monthly Salary (IRR)"}
                                        </Label>
                                        <Input
                                          type="number"
                                          value={editFormData.salary || 0}
                                          onChange={(e) => setEditFormData(prev => ({ ...prev, salary: Number(e.target.value) }))}
                                          dir="ltr"
                                          className="h-8.5 text-xs bg-background rounded-xl border-border/50 text-start fa-num"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {t("department")}
                                        </Label>
                                        <Combobox
                                          options={departmentOptions}
                                          value={editFormData.department || "engineering"}
                                          onChange={(val) => setEditFormData(prev => ({ ...prev, department: val }))}
                                          allowClear={false}
                                          size="sm"
                                          triggerClassName="w-full justify-between h-8.5 rounded-xl bg-background border-border/50 text-xs"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {t("role")}
                                        </Label>
                                        <Combobox
                                          options={roleOptions}
                                          value={editFormData.role || "user"}
                                          onChange={(val) => setEditFormData(prev => ({ ...prev, role: val as any }))}
                                          allowClear={false}
                                          size="sm"
                                          disabled={!canEditModuleAccess}
                                          triggerClassName="w-full justify-between h-8.5 rounded-xl bg-background border-border/50 text-xs"
                                        />
                                      </div>

                                      <div className="space-y-1.5 sm:col-span-2">
                                        <Label className="text-xs font-medium text-foreground">
                                          {t("jobTitle")}
                                        </Label>
                                        <Input
                                          value={editFormData.jobTitle || ""}
                                          onChange={(e) => setEditFormData(prev => ({ ...prev, jobTitle: e.target.value }))}
                                          className="h-8.5 text-xs bg-background rounded-xl border-border/50"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {isRtl ? "محل کار" : "Work Location"}
                                        </Label>
                                        <Combobox
                                          options={toComboboxOptions(ESP_LOCATIONS, isRtl)}
                                          value={getSimplifiedLocationKey(editFormData.workLocation)}
                                          onChange={(val) => setEditFormData(prev => ({ ...prev, workLocation: val }))}
                                          allowClear={false}
                                          size="sm"
                                          triggerClassName="w-full justify-between h-8.5 rounded-xl bg-background border-border/50 text-xs"
                                        />
                                      </div>

                                      <div className="space-y-1.5">
                                        <Label className="text-xs font-medium text-foreground">
                                          {isRtl ? "نوع قرارداد" : "Contract Type"}
                                        </Label>
                                        <Combobox
                                          options={toComboboxOptions(ESP_CONTRACT_TYPES, isRtl)}
                                          value={normalizeContractType(editFormData.contractType)}
                                          onChange={(val) => setEditFormData(prev => ({ ...prev, contractType: val }))}
                                          allowClear={false}
                                          size="sm"
                                          triggerClassName="w-full justify-between h-8.5 rounded-xl bg-background border-border/50 text-xs"
                                        />
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/30">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setActiveAccordion(null)}
                                        className="h-8.5 px-3.5 rounded-xl text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                                      >
                                        {t("cancel")}
                                      </Button>
                                      <Button
                                        size="sm"
                                        onClick={() => handleSaveEdit(user.id)}
                                        className="h-8.5 px-4 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs transition-colors"
                                      >
                                        {t("save")}
                                      </Button>
                                    </div>
                                  </div>
                                )}

                                {/* ── Mode R: Role Assignment (تعیین رول - منحصراً سوپر ادمین) ── */}
                                {activeAccordion.type === 'role' && (() => {
                                  const currentRoleObj = ORDERED_ROLES.find(r => r.value === (user.role || 'user')) || ORDERED_ROLES[7];
                                  return (
                                    <div className="flex flex-col gap-3.5">
                                      <div className="flex items-center justify-between pb-2.5 border-b border-border/40">
                                        <div className="flex items-center gap-2.5">
                                          <div className="size-8 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
                                            <UserCog size={18} />
                                          </div>
                                          <div>
                                            <h4 className="text-xs font-bold text-foreground flex items-center gap-2">
                                              <span>{isRtl ? "تعیین رول و سطح دسترسی سازمانی" : "Role Assignment & Organization Scope"}</span>
                                              <span className="text-[11px] font-normal text-muted-foreground">({user.name})</span>
                                            </h4>
                                            <p className="text-[10px] text-muted-foreground mt-0.5">
                                              {isRtl
                                                ? "تعیین رول فقط توسط مدیر ارشد سیستم (Super Admin) قابل تغییر است و برای بقیه قفل است."
                                                : "Role assignment is strictly restricted to Super Admin and locked for other roles."}
                                            </p>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                          {!isSuperAdmin && (
                                            <Badge variant="outline" className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30 gap-1">
                                              <Lock size={11} />
                                              <span>{isRtl ? "قفل (فقط سوپر ادمین)" : "Locked (Super Admin Only)"}</span>
                                            </Badge>
                                          )}
                                          <Badge variant="secondary" className={cn("text-[11px] font-semibold px-2.5 py-0.5 rounded-full", currentRoleObj.badgeClass)}>
                                            {isRtl ? currentRoleObj.labelFa : currentRoleObj.labelEn}
                                          </Badge>

                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            onClick={() => setActiveAccordion(null)}
                                            className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 cursor-pointer transition-colors"
                                            title={t("cancel")}
                                            aria-label={t("cancel")}
                                          >
                                            <X size={14} />
                                          </Button>
                                        </div>
                                      </div>

                                      {!isSuperAdmin ? (
                                        <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/40 border border-border/60 text-muted-foreground text-xs">
                                          <Lock size={18} className="text-rose-500 shrink-0" />
                                          <div className="flex flex-col gap-0.5">
                                            <span className="font-bold text-foreground">
                                              {isRtl ? "عدم دسترسی به تعیین رول" : "Access Denied"}
                                            </span>
                                            <span>
                                              {isRtl
                                                ? "تعیین رول فقط توسط سوپر ادمین قابل تغییر است و برای سایر نقش‌ها قفل می‌باشد."
                                                : "Role assignment is strictly restricted to Super Admin and locked for other roles."}
                                            </span>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="flex flex-col gap-3">
                                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                            {ORDERED_ROLES.map((roleItem) => {
                                              const isCurrent = (user.role || 'user') === roleItem.value;
                                              const isSelected = selectedRoleForUser === roleItem.value;
                                              const RoleIcon = roleItem.icon;
                                              return (
                                                <Button
                                                  key={roleItem.value}
                                                  type="button"
                                                  variant="ghost"
                                                  onClick={() => setSelectedRoleForUser(roleItem.value)}
                                                  className={cn(
                                                    "h-auto w-full flex flex-col text-right items-stretch p-3 rounded-xl border transition-all cursor-pointer relative",
                                                    isSelected
                                                      ? "bg-purple-500/10 border-purple-500 ring-1 ring-purple-500/30 shadow-xs hover:bg-purple-500/15"
                                                      : "bg-background/80 hover:bg-muted/50 border-border/60"
                                                  )}
                                                >
                                                  <div className="flex items-center justify-between w-full mb-1.5">
                                                    <div className="flex items-center gap-2">
                                                      <div className={cn("size-6 rounded-lg flex items-center justify-center text-white text-[10px]", roleItem.iconBg)}>
                                                        <RoleIcon size={13} />
                                                      </div>
                                                      <span className="text-xs font-bold text-foreground">
                                                        {isRtl ? roleItem.labelFa : roleItem.labelEn}
                                                      </span>
                                                    </div>
                                                    {isCurrent && (
                                                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 bg-muted text-muted-foreground">
                                                        {isRtl ? "فعلی" : "Current"}
                                                      </Badge>
                                                    )}
                                                  </div>
                                                  <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed text-start">
                                                    {isRtl ? roleItem.descFa : roleItem.descEn}
                                                  </p>
                                                </Button>
                                              );
                                            })}
                                          </div>

                                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/30">
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => setActiveAccordion(null)}
                                              className="h-8.5 px-3.5 rounded-xl text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                                            >
                                              {t("cancel")}
                                            </Button>
                                            <Button
                                              type="button"
                                              size="sm"
                                              disabled={isSavingRole || selectedRoleForUser === user.role}
                                              onClick={() => handleSaveRole(user.id, selectedRoleForUser)}
                                              className="h-8.5 px-4 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer shadow-xs transition-colors"
                                            >
                                              {isSavingRole ? (
                                                <RotateCcw className="size-3.5 animate-spin" />
                                              ) : (
                                                <Check className="size-3.5" />
                                              )}
                                              <span>{isRtl ? "ذخیره نقش" : "Save Role"}</span>
                                            </Button>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}

                                {/* ── Mode D: Module Access (دسترسی ماژول‌ها همراه با زیرگزینه‌ها) ── */}
                                {activeAccordion.type === 'access' && (() => {
                                  const availableGroups = NAVIGATION.filter(n => n.id !== "main" && n.id !== "dashboard");
                                  const totalSubItemsCount = availableGroups.reduce((acc, g) => acc + (g.items?.length || 1), 0);
                                  const activeSubItemsCount = availableGroups.reduce((acc, g) => {
                                    if (g.items && g.items.length > 0) {
                                      return acc + g.items.filter(it => user.modulesAccess?.some(m => m.moduleId === it.href && m.hasAccess)).length;
                                    }
                                    return acc + (user.modulesAccess?.some(m => m.moduleId === g.id && m.hasAccess) ? 1 : 0);
                                  }, 0);

                                  return (
                                    <div className="flex flex-col gap-3.5">
                                      <div className="flex items-center justify-between pb-2.5 border-b border-border/40">
                                        <div className="flex items-center gap-2.5">
                                          <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                                            <ShieldCheck size={18} />
                                          </div>
                                          <div>
                                            <h4 className="text-xs font-bold text-foreground flex items-center gap-2">
                                              <span>{t("moduleAccess")}</span>
                                              <span className="text-[11px] font-normal text-muted-foreground">({user.name})</span>
                                            </h4>
                                            <p className="text-[10px] text-muted-foreground mt-0.5">
                                              {t("changeUserAccess")}
                                            </p>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                          {currentUser?.role === 'office_admin' && (
                                            <Badge variant="outline" className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
                                              {isRtl ? "فقط‌خواندنی (مدیر اداری)" : "Read-Only (Office Admin)"}
                                            </Badge>
                                          )}
                                          {(user.role === 'admin' || user.role === 'superadmin') ? (
                                            <Badge variant="secondary" className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                              {isRtl ? "دسترسی کامل" : "Full Access"}
                                            </Badge>
                                          ) : (
                                            <Badge variant="secondary" className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 fa-num">
                                              {activeSubItemsCount} / {totalSubItemsCount} {t("activeStatus")}
                                            </Badge>
                                          )}

                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            onClick={() => setActiveAccordion(null)}
                                            className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 cursor-pointer transition-colors"
                                            title={t("cancel")}
                                            aria-label={t("cancel")}
                                          >
                                            <X size={14} />
                                          </Button>
                                        </div>
                                      </div>

                                      {/* Rule: For Admins, show Full Access without checkboxes */}
                                      {(user.role === 'admin' || user.role === 'superadmin') ? (
                                        <div className="flex flex-col items-center justify-center py-10 px-6 bg-emerald-500/[0.04] dark:bg-emerald-950/20 border border-emerald-500/25 rounded-2xl text-center shadow-2xs">
                                          <div className="size-14 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3.5 shadow-2xs">
                                            <ShieldCheck size={32} />
                                          </div>
                                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold text-xs mb-2">
                                            <Sparkles size={14} />
                                            <span>{isRtl ? "دسترسی کامل سازمانی" : "Full Organizational Access"}</span>
                                          </div>
                                          <h3 className="text-sm font-bold text-foreground mb-1.5">
                                            {isRtl ? "دسترسی کامل (Full Access)" : "Full System Access"}
                                          </h3>
                                          <p className="text-xs text-muted-foreground max-w-lg leading-relaxed">
                                            {isRtl
                                              ? "مدیران سیستم به طور پیش‌فرض و نامحدود به تمامی ماژول‌ها، ابزارها و بخش‌های سازمان دسترسی کامل دارند و نیازی به انتخاب موردی ماژول‌ها نیست."
                                              : "System Administrators have comprehensive and unrestricted access to all organizational modules and tools. Individual module selection is not required."}
                                          </p>
                                        </div>
                                      ) : (
                                      /* Modern, Clean & Complete Module Cards Grid with All Sub-Items */
                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[460px] overflow-y-auto custom-scrollbar p-1">
                                        {availableGroups.map(group => {
                                          const items = group.items || [];
                                          const activeItemsInGroup = items.filter(it => 
                                            user.modulesAccess?.some(m => m.moduleId === it.href && m.hasAccess)
                                          );
                                          const isGroupFullyActive = items.length > 0 
                                            ? activeItemsInGroup.length === items.length
                                            : Boolean(user.modulesAccess?.find(m => m.moduleId === group.id)?.hasAccess);
                                          const isGroupPartiallyActive = items.length > 0 && activeItemsInGroup.length > 0 && !isGroupFullyActive;

                                          let label = group.id;
                                          try {
                                            label = tMenu(`sections.${group.labelKey}` as any) || group.id;
                                          } catch {
                                            label = group.id;
                                          }

                                          const GroupIcon = group.icon;

                                          return (
                                            <div
                                              key={group.id}
                                              className={cn(
                                                "flex flex-col justify-between p-3.5 rounded-2xl border transition-colors select-none bg-white dark:bg-card shadow-2xs",
                                                isGroupFullyActive || isGroupPartiallyActive
                                                  ? "border-emerald-500/35 ring-1 ring-emerald-500/15"
                                                  : "border-border/60 hover:border-border"
                                              )}
                                            >
                                              {/* Group Header */}
                                              <div className="flex items-center justify-between gap-2.5 pb-2.5 border-b border-border/40">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                  <div className={cn(
                                                    "size-8 rounded-xl flex items-center justify-center shrink-0 transition-colors",
                                                    isGroupFullyActive || isGroupPartiallyActive
                                                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" 
                                                      : "bg-muted text-muted-foreground"
                                                  )}>
                                                    {GroupIcon ? <GroupIcon size={16} weight="duotone" /> : <ShieldCheck size={16} />}
                                                  </div>
                                                  <div className="min-w-0">
                                                    <span className="text-xs font-bold text-foreground block truncate" title={label}>
                                                      {label}
                                                    </span>
                                                    <span className="text-[10px] text-muted-foreground fa-num">
                                                      {activeItemsInGroup.length} / {items.length} {t("moduleActiveBadge")}
                                                    </span>
                                                  </div>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                                                  <span className="text-[10px] text-muted-foreground font-medium hidden sm:inline">
                                                    {isGroupFullyActive ? t("revokeAccess") : t("grantAccess")}
                                                  </span>
                                                  <Switch
                                                    size="sm"
                                                    checked={isGroupFullyActive}
                                                    disabled={!canEditModuleAccess}
                                                    onCheckedChange={(checked) => handleToggleUserAccess(user.id, group.id, checked)}
                                                    className={cn(isGroupPartiallyActive && "opacity-85 ring-1 ring-emerald-500/40")}
                                                  />
                                                </div>
                                              </div>

                                              {/* Sub-Items List */}
                                              <div className="flex flex-col gap-1.5 pt-2.5">
                                                {items.map((item) => {
                                                  const ItemIcon = item.icon;
                                                  const isAlwaysOpenItem = item.href === '/dictionary' || item.href === '/did-you-know' || item.href === '/aparat' || group.id === 'knowledge';
                                                   const hasItemAccess = isAlwaysOpenItem
                                                     ? (user.modulesAccess?.find(m => m.moduleId === item.href)?.hasAccess ?? true)
                                                     : (user.modulesAccess?.some(m => m.moduleId === item.href && m.hasAccess) ?? false);

                                                  let itemLabel = item.labelKey;
                                                  try {
                                                    itemLabel = tMenu(`items.${item.labelKey}` as any) || item.labelKey;
                                                  } catch {
                                                    itemLabel = item.labelKey;
                                                  }

                                                  return (
                                                    <div
                                                      key={item.href}
                                                      onClick={() => {
                                                        if (currentUser?.role === 'office_admin') {
                                                          toast.error(isRtl ? "مدیر اداری مجاز به تغییر دسترسی‌های ماژول‌ها نمی‌باشد." : "Office admin cannot change module permissions.");
                                                          return;
                                                        }
                                                        handleToggleUserAccess(user.id, item.href, !hasItemAccess);
                                                      }}
                                                      className={cn(
                                                        "flex items-center justify-between px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer select-none text-xs",
                                                        hasItemAccess
                                                          ? "bg-emerald-500/[0.05] dark:bg-emerald-500/[0.08] border-emerald-500/25 text-foreground"
                                                          : "bg-muted/30 dark:bg-muted/15 border-border/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground hover:border-border/60"
                                                      )}
                                                    >
                                                      <div className="flex items-center gap-2 min-w-0">
                                                        <div className={cn(
                                                          "size-6 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                                                          hasItemAccess
                                                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                                            : "bg-muted text-muted-foreground"
                                                        )}>
                                                          {ItemIcon ? <ItemIcon size={13} weight="duotone" /> : <Layers size={13} />}
                                                        </div>
                                                        <span className="font-medium truncate text-xs" title={itemLabel}>
                                                          {itemLabel}
                                                        </span>
                                                      </div>

                                                      <div onClick={(e) => e.stopPropagation()} className="shrink-0 flex items-center gap-2">
                                                        <span className={cn(
                                                          "text-[10px] font-medium hidden sm:inline-block",
                                                          hasItemAccess ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                                                        )}>
                                                          {hasItemAccess ? t("activeStatus") : t("inactiveStatus")}
                                                        </span>
                                                        <Switch
                                                          size="sm"
                                                          checked={hasItemAccess}
                                                          disabled={!canEditModuleAccess}
                                                          onCheckedChange={(checked) => handleToggleUserAccess(user.id, item.href, checked)}
                                                        />
                                                      </div>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                      )}
                                    </div>
                                  );
                                })()}

                                {/* ── Mode E: Documents & Verification (مدارک و تأیید مدارک پرسنل - زیر هم و ساده) ── */}
                                {activeAccordion.type === 'documents' && (() => {
                                  const userDocs: UserUploadedDocument[] = user.documents && user.documents.length > 0 ? user.documents : [
                                    {
                                      id: `doc-${user.id}-1`,
                                      category: "national_card_front",
                                      title: isRtl ? "تصویر روی کارت ملی" : "National ID Card (Front)",
                                      fileName: "national_card_front.jpg",
                                      fileSize: "1.4 MB",
                                      fileType: "image/jpeg",
                                      fileData: `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='380' viewBox='0 0 600 380'><rect width='600' height='380' rx='20' fill='%230284c7'/><text x='300' y='190' font-size='22' fill='white' text-anchor='middle' font-family='sans-serif'>${encodeURIComponent((user.name || "پرسنل") + " - روی کارت ملی")}</text></svg>`,
                                      uploadedAt: "2026-10-28T07:45:00.000Z",
                                      verified: true,
                                    },
                                    {
                                      id: `doc-${user.id}-2`,
                                      category: "national_card_back",
                                      title: isRtl ? "تصویر پشت کارت ملی" : "National ID Card (Back)",
                                      fileName: "national_card_back.jpg",
                                      fileSize: "1.2 MB",
                                      fileType: "image/jpeg",
                                      fileData: `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='380' viewBox='0 0 600 380'><rect width='600' height='380' rx='20' fill='%23059669'/><text x='300' y='190' font-size='22' fill='white' text-anchor='middle' font-family='sans-serif'>${encodeURIComponent((user.name || "پرسنل") + " - پشت کارت ملی")}</text></svg>`,
                                      uploadedAt: "2026-10-28T07:46:00.000Z",
                                      verified: true,
                                    },
                                    {
                                      id: `doc-${user.id}-3`,
                                      category: "university_degree",
                                      title: isRtl ? "تصویر آخرین مدرک دانشگاهی" : "Latest University Degree",
                                      fileName: "degree_certificate.jpg",
                                      fileSize: "2.3 MB",
                                      fileType: "image/jpeg",
                                      fileData: `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='380' viewBox='0 0 600 380'><rect width='600' height='380' rx='20' fill='%237c3aed'/><text x='300' y='190' font-size='22' fill='white' text-anchor='middle' font-family='sans-serif'>${encodeURIComponent((user.name || "پرسنل") + " - دانشنامه تحصیلی")}</text></svg>`,
                                      uploadedAt: "2026-10-28T07:48:00.000Z",
                                      verified: true,
                                    },
                                  ];

                                  const verifiedCount = userDocs.filter(d => d.verified).length;

                                  return (
                                    <div className="flex flex-col gap-3">
                                      {/* Header Bar */}
                                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/40">
                                        <div className="flex items-center gap-3">
                                          <div className="size-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                                            <FileCheck className="size-5" />
                                          </div>
                                          <div>
                                            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                              <span>{t("userDocumentsTitle")}</span>
                                              <span className="text-xs text-muted-foreground font-normal">({user.name})</span>
                                            </h4>
                                            <p className="text-xs text-muted-foreground">
                                              {t("userDocumentsDesc")}
                                            </p>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2.5 self-end sm:self-auto">
                                          <Badge
                                            variant="outline"
                                            className={cn(
                                              "text-xs font-semibold px-2.5 py-1 gap-1.5",
                                              verifiedCount === userDocs.length
                                                ? "border-emerald-500/30 text-emerald-600 bg-emerald-500/10 dark:text-emerald-400"
                                                : "border-amber-500/30 text-amber-600 bg-amber-500/10 dark:text-amber-400",
                                              isRtl && "fa-num"
                                            )}
                                          >
                                            <CheckCircle2 className="size-3.5" />
                                            <span>
                                              {t("docsVerifiedCount", { verified: verifiedCount, total: userDocs.length })}
                                            </span>
                                          </Badge>

                                          <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => handleVerifyAllUserDocs(user.id)}
                                            disabled={verifiedCount === userDocs.length}
                                            className="h-8 px-3 rounded-lg text-xs gap-1.5 cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                                          >
                                            <CheckCheck className="size-3.5" />
                                            <span>{t("verifyAllDocs")}</span>
                                          </Button>

                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            onClick={() => setActiveAccordion(null)}
                                            className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 cursor-pointer transition-colors"
                                            title={t("cancel")}
                                            aria-label={t("cancel")}
                                          >
                                            <X size={15} />
                                          </Button>
                                        </div>
                                      </div>

                                      {/* Documents List (زیر هم و ساده) */}
                                      <div className="flex flex-col gap-2">
                                        {userDocs.map((doc) => {
                                          const isDocVerified = !!doc.verified;
                                          const imageSrc = doc.fileData || doc.fileUrl || "";

                                          return (
                                            <div
                                              key={doc.id}
                                              className={cn(
                                                "rounded-xl border p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all",
                                                "bg-card/70 hover:bg-card border-border/60 shadow-2xs hover:shadow-xs",
                                                isDocVerified && "border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10"
                                              )}
                                            >
                                              {/* Thumbnail + Title + Meta */}
                                              <div className="flex items-center gap-3 min-w-0">
                                                <div
                                                  onClick={() => {
                                                    if (imageSrc) {
                                                      setLightboxDoc({
                                                        src: imageSrc,
                                                        title: getLocalizedDocumentTitle(doc, locale),
                                                        fileName: doc.fileName,
                                                      });
                                                      setZoom(1);
                                                      setRotation(0);
                                                    }
                                                  }}
                                                  className="relative size-12 sm:size-14 rounded-lg overflow-hidden bg-muted/50 border border-border/50 shrink-0 flex items-center justify-center cursor-pointer group select-none"
                                                  title={t("viewDocumentFull")}
                                                >
                                                  {imageSrc ? (
                                                    <>
                                                      <img
                                                        src={imageSrc}
                                                        alt={getLocalizedDocumentTitle(doc, locale)}
                                                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-110"
                                                      />
                                                      <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                                        <Eye className="size-4" />
                                                      </div>
                                                    </>
                                                  ) : (
                                                    <FileText className="size-6 text-muted-foreground" />
                                                  )}
                                                </div>

                                                <div className="flex flex-col min-w-0">
                                                  <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
                                                      {getLocalizedDocumentTitle(doc, locale)}
                                                    </span>
                                                    {isDocVerified ? (
                                                      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 gap-1 text-[10px] shrink-0 font-medium px-2 py-0.5">
                                                        <CheckCircle2 className="size-3" />
                                                        <span>{t("docStatusVerified")}</span>
                                                      </Badge>
                                                    ) : (
                                                      <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 gap-1 text-[10px] shrink-0 font-medium px-2 py-0.5">
                                                        <Clock className="size-3" />
                                                        <span>{t("docStatusPending")}</span>
                                                      </Badge>
                                                    )}
                                                  </div>
                                                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-1">
                                                    <span className="truncate max-w-[200px] font-mono text-[11px]" dir="ltr">
                                                      {doc.fileName}
                                                    </span>
                                                    <span>•</span>
                                                    <span className={cn("font-medium", isRtl && "fa-num")}>
                                                      {doc.fileSize}
                                                    </span>
                                                  </div>
                                                </div>
                                              </div>

                                              {/* Actions */}
                                              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                                                <Button
                                                  type="button"
                                                  variant="outline"
                                                  size="sm"
                                                  onClick={() => {
                                                    if (imageSrc) {
                                                      setLightboxDoc({
                                                        src: imageSrc,
                                                        title: getLocalizedDocumentTitle(doc, locale),
                                                        fileName: doc.fileName,
                                                      });
                                                      setZoom(1);
                                                      setRotation(0);
                                                    }
                                                  }}
                                                  className="h-8 px-2.5 rounded-lg text-xs gap-1.5 border-border/60 hover:bg-muted cursor-pointer"
                                                >
                                                  <Eye className="size-3.5 text-muted-foreground" />
                                                  <span>{isRtl ? "مشاهده" : "View"}</span>
                                                </Button>

                                                <Button
                                                  type="button"
                                                  variant={isDocVerified ? "outline" : "default"}
                                                  size="sm"
                                                  onClick={() => handleToggleVerifyUserDoc(user.id, doc.id)}
                                                  className={cn(
                                                    "h-8 px-3 rounded-lg text-xs gap-1.5 cursor-pointer font-medium transition-all",
                                                    isDocVerified
                                                      ? "border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-rose-500/10 hover:text-rose-600 hover:border-rose-500/30"
                                                      : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                                                  )}
                                                >
                                                  {isDocVerified ? (
                                                    <>
                                                      <XCircle className="size-3.5" />
                                                      <span>{t("unverifyDocBtn")}</span>
                                                    </>
                                                  ) : (
                                                    <>
                                                      <Check className="size-3.5" />
                                                      <span>{t("verifyDocBtn")}</span>
                                                    </>
                                                  )}
                                                </Button>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })()}

                                {/* ── Mode F: Revoke Session & Force Logout (خروج اجباری و ابطال نشست) ── */}
                                {activeAccordion.type === 'revoke' && (
                                  <div className="flex flex-col gap-3.5 max-w-2xl">
                                    <div className="flex items-center justify-between pb-2.5 border-b border-border/40">
                                      <div className="flex items-center gap-2.5">
                                        <div className="size-8 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
                                          <ShieldAlert size={18} />
                                        </div>
                                        <div>
                                          <h4 className="text-xs font-bold text-foreground">
                                            {isRtl ? "خروج اجباری و ابطال نشست" : "Force Logout & Revoke Session"} — {userDisplayName}
                                          </h4>
                                          <p className="text-[10px] text-muted-foreground mt-0.5">
                                            {isRtl ? "ابطال فوری توکن‌های فعال، قطع دسترسی و انتقال کاربر به صفحه ورود" : "Immediately invalidate active tokens and terminate user sessions"}
                                          </p>
                                        </div>
                                      </div>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={() => setActiveAccordion(null)}
                                        className="size-7 text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-muted/80 cursor-pointer transition-colors"
                                        title={t("cancel")}
                                      >
                                        <X size={15} />
                                      </Button>
                                    </div>

                                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5">
                                      <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs font-bold text-foreground">
                                            {isRtl ? "وضعیت فعلی اتصال:" : "Connection Status:"}
                                          </span>
                                          <Badge
                                            variant="outline"
                                            className={cn(
                                              "text-[10px] font-semibold px-2 py-0.5 rounded-full gap-1",
                                              user.isOnline || user.status === "online"
                                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                                : "bg-slate-500/10 text-slate-500 border-slate-500/30"
                                            )}
                                          >
                                            <span
                                              className={cn(
                                                "size-1.5 rounded-full",
                                                user.isOnline || user.status === "online" ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                                              )}
                                            />
                                            <span>
                                              {user.isOnline || user.status === "online"
                                                ? (isRtl ? "هم‌اکنون آنلاین" : "Currently Online")
                                                : (isRtl ? "آفلاین" : "Offline")}
                                            </span>
                                          </Badge>
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                                          {isRtl
                                            ? "با فشردن دکمه زیر، کلیه نشست‌ها و توکن‌های ورود این کاربر در کلیه دستگاه‌ها منقضی گردیده و کاربر بلافاصله از سیستم خارج می‌شود."
                                            : "All active sessions for this user across all devices will be invalidated immediately, forcing re-login."}
                                        </p>
                                      </div>

                                      <Button
                                        type="button"
                                        size="sm"
                                        disabled={isRevokingUser === user.id}
                                        onClick={() => handleRevokeUserSession(user)}
                                        className="h-8.5 px-4 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-xs transition-colors gap-1.5 shrink-0"
                                      >
                                        {isRevokingUser === user.id ? (
                                          <>
                                            <Loader2 size={13} className="animate-spin" />
                                            <span>{isRtl ? "در حال ابطال نشست..." : "Revoking..."}</span>
                                          </>
                                        ) : (
                                          <>
                                            <LogOut size={13} />
                                            <span>{isRtl ? "خروج اجباری و ابطال توکن" : "Force Logout User"}</span>
                                          </>
                                        )}
                                      </Button>
                                    </div>
                                  </div>
                                )}
                              </TableAccordionPanel>
                              )}
                            </AnimatePresence>

                            {/* ── B. Icon Tab (در پایین کانتینر محتوا - سمت راست در فارسی، سمت چپ در انگلیسی) ── */}
                            <div 
                              dir={isRtl ? "rtl" : "ltr"}
                              className={cn(
                                "flex items-center justify-between px-3 py-1 transition-colors select-none shrink-0",
                                isAccordionOpen ? "-mt-px" : "mt-0",
                                "rounded-b-xl shadow-none border-x border-b border-border/50",
                                "bg-slate-100/95 dark:bg-slate-800/95",
                                isRowActive ? "text-foreground" : "text-muted-foreground",
                                !isAccordionOpen && (isRowActive ? "hover:bg-slate-200/90 dark:hover:bg-slate-700/90" : "hover:bg-slate-200/80 dark:hover:bg-slate-700/80")
                              )}
                            >
                              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                                {/* 1. View User Details (مشاهده مشخصات) */}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  onClick={() => toggleAccordion(user.id, 'view')}
                                  className={cn(
                                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer h-auto",
                                    isAccordionOpen && activeAccordion?.type === 'view'
                                      ? "bg-primary text-primary-foreground shadow-2xs font-semibold hover:bg-primary/90"
                                      : "text-muted-foreground hover:text-foreground hover:bg-background/80 dark:hover:bg-card"
                                  )}
                                  title={t("viewDetailsBtn")}
                                >
                                  <Eye size={13} className="shrink-0" />
                                  <span className="hidden sm:inline">{t("viewDetailsBtn")}</span>
                                </Button>

                                {/* 1.5 Quick Edit User Info (ویرایش سریع مشخصات) */}
                                {canEditModuleAccess && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => toggleAccordion(user.id, 'edit')}
                                    className={cn(
                                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer h-auto",
                                      isAccordionOpen && activeAccordion?.type === 'edit'
                                        ? "bg-blue-600 text-white shadow-2xs font-semibold hover:bg-blue-700"
                                        : "text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400 hover:bg-background/80 dark:hover:bg-card"
                                    )}
                                    title={isRtl ? "ویرایش سریع مشخصات" : "Quick Edit"}
                                  >
                                    <Edit2 size={13} className="shrink-0" />
                                    <span className="hidden sm:inline">{isRtl ? "ویرایش" : "Edit"}</span>
                                  </Button>
                                )}

                                {/* 2. Change Password (تغییر رمز عبور) */}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  onClick={() => toggleAccordion(user.id, 'password')}
                                  className={cn(
                                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer h-auto",
                                    isAccordionOpen && activeAccordion?.type === 'password'
                                      ? "bg-amber-500 text-white shadow-2xs font-semibold hover:bg-amber-600"
                                      : "text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 hover:bg-background/80 dark:hover:bg-card"
                                  )}
                                  title={isRtl ? "رمز عبور" : "Password"}
                                >
                                  <KeyRound size={13} className="shrink-0" />
                                  <span className="hidden sm:inline">{isRtl ? "رمز عبور" : "Password"}</span>
                                </Button>

                                {/* 3. Role Assignment (تعیین رول - منحصراً سوپر ادمین) */}
                                {isSuperAdmin && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => toggleAccordion(user.id, 'role')}
                                    className={cn(
                                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer h-auto",
                                      isAccordionOpen && activeAccordion?.type === 'role'
                                        ? "bg-purple-600 text-white shadow-2xs font-semibold hover:bg-purple-700"
                                        : "text-muted-foreground hover:text-purple-600 dark:hover:text-purple-400 hover:bg-background/80 dark:hover:bg-card"
                                    )}
                                    title={isRtl ? "تعیین رول (سوپر ادمین)" : "Role Assignment (Super Admin)"}
                                  >
                                    <UserCog size={13} className="shrink-0" />
                                    <span className="hidden sm:inline">{isRtl ? "تعیین رول" : "Role"}</span>
                                  </Button>
                                )}

                                {/* 4. Module Access (دسترسی ماژول‌ها - کشویی، مدیر سیستم و سوپر ادمین) */}
                                {canEditModuleAccess && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => toggleAccordion(user.id, 'access')}
                                    className={cn(
                                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer h-auto",
                                      isAccordionOpen && activeAccordion?.type === 'access'
                                        ? "bg-emerald-600 text-white shadow-2xs font-semibold hover:bg-emerald-700"
                                        : "text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-background/80 dark:hover:bg-card"
                                    )}
                                    title={t("moduleAccess")}
                                  >
                                    <ShieldCheck size={13} className="shrink-0" />
                                    <span className="hidden sm:inline">{t("moduleAccess")}</span>
                                  </Button>
                                )}

                                {/* 5. Deactivation / Terminate Collaboration or Reactivation (قطع همکاری / فعال‌سازی مجدد) */}
                                {canEditModuleAccess && (() => {
                                  const isCurrentlyActive = user.accountStatus === 'active' || user.status === 'active' || user.employmentStatus === 'فعال';
                                  return (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="xs"
                                      onClick={() => handleToggleEmploymentStatus(user)}
                                      className={cn(
                                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer h-auto",
                                        isCurrentlyActive
                                          ? "text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10"
                                          : "text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/10"
                                      )}
                                      title={isCurrentlyActive ? (isRtl ? "قطع همکاری (غیرفعال‌سازی)" : "Terminate Collaboration") : (isRtl ? "فعال‌سازی مجدد" : "Reactivate")}
                                    >
                                      {isCurrentlyActive ? (
                                        <>
                                          <UserX size={13} className="shrink-0 text-rose-500" />
                                          <span className="hidden sm:inline">{isRtl ? "قطع همکاری" : "Deactivate"}</span>
                                        </>
                                      ) : (
                                        <>
                                          <UserCheck size={13} className="shrink-0 text-emerald-500" />
                                          <span className="hidden sm:inline">{isRtl ? "فعال‌سازی" : "Reactivate"}</span>
                                        </>
                                      )}
                                    </Button>
                                  );
                                })()}

                                {/* 6. Revoke Session / Force Logout (خروج اجباری و ابطال نشست) */}
                                {canEditModuleAccess && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => toggleAccordion(user.id, 'revoke')}
                                    className={cn(
                                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer h-auto",
                                      isAccordionOpen && activeAccordion?.type === 'revoke'
                                        ? "bg-rose-600 text-white shadow-2xs font-semibold hover:bg-rose-700"
                                        : "text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10"
                                    )}
                                    title={isRtl ? "ابطال نشست و خروج اجباری کاربر" : "Revoke Session & Force Logout"}
                                  >
                                    <LogOut size={13} className="shrink-0 text-rose-500" />
                                    <span className="hidden sm:inline">{isRtl ? "ابطال نشست" : "Revoke"}</span>
                                  </Button>
                                )}

                                <div className="h-3.5 w-px bg-border/40 mx-0.5 shrink-0" />

                                {/* 5. Open in Dashboard (مشاهده در داشبورد - بدون اسم، آیکون آخر) */}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => handleSelectAndGoHome(user)}
                                  className="size-7 rounded-lg flex items-center justify-center text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                                  title={t("viewInDashboard")}
                                  aria-label={t("viewInDashboard")}
                                >
                                  <LayoutDashboard size={14} className="shrink-0" />
                                </Button>
                              </div>

                              {/* ── Fixed 28px slot for Close (X) so the tab width NEVER shifts when X appears ── */}
                              <div className="size-7 flex items-center justify-center shrink-0 ms-1">
                                {(isAccordionOpen || isTrayOpen) && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    onClick={() => {
                                      setActiveAccordion(null);
                                      setOpenTrayUserId(null);
                                    }}
                                    className="size-6.5 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-background/80 dark:hover:bg-card transition-colors cursor-pointer"
                                    title={t("cancel")}
                                    aria-label={t("cancel")}
                                  >
                                    <X size={13} className="shrink-0" />
                                  </Button>
                                )}
                              </div>
                            </div>

                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>

                  </tbody>
                );
              })
            )}
        </table>
      </div>

      {/* ── Load More & Total Count Footer ── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3.5 mt-2 border-t border-border/40 text-xs text-muted-foreground shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-medium">
            {isRtl
              ? `نمایش ${Math.min(displayLimit, filteredUsers.length)} از ${filteredUsers.length} پرسنل و کاربر`
              : `Showing ${Math.min(displayLimit, filteredUsers.length)} of ${filteredUsers.length} users`}
          </span>
          {displayLimit < filteredUsers.length && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted font-mono font-medium">
              {filteredUsers.length - displayLimit} {isRtl ? "کاربر دیگر" : "more"}
            </span>
          )}
        </div>

        {displayLimit < filteredUsers.length && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDisplayLimit((prev) => prev + 100)}
              className="h-8.5 px-4 rounded-xl font-bold border-primary/30 text-primary hover:bg-primary/10 gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              <ChevronDown className="size-4" />
              <span>{isRtl ? "بارگذاری و نمایش ۱۰۰ کاربر بیشتر" : "Load 100 More Users"}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDisplayLimit(filteredUsers.length)}
              className="h-8.5 px-3 rounded-xl text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <span>{isRtl ? "نمایش همه" : "Show All"}</span>
            </Button>
          </div>
        )}
      </div>

      {/* ─── Fullscreen Lightbox Modal ─────────────────────────────── */}
      {lightboxDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setLightboxDoc(null)}
        >
          {/* Top Controls */}
          <div
            className="absolute top-4 inset-x-4 flex items-center justify-between z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-white">
              <span className="font-bold text-sm">{lightboxDoc.title}</span>
              <span className="text-xs text-white/60 font-mono" dir="ltr">
                {lightboxDoc.fileName}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                className="size-9 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <ZoomIn className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                className="size-9 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <ZoomOut className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="size-9 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <RotateCw className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setZoom(1);
                  setRotation(0);
                }}
                className="size-9 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-mono cursor-pointer"
              >
                1:1
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLightboxDoc(null)}
                className="size-9 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="size-5" />
              </Button>
            </div>
          </div>

          {/* Image Canvas */}
          <div
            className="relative max-w-[90vw] max-h-[85vh] overflow-hidden flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxDoc.src}
              alt={lightboxDoc.title}
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transition: "transform 0.2s ease-out",
              }}
              className="max-w-full max-h-[80vh] object-contain rounded-xl select-none shadow-2xl"
            />
          </div>
        </div>
      )}

      {/* Personnel Import Modal */}
      <AdminPersonnelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        existingUsers={users}
        onImportSuccess={(updatedUsers) => {
          setUsers(updatedUsers);
          if (onRefresh) onRefresh();
        }}
      />

      {/* Quick User Creation Modal */}
      <AdminQuickUserModal
        isOpen={isQuickUserModalOpen}
        onClose={() => setIsQuickUserModalOpen(false)}
        existingUsersCount={users.length}
        onUserCreated={(newUser) => {
          setUsers((prev) => [newUser, ...prev]);
          setSelectedUser(newUser);
          if (onRefresh) onRefresh();
        }}
      />

      {/* Global Force Logout & Revoke All Sessions Confirmation Dialog */}
      <Dialog open={isRevokeAllModalOpen} onOpenChange={setIsRevokeAllModalOpen}>
        <DialogContent className="max-w-md p-6 rounded-2xl">
          <DialogHeader className="gap-2">
            <div className="size-11 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center mb-1">
              <ShieldAlert className="size-6" />
            </div>
            <DialogTitle className="text-base font-bold text-foreground">
              {isRtl ? "خروج اجباری و ابطال نشست تمامی کاربران" : "Force Logout & Revoke All Sessions"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {isRtl
                ? "آیا از صدور فرمان خروج اجباری و ابطال نشست تمامی کاربران اطمینان دارید؟ کلیه کاربران آنلاین و فعال در سراسر شرکت بلافاصله از سامانه خارج شده و ملزم به ورود مجدد خواهند بود (نشست کاربری شما حفظ خواهد شد)."
                : "Are you sure you want to revoke all active user sessions across the entire system? All online users will be forcefully logged out immediately (your own session will be preserved)."}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-2 mt-4 pt-3 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isRevokingAll}
              onClick={() => setIsRevokeAllModalOpen(false)}
              className="rounded-xl text-xs h-9"
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isRevokingAll}
              onClick={handleRevokeAllSessions}
              className="rounded-xl text-xs h-9 gap-1.5 font-semibold bg-rose-600 hover:bg-rose-700 text-white"
            >
              {isRevokingAll ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{isRtl ? "در حال ابطال نشست‌ها..." : "Revoking..."}</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="size-3.5" />
                  <span>{isRtl ? "تأیید و ابطال کلیه نشست‌ها" : "Confirm Revoke All"}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Quick Organizational Position Assignment Dialog */}
      <Dialog open={Boolean(posModalUser)} onOpenChange={(open) => { if (!open) setPosModalUser(null); }}>
        <DialogContent
          dir={isRtl ? "rtl" : "ltr"}
          className="w-[95vw] max-w-md p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden"
        >
          <DialogHeader className="m-0 p-5 pb-3 border-b border-border/40 bg-muted/15">
            <DialogTitle className="text-sm font-bold text-foreground">
              {isRtl ? "تعیین سمت سازمانی" : "Assign Organizational Position"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              {posModalUser
                ? formatPersonName(posModalUser.fullNameFa || posModalUser.fullName || posModalUser.name, locale)
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="p-5 space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                {isRtl ? "دپارتمان / بخش" : "Department"}
              </Label>
              <Combobox
                options={getOrganizationDepartmentOptions(isRtl, liveDepartments)}
                value={posDept}
                onChange={(val) => {
                  const nextDept = val || "";
                  setPosDept(nextDept);
                  const dObj = resolveOrganizationDepartment(nextDept, liveDepartments);
                  if (dObj.roles.length > 0 && !dObj.roles.some((r) => r.titleFa === posRole)) {
                    setPosRole(dObj.roles[0].titleFa);
                  }
                }}
                allowClear={true}
                size="sm"
                placeholder={isRtl ? "انتخاب دپارتمان..." : "Select department..."}
                searchPlaceholder={isRtl ? "جستجوی دپارتمان..." : "Search department..."}
                triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                {isRtl ? "سمت سازمانی" : "Organizational Position"}
              </Label>
              <Combobox
                options={getOrganizationRoleOptions(posDept || undefined, isRtl, liveDepartments)}
                value={posRole}
                onChange={(val) => setPosRole(val || "")}
                allowClear={true}
                size="sm"
                placeholder={isRtl ? "انتخاب سمت..." : "Select position..."}
                searchPlaceholder={isRtl ? "جستجوی سمت..." : "Search position..."}
                triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs font-medium"
              />
            </div>
          </div>

          <DialogFooter className="m-0 p-4 border-t border-border/40 bg-muted/15 flex flex-row items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSavingPos}
              onClick={() => handleSaveQuickPosition(true)}
              className="rounded-xl text-xs h-8.5 border-rose-500/40 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
            >
              {isRtl ? "حذف سمت" : "Clear"}
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSavingPos}
                onClick={() => setPosModalUser(null)}
                className="rounded-xl text-xs h-8.5 cursor-pointer"
              >
                {t("cancel")}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSavingPos || !posRole.trim()}
                onClick={() => handleSaveQuickPosition(false)}
                className="rounded-xl text-xs h-8.5 font-bold cursor-pointer"
              >
                {isSavingPos ? (isRtl ? "در حال ذخیره..." : "Saving...") : (isRtl ? "ذخیره سمت" : "Save Position")}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
