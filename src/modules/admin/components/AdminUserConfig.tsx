"use client";

import React, { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { User, UserModuleAccess, MonthlyBonusItem, type InsuranceHistoryRecord } from "../types/admin.types";
import { detectBankFromSheba } from "@/utils/shebaValidator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { formatPersonName, formatRoleName } from "@/lib/person-names";
import { getRoleRingClass, getRoleGradient, getRoleGlowShadow, getRoleBadgeClass } from "@/lib/role-avatar";
import { UserCircle as UserCircle2, Envelope as Mail, Phone, Briefcase, GraduationCap, Handshake as HeartHandshake, CreditCard, Plus, Minus, Trash as Trash2, Star, CaretDown as ChevronDown, Check, ArrowCounterClockwise as RotateCcw, Sparkle as Sparkles, Users, UserPlus, ArrowRight, ArrowLeft, CurrencyDollar as DollarSign, Buildings as Building2, CheckCircle as CheckCircle2, Globe, ShieldCheck, Lock, Key as KeyRound, Eye, EyeSlash as EyeOff, ArrowsClockwise as RefreshCw, Copy, Clock, Money as Banknote, CalendarBlank as Calendar, WarningCircle as AlertCircle, XCircle, FileText as FileCheck, Folder as FolderGit2, ArrowSquareOut as ExternalLink, Tag, Funnel as Filter } from "@phosphor-icons/react";
import { toast } from "sonner";
import { useConfirm } from "@/hooks/use-confirm";
import { api } from "@/services";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { UserGear as UserCog } from "@phosphor-icons/react";
import {
  getDegreeOptions,
  getSupplementaryPlanOptions,
  getContractTypeOptions,
  getStudyFieldOptions,
  getUniversityOptions,
  getBankNameOptions,
  getInsuranceHistoryYearOptions,
  getInsuranceHistoryMonthsOptions,
} from "@/config/profile-options";
import {
  CompanyId,
  getCompanyFromEmail,
  isValidCorporateEmail,
  formatEmailWithDomain,
  AllowedCompanyDomain,
  extractEmailUsername,
  isHoldingExecutiveEmail,
  COMPANIES,
} from "../utils/company";
import { toAsciiDigits } from "../utils/date-formatter";
import { AdminModuleAccessStep } from "./AdminModuleAccessStep";
import {
  getOrganizationDepartmentOptions,
  getOrganizationRoleOptions,
  resolveOrganizationDepartment,
  resolveOrganizationRole,
} from "@/config/organization";
import {
  ESP_DEPARTMENTS,
  ESP_LOCATIONS,
  ESP_ROLES,
  ESP_CONTRACT_TYPES,
  ESP_EMPLOYMENT_STATUSES,
  normalizeWorkLocation,
  normalizeContractType,
  toComboboxOptions,
} from "../data/esp-master-lists";
import {
  getDepartmentsForCompany,
  getJobTitlesForDepartment,
  getManagerialTitlesWithOccupants,
  SUPPLEMENTARY_INSURANCE_PROVIDERS,
  BASIC_INSURANCE_PROVIDERS,
} from "../data/organization-data";
import { SubordinateSelector } from "./SubordinateSelector";
import { DocumentUploadSection } from "@/modules/profile/components/document-upload-section";
import type { UserUploadedDocument, UserRole } from "@/types/auth";

export interface AdminUserConfigProps {
  selectedUser?: User | null;
  users: User[];
  setUsers: (u: User[] | ((prev: User[]) => User[])) => void;
  setSelectedUser?: (u: User) => void;
  onRefresh?: () => Promise<void> | void;
  availableModules?: any[];
  tMenu?: any;
  handleToggleModuleAccess?: (moduleId: string, checked: boolean) => void;
  handleToggleAllModulesAccess?: (checked: boolean) => void;
}

type SegmentId = "identity" | "org" | "personal" | "education" | "skills" | "documents" | "compensation";

interface FormState {
  // 1. Identity & Credentials
  firstNameFa: string;
  lastNameFa: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  password?: string;
  phone: string;
  nationalId: string;
  role: UserRole;
  companyId: CompanyId;

  // 2. Organization & Job
  department: string;
  jobTitle: string;
  manager: string;
  subordinates?: string[];
  employeeId?: string;
  joinDate?: string;
  contractType?: string;
  workMode: "office" | "factory" | "site" | "remote";

  // 3. Personal & Insurance
  age: number;
  birthDate?: string;
  maritalStatus: "single" | "married" | string;
  childrenCount: number;
  insuranceType: "none" | "socialSecurity" | "complementary" | string;
  insuranceCode?: string;
  supplementaryPlan?: "golden" | "silver" | "special" | "none";
  supplementaryProvider?: string;
  shebaNumber?: string;
  bankAccountNumber?: string;
  bankName?: string;
  insuranceHistory?: InsuranceHistoryRecord[];

  // 4. Education & Skills
  educationDegree: string;
  educationField: string;
  university?: string;
  graduationYear?: string;
  skills?: { id: string; name: string; level: number }[];
  projects?: any[];
  experiences?: any[];

  // 5. Uploaded Documents
  documents?: UserUploadedDocument[];

  // 6. Modules Access
  modulesAccess: UserModuleAccess[];

  // 7. Compensation & Benefits
  salary: number;
  hasOvertime: boolean;
  maxOvertimeHours: number;
  monthlyBonusType: "cash" | "mission_days" | "none";
  monthlyBonusAmount: number;
  monthlyBonusTitle: string;
  monthlyBonuses: MonthlyBonusItem[];
}

export const generateRandomPassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  let pwd = "Esp@";
  for (let i = 0; i < 6; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
};

export const PRESET_SUGGESTED_SKILLS = [
  { fa: "پایپینگ و خطوط لوله", en: "Piping & Pipelines" },
  { fa: "کنترل پروژه و P6", en: "Project Control & P6" },
  { fa: "ابزار دقیق و اتوماسیون", en: "Instrumentation & Control" },
  { fa: "بازرسی فنی و NDT", en: "Technical Inspection & NDT" },
  { fa: "مهندسی فرآیند و شیمی", en: "Process & Chemical" },
  { fa: "طراحی سازه (Civil)", en: "Civil & Structural" },
  { fa: "اتوکد و سالیدورکس", en: "AutoCAD & SolidWorks" },
  { fa: "ایمنی و بهداشت (HSE)", en: "HSE Management" },
];

const INITIAL_FORM: FormState = {
  firstNameFa: "",
  lastNameFa: "",
  firstName: "",
  lastName: "",
  name: "",
  email: "",
  password: generateRandomPassword(),
  phone: "",
  nationalId: "",
  role: "user",
  companyId: "euroslot",

  department: "engineering",
  jobTitle: "",
  manager: "",
  subordinates: [],
  employeeId: "",
  joinDate: "",
  contractType: "full_time",
  workMode: "office",

  age: 28,
  birthDate: "",
  maritalStatus: "single",
  childrenCount: 0,
  insuranceType: "socialSecurity",
  insuranceCode: "",
  supplementaryPlan: "golden",
  supplementaryProvider: "SOS",
  shebaNumber: "",
  bankAccountNumber: "",
  bankName: "",
  insuranceHistory: [],

  educationDegree: "bachelors",
  educationField: "",
  university: "",
  graduationYear: "",
  skills: [
    { id: "sk-1", name: "مهندسی متالورژی", level: 4 },
    { id: "sk-2", name: "کنترل کیفیت متریال", level: 4 },
  ],
  projects: [],
  experiences: [],
  documents: [],

  modulesAccess: [
    { moduleId: "knowledge", hasAccess: true, accessLevel: "read", usagePercentage: 0, hoursSpent: "00:00:00" },
    { moduleId: "/dictionary", hasAccess: true, accessLevel: "read", usagePercentage: 0, hoursSpent: "00:00:00" },
    { moduleId: "/did-you-know", hasAccess: true, accessLevel: "read", usagePercentage: 0, hoursSpent: "00:00:00" },
    { moduleId: "/aparat", hasAccess: true, accessLevel: "read", usagePercentage: 0, hoursSpent: "00:00:00" },
    { moduleId: "/dashboard/projects", hasAccess: true, accessLevel: "read", usagePercentage: 0, hoursSpent: "00:00:00" },
    { moduleId: "/dashboard/tasks", hasAccess: true, accessLevel: "read", usagePercentage: 0, hoursSpent: "00:00:00" },
  ],

  salary: 350000000,
  hasOvertime: true,
  maxOvertimeHours: 40,
  monthlyBonusType: "cash",
  monthlyBonusAmount: 25000000,
  monthlyBonusTitle: "پاداش حسن انجام کار و بهره‌وری",
  monthlyBonuses: [
    {
      id: "b-init-1",
      title: "پاداش حسن انجام کار و بهره‌وری",
      type: "cash",
      amount: 25000000,
    }
  ],
};

const sanitizePersian = (text: string) => {
  return text.replace(/[^ \u0600-\u06FF\uFB8A\u067E\u0686\u06AF\u200C]/g, "");
};

const sanitizeEnglish = (text: string) => {
  return text.replace(/[^ a-zA-Z'-]/g, "");
};

const normalizeDigits = (val: string) => {
  return val.replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString());
};

export function AdminUserConfig({
  selectedUser,
  users,
  setUsers,
  setSelectedUser,
  availableModules,
  tMenu,
  onRefresh,
}: AdminUserConfigProps) {
  const t = useTranslations("Admin");
  const locale = useLocale();
  const isRtl = locale === "fa";
  const { confirm } = useConfirm();
  const { user: currentUser, updateUser: updateUserStore } = useAuth();

  const [isEditMode, setIsEditMode] = useState<boolean>(Boolean(selectedUser));
  const [isQuickMode, setIsQuickMode] = useState<boolean>(!Boolean(selectedUser));

  const [form, setForm] = useState<FormState>(() => ({
    ...INITIAL_FORM,
    password: generateRandomPassword(),
  }));

  useEffect(() => {
    if (selectedUser) {
      setIsEditMode(true);
      setIsQuickMode(false);
      setForm({
        firstNameFa: selectedUser.firstNameFa || selectedUser.fullNameFa?.split(" ")[0] || "",
        lastNameFa: selectedUser.lastNameFa || selectedUser.fullNameFa?.split(" ").slice(1).join(" ") || "",
        firstName: selectedUser.firstName || selectedUser.fullName?.split(" ")[0] || "",
        lastName: selectedUser.lastName || selectedUser.fullName?.split(" ").slice(1).join(" ") || "",
        name: selectedUser.name || "",
        email: selectedUser.email || "",
        password: "",
        phone: selectedUser.phone || "",
        nationalId: selectedUser.nationalId || "",
        role: selectedUser.role || "user",
        companyId: (selectedUser.companyId as CompanyId) || "euroslot",
        department: selectedUser.department || "engineering",
        jobTitle: selectedUser.jobTitle || "",
        manager: selectedUser.manager || "",
        subordinates: selectedUser.subordinates || [],
        employeeId: selectedUser.employeeId || "",
        joinDate: selectedUser.joinDate || "",
        contractType: selectedUser.contractType || "full_time",
        workMode: (selectedUser.workLocation as any) || "office",
        age: selectedUser.age || 30,
        birthDate: selectedUser.birthDate || "",
        maritalStatus: selectedUser.maritalStatus || "single",
        childrenCount: selectedUser.childrenCount ?? 0,
        insuranceType: selectedUser.insuranceType || "complementary",
        insuranceCode: selectedUser.insuranceCode || "",
        supplementaryPlan: (selectedUser.supplementaryPlan as any) || "golden",
        supplementaryProvider: selectedUser.supplementaryProvider || "SOS",
        shebaNumber: selectedUser.shebaNumber || "",
        bankAccountNumber: selectedUser.bankAccountNumber || (selectedUser as any).bankAccount || "",
        bankName: (selectedUser as any).bankName || "",
        insuranceHistory: Array.isArray((selectedUser as any).insuranceHistory) ? (selectedUser as any).insuranceHistory : [],
        educationDegree: selectedUser.educationDegree || "master",
        educationField: selectedUser.educationField || "",
        university: selectedUser.university || "",
        graduationYear: selectedUser.graduationYear || "",
        skills: selectedUser.skills?.map((s, idx) => ({ id: `sk-${idx}`, name: s.name, level: Math.round(s.rate / 20) || 4 })) || [],
        projects: (selectedUser.projects || []) as any,
        experiences: (selectedUser.experiences || []) as any,
        documents: selectedUser.documents || [],
        modulesAccess: selectedUser.modulesAccess || [],
        salary: selectedUser.salary || 350000000,
        hasOvertime: selectedUser.hasOvertime ?? true,
        maxOvertimeHours: selectedUser.maxOvertimeHours || 40,
        monthlyBonusType: selectedUser.monthlyBonusType || "cash",
        monthlyBonusAmount: selectedUser.monthlyBonusAmount || 25000000,
        monthlyBonusTitle: selectedUser.monthlyBonusTitle || "",
        monthlyBonuses: selectedUser.monthlyBonuses || [],
      });
    } else {
      setIsEditMode(false);
      setIsQuickMode(true);
      setForm({
        ...INITIAL_FORM,
        password: generateRandomPassword(),
      });
    }
  }, [selectedUser]);
  const [activeSegment, setActiveSegment] = useState<SegmentId>("identity");
  const [openSegment, setOpenSegment] = useState<SegmentId | null>("identity");
  const [confirmedSegments, setConfirmedSegments] = useState<Set<SegmentId>>(new Set());
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [skillsSubTab, setSkillsSubTab] = useState<"skills" | "projects" | "experience">("skills");
  const [projTypeFilter, setProjTypeFilter] = useState<"all" | "esp" | "personal">("all");
  const [expTypeFilter, setExpTypeFilter] = useState<"all" | "esp" | "personal">("all");

  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState(4);

  // Projects Management
  const [newProjTitle, setNewProjTitle] = useState("");
  const [newProjType, setNewProjType] = useState<"esp" | "personal">("esp");
  const [newProjRole, setNewProjRole] = useState("");
  const [newProjClient, setNewProjClient] = useState("");
  const [newProjDates, setNewProjDates] = useState("");
  const [newInsHistYear, setNewInsHistYear] = useState("1405");
  const [newInsHistMonths, setNewInsHistMonths] = useState("12");
  const [newInsHistNote, setNewInsHistNote] = useState("");

  const handleAddProject = () => {
    const title = newProjTitle.trim();
    if (!title) {
      toast.warning(isRtl ? "عنوان پروژه الزامی است." : "Project title is required.");
      return;
    }
    const newProj = {
      id: `proj-${Date.now()}`,
      title,
      type: newProjType,
      role: newProjRole.trim() || undefined,
      client: newProjClient.trim() || undefined,
      company: newProjType === "esp" ? "یورواسلات پارس" : (newProjClient.trim() || undefined),
      startDate: newProjDates.trim() || undefined,
    };
    setForm((prev) => ({
      ...prev,
      projects: [...(prev.projects || []), newProj],
    }));
    setNewProjTitle("");
    setNewProjRole("");
    setNewProjClient("");
    setNewProjDates("");
    toast.success(isRtl ? `پروژه «${title}» افزوده شد.` : `Project "${title}" added.`);
  };

  const handleRemoveProject = (id: string) => {
    setForm((prev) => ({
      ...prev,
      projects: (prev.projects || []).filter((p: any) => p.id !== id),
    }));
    toast.info(isRtl ? "پروژه حذف شد." : "Project removed.");
  };

  // Experience Management
  const [newExpTitle, setNewExpTitle] = useState("");
  const [newExpType, setNewExpType] = useState<"esp" | "personal">("esp");
  const [newExpCompany, setNewExpCompany] = useState("");
  const [newExpDept, setNewExpDept] = useState("");
  const [newExpDates, setNewExpDates] = useState("");

  const handleAddExperience = () => {
    const title = newExpTitle.trim();
    if (!title) {
      toast.warning(isRtl ? "عنوان شغلی الزامی است." : "Job title is required.");
      return;
    }
    const newExp = {
      id: `exp-${Date.now()}`,
      title,
      type: newExpType,
      company: newExpType === "esp" ? "یورواسلات پارس" : (newExpCompany.trim() || "سازمان دیگر"),
      department: newExpDept.trim() || undefined,
      startDate: newExpDates.trim() || undefined,
    };
    setForm((prev) => ({
      ...prev,
      experiences: [...(prev.experiences || []), newExp],
    }));
    setNewExpTitle("");
    setNewExpCompany("");
    setNewExpDept("");
    setNewExpDates("");
    toast.success(isRtl ? `سابقه کاری «${title}» افزوده شد.` : `Experience "${title}" added.`);
  };

  const handleRemoveExperience = (id: string) => {
    setForm((prev) => ({
      ...prev,
      experiences: (prev.experiences || []).filter((e: any) => e.id !== id),
    }));
    toast.info(isRtl ? "سابقه شغلی حذف شد." : "Experience removed.");
  };

  const handleAddSkill = (name?: string, level?: number) => {
    const skillTitle = (name || newSkillName).trim();
    if (!skillTitle) return;
    const skillLvl = level ?? newSkillLevel;
    const exists = (form.skills || []).some(
      (s) => s.name.toLowerCase() === skillTitle.toLowerCase()
    );
    if (exists) {
      toast.warning(isRtl ? "این مهارت قبلاً اضافه شده است." : "This skill already exists.");
      return;
    }
    const newSkill = {
      id: `sk-${Date.now()}`,
      name: skillTitle,
      level: skillLvl,
    };
    setForm((prev) => ({
      ...prev,
      skills: [...(prev.skills || []), newSkill],
    }));
    setNewSkillName("");
    toast.success(isRtl ? `مهارت «${skillTitle}» افزوده شد.` : `Added skill "${skillTitle}".`);
  };

  const handleRemoveSkill = (skillIdOrName: string) => {
    setForm((prev) => ({
      ...prev,
      skills: (prev.skills || []).filter(
        (s) => s.id !== skillIdOrName && s.name !== skillIdOrName
      ),
    }));
    toast.info(isRtl ? "مهارت حذف شد." : "Skill removed.");
  };

  const handleUpdateSkillLevel = (skillIdOrName: string, level: number) => {
    setForm((prev) => ({
      ...prev,
      skills: (prev.skills || []).map((s) =>
        s.id === skillIdOrName || s.name === skillIdOrName ? { ...s, level } : s
      ),
    }));
  };

  const detectedCompany = form.companyId === "holding"
    ? COMPANIES.holding
    : form.companyId === "npceram"
      ? COMPANIES.npceram
      : COMPANIES.euroslot;

  const handleSelectCompany = (companyId: CompanyId) => {
    setForm((prev) => {
      const username = extractEmailUsername(prev.email);
      let targetDomain: AllowedCompanyDomain = "euroslotpars.com";
      if (companyId === "npceram") targetDomain = "npceram.com";
      else targetDomain = "euroslotpars.com";

      // If user had already entered a username, adapt email cleanly without losing the name
      const updatedEmail = username ? `${username}@${targetDomain}` : "";
      return {
        ...prev,
        companyId,
        email: updatedEmail,
      };
    });
    toast.info(
      isRtl
        ? companyId === "holding"
          ? "شرکت روی «هلدینگ و گروه (دسترسی مشترک)» تنظیم شد."
          : companyId === "npceram"
            ? "شرکت روی «نانو پالایش» تنظیم شد."
            : "شرکت روی «یورواسلات پارس» تنظیم شد."
        : `Company set to ${companyId === "holding" ? "Holding & Group" : companyId === "npceram" ? "NPCeram" : "Euroslot Pars"}`
    );
  };

  const handleAttachDomain = (domain: "euroslotpars.com" | "npceram.com") => {
    const rawUsername = extractEmailUsername(form.email) || "";
    const cleanUser = rawUsername.replace(/@.*$/, "").trim();
    const updatedEmail = cleanUser ? `${cleanUser}@${domain}` : `@${domain}`;
    const newCompanyId = domain === "npceram.com"
      ? (form.companyId === "holding" ? "holding" : "npceram")
      : (form.companyId === "holding" ? "holding" : "euroslot");
    setForm((prev) => ({
      ...prev,
      email: updatedEmail,
      companyId: newCompanyId,
    }));
  };

  const handleEmailChange = (val: string) => {
    const clean = val.trim();
    const lower = clean.toLowerCase();
    let newCompanyId = form.companyId;
    if (lower.includes("@npceram.com") && form.companyId !== "holding") {
      newCompanyId = "npceram";
    } else if (lower.includes("@euroslotpars.com") && form.companyId !== "holding") {
      newCompanyId = "euroslot";
    }
    setForm((prev) => ({ ...prev, email: clean, companyId: newCompanyId }));
  };

  const isEmailValid = React.useMemo(() => {
    if (!form.email.trim()) return false;
    const lower = form.email.trim().toLowerCase();
    const username = extractEmailUsername(lower);
    if (!username || username.length < 2) return false;
    if (form.companyId === "holding") {
      return lower.endsWith("@euroslotpars.com") || lower.endsWith("@npceram.com") || isValidCorporateEmail(lower);
    }
    if (form.companyId === "npceram") {
      return lower.endsWith("@npceram.com");
    }
    return lower.endsWith("@euroslotpars.com") || isValidCorporateEmail(lower);
  }, [form.email, form.companyId]);

  const isInvalidExternalDomain = Boolean(
    form.email.includes("@") &&
    !form.email.toLowerCase().endsWith("@euroslotpars.com") &&
    !form.email.toLowerCase().endsWith("@npceram.com") &&
    !isHoldingExecutiveEmail(form.email)
  );
  const isMissingDomain = Boolean(form.email.trim().length > 0 && !form.email.includes("@"));

  const fullNameFa = `${form.firstNameFa.trim()} ${form.lastNameFa.trim()}`.trim();
  const fullNameEn = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
  const previewDisplayName = (isRtl ? (fullNameFa || fullNameEn) : (fullNameEn || fullNameFa)) || form.name.trim();
  const previewSecondaryName = isRtl
    ? (fullNameFa && fullNameEn ? fullNameEn : "")
    : (fullNameEn && fullNameFa ? fullNameFa : "");

  // Canonical bilingual organization options
  const departmentOptions = React.useMemo(() => {
    return getOrganizationDepartmentOptions(isRtl);
  }, [isRtl]);

  const jobTitleOptions = React.useMemo(() => {
    return getOrganizationRoleOptions(form.department, isRtl);
  }, [form.department, isRtl]);

  const managerOptions = React.useMemo(() => {
    return getManagerialTitlesWithOccupants(form.companyId || detectedCompany.id, users, isRtl);
  }, [form.companyId, detectedCompany.id, users, isRtl]);

  const studyFieldOptions = React.useMemo(() => {
    return getStudyFieldOptions(locale);
  }, [locale]);

  const universityOptions = React.useMemo(() => {
    return getUniversityOptions(locale);
  }, [locale]);

  // Synchronize department when email domain / company switches, without blindly overwriting valid departments
  React.useEffect(() => {
    if (form.department && departmentOptions.length > 0) {
      const trimmed = form.department.trim();
      const matchedOpt = departmentOptions.find(
        (d) =>
          d.value.toLowerCase() === trimmed.toLowerCase() ||
          d.label.toLowerCase() === trimmed.toLowerCase()
      );
      if (matchedOpt && matchedOpt.value !== form.department) {
        setForm((prev) => ({ ...prev, department: matchedOpt.value }));
      }
    }
  }, [departmentOptions, form.department]);

  const roleOptions: { value: UserRole; label: string; desc: string; badge: string; color: string }[] = React.useMemo(() => [
    {
      value: "superadmin",
      label: t("roleSuperadmin"),
      desc: t("roleSuperadminDesc"),
      badge: isRtl ? "دسترسی کامل و نامحدود" : "Super Admin",
      color: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30",
    },
    {
      value: "admin",
      label: t("roleAdmin"),
      desc: t("roleAdminDesc"),
      badge: isRtl ? "مدیر سیستم" : "System Admin",
      color: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30",
    },
    {
      value: "dept_admin",
      label: t("roleDeptAdmin"),
      desc: t("roleDeptAdminDesc"),
      badge: isRtl ? "ادمین دپارتمان" : "Dept Admin",
      color: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30",
    },
    {
      value: "office_admin",
      label: t("roleOfficeAdmin"),
      desc: t("roleOfficeAdminDesc"),
      badge: isRtl ? "ادمین اداری" : "Office Admin",
      color: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30",
    },
    {
      value: "manager",
      label: t("roleManager"),
      desc: t("roleManagerDesc"),
      badge: isRtl ? "مدیریت و نظارت" : "Management",
      color: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30",
    },
    {
      value: "engineer",
      label: t("roleEngineer"),
      desc: t("roleEngineerDesc"),
      badge: isRtl ? "تخصصی مهندسی" : "Technical",
      color: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30",
    },
    {
      value: "staff",
      label: t("roleStaff"),
      desc: t("roleStaffDesc"),
      badge: isRtl ? "پرسنل سازمانی" : "Operations",
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    },
    {
      value: "customer",
      label: t("roleCustomer"),
      desc: t("roleCustomerDesc"),
      badge: isRtl ? "پورتال کارفرما" : "Client Portal",
      color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
    },
    {
      value: "user",
      label: t("roleUser"),
      desc: t("roleUserDesc"),
      badge: isRtl ? "کاربر پایه" : "Standard",
      color: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30",
    },
  ], [t, isRtl]);

  const assignableRoleOptions = React.useMemo(() => {
    if (currentUser?.role === 'superadmin') {
      return roleOptions;
    }
    if (currentUser?.role === 'admin') {
      return roleOptions.filter((r) => r.value !== 'superadmin' && (r.value !== 'admin' || (selectedUser && selectedUser.id === currentUser.id)));
    }
    return roleOptions.filter((r) => r.value !== 'superadmin' && r.value !== 'admin');
  }, [roleOptions, currentUser?.role, currentUser?.id, selectedUser]);

  const currentRoleMeta = roleOptions.find((r) => r.value === form.role) || roleOptions[5];

  const maritalOptions = [
    { value: "single", label: t("maritalStatusOptions.single") },
    { value: "married", label: t("maritalStatusOptions.married") },
  ];

  const insuranceOptions = [
    { value: "none", label: t("insuranceOptions.none") },
    { value: "socialSecurity", label: t("insuranceOptions.socialSecurity") },
    { value: "complementary", label: t("insuranceOptions.complementary") },
  ];

  const supplementaryPlanOptions = getSupplementaryPlanOptions(locale);

  const degreeOptions = getDegreeOptions(locale);

  const workModeOptions = [
    { value: "factory", label: isRtl ? "کارخانه" : "Factory" },
    { value: "office", label: isRtl ? "دفتر" : "Office" },
  ];

  const contractTypeOptions = getContractTypeOptions(locale);

  const formatNumberWithCommas = (val: number | string | undefined | null) => {
    if (val === undefined || val === null || val === "") return "";
    const str = typeof val === "string" ? val.replace(/,/g, "") : val.toString();
    const num = parseInt(str, 10);
    return isNaN(num) ? "" : num.toLocaleString();
  };

  // Segment filled checks
  const isSegmentFilled = (id: SegmentId): boolean => {
    switch (id) {
      case "identity": {
        const hasFa = Boolean(form.firstNameFa.trim().length > 0 || form.lastNameFa.trim().length > 0);
        const hasEn = Boolean(form.firstName.trim().length > 0 || form.lastName.trim().length > 0);
        const hasAnyName = Boolean(hasFa || hasEn || form.name.trim().length > 0);
        const hasPhone = Boolean(form.phone && form.phone.trim().length >= 10);
        const emailValidOrEmpty = !form.email.trim() || isValidCorporateEmail(form.email);
        return Boolean(hasAnyName && hasPhone && emailValidOrEmpty);
      }
      case "org":
        return Boolean(form.department && form.jobTitle.trim().length > 0 && form.joinDate && form.joinDate.trim().length > 0);
      case "personal":
        return Boolean(form.age >= 18 && form.maritalStatus && form.insuranceType);
      case "education":
        return Boolean(form.educationDegree && form.educationField.trim().length > 0);
      case "skills":
        return Boolean(form.skills && form.skills.length > 0);
      case "documents":
        return true;
      case "compensation":
        return Boolean(form.salary > 0);
      default:
        return false;
    }
  };

  // Step is only ticked if confirmed by Next AND info is currently filled (un-ticks if info cleared)
  const isSegmentTicked = (id: SegmentId): boolean => {
    return confirmedSegments.has(id) && isSegmentFilled(id);
  };

  const completedCount = [
    isSegmentTicked("identity"),
    isSegmentTicked("org"),
    isSegmentTicked("personal"),
    isSegmentTicked("education"),
    isSegmentTicked("skills"),
    isSegmentTicked("documents"),
    isSegmentTicked("compensation"),
  ].filter(Boolean).length;
  const progressPercent = Math.round((completedCount / 7) * 100);

  const SEGMENTS: {
    id: SegmentId;
    icon: React.ComponentType<{ className?: string }>;
    titleKey: string;
    descKey: string;
    stepNumber: number;
  }[] = [
      {
        id: "identity",
        icon: UserCircle2,
        titleKey: "segmentIdentity",
        descKey: "segmentIdentityDesc",
        stepNumber: 1,
      },
      {
        id: "org",
        icon: Briefcase,
        titleKey: "segmentOrg",
        descKey: "segmentOrgDesc",
        stepNumber: 2,
      },
      {
        id: "personal",
        icon: HeartHandshake,
        titleKey: "segmentPersonal",
        descKey: "segmentPersonalDesc",
        stepNumber: 3,
      },
      {
        id: "education",
        icon: GraduationCap,
        titleKey: "segmentEducation",
        descKey: "segmentEducationDesc",
        stepNumber: 4,
      },
      {
        id: "skills",
        icon: Star,
        titleKey: "segmentSkills",
        descKey: "segmentSkillsDesc",
        stepNumber: 5,
      },
      {
        id: "documents",
        icon: FileCheck,
        titleKey: "reqSegmentDocuments",
        descKey: "reqSegmentDocumentsDesc",
        stepNumber: 6,
      },
      {
        id: "compensation",
        icon: Banknote,
        titleKey: "reqSegmentCompensation",
        descKey: "reqSegmentCompensationDesc",
        stepNumber: 7,
      },
    ];

  const handleResetForm = () => {
    setForm({ ...INITIAL_FORM, password: generateRandomPassword() });
    setConfirmedSegments(new Set());
    setActiveSegment("identity");
    setOpenSegment("identity");
  };

  const handleNextStep = (currentId: SegmentId, nextId: SegmentId) => {
    if (currentId === "identity") {
      if (!form.email.trim()) {
        toast.error(isRtl ? "لطفاً ایمیل سازمانی کاربر را وارد کنید." : "Please enter user's corporate email.");
        return;
      }
      if (!isValidCorporateEmail(form.email)) {
        toast.error(
          isRtl
            ? "ایمیل سازمانی باید منحصراً متعلق به شرکت یورواسلات پارس (euroslotpars.com@) یا نانو پالایش (npceram.com@) باشد."
            : "Corporate email must end with @euroslotpars.com or @npceram.com."
        );
        return;
      }
    }
    if (!isSegmentFilled(currentId)) {
      toast.error(t("fillRequiredFields"));
      return;
    }
    setConfirmedSegments((prev) => new Set(prev).add(currentId));
    setActiveSegment(nextId);
    setOpenSegment(nextId);
  };

  const handleCreateUser = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    // 1. Mobile is strictly mandatory
    if (!form.phone?.trim() || form.phone.trim().length < 10) {
      toast.error(isRtl ? "شماره موبایل الزامی است (حداقل ۱۰ رقم)." : "Mobile phone number is required (at least 10 digits).");
      if (!isQuickMode) {
        setActiveSegment("identity");
        setOpenSegment("identity");
      }
      return;
    }

    // 2. Join Date is strictly mandatory
    if (!form.joinDate?.trim()) {
      toast.error(isRtl ? "تاریخ شروع به کار (Join Date) الزامی است." : "Join date is required.");
      if (!isQuickMode) {
        setActiveSegment("org");
        setOpenSegment("org");
      }
      return;
    }

    // 3. Name check (Persian & English both mandatory in Quick Mode)
    if (isQuickMode) {
      if (!form.firstNameFa.trim() || !form.lastNameFa.trim()) {
        toast.error(isRtl ? "نام و نام خانوادگی به فارسی الزامی است." : "Persian full name is required.");
        return;
      }
      if (!form.firstName.trim() || !form.lastName.trim()) {
        toast.error(isRtl ? "نام و نام خانوادگی به انگلیسی الزامی است." : "English full name is required.");
        return;
      }
    } else {
      const hasFa = Boolean(form.firstNameFa.trim().length > 0 || form.lastNameFa.trim().length > 0);
      const hasEn = Boolean(form.firstName.trim().length > 0 || form.lastName.trim().length > 0);
      const hasAnyName = Boolean(hasFa || hasEn || form.name.trim().length > 0);
      if (!hasAnyName) {
        toast.error(isRtl ? "نام و نام خانوادگی الزامی است." : "Full name is required.");
        setActiveSegment("identity");
        setOpenSegment("identity");
        return;
      }
    }

    // 4. Department & Job Title check
    if (!form.department || !form.jobTitle.trim()) {
      toast.error(isRtl ? "دپارتمان و سمت سازمانی الزامی است." : "Department and job title are required.");
      if (!isQuickMode) {
        setActiveSegment("org");
        setOpenSegment("org");
      }
      return;
    }

    // 5. Corporate email is optional; validate only if provided
    if (form.email.trim() && !isValidCorporateEmail(form.email)) {
      toast.error(
        isRtl
          ? "ایمیل سازمانی در صورت درج، باید منحصراً متعلق به شرکت یورواسلات پارس (euroslotpars.com@) باشد."
          : "Corporate email must end with @euroslotpars.com."
      );
      if (!isQuickMode) {
        setActiveSegment("identity");
        setOpenSegment("identity");
      }
      return;
    }

    // Generate fallback email if empty
    const cleanUsername = form.firstName.trim() && form.lastName.trim()
      ? `${form.firstName.trim().toLowerCase()[0]}.${form.lastName.trim().toLowerCase().replace(/[^a-z0-9]/g, "")}`
      : (form.employeeId?.trim().toLowerCase().replace(/[^a-z0-9]/g, "") || `u${form.phone.trim().slice(-6)}`);
    const effectiveEmail = form.email.trim() || `${cleanUsername}@euroslotpars.com`;

    // Password is optional; auto-generate if empty
    const effectivePassword = form.password?.trim() || generateRandomPassword();

    try {
      setIsSubmitting(true);
      setConfirmedSegments((prev) =>
        new Set(prev)
          .add("identity")
          .add("org")
          .add("personal")
          .add("education")
          .add("skills")
          .add("documents")
          .add("compensation")
      );

      const fullNameFa = `${form.firstNameFa.trim()} ${form.lastNameFa.trim()}`.trim();
      const fullNameEn = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
      const finalDisplayName = (isRtl ? (fullNameFa || fullNameEn) : (fullNameEn || fullNameFa)) || form.name.trim();

      // If in edit mode, update existing user
      if (isEditMode && selectedUser) {
        const updatedUserPayload: Partial<User> = {
          name: finalDisplayName,
          fullNameFa: fullNameFa || finalDisplayName,
          fullName: fullNameEn || finalDisplayName,
          firstNameFa: form.firstNameFa.trim(),
          lastNameFa: form.lastNameFa.trim(),
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          nationalId: form.nationalId.trim(),
          department: form.department,
          company: isRtl ? detectedCompany.nameFa : detectedCompany.nameEn,
          companyId: detectedCompany.id,
          role: form.role,
          jobTitle: form.jobTitle.trim(),
          manager: form.manager.trim(),
          subordinates: form.subordinates || [],
          employeeId: form.employeeId?.trim() || selectedUser.employeeId,
          joinDate: form.joinDate?.trim() || selectedUser.joinDate,
          workLocation: normalizeWorkLocation(form.workMode),
          location: normalizeWorkLocation(form.workMode),
          contractType: normalizeContractType(form.contractType),
          salary: Number(form.salary) || 350000000,
          hasOvertime: form.hasOvertime ?? true,
          maxOvertimeHours: form.hasOvertime ? (Number(form.maxOvertimeHours) || 40) : 0,
          monthlyBonusType: form.monthlyBonusType || "cash",
          monthlyBonusAmount: Number(form.monthlyBonusAmount) || 25000000,
          monthlyBonusTitle: form.monthlyBonusTitle?.trim(),
          monthlyBonuses: form.monthlyBonuses || [],
          age: Number(form.age) || 28,
          birthDate: form.birthDate?.trim() || "",
          maritalStatus: form.maritalStatus,
          childrenCount: Number(form.childrenCount) || 0,
          insuranceType: form.insuranceType,
          insuranceCode: form.insuranceCode?.trim() || "",
          supplementaryPlan: form.supplementaryPlan || "golden",
          supplementaryProvider: form.supplementaryProvider || "SOS",
          shebaNumber: form.shebaNumber?.trim() || "",
          bankAccountNumber: form.bankAccountNumber?.trim() || "",
          bankAccount: form.bankAccountNumber?.trim() || "",
          bankName: form.bankName?.trim() || "",
          insuranceHistory: form.insuranceHistory || [],
          educationDegree: form.educationDegree,
          educationField: form.educationField.trim(),
          university: form.university?.trim() || "",
          graduationYear: form.graduationYear?.trim() || "",
          skills: (form.skills || []).map((s: any) => ({ name: s.name, rate: (s.rate ?? s.level ?? 4) * 20 })),
          projects: form.projects || [],
          experiences: form.experiences || [],
          documents: form.documents || [],
          modulesAccess: form.modulesAccess,
        };

        const updated = await api.admin.updateUser(selectedUser.id, updatedUserPayload);
        const mergedUser = { ...selectedUser, ...updated, ...updatedUserPayload } as User;

        setUsers(users.map(u => u.id === selectedUser.id ? mergedUser : u));
        if (setSelectedUser) setSelectedUser(mergedUser);
        if (onRefresh) await onRefresh();

        if (currentUser && (currentUser.id === selectedUser.id || (currentUser.email && mergedUser.email && currentUser.email.toLowerCase() === mergedUser.email.toLowerCase()))) {
          const isSaeed = Boolean(
            ((currentUser.email && (currentUser.email.includes("jalili") || currentUser.email === "s.jalili@euroslotpars.com" || currentUser.email === "saeed@euroslotpars.com")) ||
            currentUser.id === "u-saeed" ||
            selectedUser.id === "u-saeed") &&
            !currentUser.email?.includes("saeedkhani") &&
            selectedUser.id !== "u-msaeedkhani"
          );
          const resolvedRole: UserRole = isSaeed || currentUser.role === "superadmin" ? "superadmin" : (mergedUser.role || currentUser.role);
          updateUserStore({
            ...updatedUserPayload,
            name: finalDisplayName,
            fullNameFa: fullNameFa || finalDisplayName,
            fullName: fullNameEn || finalDisplayName,
            email: mergedUser.email,
            mobile: mergedUser.phone,
            department: mergedUser.department,
            jobTitle: mergedUser.jobTitle,
            role: resolvedRole,
          });

          try {
            const rawAuth = localStorage.getItem("esp_auth_user");
            if (rawAuth) {
              const authObj = JSON.parse(rawAuth);
              localStorage.setItem("esp_auth_user", JSON.stringify({ ...authObj, ...updatedUserPayload }));
              localStorage.setItem("esp-auth-user", JSON.stringify({ ...authObj, ...updatedUserPayload }));
            }
          } catch { }
        }

        toast.success(
          isRtl
            ? `مشخصات «${mergedUser.name}» با موفقیت به‌روزرسانی و ذخیره شد.`
            : `User "${mergedUser.name}" successfully updated and saved.`
        );
        return;
      }

      const createdUserPayload: Partial<User> & { password?: string } = {
        name: finalDisplayName,
        firstNameFa: form.firstNameFa.trim(),
        lastNameFa: form.lastNameFa.trim(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: effectiveEmail,
        password: effectivePassword,
        phone: form.phone.trim(),
        nationalId: form.nationalId.trim(),
        department: form.department,
        company: "یورواسلات پارس",
        companyId: "euroslot",
        role: isEditMode && selectedUser ? selectedUser.role : "user",
        jobTitle: form.jobTitle.trim(),
        manager: form.manager.trim(),
        subordinates: form.subordinates || [],
        employeeId: form.employeeId?.trim() || `ESP-${Math.floor(1000 + Math.random() * 9000)}`,
        joinDate: form.joinDate?.trim() || new Date().toISOString().split("T")[0],
        workLocation: normalizeWorkLocation(form.workMode),
        location: normalizeWorkLocation(form.workMode),
        contractType: normalizeContractType(form.contractType),

        salary: Number(form.salary) || 350000000,
        hasOvertime: form.hasOvertime ?? true,
        maxOvertimeHours: form.hasOvertime ? (Number(form.maxOvertimeHours) || 40) : 0,
        monthlyBonusType: form.monthlyBonusType || "cash",
        monthlyBonusAmount: Number(form.monthlyBonusAmount) || 25000000,
        monthlyBonusTitle: form.monthlyBonusTitle?.trim() || (isRtl ? "پاداش حسن انجام کار و بهره‌وری" : "Performance Bonus"),
        monthlyBonuses: form.monthlyBonuses && form.monthlyBonuses.length > 0 ? form.monthlyBonuses : [
          {
            id: `b-${Date.now()}`,
            title: form.monthlyBonusTitle?.trim() || (isRtl ? "پاداش حسن انجام کار و بهره‌وری" : "Performance Bonus"),
            type: form.monthlyBonusType || "cash",
            amount: Number(form.monthlyBonusAmount) || 25000000,
          }
        ],

        age: Number(form.age) || 28,
        birthDate: form.birthDate?.trim() || "",
        maritalStatus: form.maritalStatus,
        childrenCount: Number(form.childrenCount) || 0,
        insuranceType: form.insuranceType,
        insuranceCode: form.insuranceCode?.trim() || "",
        supplementaryPlan: form.supplementaryPlan || "golden",
        supplementaryProvider: form.supplementaryProvider || "SOS",
        shebaNumber: form.shebaNumber?.trim() || "",
        bankAccountNumber: form.bankAccountNumber?.trim() || "",
        bankAccount: form.bankAccountNumber?.trim() || "",
        bankName: form.bankName?.trim() || "",
        insuranceHistory: form.insuranceHistory || [],

        educationDegree: form.educationDegree,
        educationField: form.educationField.trim(),
        university: form.university?.trim() || "",
        graduationYear: form.graduationYear?.trim() || "",
        skills: (form.skills || []).map((s: any) => ({ name: s.name, rate: s.rate ?? s.level ?? 5 })),
        projects: form.projects || [],
        experiences: form.experiences || [],
        documents: form.documents || [],

        status: "offline",
        accountStatus: "active",
        avatar: "",
        avatarColor: "#0284c7",
        daysInCompany: 1,
        doneProjects: 0,
        workingFormat: {
          office: form.workMode === "office" ? 80 : 20,
          factory: form.workMode === "factory" ? 80 : 10,
          mission: form.workMode === "site" ? 80 : 10,
          leave: 0,
        },
        modulesAccess: form.modulesAccess && form.modulesAccess.length > 0
          ? form.modulesAccess
          : [
            { moduleId: "/dashboard/projects", hasAccess: true, accessLevel: "read", usagePercentage: 0, hoursSpent: "00:00:00" },
            { moduleId: "/dashboard/tasks", hasAccess: true, accessLevel: "read", usagePercentage: 0, hoursSpent: "00:00:00" }
          ],
        isProfileCompleted: true,
        adminApproved: true,
        managerApproved: true,
        isEmailVerified: true,
        emailVerified: true,
      };

      const savedUser = await api.admin.createUser(createdUserPayload);

      // Bi-directional sync: update existing users who were assigned as subordinates to report to this user
      const updatedOtherUsers = users.map((u) => {
        if (form.subordinates?.includes(u.id)) {
          return { ...u, manager: savedUser.name || previewDisplayName };
        }
        return u;
      });

      const newUsers = [savedUser, ...updatedOtherUsers.filter(u => u.id !== savedUser.id && u.email !== savedUser.email)];
      setUsers(newUsers);
      if (setSelectedUser) {
        setSelectedUser(savedUser);
      }

      toast.success(
        isRtl
          ? `حساب کاربری «${savedUser.name}» با موفقیت ایجاد و در سیستم ثبت شد.`
          : `User "${savedUser.name}" successfully created and saved in the system.`
      );
      handleResetForm();
    } catch (err: any) {
      toast.error(err?.message || t("errorSaveProfileChanges"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const NextArrow = isRtl ? ArrowLeft : ArrowRight;
  const PrevArrow = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-5 min-h-0 overflow-y-auto px-2 sm:px-4 pb-12 scrollbar-hide">
      {/* Header Card */}
        <div className="bg-slate-100/90 dark:bg-slate-800/40 border border-border/40 rounded-[1.75rem] p-6 flex flex-col gap-5 relative overflow-hidden shadow-xs">
          <div className="flex items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-3.5">
              <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-inner">
                <UserPlus className="size-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                  <span>{isEditMode && selectedUser ? (isRtl ? `ویرایش مشخصات: ${formatPersonName(selectedUser.name, locale)}` : `Edit Profile: ${formatPersonName(selectedUser.name, locale)}`) : t("addNewUserTitle")}</span>
                  {isEditMode && selectedUser && (
                    <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                      {isRtl ? "حالت ویرایش" : "Edit Mode"}
                    </Badge>
                  )}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isEditMode && selectedUser
                    ? (isRtl ? "مشخصات هویتی، شغلی و سطح دسترسی کاربر را تغییر دهید و ذخیره کنید." : "Modify identity, career, and access levels for the selected user.")
                    : t("addNewUserDesc")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {!isEditMode && (
                <div className="flex items-center gap-1 p-0.5 bg-background/80 dark:bg-background/60 border border-border/60 rounded-xl shadow-2xs">
                  <Button
                    type="button"
                    size="xs"
                    variant={isQuickMode ? "default" : "ghost"}
                    onClick={() => setIsQuickMode(true)}
                    className="h-8 px-2.5 rounded-lg text-xs font-semibold gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="size-3 text-amber-500 fill-amber-500" />
                    <span>{isRtl ? "کوییک مد (ستاره‌دار)" : "Quick Mode"}</span>
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={!isQuickMode ? "default" : "ghost"}
                    onClick={() => setIsQuickMode(false)}
                    className="h-8 px-2.5 rounded-lg text-xs font-semibold gap-1.5 cursor-pointer"
                  >
                    <span>{isRtl ? "حالت جامع" : "Full Mode"}</span>
                  </Button>
                </div>
              )}
              {selectedUser && (
                <Button
                  type="button"
                  variant={isEditMode ? "secondary" : "default"}
                  size="sm"
                  onClick={() => {
                    const nextMode = !isEditMode;
                    setIsEditMode(nextMode);
                    if (!nextMode) {
                      setForm({
                        ...INITIAL_FORM,
                        password: generateRandomPassword(),
                      });
                    }
                  }}
                  className="h-9 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <UserCog className="size-3.5" />
                  <span>{isEditMode ? (isRtl ? "افزودن کاربر جدید" : "New User") : (isRtl ? "ویرایش کاربر انتخابی" : "Edit Selected")}</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetForm}
                className="h-9 px-3 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground border-border/50 hover:bg-background/80 transition-colors gap-1.5 cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                <span>{t("resetForm")}</span>
              </Button>
            </div>
          </div>

          {/* =================================================== */}
          {/* SEGMENTED LIST / STEP TABS CONTROL (FLEXIBLE WRAP - NO SCROLL) */}
          {/* =================================================== */}
          {(isEditMode || !isQuickMode) && (
          <div className="bg-background/60 dark:bg-background/40 border border-border/40 rounded-2xl p-2 flex flex-wrap items-center gap-1.5">
            {SEGMENTS.map((seg) => {
              const isActive = activeSegment === seg.id;
              const isCompleted = isSegmentTicked(seg.id);
              const Icon = seg.icon;

              return (
                <Button
                  key={seg.id}
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setActiveSegment(seg.id);
                    setOpenSegment(seg.id);
                  }}
                  className={cn(
                    "h-auto flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer select-none",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 hover:text-primary-foreground"
                      : isCompleted
                        ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/15"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/80"
                  )}
                >
                  <div
                    className={cn(
                      "size-5 rounded-lg flex items-center justify-center shrink-0 text-[11px] font-bold fa-num transition-colors",
                      isCompleted
                        ? isActive
                          ? "bg-emerald-500 text-white shadow-xs"
                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : isActive
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="size-3 stroke-[2.5]" />
                    ) : (
                      seg.stepNumber
                    )}
                  </div>
                  <span className="truncate">{t(seg.titleKey)}</span>
                </Button>
              );
            })}
          </div>
          )}
        </div>

        {/* =================================================== */}
        {/* QUICK MODE FORM (ONLY STARRED / MANDATORY FIELDS) */}
        {/* =================================================== */}
        {!isEditMode && isQuickMode ? (
          <div className="bg-slate-100/90 dark:bg-slate-800/40 border border-border/40 rounded-[1.75rem] p-6 flex flex-col gap-5 shadow-xs animate-in fade-in duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border/40 pb-4 gap-3">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                  <Sparkles className="size-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    {isRtl ? "فرم سریع ایجاد پرسنل (کوییک مد)" : "Quick Personnel Provisioning"}
                  </h3>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {isRtl
                      ? "تعریف سریع کاربر با ورود انحصاری فیلدهای ستاره‌دار الزامی"
                      : "Quickly provision new personnel by entering only mandatory starred fields"}
                  </p>
                </div>
              </div>
            </div>

            {/* Grid of Starred Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Full Name FA (Mandatory) */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>{isRtl ? "نام و نام خانوادگی (فارسی)" : "Full Name (Persian)"}</span>
                  <span className="text-rose-500 text-[11px] font-bold">*</span>
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={form.firstNameFa}
                    onChange={(e) => setForm({ ...form, firstNameFa: e.target.value })}
                    placeholder={isRtl ? "نام (علیرضا)" : "First Name"}
                    required
                    className="h-10 bg-background border-border/60 rounded-xl text-xs"
                  />
                  <Input
                    value={form.lastNameFa}
                    onChange={(e) => setForm({ ...form, lastNameFa: e.target.value })}
                    placeholder={isRtl ? "نام خانوادگی (حسینی)" : "Last Name"}
                    required
                    className="h-10 bg-background border-border/60 rounded-xl text-xs"
                  />
                </div>
              </div>

              {/* 2. Full Name EN (Mandatory) */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>{isRtl ? "نام و نام خانوادگی (انگلیسی)" : "Full Name (English)"}</span>
                  <span className="text-rose-500 text-[11px] font-bold">*</span>
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    placeholder={isRtl ? "نام انگلیسی (e.g. Alireza)" : "First Name (EN)"}
                    dir="ltr"
                    required
                    className="h-10 bg-background border-border/60 rounded-xl text-xs text-start"
                  />
                  <Input
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    placeholder={isRtl ? "نام خانوادگی انگلیسی (e.g. Hosseini)" : "Last Name (EN)"}
                    dir="ltr"
                    required
                    className="h-10 bg-background border-border/60 rounded-xl text-xs text-start"
                  />
                </div>
              </div>

              {/* 3. Mobile Phone (Mandatory) */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Phone className="size-3.5 text-primary" />
                    <span>{isRtl ? "شماره موبایل" : "Mobile Phone"}</span>
                  </span>
                  <span className="text-rose-500 text-[11px] font-bold">*</span>
                </Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: normalizeDigits(e.target.value) })}
                  placeholder="09121234567"
                  dir="ltr"
                  required
                  className="h-10 bg-background border-border/60 rounded-xl text-xs font-mono fa-num text-start"
                />
              </div>

              {/* 4. Join Date (Mandatory) */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-primary" />
                    <span>{isRtl ? "تاریخ شروع به کار (Join Date)" : "Join Date"}</span>
                  </span>
                  <span className="text-rose-500 text-[11px] font-bold">*</span>
                </Label>
                <Input
                  type="date"
                  value={form.joinDate || new Date().toISOString().split("T")[0]}
                  onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
                  required
                  className="h-10 bg-background border-border/60 rounded-xl text-xs font-mono fa-num text-start"
                />
              </div>

              {/* 5. Personnel Code */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>{isRtl ? "کد پرسنلی" : "Personnel Code"}</span>
                  <span className="text-rose-500 text-[11px] font-bold">*</span>
                </Label>
                <Input
                  value={form.employeeId}
                  onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                  placeholder="ESP-739"
                  dir="ltr"
                  className="h-10 bg-background border-border/60 rounded-xl text-xs font-mono fa-num text-start"
                />
              </div>

              {/* 6. National ID */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isRtl ? "کد ملی" : "National ID"}
                </Label>
                <Input
                  value={form.nationalId}
                  onChange={(e) => setForm({ ...form, nationalId: normalizeDigits(e.target.value) })}
                  placeholder="0012345678"
                  dir="ltr"
                  maxLength={10}
                  className="h-10 bg-background border-border/60 rounded-xl text-xs font-mono fa-num text-start"
                />
              </div>

              {/* 7. Department */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>{isRtl ? "دپارتمان سازمانی" : "Department"}</span>
                  <span className="text-rose-500 text-[11px] font-bold">*</span>
                </Label>
                <Combobox
                  options={getOrganizationDepartmentOptions(isRtl)}
                  value={form.department}
                  onChange={(val) => {
                    setForm((prev) => {
                      const roles = getOrganizationRoleOptions(val, isRtl);
                      return {
                        ...prev,
                        department: val,
                        jobTitle: roles.length > 0 && !roles.some((r) => r.value === prev.jobTitle) ? roles[0].value : prev.jobTitle,
                      };
                    });
                  }}
                  allowClear={false}
                  size="sm"
                  triggerClassName="w-full justify-between h-10 rounded-xl bg-background border-border/60 text-xs"
                />
              </div>

              {/* 8. Job Title */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>{isRtl ? "سمت سازمانی / شغل" : "Job Title"}</span>
                  <span className="text-rose-500 text-[11px] font-bold">*</span>
                </Label>
                <Combobox
                  options={getOrganizationRoleOptions(form.department, isRtl)}
                  value={form.jobTitle}
                  onChange={(val) => setForm({ ...form, jobTitle: val })}
                  allowClear={false}
                  size="sm"
                  triggerClassName="w-full justify-between h-10 rounded-xl bg-background border-border/60 text-xs"
                />
              </div>

              {/* 9. Work Location (محل خدمت: فقط کارخانه و دفتر) */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>{isRtl ? "محل خدمت (لوکیشن)" : "Work Location"}</span>
                  <span className="text-rose-500 text-[11px] font-bold">*</span>
                </Label>
                <Combobox
                  options={toComboboxOptions(ESP_LOCATIONS, isRtl)}
                  value={normalizeWorkLocation(form.workMode)}
                  onChange={(val) => setForm({ ...form, workMode: val as any })}
                  allowClear={false}
                  size="sm"
                  triggerClassName="w-full justify-between h-10 rounded-xl bg-background border-border/60 text-xs"
                />
              </div>

              {/* 10. Contract Type (نوع قرارداد) */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>{isRtl ? "نوع قرارداد" : "Contract Type"}</span>
                  <span className="text-rose-500 text-[11px] font-bold">*</span>
                </Label>
                <Combobox
                  options={toComboboxOptions(ESP_CONTRACT_TYPES, isRtl)}
                  value={normalizeContractType(form.contractType)}
                  onChange={(val) => setForm({ ...form, contractType: val })}
                  allowClear={false}
                  size="sm"
                  triggerClassName="w-full justify-between h-10 rounded-xl bg-background border-border/60 text-xs"
                />
              </div>
            </div>

            {/* Optional Email & Password */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border/30">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">
                  {isRtl ? "ایمیل سازمانی (اختیاری - خودکار ساخته می‌شود)" : "Corporate Email (Optional - Auto-generated)"}
                </Label>
                <Input
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="user@euroslotpars.com"
                  dir="ltr"
                  className="h-10 bg-background border-border/60 rounded-xl text-xs font-mono text-start"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-muted-foreground flex items-center justify-between">
                  <span>{isRtl ? "کلمه عبور اولیه (اختیاری)" : "Initial Password (Optional)"}</span>
                  <span className="text-[10px] text-primary cursor-pointer hover:underline" onClick={() => setForm({ ...form, password: generateRandomPassword() })}>
                    {isRtl ? "تولید مجدد" : "Regenerate"}
                  </span>
                </Label>
                <Input
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Esp@123456"
                  dir="ltr"
                  className="h-10 bg-background border-border/60 rounded-xl text-xs font-mono text-start"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/40">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetForm}
                className="rounded-xl text-xs h-10 px-4 cursor-pointer"
              >
                {isRtl ? "انصراف و پاکسازی" : "Reset"}
              </Button>
              <Button
                type="button"
                onClick={() => handleCreateUser()}
                disabled={isSubmitting}
                className="rounded-xl text-xs h-10 px-6 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shadow-md cursor-pointer"
              >
                {isSubmitting ? <RefreshCw className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
                <span>{isSubmitting ? (isRtl ? "در حال ثبت..." : "Saving...") : (isRtl ? "تأیید و ایجاد کاربر" : "Create User")}</span>
              </Button>
            </div>
          </div>
        ) : (
          /* =================================================== */
          /* ACCORDION ITEMS CONTAINER */
          /* =================================================== */
          <div className="flex flex-col gap-4">
          {SEGMENTS.map((seg, idx) => {
            const isOpen = openSegment === seg.id;
            const isCompleted = isSegmentTicked(seg.id);
            const Icon = seg.icon;

            return (
              <div
                key={seg.id}
                className={cn(
                  "bg-slate-100/90 dark:bg-slate-800/40 border rounded-[1.5rem] transition-colors overflow-hidden",
                  isOpen
                    ? "border-primary/40 shadow-xs"
                    : "border-border/40 hover:border-border/70"
                )}
              >
                {/* Accordion Trigger Header */}
                <button
                  type="button"
                  onClick={() => {
                    setOpenSegment(isOpen ? null : seg.id);
                    setActiveSegment(seg.id);
                  }}
                  className="w-full flex items-center justify-between p-4 sm:p-5 cursor-pointer select-none text-end rtl:text-end ltr:text-start transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={cn(
                        "size-10 rounded-xl flex items-center justify-center shrink-0 transition-colors shadow-2xs",
                        isOpen
                          ? "bg-primary text-primary-foreground"
                          : isCompleted
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-background text-muted-foreground border border-border/50"
                      )}
                    >
                      {isCompleted ? (
                        <Check className="size-4 stroke-[2.5]" />
                      ) : (
                        <Icon className="size-4" />
                      )}
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm sm:text-base text-foreground truncate">
                          {t(seg.titleKey)}
                        </span>
                        {isCompleted && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                            {t("stepCompleted")}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground truncate mt-0.5">
                        {t(seg.descKey)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-[11px] text-muted-foreground font-medium fa-num hidden sm:inline">
                      {t("stepBadge", { step: seg.stepNumber, total: SEGMENTS.length })}
                    </span>
                    <div className="size-7 rounded-lg bg-background/60 flex items-center justify-center text-muted-foreground">
                      <ChevronDown
                        className={cn(
                          "size-4 transition-transform duration-250",
                          isOpen && "rotate-180 text-foreground"
                        )}
                      />
                    </div>
                  </div>
                </button>

                {/* Accordion Content */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key={`content-${seg.id}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 sm:p-6 pt-2 border-t border-border/30 flex flex-col gap-5">
                        {/* ========================================= */}
                        {/* SEGMENT 1: IDENTITY & CONTACT */}
                        {/* ========================================= */}
                        {seg.id === "identity" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* 0. Account Credentials (Email & Password) */}
                            <div className="sm:col-span-2 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-primary/5 via-primary/[0.02] to-transparent border border-primary/20 flex flex-col gap-3 shadow-2xs">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {/* Email */}
                                <div className="flex flex-col gap-1.5">
                                  <div className="flex items-center justify-between min-h-6 h-6">
                                    <Label htmlFor="email" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                      <Mail className="size-3.5 text-primary" />
                                      <span>{t("email")}</span>
                                      <span className="text-rose-500">*</span>
                                    </Label>
                                    {/* Live Corporate Email Verification Badge */}
                                    {isEmailValid ? (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 border gap-1 font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                      >
                                        <ShieldCheck className="size-3" />
                                        <span>{isRtl ? "ایمیل سازمانی معتبر و تأیید شده" : "Verified Corporate Email"}</span>
                                      </Badge>
                                    ) : isInvalidExternalDomain ? (
                                      <Badge variant="outline" className="text-[10px] bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 gap-1 font-semibold">
                                        <AlertCircle className="size-2.5" />
                                        <span>{isRtl ? "دامنه غیرمجاز سازمانی" : "Unauthorized Domain"}</span>
                                      </Badge>
                                    ) : form.email ? (
                                      <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1 font-semibold">
                                        <span>{isRtl ? "نیاز به دامنه رسمی" : "Complete domain"}</span>
                                      </Badge>
                                    ) : null}
                                  </div>
                                  <div className="relative">
                                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none" />
                                    <Input
                                      id="email"
                                      type="email"
                                      value={form.email}
                                      onChange={(e) => handleEmailChange(e.target.value)}
                                      placeholder={
                                        form.companyId === "npceram"
                                          ? "username@npceram.com"
                                          : form.companyId === "holding"
                                            ? "username@euroslotpars.com"
                                            : "username@euroslotpars.com"
                                      }
                                      className={cn(
                                        "pl-9 pr-9 text-left h-10 bg-background border rounded-xl text-xs font-medium transition-colors",
                                        isInvalidExternalDomain
                                          ? "border-rose-500/60 focus-visible:ring-rose-500/30"
                                          : isEmailValid
                                            ? "border-emerald-500/50 focus-visible:ring-emerald-500/20"
                                            : "border-border/50"
                                      )}
                                      dir="ltr"
                                    />
                                    {isEmailValid && (
                                      <CheckCircle2 className="size-4 absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none" />
                                    )}
                                    {isInvalidExternalDomain && (
                                      <AlertCircle className="size-4 absolute right-3 top-1/2 -translate-y-1/2 text-rose-500 pointer-events-none" />
                                    )}
                                  </div>

                                  {/* Quick 1-click domain pills below input */}
                                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                    <span className="text-[10px] text-muted-foreground">{isRtl ? "افزودن دامنه مجاز:" : "Quick domain:"}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleAttachDomain("euroslotpars.com")}
                                      className={cn(
                                        "px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors flex items-center gap-1",
                                        form.email.toLowerCase().endsWith("@euroslotpars.com")
                                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40"
                                          : "bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground border-border/40"
                                      )}
                                      dir="ltr"
                                    >
                                      <span>+ @euroslotpars.com</span>
                                    </button>
                                  </div>

                                  {/* Inline alert for invalid external domain (e.g. @gmail.com) */}
                                  {isInvalidExternalDomain && (
                                    <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs flex flex-col gap-1.5 mt-0.5">
                                      <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium text-[11px]">
                                        <AlertCircle className="size-3.5 shrink-0" />
                                        <span>
                                          {isRtl
                                            ? "دامنه ایمیل غیرمجاز است! ایمیل باید منحصراً euroslotpars.com@ یا npceram.com@ باشد."
                                            : "Unauthorized domain! Email must end with @euroslotpars.com or @npceram.com."}
                                        </span>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Password with Auto-generation, Copy, Eye & Manual typing */}
                                <div className="flex flex-col gap-1.5">
                                  <div className="flex items-center justify-between min-h-6 h-6">
                                    <Label htmlFor="password" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                      <Lock className="size-3.5 text-primary" />
                                      <span>{t("passwordLabel")}</span>
                                      <span className="text-rose-500">*</span>
                                    </Label>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        const generated = generateRandomPassword();
                                        setForm((prev) => ({ ...prev, password: generated }));
                                        setShowPassword(true);
                                        toast.info(isRtl ? `رمز عبور جدید تولید شد: ${generated}` : `Generated password: ${generated}`);
                                      }}
                                      className="h-6 px-2 text-[10px] rounded-lg gap-1 text-primary hover:text-primary cursor-pointer border-primary/30 hover:bg-primary/5"
                                    >
                                      <RefreshCw className="size-2.5" />
                                      <span>{t("generatePasswordBtn")}</span>
                                    </Button>
                                  </div>
                                  <div className="relative">
                                    <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none" />
                                    <Input
                                      id="password"
                                      type={showPassword ? "text" : "password"}
                                      value={form.password || ""}
                                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                                      placeholder={t("passwordPlaceholder")}
                                      className="pl-9 pr-16 text-left h-10 bg-background border-border/50 rounded-xl text-xs font-mono font-semibold"
                                      dir="ltr"
                                    />
                                    <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                                      {form.password && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            navigator.clipboard.writeText(form.password || "");
                                            toast.success(t("passwordCopied"));
                                          }}
                                          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                          title={isRtl ? "کپی رمز" : "Copy password"}
                                        >
                                          <Copy className="size-3.5" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                        title={showPassword ? (isRtl ? "مخفی کردن" : "Hide") : (isRtl ? "نمایش" : "Show")}
                                      >
                                        {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* 1. Persian First Name */}
                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="firstNameFa"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                {t("firstNameFaLabel")}
                                <span className="text-rose-500">*</span>
                              </Label>
                              <div className="relative">
                                <UserCircle2
                                  size={18}
                                  className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                />
                                <Input
                                  id="firstNameFa"
                                  value={form.firstNameFa}
                                  onChange={(e) => {
                                    const val = sanitizePersian(e.target.value);
                                    setForm((prev) => {
                                      const fa = `${val} ${prev.lastNameFa}`.trim();
                                      const en = `${prev.firstName} ${prev.lastName}`.trim();
                                      return {
                                        ...prev,
                                        firstNameFa: val,
                                        name: isRtl ? (fa || en) : (en || fa),
                                      };
                                    });
                                  }}
                                  placeholder={t("firstNameFaPlaceholder")}
                                  className="ps-10 h-11 bg-background border-border/50 rounded-xl text-sm"
                                  dir="rtl"
                                />
                              </div>
                            </div>

                            {/* 2. Persian Last Name */}
                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="lastNameFa"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                {t("lastNameFaLabel")}
                                <span className="text-rose-500">*</span>
                              </Label>
                              <div className="relative">
                                <UserCircle2
                                  size={18}
                                  className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                />
                                <Input
                                  id="lastNameFa"
                                  value={form.lastNameFa}
                                  onChange={(e) => {
                                    const val = sanitizePersian(e.target.value);
                                    setForm((prev) => {
                                      const fa = `${prev.firstNameFa} ${val}`.trim();
                                      const en = `${prev.firstName} ${prev.lastName}`.trim();
                                      return {
                                        ...prev,
                                        lastNameFa: val,
                                        name: isRtl ? (fa || en) : (en || fa),
                                      };
                                    });
                                  }}
                                  placeholder={t("lastNameFaPlaceholder")}
                                  className="ps-10 h-11 bg-background border-border/50 rounded-xl text-sm"
                                  dir="rtl"
                                />
                              </div>
                            </div>

                            {/* 3. English First Name */}
                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="firstName"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                {t("firstNameEnLabel")}
                                <span className="text-rose-500">*</span>
                              </Label>
                              <div className="relative">
                                <UserCircle2
                                  size={18}
                                  className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                />
                                <Input
                                  id="firstName"
                                  value={form.firstName}
                                  onChange={(e) => {
                                    const val = sanitizeEnglish(e.target.value);
                                    setForm((prev) => {
                                      const fa = `${prev.firstNameFa} ${prev.lastNameFa}`.trim();
                                      const en = `${val} ${prev.lastName}`.trim();
                                      return {
                                        ...prev,
                                        firstName: val,
                                        name: isRtl ? (fa || en) : (en || fa),
                                      };
                                    });
                                  }}
                                  placeholder={t("firstNameEnPlaceholder")}
                                  className="ps-10 h-11 bg-background border-border/50 rounded-xl text-sm"
                                  dir="ltr"
                                />
                              </div>
                            </div>

                            {/* 4. English Last Name */}
                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="lastName"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                {t("lastNameEnLabel")}
                                <span className="text-rose-500">*</span>
                              </Label>
                              <div className="relative">
                                <UserCircle2
                                  size={18}
                                  className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                />
                                <Input
                                  id="lastName"
                                  value={form.lastName}
                                  onChange={(e) => {
                                    const val = sanitizeEnglish(e.target.value);
                                    setForm((prev) => {
                                      const fa = `${prev.firstNameFa} ${prev.lastNameFa}`.trim();
                                      const en = `${prev.firstName} ${val}`.trim();
                                      return {
                                        ...prev,
                                        lastName: val,
                                        name: isRtl ? (fa || en) : (en || fa),
                                      };
                                    });
                                  }}
                                  placeholder={t("lastNameEnPlaceholder")}
                                  className="ps-10 h-11 bg-background border-border/50 rounded-xl text-sm"
                                  dir="ltr"
                                />
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="phone"
                                className="text-xs font-semibold text-foreground"
                              >
                                {t("phone")}
                              </Label>
                              <div className="relative">
                                <Phone
                                  size={18}
                                  className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                />
                                <Input
                                  id="phone"
                                  value={form.phone}
                                  onChange={(e) =>
                                    setForm({
                                      ...form,
                                      phone: normalizeDigits(e.target.value),
                                    })
                                  }
                                  placeholder="0912..."
                                  className="ps-10 h-11 bg-background border-border/50 rounded-xl text-sm fa-num text-start"
                                  dir="ltr"
                                />
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="nationalId"
                                className="text-xs font-semibold text-foreground"
                              >
                                {t("nationalIdInputLabel")}
                              </Label>
                              <div className="relative">
                                <CreditCard
                                  size={18}
                                  className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                />
                                <Input
                                  id="nationalId"
                                  value={form.nationalId}
                                  onChange={(e) =>
                                    setForm({
                                      ...form,
                                      nationalId: normalizeDigits(
                                        e.target.value
                                      ),
                                    })
                                  }
                                  placeholder={t("nationalIdPlaceholder")}
                                  className="ps-10 h-11 bg-background border-border/50 rounded-xl text-sm fa-num text-start"
                                  dir="ltr"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ========================================= */}
                        {/* SEGMENT 2: ORGANIZATION & ROLE */}
                        {/* ========================================= */}
                        {seg.id === "org" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground">
                                {t("department")}
                              </Label>
                              <Combobox
                                options={departmentOptions}
                                value={form.department}
                                onChange={(val) => {
                                  const roles = getOrganizationRoleOptions(val, isRtl);
                                  const hasRole = roles.some((r) => r.value === form.jobTitle);
                                  setForm((prev) => ({
                                    ...prev,
                                    department: val,
                                    jobTitle: hasRole ? prev.jobTitle : (roles[0]?.value || prev.jobTitle),
                                  }));
                                }}
                                placeholder={t("selectDepartment")}
                                emptyText={t("noResults")}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>



                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="jobTitle"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                <Briefcase className="size-3.5 text-primary" />
                                <span>{t("jobTitleLabel")}</span>
                              </Label>
                              <Combobox
                                options={jobTitleOptions}
                                value={form.jobTitle}
                                onChange={(val) =>
                                  setForm((prev) => ({ ...prev, jobTitle: val }))
                                }
                                placeholder={t("selectJobTitle")}
                                searchPlaceholder={
                                  isRtl
                                    ? "جستجو یا تایپ سمت جدید..."
                                    : "Search or type new title..."
                                }
                                emptyText={t("noResults")}
                                creatable={false}
                                showSearch={true}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="manager"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                <UserCircle2 className="size-3.5 text-primary" />
                                <span>{t("managerDirectLabel")}</span>
                              </Label>
                              <Combobox
                                options={managerOptions}
                                value={form.manager}
                                onChange={(val) =>
                                  setForm((prev) => ({ ...prev, manager: val }))
                                }
                                placeholder={t("selectManager")}
                                searchPlaceholder={
                                  isRtl
                                    ? "جستجوی مدیر یا تعریف سمت..."
                                    : "Search manager or type title..."
                                }
                                emptyText={t("noResults")}
                                creatable={true}
                                showSearch={true}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="employeeId"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                <CreditCard className="size-3.5 text-primary" />
                                <span>{t("employeeIdLabel")}</span>
                              </Label>
                              <Input
                                id="employeeId"
                                value={form.employeeId || ""}
                                onChange={(e) =>
                                  setForm({ ...form, employeeId: e.target.value })
                                }
                                placeholder="ESP-4028"
                                className="h-11 bg-background border-border/50 rounded-xl text-sm font-mono"
                                dir="ltr"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="joinDate"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                <Calendar className="size-3.5 text-primary" />
                                <span>{t("joinDateLabel")}</span>
                              </Label>
                              <Input
                                id="joinDate"
                                value={form.joinDate || ""}
                                onChange={(e) =>
                                  setForm({ ...form, joinDate: isRtl ? normalizeDigits(e.target.value) : e.target.value })
                                }
                                placeholder={isRtl ? "۱۴۰۳/۰۱/۱۵" : "2024-04-01"}
                                className="h-11 bg-background border-border/50 rounded-xl text-sm fa-num"
                                dir="ltr"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                <Briefcase className="size-3.5 text-primary" />
                                <span>{t("contractTypeLabel")}</span>
                              </Label>
                              <Combobox
                                options={contractTypeOptions}
                                value={form.contractType || "full_time"}
                                onChange={(val) =>
                                  setForm({ ...form, contractType: val })
                                }
                                placeholder={t("contractTypeLabel")}
                                emptyText={t("noResults")}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                <Building2 className="size-3.5 text-primary" />
                                <span>{t("workFormatLabel")}</span>
                              </Label>
                              <Combobox
                                options={workModeOptions}
                                value={form.workMode}
                                onChange={(val) =>
                                  setForm({
                                    ...form,
                                    workMode: val as any,
                                  })
                                }
                                placeholder={t("workFormatLabel")}
                                emptyText={t("noResults")}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            {/* Direct Subordinates Multi-Selector */}
                            <div className="sm:col-span-2 pt-3 border-t border-border/40">
                              <SubordinateSelector
                                selectedIds={form.subordinates || []}
                                onChange={(newIds) =>
                                  setForm((prev) => ({ ...prev, subordinates: newIds }))
                                }
                                allUsers={users}
                                currentEmail={form.email}
                                isRtl={isRtl}
                              />
                            </div>
                          </div>
                        )}

                        {/* ========================================= */}
                        {/* SEGMENT 3: PERSONAL & DEMOGRAPHICS */}
                        {/* ========================================= */}
                        {seg.id === "personal" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground">
                                {t("userAge")}
                              </Label>
                              <Input
                                type="number"
                                min={18}
                                max={99}
                                value={form.age}
                                onChange={(e) =>
                                  setForm({
                                    ...form,
                                    age: parseInt(e.target.value) || 18,
                                  })
                                }
                                className="h-11 bg-background border-border/50 rounded-xl text-sm fa-num"
                                dir="ltr"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground">
                                {t("maritalStatusLabel")}
                              </Label>
                              <Combobox
                                options={maritalOptions}
                                value={form.maritalStatus}
                                onChange={(val) =>
                                  setForm({
                                    ...form,
                                    maritalStatus: val as "single" | "married",
                                    childrenCount:
                                      val === "single" ? 0 : form.childrenCount,
                                  })
                                }
                                placeholder={t("selectMaritalStatus")}
                                emptyText={t("noResults")}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground">
                                {t("childrenCountLabel")}
                              </Label>
                              <div className="h-11 flex items-center">
                                <div
                                  className={cn(
                                    "inline-flex items-center rounded-xl border border-border/50 bg-background p-1 shadow-2xs",
                                    form.maritalStatus === "single" &&
                                    "opacity-50 pointer-events-none"
                                  )}
                                >
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                      setForm((prev) => ({
                                        ...prev,
                                        childrenCount: Math.max(
                                          0,
                                          prev.childrenCount - 1
                                        ),
                                      }))
                                    }
                                    disabled={
                                      form.maritalStatus === "single" ||
                                      form.childrenCount <= 0
                                    }
                                    className="size-8 rounded-lg text-foreground hover:bg-muted active:bg-muted flex items-center justify-center transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                                    aria-label="Decrease children count"
                                  >
                                    <Minus className="size-3.5 stroke-[2.5]" />
                                  </Button>
                                  <span className="min-w-10 px-2 text-center font-mono font-bold text-sm text-foreground fa-num select-none">
                                    {form.childrenCount}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                      setForm((prev) => ({
                                        ...prev,
                                        childrenCount: Math.min(
                                          20,
                                          prev.childrenCount + 1
                                        ),
                                      }))
                                    }
                                    disabled={
                                      form.maritalStatus === "single" ||
                                      form.childrenCount >= 20
                                    }
                                    className="size-8 rounded-lg text-foreground hover:bg-muted active:bg-muted flex items-center justify-center transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                                    aria-label="Increase children count"
                                  >
                                    <Plus className="size-3.5 stroke-[2.5]" />
                                  </Button>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground">
                                {t("insuranceTypeLabel")}
                              </Label>
                              <Combobox
                                options={insuranceOptions}
                                value={form.insuranceType}
                                onChange={(val) =>
                                  setForm({
                                    ...form,
                                    insuranceType: val as any,
                                  })
                                }
                                placeholder={t("selectInsurance")}
                                emptyText={t("noResults")}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="insuranceCode"
                                className="text-xs font-semibold text-foreground"
                              >
                                {t("insuranceCodeLabel")}
                              </Label>
                              <Input
                                id="insuranceCode"
                                value={form.insuranceCode || ""}
                                onChange={(e) =>
                                  setForm({
                                    ...form,
                                    insuranceCode: isRtl ? normalizeDigits(e.target.value) : e.target.value,
                                  })
                                }
                                placeholder="1098453210"
                                className="h-11 bg-background border-border/50 rounded-xl text-sm fa-num"
                                dir="ltr"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground">
                                {t("supplementaryPlanLabel")}
                              </Label>
                              <Combobox
                                options={supplementaryPlanOptions}
                                value={form.supplementaryPlan || "none"}
                                onChange={(val) =>
                                  setForm({ ...form, supplementaryPlan: val as any })
                                }
                                placeholder={t("supplementaryPlanLabel")}
                                emptyText={t("noResults")}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground">
                                {t("supplementaryProviderLabel")}
                              </Label>
                              <Combobox
                                options={SUPPLEMENTARY_INSURANCE_PROVIDERS}
                                value={form.supplementaryProvider || "SOS"}
                                onChange={(val) =>
                                  setForm({ ...form, supplementaryProvider: val })
                                }
                                placeholder={t("supplementaryProviderLabel")}
                                emptyText={t("noResults")}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="bankAccountNumber"
                                className="text-xs font-semibold text-foreground"
                              >
                                {isRtl ? "شماره حساب بانکی" : "Bank Account Number"}
                              </Label>
                              <Input
                                id="bankAccountNumber"
                                inputMode="numeric"
                                dir="ltr"
                                value={form.bankAccountNumber || ""}
                                onChange={(e) =>
                                  setForm({ ...form, bankAccountNumber: e.target.value })
                                }
                                placeholder="883-888-3502687-1"
                                className="h-11 bg-background border-border/50 rounded-xl text-sm font-mono fa-num"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground">
                                {isRtl ? "نام بانک" : "Bank Name"}
                              </Label>
                              <Combobox
                                options={getBankNameOptions(locale)}
                                value={form.bankName || ""}
                                onChange={(val) => setForm({ ...form, bankName: val })}
                                allowClear={true}
                                placeholder={isRtl ? "انتخاب نام بانک..." : "Select bank..."}
                                emptyText={t("noResults")}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2 sm:col-span-2">
                              <div className="flex items-center justify-between">
                                <Label
                                  htmlFor="shebaNumber"
                                  className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                                >
                                  <CreditCard className="size-3.5 text-primary" />
                                  <span>{t("shebaNumberLabel")}</span>
                                </Label>
                                <span className="text-[11px] text-muted-foreground">
                                  {t("shebaNumberDesc")}
                                </span>
                              </div>
                              <div className="relative">
                                <span className="absolute start-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground pointer-events-none select-none">
                                  IR
                                </span>
                                <Input
                                  id="shebaNumber"
                                  inputMode="numeric"
                                  value={(form.shebaNumber || "").replace(/^IR/i, "")}
                                  onChange={(e) => {
                                    const raw = (isRtl ? normalizeDigits(e.target.value) : e.target.value).replace(/\D/g, "");
                                    const fullSheba = `IR${raw}`;
                                    const detected = detectBankFromSheba(fullSheba);
                                    setForm({
                                      ...form,
                                      shebaNumber: fullSheba,
                                      ...(!form.bankName && detected ? { bankName: detected.nameFa } : {}),
                                    });
                                  }}
                                  placeholder="000000000000000000000000"
                                  maxLength={24}
                                  className="ps-9 h-11 bg-background border-border/50 rounded-xl text-sm font-mono tracking-wider fa-num"
                                  dir="ltr"
                                />
                              </div>
                            </div>

                            <div className="flex flex-col gap-3 sm:col-span-2 p-4 rounded-2xl border border-border/50 bg-muted/20">
                              <div className="flex items-center justify-between gap-2">
                                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                  <Clock className="size-3.5 text-primary" />
                                  <span>{isRtl ? "سوابق بیمه (بر اساس سال)" : "Insurance History (By Year)"}</span>
                                </Label>
                                <Badge variant="outline" className="fa-num text-[10px]">
                                  {(form.insuranceHistory || []).length} {isRtl ? "سال" : "years"}
                                </Badge>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                                <Combobox
                                  options={getInsuranceHistoryYearOptions(locale)}
                                  value={newInsHistYear}
                                  onChange={(val) => setNewInsHistYear(val)}
                                  placeholder={isRtl ? "انتخاب سال..." : "Select year..."}
                                  emptyText={t("noResults")}
                                  className="w-full h-10 bg-background border-border/50 rounded-xl text-xs"
                                />
                                <Combobox
                                  options={getInsuranceHistoryMonthsOptions(locale)}
                                  value={newInsHistMonths}
                                  onChange={(val) => setNewInsHistMonths(val)}
                                  emptyText={t("noResults")}
                                  className="w-full h-10 bg-background border-border/50 rounded-xl text-xs"
                                />
                                <Input
                                  value={newInsHistNote}
                                  onChange={(e) => setNewInsHistNote(e.target.value)}
                                  placeholder={isRtl ? "توضیحات / بیمه‌گر..." : "Insurer / note..."}
                                  className="h-10 text-xs rounded-xl bg-background"
                                />
                                <Button
                                  type="button"
                                  variant="secondary"
                                  onClick={() => {
                                    const yr = (newInsHistYear || "").trim();
                                    if (!yr) return;
                                    const curList = form.insuranceHistory || [];
                                    if (curList.some((h) => String(h.year).trim() === yr)) {
                                      toast.warning(isRtl ? "این سال قبلاً ثبت شده است." : "This year already exists.");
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
                                    setForm({ ...form, insuranceHistory: updated });
                                    setNewInsHistNote("");
                                  }}
                                  className="h-10 rounded-xl text-xs gap-1"
                                >
                                  <Plus className="size-3.5" />
                                  <span>{isRtl ? "افزودن سال" : "Add Year"}</span>
                                </Button>
                              </div>
                              {(form.insuranceHistory || []).length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {(form.insuranceHistory || []).map((rec) => (
                                    <div
                                      key={rec.id || rec.year}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-background border border-border/60 text-xs"
                                    >
                                      <span className="font-bold text-primary fa-num">{isRtl ? `سال ${rec.year}` : rec.year}</span>
                                      <span className="text-muted-foreground fa-num">({isRtl ? `${rec.months ?? 12} ماه` : `${rec.months ?? 12}m`})</span>
                                      {rec.note && <span className="text-muted-foreground">· {rec.note}</span>}
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                          setForm({
                                            ...form,
                                            insuranceHistory: (form.insuranceHistory || []).filter(
                                              (item) => (item.id && rec.id ? item.id !== rec.id : item.year !== rec.year)
                                            ),
                                          })
                                        }
                                        className="size-4 rounded text-muted-foreground hover:text-destructive"
                                      >
                                        <XCircle className="size-3" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* ========================================= */}
                        {/* SEGMENT 4: EDUCATION & SKILLS */}
                        {/* ========================================= */}
                        {seg.id === "education" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                <GraduationCap className="size-3.5 text-primary" />
                                <span>{t("educationDegreeLabel")}</span>
                              </Label>
                              <Combobox
                                options={degreeOptions}
                                value={form.educationDegree}
                                onChange={(val) =>
                                  setForm({ ...form, educationDegree: val })
                                }
                                placeholder={t("selectDegree")}
                                emptyText={t("noResults")}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="educationField"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                <Briefcase className="size-3.5 text-primary" />
                                <span>{t("educationFieldLabel")}</span>
                              </Label>
                              <Combobox
                                options={studyFieldOptions}
                                value={form.educationField}
                                onChange={(val) =>
                                  setForm({ ...form, educationField: val })
                                }
                                placeholder={t("educationFieldLabel")}
                                searchPlaceholder={isRtl ? "جستجو یا تایپ رشته..." : "Search or type major..."}
                                emptyText={t("noResults")}
                                creatable={false}
                                showSearch={true}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                <Building2 className="size-3.5 text-primary" />
                                <span>{t("universityLabel")}</span>
                              </Label>
                              <Combobox
                                options={universityOptions}
                                value={form.university || ""}
                                onChange={(val) =>
                                  setForm({ ...form, university: val })
                                }
                                placeholder={t("universityLabel")}
                                searchPlaceholder={t("universityPlaceholder")}
                                emptyText={t("noResults")}
                                creatable={false}
                                showSearch={true}
                                className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                              />
                            </div>

                            <div className="flex flex-col gap-2">
                              <Label
                                htmlFor="graduationYear"
                                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                              >
                                <Calendar className="size-3.5 text-primary" />
                                <span>{isRtl ? "سال فارغ‌التحصیلی" : "Graduation Year"}</span>
                              </Label>
                              <Input
                                id="graduationYear"
                                value={form.graduationYear || ""}
                                onChange={(e) =>
                                  setForm({
                                    ...form,
                                    graduationYear: isRtl ? normalizeDigits(e.target.value) : e.target.value,
                                  })
                                }
                                placeholder={isRtl ? "۱۳۹۸" : "2020"}
                                className="h-11 bg-background border-border/50 rounded-xl text-sm fa-num"
                                dir="ltr"
                              />
                            </div>

                          </div>
                        )}

                        {/* ========================================= */}
                        {/* SEGMENT 5: SKILLS, PROJECTS & EXPERIENCE */}
                        {/* ========================================= */}
                        {seg.id === "skills" && (
                          <div className="flex flex-col gap-5">
                            {/* Sub-navigation tabs: Skills | Projects | Experience */}
                            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-muted/40 border border-border/50 shadow-xs max-w-lg">
                              <button
                                type="button"
                                onClick={() => setSkillsSubTab("skills")}
                                className={cn(
                                  "flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5",
                                  skillsSubTab === "skills"
                                    ? "bg-primary text-primary-foreground shadow-xs"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
                                )}
                              >
                                <Star className="size-3.5" />
                                <span>{t("skillsTitle")}</span>
                                {(form.skills || []).length > 0 && (
                                  <span className={cn(
                                    "text-[10px] px-1.5 py-0.2 rounded-full font-mono",
                                    skillsSubTab === "skills" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                                  )}>
                                    {(form.skills || []).length}
                                  </span>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setSkillsSubTab("projects")}
                                className={cn(
                                  "flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5",
                                  skillsSubTab === "projects"
                                    ? "bg-primary text-primary-foreground shadow-xs"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
                                )}
                              >
                                <FolderGit2 className="size-3.5" />
                                <span>{isRtl ? "پروژه‌ها" : "Projects"}</span>
                                {(form.projects || []).length > 0 && (
                                  <span className={cn(
                                    "text-[10px] px-1.5 py-0.2 rounded-full font-mono",
                                    skillsSubTab === "projects" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                                  )}>
                                    {(form.projects || []).length}
                                  </span>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setSkillsSubTab("experience")}
                                className={cn(
                                  "flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5",
                                  skillsSubTab === "experience"
                                    ? "bg-primary text-primary-foreground shadow-xs"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
                                )}
                              >
                                <Briefcase className="size-3.5" />
                                <span>{isRtl ? "سوابق و تجارب" : "Experience"}</span>
                                {(form.experiences || []).length > 0 && (
                                  <span className={cn(
                                    "text-[10px] px-1.5 py-0.2 rounded-full font-mono",
                                    skillsSubTab === "experience" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                                  )}>
                                    {(form.experiences || []).length}
                                  </span>
                                )}
                              </button>
                            </div>

                            {/* Sub-tab 1: Skills */}
                            {skillsSubTab === "skills" && (
                              <div className="flex flex-col gap-5">
                                {/* Add New Skill Card */}
                                <div className="p-4 rounded-2xl bg-muted/20 border border-border/50 flex flex-col gap-3">
                                  <div className="flex items-center justify-between">
                                    <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                      <Star className="size-4 text-amber-500 fill-amber-500" />
                                      <span>{t("addSkillBtn")}</span>
                                    </Label>
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                      <span>{t("skillLevelLabel")}:</span>
                                      <div className="flex items-center gap-1">
                                        {[1, 2, 3, 4, 5].map((lvl) => (
                                          <button
                                            key={lvl}
                                            type="button"
                                            onClick={() => setNewSkillLevel(lvl)}
                                            className={cn(
                                              "p-0.5 rounded hover:scale-110 transition-transform cursor-pointer",
                                              lvl <= newSkillLevel ? "text-amber-500" : "text-muted-foreground/30 hover:text-amber-300"
                                            )}
                                            title={`${lvl} / 5`}
                                          >
                                            <Star className={cn("size-4", lvl <= newSkillLevel && "fill-amber-500")} />
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <Input
                                      type="text"
                                      value={newSkillName}
                                      onChange={(e) => setNewSkillName(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          e.preventDefault();
                                          handleAddSkill();
                                        }
                                      }}
                                      placeholder={t("skillNamePlaceholder")}
                                      className="h-10 bg-background border-border/50 rounded-xl text-xs flex-1"
                                    />
                                    <Button
                                      type="button"
                                      onClick={() => handleAddSkill()}
                                      disabled={!newSkillName.trim()}
                                      className="h-10 px-4 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 shrink-0"
                                    >
                                      <Plus className="size-4" />
                                      <span>{t("addSkillBtn")}</span>
                                    </Button>
                                  </div>

                                  {/* Preset Suggestions */}
                                  <div className="flex flex-col gap-1.5 pt-1">
                                    <span className="text-[11px] font-medium text-muted-foreground">
                                      {t("suggestedSkills")}
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                      {PRESET_SUGGESTED_SKILLS.map((sk, idx) => (
                                        <button
                                          key={idx}
                                          type="button"
                                          onClick={() => handleAddSkill(isRtl ? sk.fa : sk.en, 4)}
                                          className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-background/80 hover:bg-primary/10 hover:text-primary border border-border/40 hover:border-primary/30 transition-colors cursor-pointer text-muted-foreground flex items-center gap-1"
                                        >
                                          <Plus className="size-3 opacity-60" />
                                          <span>{isRtl ? sk.fa : sk.en}</span>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </div>

                                {/* Current Skills List */}
                                <div className="flex flex-col gap-2">
                                  <div className="flex items-center justify-between">
                                    <Label className="text-xs font-bold text-foreground">
                                      {t("skillsTitle")} ({(form.skills || []).length})
                                    </Label>
                                  </div>

                                  {(!form.skills || form.skills.length === 0) ? (
                                    <div className="p-8 text-center rounded-2xl border border-dashed border-border/60 bg-muted/10 text-muted-foreground text-xs space-y-1">
                                      <Star className="size-7 mx-auto opacity-30 text-amber-500" />
                                      <p>{t("noSkillsYet")}</p>
                                    </div>
                                  ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                      {form.skills.map((sk) => (
                                        <div
                                          key={sk.id || sk.name}
                                          className="p-3 rounded-xl bg-background/80 border border-border/50 flex items-center justify-between gap-3 shadow-2xs hover:border-primary/30 transition-colors group"
                                        >
                                          <div className="flex items-center gap-2 min-w-0 flex-1">
                                            <div className="size-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                              <Star className="size-3.5 fill-amber-500/30 text-amber-600" />
                                            </div>
                                            <span className="text-xs font-semibold text-foreground truncate" title={sk.name}>
                                              {sk.name}
                                            </span>
                                          </div>

                                          <div className="flex items-center gap-2 shrink-0">
                                            {/* 5-Star Interactive Rating */}
                                            <div className="flex items-center gap-0.5">
                                              {[1, 2, 3, 4, 5].map((lvl) => (
                                                <button
                                                  key={lvl}
                                                  type="button"
                                                  onClick={() => handleUpdateSkillLevel(sk.id || sk.name, lvl)}
                                                  className={cn(
                                                    "p-0.5 transition-transform hover:scale-110 cursor-pointer",
                                                    lvl <= sk.level ? "text-amber-500" : "text-muted-foreground/30 hover:text-amber-400"
                                                  )}
                                                  title={`${lvl} / 5`}
                                                >
                                                  <Star className={cn("size-3.5", lvl <= sk.level && "fill-amber-500")} />
                                                </button>
                                              ))}
                                            </div>

                                            {/* Delete Button */}
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveSkill(sk.id || sk.name)}
                                              className="size-7 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors flex items-center justify-center cursor-pointer"
                                              title={t("deleteSkill")}
                                            >
                                              <Trash2 className="size-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Sub-tab 2: Projects */}
                            {skillsSubTab === "projects" && (
                              <div className="flex flex-col gap-5">
                                {/* Projects Filter Toggle (All | ESP | Personal) */}
                                <div className="flex items-center justify-between gap-3 p-2 rounded-2xl bg-muted/20 border border-border/50">
                                  <div className="flex items-center gap-1.5 p-1 rounded-xl bg-background border border-border/60">
                                    <button
                                      type="button"
                                      onClick={() => setProjTypeFilter("all")}
                                      className={cn(
                                        "py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer",
                                        projTypeFilter === "all"
                                          ? "bg-primary text-primary-foreground shadow-xs"
                                          : "text-muted-foreground hover:text-foreground"
                                      )}
                                    >
                                      {isRtl ? "همه پروژه‌ها" : "All Projects"} ({(form.projects || []).length})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setProjTypeFilter("esp")}
                                      className={cn(
                                        "py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                                        projTypeFilter === "esp"
                                          ? "bg-blue-600 text-white shadow-xs"
                                          : "text-muted-foreground hover:text-foreground"
                                      )}
                                    >
                                      <Building2 className="size-3" />
                                      <span>{isRtl ? "پروژه‌های ESP" : "ESP Projects"}</span>
                                      <span className="text-[10px] opacity-80 font-mono">
                                        ({(form.projects || []).filter((p: any) => p.type === "esp").length})
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setProjTypeFilter("personal")}
                                      className={cn(
                                        "py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                                        projTypeFilter === "personal"
                                          ? "bg-emerald-600 text-white shadow-xs"
                                          : "text-muted-foreground hover:text-foreground"
                                      )}
                                    >
                                      <FolderGit2 className="size-3" />
                                      <span>{isRtl ? "پروژه‌های شخصی" : "Personal"}</span>
                                      <span className="text-[10px] opacity-80 font-mono">
                                        ({(form.projects || []).filter((p: any) => p.type === "personal").length})
                                      </span>
                                    </button>
                                  </div>
                                </div>

                                {/* Add Project Card */}
                                <div className="p-4 rounded-2xl bg-muted/20 border border-border/50 flex flex-col gap-3">
                                  <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                    <FolderGit2 className="size-4 text-blue-500" />
                                    <span>{isRtl ? "افزودن پروژه جدید" : "Add New Project"}</span>
                                  </Label>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                    <div className="sm:col-span-2">
                                      <Input
                                        type="text"
                                        value={newProjTitle}
                                        onChange={(e) => setNewProjTitle(e.target.value)}
                                        placeholder={isRtl ? "عنوان پروژه *" : "Project Title *"}
                                        className="h-9 bg-background border-border/50 rounded-xl text-xs"
                                      />
                                    </div>
                                    <div>
                                      <Combobox
                                        value={newProjType}
                                        onChange={(v) => setNewProjType(v as "esp" | "personal")}
                                        size="md"
                                        options={[
                                          { value: "esp", label: isRtl ? "پروژه ESP (سازمانی)" : "ESP (Corporate)" },
                                          { value: "personal", label: isRtl ? "پروژه شخصی / آزاد" : "Personal / Freelance" },
                                        ]}
                                      />
                                    </div>
                                    <div>
                                      <Input
                                        type="text"
                                        value={newProjRole}
                                        onChange={(e) => setNewProjRole(e.target.value)}
                                        placeholder={isRtl ? "نقش (مثلاً مدیر فنی)" : "Role (e.g. Lead Engineer)"}
                                        className="h-9 bg-background border-border/50 rounded-xl text-xs"
                                      />
                                    </div>
                                    <div>
                                      <Input
                                        type="text"
                                        value={newProjClient}
                                        onChange={(e) => setNewProjClient(e.target.value)}
                                        placeholder={isRtl ? "کارفرما / شرکت" : "Client / Company"}
                                        className="h-9 bg-background border-border/50 rounded-xl text-xs"
                                      />
                                    </div>
                                    <div>
                                      <Input
                                        type="text"
                                        value={newProjDates}
                                        onChange={(e) => setNewProjDates(e.target.value)}
                                        placeholder={isRtl ? "بازه زمانی (مثلاً ۱۴۰۱ - ۱۴۰۳)" : "Date Range (e.g. 2022 - 2024)"}
                                        className="h-9 bg-background border-border/50 rounded-xl text-xs"
                                      />
                                    </div>
                                    <div className="sm:col-span-2 flex justify-end">
                                      <Button
                                        type="button"
                                        onClick={handleAddProject}
                                        disabled={!newProjTitle.trim()}
                                        className="h-9 px-4 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 shrink-0"
                                      >
                                        <Plus className="size-4" />
                                        <span>{isRtl ? "افزودن پروژه" : "Add Project"}</span>
                                      </Button>
                                    </div>
                                  </div>
                                </div>

                                {/* Projects List */}
                                <div className="flex flex-col gap-2">
                                  <Label className="text-xs font-bold text-foreground">
                                    {isRtl ? "لیست پروژه‌ها" : "Projects List"} (
                                    {(form.projects || []).filter((p: any) =>
                                      projTypeFilter === "all" ? true : p.type === projTypeFilter
                                    ).length}
                                    )
                                  </Label>

                                  {(() => {
                                    const filtered = (form.projects || []).filter((p: any) =>
                                      projTypeFilter === "all" ? true : p.type === projTypeFilter
                                    );
                                    if (filtered.length === 0) {
                                      return (
                                        <div className="p-8 text-center rounded-2xl border border-dashed border-border/60 bg-muted/10 text-muted-foreground text-xs space-y-1">
                                          <FolderGit2 className="size-7 mx-auto opacity-30 text-blue-500" />
                                          <p>{isRtl ? "هیچ پروژه‌ای در این بخش ثبت نشده است." : "No projects recorded."}</p>
                                        </div>
                                      );
                                    }
                                    return (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {filtered.map((proj: any) => (
                                          <div
                                            key={proj.id || proj.title}
                                            className="p-3 rounded-xl bg-background/80 border border-border/50 flex items-start justify-between gap-3 shadow-2xs hover:border-primary/30 transition-colors"
                                          >
                                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                              <div className={cn(
                                                "size-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                                                proj.type === "esp"
                                                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                              )}>
                                                <FolderGit2 className="size-4" />
                                              </div>
                                              <div className="flex flex-col min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                  <span className="text-xs font-bold text-foreground truncate" title={proj.title}>
                                                    {proj.title}
                                                  </span>
                                                  <span className={cn(
                                                    "text-[10px] px-1.5 py-0.5 rounded-md font-semibold",
                                                    proj.type === "esp"
                                                      ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                                                      : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                  )}>
                                                    {proj.type === "esp" ? (isRtl ? "ESP سازمانی" : "ESP Corporate") : (isRtl ? "شخصی" : "Personal")}
                                                  </span>
                                                </div>
                                                <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-1 flex-wrap">
                                                  {proj.role && <span>{proj.role}</span>}
                                                  {proj.client && <span>• {proj.client}</span>}
                                                  {proj.startDate && <span>• {proj.startDate}</span>}
                                                </div>
                                              </div>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveProject(proj.id)}
                                              className="size-7 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors flex items-center justify-center cursor-pointer shrink-0"
                                              title={isRtl ? "حذف پروژه" : "Delete Project"}
                                            >
                                              <Trash2 className="size-3.5" />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>
                            )}

                            {/* Sub-tab 3: Experience */}
                            {skillsSubTab === "experience" && (
                              <div className="flex flex-col gap-5">
                                {/* Experience Filter Toggle (All | ESP | External/Personal) */}
                                <div className="flex items-center justify-between gap-3 p-2 rounded-2xl bg-muted/20 border border-border/50">
                                  <div className="flex items-center gap-1.5 p-1 rounded-xl bg-background border border-border/60">
                                    <button
                                      type="button"
                                      onClick={() => setExpTypeFilter("all")}
                                      className={cn(
                                        "py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer",
                                        expTypeFilter === "all"
                                          ? "bg-primary text-primary-foreground shadow-xs"
                                          : "text-muted-foreground hover:text-foreground"
                                      )}
                                    >
                                      {isRtl ? "همه سوابق" : "All Experience"} ({(form.experiences || []).length})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setExpTypeFilter("esp")}
                                      className={cn(
                                        "py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                                        expTypeFilter === "esp"
                                          ? "bg-blue-600 text-white shadow-xs"
                                          : "text-muted-foreground hover:text-foreground"
                                      )}
                                    >
                                      <Building2 className="size-3" />
                                      <span>{isRtl ? "سوابق ESP" : "ESP Experience"}</span>
                                      <span className="text-[10px] opacity-80 font-mono">
                                        ({(form.experiences || []).filter((e: any) => e.type === "esp").length})
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setExpTypeFilter("personal")}
                                      className={cn(
                                        "py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                                        expTypeFilter === "personal"
                                          ? "bg-amber-600 text-white shadow-xs"
                                          : "text-muted-foreground hover:text-foreground"
                                      )}
                                    >
                                      <Briefcase className="size-3" />
                                      <span>{isRtl ? "سایر شرکت‌ها" : "External"}</span>
                                      <span className="text-[10px] opacity-80 font-mono">
                                        ({(form.experiences || []).filter((e: any) => e.type === "personal").length})
                                      </span>
                                    </button>
                                  </div>
                                </div>

                                {/* Add Experience Card */}
                                <div className="p-4 rounded-2xl bg-muted/20 border border-border/50 flex flex-col gap-3">
                                  <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                    <Briefcase className="size-4 text-amber-500" />
                                    <span>{isRtl ? "افزودن سابقه شغلی" : "Add Experience"}</span>
                                  </Label>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                    <div className="sm:col-span-2">
                                      <Input
                                        type="text"
                                        value={newExpTitle}
                                        onChange={(e) => setNewExpTitle(e.target.value)}
                                        placeholder={isRtl ? "سمت یا عنوان شغلی *" : "Job Title *"}
                                        className="h-9 bg-background border-border/50 rounded-xl text-xs"
                                      />
                                    </div>
                                    <div>
                                      <Combobox
                                        value={newExpType}
                                        onChange={(v) => setNewExpType(v as "esp" | "personal")}
                                        size="md"
                                        options={[
                                          { value: "esp", label: isRtl ? "سابقه درون ESP" : "Within ESP" },
                                          { value: "personal", label: isRtl ? "سابقه در سایر شرکت‌ها" : "External Company" },
                                        ]}
                                      />
                                    </div>
                                    <div>
                                      <Input
                                        type="text"
                                        value={newExpCompany}
                                        onChange={(e) => setNewExpCompany(e.target.value)}
                                        placeholder={isRtl ? "نام شرکت یا سازمان" : "Company / Organization"}
                                        className="h-9 bg-background border-border/50 rounded-xl text-xs"
                                      />
                                    </div>
                                    <div>
                                      <Input
                                        type="text"
                                        value={newExpDept}
                                        onChange={(e) => setNewExpDept(e.target.value)}
                                        placeholder={isRtl ? "واحد / دپارتمان" : "Department"}
                                        className="h-9 bg-background border-border/50 rounded-xl text-xs"
                                      />
                                    </div>
                                    <div>
                                      <Input
                                        type="text"
                                        value={newExpDates}
                                        onChange={(e) => setNewExpDates(e.target.value)}
                                        placeholder={isRtl ? "بازه زمانی (مثلاً ۱۳۹۸ - ۱۴۰۱)" : "Date Range (e.g. 2019 - 2022)"}
                                        className="h-9 bg-background border-border/50 rounded-xl text-xs"
                                      />
                                    </div>
                                    <div className="sm:col-span-2 flex justify-end">
                                      <Button
                                        type="button"
                                        onClick={handleAddExperience}
                                        disabled={!newExpTitle.trim()}
                                        className="h-9 px-4 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 shrink-0"
                                      >
                                        <Plus className="size-4" />
                                        <span>{isRtl ? "افزودن سابقه" : "Add Experience"}</span>
                                      </Button>
                                    </div>
                                  </div>
                                </div>

                                {/* Experience List */}
                                <div className="flex flex-col gap-2">
                                  <Label className="text-xs font-bold text-foreground">
                                    {isRtl ? "لیست سوابق کاری" : "Experience List"} (
                                    {(form.experiences || []).filter((e: any) =>
                                      expTypeFilter === "all" ? true : e.type === expTypeFilter
                                    ).length}
                                    )
                                  </Label>

                                  {(() => {
                                    const filtered = (form.experiences || []).filter((e: any) =>
                                      expTypeFilter === "all" ? true : e.type === expTypeFilter
                                    );
                                    if (filtered.length === 0) {
                                      return (
                                        <div className="p-8 text-center rounded-2xl border border-dashed border-border/60 bg-muted/10 text-muted-foreground text-xs space-y-1">
                                          <Briefcase className="size-7 mx-auto opacity-30 text-amber-500" />
                                          <p>{isRtl ? "هیچ سابقه شغلی در این بخش ثبت نشده است." : "No experience recorded."}</p>
                                        </div>
                                      );
                                    }
                                    return (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {filtered.map((exp: any) => (
                                          <div
                                            key={exp.id || exp.title}
                                            className="p-3 rounded-xl bg-background/80 border border-border/50 flex items-start justify-between gap-3 shadow-2xs hover:border-primary/30 transition-colors"
                                          >
                                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                              <div className={cn(
                                                "size-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                                                exp.type === "esp"
                                                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                              )}>
                                                <Briefcase className="size-4" />
                                              </div>
                                              <div className="flex flex-col min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                  <span className="text-xs font-bold text-foreground truncate" title={exp.title}>
                                                    {exp.title}
                                                  </span>
                                                  <span className={cn(
                                                    "text-[10px] px-1.5 py-0.5 rounded-md font-semibold",
                                                    exp.type === "esp"
                                                      ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                                                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                                  )}>
                                                    {exp.type === "esp" ? (isRtl ? "ESP سازمانی" : "ESP Corporate") : (isRtl ? "سازمان دیگر" : "External")}
                                                  </span>
                                                </div>
                                                <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-1 flex-wrap">
                                                  <span>{exp.company}</span>
                                                  {exp.department && <span>• {exp.department}</span>}
                                                  {exp.startDate && <span>• {exp.startDate}</span>}
                                                </div>
                                              </div>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveExperience(exp.id)}
                                              className="size-7 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors flex items-center justify-center cursor-pointer shrink-0"
                                              title={isRtl ? "حذف سابقه" : "Delete Experience"}
                                            >
                                              <Trash2 className="size-3.5" />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* ========================================= */}
                        {/* SEGMENT 6: DOCUMENTS UPLOAD */}
                        {/* ========================================= */}
                        {seg.id === "documents" && (
                          <div className="flex flex-col gap-5 pt-1">
                            <div className="p-4 rounded-2xl bg-muted/20 border border-border/50 flex flex-col gap-1">
                              <h4 className="text-xs font-bold text-foreground flex items-center gap-2">
                                <FileCheck className="size-4 text-primary" />
                                <span>{t("reqSegmentDocuments")}</span>
                              </h4>
                              <p className="text-[11px] text-muted-foreground">
                                {t("reqSegmentDocumentsDesc")}
                              </p>
                            </div>
                            <DocumentUploadSection
                              documents={form.documents || []}
                              onChange={(docs) => setForm((prev) => ({ ...prev, documents: docs }))}
                            />
                          </div>
                        )}

                        {/* ========================================= */}
                        {/* SEGMENT 7: ACCESS (نقش سازمانی و دسترسی ماژول‌ها) */}
                        {seg.id === "compensation" && (
                          <div className="flex flex-col gap-4 pt-1">
                            {/* Top Header Card */}
                            <div className="bg-background/80 dark:bg-slate-900/50 border border-border/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                              <div className="flex items-center gap-3">
                                <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                                  <Banknote className="size-5" />
                                </div>
                                <div>
                                  <h4 className="text-sm font-bold text-foreground">
                                    {t("compensationSectionTitle")}
                                  </h4>
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {t("compensationSectionDesc")}
                                  </p>
                                </div>
                              </div>

                              {/* Quick Live Summary Badges */}
                              <div className="flex items-center gap-2 flex-wrap text-xs">
                                <div className="bg-muted/70 dark:bg-slate-800/70 px-3 py-1.5 rounded-xl border border-border/40 flex items-center gap-1.5 shrink-0">
                                  <span className="text-muted-foreground font-medium">{t("compensationSummarySalary")}</span>
                                  <span className="font-bold text-foreground fa-num">
                                    {formatNumberWithCommas(form.salary || 0)} {t("currencyRials")}
                                  </span>
                                </div>
                                <div className="bg-muted/70 dark:bg-slate-800/70 px-3 py-1.5 rounded-xl border border-border/40 flex items-center gap-1.5 shrink-0">
                                  <span className="text-muted-foreground font-medium">{t("compensationSummaryOvertime")}</span>
                                  <span className={cn("font-bold fa-num", form.hasOvertime ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
                                    {form.hasOvertime
                                      ? (isRtl ? `${form.maxOvertimeHours || 0} ساعت مجاز` : `${form.maxOvertimeHours || 0}h Allowed`)
                                      : (isRtl ? "غیرمشمول" : "No")}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* 1. Base Salary Card */}
                            <div className="bg-background/70 dark:bg-slate-900/40 border border-border/40 rounded-2xl p-4 flex flex-col gap-3 shadow-2xs">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                  <CreditCard className="size-3.5 text-primary" />
                                  <span>{t("baseSalaryTitle")}</span>
                                </Label>
                                <span className="text-[11px] text-muted-foreground">
                                  {t("baseSalaryDesc")}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
                                <div className="relative">
                                  <Banknote className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-primary pointer-events-none" />
                                  <Input
                                    type="text"
                                    value={formatNumberWithCommas(form.salary)}
                                    onChange={(e) => {
                                      const raw = toAsciiDigits(e.target.value.replace(/,/g, "").replace(/\D/g, ""));
                                      const num = raw ? parseInt(raw, 10) : 0;
                                      setForm({ ...form, salary: num });
                                    }}
                                    placeholder={t("salaryAmountPlaceholder")}
                                    className="ps-10 pe-16 h-11 bg-background border-border/50 rounded-xl text-sm font-bold fa-num"
                                    dir="ltr"
                                  />
                                  <div className="absolute end-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground pointer-events-none">
                                    {t("currencyRials")}
                                  </div>
                                </div>

                                {/* Quick Preset Buttons */}
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {[250000000, 350000000, 450000000, 550000000].map((preset) => (
                                    <Button
                                      key={preset}
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setForm({ ...form, salary: preset })}
                                      className={cn(
                                        "h-8 px-2.5 text-[11px] rounded-lg cursor-pointer transition-all",
                                        form.salary === preset
                                          ? "bg-primary/10 text-primary border-primary/40 font-bold"
                                          : "text-muted-foreground hover:text-foreground"
                                      )}
                                    >
                                      <span className="fa-num">{(preset / 10000000).toLocaleString()} {isRtl ? "م تومان" : "M T"}</span>
                                    </Button>
                                  ))}
                                </div>
                              </div>

                              {form.salary && form.salary > 0 ? (
                                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 fa-num">
                                  <span>≈</span>
                                  <span className="font-semibold text-foreground">
                                    {formatNumberWithCommas(Math.round(form.salary / 10))} {t("currencyTomans")}
                                  </span>
                                </p>
                              ) : null}
                            </div>

                            {/* 2. Overtime Allowance & Hours Limit Card */}
                            <div className="bg-background/70 dark:bg-slate-900/40 border border-border/40 rounded-2xl p-4 flex flex-col gap-4 shadow-2xs">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                  <Clock className="size-3.5 text-primary" />
                                  <span>{t("overtimeSectionTitle")}</span>
                                </Label>
                                <span className="text-[11px] text-muted-foreground">
                                  {t("overtimeSectionDesc")}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                                {/* Overtime Eligibility Switch */}
                                <div className="flex flex-col gap-2">
                                  <span className="text-xs font-medium text-foreground">{t("hasOvertimeLabel")}</span>
                                  <div className="grid grid-cols-2 gap-2 p-1 bg-muted/50 rounded-xl border border-border/40">
                                    <button
                                      type="button"
                                      onClick={() => setForm({ ...form, hasOvertime: true, maxOvertimeHours: form.maxOvertimeHours || 40 })}
                                      className={cn(
                                        "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                                        form.hasOvertime
                                          ? "bg-emerald-600 text-white shadow-xs"
                                          : "text-muted-foreground hover:text-foreground"
                                      )}
                                    >
                                      <CheckCircle2 className="size-3.5" />
                                      <span>{t("overtimeEligible")}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setForm({ ...form, hasOvertime: false, maxOvertimeHours: 0 })}
                                      className={cn(
                                        "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                                        !form.hasOvertime
                                          ? "bg-slate-700 text-white shadow-xs"
                                          : "text-muted-foreground hover:text-foreground"
                                      )}
                                    >
                                      <XCircle className="size-3.5" />
                                      <span>{t("overtimeNotEligible")}</span>
                                    </button>
                                  </div>
                                </div>

                                {/* Max Allowed Overtime Hours */}
                                <div className="flex flex-col gap-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-foreground">{t("maxOvertimeHoursLabel")}</span>
                                    {form.hasOvertime && (
                                      <span className="text-[10px] text-primary font-bold fa-num">
                                        {form.maxOvertimeHours || 0} {t("hoursPerMonth")}
                                      </span>
                                    )}
                                  </div>

                                  {form.hasOvertime ? (
                                    <div className="flex flex-col gap-2">
                                      <div className="relative">
                                        <Clock className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                                        <Input
                                          type="number"
                                          min={0}
                                          max={200}
                                          value={form.maxOvertimeHours || ""}
                                          onChange={(e) => {
                                            const val = parseInt(toAsciiDigits(e.target.value), 10) || 0;
                                            setForm({ ...form, maxOvertimeHours: val });
                                          }}
                                          placeholder={t("maxOvertimeHoursPlaceholder")}
                                          className="ps-10 pe-24 h-10 bg-background border-border/50 rounded-xl text-xs font-semibold fa-num"
                                        />
                                        <span className="absolute end-3.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                                          {t("hoursPerMonth")}
                                        </span>
                                      </div>

                                      {/* Quick Hour Preset Pills */}
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {[20, 40, 60, 80, 100].map((hrs) => (
                                          <button
                                            key={hrs}
                                            type="button"
                                            onClick={() => setForm({ ...form, maxOvertimeHours: hrs })}
                                            className={cn(
                                              "px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer fa-num",
                                              form.maxOvertimeHours === hrs
                                                ? "bg-primary/10 border-primary/30 text-primary font-bold"
                                                : "border-border/40 text-muted-foreground hover:bg-muted/50"
                                            )}
                                          >
                                            {hrs} {isRtl ? "ساعت" : "hrs"}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="h-10 px-3 flex items-center bg-muted/30 border border-dashed border-border/50 rounded-xl text-xs text-muted-foreground">
                                      <AlertCircle className="size-3.5 me-2 text-muted-foreground shrink-0" />
                                      <span>{t("overtimeNotEligibleHint")}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* 3. Monthly Bonus / Incentive Card (Mission Days or Rial Amount with Title) */}
                            <div className="bg-background/70 dark:bg-slate-900/40 border border-border/40 rounded-2xl p-4 flex flex-col gap-4 shadow-2xs">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <div>
                                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                    <Sparkles className="size-3.5 text-primary" />
                                    <span>{t("bonusSectionTitle")}</span>
                                  </Label>
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {t("bonusSectionDesc")}
                                  </p>
                                </div>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const newId = `b-${Date.now()}`;
                                    const list = form.monthlyBonuses || [];
                                    const updatedList = [
                                      ...list,
                                      {
                                        id: newId,
                                        title: isRtl ? "پاداش بهره‌وری و پروژه‌ای" : "Productivity Bonus",
                                        type: "cash" as const,
                                        amount: 20000000,
                                      },
                                    ];
                                    setForm({
                                      ...form,
                                      monthlyBonuses: updatedList,
                                      monthlyBonusTitle: updatedList[0]?.title,
                                      monthlyBonusType: updatedList[0]?.type,
                                      monthlyBonusAmount: updatedList[0]?.amount,
                                    });
                                  }}
                                  className="h-8 px-2.5 text-xs rounded-xl gap-1 text-primary hover:text-primary cursor-pointer border-primary/20 hover:bg-primary/5"
                                >
                                  <Plus className="size-3.5" />
                                  <span>{t("addBonusBtn")}</span>
                                </Button>
                              </div>

                              {/* Bonus Items List */}
                              <div className="flex flex-col gap-3">
                                {((form.monthlyBonuses && form.monthlyBonuses.length > 0)
                                  ? form.monthlyBonuses
                                  : [
                                    {
                                      id: "b-default",
                                      title: form.monthlyBonusTitle || (isRtl ? "پاداش حسن انجام کار و بهره‌وری" : "Performance & Productivity Bonus"),
                                      type: form.monthlyBonusType === "mission_days" ? ("mission_days" as const) : ("cash" as const),
                                      amount: form.monthlyBonusAmount ?? 25000000,
                                    },
                                  ]
                                ).map((bonus, bIdx) => (
                                  <div
                                    key={bonus.id || bIdx}
                                    className="bg-card/90 dark:bg-slate-900/70 border border-border/50 rounded-xl p-3 sm:p-3.5 flex flex-col gap-3 transition-all hover:border-primary/30"
                                  >
                                    {/* Title & Delete Row */}
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex-1 flex flex-col gap-1.5">
                                        <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                                          <span>{t("bonusTitleLabel")}</span>
                                          <span className="text-[10px] text-muted-foreground font-normal fa-num">
                                            (#{bIdx + 1})
                                          </span>
                                        </span>
                                        <Input
                                          type="text"
                                          value={bonus.title}
                                          onChange={(e) => {
                                            const list = [...(form.monthlyBonuses || [])];
                                            if (!list[bIdx]) list[bIdx] = { ...bonus };
                                            list[bIdx] = { ...list[bIdx], title: e.target.value };
                                            setForm({
                                              ...form,
                                              monthlyBonuses: list,
                                              monthlyBonusTitle: list[0]?.title,
                                              monthlyBonusType: list[0]?.type,
                                              monthlyBonusAmount: list[0]?.amount,
                                            });
                                          }}
                                          placeholder={t("bonusTitlePlaceholder")}
                                          className="h-9 bg-background text-xs rounded-xl"
                                        />
                                        {/* Preset Suggestions */}
                                        <div className="flex items-center gap-1 flex-wrap">
                                          {[
                                            t("presetBonusPerformance"),
                                            t("presetBonusProduction"),
                                            t("presetBonusSupervision"),
                                            t("presetBonusMission"),
                                          ].map((presetTitle) => (
                                            <button
                                              key={presetTitle}
                                              type="button"
                                              onClick={() => {
                                                const list = [...(form.monthlyBonuses || [])];
                                                if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                list[bIdx] = { ...list[bIdx], title: presetTitle };
                                                setForm({
                                                  ...form,
                                                  monthlyBonuses: list,
                                                  monthlyBonusTitle: list[0]?.title,
                                                });
                                              }}
                                              className="text-[10px] px-2 py-0.5 rounded-md bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer border border-border/30"
                                            >
                                              {presetTitle}
                                            </button>
                                          ))}
                                        </div>
                                      </div>

                                      {(form.monthlyBonuses || []).length > 1 && (
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => {
                                            const list = (form.monthlyBonuses || []).filter((_, idx) => idx !== bIdx);
                                            setForm({
                                              ...form,
                                              monthlyBonuses: list,
                                              monthlyBonusTitle: list[0]?.title || "",
                                              monthlyBonusType: list[0]?.type || "cash",
                                              monthlyBonusAmount: list[0]?.amount || 0,
                                            });
                                          }}
                                          className="size-8 p-0 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer shrink-0 mt-1"
                                          title={t("deleteBonusBtn")}
                                        >
                                          <Trash2 className="size-4" />
                                        </Button>
                                      )}
                                    </div>

                                    {/* Type & Amount Row */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/30">
                                      {/* Type Selector (Cash vs Mission Days) */}
                                      <div className="flex flex-col gap-1.5">
                                        <span className="text-[11px] font-semibold text-foreground">{t("bonusTypeLabel")}</span>
                                        <div className="grid grid-cols-2 gap-1.5 p-1 bg-muted/50 rounded-xl border border-border/40">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const list = [...(form.monthlyBonuses || [])];
                                              if (!list[bIdx]) list[bIdx] = { ...bonus };
                                              const defaultAmount = list[bIdx].type === "mission_days" ? 25000000 : list[bIdx].amount;
                                              list[bIdx] = { ...list[bIdx], type: "cash", amount: defaultAmount };
                                              setForm({
                                                ...form,
                                                monthlyBonuses: list,
                                                monthlyBonusType: list[0]?.type,
                                                monthlyBonusAmount: list[0]?.amount,
                                              });
                                            }}
                                            className={cn(
                                              "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                                              bonus.type === "cash"
                                                ? "bg-background text-primary shadow-xs border border-primary/20 font-bold"
                                                : "text-muted-foreground hover:text-foreground"
                                            )}
                                          >
                                            <Banknote className="size-3.5 text-emerald-600 shrink-0" />
                                            <span>{t("bonusTypeCash")}</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const list = [...(form.monthlyBonuses || [])];
                                              if (!list[bIdx]) list[bIdx] = { ...bonus };
                                              const defaultAmount = list[bIdx].type === "cash" ? 3 : list[bIdx].amount;
                                              list[bIdx] = { ...list[bIdx], type: "mission_days", amount: defaultAmount };
                                              setForm({
                                                ...form,
                                                monthlyBonuses: list,
                                                monthlyBonusType: list[0]?.type,
                                                monthlyBonusAmount: list[0]?.amount,
                                              });
                                            }}
                                            className={cn(
                                              "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                                              bonus.type === "mission_days"
                                                ? "bg-background text-primary shadow-xs border border-primary/20 font-bold"
                                                : "text-muted-foreground hover:text-foreground"
                                            )}
                                          >
                                            <Calendar className="size-3.5 text-amber-500 shrink-0" />
                                            <span>{t("bonusTypeMission")}</span>
                                          </button>
                                        </div>
                                      </div>

                                      {/* Amount / Days Input */}
                                      <div className="flex flex-col gap-1.5">
                                        <span className="text-[11px] font-semibold text-foreground">{t("bonusAmountLabel")}</span>
                                        {bonus.type === "cash" ? (
                                          <div className="relative">
                                            <Banknote className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
                                            <Input
                                              type="text"
                                              value={formatNumberWithCommas(bonus.amount || 0)}
                                              onChange={(e) => {
                                                const raw = toAsciiDigits(e.target.value.replace(/,/g, "").replace(/\D/g, ""));
                                                const num = raw ? parseInt(raw, 10) : 0;
                                                const list = [...(form.monthlyBonuses || [])];
                                                if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                list[bIdx] = { ...list[bIdx], amount: num };
                                                setForm({
                                                  ...form,
                                                  monthlyBonuses: list,
                                                  monthlyBonusAmount: list[0]?.amount,
                                                });
                                              }}
                                              className="ps-9 pe-14 h-9 bg-background border-border/50 rounded-xl text-xs font-semibold fa-num"
                                              dir="ltr"
                                            />
                                            <span className="absolute end-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-muted-foreground pointer-events-none">
                                              {t("currencyRials")}
                                            </span>
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-2">
                                            <div className="relative flex-1">
                                              <Calendar className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
                                              <Input
                                                type="number"
                                                min={0}
                                                max={31}
                                                value={bonus.amount ?? ""}
                                                onChange={(e) => {
                                                  const num = parseInt(toAsciiDigits(e.target.value), 10) || 0;
                                                  const list = [...(form.monthlyBonuses || [])];
                                                  if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                  list[bIdx] = { ...list[bIdx], amount: num };
                                                  setForm({
                                                    ...form,
                                                    monthlyBonuses: list,
                                                    monthlyBonusAmount: list[0]?.amount,
                                                  });
                                                }}
                                                className="ps-9 pe-20 h-9 bg-background border-border/50 rounded-xl text-xs font-semibold fa-num"
                                              />
                                              <span className="absolute end-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground pointer-events-none">
                                                {t("missionDaysUnit")}
                                              </span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                              <button
                                                type="button"
                                                disabled={(bonus.amount || 0) <= 0}
                                                onClick={() => {
                                                  const list = [...(form.monthlyBonuses || [])];
                                                  if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                  list[bIdx] = { ...list[bIdx], amount: Math.max(0, (list[bIdx].amount || 0) - 1) };
                                                  setForm({ ...form, monthlyBonuses: list, monthlyBonusAmount: list[0]?.amount });
                                                }}
                                                className="size-9 rounded-lg border border-border/40 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-40"
                                              >
                                                <Minus className="size-3.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const list = [...(form.monthlyBonuses || [])];
                                                  if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                  list[bIdx] = { ...list[bIdx], amount: (list[bIdx].amount || 0) + 1 };
                                                  setForm({ ...form, monthlyBonuses: list, monthlyBonusAmount: list[0]?.amount });
                                                }}
                                                className="size-9 rounded-lg border border-border/40 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                                              >
                                                <Plus className="size-3.5" />
                                              </button>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ========================================= */}
                        {/* ACCORDION BOTTOM ACTIONS */}
                        {/* ========================================= */}
                        <div className="flex items-center justify-between pt-3 border-t border-border/30 mt-1">
                          <div>
                            {idx > 0 ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const prev = SEGMENTS[idx - 1].id;
                                  setActiveSegment(prev);
                                  setOpenSegment(prev);
                                }}
                                className="h-9 px-3.5 rounded-xl font-medium text-xs gap-1.5 cursor-pointer"
                              >
                                <PrevArrow className="size-3.5" />
                                <span>{t("prevStep")}</span>
                              </Button>
                            ) : (
                              <div />
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {idx < SEGMENTS.length - 1 ? (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() =>
                                  handleNextStep(seg.id, SEGMENTS[idx + 1].id)
                                }
                                className="h-9 px-4 rounded-xl font-medium text-xs gap-1.5 cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
                              >
                                <span>{t("nextStep")}</span>
                                <NextArrow className="size-3.5" />
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                disabled={isSubmitting}
                                onClick={() => handleCreateUser()}
                                className="h-9 px-5 rounded-xl font-semibold text-xs gap-2 cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                              >
                                <CheckCircle2 className="size-4" />
                                <span>{isSubmitting ? (isRtl ? "در حال ثبت..." : "Saving...") : t("confirmAndCreateUser")}</span>
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
        )}
    </div>
  );
}
