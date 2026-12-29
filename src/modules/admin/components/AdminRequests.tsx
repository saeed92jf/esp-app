"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { ShieldWarning as ShieldAlert, FileText, FileText as FileCheck, Checks as CheckCheck, XCircle, MagnifyingGlassPlus as ZoomIn, MagnifyingGlassMinus as ZoomOut, X, Clock, PaperPlaneRight as Send, UserCheck, ShieldCheck, UserMinus as UserX, Eye, ArrowClockwise as RotateCw, Key as KeyRound, Copy, Check, Buildings as Building2, Envelope as Mail, CreditCard, Briefcase, CheckCircle as CheckCircle2, WarningCircle as AlertCircle, GraduationCap, FloppyDisk as Save, Plus, Minus, Trash as Trash2, Sparkle as Sparkles, UserCircle as UserCircle2, CalendarBlank as Calendar, Star, Users, Lock, Money as Banknote, Tag, CaretRight as ChevronRight, Fingerprint, Phone, MapPin, Heart, User as UserIcon, ArrowLeft, Folder as FolderGit2, Info, UserGear as UserCog } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api } from "@/services";
import { formatPersonName } from "@/lib/person-names";
import { filterActivePersonnel } from "@/lib/active-personnel";
import { useConfirm } from "@/hooks/use-confirm";
import { PendingRequest, User, type InsuranceHistoryRecord } from "../types/admin.types";
import { AdminFormSubmissionReview } from "./AdminFormSubmissionReview";
import { AdminModuleRequestsView } from "./AdminModuleRequestsView";
import { detectBankFromSheba } from "@/utils/shebaValidator";
import {
  getCompanyFromEmail,
  formatEmailWithDomain,
} from "../utils/company";
import {
  getOrganizationDepartmentOptions,
  getOrganizationRoleOptions,
  resolveOrganizationDepartment,
  resolveOrganizationRole,
} from "@/config/organization";
import {
  getManagerialTitlesWithOccupants,
  SUPPLEMENTARY_INSURANCE_PROVIDERS,
  BASIC_INSURANCE_PROVIDERS,
} from "../data/organization-data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  getDegreeOptions,
  getStudyFieldOptions,
  getUniversityOptions,
  resolveDegreeLabel,
  resolveStudyFieldLabel,
  resolveUniversityLabel,
  normalizeDegreeKey,
  DEGREE_DEFINITIONS,
  STUDY_FIELD_DEFINITIONS,
  UNIVERSITY_DEFINITIONS,
} from "@/modules/profile/data/education-options";
import {
  getSupplementaryPlanOptions,
  getBankNameOptions,
  resolveBankNameLabel,
  getInsuranceHistoryYearOptions,
  getInsuranceHistoryMonthsOptions,
} from "@/config/profile-options";
import {
  ESP_MILITARY_STATUSES,
  normalizeMilitaryStatusValue,
  getLocalizedMilitaryStatusLabel,
  toComboboxOptions,
} from "../data/esp-master-lists";
import { addUserNotification } from "@/modules/dashboard/services/dashboard.service";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { formatRequestSubmissionDate, formatDateFieldForLocale, toAsciiDigits } from "../utils/date-formatter";
import { getLocalizedDocumentTitle } from "@/modules/profile/utils/document-helpers";
import { PRESET_SUGGESTED_SKILLS } from "./AdminUserConfig";
import { SubordinateSelector } from "./SubordinateSelector";

interface AdminRequestsProps {
  requests: PendingRequest[];
  setRequests: React.Dispatch<React.SetStateAction<PendingRequest[]>>;
  users?: User[];
  setUsers?: React.Dispatch<React.SetStateAction<User[]>>;
  onRefresh?: () => Promise<void>;
  availableModules?: any[];
}

type ReqSegmentId = "personal" | "org" | "insurance" | "education" | "skills" | "documents" | "compensation";

const sanitizePersian = (text: string) => {
  return text.replace(/[^ \u0600-\u06FF\uFB8A\u067E\u0686\u06AF\u200C]/g, "");
};

const sanitizeEnglish = (text: string) => {
  return text.replace(/[^ a-zA-Z'-]/g, "");
};

const normalizeDigits = (val: string) => {
  return val.replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString());
};

const normalizeContractTypeValue = (val?: string) => {
  if (!val) return "full_time";
  const lower = val.trim().toLowerCase();
  if (lower === "تمام وقت" || lower === "full_time" || lower === "full time") return "full_time";
  if (lower === "پاره وقت" || lower === "part_time" || lower === "part time") return "part_time";
  if (lower === "ساعتی" || lower === "hourly") return "hourly";
  if (lower === "پیمانی" || lower === "پروژه‌ای" || lower === "قراردادی" || lower === "contractual") return "contractual";
  if (lower === "کارآموزی" || lower === "internship") return "internship";
  return val;
};

const normalizeWorkLocationValue = (val?: string) => {
  if (!val) return "office";
  const lower = val.trim().toLowerCase();
  if (lower === "office" || lower.includes("دفتر")) return "office";
  if (lower === "factory" || lower.includes("کارخانه")) return "factory";
  if (lower === "remote" || lower.includes("دورکاری")) return "remote";
  if (lower === "hybrid" || lower.includes("هیبرید")) return "hybrid";
  return val;
};

const isEuroslotPrimaryEmail = (email?: string) => {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith("@euroslotpars.com");
};

const formatNumberWithCommas = (val: number | string | undefined | null) => {
  if (val === undefined || val === null || val === "") return "";
  const str = typeof val === "string" ? val.replace(/,/g, "") : val.toString();
  const num = parseInt(str, 10);
  return isNaN(num) ? "" : num.toLocaleString();
};

export function AdminRequests({
  requests,
  setRequests,
  users = [],
  setUsers,
  onRefresh,
  availableModules: _availableModules,
}: AdminRequestsProps) {
  const t = useTranslations("Admin");
  const locale = useLocale();
  const isRtl = locale === "fa";
  const { confirm } = useConfirm();
  const { user: currentUser } = useAuth();
  const operatorNameFa = formatPersonName(currentUser?.fullNameFa || currentUser?.fullName || currentUser?.name || "سعید جلیلی فرد", "fa");
  const operatorNameEn = formatPersonName(currentUser?.fullName || currentUser?.fullNameFa || currentUser?.name || "Saeed Jalilifard", "en");
  const operatorName = isRtl ? operatorNameFa : operatorNameEn;

  const operatorRoleLabelFa = currentUser?.role === "superadmin"
    ? "سوپر ادمین"
    : currentUser?.role === "dept_admin"
    ? "ادمین دپارتمان"
    : currentUser?.role === "office_admin"
    ? "ادمین اداری"
    : "ادمین سیستم";

  const operatorRoleLabelEn = currentUser?.role === "superadmin"
    ? "Super Admin"
    : currentUser?.role === "dept_admin"
    ? "Dept Admin"
    : currentUser?.role === "office_admin"
    ? "Office Admin"
    : "System Admin";

  const operatorRoleLabel = isRtl ? operatorRoleLabelFa : operatorRoleLabelEn;

  const getReqDisplayName = (r?: PendingRequest | null) => {
    if (!r) return "";
    const enName = (r.firstName || r.lastName)
      ? `${r.firstName || ''} ${r.lastName || ''}`.trim()
      : (r.fullName || r.name || r.email?.split('@')[0] || "");
    const faName = (r.firstNameFa || r.lastNameFa)
      ? `${r.firstNameFa || ''} ${r.lastNameFa || ''}`.trim()
      : (r.fullNameFa || r.name || enName);
    return formatPersonName(isRtl ? (faName || enName) : (enName || faName), locale);
  };

  // Filter states
  const [activeSection, setActiveSection] = useState<"membership" | "module_access">("membership");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "active" | "rejected">("all");
  const [requestTypeFilter, setRequestTypeFilter] = useState<"all" | "form_submission" | "service_request" | "other">("all");
  const [lightboxDoc, setLightboxDoc] = useState<{ src: string; title: string; fileName: string } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  // Selected Request for Review
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null);

  // Active form state for the selected request
  const [reviewData, setReviewData] = useState<PendingRequest | null>(null);
  const [regModalTab, setRegModalTab] = useState<"core" | "extended">("core");
  const [activeSegment, setActiveSegment] = useState<ReqSegmentId>("personal");
  const [isSaving, setIsSaving] = useState(false);

  // Dialog states for rejection
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [isManualFieldOfStudy, setIsManualFieldOfStudy] = useState(false);
  const [isManualUniversity, setIsManualUniversity] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);
  const [newInsHistYear, setNewInsHistYear] = useState("1405");
  const [newInsHistMonths, setNewInsHistMonths] = useState("12");
  const [newInsHistNote, setNewInsHistNote] = useState("");

  // Service Request Dispatch Dialog states
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [dispatchAssignedUserId, setDispatchAssignedUserId] = useState("");
  const [dispatchEmailTo, setDispatchEmailTo] = useState("");
  const [dispatchEmailSubject, setDispatchEmailSubject] = useState("");
  const [dispatchEmailBody, setDispatchEmailBody] = useState("");
  const [dispatchManagerNote, setDispatchManagerNote] = useState("");
  const [dispatchPriority, setDispatchPriority] = useState<"normal" | "high" | "urgent">("normal");
  const [isDispatching, setIsDispatching] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Escape key listener for lightbox
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxDoc(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getCategoryLabel = (cat?: string, isRtlMode = true) => {
    switch (cat) {
      case "equipment":
        return isRtlMode ? "تجهیزات و سخت‌افزار" : "Equipment & Hardware";
      case "network":
        return isRtlMode ? "دسترسی به شبکه و سیستم‌ها" : "Network & Systems Access";
      case "training":
        return isRtlMode ? "آموزش و دوره‌های مهارتی" : "Training & Courses";
      case "software":
        return isRtlMode ? "نرم‌افزار، لایسنس و ابزارها" : "Software & Licenses";
      case "administrative":
        return isRtlMode ? "امور اداری و خدمات عمومی" : "Administrative & General Services";
      case "other":
        return isRtlMode ? "سایر نیازمندی‌ها" : "Other Requests";
      default:
        return cat || (isRtlMode ? "درخواست سازمانی" : "Service Request");
    }
  };

  const handleOpenDispatchModal = (req: PendingRequest) => {
    const currentAssignee = req.assignedTo?.id ? users.find((u) => u.id === req.assignedTo?.id) : null;
    const defaultUser =
      currentAssignee ||
      users.find((u) => u.department?.toLowerCase() === req.targetDepartment?.toLowerCase()) ||
      users.find((u) => u.role !== "superadmin") ||
      users[0];

    const assigneeId = defaultUser?.id || "";
    const assigneeName = defaultUser?.name || defaultUser?.fullNameFa || defaultUser?.fullName || "همکار گرامی";
    const assigneeEmail = defaultUser?.email || "";
    const applicantName = req.fullNameFa || req.fullName || req.name || req.email.split("@")[0];
    const categoryName = getCategoryLabel(req.category, isRtl);
    const priorityLabel =
      req.priority === "urgent"
        ? isRtl ? "اضطراری" : "Urgent"
        : req.priority === "high"
        ? isRtl ? "فوری" : "High"
        : isRtl ? "عادی" : "Normal";

    setDispatchAssignedUserId(assigneeId);
    setDispatchEmailTo(assigneeEmail);
    setDispatchPriority((req.priority as any) || "normal");
    setDispatchManagerNote(req.managerNote || "");
    setDispatchEmailSubject(`[ESP CORE] دستور کار و ارجاع درخواست: ${req.title || categoryName} (کد پیگیری: ${req.id})`);

    setDispatchEmailBody(
`همکار گرامی جناب آقای / سرکار خانم ${assigneeName}،
با سلام و احترام،

بدین‌وسیله درخواست سازمانی زیر که توسط ${applicantName} (${req.department || "واحدهای سازمانی"}) در سامانه ثبت گردیده است، توسط مدیریت بررسی و تأیید شد و با مشخصات ذیل جهت اقدام مقتضی و پیگیری به جنابعالی ارجاع می‌گردد:

📋 مشخصات درخواست سازمانی:
• عنوان نیازمندی: ${req.title || categoryName}
• دسته‌بندی موضوعی: ${categoryName}
• درجه فوریت: ${priorityLabel}
• واحد سازمانی مخاطب: ${req.targetDepartment || "فناوری اطلاعات و پشتیبانی"}
• متقاضی درخواست: ${applicantName} (${req.email})
• کد رهگیری سیستمی: ${req.id}

📝 شرح کامل نیازمندی متقاضی:
${req.description || "بدون توضیحات تکمیلی"}

دستور مدیریت:
لطفاً در اسرع وقت ضمن بررسی ابعاد فنی و اجرایی، هماهنگی‌های لازم را معمول داشته و پس از انجام، وضعیت کار را در سامانه به روزرسانی فرمایید.`
    );

    setDispatchModalOpen(true);
  };

  const handleAssigneeChange = (userId: string) => {
    setDispatchAssignedUserId(userId);
    const selected = users.find((u) => u.id === userId);
    if (selected) {
      if (selected.email) {
        setDispatchEmailTo(selected.email);
      }
      const newName = selected.name || selected.fullNameFa || selected.fullName || "همکار گرامی";
      setDispatchEmailBody((prev) => {
        const lines = prev.split("\n");
        if (lines.length > 0 && lines[0].startsWith("همکار گرامی")) {
          lines[0] = `همکار گرامی جناب آقای / سرکار خانم ${newName}،`;
          return lines.join("\n");
        }
        return prev;
      });
    }
  };

  const handleConfirmDispatch = async () => {
    if (!reviewData) return;
    if (!dispatchEmailTo.trim()) {
      toast.error(isRtl ? "لطفاً ایمیل گیرنده را وارد فرمایید." : "Please enter the recipient email.");
      return;
    }
    if (!dispatchEmailBody.trim()) {
      toast.error(isRtl ? "متن ایمیل نباید خالی باشد." : "Email body cannot be empty.");
      return;
    }

    try {
      setIsDispatching(true);
      const res = await api.admin.approveAndDispatchServiceRequest(reviewData.id, {
        assignedUserId: dispatchAssignedUserId,
        emailTo: dispatchEmailTo.trim(),
        emailSubject: dispatchEmailSubject.trim(),
        emailBody: dispatchEmailBody.trim(),
        managerNote: dispatchManagerNote.trim(),
        priority: dispatchPriority,
      });

      const updatedReq: PendingRequest = res.request || {
        ...reviewData,
        status: "approved",
        adminApproved: true,
        managerApproved: true,
        assignedTo: {
          id: dispatchAssignedUserId,
          name: users.find((u) => u.id === dispatchAssignedUserId)?.name || dispatchEmailTo.split("@")[0],
          email: dispatchEmailTo.trim(),
          department: users.find((u) => u.id === dispatchAssignedUserId)?.department,
          jobTitle: users.find((u) => u.id === dispatchAssignedUserId)?.jobTitle,
        },
        assignedAt: new Date().toISOString(),
        managerNote: dispatchManagerNote.trim(),
        priority: dispatchPriority,
      };

      setRequests((prev) => prev.map((r) => (r.id === updatedReq.id ? updatedReq : r)));
      setReviewData(updatedReq);
      setDispatchModalOpen(false);

      toast.success(
        isRtl
          ? `درخواست با موفقیت تأیید شد و ایمیل ابلاغ کار با امضای رسمی ESP CORE به ${dispatchEmailTo} ارسال گردید.`
          : `Request approved and assignment email dispatched with ESP CORE signature to ${dispatchEmailTo}.`
      );
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ارجاع و ارسال ایمیل درخواست." : "Failed to dispatch request."));
    } finally {
      setIsDispatching(false);
    }
  };

  // Metrics calculation (Active Account removed per user requirement)
  const metrics = useMemo(() => {
    const validRequests = requests.filter((r) => r.isProfileCompleted !== false && (r.status as any) !== "pending_profile");
    const total = validRequests.length;
    const pending = validRequests.filter((r) => r.status === "pending" || r.status === "hr_approved").length;
    const active = validRequests.filter((r) => r.status === "active" || r.status === "approved").length;
    const rejected = validRequests.filter((r) => r.status === "rejected").length;
    return { total, pending, active, rejected };
  }, [requests]);

  // Fast live filtered requests
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (req.isProfileCompleted === false || (req.status as any) === "pending_profile") {
        return false;
      }
      if (requestTypeFilter === "form_submission" && req.requestType !== "form_submission") {
        return false;
      }
      if (requestTypeFilter === "service_request" && req.requestType !== "service_request") {
        return false;
      }
      if (
        requestTypeFilter === "other" &&
        (req.requestType === "form_submission" || req.requestType === "service_request")
      ) {
        return false;
      }
      if (statusFilter === "pending") {
        return req.status === "pending" || req.status === "hr_approved";
      }
      if (statusFilter === "active") {
        return req.status === "active" || req.status === "approved";
      }
      if (statusFilter === "rejected") {
        return req.status === "rejected";
      }
      return true;
    });
  }, [requests, statusFilter, requestTypeFilter]);

  // Keep modal clean: never auto-select on initial load; close dialog only if active request leaves queue
  useEffect(() => {
    if (selectedReqId && !requests.some((r) => r.id === selectedReqId)) {
      setSelectedReqId(null);
      setReviewData(null);
    }
  }, [selectedReqId, requests]);

  // Load selected request into review form
  useEffect(() => {
    if (selectedReqId) {
      setRegModalTab("core");
      setActiveSegment("personal");
      const found = requests.find((r) => r.id === selectedReqId);
      if (found) {
        const matchingUser = users.find(
          (u) => (found.userId && u.id === found.userId) || (u.email && found.email && u.email.toLowerCase() === found.email.toLowerCase())
        );
        const resolvedDept = found.department ? resolveOrganizationDepartment(found.department) : undefined;
        const canonicalDept = resolvedDept?.id || found.department || (found.requestType === "edit_profile" ? "" : "engineering");
        const resolvedJob = found.jobTitle ? resolveOrganizationRole(found.jobTitle, canonicalDept) : undefined;
        const canonicalJob = resolvedJob?.id || found.jobTitle || "";
        const resolvedPhone = found.phone || (found as any).mobile || (found as any)?.personal?.phone || "";
        const isEditProfile = found.requestType === "edit_profile";
        const normGenderInit = (g: any) => {
          const s = String(g || "").trim().toLowerCase();
          if (s === "male" || s === "مرد") return "male";
          if (s === "female" || s === "زن") return "female";
          if (s === "other" || s === "سایر") return "other";
          return g || "";
        };
        const normMaritalInit = (m: any) => {
          const s = String(m || "").trim().toLowerCase();
          if (s === "married" || s === "متاهل" || s === "متأهل") return "married";
          if (s === "single" || s === "مجرد") return "single";
          return m || "";
        };
        const normInsTypeInit = (tVal: any) => {
          const s = String(tVal || "").trim().toLowerCase();
          if (s === "social" || s.includes("تامین اجتماعی") || s.includes("تأمین اجتماعی")) return "social";
          if (s === "complementary" || s.includes("تکمیلی")) return "complementary";
          if (s === "none" || s === "ندارد" || s === "بدون بیمه") return "none";
          return tVal || "";
        };
        const normSuppPlanInit = (pVal: any) => {
          const s = String(pVal || "").trim().toLowerCase();
          if (s === "golden" || s.includes("طلایی")) return "golden";
          if (s === "silver" || s.includes("نقره‌ای") || s.includes("نقره ای")) return "silver";
          if (s === "special" || s.includes("ویژه")) return "special";
          if (s === "none" || s === "ندارد" || s.includes("فاقد")) return "none";
          return pVal;
        };

        setReviewData({
          ...found,
          phone: resolvedPhone,
          jobTitle: canonicalJob,
          birthDate: found.birthDate ? formatDateFieldForLocale(found.birthDate, isRtl) : "",
          joinDate: found.joinDate ? formatDateFieldForLocale(found.joinDate, isRtl) : "",
          insuranceValidUntil: found.insuranceValidUntil ? formatDateFieldForLocale(found.insuranceValidUntil, isRtl) : "",
          graduationYear: found.graduationYear ? formatDateFieldForLocale(found.graduationYear, isRtl) : "",
          department: canonicalDept,
          gender: normGenderInit((found as any).gender),
          maritalStatus: normMaritalInit(found.maritalStatus) || (isEditProfile ? "" : "single"),
          childrenCount: found.childrenCount ?? 0,
          militaryStatus: found.militaryStatus ? normalizeMilitaryStatusValue(found.militaryStatus) : "",
          workLocation: isEditProfile ? (found.workLocation || "") : normalizeWorkLocationValue(found.workLocation),
          contractType: isEditProfile ? (found.contractType || "") : normalizeContractTypeValue(found.contractType),
          insuranceProvider: found.insuranceProvider || (isEditProfile ? "" : t("insuranceOptions.socialSecurity")),
          insuranceType: isEditProfile ? normInsTypeInit(found.insuranceType) : (normInsTypeInit(found.insuranceType) || ""),
          supplementaryPlan: isEditProfile ? normSuppPlanInit(found.supplementaryPlan) : (normSuppPlanInit(found.supplementaryPlan) || "none"),
          supplementaryProvider: found.supplementaryProvider || (isEditProfile ? "" : "SOS"),
          educationDegree: found.educationDegree || (isEditProfile ? "" : "bachelors"),
          bankAccountNumber: found.bankAccountNumber || (found as any).bankAccount || "",
          bankName: (found as any).bankName || "",
          insuranceHistory: Array.isArray((found as any).insuranceHistory) ? (found as any).insuranceHistory : [],
          dependents: found.dependents || [],
          modulesAccess: found.modulesAccess || [],
          skills: found.skills || (isEditProfile ? [] : [
            { id: "sk-1", name: t("defaultSkill1"), level: 4 },
            { id: "sk-2", name: t("defaultSkill2"), level: 4 },
          ]),
          projects: found.projects || (isEditProfile ? [] : ((matchingUser as any)?.projects || [])),
          experiences: found.experiences || (isEditProfile ? [] : ((matchingUser as any)?.experiences || [])),
          salary: isEditProfile ? found.salary : (found.salary ?? 350000000),
          hasOvertime: isEditProfile ? found.hasOvertime : (found.hasOvertime ?? true),
          maxOvertimeHours: isEditProfile ? found.maxOvertimeHours : (found.maxOvertimeHours ?? 40),
          monthlyBonusType: isEditProfile ? found.monthlyBonusType : (found.monthlyBonusType || "cash"),
          monthlyBonusAmount: isEditProfile ? found.monthlyBonusAmount : (found.monthlyBonusAmount ?? 25000000),
          monthlyBonusTitle: isEditProfile ? found.monthlyBonusTitle : (found.monthlyBonusTitle || (isRtl ? "پاداش حسن انجام کار و بهره‌وری" : "Performance & Productivity Bonus")),
          monthlyBonuses: isEditProfile
            ? (found.monthlyBonuses || [])
            : (found.monthlyBonuses && found.monthlyBonuses.length > 0 ? found.monthlyBonuses : [
                {
                  id: `b-${found.id}-1`,
                  title: found.monthlyBonusTitle || (isRtl ? "پاداش حسن انجام کار و بهره‌وری" : "Performance & Productivity Bonus"),
                  type: (found.monthlyBonusType as any) || "cash",
                  amount: found.monthlyBonusAmount ?? 25000000,
                }
              ]),
          documents: isEditProfile
            ? (found.documents || [])
            : (found.documents && found.documents.length > 0 ? found.documents : [
                {
                  id: `doc-${found.id}-front`,
                  category: "national_card_front",
                  title: isRtl ? "تصویر روی کارت ملی" : "National ID Card (Front)",
                  fileName: "national_id_front.jpg",
                  fileSize: "1.4 MB",
                  fileType: "image/jpeg",
                  fileData: `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='380' viewBox='0 0 600 380'><rect width='600' height='380' rx='20' fill='%230284c7'/><text x='300' y='190' font-size='22' fill='white' text-anchor='middle' font-family='sans-serif'>${encodeURIComponent((found.name || "متقاضی") + " - کارت ملی")}</text></svg>`,
                  uploadedAt: new Date().toISOString(),
                  verified: found.adminApproved ?? false,
                },
                {
                  id: `doc-${found.id}-back`,
                  category: "national_card_back",
                  title: isRtl ? "تصویر پشت کارت ملی" : "National ID Card (Back)",
                  fileName: "national_id_back.jpg",
                  fileSize: "1.2 MB",
                  fileType: "image/jpeg",
                  fileData: `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='380' viewBox='0 0 600 380'><rect width='600' height='380' rx='20' fill='%23059669'/><text x='300' y='190' font-size='22' fill='white' text-anchor='middle' font-family='sans-serif'>${encodeURIComponent((found.name || "متقاضی") + " - پشت کارت ملی")}</text></svg>`,
                  uploadedAt: new Date().toISOString(),
                  verified: found.adminApproved ?? false,
                },
                {
                  id: `doc-${found.id}-degree`,
                  category: "university_degree",
                  title: isRtl ? "تصویر آخرین مدرک دانشگاهی" : "Latest University Degree",
                  fileName: "degree_certificate.jpg",
                  fileSize: "2.1 MB",
                  fileType: "image/jpeg",
                  fileData: `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='380' viewBox='0 0 600 380'><rect width='600' height='380' rx='20' fill='%237c3aed'/><text x='300' y='190' font-size='22' fill='white' text-anchor='middle' font-family='sans-serif'>${encodeURIComponent((found.name || "متقاضی") + " - دانشنامه")}</text></svg>`,
                  uploadedAt: new Date().toISOString(),
                  verified: found.adminApproved ?? false,
                },
              ]),
        });
      }
    } else {
      setReviewData(null);
    }
  }, [selectedReqId, requests, isRtl]);

  const originalRequest = useMemo(() => {
    if (!selectedReqId) return undefined;
    return requests.find((r) => r.id === selectedReqId);
  }, [selectedReqId, requests]);

  const matchingUser = useMemo(() => {
    const target = originalRequest || reviewData;
    if (!target) return undefined;
    return users.find(
      (u) =>
        (target.userId && u.id === target.userId) ||
        (u.email && target.email && u.email.toLowerCase() === target.email.toLowerCase())
    );
  }, [originalRequest, reviewData, users]);

  const { changedEditKeys, prevEditValues } = useMemo(() => {
    const keys = new Set<string>();
    const prevMap: Record<string, any> = {};
    if (!originalRequest || originalRequest.requestType !== "edit_profile") {
      return { changedEditKeys: keys, prevEditValues: prevMap };
    }

    if (originalRequest.previousValues) {
      Object.assign(prevMap, originalRequest.previousValues);
    }

    const reqAny: any = originalRequest;
    const uAny: any = matchingUser || {};

    // If submission explicitly recorded changedFields, trust it directly so unrelated fields are never falsely flagged
    if (Array.isArray(originalRequest.changedFields)) {
      const canonicalChangedKey: Record<string, string> = {
        mobile: "phone",
        fatherName: "fatherNameFa",
        birthPlace: "birthPlaceFa",
        militaryDuty: "militaryStatus",
        degree: "educationDegree",
        fieldOfStudy: "educationField",
        graduationDate: "graduationYear",
        insuranceNumber: "insuranceCode",
        basicInsurance: "insuranceProvider",
        bankAccount: "bankAccountNumber",
        accountNumber: "bankAccountNumber",
      };
      originalRequest.changedFields.forEach((rawKey) => {
        const k = canonicalChangedKey[rawKey] || rawKey;
        keys.add(k);
        if (!(k in prevMap) && rawKey in prevMap) {
          prevMap[k] = prevMap[rawKey];
        }
        if (!(k in prevMap) && matchingUser) {
          if (k === "fatherNameFa") prevMap[k] = uAny.fatherNameFa ?? uAny.fatherName ?? "";
          else if (k === "birthPlaceFa") prevMap[k] = uAny.birthPlaceFa ?? uAny.birthPlace ?? "";
          else if (k === "phone") prevMap[k] = uAny.phone ?? uAny.mobile ?? "";
          else if (k === "militaryStatus") prevMap[k] = uAny.militaryStatus ?? uAny.militaryDuty ?? "";
          else if (k === "educationField") prevMap[k] = uAny.educationField ?? uAny.fieldOfStudy ?? "";
          else if (k === "graduationYear") prevMap[k] = uAny.graduationYear ?? uAny.graduationDate ?? "";
          else if (k === "insuranceCode") prevMap[k] = uAny.insuranceCode ?? uAny.insuranceNumber ?? "";
          else if (k === "bankAccountNumber") prevMap[k] = uAny.bankAccountNumber ?? uAny.bankAccount ?? "";
          else if (k in uAny) prevMap[k] = uAny[k];
        }
      });
      return { changedEditKeys: keys, prevEditValues: prevMap };
    }

    // Legacy fallback: compute diff against matchingUser when changedFields wasn't provided
    const normStr = (v: any) => (v === undefined || v === null ? "" : String(v).trim());
    const normDig = (v: any) => normStr(v).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString());
    const normMarital = (v: any) => {
      const s = normStr(v).toLowerCase();
      if (s === "متاهل" || s === "متأهل" || s === "married") return "married";
      if (s === "مجرد" || s === "single") return "single";
      return s;
    };
    const normDegree = (v: any) => normalizeDegreeKey(v);

    const checkDiff = (key: string, reqVal: any, userVal: any, mode: "str" | "digits" | "marital" | "degree" = "str") => {
      const norm = (val: any) => {
        if (mode === "digits") return normDig(val);
        if (mode === "marital") return normMarital(val);
        if (mode === "degree") return normDegree(val);
        return normStr(val);
      };
      const nReq = norm(reqVal);
      const nUser = norm(userVal);
      if (matchingUser) {
        if (nReq !== nUser && (nReq !== "" || nUser !== "")) {
          keys.add(key);
          if (!(key in prevMap)) prevMap[key] = userVal ?? "";
        }
      } else if (nReq !== "") {
        keys.add(key);
      }
    };

    checkDiff("firstNameFa", reqAny.firstNameFa, uAny.firstNameFa);
    checkDiff("lastNameFa", reqAny.lastNameFa, uAny.lastNameFa);
    checkDiff("firstName", reqAny.firstName, uAny.firstName);
    checkDiff("lastName", reqAny.lastName, uAny.lastName);
    checkDiff("fatherNameFa", reqAny.fatherNameFa || reqAny.fatherName, uAny.fatherNameFa || uAny.fatherName);
    checkDiff("fatherNameEn", reqAny.fatherNameEn, uAny.fatherNameEn);
    checkDiff("nationalId", reqAny.nationalId, uAny.nationalId, "digits");
    checkDiff("phone", reqAny.phone || reqAny.mobile, uAny.phone || uAny.mobile, "digits");
    checkDiff("birthDate", reqAny.birthDate, uAny.birthDate, "digits");
    checkDiff("birthPlaceFa", reqAny.birthPlaceFa || reqAny.birthPlace, uAny.birthPlaceFa || uAny.birthPlace);
    checkDiff("birthPlaceEn", reqAny.birthPlaceEn, uAny.birthPlaceEn);
    checkDiff("gender", reqAny.gender, uAny.gender);
    checkDiff("militaryStatus", reqAny.militaryStatus, uAny.militaryStatus || uAny.militaryDuty);
    checkDiff("maritalStatus", reqAny.maritalStatus, uAny.maritalStatus, "marital");
    if (matchingUser) {
      if (Number(reqAny.childrenCount || 0) !== Number(uAny.childrenCount || 0)) {
        keys.add("childrenCount");
        if (!("childrenCount" in prevMap)) prevMap.childrenCount = uAny.childrenCount ?? 0;
      }
    } else if (reqAny.childrenCount && Number(reqAny.childrenCount) > 0) {
      keys.add("childrenCount");
    }

    checkDiff("educationDegree", reqAny.educationDegree, uAny.educationDegree, "degree");
    checkDiff("educationField", reqAny.educationField, uAny.educationField || uAny.fieldOfStudy);
    checkDiff("university", reqAny.university, uAny.university);
    checkDiff("graduationYear", reqAny.graduationYear, uAny.graduationYear || uAny.graduationDate, "digits");
    if ((reqAny.educationRecords || []).length > 0 && JSON.stringify(reqAny.educationRecords || []) !== JSON.stringify(uAny.educationRecords || [])) {
      keys.add("educationRecords");
      prevMap.educationRecords = uAny.educationRecords || [];
    }

    checkDiff("insuranceProvider", reqAny.insuranceProvider, uAny.insuranceProvider);
    checkDiff("insuranceType", reqAny.insuranceType, uAny.insuranceType);
    checkDiff("insuranceCode", reqAny.insuranceCode, uAny.insuranceCode || uAny.insuranceNumber, "digits");
    checkDiff("insuranceValidUntil", reqAny.insuranceValidUntil, uAny.insuranceValidUntil, "digits");
    checkDiff("supplementaryProvider", reqAny.supplementaryProvider, uAny.supplementaryProvider);
    checkDiff("supplementaryPlan", reqAny.supplementaryPlan, uAny.supplementaryPlan);
    checkDiff("shebaNumber", reqAny.shebaNumber, uAny.shebaNumber, "digits");
    checkDiff("bankAccountNumber", reqAny.bankAccountNumber, uAny.bankAccountNumber || uAny.bankAccount, "digits");

    if (matchingUser) {
      if (JSON.stringify(reqAny.dependents || []) !== JSON.stringify(uAny.dependents || [])) {
        keys.add("dependents");
        prevMap.dependents = uAny.dependents || [];
      }
      const normSkills = (arr: any[]) => (arr || []).map((s: any) => `${normStr(s.name)}:${s.level ?? Math.round((s.rate ?? 80) / 20)}`).sort();
      if (JSON.stringify(normSkills(reqAny.skills)) !== JSON.stringify(normSkills(uAny.skills))) {
        keys.add("skills");
        prevMap.skills = uAny.skills || [];
      }
      if (JSON.stringify(reqAny.projects || []) !== JSON.stringify(uAny.projects || [])) {
        keys.add("projects");
        prevMap.projects = uAny.projects || [];
      }
      if (JSON.stringify(reqAny.experiences || []) !== JSON.stringify(uAny.experiences || [])) {
        keys.add("experiences");
        prevMap.experiences = uAny.experiences || [];
      }
      const reqDocIds = (reqAny.documents || []).map((d: any) => d.id || d.fileName).join(",");
      const userDocIds = (uAny.documents || []).map((d: any) => d.id || d.fileName).join(",");
      if (reqDocIds !== userDocIds) {
        keys.add("documents");
        prevMap.documents = uAny.documents || [];
      }
    } else {
      if ((reqAny.dependents || []).length > 0) keys.add("dependents");
      if ((reqAny.skills || []).length > 0) keys.add("skills");
      if ((reqAny.projects || []).length > 0) keys.add("projects");
      if ((reqAny.experiences || []).length > 0) keys.add("experiences");
      if ((reqAny.documents || []).length > 0) keys.add("documents");
    }

    return { changedEditKeys: keys, prevEditValues: prevMap };
  }, [originalRequest, matchingUser]);

  // Dynamic company detection from applicant's email
  const detectedCompany = useMemo(() => {
    return getCompanyFromEmail(reviewData?.email || "");
  }, [reviewData?.email]);

  const departmentOptions = useMemo(() => {
    return getOrganizationDepartmentOptions(isRtl);
  }, [isRtl]);

  const jobTitleOptions = useMemo(() => {
    return getOrganizationRoleOptions(reviewData?.department, isRtl);
  }, [reviewData?.department, isRtl]);

  const managerOptions = useMemo(() => {
    return getManagerialTitlesWithOccupants(detectedCompany.id, users, isRtl);
  }, [detectedCompany.id, users, isRtl]);

  // Synchronize department when email domain / company switches, without blindly overwriting valid departments
  useEffect(() => {
    if (reviewData?.department && departmentOptions.length > 0) {
      const trimmed = reviewData.department.trim();
      const matchedOpt = departmentOptions.find(
        (d) =>
          d.value.toLowerCase() === trimmed.toLowerCase() ||
          d.label.toLowerCase() === trimmed.toLowerCase()
      );
      if (matchedOpt && matchedOpt.value !== reviewData.department) {
        // Normalize to canonical ID (e.g. "Engineering" -> "engineering")
        setReviewData((prev) => (prev ? { ...prev, department: matchedOpt.value } : null));
      }
    }
  }, [departmentOptions, reviewData?.department]);

  const maritalOptions = [
    { value: "single", label: t("maritalStatusOptions.single") },
    { value: "married", label: t("maritalStatusOptions.married") },
  ];

  const workLocationOptions = [
    { value: "office", label: t("workLocationOffice") },
    { value: "factory", label: t("workLocationFactory") },
    { value: "remote", label: t("workLocationRemote") },
    { value: "hybrid", label: t("workLocationHybrid") },
  ];

  const contractTypeOptions = [
    { value: "full_time", label: t("contractFullTime") },
    { value: "part_time", label: t("contractPartTime") },
    { value: "hourly", label: t("contractHourly") },
    { value: "contractual", label: t("contractContractual") },
    { value: "internship", label: t("contractInternship") },
  ];

  const supplementaryPlanOptions = getSupplementaryPlanOptions(locale);

  const relationshipOptions = [
    { value: "spouse", label: t("relationshipSpouse") },
    { value: "child", label: t("relationshipChild") },
    { value: "parent", label: t("relationshipParent") },
    { value: "other", label: t("relationshipOther") },
  ];

  const SEGMENTS: {
    id: ReqSegmentId;
    icon: React.ComponentType<{ className?: string }>;
    titleKey: string;
    descKey: string;
    stepNumber: number;
  }[] = [
    {
      id: "personal",
      icon: UserCircle2,
      titleKey: "reqSegmentPersonal",
      descKey: "reqSegmentPersonalDesc",
      stepNumber: 1,
    },
    {
      id: "org",
      icon: Briefcase,
      titleKey: "reqSegmentOrg",
      descKey: "reqSegmentOrgDesc",
      stepNumber: 2,
    },
    {
      id: "insurance",
      icon: ShieldCheck,
      titleKey: "reqSegmentInsurance",
      descKey: "reqSegmentInsuranceDesc",
      stepNumber: 3,
    },
    {
      id: "education",
      icon: GraduationCap,
      titleKey: "reqSegmentEducation",
      descKey: "reqSegmentEducationDesc",
      stepNumber: 4,
    },
    {
      id: "skills",
      icon: Star,
      titleKey: "reqSegmentSkills",
      descKey: "reqSegmentSkillsDesc",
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

  // Document Verification Actions
  const handleToggleVerifyDocument = (docId: string) => {
    if (!reviewData) return;
    const currentDocs = reviewData.documents || [];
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
    setReviewData({
      ...reviewData,
      documents: updatedDocs,
    });
  };

  const handleVerifyAllDocuments = () => {
    if (!reviewData) return;
    const currentDocs = reviewData.documents || [];
    const updatedDocs = currentDocs.map((doc) => ({ ...doc, verified: true }));
    setReviewData({
      ...reviewData,
      documents: updatedDocs,
    });
    toast.success(isRtl ? "تمامی مدارک متقاضی با موفقیت تأیید شدند." : "All applicant documents were successfully verified.");
  };

  // Skills Management Handlers
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState(4);

  const handleAddRequestSkill = (name?: string, level?: number) => {
    if (!reviewData) return;
    const skillTitle = (name || newSkillName).trim();
    if (!skillTitle) return;
    const skillLvl = level ?? newSkillLevel;
    const exists = (reviewData.skills || []).some(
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
    setReviewData({
      ...reviewData,
      skills: [...(reviewData.skills || []), newSkill],
    });
    setNewSkillName("");
    toast.success(isRtl ? `مهارت «${skillTitle}» افزوده شد.` : `Added skill "${skillTitle}".`);
  };

  const handleRemoveRequestSkill = (skillIdOrName: string) => {
    if (!reviewData) return;
    setReviewData({
      ...reviewData,
      skills: (reviewData.skills || []).filter(
        (s) => s.id !== skillIdOrName && s.name !== skillIdOrName
      ),
    });
    toast.info(isRtl ? "مهارت حذف شد." : "Skill removed.");
  };

  const handleUpdateRequestSkillLevel = (skillIdOrName: string, level: number) => {
    if (!reviewData) return;
    setReviewData({
      ...reviewData,
      skills: (reviewData.skills || []).map((s) =>
        s.id === skillIdOrName || s.name === skillIdOrName ? { ...s, level } : s
      ),
    });
  };

  const buildEditProfilePayload = (rev: PendingRequest): PendingRequest => {
    const revAny: any = rev;
    const baseUser: any = matchingUser || {};
    const changedArr = Array.from(changedEditKeys);
    const partial: Record<string, any> = {};

    changedArr.forEach((key) => {
      if (key in revAny) {
        partial[key] = revAny[key];
      }
      if (key === "phone") partial.mobile = revAny.phone;
      if (key === "fatherNameFa") partial.fatherName = revAny.fatherNameFa;
      if (key === "birthPlaceFa") partial.birthPlace = revAny.birthPlaceFa;
      if (key === "bankAccountNumber") partial.bankAccount = revAny.bankAccountNumber;
    });

    if (changedEditKeys.has("firstNameFa") || changedEditKeys.has("lastNameFa")) {
      const fFa = (changedEditKeys.has("firstNameFa") ? revAny.firstNameFa : baseUser.firstNameFa) || "";
      const lFa = (changedEditKeys.has("lastNameFa") ? revAny.lastNameFa : baseUser.lastNameFa) || "";
      const combinedFa = `${fFa} ${lFa}`.trim();
      if (combinedFa) partial.fullNameFa = combinedFa;
    }

    if (changedEditKeys.has("firstName") || changedEditKeys.has("lastName")) {
      const fEn = (changedEditKeys.has("firstName") ? revAny.firstName : baseUser.firstName) || "";
      const lEn = (changedEditKeys.has("lastName") ? revAny.lastName : baseUser.lastName) || "";
      const combinedEn = `${fEn} ${lEn}`.trim();
      if (combinedEn) {
        partial.fullName = combinedEn;
        partial.name = combinedEn;
      }
    }

    const hasEduChange = ["educationDegree", "educationField", "university", "graduationYear", "educationRecords"].some((k) =>
      changedEditKeys.has(k)
    );
    if (hasEduChange) {
      const prevEdu: any = revAny.education || baseUser.education || {};
      partial.education = {
        ...prevEdu,
        ...(changedEditKeys.has("educationDegree") ? { degree: revAny.educationDegree || "" } : {}),
        ...(changedEditKeys.has("educationField") ? { fieldOfStudy: revAny.educationField || "" } : {}),
        ...(changedEditKeys.has("university") ? { university: revAny.university || "" } : {}),
        ...(changedEditKeys.has("graduationYear") ? { graduationDate: revAny.graduationYear || "" } : {}),
        ...(changedEditKeys.has("educationRecords") ? { records: revAny.educationRecords || [] } : {}),
      };
    }

    const hasInsChange = [
      "insuranceProvider",
      "insuranceType",
      "insuranceCode",
      "insuranceValidUntil",
      "supplementaryProvider",
      "supplementaryPlan",
      "shebaNumber",
      "bankAccountNumber",
      "dependents",
    ].some((k) => changedEditKeys.has(k));
    if (hasInsChange) {
      const prevIns: any = revAny.insurance || baseUser.insurance || {};
      partial.insurance = {
        ...prevIns,
        ...(changedEditKeys.has("insuranceType") ? { insuranceType: revAny.insuranceType || "none" } : {}),
        ...(changedEditKeys.has("insuranceProvider") ? { basicInsurance: revAny.insuranceProvider || "" } : {}),
        ...(changedEditKeys.has("insuranceCode") ? { insuranceNumber: revAny.insuranceCode || "" } : {}),
        ...(changedEditKeys.has("insuranceValidUntil") ? { validUntil: revAny.insuranceValidUntil || "" } : {}),
        ...(changedEditKeys.has("supplementaryProvider") ? { supplementaryProvider: revAny.supplementaryProvider || "" } : {}),
        ...(changedEditKeys.has("supplementaryPlan") ? { supplementaryPlan: revAny.supplementaryPlan || "none" } : {}),
        ...(changedEditKeys.has("shebaNumber") ? { shebaNumber: revAny.shebaNumber || "" } : {}),
        ...(changedEditKeys.has("bankAccountNumber") ? { bankAccount: revAny.bankAccountNumber || "" } : {}),
        ...(changedEditKeys.has("dependents") ? { dependents: revAny.dependents || [] } : {}),
      };
    }

    return {
      id: rev.id,
      userId: rev.userId,
      email: rev.email,
      name: partial.name || rev.name,
      fullName: partial.fullName || rev.fullName,
      fullNameFa: partial.fullNameFa || rev.fullNameFa,
      firstName: rev.firstName,
      lastName: rev.lastName,
      firstNameFa: rev.firstNameFa,
      lastNameFa: rev.lastNameFa,
      department: rev.department,
      jobTitle: rev.jobTitle,
      company: rev.company,
      companyId: rev.companyId,
      status: rev.status,
      requestedAt: rev.requestedAt,
      requestType: "edit_profile",
      changedFields: changedArr,
      previousValues: prevEditValues,
      ...partial,
    } as PendingRequest;
  };

  // Actions
  const handleSaveProfileChanges = async () => {
    if (!reviewData) return;
    try {
      setIsSaving(true);
      const payloadToSave =
        reviewData.requestType === "edit_profile"
          ? buildEditProfilePayload(reviewData)
          : reviewData;
      const updated = await api.admin.updateRequest(reviewData.id, payloadToSave);
      setRequests((prev) =>
        prev.map((r) => (r.id === reviewData.id ? updated : r))
      );
      const reqNameFa = reviewData.firstNameFa || reviewData.lastNameFa ? `${reviewData.firstNameFa || ''} ${reviewData.lastNameFa || ''}`.trim() : (reviewData.fullNameFa || reviewData.name || reviewData.email.split('@')[0]);
      const reqNameEn = reviewData.firstName || reviewData.lastName ? `${reviewData.firstName || ''} ${reviewData.lastName || ''}`.trim() : (reviewData.fullName || reviewData.name || reviewData.email.split('@')[0]);

      addUserNotification({
        title: isRtl ? "به‌روزرسانی پرونده متقاضی" : "Applicant Dossier Updated",
        titleFa: "به‌روزرسانی پرونده متقاضی",
        titleEn: "Applicant Dossier Updated",
        description: isRtl
          ? `اطلاعات پرونده متقاضی (${reqNameFa}) در سامانه ذخیره شد.`
          : `Dossier changes for ${reqNameEn} were saved in the system.`,
        descriptionFa: `اطلاعات پرونده متقاضی (${reqNameFa}) در سامانه ذخیره شد.`,
        descriptionEn: `Dossier changes for ${reqNameEn} were saved in the system.`,
        type: "system",
      });
      toast.success(t("profileChangesSavedSuccess"));
      if (onRefresh) await onRefresh();
    } catch {
      toast.error(t("errorSaveProfileChanges"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRequest = (requestId: string, reqName?: string) => {
    confirm({
      title: isRtl ? "حذف درخواست از صف" : "Delete Request from Queue",
      description: isRtl
        ? `آیا از حذف کامل درخواست «${reqName || requestId}» از صف و پایگاه داده اطمینان دارید؟ این عملیات غیرقابل بازگشت است.`
        : `Are you sure you want to permanently delete the request for "${reqName || requestId}" from the queue? This action cannot be undone.`,
      confirmText: isRtl ? "حذف دائمی" : "Delete Permanently",
      cancelText: isRtl ? "انصراف" : "Cancel",
      variant: "destructive",
      onConfirm: async () => {
        try {
          setActionLoadingId(requestId);
          await api.admin.deleteRequest(requestId);
          setRequests((prev) => prev.filter((r) => r.id !== requestId));
          if (selectedReqId === requestId) {
            setSelectedReqId(null);
            setReviewData(null);
          }
          if (reviewData?.id === requestId) {
            setReviewData(null);
          }
          const delName = formatPersonName(reqName || requestId, "fa");
          const delNameEn = formatPersonName(reqName || requestId, "en");
          addUserNotification({
            title: isRtl ? "حذف درخواست از صف" : "Request Deleted from Queue",
            titleFa: "حذف درخواست از صف",
            titleEn: "Request Deleted from Queue",
            description: isRtl
              ? `درخواست متقاضی (${delName}) به طور کامل توسط مدیر از صف حذف شد.`
              : `Application for ${delNameEn} was deleted from the queue by Admin.`,
            descriptionFa: `درخواست متقاضی (${delName}) به طور کامل توسط مدیر از صف حذف شد.`,
            descriptionEn: `Application for ${delNameEn} was deleted from the queue by Admin.`,
            type: "system",
            actionUrl: "/admin/requests",
          });
          toast.success(
            isRtl
              ? `درخواست «${reqName || requestId}» با موفقیت از صف حذف شد.`
              : `Request for "${reqName || requestId}" was successfully deleted from queue.`
          );
          if (onRefresh) await onRefresh();
        } catch (err: any) {
          console.error("Failed to delete request:", err);
          toast.error(
            isRtl
              ? "خطا در حذف درخواست از سرور"
              : (err?.message || "Failed to delete request")
          );
        } finally {
          setActionLoadingId(null);
        }
      },
    });
  };

  const handleApproveAdmin = async () => {
    if (!reviewData) return;
    try {
      setActionLoadingId(reviewData.id);
      if (reviewData.requestType === "form_submission") {
        await api.admin.approveManager(reviewData.id, { role: "admin" });
        setRequests((prev) =>
          prev.map((r) => (r.id === reviewData.id ? { ...r, status: "approved", formStatus: "approved" } : r))
        );
        setSelectedReqId(null);
        setReviewData(null);
        toast.success(isRtl ? "درخواست فرم با موفقیت تأیید شد." : "Form request approved.");
        if (onRefresh) await onRefresh();
        return;
      }
      const isEditProfile = reviewData.requestType === "edit_profile";
      const existingTargetUser = users?.find(
        (u) =>
          (reviewData.userId && u.id === reviewData.userId) ||
          (reviewData.email && u.email?.toLowerCase() === reviewData.email.toLowerCase())
      );

      const reqCompany = getCompanyFromEmail(reviewData.email);
      const dataToSave: PendingRequest = isEditProfile
        ? buildEditProfilePayload(reviewData)
        : {
            ...reviewData,
            company: isRtl ? reqCompany.nameFa : reqCompany.nameEn,
            companyId: reqCompany.id,
          };
      await api.admin.updateRequest(reviewData.id, dataToSave);

      if (reviewData.userId && !isEditProfile) {
        try {
          await api.admin.updateUser(reviewData.userId, dataToSave as any);
        } catch (uErr) {
          console.warn("Direct updateUser sync warning:", uErr);
        }
      }

      const res = await api.admin.approveManager(reviewData.id, {
        role: isEditProfile
          ? existingTargetUser?.role || reviewData.role || "user"
          : reviewData.role || "user",
        modulesAccess: isEditProfile
          ? existingTargetUser?.modulesAccess ?? dataToSave.modulesAccess
          : dataToSave.modulesAccess,
        requestData: dataToSave,
      });

      // Remove from active queue immediately
      setRequests((prev) => prev.filter((r) => r.id !== reviewData.id));
      setSelectedReqId(null);
      setReviewData(null);

      // Update users list immediately
      const approvedUser: User = isEditProfile
        ? ({
            ...(existingTargetUser || {}),
            ...(res?.user || dataToSave),
            id: res?.user?.id || existingTargetUser?.id || reviewData.userId || reviewData.id,
            role: res?.user?.role || existingTargetUser?.role || "user",
            status: ((res?.user?.status || existingTargetUser?.status) === "online" ? "online" : "offline") as "online" | "offline",
            accountStatus: "active" as const,
          } as User)
        : {
            ...(res?.user || {}),
            ...dataToSave,
            id: res?.user?.id || reviewData.userId || reviewData.id,
            role: reviewData.role || res?.user?.role || "user",
            status: (res?.user?.status === "online" ? "online" : "offline") as "online" | "offline",
            accountStatus: "active" as const,
            skills: (res?.user?.skills || (dataToSave.skills || []).map((s: any) => ({ name: s.name, rate: (s.rate ?? s.level ?? 4) * 20 }))) as any,
            projects: (dataToSave.projects || res?.user?.projects || []) as any,
            experiences: (dataToSave.experiences || res?.user?.experiences || []) as any,
            insuranceType: ((dataToSave.insuranceType as any) || res?.user?.insuranceType || "none") as any,
          };

      if (setUsers) {
        setUsers((prev) => {
          const targetId = approvedUser.id;
          const targetEmail = approvedUser.email?.toLowerCase();
          const existingIdx = prev.findIndex(
            (u) => (targetId && u.id === targetId) || (targetEmail && u.email?.toLowerCase() === targetEmail)
          );
          if (existingIdx !== -1) {
            const copy = [...prev];
            copy[existingIdx] = { ...copy[existingIdx], ...approvedUser };
            return copy;
          }
          return [approvedUser as any, ...prev];
        });
      }

      const appReqNameFa = reviewData.firstNameFa || reviewData.lastNameFa ? `${reviewData.firstNameFa || ''} ${reviewData.lastNameFa || ''}`.trim() : (reviewData.fullNameFa || reviewData.name || reviewData.email.split('@')[0]);
      const appReqNameEn = reviewData.firstName || reviewData.lastName ? `${reviewData.firstName || ''} ${reviewData.lastName || ''}`.trim() : (reviewData.fullName || reviewData.name || reviewData.email.split('@')[0]);

      addUserNotification({
        title: isEditProfile
          ? (isRtl ? "تأیید و اعمال تغییرات پروفایل" : "Profile Edit Approved & Applied")
          : (isRtl ? "تأیید و فعال‌سازی حساب توسط مدیر" : "Account Approved & Activated by Admin"),
        titleFa: isEditProfile ? "تأیید و اعمال تغییرات پروفایل" : "تأیید و فعال‌سازی حساب توسط مدیر",
        titleEn: isEditProfile ? "Profile Edit Approved & Applied" : "Account Approved & Activated by Admin",
        description: isEditProfile
          ? (isRtl
              ? `تغییرات پروفایل ${appReqNameFa} توسط ${operatorNameFa} (${operatorRoleLabelFa}) تأیید و در پرونده پرسنلی اعمال شد.`
              : `Profile changes for ${appReqNameEn} were approved by ${operatorNameEn} (${operatorRoleLabelEn}) and applied.`)
          : (isRtl
              ? `حساب کاربری متقاضی (${appReqNameFa}) با موفقیت توسط ${operatorNameFa} (${operatorRoleLabelFa}) تأیید شد و از صف خارج گردید.`
              : `Application for ${appReqNameEn} was approved by ${operatorNameEn} (${operatorRoleLabelEn}) and removed from active queue.`),
        descriptionFa: isEditProfile
          ? `تغییرات پروفایل ${appReqNameFa} توسط ${operatorNameFa} (${operatorRoleLabelFa}) تأیید و در پرونده پرسنلی اعمال شد.`
          : `حساب کاربری متقاضی (${appReqNameFa}) با موفقیت توسط ${operatorNameFa} (${operatorRoleLabelFa}) تأیید شد و از صف خارج گردید.`,
        descriptionEn: isEditProfile
          ? `Profile changes for ${appReqNameEn} were approved by ${operatorNameEn} (${operatorRoleLabelEn}) and applied.`
          : `Application for ${appReqNameEn} was approved by ${operatorNameEn} (${operatorRoleLabelEn}) and removed from active queue.`,
        type: "system",
        operatorName,
        operatorRole: operatorRoleLabel,
      });
      toast.success(
        isEditProfile
          ? (isRtl
              ? `تغییرات پروفایل ${appReqNameFa || reviewData.email} تأیید و اعمال شد.`
              : `Profile changes for ${appReqNameEn || reviewData.email} approved and applied.`)
          : t("adminApproveSuccess", { email: reviewData.email })
      );
      if (onRefresh) await onRefresh();
    } catch {
      toast.error(t("errorApproveManager"));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!reviewData) return;
    try {
      setIsRejecting(true);
      await api.admin.rejectRequest(
        reviewData.id,
        rejectReason
      );

      // Remove from active queue immediately
      setRequests((prev) => prev.filter((r) => r.id !== reviewData.id));
      setSelectedReqId(null);
      setReviewData(null);

      const rejReqNameFa = reviewData.firstNameFa || reviewData.lastNameFa ? `${reviewData.firstNameFa || ''} ${reviewData.lastNameFa || ''}`.trim() : (reviewData.fullNameFa || reviewData.name || reviewData.email.split('@')[0]);
      const rejReqNameEn = reviewData.firstName || reviewData.lastName ? `${reviewData.firstName || ''} ${reviewData.lastName || ''}`.trim() : (reviewData.fullName || reviewData.name || reviewData.email.split('@')[0]);

      addUserNotification({
        title: isRtl ? "عدم تایید درخواست متقاضی" : "Application Rejected",
        titleFa: "عدم تایید درخواست متقاضی",
        titleEn: "Application Rejected",
        description: isRtl
          ? `درخواست متقاضی (${rejReqNameFa}) توسط ${operatorNameFa} (${operatorRoleLabelFa}) رد و از صف خارج گردید. دلیل: ${rejectReason}`
          : `Application for ${rejReqNameEn} was rejected by ${operatorNameEn} (${operatorRoleLabelEn}). Reason: ${rejectReason}`,
        descriptionFa: `درخواست متقاضی (${rejReqNameFa}) توسط ${operatorNameFa} (${operatorRoleLabelFa}) رد و از صف خارج گردید. دلیل: ${rejectReason}`,
        descriptionEn: `Application for ${rejReqNameEn} was rejected by ${operatorNameEn} (${operatorRoleLabelEn}). Reason: ${rejectReason}`,
        type: "system",
        operatorName,
        operatorRole: operatorRoleLabel,
      });
      toast.info(t("rejectSuccess", { email: reviewData.email }));
      setRejectModalOpen(false);
      setRejectReason("");
      if (onRefresh) await onRefresh();
    } catch {
      toast.error(t("errorRejectRequest"));
    } finally {
      setIsRejecting(false);
    }
  };

  const handleResendCredentials = async () => {
    if (!reviewData) return;
    try {
      setActionLoadingId(reviewData.id);
      const res = await api.admin.resendCredentials(reviewData.id);
      const resendNameFa = formatPersonName(reviewData.fullNameFa || reviewData.name || reviewData.email, "fa");
      const resendNameEn = formatPersonName(reviewData.fullName || reviewData.name || reviewData.email, "en");
      addUserNotification({
        title: isRtl ? "ارسال مجدد مشخصات ورود" : "Credentials Resent",
        titleFa: "ارسال مجدد مشخصات ورود",
        titleEn: "Credentials Resent",
        description: isRtl
          ? `مشخصات ورود و رمز عبور موقت متقاضی (${resendNameFa}) توسط ${operatorNameFa} (${operatorRoleLabelFa}) مجدداً ارسال گردید.`
          : `Temporary login credentials for ${resendNameEn} were resent by ${operatorNameEn} (${operatorRoleLabelEn}).`,
        descriptionFa: `مشخصات ورود و رمز عبور موقت متقاضی (${resendNameFa}) توسط ${operatorNameFa} (${operatorRoleLabelFa}) مجدداً ارسال گردید.`,
        descriptionEn: `Temporary login credentials for ${resendNameEn} were resent by ${operatorNameEn} (${operatorRoleLabelEn}).`,
        type: "system",
        operatorName,
        operatorRole: operatorRoleLabel,
        actionUrl: "/admin/requests",
      });
      toast.success(
        t("resendSuccess", {
          email: reviewData.email,
          password: res.tempPassword || "",
        })
      );
      if (onRefresh) await onRefresh();
    } catch {
      toast.error(t("errorResendCredentials"));
    } finally {
      setActionLoadingId(null);
    }
  };

  // Dependents Helpers
  const handleAddDependent = () => {
    if (!reviewData) return;
    const newDep = {
      id: `dep-${Date.now()}`,
      fullName: "",
      relationship: "child",
      nationalId: "",
    };
    setReviewData({
      ...reviewData,
      dependents: [...(reviewData.dependents || []), newDep],
    });
  };

  const handleRemoveDependent = (depId: string) => {
    if (!reviewData) return;
    setReviewData({
      ...reviewData,
      dependents: (reviewData.dependents || []).filter((d) => d.id !== depId),
    });
  };

  const handleUpdateDependent = (
    depId: string,
    field: "fullName" | "relationship" | "nationalId",
    value: string
  ) => {
    if (!reviewData) return;
    setReviewData({
      ...reviewData,
      dependents: (reviewData.dependents || []).map((d) =>
        d.id === depId ? { ...d, [field]: value } : d
      ),
    });
  };

  const resolvedServiceOrDeptLabel = (dept?: string) => {
    if (!dept) return "";
    if (t.has(`departments.${dept}`)) return t(`departments.${dept}`);
    const resolved = resolveOrganizationDepartment(dept);
    if (resolved) return isRtl ? resolved.nameFa : resolved.nameEn;
    return dept;
  };

  const renderEditProfileDiffForm = () => {
    if (!reviewData) return null;
    const isFieldReadOnly = reviewData.status === "rejected";
    const rAny: any = reviewData;

    const formatPrevVal = (key: string, raw: any): string => {
      if (raw === undefined || raw === null || String(raw).trim() === "") {
        return isRtl ? "ثبت نشده" : "Not set";
      }
      if (key === "maritalStatus") {
        const s = String(raw).toLowerCase();
        if (s === "married" || s === "متاهل" || s === "متأهل") return isRtl ? "متأهل" : "Married";
        return isRtl ? "مجرد" : "Single";
      }
      if (key === "gender") {
        if (raw === "male") return isRtl ? "مرد" : "Male";
        if (raw === "female") return isRtl ? "زن" : "Female";
        return isRtl ? "سایر" : "Other";
      }
      if (key === "militaryStatus") {
        return getLocalizedMilitaryStatusLabel(String(raw), isRtl);
      }
      if (key === "educationDegree") {
        const s = String(raw).toLowerCase();
        const norm = s === "bachelors" ? "bachelor" : s === "masters" ? "master" : s;
        return resolveDegreeLabel(norm, locale);
      }
      if (key === "educationField") {
        return resolveStudyFieldLabel(String(raw), locale);
      }
      if (key === "university") {
        return resolveUniversityLabel(String(raw), locale);
      }
      if (key === "insuranceType") {
        const s = String(raw).toLowerCase();
        if (s === "complementary") return isRtl ? "بیمه تکمیلی" : "Complementary";
        if (s === "social") return isRtl ? "تأمین اجتماعی" : "Social Security";
        if (s === "none") return isRtl ? "ندارد" : "None";
      }
      if (key === "supplementaryPlan") {
        const foundPlan = supplementaryPlanOptions.find((p) => p.value === raw);
        if (foundPlan) return foundPlan.label;
      }
      if (key === "bankName") {
        return resolveBankNameLabel(String(raw), locale);
      }
      return String(raw);
    };

    type DiffFieldDef = {
      key: string;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      renderInput: () => React.ReactNode;
    };

    const resolveOptionForCombobox = <T extends { key: string; labelFa: string; labelEn: string }>(
      rawVal: string | undefined,
      defs: T[],
      aliases?: Record<string, string>
    ): string => {
      const clean = (rawVal || "").trim();
      if (!clean) return "";
      const lower = clean.toLowerCase();
      const norm = aliases?.[lower] || lower;
      const matched = defs.find(
        (d) =>
          d.key.toLowerCase() === norm ||
          d.labelFa === clean ||
          d.labelEn.toLowerCase() === lower
      );
      if (matched) return isRtl ? matched.labelFa : matched.key;
      return clean;
    };

    const withCustomOption = (opts: { value: string; label: string }[], curVal?: string) => {
      const clean = (curVal || "").trim();
      if (!clean) return opts;
      const exists = opts.some(
        (o) => o.value === clean || o.label.toLowerCase() === clean.toLowerCase()
      );
      return exists ? opts : [{ value: clean, label: clean }, ...opts];
    };

    const eduFieldOpts = getStudyFieldOptions(locale).filter((o) => o.value !== "__manual__");
    const curEduField = resolveOptionForCombobox(reviewData.educationField, STUDY_FIELD_DEFINITIONS);
    const mergedEduFieldOpts = withCustomOption(eduFieldOpts, curEduField);

    const uniOpts = getUniversityOptions(locale).filter((o) => o.value !== "__manual__");
    const curUni = resolveOptionForCombobox(reviewData.university, UNIVERSITY_DEFINITIONS);
    const mergedUniOpts = withCustomOption(uniOpts, curUni);

    const degreeOpts = getDegreeOptions(locale);
    const normalizedEduDegree = resolveOptionForCombobox(
      reviewData.educationDegree,
      DEGREE_DEFINITIONS,
      { bachelors: "bachelor", masters: "master", phd: "doctorate" }
    );
    const mergedDegreeOpts = withCustomOption(degreeOpts, normalizedEduDegree);

    const genderOpts = [
      { value: "male", label: isRtl ? "مرد" : "Male" },
      { value: "female", label: isRtl ? "زن" : "Female" },
      { value: "other", label: isRtl ? "سایر" : "Other" },
    ];
    const curGenderVal = rAny.gender || "";
    const mergedGenderOpts = withCustomOption(genderOpts, curGenderVal);

    const militaryBaseOpts = toComboboxOptions(ESP_MILITARY_STATUSES, isRtl);
    const curMilitaryVal = normalizeMilitaryStatusValue(rAny.militaryStatus || "");
    const mergedMilitaryOpts = withCustomOption(militaryBaseOpts, curMilitaryVal);

    const curMaritalVal = reviewData.maritalStatus || "";
    const mergedMaritalOpts = withCustomOption(maritalOptions, curMaritalVal);

    const insTypeBaseOpts = [
      { value: "social", label: isRtl ? "بیمه تأمین اجتماعی (پایه)" : "Social Security (Basic)" },
      { value: "complementary", label: isRtl ? "بیمه پایه + تکمیلی" : "Basic + Supplementary" },
      { value: "none", label: isRtl ? "بدون بیمه" : "None" },
    ];
    const curInsTypeVal = (reviewData.insuranceType as string) || "";
    const mergedInsTypeOpts = withCustomOption(insTypeBaseOpts, curInsTypeVal);

    const curSuppPlanVal = (reviewData.supplementaryPlan as string) || "";
    const mergedSuppPlanOpts = withCustomOption(supplementaryPlanOptions, curSuppPlanVal);

    const allFieldDefs: DiffFieldDef[] = [
      {
        key: "firstNameFa",
        label: isRtl ? "نام (فارسی)" : "First Name (Persian)",
        icon: UserIcon,
        renderInput: () => (
          <Input
            dir="rtl"
            value={reviewData.firstNameFa || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => {
              const val = sanitizePersian(e.target.value);
              setReviewData({
                ...reviewData,
                firstNameFa: val,
                fullNameFa: `${val} ${reviewData.lastNameFa || ""}`.trim(),
              });
            }}
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "lastNameFa",
        label: isRtl ? "نام خانوادگی (فارسی)" : "Last Name (Persian)",
        icon: UserIcon,
        renderInput: () => (
          <Input
            dir="rtl"
            value={reviewData.lastNameFa || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => {
              const val = sanitizePersian(e.target.value);
              setReviewData({
                ...reviewData,
                lastNameFa: val,
                fullNameFa: `${reviewData.firstNameFa || ""} ${val}`.trim(),
              });
            }}
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "firstName",
        label: isRtl ? "نام (انگلیسی)" : "First Name (English)",
        icon: UserIcon,
        renderInput: () => (
          <Input
            dir="ltr"
            value={reviewData.firstName || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => {
              const val = sanitizeEnglish(e.target.value);
              setReviewData({
                ...reviewData,
                firstName: val,
                fullName: `${val} ${reviewData.lastName || ""}`.trim(),
              });
            }}
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "lastName",
        label: isRtl ? "نام خانوادگی (انگلیسی)" : "Last Name (English)",
        icon: UserIcon,
        renderInput: () => (
          <Input
            dir="ltr"
            value={reviewData.lastName || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => {
              const val = sanitizeEnglish(e.target.value);
              setReviewData({
                ...reviewData,
                lastName: val,
                fullName: `${reviewData.firstName || ""} ${val}`.trim(),
              });
            }}
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "fatherNameFa",
        label: isRtl ? "نام پدر (فارسی)" : "Father's Name (Persian)",
        icon: UserIcon,
        renderInput: () => (
          <Input
            dir="rtl"
            value={rAny.fatherNameFa || rAny.fatherName || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => {
              const val = sanitizePersian(e.target.value);
              setReviewData({ ...reviewData, fatherNameFa: val, fatherName: val } as any);
            }}
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "fatherNameEn",
        label: isRtl ? "نام پدر (انگلیسی)" : "Father's Name (English)",
        icon: UserIcon,
        renderInput: () => (
          <Input
            dir="ltr"
            value={rAny.fatherNameEn || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => {
              const val = sanitizeEnglish(e.target.value);
              setReviewData({ ...reviewData, fatherNameEn: val } as any);
            }}
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "nationalId",
        label: isRtl ? "کد ملی" : "National ID",
        icon: Fingerprint,
        renderInput: () => (
          <Input
            format="national_code"
            dir="ltr"
            maxLength={10}
            value={reviewData.nationalId || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => {
              const val = normalizeDigits(e.target.value).replace(/\D/g, "").slice(0, 10);
              setReviewData({ ...reviewData, nationalId: val });
            }}
            className="h-9 text-sm rounded-xl bg-background font-mono"
          />
        ),
      },
      {
        key: "phone",
        label: isRtl ? "شماره موبایل" : "Mobile Number",
        icon: Phone,
        renderInput: () => (
          <Input
            format="mobile_ir"
            dir="ltr"
            value={reviewData.phone || rAny.mobile || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, phone: normalizeDigits(e.target.value) })}
            className="h-9 text-sm rounded-xl bg-background font-mono"
          />
        ),
      },
      {
        key: "birthDate",
        label: isRtl ? "تاریخ تولد" : "Birth Date",
        icon: Calendar,
        renderInput: () => (
          <Input
            dir="ltr"
            value={reviewData.birthDate || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, birthDate: toAsciiDigits(e.target.value) })}
            className="h-9 text-sm rounded-xl bg-background font-mono"
          />
        ),
      },
      {
        key: "birthPlaceFa",
        label: isRtl ? "محل تولد (فارسی)" : "Birth Place (Persian)",
        icon: MapPin,
        renderInput: () => (
          <Input
            dir="rtl"
            value={rAny.birthPlaceFa || rAny.birthPlace || ""}
            disabled={isFieldReadOnly}
            onChange={(e) =>
              setReviewData({ ...reviewData, birthPlaceFa: e.target.value, birthPlace: e.target.value } as any)
            }
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "birthPlaceEn",
        label: isRtl ? "محل تولد (انگلیسی)" : "Birth Place (English)",
        icon: MapPin,
        renderInput: () => (
          <Input
            dir="ltr"
            value={rAny.birthPlaceEn || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, birthPlaceEn: e.target.value } as any)}
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "gender",
        label: isRtl ? "جنسیت" : "Gender",
        icon: UserCircle2,
        renderInput: () => (
          <Combobox
            options={mergedGenderOpts}
            value={curGenderVal}
            onChange={(val) => setReviewData({ ...reviewData, gender: val } as any)}
            disabled={isFieldReadOnly}
          />
        ),
      },
      {
        key: "militaryStatus",
        label: isRtl ? "وضعیت نظام وظیفه" : "Military Status",
        icon: ShieldCheck,
        renderInput: () => (
          <Combobox
            options={mergedMilitaryOpts}
            value={curMilitaryVal}
            onChange={(val) => setReviewData({ ...reviewData, militaryStatus: val } as any)}
            disabled={isFieldReadOnly}
          />
        ),
      },
      {
        key: "maritalStatus",
        label: isRtl ? "وضعیت تأهل" : "Marital Status",
        icon: Heart,
        renderInput: () => (
          <Combobox
            options={mergedMaritalOpts}
            value={curMaritalVal}
            onChange={(val) =>
              setReviewData({
                ...reviewData,
                maritalStatus: val,
                childrenCount: val === "single" ? 0 : reviewData.childrenCount,
              })
            }
            disabled={isFieldReadOnly}
          />
        ),
      },
      {
        key: "childrenCount",
        label: isRtl ? "تعداد فرزندان" : "Children Count",
        icon: Users,
        renderInput: () => (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8 rounded-lg"
              disabled={isFieldReadOnly || (reviewData.childrenCount || 0) <= 0}
              onClick={() =>
                setReviewData((prev) =>
                  prev ? { ...prev, childrenCount: Math.max(0, (prev.childrenCount || 0) - 1) } : null
                )
              }
            >
              <Minus className="size-3.5" />
            </Button>
            <span className="min-w-8 text-center font-bold text-sm fa-num">
              {reviewData.childrenCount || 0}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8 rounded-lg"
              disabled={isFieldReadOnly || (reviewData.childrenCount || 0) >= 20}
              onClick={() =>
                setReviewData((prev) =>
                  prev ? { ...prev, childrenCount: (prev.childrenCount || 0) + 1 } : null
                )
              }
            >
              <Plus className="size-3.5" />
            </Button>
          </div>
        ),
      },
      {
        key: "educationDegree",
        label: isRtl ? "مقطع تحصیلی" : "Education Degree",
        icon: GraduationCap,
        renderInput: () => (
          <Combobox
            options={mergedDegreeOpts}
            value={normalizedEduDegree}
            onChange={(val) => setReviewData({ ...reviewData, educationDegree: val })}
            disabled={isFieldReadOnly}
          />
        ),
      },
      {
        key: "educationField",
        label: isRtl ? "رشته تحصیلی" : "Field of Study",
        icon: GraduationCap,
        renderInput: () => (
          <Combobox
            options={mergedEduFieldOpts}
            value={curEduField}
            onChange={(val) => setReviewData({ ...reviewData, educationField: val })}
            showSearch={true}
            disabled={isFieldReadOnly}
          />
        ),
      },
      {
        key: "university",
        label: isRtl ? "دانشگاه" : "University",
        icon: Building2,
        renderInput: () => (
          <Combobox
            options={mergedUniOpts}
            value={curUni}
            onChange={(val) => setReviewData({ ...reviewData, university: val })}
            showSearch={true}
            disabled={isFieldReadOnly}
          />
        ),
      },
      {
        key: "graduationYear",
        label: isRtl ? "سال فارغ‌التحصیلی" : "Graduation Year",
        icon: Calendar,
        renderInput: () => (
          <Input
            dir="ltr"
            value={reviewData.graduationYear || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, graduationYear: toAsciiDigits(e.target.value) })}
            className="h-9 text-sm rounded-xl bg-background font-mono"
          />
        ),
      },
      {
        key: "insuranceType",
        label: isRtl ? "نوع بیمه" : "Insurance Type",
        icon: ShieldCheck,
        renderInput: () => (
          <Combobox
            options={mergedInsTypeOpts}
            value={curInsTypeVal}
            onChange={(val) => setReviewData({ ...reviewData, insuranceType: val as any })}
            disabled={isFieldReadOnly}
          />
        ),
      },
      {
        key: "insuranceProvider",
        label: isRtl ? "شرکت بیمه پایه" : "Insurance Provider",
        icon: ShieldCheck,
        renderInput: () => (
          <Input
            value={reviewData.insuranceProvider || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, insuranceProvider: e.target.value })}
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "insuranceCode",
        label: isRtl ? "کد بیمه" : "Insurance Code",
        icon: ShieldCheck,
        renderInput: () => (
          <Input
            dir="ltr"
            value={reviewData.insuranceCode || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, insuranceCode: normalizeDigits(e.target.value) })}
            className="h-9 text-sm rounded-xl bg-background font-mono"
          />
        ),
      },
      {
        key: "insuranceValidUntil",
        label: isRtl ? "تاریخ اعتبار بیمه" : "Insurance Valid Until",
        icon: Calendar,
        renderInput: () => (
          <Input
            dir="ltr"
            value={reviewData.insuranceValidUntil || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, insuranceValidUntil: toAsciiDigits(e.target.value) })}
            className="h-9 text-sm rounded-xl bg-background font-mono"
          />
        ),
      },
      {
        key: "supplementaryProvider",
        label: isRtl ? "شرکت بیمه تکمیلی" : "Supplementary Insurance Provider",
        icon: ShieldCheck,
        renderInput: () => (
          <Input
            value={reviewData.supplementaryProvider || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, supplementaryProvider: e.target.value })}
            className="h-9 text-sm rounded-xl bg-background"
          />
        ),
      },
      {
        key: "supplementaryPlan",
        label: isRtl ? "طرح بیمه تکمیلی" : "Supplementary Plan",
        icon: ShieldCheck,
        renderInput: () => (
          <Combobox
            options={mergedSuppPlanOpts}
            value={curSuppPlanVal}
            onChange={(val) => setReviewData({ ...reviewData, supplementaryPlan: val as any })}
            disabled={isFieldReadOnly}
          />
        ),
      },
      {
        key: "shebaNumber",
        label: isRtl ? "شماره شبا" : "Sheba (IBAN)",
        icon: CreditCard,
        renderInput: () => (
          <Input
            format="iban"
            dir="ltr"
            value={reviewData.shebaNumber || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, shebaNumber: normalizeDigits(e.target.value) })}
            className="h-9 text-sm rounded-xl bg-background font-mono"
          />
        ),
      },
      {
        key: "bankAccountNumber",
        label: isRtl ? "شماره حساب بانکی" : "Bank Account Number",
        icon: CreditCard,
        renderInput: () => (
          <Input
            format="bank_account"
            dir="ltr"
            inputMode="numeric"
            value={rAny.bankAccountNumber || ""}
            disabled={isFieldReadOnly}
            onChange={(e) => setReviewData({ ...reviewData, bankAccountNumber: normalizeDigits(e.target.value) } as any)}
            className="h-9 text-sm rounded-xl bg-background font-mono"
          />
        ),
      },
      {
        key: "bankName",
        label: isRtl ? "نام بانک" : "Bank Name",
        icon: Building2,
        renderInput: () => {
          const curBankVal = rAny.bankName || "";
          const bankOpts = withCustomOption(getBankNameOptions(locale), curBankVal);
          return (
            <Combobox
              options={bankOpts}
              value={curBankVal}
              onChange={(val) => setReviewData({ ...reviewData, bankName: val } as any)}
              disabled={isFieldReadOnly}
            />
          );
        },
      },
    ];

    const visibleScalarFields = allFieldDefs.filter((f) => changedEditKeys.has(f.key));
    const hasEducationRecordsChange = changedEditKeys.has("educationRecords");
    const hasInsuranceHistoryChange = changedEditKeys.has("insuranceHistory");
    const hasDependentsChange = changedEditKeys.has("dependents");
    const hasSkillsChange = changedEditKeys.has("skills");
    const hasProjectsChange = changedEditKeys.has("projects");
    const hasExperiencesChange = changedEditKeys.has("experiences");
    const hasDocumentsChange = changedEditKeys.has("documents");

    const totalChanges =
      visibleScalarFields.length +
      (hasEducationRecordsChange ? 1 : 0) +
      (hasInsuranceHistoryChange ? 1 : 0) +
      (hasDependentsChange ? 1 : 0) +
      (hasSkillsChange ? 1 : 0) +
      (hasProjectsChange ? 1 : 0) +
      (hasExperiencesChange ? 1 : 0) +
      (hasDocumentsChange ? 1 : 0);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <UserCog className="size-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-foreground">
                {isRtl ? "فیلدهای تغییر یافته توسط کاربر برای تأیید" : "Changed Fields Submitted for Approval"}
              </h4>
              <p className="text-[11px] text-muted-foreground">
                {isRtl
                  ? "فقط مواردی که کاربر ویرایش کرده است نمایش داده می‌شوند."
                  : "Only fields modified by the user are displayed below."}
              </p>
            </div>
          </div>
          <span className={cn("text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20", isRtl && "fa-num")}>
            {isRtl ? `${totalChanges} مورد تغییر یافته` : `${totalChanges} changed`}
          </span>
        </div>

        {totalChanges === 0 ? (
          <div className="rounded-[24px] border border-border/50 bg-background/80 p-6 text-center space-y-1.5">
            <Info className="size-6 text-muted-foreground/60 mx-auto" />
            <p className="text-xs font-semibold text-foreground">
              {isRtl ? "تغییری نسبت به اطلاعات فعلی کاربر یافت نشد." : "No differences detected compared to current user profile."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleScalarFields.length > 0 && (
              <div className="segmented-list border border-border/40 rounded-[24px] overflow-hidden">
                {visibleScalarFields.map((field) => {
                  const FieldIcon = field.icon;
                  const prevRaw = prevEditValues[field.key];
                  return (
                    <div
                      key={field.key}
                      className="segmented-item no-hover-bg px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 sm:w-5/12 min-w-0">
                        <FieldIcon className="size-4 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-medium text-foreground truncate">
                            {field.label}
                          </div>
                          {(field.key in prevEditValues || matchingUser) && (
                            <div className="text-[11px] text-muted-foreground truncate mt-0.5 flex items-center gap-1">
                              <span>{isRtl ? "قبلی:" : "Prev:"}</span>
                              <span className="line-through opacity-75">{formatPrevVal(field.key, prevRaw)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="sm:w-7/12 w-full">
                        {field.renderInput()}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {hasEducationRecordsChange && (
              <div className="rounded-[24px] border border-border/50 bg-background/80 p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="size-4 text-primary" />
                    <span>
                      {isRtl
                        ? `سوابق تحصیلی (${(rAny.educationRecords || []).length})`
                        : `Education Records (${(rAny.educationRecords || []).length})`}
                    </span>
                  </div>
                  {Array.isArray(prevEditValues.educationRecords) && (
                    <span className="text-[11px] font-normal text-muted-foreground fa-num">
                      {isRtl
                        ? `قبلی: ${prevEditValues.educationRecords.length} مورد`
                        : `Prev: ${prevEditValues.educationRecords.length}`}
                    </span>
                  )}
                </div>
                {(rAny.educationRecords || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    {isRtl ? "تمامی سوابق تحصیلی حذف شده‌اند." : "All education records removed."}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(rAny.educationRecords || []).map((rec: any, idx: number) => (
                      <div key={rec.id || idx} className="text-xs p-2.5 rounded-xl bg-muted/40 border border-border/40 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground">
                            {resolveDegreeLabel(rec.degree === "bachelors" ? "bachelor" : rec.degree === "masters" ? "master" : rec.degree, locale)} — {resolveStudyFieldLabel(rec.fieldOfStudy, locale)}
                          </div>
                          {rec.university && (
                            <div className="text-[11px] text-muted-foreground">
                              {resolveUniversityLabel(rec.university, locale)}
                            </div>
                          )}
                        </div>
                        {rec.graduationDate && (
                          <span className="text-[11px] text-muted-foreground font-mono shrink-0">{rec.graduationDate}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {hasSkillsChange && (
              <div className="rounded-[24px] border border-border/50 bg-background/80 p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <Star className="size-4 text-amber-500" />
                    <span>
                      {isRtl
                        ? `مهارت‌های جدید (${(reviewData.skills || []).length})`
                        : `Updated Skills (${(reviewData.skills || []).length})`}
                    </span>
                  </div>
                  {Array.isArray(prevEditValues.skills) && (
                    <span className="text-[11px] font-normal text-muted-foreground fa-num">
                      {isRtl
                        ? `قبلی: ${prevEditValues.skills.length} مهارت`
                        : `Prev: ${prevEditValues.skills.length}`}
                    </span>
                  )}
                </div>
                {(reviewData.skills || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    {isRtl ? "لیست مهارت‌ها خالی شده است." : "Skills list cleared."}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {(reviewData.skills || []).map((sk: any, idx: number) => (
                      <span
                        key={sk.id || idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20"
                      >
                        <span>{sk.name}</span>
                        <span className="text-[10px] opacity-75 fa-num">
                          ({sk.level ?? Math.max(1, Math.round((sk.rate ?? 80) / 20))}/5)
                        </span>
                        {Array.isArray(sk.tags) && sk.tags.length > 0 && (
                          <span className="text-[10px] opacity-70">[{sk.tags.join(", ")}]</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {hasInsuranceHistoryChange && (
              <div className="rounded-[24px] border border-border/50 bg-background/80 p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="size-4 text-primary" />
                    <span>
                      {isRtl
                        ? `سوابق بیمه (${(rAny.insuranceHistory || []).length} سال)`
                        : `Updated Insurance History (${(rAny.insuranceHistory || []).length})`}
                    </span>
                  </div>
                  {Array.isArray(prevEditValues.insuranceHistory) && (
                    <span className="text-[11px] font-normal text-muted-foreground fa-num">
                      {isRtl
                        ? `قبلی: ${prevEditValues.insuranceHistory.length} سال`
                        : `Prev: ${prevEditValues.insuranceHistory.length}`}
                    </span>
                  )}
                </div>
                {(rAny.insuranceHistory || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    {isRtl ? "لیست سوابق بیمه خالی شده است." : "Insurance history cleared."}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {(rAny.insuranceHistory || []).map((rec: InsuranceHistoryRecord, idx: number) => (
                      <Badge
                        key={rec.id || rec.year || idx}
                        variant="secondary"
                        className="fa-num text-xs px-2.5 py-1 rounded-xl bg-primary/10 text-primary border border-primary/20"
                      >
                        {isRtl ? `سال ${rec.year}` : rec.year}
                        {rec.months ? (isRtl ? ` (${rec.months} ماه)` : ` (${rec.months}m)`) : ""}
                        {rec.note ? ` · ${rec.note}` : ""}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            {hasDependentsChange && (
              <div className="rounded-[24px] border border-border/50 bg-background/80 p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <Users className="size-4 text-primary" />
                    <span>
                      {isRtl
                        ? `افراد تحت تکفل (${(reviewData.dependents || []).length})`
                        : `Updated Dependents (${(reviewData.dependents || []).length})`}
                    </span>
                  </div>
                  {Array.isArray(prevEditValues.dependents) && (
                    <span className="text-[11px] font-normal text-muted-foreground fa-num">
                      {isRtl
                        ? `قبلی: ${prevEditValues.dependents.length} نفر`
                        : `Prev: ${prevEditValues.dependents.length}`}
                    </span>
                  )}
                </div>
                {(reviewData.dependents || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    {isRtl ? "لیست افراد تحت تکفل خالی شده است." : "Dependents list cleared."}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(reviewData.dependents || []).map((dep: any, idx: number) => {
                      const relLabel =
                        relationshipOptions.find((r) => r.value === dep.relationship)?.label ||
                        dep.relationship ||
                        "";
                      return (
                        <div key={dep.id || idx} className="text-xs p-2.5 rounded-xl bg-muted/40 border border-border/40 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-foreground">{dep.fullName}</span>
                            {relLabel && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                {relLabel}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground font-mono text-[11px]">
                            {dep.birthDate && <span>{dep.birthDate}</span>}
                            <span>{dep.nationalId}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {hasProjectsChange && (
              <div className="rounded-[24px] border border-border/50 bg-background/80 p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <FolderGit2 className="size-4 text-primary" />
                    <span>{isRtl ? `پروژه‌ها (${(reviewData.projects || []).length})` : `Projects (${(reviewData.projects || []).length})`}</span>
                  </div>
                  {Array.isArray(prevEditValues.projects) && (
                    <span className="text-[11px] font-normal text-muted-foreground fa-num">
                      {isRtl
                        ? `قبلی: ${prevEditValues.projects.length} مورد`
                        : `Prev: ${prevEditValues.projects.length}`}
                    </span>
                  )}
                </div>
                {(reviewData.projects || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    {isRtl ? "لیست پروژه‌ها خالی شده است." : "Projects list cleared."}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(reviewData.projects || []).map((proj: any, idx: number) => (
                      <div key={proj.id || idx} className="text-xs p-2.5 rounded-xl bg-muted/40 border border-border/40 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">{proj.title || proj.name}</span>
                          {proj.type && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                              {proj.type === "esp" ? "ESP" : (isRtl ? "شخصی" : "Personal")}
                            </span>
                          )}
                        </div>
                        {(proj.role || proj.startDate || proj.endDate) && (
                          <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                            {proj.role && <span>{proj.role}</span>}
                            {(proj.startDate || proj.endDate) && (
                              <span dir="ltr" className="font-mono">
                                {proj.startDate || "?"} — {proj.endDate || (isRtl ? "اکنون" : "Present")}
                              </span>
                            )}
                          </div>
                        )}
                        {proj.description && (
                          <p className="text-[11px] text-muted-foreground line-clamp-2">{proj.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {hasExperiencesChange && (
              <div className="rounded-[24px] border border-border/50 bg-background/80 p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <Briefcase className="size-4 text-primary" />
                    <span>{isRtl ? `سوابق کاری (${(reviewData.experiences || []).length})` : `Experiences (${(reviewData.experiences || []).length})`}</span>
                  </div>
                  {Array.isArray(prevEditValues.experiences) && (
                    <span className="text-[11px] font-normal text-muted-foreground fa-num">
                      {isRtl
                        ? `قبلی: ${prevEditValues.experiences.length} مورد`
                        : `Prev: ${prevEditValues.experiences.length}`}
                    </span>
                  )}
                </div>
                {(reviewData.experiences || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    {isRtl ? "لیست سوابق کاری خالی شده است." : "Experiences list cleared."}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(reviewData.experiences || []).map((exp: any, idx: number) => (
                      <div key={exp.id || idx} className="text-xs p-2.5 rounded-xl bg-muted/40 border border-border/40 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">{exp.title || exp.position}</span>
                          {exp.type && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                              {exp.type === "esp" ? "ESP" : (isRtl ? "پیشین" : "Previous")}
                            </span>
                          )}
                        </div>
                        {(exp.company || exp.startDate || exp.endDate) && (
                          <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                            {exp.company && <span>{exp.company}</span>}
                            {(exp.startDate || exp.endDate) && (
                              <span dir="ltr" className="font-mono">
                                {exp.startDate || "?"} — {exp.endDate || (isRtl ? "اکنون" : "Present")}
                              </span>
                            )}
                          </div>
                        )}
                        {exp.description && (
                          <p className="text-[11px] text-muted-foreground line-clamp-2">{exp.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {hasDocumentsChange && (
              <div className="rounded-[24px] border border-border/50 bg-background/80 p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <FileCheck className="size-4 text-primary" />
                    <span>
                      {isRtl
                        ? `مدارک بارگذاری شده (${(reviewData.documents || []).length})`
                        : `Uploaded Documents (${(reviewData.documents || []).length})`}
                    </span>
                  </div>
                  {Array.isArray(prevEditValues.documents) && (
                    <span className="text-[11px] font-normal text-muted-foreground fa-num">
                      {isRtl
                        ? `قبلی: ${prevEditValues.documents.length} مدرک`
                        : `Prev: ${prevEditValues.documents.length}`}
                    </span>
                  )}
                </div>
                {(reviewData.documents || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    {isRtl ? "مدارک حذف شده‌اند." : "Documents removed."}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(reviewData.documents || []).map((doc: any) => {
                      const docSrc = doc.fileData || doc.fileUrl;
                      return (
                        <div
                          key={doc.id}
                          className="p-2.5 rounded-xl border border-border/50 bg-muted/30 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{getLocalizedDocumentTitle(doc, locale)}</div>
                            <div className="text-[11px] text-muted-foreground truncate">{doc.fileName}</div>
                          </div>
                          {docSrc && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setZoom(1);
                                setRotation(0);
                                setLightboxDoc({
                                  src: docSrc,
                                  title: getLocalizedDocumentTitle(doc, locale),
                                  fileName: doc.fileName || "document",
                                });
                              }}
                              className="h-7 px-2 text-xs text-primary"
                            >
                              <Eye className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const isDetailOpen = Boolean(selectedReqId && reviewData && reviewData.id === selectedReqId);

  return (
    <div className="h-full overflow-y-auto custom-scrollbar w-full">
      {!isDetailOpen ? (
        <div className="max-w-4xl mx-auto w-full py-6 sm:py-8 px-4 sm:px-8 space-y-6 animate-in fade-in duration-150">
          {/* ─── Personal-Info-Style Header & Filter Bar ─── */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <ShieldAlert className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-3xl sm:text-4xl font-normal text-foreground tracking-tight truncate">
                      {t("tabReqTitle")}
                    </h2>
                    <span
                      className={cn(
                        "text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/25 shrink-0",
                        isRtl && "fa-num"
                      )}
                    >
                      {t("requestsQueue")}: {metrics.total}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-1">
                    {t("tabReqDesc")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeSection === "membership" && onRefresh && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onRefresh}
                    className="h-9 px-3.5 text-xs rounded-full gap-1.5 cursor-pointer border-border/50 hover:bg-muted/80"
                  >
                    <RotateCw className="size-3.5" />
                    <span>{t("refreshBtn")}</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Section Switcher: Membership Requests vs Module Access Requests */}
            <div className="flex items-center gap-1.5 flex-wrap p-1.5 rounded-2xl bg-muted/40 border border-border/40 w-fit">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setActiveSection("membership")}
                className={cn(
                  "h-8 px-3.5 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer",
                  activeSection === "membership"
                    ? "bg-primary/12 text-primary ring-1 ring-primary/25"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <ShieldAlert className="size-3.5" />
                <span>{t("tabReqTitle")}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setActiveSection("module_access")}
                className={cn(
                  "h-8 px-3.5 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer",
                  activeSection === "module_access"
                    ? "bg-primary/12 text-primary ring-1 ring-primary/25"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <KeyRound className="size-3.5" />
                <span>{t("moduleRequests")}</span>
              </Button>
            </div>

            {activeSection === "membership" && (
              <>
            {/* Filter Bar */}
            <div className={cn("flex items-center gap-1.5 flex-wrap p-1.5 rounded-2xl bg-muted/40 border border-border/40 w-fit", isRtl && "fa-num")}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStatusFilter("all")}
                className={cn(
                  "h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer",
                  statusFilter === "all"
                    ? "bg-primary/12 text-primary ring-1 ring-primary/25"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{t("reqFilterAll")}</span>
                <span className="font-extrabold">{metrics.total}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStatusFilter("pending")}
                className={cn(
                  "h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer",
                  statusFilter === "pending"
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/25 hover:bg-amber-500/20"
                    : "text-amber-600/80 dark:text-amber-400/80 hover:bg-amber-500/10"
                )}
              >
                <span>{t("statPendingAdmin")}</span>
                <span className="font-extrabold">{metrics.pending}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStatusFilter("active")}
                className={cn(
                  "h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer",
                  statusFilter === "active"
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/25 hover:bg-emerald-500/20"
                    : "text-emerald-600/80 dark:text-emerald-400/80 hover:bg-emerald-500/10"
                )}
              >
                <span>{t("statApproved")}</span>
                <span className="font-extrabold">{metrics.active}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStatusFilter("rejected")}
                className={cn(
                  "h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer",
                  statusFilter === "rejected"
                    ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/25 hover:bg-rose-500/20"
                    : "text-rose-600/80 dark:text-rose-400/80 hover:bg-rose-500/10"
                )}
              >
                <span>{t("statRejected")}</span>
                <span className="font-extrabold">{metrics.rejected}</span>
              </Button>
            </div>

            {/* Request Type Filter Bar */}
            <div className="flex items-center gap-1.5 flex-wrap p-1.5 rounded-2xl bg-muted/30 border border-border/40 w-fit">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRequestTypeFilter("all")}
                className={cn(
                  "h-7 px-3 rounded-xl text-xs font-medium cursor-pointer",
                  requestTypeFilter === "all"
                    ? "bg-primary/12 text-primary ring-1 ring-primary/25"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isRtl ? "همه نوع درخواست‌ها" : "All Request Types"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRequestTypeFilter("form_submission")}
                className={cn(
                  "h-7 px-3 rounded-xl text-xs font-medium cursor-pointer gap-1.5",
                  requestTypeFilter === "form_submission"
                    ? "bg-primary/12 text-primary ring-1 ring-primary/25"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <FileText className="size-3" />
                <span>{isRtl ? "درخواست‌های فرم‌های سازمانی" : "Organizational Form Requests"}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRequestTypeFilter("service_request")}
                className={cn(
                  "h-7 px-3 rounded-xl text-xs font-medium cursor-pointer",
                  requestTypeFilter === "service_request"
                    ? "bg-primary/12 text-primary ring-1 ring-primary/25"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isRtl ? "درخواست‌های خدماتی" : "Service Requests"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRequestTypeFilter("other")}
                className={cn(
                  "h-7 px-3 rounded-xl text-xs font-medium cursor-pointer",
                  requestTypeFilter === "other"
                    ? "bg-primary/12 text-primary ring-1 ring-primary/25"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isRtl ? "ثبت‌نام و ویرایش پروفایل" : "Accounts & Profile"}
              </Button>
            </div>
              </>
            )}
          </div>

          {activeSection === "module_access" ? (
            <div className="mb-10">
              <AdminModuleRequestsView
                users={users}
                setUsers={setUsers}
                currentUser={currentUser}
                embedded
              />
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="segmented-list mb-10">
              <div className="segmented-item no-hover-bg shadow-none p-10 text-center space-y-2.5 border border-border/40">
                <CheckCircle2 className="size-10 text-muted-foreground/45 mx-auto" />
                <p className="text-sm font-semibold text-foreground">
                  {t("noRequestsFound")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("selectApplicantDesc")}
                </p>
              </div>
            </div>
          ) : (
            <div className="segmented-list mb-10">
              {filteredRequests.map((req) => {
                const displayTitle =
                  (req.requestType === "service_request" || req.requestType === "form_submission") && req.title
                    ? req.title
                    : getReqDisplayName(req) || req.email.split("@")[0];
                const deptDisplay = resolvedServiceOrDeptLabel(req.department);
                const dateDisplay = formatRequestSubmissionDate(req.requestedAt, isRtl);
                const changedCount = Array.isArray(req.changedFields) ? req.changedFields.length : 0;

                return (
                  <div
                    key={req.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedReqId(req.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedReqId(req.id);
                      }
                    }}
                    className="segmented-item group px-4 sm:px-6 py-3.5 min-h-[72px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer outline-none select-none"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <Avatar className="size-10 rounded-full shrink-0">
                        <AvatarFallback
                          className="text-white text-sm font-bold rounded-full"
                          style={{
                            backgroundColor:
                              (req as any).avatarColor || "#0284c7",
                          }}
                        >
                          {req.name ? req.name.charAt(0) : "؟"}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex flex-col min-w-0 flex-1 gap-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm text-foreground truncate leading-snug group-hover:text-primary transition-colors">
                            {displayTitle}
                          </span>

                          {req.requestType === "form_submission" ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1 shrink-0">
                              <FileText className="size-2.5" />
                              <span>
                                {isRtl
                                  ? `درخواست فرم${req.submissionNumber ? ` (${req.submissionNumber})` : ""}`
                                  : `Form Request${req.submissionNumber ? ` (${req.submissionNumber})` : ""}`}
                              </span>
                            </span>
                          ) : req.requestType === "service_request" ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 inline-flex items-center gap-1 shrink-0">
                              <Sparkles className="size-2.5" />
                              <span>{isRtl ? "درخواست سازمانی" : "Service Request"}</span>
                            </span>
                          ) : req.requestType === "edit_profile" ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 inline-flex items-center gap-1 shrink-0">
                              <UserCog className="size-2.5" />
                              <span>
                                {isRtl
                                  ? changedCount > 0
                                    ? `ویرایش اطلاعات (${changedCount})`
                                    : "ویرایش اطلاعات"
                                  : changedCount > 0
                                  ? `Profile Edit (${changedCount})`
                                  : "Profile Edit"}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25 inline-flex items-center gap-1 shrink-0">
                              <UserCheck className="size-2.5" />
                              <span>{isRtl ? "ثبت‌نام کاربر جدید" : "New Registration"}</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap text-[11px] text-muted-foreground">
                          <span className="font-mono truncate max-w-[240px]" dir="ltr">
                            {req.email}
                          </span>
                          {deptDisplay && (
                            <>
                              <span className="text-border">•</span>
                              <span className="truncate max-w-[180px] text-foreground/80 font-medium">
                                {deptDisplay}
                              </span>
                            </>
                          )}
                          {dateDisplay && (
                            <>
                              <span className="text-border">•</span>
                              <span className={cn("inline-flex items-center gap-1 shrink-0", isRtl && "fa-num")}>
                                <Calendar className="size-3" />
                                <span>{dateDisplay}</span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/30">
                      <div className="flex items-center gap-1.5">
                        {req.status === "pending" && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                            {t("statusPendingHr")}
                          </span>
                        )}
                        {req.status === "approved" && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                            {isRtl ? "تأیید و ارجاع" : "Dispatched"}
                          </span>
                        )}
                        {req.status === "hr_approved" && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
                            {t("statusHrApproved")}
                          </span>
                        )}
                        {req.status === "active" && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                            {t("statusActive")}
                          </span>
                        )}
                        {req.status === "rejected" && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shrink-0">
                            {t("statusRejected")}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteRequest(req.id, req.name);
                          }}
                          className="size-8 rounded-xl text-muted-foreground/60 hover:text-rose-600 hover:bg-rose-500/10 shrink-0 cursor-pointer transition-colors"
                          title={isRtl ? "حذف کامل از صف" : "Delete from Queue"}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                        <ChevronRight className="size-5 text-muted-foreground opacity-60 group-hover:opacity-100 group-hover:text-primary transition-all shrink-0 rtl:rotate-180" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : reviewData ? (
        <div className="max-w-4xl mx-auto w-full py-6 sm:py-8 px-4 sm:px-8 space-y-6 animate-in fade-in duration-150">
          {/* ─── Personal-Info-Style Detail Header with Back Button ─── */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSelectedReqId(null);
                  setReviewData(null);
                }}
                className="size-10 rounded-full shrink-0 hover:bg-muted cursor-pointer"
                title={isRtl ? "بازگشت به لیست درخواست‌ها" : "Back to requests"}
              >
                <ArrowLeft className="size-5 rtl:rotate-180" />
              </Button>

              <div className="flex items-center gap-3 min-w-0 flex-1">
                <Avatar className="size-11 rounded-full shrink-0">
                  <AvatarFallback
                    className="text-white text-sm font-bold rounded-full"
                    style={{
                      backgroundColor: (reviewData as any).avatarColor || "#0284c7",
                    }}
                  >
                    {reviewData.name ? reviewData.name.charAt(0) : "؟"}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl sm:text-2xl font-normal text-foreground tracking-tight truncate">
                      {(reviewData.requestType === "service_request" || reviewData.requestType === "form_submission") && reviewData.title
                        ? reviewData.title
                        : getReqDisplayName(reviewData) || reviewData.email.split("@")[0]}
                    </h2>

                    {reviewData.requestType === "form_submission" ? (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1 shrink-0">
                        <FileText className="size-2.5" />
                        <span>{isRtl ? "درخواست فرم سازمانی" : "Organizational Form Request"}</span>
                      </span>
                    ) : reviewData.requestType === "service_request" ? (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 inline-flex items-center gap-1 shrink-0">
                        <Sparkles className="size-2.5" />
                        <span>{isRtl ? "درخواست سازمانی" : "Service Request"}</span>
                      </span>
                    ) : reviewData.requestType === "edit_profile" ? (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 inline-flex items-center gap-1 shrink-0">
                        <UserCog className="size-2.5" />
                        <span>{isRtl ? "ویرایش اطلاعات پروفایل" : "Profile Edit Request"}</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25 inline-flex items-center gap-1 shrink-0">
                        <UserCheck className="size-2.5" />
                        <span>{isRtl ? "ثبت‌نام کاربر جدید" : "New Registration"}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground mt-0.5">
                    <span className="font-mono truncate max-w-[240px]" dir="ltr">
                      {reviewData.email}
                    </span>
                    {resolvedServiceOrDeptLabel(reviewData.department) && (
                      <>
                        <span className="text-border">•</span>
                        <span className="truncate max-w-[200px] text-foreground/80 font-medium">
                          {resolvedServiceOrDeptLabel(reviewData.department)}
                        </span>
                      </>
                    )}
                    {formatRequestSubmissionDate(reviewData.requestedAt, isRtl) && (
                      <>
                        <span className="text-border">•</span>
                        <span className={cn("inline-flex items-center gap-1 shrink-0", isRtl && "fa-num")}>
                          <Calendar className="size-3" />
                          <span>{formatRequestSubmissionDate(reviewData.requestedAt, isRtl)}</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ps-12 sm:ps-0">
              {reviewData.status === "pending" && (
                <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                  {t("statusPendingHr")}
                </span>
              )}
              {reviewData.status === "approved" && (
                <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {isRtl ? "تأیید و ارجاع" : "Dispatched"}
                </span>
              )}
              {reviewData.status === "hr_approved" && (
                <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  {t("statusHrApproved")}
                </span>
              )}
              {reviewData.status === "active" && (
                <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {t("statusActive")}
                </span>
              )}
              {reviewData.status === "rejected" && (
                <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                  {t("statusRejected")}
                </span>
              )}
            </div>
          </div>

          <div className="ps-0 sm:ps-14 space-y-6">
                {reviewData.rejectionReason && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 flex items-start gap-2">
                    <AlertCircle className="size-4 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="font-bold">{t("rejectionReasonLabel")}</span>
                      <p className="leading-relaxed">{reviewData.rejectionReason}</p>
                    </div>
                  </div>
                )}

                {reviewData.tempPassword && (
                  <div className="p-2.5 rounded-xl bg-muted/40 border border-border/40 text-xs flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <KeyRound className="size-3.5 text-primary" />
                      <span className="text-muted-foreground">
                        {t("tempPasswordLabel")}
                      </span>
                      <span className="font-mono font-bold text-foreground bg-background px-2 py-0.5 rounded border border-border/60">
                        {reviewData.tempPassword}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleCopy(reviewData.tempPassword!, `pass-${reviewData.id}`)
                      }
                      className="h-7 px-2 text-[11px] font-medium text-primary hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === `pass-${reviewData.id}` ? (
                        <Check className="size-3 text-emerald-500" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      <span>{t("copyPassword")}</span>
                    </Button>
                  </div>
                )}

                {reviewData.requestType === "form_submission" && reviewData.formSubmissionId ? (
                  <AdminFormSubmissionReview submissionId={reviewData.formSubmissionId} />
                ) : reviewData.requestType === "service_request" ? (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    {/* Service Request Info & Requester Grid */}
                    <div className="bg-slate-100/90 dark:bg-slate-800/40 border border-border/40 rounded-2xl p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-border/40">
                        <div className="flex items-center gap-2">
                          <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                            <Tag className="size-4" />
                          </div>
                          <div>
                            <span className="text-[11px] font-bold text-muted-foreground">{isRtl ? "دسته‌بندی موضوعی:" : "Category:"}</span>
                            <span className="text-xs font-bold text-foreground ms-1.5">{getCategoryLabel(reviewData.category, isRtl)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {reviewData.priority === "urgent" ? (
                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 flex items-center gap-1">
                              <AlertCircle className="size-3 text-rose-500" />
                              <span>{isRtl ? "اولویت اضطراری" : "Urgent"}</span>
                            </span>
                          ) : reviewData.priority === "high" ? (
                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1">
                              <Clock className="size-3 text-amber-500" />
                              <span>{isRtl ? "اولویت فوری" : "High"}</span>
                            </span>
                          ) : (
                            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-500/10 text-slate-700 dark:text-slate-300 border border-slate-500/20">
                              {isRtl ? "اولویت عادی" : "Normal"}
                            </span>
                          )}

                          <span className={cn("text-xs text-muted-foreground flex items-center gap-1", isRtl && "fa-num")}>
                            <Calendar className="size-3.5" />
                            <span>{formatRequestSubmissionDate(reviewData.requestedAt, isRtl)}</span>
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-background/80 border border-border/50 space-y-1">
                          <span className="text-muted-foreground text-[11px] block">{isRtl ? "متقاضی:" : "Requester:"}</span>
                          <div className="font-bold text-foreground">{reviewData.fullNameFa || reviewData.fullName || reviewData.name}</div>
                          <div className="text-[11px] text-muted-foreground font-mono truncate" dir="ltr">{reviewData.email}</div>
                        </div>

                        <div className="p-3 rounded-xl bg-background/80 border border-border/50 space-y-1">
                          <span className="text-muted-foreground text-[11px] block">{isRtl ? "واحد متقاضی:" : "Requester Unit:"}</span>
                          <div className="font-bold text-foreground">{resolvedServiceOrDeptLabel(reviewData.department) || "Engineering"}</div>
                          <div className="text-[11px] text-muted-foreground">{reviewData.jobTitle || "کارشناس سازمانی"}</div>
                        </div>

                        <div className="p-3 rounded-xl bg-background/80 border border-border/50 space-y-1">
                          <span className="text-muted-foreground text-[11px] block">{isRtl ? "واحد اقدام‌کننده مخاطب:" : "Target Unit:"}</span>
                          <div className="font-bold text-primary">{reviewData.targetDepartment || "IT"}</div>
                          <div className="text-[11px] text-muted-foreground">{isRtl ? "واحد مسئول رسیدگی" : "Responsible Unit"}</div>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <FileText className="size-3.5 text-primary" />
                          <span>{isRtl ? "شرح کامل نیازمندی متقاضی:" : "Detailed Requirement Description:"}</span>
                        </Label>
                        <div className="p-3.5 rounded-xl bg-background/80 border border-border/60 text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap font-sans min-h-[84px]">
                          {reviewData.description || (isRtl ? "توضیحاتی برای این درخواست ثبت نشده است." : "No description provided.")}
                        </div>
                      </div>
                    </div>

                    {reviewData.assignedTo ? (
                      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 sm:p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="size-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold shadow-xs">
                              <UserCheck className="size-4.5" />
                            </div>
                            <div>
                              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">
                                {isRtl ? "دستور کار صادر شده و مجری تعیین گردید" : "Assignment Dispatched"}
                              </span>
                              <div className="text-sm font-bold text-foreground">
                                {reviewData.assignedTo.name}{" "}
                                {reviewData.assignedTo.department && (
                                  <span className="text-muted-foreground text-xs font-normal">
                                    ({reviewData.assignedTo.department})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenDispatchModal(reviewData)}
                            className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                          >
                            <Mail className="size-3.5" />
                            <span>{isRtl ? "ویرایش و ارسال مجدد" : "Re-dispatch"}</span>
                          </Button>
                        </div>

                        {reviewData.managerNote && (
                          <div className="p-3 rounded-xl bg-background/80 border border-emerald-500/20 text-xs text-foreground/90 leading-relaxed">
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">
                              {isRtl ? "دستور مدیریت: " : "Manager Directive: "}
                            </span>
                            <span>{reviewData.managerNote}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                            <Clock className="size-5" />
                          </div>
                          <div className="space-y-0.5">
                            <h5 className="font-bold text-xs sm:text-sm text-foreground">
                              {isRtl ? "در انتظار تأیید و ابلاغ کار توسط مدیریت" : "Awaiting Manager Assignment & Dispatch"}
                            </h5>
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              {isRtl
                                ? "با کلیک روی «تأیید و ارجاع دستور کار»، مسئول انجام را انتخاب و ابلاغیه رسمی را ارسال کنید."
                                : "Select responsible staff and send the official assignment directive."}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : reviewData.requestType === "edit_profile" ? (
                  renderEditProfileDiffForm()
                ) : (
                  <div className="space-y-4">
                    {/* Tailored Top Mode / Section Switcher for Registration */}
                    {true ? (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-muted/50 border border-border/50">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setRegModalTab("core")}
                            className={cn(
                              "h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer",
                              regModalTab === "core"
                                ? "bg-background text-foreground shadow-xs border border-border/50"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <UserCircle2 className="size-3.5 text-primary" />
                            <span>{isRtl ? "اطلاعات ثبت‌نام (هویت و سازمانی)" : "Registration Details"}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setRegModalTab("extended");
                              if (activeSegment === "personal" || activeSegment === "org") {
                                setActiveSegment("insurance");
                              }
                            }}
                            className={cn(
                              "h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer",
                              regModalTab === "extended"
                                ? "bg-background text-foreground shadow-xs border border-border/50"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <FileCheck className="size-3.5 text-primary" />
                            <span>{isRtl ? "پرونده تکمیلی منابع انسانی" : "Extended HR Dossier"}</span>
                          </Button>
                        </div>

                        {regModalTab === "extended" && (
                          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-background/60 border border-border/40">
                            {SEGMENTS.filter((s) => s.id !== "personal" && s.id !== "org").map((seg) => {
                              const isActive = activeSegment === seg.id;
                              const SegIcon = seg.icon;
                              return (
                                <Button
                                  key={seg.id}
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setActiveSegment(seg.id)}
                                  className={cn(
                                    "h-8 px-2.5 rounded-xl text-[11px] font-semibold gap-1.5 cursor-pointer",
                                    isActive
                                      ? "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:text-primary-foreground"
                                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                                  )}
                                >
                                  <SegIcon className="size-3.5 shrink-0" />
                                  <span>{t(seg.titleKey)}</span>
                                </Button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-muted/40 border border-border/40">
                        {SEGMENTS.map((seg) => {
                          const isActive = activeSegment === seg.id;
                          const SegIcon = seg.icon;
                          return (
                            <Button
                              key={seg.id}
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setActiveSegment(seg.id)}
                              className={cn(
                                "h-8 px-2.5 rounded-xl text-[11px] font-semibold gap-1.5 cursor-pointer",
                                isActive
                                  ? "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:text-primary-foreground"
                                  : "text-muted-foreground hover:text-foreground hover:bg-background/80"
                              )}
                            >
                              <SegIcon className="size-3.5 shrink-0" />
                              <span>{t(seg.titleKey)}</span>
                            </Button>
                          );
                        })}
                      </div>
                    )}

                    {/* Active Editable Content Cards */}
                    <div className="flex flex-col gap-4">
                      {SEGMENTS.map((seg) => {
                        const isRegistrationCore =
                          reviewData.requestType !== "edit_profile" &&
                          regModalTab === "core" &&
                          (seg.id === "personal" || seg.id === "org");
                        const isVisible =
                          reviewData.requestType !== "edit_profile"
                            ? regModalTab === "core"
                              ? isRegistrationCore
                              : activeSegment === seg.id
                            : activeSegment === seg.id;

                        if (!isVisible) return null;
                        const Icon = seg.icon;
                        const isFieldReadOnly = reviewData?.status === "rejected";

                        return (
                          <div
                            key={seg.id}
                            className="bg-slate-100/80 dark:bg-slate-800/40 border border-border/50 rounded-2xl p-4 sm:p-5 space-y-4 animate-in fade-in duration-150"
                          >
                            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/40">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                  <Icon className="size-4" />
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-bold text-xs sm:text-sm text-foreground truncate">
                                    {t(seg.titleKey)}
                                  </h4>
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {t(seg.descKey)}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <fieldset disabled={isFieldReadOnly} className="contents group-disabled:pointer-events-none">
                              {/* ========================================= */}
                              {/* SEGMENT 1: IDENTITY & PERSONAL */}
                              {/* ========================================= */}
                              {seg.id === "personal" && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  {/* Persian Name Fields */}
                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("firstNameFaLabel")}
                                    </Label>
                                    <Input
                                      value={reviewData.firstNameFa || ""}
                                      onChange={(e) =>
                                        setReviewData({
                                          ...reviewData,
                                          firstNameFa: sanitizePersian(
                                            e.target.value
                                          ),
                                          name: `${sanitizePersian(
                                            e.target.value
                                          )} ${reviewData.lastNameFa || ""}`.trim(),
                                        })
                                      }
                                      placeholder={t("firstNameFaPlaceholder")}
                                      className="h-11 bg-background border-border/50 rounded-xl text-sm"
                                    />
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("lastNameFaLabel")}
                                    </Label>
                                    <Input
                                      value={reviewData.lastNameFa || ""}
                                      onChange={(e) =>
                                        setReviewData({
                                          ...reviewData,
                                          lastNameFa: sanitizePersian(
                                            e.target.value
                                          ),
                                          name: `${
                                            reviewData.firstNameFa || ""
                                          } ${sanitizePersian(
                                            e.target.value
                                          )}`.trim(),
                                        })
                                      }
                                      placeholder={t("lastNameFaPlaceholder")}
                                      className="h-11 bg-background border-border/50 rounded-xl text-sm"
                                    />
                                  </div>

                                  {/* English Name Fields */}
                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("firstNameEnLabel")}
                                    </Label>
                                    <Input
                                      value={reviewData.firstName || ""}
                                      onChange={(e) =>
                                        setReviewData({
                                          ...reviewData,
                                          firstName: sanitizeEnglish(
                                            e.target.value
                                          ),
                                        })
                                      }
                                      placeholder={t("firstNameEnPlaceholder")}
                                      className="h-11 bg-background border-border/50 rounded-xl text-sm"
                                      dir="ltr"
                                    />
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("lastNameEnLabel")}
                                    </Label>
                                    <Input
                                      value={reviewData.lastName || ""}
                                      onChange={(e) =>
                                        setReviewData({
                                          ...reviewData,
                                          lastName: sanitizeEnglish(
                                            e.target.value
                                          ),
                                        })
                                      }
                                      placeholder={t("lastNameEnPlaceholder")}
                                      className="h-11 bg-background border-border/50 rounded-xl text-sm"
                                      dir="ltr"
                                    />
                                  </div>

                                  {/* National ID & Phone */}
                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("nationalIdInputLabel")}
                                    </Label>
                                    <div className="relative">
                                      <CreditCard
                                        size={18}
                                        className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                      />
                                      <Input
                                        value={reviewData.nationalId || ""}
                                        onChange={(e) =>
                                          setReviewData({
                                            ...reviewData,
                                            nationalId: normalizeDigits(
                                              e.target.value
                                            ),
                                          })
                                        }
                                        placeholder="0012345678"
                                        className={cn("ps-10 h-11 bg-background border-border/50 rounded-xl text-sm text-start", isRtl && "fa-num")}
                                        dir="ltr"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("phone")}
                                    </Label>
                                    <PhoneInput
                                      value={reviewData.phone || (reviewData as any).mobile || ""}
                                      onChange={(val) =>
                                        setReviewData({
                                          ...reviewData,
                                          phone: val,
                                        })
                                      }
                                      isMobile={true}
                                      disabled={isFieldReadOnly}
                                      className="h-11 bg-background border-border/50 rounded-xl [&_input]:text-sm"
                                    />
                                  </div>

                                  {/* Email & Birth Date */}
                                  <div className="flex flex-col gap-2">
                                    <div className="flex items-center justify-between">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {t("email")}
                                      </Label>
                                      {isEuroslotPrimaryEmail(reviewData.email) ? (
                                        <Badge
                                          variant="outline"
                                          dir="ltr"
                                          className="text-[10px] px-2 py-0 border gap-1 font-semibold bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30"
                                        >
                                          <CheckCircle2 className="size-2.5" />
                                          <span>@euroslotpars.com</span>
                                        </Badge>
                                      ) : reviewData.email ? (
                                        <Badge variant="outline" className="text-[10px] bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 gap-1 font-semibold">
                                          <AlertCircle className="size-2.5" />
                                          <span>{isRtl ? "دامنه غیرمجاز" : "Unauthorized"}</span>
                                        </Badge>
                                      ) : null}
                                    </div>
                                    <div className="relative">
                                      <Mail
                                        size={18}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                      />
                                      <Input
                                        type="email"
                                        value={reviewData.email || ""}
                                        onChange={(e) =>
                                          setReviewData({
                                            ...reviewData,
                                            email: e.target.value.trim(),
                                          })
                                        }
                                        className="pl-10 pr-3.5 text-left h-11 bg-background border-border/50 rounded-xl text-sm"
                                        dir="ltr"
                                      />
                                    </div>
                                    {!isEuroslotPrimaryEmail(reviewData.email) && (
                                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-0.5">
                                        <span className="text-[10px]">{isRtl ? "اعمال دامنه رسمی:" : "Apply corporate domain:"}</span>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="xs"
                                          onClick={() =>
                                            setReviewData({
                                              ...reviewData,
                                              email: formatEmailWithDomain(reviewData.email, "euroslotpars.com"),
                                            })
                                          }
                                          className="h-6 px-2 rounded-md text-[10px] font-semibold bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-500/25 cursor-pointer"
                                          dir="ltr"
                                        >
                                          @euroslotpars.com
                                        </Button>
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("birthDateLabel")}
                                    </Label>
                                    <div className="relative">
                                      <Calendar
                                        size={18}
                                        className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                      />
                                      <Input
                                        value={reviewData.birthDate || ""}
                                        onChange={(e) =>
                                          setReviewData({
                                            ...reviewData,
                                            birthDate: isRtl ? e.target.value : toAsciiDigits(e.target.value),
                                          })
                                        }
                                        placeholder={isRtl ? "1370/01/01" : "1991/03/21"}
                                        className={cn("ps-10 h-11 bg-background border-border/50 rounded-xl text-sm", isRtl && "fa-num")}
                                        dir="ltr"
                                      />
                                    </div>
                                  </div>

                                  {/* Marital Status & Children Count */}
                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("maritalStatusLabel")}
                                    </Label>
                                    <Combobox
                                      options={maritalOptions}
                                      value={reviewData.maritalStatus || "single"}
                                      onChange={(val) =>
                                        setReviewData({
                                          ...reviewData,
                                          maritalStatus: val as
                                            | "single"
                                            | "married",
                                          childrenCount:
                                            val === "single"
                                              ? 0
                                              : reviewData.childrenCount,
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
                                          reviewData.maritalStatus === "single" &&
                                            "opacity-50 pointer-events-none"
                                        )}
                                      >
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() =>
                                            setReviewData((prev) =>
                                              prev
                                                ? {
                                                    ...prev,
                                                    childrenCount: Math.max(
                                                      0,
                                                      (prev.childrenCount || 0) -
                                                        1
                                                    ),
                                                  }
                                                : null
                                            )
                                          }
                                          disabled={
                                            reviewData.maritalStatus ===
                                              "single" ||
                                            (reviewData.childrenCount || 0) <= 0
                                          }
                                          className="size-8 rounded-lg text-foreground hover:bg-muted active:bg-muted flex items-center justify-center transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                                        >
                                          <Minus className="size-3.5 stroke-[2.5]" />
                                        </Button>
                                        <span className={cn("min-w-10 px-2 text-center font-mono font-bold text-sm text-foreground select-none", isRtl && "fa-num")}>
                                          {reviewData.childrenCount || 0}
                                        </span>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() =>
                                            setReviewData((prev) =>
                                              prev
                                                ? {
                                                    ...prev,
                                                    childrenCount: Math.min(
                                                      20,
                                                      (prev.childrenCount || 0) +
                                                        1
                                                    ),
                                                  }
                                                : null
                                            )
                                          }
                                          disabled={
                                            reviewData.maritalStatus ===
                                              "single" ||
                                            (reviewData.childrenCount || 0) >= 20
                                          }
                                          className="size-8 rounded-lg text-foreground hover:bg-muted active:bg-muted flex items-center justify-center transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                                        >
                                          <Plus className="size-3.5 stroke-[2.5]" />
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* ========================================= */}
                              {/* SEGMENT 2: ORGANIZATIONAL & JOB */}
                              {/* ========================================= */}
                              {seg.id === "org" && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  {/* Auto-detected & Locked Company Field */}
                                  <div className="flex flex-col gap-2">
                                    <div className="flex items-center justify-between">
                                      <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                        <Building2 className="size-3.5 text-primary" />
                                        <span>{t("company")}</span>
                                      </Label>
                                      <span className="text-[10px] font-medium text-muted-foreground flex items-center gap-1 bg-muted/60 px-2 py-0.5 rounded-full border border-border/40">
                                        <Lock className="size-2.5 text-amber-500" />
                                        <span>{t("companyAutoDetected")}</span>
                                      </span>
                                    </div>
                                    <div className="relative">
                                      <Building2
                                        size={18}
                                        className="absolute start-3.5 top-1/2 -translate-y-1/2 text-primary pointer-events-none"
                                      />
                                      {(() => {
                                        const comp = getCompanyFromEmail(reviewData.email);
                                        const isHolding = comp.id === "holding";
                                        return (
                                          <Input
                                            readOnly
                                            disabled
                                            value={
                                              isHolding
                                                ? isRtl ? comp.nameFa : comp.nameEn
                                                : isRtl ? "یورواسلات پارس" : "Euroslot Pars"
                                            }
                                            className={cn(
                                              "ps-10 pe-10 h-11 border rounded-xl text-sm font-bold cursor-not-allowed select-none",
                                              isHolding
                                                ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30"
                                                : "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30"
                                            )}
                                          />
                                        );
                                      })()}
                                      <Lock
                                        size={16}
                                        className="absolute end-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70 pointer-events-none"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("department")}
                                    </Label>
                                    <Combobox
                                      options={departmentOptions}
                                      value={reviewData.department || ""}
                                      onChange={(val) => {
                                        const roles = getOrganizationRoleOptions(val, isRtl);
                                        setReviewData((prev) => {
                                          if (!prev) return null;
                                          const hasRole = roles.some((r) => r.value === prev.jobTitle);
                                          return {
                                            ...prev,
                                            department: val,
                                            jobTitle: hasRole ? prev.jobTitle : (roles[0]?.value || prev.jobTitle),
                                          };
                                        });
                                      }}
                                      placeholder={t("selectDepartment")}
                                      emptyText={t("noResults")}
                                      className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                    />
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                      <Briefcase className="size-3.5 text-primary" />
                                      <span>{t("jobTitleLabel")}</span>
                                    </Label>
                                    <Combobox
                                      options={jobTitleOptions}
                                      value={reviewData.jobTitle || ""}
                                      onChange={(val) =>
                                        setReviewData((prev) =>
                                          prev ? { ...prev, jobTitle: val } : null
                                        )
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
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("employeeIdLabel")}
                                    </Label>
                                    <Input
                                      value={reviewData.employeeId || ""}
                                      onChange={(e) =>
                                        setReviewData({
                                          ...reviewData,
                                          employeeId: e.target.value,
                                        })
                                      }
                                      placeholder="ESP-1001"
                                      className={cn("h-11 bg-background border-border/50 rounded-xl text-sm", isRtl && "fa-num")}
                                      dir="ltr"
                                    />
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("joinDateLabel")}
                                    </Label>
                                    <Input
                                      value={reviewData.joinDate || ""}
                                      onChange={(e) =>
                                        setReviewData({
                                          ...reviewData,
                                          joinDate: isRtl ? e.target.value : toAsciiDigits(e.target.value),
                                        })
                                      }
                                      placeholder={isRtl ? "1402/01/01" : "2023/03/21"}
                                      className={cn("h-11 bg-background border-border/50 rounded-xl text-sm", isRtl && "fa-num")}
                                      dir="ltr"
                                    />
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                      <UserCircle2 className="size-3.5 text-primary" />
                                      <span>{t("managerDirectLabel")}</span>
                                    </Label>
                                    <Combobox
                                      options={managerOptions}
                                      value={reviewData.manager || ""}
                                      onChange={(val) =>
                                        setReviewData((prev) =>
                                          prev ? { ...prev, manager: val } : null
                                        )
                                      }
                                      placeholder={t("selectManager")}
                                      searchPlaceholder={
                                        isRtl
                                          ? "جستجوی مدیر یا تعریف سمت..."
                                          : "Search manager or type title..."
                                      }
                                      emptyText={t("noResults")}
                                      showSearch={true}
                                      className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                    />
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("extensionNumberLabel")}
                                    </Label>
                                    <Input
                                      value={reviewData.extensionNumber || ""}
                                      onChange={(e) =>
                                        setReviewData({
                                          ...reviewData,
                                          extensionNumber: isRtl
                                            ? normalizeDigits(e.target.value)
                                            : toAsciiDigits(e.target.value),
                                        })
                                      }
                                      placeholder="---"
                                      className={cn("h-11 bg-background border-border/50 rounded-xl text-sm", isRtl && "fa-num")}
                                      dir="ltr"
                                    />
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("workLocationLabel")}
                                    </Label>
                                    <Combobox
                                      options={workLocationOptions}
                                      value={reviewData.workLocation || "office"}
                                      onChange={(val) =>
                                        setReviewData({
                                          ...reviewData,
                                          workLocation: val,
                                        })
                                      }
                                      placeholder={t("workLocationLabel")}
                                      emptyText={t("noResults")}
                                      className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                    />
                                  </div>

                                  <div className="flex flex-col gap-2">
                                    <Label className="text-xs font-semibold text-foreground">
                                      {t("contractTypeLabel")}
                                    </Label>
                                    <Combobox
                                      options={contractTypeOptions}
                                      value={
                                        reviewData.contractType || "full_time"
                                      }
                                      onChange={(val) =>
                                        setReviewData({
                                          ...reviewData,
                                          contractType: val,
                                        })
                                      }
                                      placeholder={t("contractTypeLabel")}
                                      emptyText={t("noResults")}
                                      className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                    />
                                  </div>

                                  {/* Direct Subordinates Multi-Selector */}
                                  <div className="sm:col-span-2 pt-3 border-t border-border/40">
                                    <SubordinateSelector
                                      selectedIds={reviewData.subordinates || []}
                                      onChange={(newIds) =>
                                        setReviewData((prev) =>
                                          prev ? { ...prev, subordinates: newIds } : null
                                        )
                                      }
                                      allUsers={users}
                                      currentEmail={reviewData.email}
                                      isRtl={isRtl}
                                    />
                                  </div>
                                </div>
                              )}

                              {/* ========================================= */}
                              {/* SEGMENT 3: INSURANCE & FINANCIAL */}
                              {/* ========================================= */}
                              {seg.id === "insurance" && (
                                <div className="flex flex-col gap-5">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-2">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {t("insuranceCodeLabel")}
                                      </Label>
                                      <Input
                                        value={reviewData.insuranceCode || ""}
                                        onChange={(e) =>
                                          setReviewData({
                                            ...reviewData,
                                            insuranceCode: normalizeDigits(
                                              e.target.value
                                            ),
                                          })
                                        }
                                        placeholder="1234567890"
                                        className={cn(
                                          "h-11 bg-background border-border/50 rounded-xl text-sm",
                                          isRtl && "fa-num"
                                        )}
                                        dir="ltr"
                                      />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {t("insuranceProviderLabel")}
                                      </Label>
                                      <Combobox
                                        options={BASIC_INSURANCE_PROVIDERS}
                                        value={
                                          reviewData.insuranceProvider || "socialSecurity"
                                        }
                                        onChange={(val) =>
                                          setReviewData({
                                            ...reviewData,
                                            insuranceProvider: val,
                                          })
                                        }
                                        placeholder={t("insuranceProviderLabel")}
                                        searchPlaceholder={
                                          isRtl
                                            ? "جستجو یا ثبت بیمه‌گر پایه..."
                                            : "Search or type basic provider..."
                                        }
                                        emptyText={t("noResults")}
                                        showSearch={true}
                                        className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                      />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {t("insuranceValidUntilLabel")}
                                      </Label>
                                      <Input
                                        value={reviewData.insuranceValidUntil || ""}
                                        onChange={(e) =>
                                          setReviewData({
                                            ...reviewData,
                                            insuranceValidUntil: isRtl
                                              ? e.target.value
                                              : toAsciiDigits(e.target.value),
                                          })
                                        }
                                        placeholder={isRtl ? "1405/12/29" : "2027/03/20"}
                                        className={cn(
                                          "h-11 bg-background border-border/50 rounded-xl text-sm",
                                          isRtl && "fa-num"
                                        )}
                                        dir="ltr"
                                      />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {t("supplementaryProviderLabel")}
                                      </Label>
                                      <Combobox
                                        options={SUPPLEMENTARY_INSURANCE_PROVIDERS}
                                        value={reviewData.supplementaryProvider || "SOS"}
                                        onChange={(val) =>
                                          setReviewData({
                                            ...reviewData,
                                            supplementaryProvider: val,
                                          })
                                        }
                                        placeholder={t("supplementaryProviderLabel")}
                                        searchPlaceholder={
                                          isRtl
                                            ? "جستجو یا ثبت بیمه‌گر تکمیلی..."
                                            : "Search or type provider..."
                                        }
                                        emptyText={t("noResults")}
                                        showSearch={true}
                                        className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                      />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {t("supplementaryPlanLabel")}
                                      </Label>
                                      <Combobox
                                        options={supplementaryPlanOptions}
                                        value={
                                          reviewData.supplementaryPlan || "none"
                                        }
                                        onChange={(val) =>
                                          setReviewData({
                                            ...reviewData,
                                            supplementaryPlan: val as any,
                                          })
                                        }
                                        placeholder={t("supplementaryPlanLabel")}
                                        emptyText={t("noResults")}
                                        className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                      />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {isRtl ? "شماره حساب بانکی" : "Bank Account Number"}
                                      </Label>
                                      <Input
                                        inputMode="numeric"
                                        dir="ltr"
                                        value={(reviewData as any).bankAccountNumber || ""}
                                        onChange={(e) =>
                                          setReviewData({
                                            ...reviewData,
                                            bankAccountNumber: normalizeDigits(e.target.value),
                                          } as any)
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
                                        value={(reviewData as any).bankName || ""}
                                        onChange={(val) =>
                                          setReviewData({
                                            ...reviewData,
                                            bankName: val,
                                          } as any)
                                        }
                                        placeholder={isRtl ? "انتخاب نام بانک..." : "Select bank..."}
                                        emptyText={t("noResults")}
                                        className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                      />
                                    </div>

                                    <div className="flex flex-col gap-2 sm:col-span-2">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {t("shebaNumberLabel")}
                                      </Label>
                                      <div className="relative">
                                        <CreditCard
                                          size={18}
                                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
                                        />
                                        <Input
                                          inputMode="numeric"
                                          value={reviewData.shebaNumber || ""}
                                          onChange={(e) => {
                                            const upper = e.target.value.toUpperCase();
                                            const detected = detectBankFromSheba(upper);
                                            setReviewData({
                                              ...reviewData,
                                              shebaNumber: upper,
                                              ...(!(reviewData as any).bankName && detected ? { bankName: detected.nameFa } : {}),
                                            } as any);
                                          }}
                                          placeholder="IR000000000000000000000000"
                                          className={cn(
                                            "pl-10 pr-3.5 h-11 bg-background border-border/50 rounded-xl text-sm font-mono text-left",
                                            isRtl && "fa-num"
                                          )}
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
                                          {((reviewData as any).insuranceHistory || []).length} {isRtl ? "سال" : "years"}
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
                                            const curList: InsuranceHistoryRecord[] = Array.isArray((reviewData as any).insuranceHistory)
                                              ? (reviewData as any).insuranceHistory
                                              : [];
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
                                            setReviewData({ ...reviewData, insuranceHistory: updated } as any);
                                            setNewInsHistNote("");
                                          }}
                                          className="h-10 rounded-xl text-xs gap-1"
                                        >
                                          <Plus className="size-3.5" />
                                          <span>{isRtl ? "افزودن سال" : "Add Year"}</span>
                                        </Button>
                                      </div>
                                      {Array.isArray((reviewData as any).insuranceHistory) && (reviewData as any).insuranceHistory.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                          {(reviewData as any).insuranceHistory.map((rec: InsuranceHistoryRecord) => (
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
                                                  setReviewData({
                                                    ...reviewData,
                                                    insuranceHistory: ((reviewData as any).insuranceHistory || []).filter(
                                                      (item: InsuranceHistoryRecord) => (item.id && rec.id ? item.id !== rec.id : item.year !== rec.year)
                                                    ),
                                                  } as any)
                                                }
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

                                  {/* Dependents Sub-Section */}
                                  <div className="flex flex-col gap-3 pt-3 border-t border-border/30">
                                    <div className="flex items-center justify-between">
                                      <Label className="text-xs font-bold text-foreground flex items-center gap-2">
                                        <Users className="size-4 text-primary" />
                                        <span>{t("dependentsTitle")}</span>
                                      </Label>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleAddDependent}
                                        className="h-8 px-2.5 rounded-lg text-xs gap-1 border-border/60 cursor-pointer"
                                      >
                                        <Plus className="size-3.5" />
                                        <span>{t("addDependentBtn")}</span>
                                      </Button>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                      {(reviewData.dependents || []).length ===
                                      0 ? (
                                        <p className="text-xs text-muted-foreground italic py-2">
                                          {t("noDependentsRegistered")}
                                        </p>
                                      ) : (
                                        (reviewData.dependents || []).map(
                                          (dep) => (
                                            <div
                                              key={dep.id}
                                              className="p-3 rounded-xl bg-background/60 border border-border/40 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center"
                                            >
                                              <Input
                                                value={dep.fullName}
                                                onChange={(e) =>
                                                  handleUpdateDependent(
                                                    dep.id,
                                                    "fullName",
                                                    e.target.value
                                                  )
                                                }
                                                placeholder={t("fullNamePlaceholder")}
                                                className="h-9 text-xs bg-background"
                                              />
                                              <Combobox
                                                options={relationshipOptions}
                                                value={dep.relationship}
                                                onChange={(val) =>
                                                  handleUpdateDependent(
                                                    dep.id,
                                                    "relationship",
                                                    val
                                                  )
                                                }
                                                placeholder={t("relationshipPlaceholder")}
                                                className="h-9 text-xs bg-background rtl:text-end"
                                              />
                                              <div className="flex items-center gap-2">
                                                <Input
                                                  value={dep.nationalId}
                                                  onChange={(e) =>
                                                    handleUpdateDependent(
                                                      dep.id,
                                                      "nationalId",
                                                      normalizeDigits(
                                                        e.target.value
                                                      )
                                                    )
                                                  }
                                                  placeholder={t("nationalIdPlaceholder")}
                                                  className={cn(
                                                    "h-9 text-xs bg-background",
                                                    isRtl && "fa-num"
                                                  )}
                                                  dir="ltr"
                                                />
                                                <Button
                                                  type="button"
                                                  variant="ghost"
                                                  size="icon"
                                                  onClick={() =>
                                                    handleRemoveDependent(
                                                      dep.id
                                                    )
                                                  }
                                                  className="size-8 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg shrink-0 cursor-pointer"
                                                >
                                                  <Trash2 className="size-3.5" />
                                                </Button>
                                              </div>
                                            </div>
                                          )
                                        )
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* ========================================= */}
                              {/* SEGMENT 4: EDUCATION & SKILLS */}
                              {/* ========================================= */}
                              {seg.id === "education" && (
                                <div className="flex flex-col gap-5">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Degree Level Combobox */}
                                    <div className="flex flex-col gap-2">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {t("degreeLevelLabel")}
                                      </Label>
                                      <Combobox
                                        options={getDegreeOptions(locale)}
                                        value={
                                          reviewData.educationDegree === "bachelors"
                                            ? "bachelor"
                                            : reviewData.educationDegree || "bachelor"
                                        }
                                        onChange={(val) =>
                                          setReviewData({
                                            ...reviewData,
                                            educationDegree: val,
                                          })
                                        }
                                        placeholder={t("selectDegree")}
                                        emptyText={t("noResults")}
                                        className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                      />
                                    </div>

                                    {/* Field of Study Combobox with Search & Manual Toggle */}
                                    <div className="flex flex-col gap-2">
                                      <div className="flex items-center justify-between gap-2">
                                        <Label className="text-xs font-semibold text-foreground">
                                          {t("studyFieldLabel")}
                                        </Label>
                                        <button
                                          type="button"
                                          onClick={() => setIsManualFieldOfStudy(!isManualFieldOfStudy)}
                                          className="text-xs text-primary hover:underline flex items-center gap-1 font-medium cursor-pointer"
                                        >
                                          {isManualFieldOfStudy
                                            ? (isRtl ? "انتخاب از لیست" : "Select from list")
                                            : (isRtl ? "سایر / ورود دستی" : "Other / Manual entry")}
                                        </button>
                                      </div>
                                      {isManualFieldOfStudy ? (
                                        <Input
                                          value={reviewData.educationField || ""}
                                          onChange={(e) =>
                                            setReviewData({
                                              ...reviewData,
                                              educationField: e.target.value,
                                            })
                                          }
                                          placeholder={t("studyFieldPlaceholder")}
                                          className="h-11 bg-background border-border/50 rounded-xl text-sm"
                                          autoFocus
                                        />
                                      ) : (
                                        <Combobox
                                          options={getStudyFieldOptions(
                                            locale,
                                            isRtl ? "سایر / ورود دستی رشته..." : "Other / Manual entry..."
                                          )}
                                          value={reviewData.educationField || ""}
                                          onChange={(val) => {
                                            if (val === "__manual__" || val === "other") {
                                              setIsManualFieldOfStudy(true);
                                            } else {
                                              setReviewData({
                                                ...reviewData,
                                                educationField: val,
                                              });
                                            }
                                          }}
                                          placeholder={t("studyFieldPlaceholder")}
                                          showSearch={true}
                                          emptyText={t("noResults")}
                                          className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                        />
                                      )}
                                    </div>

                                    {/* University Combobox with Search & Manual Toggle */}
                                    <div className="flex flex-col gap-2">
                                      <div className="flex items-center justify-between gap-2">
                                        <Label className="text-xs font-semibold text-foreground">
                                          {t("universityLabel")}
                                        </Label>
                                        <button
                                          type="button"
                                          onClick={() => setIsManualUniversity(!isManualUniversity)}
                                          className="text-xs text-primary hover:underline flex items-center gap-1 font-medium cursor-pointer"
                                        >
                                          {isManualUniversity
                                            ? (isRtl ? "انتخاب از لیست" : "Select from list")
                                            : (isRtl ? "سایر / ورود دستی" : "Other / Manual entry")}
                                        </button>
                                      </div>
                                      {isManualUniversity ? (
                                        <Input
                                          value={reviewData.university || ""}
                                          onChange={(e) =>
                                            setReviewData({
                                              ...reviewData,
                                              university: e.target.value,
                                            })
                                          }
                                          placeholder={t("universityPlaceholder")}
                                          className="h-11 bg-background border-border/50 rounded-xl text-sm"
                                          autoFocus
                                        />
                                      ) : (
                                        <Combobox
                                          options={getUniversityOptions(
                                            locale,
                                            isRtl ? "سایر / ورود دستی نام دانشگاه..." : "Other / Manual entry..."
                                          )}
                                          value={reviewData.university || ""}
                                          onChange={(val) => {
                                            if (val === "__manual__" || val === "other") {
                                              setIsManualUniversity(true);
                                            } else {
                                              setReviewData({
                                                ...reviewData,
                                                university: val,
                                              });
                                            }
                                          }}
                                          placeholder={t("universityPlaceholder")}
                                          showSearch={true}
                                          emptyText={t("noResults")}
                                          className="w-full h-11 bg-background border-border/50 rounded-xl rtl:text-end text-xs"
                                        />
                                      )}
                                    </div>

                                    {/* Graduation Year */}
                                    <div className="flex flex-col gap-2">
                                      <Label className="text-xs font-semibold text-foreground">
                                        {t("graduationYearLabel")}
                                      </Label>
                                      <Input
                                        value={reviewData.graduationYear || ""}
                                        onChange={(e) =>
                                          setReviewData({
                                            ...reviewData,
                                            graduationYear: isRtl
                                              ? normalizeDigits(e.target.value)
                                              : toAsciiDigits(e.target.value),
                                          })
                                        }
                                        placeholder={isRtl ? "1398" : "2019"}
                                        className={cn("h-11 bg-background border-border/50 rounded-xl text-sm", isRtl && "fa-num")}
                                        dir="ltr"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* ========================================= */}
                              {/* SEGMENT 5: SKILLS & EXPERTISE */}
                              {/* ========================================= */}
                              {seg.id === "skills" && (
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
                                            handleAddRequestSkill();
                                          }
                                        }}
                                        placeholder={t("skillNamePlaceholder")}
                                        className="h-10 bg-background border-border/50 rounded-xl text-xs flex-1"
                                      />
                                      <Button
                                        type="button"
                                        onClick={() => handleAddRequestSkill()}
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
                                            onClick={() => handleAddRequestSkill(isRtl ? sk.fa : sk.en, 4)}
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
                                        {t("skillsTitle")} ({(reviewData.skills || []).length})
                                      </Label>
                                    </div>

                                    {(!reviewData.skills || reviewData.skills.length === 0) ? (
                                      <div className="p-8 text-center rounded-2xl border border-dashed border-border/60 bg-muted/10 text-muted-foreground text-xs space-y-1">
                                        <Star className="size-7 mx-auto opacity-30 text-amber-500" />
                                        <p>{t("noSkillsYet")}</p>
                                      </div>
                                    ) : (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {reviewData.skills.map((sk) => (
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
                                                    onClick={() => handleUpdateRequestSkillLevel(sk.id || sk.name, lvl)}
                                                    className={cn(
                                                      "p-0.5 transition-transform hover:scale-110 cursor-pointer",
                                                      lvl <= (sk.level ?? (sk as any).rate ?? 4)
                                                        ? "text-amber-500"
                                                        : "text-muted-foreground/30 hover:text-amber-400"
                                                    )}
                                                    title={`${lvl} / 5`}
                                                  >
                                                    <Star
                                                      className={cn(
                                                        "size-3.5",
                                                        lvl <= (sk.level ?? (sk as any).rate ?? 4) && "fill-amber-500"
                                                      )}
                                                    />
                                                  </button>
                                                ))}
                                              </div>

                                              {/* Delete Button */}
                                              <button
                                                type="button"
                                                onClick={() => handleRemoveRequestSkill(sk.id || sk.name)}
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

                              {/* ========================================= */}
                              {/* SEGMENT 5: UPLOADED DOCUMENTS & VERIFICATION */}
                              {/* ========================================= */}
                              {seg.id === "documents" && (
                                <div className="flex flex-col gap-5">
                                  {/* Header bar: summary and batch actions */}
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-muted/20 border border-border/50">
                                    <div className="flex items-center gap-3">
                                      <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                        <FileCheck className="size-5" />
                                      </div>
                                      <div>
                                        <h4 className="text-sm font-bold text-foreground">
                                          {t("uploadedDocsTitle")}
                                        </h4>
                                        <p className="text-xs text-muted-foreground">
                                          {t("reqSegmentDocumentsDesc")}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2.5 self-end sm:self-auto">
                                      {/* Verified count badge */}
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-xs font-semibold px-3 py-1 gap-1.5",
                                          (reviewData.documents || []).length > 0 &&
                                            (reviewData.documents || []).every((d) => d.verified)
                                            ? "border-emerald-500/30 text-emerald-600 bg-emerald-500/10 dark:text-emerald-400"
                                            : "border-amber-500/30 text-amber-600 bg-amber-500/10 dark:text-amber-400",
                                          isRtl && "fa-num"
                                        )}
                                      >
                                        <CheckCircle2 className="size-3.5" />
                                        <span>
                                          {t("docsVerifiedCount", {
                                            verified: (reviewData.documents || []).filter((d) => d.verified).length,
                                            total: (reviewData.documents || []).length,
                                          })}
                                        </span>
                                      </Badge>

                                      {/* Verify All Documents button */}
                                      <Button
                                        type="button"
                                        size="sm"
                                        onClick={handleVerifyAllDocuments}
                                        disabled={
                                          (reviewData.documents || []).length === 0 ||
                                          (reviewData.documents || []).every((d) => d.verified)
                                        }
                                        className="h-8 px-3 rounded-xl text-xs gap-1.5 cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                                      >
                                        <CheckCheck className="size-3.5" />
                                        <span>{t("verifyAllDocs")}</span>
                                      </Button>
                                    </div>
                                  </div>

                                  {/* Documents List (زیر هم و ساده) */}
                                  {(!reviewData.documents || reviewData.documents.length === 0) ? (
                                    <div className="p-8 text-center rounded-2xl border border-dashed border-border/60 bg-muted/10 text-muted-foreground text-xs space-y-2">
                                      <FileText className="size-8 mx-auto opacity-40" />
                                      <p>{t("noDocUploaded")}</p>
                                    </div>
                                  ) : (
                                    <div className="flex flex-col gap-2.5">
                                      {reviewData.documents.map((doc) => {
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
                                              {/* Clickable Small Thumbnail */}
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

                                              {/* Title & File Meta */}
                                              <div className="flex flex-col min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                  <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
                                                    {getLocalizedDocumentTitle(doc, locale)}
                                                  </span>
                                                  {/* Status Badge */}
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

                                            {/* Action Buttons: Preview & Verify Toggle */}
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
                                                onClick={() => handleToggleVerifyDocument(doc.id)}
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
                                  )}
                                </div>
                              )}



                              {/* ========================================= */}
                              {/* SEGMENT 7: COMPENSATION & BENEFITS */}
                              {/* ========================================= */}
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
                                          {formatNumberWithCommas(reviewData.salary || 0)} {t("currencyRials")}
                                        </span>
                                      </div>
                                      <div className="bg-muted/70 dark:bg-slate-800/70 px-3 py-1.5 rounded-xl border border-border/40 flex items-center gap-1.5 shrink-0">
                                        <span className="text-muted-foreground font-medium">{t("compensationSummaryOvertime")}</span>
                                        <span className={cn("font-bold fa-num", reviewData.hasOvertime ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
                                          {reviewData.hasOvertime 
                                            ? (isRtl ? `${reviewData.maxOvertimeHours || 0} ساعت مجاز` : `${reviewData.maxOvertimeHours || 0}h Allowed`)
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
                                          disabled={isFieldReadOnly}
                                          value={formatNumberWithCommas(reviewData.salary)}
                                          onChange={(e) => {
                                            const raw = toAsciiDigits(e.target.value.replace(/,/g, "").replace(/\D/g, ""));
                                            const num = raw ? parseInt(raw, 10) : 0;
                                            setReviewData({ ...reviewData, salary: num });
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
                                            disabled={isFieldReadOnly}
                                            onClick={() => setReviewData({ ...reviewData, salary: preset })}
                                            className={cn(
                                              "h-8 px-2.5 text-[11px] rounded-lg cursor-pointer transition-all",
                                              reviewData.salary === preset
                                                ? "bg-primary/10 text-primary border-primary/40 font-bold"
                                                : "text-muted-foreground hover:text-foreground"
                                            )}
                                          >
                                            <span className="fa-num">{(preset / 10000000).toLocaleString()} {isRtl ? "م تومان" : "M T"}</span>
                                          </Button>
                                        ))}
                                      </div>
                                    </div>

                                    {reviewData.salary && reviewData.salary > 0 ? (
                                      <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 fa-num">
                                        <span>≈</span>
                                        <span className="font-semibold text-foreground">
                                          {formatNumberWithCommas(Math.round(reviewData.salary / 10))} {t("currencyTomans")}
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
                                            disabled={isFieldReadOnly}
                                            onClick={() => setReviewData({ ...reviewData, hasOvertime: true, maxOvertimeHours: reviewData.maxOvertimeHours || 40 })}
                                            className={cn(
                                              "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                                              reviewData.hasOvertime
                                                ? "bg-emerald-600 text-white shadow-xs"
                                                : "text-muted-foreground hover:text-foreground"
                                            )}
                                          >
                                            <CheckCircle2 className="size-3.5" />
                                            <span>{t("overtimeEligible")}</span>
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isFieldReadOnly}
                                            onClick={() => setReviewData({ ...reviewData, hasOvertime: false, maxOvertimeHours: 0 })}
                                            className={cn(
                                              "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                                              !reviewData.hasOvertime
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
                                          {reviewData.hasOvertime && (
                                            <span className="text-[10px] text-primary font-bold fa-num">
                                              {reviewData.maxOvertimeHours || 0} {t("hoursPerMonth")}
                                            </span>
                                          )}
                                        </div>

                                        {reviewData.hasOvertime ? (
                                          <div className="flex flex-col gap-2">
                                            <div className="relative">
                                              <Clock className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                                              <Input
                                                type="number"
                                                min={0}
                                                max={200}
                                                disabled={isFieldReadOnly}
                                                value={reviewData.maxOvertimeHours || ""}
                                                onChange={(e) => {
                                                  const val = parseInt(toAsciiDigits(e.target.value), 10) || 0;
                                                  setReviewData({ ...reviewData, maxOvertimeHours: val });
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
                                                  disabled={isFieldReadOnly}
                                                  onClick={() => setReviewData({ ...reviewData, maxOvertimeHours: hrs })}
                                                  className={cn(
                                                    "px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer fa-num",
                                                    reviewData.maxOvertimeHours === hrs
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
                                        disabled={isFieldReadOnly}
                                        onClick={() => {
                                          const newId = `b-${Date.now()}`;
                                          const list = reviewData.monthlyBonuses || [];
                                          const updatedList = [
                                            ...list,
                                            {
                                              id: newId,
                                              title: isRtl ? "پاداش بهره‌وری و پروژه‌ای" : "Productivity Bonus",
                                              type: "cash" as const,
                                              amount: 20000000,
                                            },
                                          ];
                                          setReviewData({
                                            ...reviewData,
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
                                      {((reviewData.monthlyBonuses && reviewData.monthlyBonuses.length > 0)
                                        ? reviewData.monthlyBonuses
                                        : [
                                            {
                                              id: "b-default",
                                              title: reviewData.monthlyBonusTitle || (isRtl ? "پاداش حسن انجام کار و بهره‌وری" : "Performance & Productivity Bonus"),
                                              type: reviewData.monthlyBonusType === "mission_days" ? ("mission_days" as const) : ("cash" as const),
                                              amount: reviewData.monthlyBonusAmount ?? 25000000,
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
                                                disabled={isFieldReadOnly}
                                                value={bonus.title}
                                                onChange={(e) => {
                                                  const list = [...(reviewData.monthlyBonuses || [])];
                                                  if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                  list[bIdx] = { ...list[bIdx], title: e.target.value };
                                                  setReviewData({
                                                    ...reviewData,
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
                                                    disabled={isFieldReadOnly}
                                                    onClick={() => {
                                                      const list = [...(reviewData.monthlyBonuses || [])];
                                                      if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                      list[bIdx] = { ...list[bIdx], title: presetTitle };
                                                      setReviewData({
                                                        ...reviewData,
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

                                            {(reviewData.monthlyBonuses || []).length > 1 && (
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={isFieldReadOnly}
                                                onClick={() => {
                                                  const list = (reviewData.monthlyBonuses || []).filter((_, idx) => idx !== bIdx);
                                                  setReviewData({
                                                    ...reviewData,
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
                                                  disabled={isFieldReadOnly}
                                                  onClick={() => {
                                                    const list = [...(reviewData.monthlyBonuses || [])];
                                                    if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                    const defaultAmount = list[bIdx].type === "mission_days" ? 25000000 : list[bIdx].amount;
                                                    list[bIdx] = { ...list[bIdx], type: "cash", amount: defaultAmount };
                                                    setReviewData({
                                                      ...reviewData,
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
                                                  disabled={isFieldReadOnly}
                                                  onClick={() => {
                                                    const list = [...(reviewData.monthlyBonuses || [])];
                                                    if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                    const defaultAmount = list[bIdx].type === "cash" ? 3 : list[bIdx].amount;
                                                    list[bIdx] = { ...list[bIdx], type: "mission_days", amount: defaultAmount };
                                                    setReviewData({
                                                      ...reviewData,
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
                                                    disabled={isFieldReadOnly}
                                                    value={formatNumberWithCommas(bonus.amount || 0)}
                                                    onChange={(e) => {
                                                      const raw = toAsciiDigits(e.target.value.replace(/,/g, "").replace(/\D/g, ""));
                                                      const num = raw ? parseInt(raw, 10) : 0;
                                                      const list = [...(reviewData.monthlyBonuses || [])];
                                                      if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                      list[bIdx] = { ...list[bIdx], amount: num };
                                                      setReviewData({
                                                        ...reviewData,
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
                                                      disabled={isFieldReadOnly}
                                                      value={bonus.amount ?? ""}
                                                      onChange={(e) => {
                                                        const num = parseInt(toAsciiDigits(e.target.value), 10) || 0;
                                                        const list = [...(reviewData.monthlyBonuses || [])];
                                                        if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                        list[bIdx] = { ...list[bIdx], amount: num };
                                                        setReviewData({
                                                          ...reviewData,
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
                                                      disabled={isFieldReadOnly || (bonus.amount || 0) <= 0}
                                                      onClick={() => {
                                                        const list = [...(reviewData.monthlyBonuses || [])];
                                                        if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                        list[bIdx] = { ...list[bIdx], amount: Math.max(0, (list[bIdx].amount || 0) - 1) };
                                                        setReviewData({ ...reviewData, monthlyBonuses: list, monthlyBonusAmount: list[0]?.amount });
                                                      }}
                                                      className="size-9 rounded-lg border border-border/40 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-40"
                                                    >
                                                      <Minus className="size-3.5" />
                                                    </button>
                                                    <button
                                                      type="button"
                                                      disabled={isFieldReadOnly}
                                                      onClick={() => {
                                                        const list = [...(reviewData.monthlyBonuses || [])];
                                                        if (!list[bIdx]) list[bIdx] = { ...bonus };
                                                        list[bIdx] = { ...list[bIdx], amount: (list[bIdx].amount || 0) + 1 };
                                                        setReviewData({ ...reviewData, monthlyBonuses: list, monthlyBonusAmount: list[0]?.amount });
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
                            </fieldset>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Detail Action Footer */}
                <div className="rounded-[24px] border border-border/50 bg-background/80 p-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedReqId(null);
                        setReviewData(null);
                      }}
                      className="h-9 px-3 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="size-3.5 rtl:rotate-180" />
                      <span>{isRtl ? "بازگشت" : "Back"}</span>
                    </Button>

                    {reviewData.status !== "rejected" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setRejectReason("");
                          setRejectModalOpen(true);
                        }}
                        className="h-9 px-3 rounded-xl text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 gap-1 cursor-pointer"
                      >
                        <UserX className="size-3.5" />
                        <span>{t("rejectBtn")}</span>
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteRequest(reviewData.id, reviewData.name)}
                      disabled={actionLoadingId === reviewData.id}
                      className="h-9 px-3 rounded-xl text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 gap-1.5 cursor-pointer border border-rose-200/50 dark:border-rose-900/50"
                    >
                      <Trash2 className="size-3.5" />
                      <span>{isRtl ? "حذف از صف" : "Delete"}</span>
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {reviewData.requestType === "form_submission" ? (
                      reviewData.status === "pending" && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleApproveAdmin}
                          disabled={actionLoadingId === reviewData.id}
                          className="h-9 px-4 rounded-xl text-xs font-bold gap-2 cursor-pointer bg-primary hover:bg-primary/90 text-white shadow-xs"
                        >
                          {actionLoadingId === reviewData.id ? (
                            <RotateCw className="size-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="size-3.5" />
                          )}
                          <span>{isRtl ? "تأیید درخواست فرم" : "Approve Form Request"}</span>
                        </Button>
                      )
                    ) : reviewData.requestType === "service_request" ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleOpenDispatchModal(reviewData)}
                        className="h-9 px-4 rounded-xl text-xs font-bold gap-2 cursor-pointer bg-primary hover:bg-primary/90 text-white shadow-xs"
                      >
                        <Send className="size-3.5" />
                        <span>
                          {reviewData.status === "approved" || reviewData.status === "active"
                            ? isRtl ? "ارسال مجدد یا تغییر مجری" : "Re-dispatch Email"
                            : isRtl ? "تأیید و ارجاع دستور کار" : "Approve & Dispatch Work"}
                        </span>
                      </Button>
                    ) : (
                      <>
                        {reviewData.status !== "rejected" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleSaveProfileChanges}
                            disabled={isSaving}
                            className="h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer border-border/60 hover:bg-background"
                          >
                            <Save className="size-3.5 text-muted-foreground" />
                            <span>{t("saveChangesOnly")}</span>
                          </Button>
                        )}
                        {reviewData.status !== "active" ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleApproveAdmin}
                            disabled={actionLoadingId === reviewData.id}
                            className="h-9 px-4 rounded-xl text-xs font-bold gap-2 cursor-pointer bg-primary hover:bg-primary/90 text-white shadow-xs"
                          >
                            {actionLoadingId === reviewData.id ? (
                              <RotateCw className="size-3.5 animate-spin" />
                            ) : (
                              <ShieldCheck className="size-3.5" />
                            )}
                            <span>
                              {reviewData.requestType === "edit_profile"
                                ? isRtl
                                  ? "تأیید و اعمال تغییرات در پروفایل"
                                  : "Approve & Apply Changes"
                                : t("approveAdminBtn")}
                            </span>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={handleResendCredentials}
                            disabled={actionLoadingId === reviewData.id}
                            className="h-9 px-3.5 rounded-xl text-xs font-medium gap-1.5 cursor-pointer"
                          >
                            <Send className="size-3.5" />
                            <span>{t("resendCredentialsBtn")}</span>
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
        </div>
      ) : null}

      {/* ─── Fullscreen Lightbox Modal ─────────────────────────────── */}
      {lightboxDoc && (
        <div
          className="fixed inset-0 z-[150] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-150"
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

      {/* ─── Rejection Reason Dialog ───────────────────────────────────────── */}
      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2 text-rose-600">
              <UserX className="size-5" />
              <span>{t("rejectReasonTitle")}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {reviewData?.email}
            </DialogDescription>
          </DialogHeader>

          <div className="py-2 space-y-2">
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={t("rejectReasonPlaceholder")}
              rows={4}
              className="text-xs resize-none"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRejectModalOpen(false)}
              disabled={isRejecting}
              className="text-xs"
            >
              {t("cancelBtn")}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleConfirmReject}
              disabled={isRejecting}
              className="text-xs font-semibold"
            >
              {isRejecting ? t("submitting") : t("confirmRejectBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Service Request Dispatch Dialog ─────────────────────────────────── */}
      <Dialog open={dispatchModalOpen} onOpenChange={setDispatchModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2 text-foreground">
              <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Send className="size-4" />
              </div>
              <span>
                {isRtl ? "تأیید و ارجاع درخواست سازمانی (صدور دستور کار رسمی)" : "Approve & Dispatch Service Request"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap pt-1">
              <span>
                {isRtl ? "متقاضی: " : "Requester: "}
                <strong className="text-foreground">
                  {reviewData?.fullNameFa || reviewData?.fullName || reviewData?.name || reviewData?.email}
                </strong>
              </span>
              <span>•</span>
              <span>
                {isRtl ? "کد رهگیری: " : "Tracking Ref: "}
                <strong className="font-mono text-primary">{reviewData?.id}</strong>
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="py-2 space-y-4">
            {/* Row 1: Assignee and Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <UserCheck className="size-3.5 text-primary" />
                  <span>{isRtl ? "همکار مسئول و مجری کار:" : "Responsible Assignee:"}</span>
                </Label>
                <Combobox
                  value={dispatchAssignedUserId}
                  onChange={handleAssigneeChange}
                  options={filterActivePersonnel(users)
                    .sort((a, b) => (a.department || "").localeCompare(b.department || "", isRtl ? "fa" : "en"))
                    .map((u) => ({
                      value: u.id,
                      label: `${u.name || u.fullNameFa || u.fullName || u.email}`,
                      group: (u.department || "").trim() || (isRtl ? "سایر بخش‌ها" : "Other Departments"),
                      hint: u.jobTitle || u.role || undefined,
                      searchTerms: [u.name || "", u.fullNameFa || "", u.fullName || "", u.email || "", u.department || "", u.jobTitle || ""],
                    }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-amber-500" />
                  <span>{isRtl ? "درجه اولویت و فوریت اقدام:" : "Priority Level:"}</span>
                </Label>
                <Combobox
                  value={dispatchPriority}
                  onChange={(v) => setDispatchPriority(v as any)}
                  options={[
                    { value: "normal", label: isRtl ? "عادی (Normal)" : "Normal" },
                    { value: "high", label: isRtl ? "فوری (High)" : "High" },
                    { value: "urgent", label: isRtl ? "اضطراری (Urgent)" : "Urgent" },
                  ]}
                />
              </div>
            </div>

            {/* Row 2: Recipient Email & Subject */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Mail className="size-3.5 text-primary" />
                  <span>{isRtl ? "آدرس ایمیل گیرنده ابلاغ:" : "Recipient Email:"}</span>
                </Label>
                <Input
                  format="email"
                  value={dispatchEmailTo}
                  onChange={(e) => setDispatchEmailTo(e.target.value)}
                  placeholder="user@esp.ir"
                  dir="ltr"
                  className="h-10 text-xs font-mono rounded-xl border-border/70"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  {isRtl ? "عنوان نامه و موضوع ایمیل:" : "Email Subject:"}
                </Label>
                <Input
                  value={dispatchEmailSubject}
                  onChange={(e) => setDispatchEmailSubject(e.target.value)}
                  className="h-10 text-xs rounded-xl border-border/70"
                />
              </div>
            </div>

            {/* Row 3: Dispatch Email Body */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-bold text-foreground">
                  {isRtl ? "متن آماده نامه رسمی ابلاغ به مسئول (قابل ویرایش):" : "Official Dispatch Letter Body (Editable):"}
                </Label>
                <span className="text-[10px] text-muted-foreground">
                  {isRtl ? "امضای رسمی ESP CORE خودکار درج می‌شود" : "ESP CORE signature automatically attached"}
                </span>
              </div>
              <Textarea
                value={dispatchEmailBody}
                onChange={(e) => setDispatchEmailBody(e.target.value)}
                rows={8}
                className="text-xs leading-relaxed font-sans rounded-xl resize-y border-border/70 bg-muted/20"
              />
            </div>

            {/* Row 4: Manager Note */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                {isRtl ? "یادداشت / دستور ویژه مدیر (در سامانه ثبت می‌شود):" : "Manager Note / Special Instruction:"}
              </Label>
              <Input
                value={dispatchManagerNote}
                onChange={(e) => setDispatchManagerNote(e.target.value)}
                placeholder={isRtl ? "مثال: هماهنگی قبلی انجام شده، حداکثر ظرف ۴۸ ساعت آینده پیگیری و تحویل گردد." : "e.g. Please process within 48 hours."}
                className="h-10 text-xs rounded-xl border-border/70"
              />
            </div>

            {/* Row 5: ESP CORE Signature Preview */}
            <div className="p-3 rounded-xl bg-slate-900/5 dark:bg-slate-900/40 border border-border/60 text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 text-foreground font-bold text-[11px]">
                <Sparkles className="size-3.5 text-primary" />
                <span>{isRtl ? "پیش‌نمایش امضای سیستمی و هویت سازمانی ESP CORE:" : "ESP CORE Official System Signature Preview:"}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-background/80 border border-border/40 text-[10px] space-y-0.5 select-none font-sans">
                <div className="text-primary font-bold">⚙️ ESP CORE | سامانه جامع فرآیندها و هسته مرکزی یورو اسلات پارس</div>
                <div className="text-foreground/80 font-mono">Euroslot Pars Core Enterprise Operations & Workflow System</div>
                <div className="text-muted-foreground pt-0.5 border-t border-border/30 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span>{isRtl ? "📞 خط مستقیم داخلی" : "Direct Extension"}</span>
                  <span>🌐 پورتال: https://core.esp.ir</span>
                  <span>📌 شناسه پیگیری: {reviewData?.id || "ESP-REQ-xxx"}</span>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/50">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDispatchModalOpen(false)}
              disabled={isDispatching}
              className="text-xs rounded-xl"
            >
              {t("cancelBtn")}
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleConfirmDispatch}
              disabled={isDispatching}
              className="text-xs font-semibold rounded-xl bg-primary hover:bg-primary/90 text-white gap-2 shadow-xs cursor-pointer"
            >
              {isDispatching ? (
                <>
                  <RotateCw className="size-3.5 animate-spin" />
                  <span>{isRtl ? "در حال ثبت و ارسال ایمیل..." : "Dispatching Email..."}</span>
                </>
              ) : (
                <>
                  <Send className="size-3.5" />
                  <span>{isRtl ? "تأیید درخواست و ارسال رسمی ایمیل ابلاغ" : "Approve & Dispatch Email"}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
