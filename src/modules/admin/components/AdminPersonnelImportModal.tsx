// src/modules/admin/components/AdminPersonnelImportModal.tsx
"use client";

import React, { useState, useMemo, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { UploadSimple as Upload, FileXls as FileSpreadsheet, FileCode as FileJson, CheckCircle as CheckCircle2, Warning as AlertTriangle, MagnifyingGlass as Search, DownloadSimple as Download, UserPlus, SpinnerGap as Loader2, ArrowCounterClockwise as RotateCcw, Sparkle as Sparkles, CaretDown as ChevronDown, CaretUp as ChevronUp, Database, ShieldWarning as ShieldAlert, Equals as Equal, Check as CopyCheck, GitDiff as GitCompareArrows, PlusCircle, Eye, EyeSlash as EyeOff, Check } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api } from "@/services";
import type { User } from "../types/admin.types";
import {
  parsePersonnelFile,
  downloadPersonnelTemplate,
} from "../utils/personnel-excel";

interface AdminPersonnelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingUsers: User[];
  onImportSuccess: (updatedUsers: User[]) => void;
}

type FieldChoice = "excel" | "db";
type RowStatus = "conflict" | "fill_only" | "create" | "identical";
type StatusFilter = "all" | RowStatus | "has_new_fields";

interface ComparableFieldDef {
  key: keyof User | string;
  labelFa: string;
  labelEn: string;
  fallbackKeys?: (keyof User | string)[];
  companionKeys?: (keyof User | string)[];
}

const COMPARABLE_FIELDS: ComparableFieldDef[] = [
  {
    key: "personnelCode",
    labelFa: "کد پرسنلی",
    labelEn: "Personnel Code",
    fallbackKeys: ["employeeId"],
    companionKeys: ["employeeId"],
  },
  { key: "personnelCodeEsp" as keyof User, labelFa: "کد پرسنلی ESP", labelEn: "Personnel Code (ESP)" },
  { key: "personnelCodeNpc" as keyof User, labelFa: "کد پرسنلی NPC", labelEn: "Personnel Code (NPC)" },
  { key: "firstNameFa", labelFa: "نام (فارسی)", labelEn: "First Name (FA)" },
  { key: "lastNameFa", labelFa: "نام خانوادگی (فارسی)", labelEn: "Last Name (FA)" },
  {
    key: "fullNameFa",
    labelFa: "نام کامل (فارسی)",
    labelEn: "Full Name (FA)",
    fallbackKeys: ["name"],
    companionKeys: ["name"],
  },
  { key: "firstName", labelFa: "نام (انگلیسی)", labelEn: "First Name (EN)" },
  { key: "lastName", labelFa: "نام خانوادگی (انگلیسی)", labelEn: "Last Name (EN)" },
  { key: "fullName", labelFa: "نام کامل (انگلیسی)", labelEn: "Full Name (EN)" },
  {
    key: "fatherNameFa",
    labelFa: "نام پدر (فارسی)",
    labelEn: "Father Name (FA)",
    fallbackKeys: ["fatherName"],
    companionKeys: ["fatherName"],
  },
  { key: "fatherNameEn", labelFa: "نام پدر (انگلیسی)", labelEn: "Father Name (EN)" },
  { key: "email", labelFa: "ایمیل سازمانی", labelEn: "Email" },
  { key: "nationalId", labelFa: "کد ملی", labelEn: "National ID" },
  {
    key: "mobile",
    labelFa: "شماره موبایل",
    labelEn: "Mobile Phone",
    fallbackKeys: ["phone"],
  },
  { key: "phone", labelFa: "تلفن ثابت", labelEn: "Phone" },
  { key: "extensionNumber", labelFa: "شماره داخلی", labelEn: "Extension" },
  { key: "address" as keyof User, labelFa: "نشانی", labelEn: "Address" },
  { key: "gender", labelFa: "جنسیت", labelEn: "Gender" },
  { key: "maritalStatus", labelFa: "وضعیت تاهل", labelEn: "Marital Status" },
  { key: "childrenCount", labelFa: "تعداد فرزند", labelEn: "Children Count" },
  { key: "birthDate", labelFa: "تاریخ تولد", labelEn: "Birth Date" },
  {
    key: "birthPlaceFa",
    labelFa: "محل تولد (فارسی)",
    labelEn: "Birth Place (FA)",
    fallbackKeys: ["birthPlace"],
    companionKeys: ["birthPlace"],
  },
  { key: "birthPlaceEn", labelFa: "محل تولد (انگلیسی)", labelEn: "Birth Place (EN)" },
  {
    key: "militaryStatus",
    labelFa: "وضعیت نظام وظیفه",
    labelEn: "Military Status",
    fallbackKeys: ["militaryDuty"],
    companionKeys: ["militaryDuty"],
  },
  { key: "role", labelFa: "نقش سیستمی", labelEn: "System Role" },
  { key: "status", labelFa: "وضعیت آنلاین", labelEn: "Status" },
  { key: "accountStatus", labelFa: "وضعیت حساب", labelEn: "Account Status" },
  { key: "employmentStatus", labelFa: "وضعیت اشتغال", labelEn: "Employment Status" },
  { key: "company", labelFa: "شرکت", labelEn: "Company" },
  { key: "companyId", labelFa: "شناسه شرکت", labelEn: "Company ID" },
  {
    key: "department",
    labelFa: "واحد / دپارتمان",
    labelEn: "Department",
    fallbackKeys: ["departmentFa"],
    companionKeys: ["departmentId", "departmentFa", "departmentEn"],
  },
  { key: "unit", labelFa: "واحد", labelEn: "Unit" },
  { key: "subUnit", labelFa: "زیرواحد", labelEn: "Sub-unit" },
  {
    key: "jobTitle",
    labelFa: "عنوان شغلی",
    labelEn: "Job Title",
    fallbackKeys: ["jobTitleFa"],
    companionKeys: ["jobTitleFa", "jobTitleEn"],
  },
  { key: "jobTitleEn", labelFa: "عنوان شغلی (انگلیسی)", labelEn: "Job Title (EN)" },
  {
    key: "jobPosition",
    labelFa: "سمت در چارت سازمانی",
    labelEn: "Org Chart Position",
    companionKeys: ["jobPositionEn", "orgPositionId", "orgPositionCode"],
  },
  { key: "positionLevel", labelFa: "رده سازمانی", labelEn: "Position Level" },
  {
    key: "directManager",
    labelFa: "مدیر مستقیم",
    labelEn: "Direct Manager",
    fallbackKeys: ["manager"],
    companionKeys: ["manager"],
  },
  { key: "workLocation", labelFa: "محل استقرار", labelEn: "Work Location" },
  { key: "floor", labelFa: "طبقه / محل اتاق", labelEn: "Floor / Room" },
  {
    key: "joinedAt",
    labelFa: "تاریخ شروع همکاری",
    labelEn: "Join Date",
    fallbackKeys: ["employmentDate", "joinDate"],
    companionKeys: ["employmentDate", "joinDate"],
  },
  { key: "daysInCompany", labelFa: "روزهای حضور در شرکت", labelEn: "Days in Company" },
  { key: "contractType", labelFa: "نوع قرارداد", labelEn: "Contract Type" },
  {
    key: "education",
    labelFa: "مدرک تحصیلی",
    labelEn: "Education Degree",
    fallbackKeys: ["educationDegree"],
    companionKeys: ["educationDegree", "educationDegreeEn"],
  },
  {
    key: "fieldOfStudy",
    labelFa: "رشته تحصیلی",
    labelEn: "Field of Study",
    fallbackKeys: ["educationField"],
    companionKeys: ["educationField", "educationFieldEn"],
  },
  {
    key: "university",
    labelFa: "دانشگاه",
    labelEn: "University",
    companionKeys: ["universityEn"],
  },
  {
    key: "graduationDate",
    labelFa: "سال / تاریخ فارغ‌التحصیلی",
    labelEn: "Graduation Date",
    fallbackKeys: ["graduationYear"],
    companionKeys: ["graduationYear"],
  },
  { key: "insuranceType", labelFa: "نوع بیمه", labelEn: "Insurance Type" },
  {
    key: "insuranceCode",
    labelFa: "کد / شماره بیمه",
    labelEn: "Insurance Code",
    fallbackKeys: ["insuranceNumber"],
    companionKeys: ["insuranceNumber"],
  },
  { key: "supplementaryPlan", labelFa: "طرح بیمه تکمیلی", labelEn: "Supplementary Plan" },
  { key: "supplementaryProvider", labelFa: "شرکت بیمه تکمیلی", labelEn: "Supplementary Provider" },
  { key: "insuranceValidUntil", labelFa: "تاریخ اعتبار بیمه", labelEn: "Insurance Valid Until" },
  { key: "bankAccount", labelFa: "شماره حساب بانکی", labelEn: "Bank Account" },
  { key: "shebaNumber", labelFa: "شماره شبا", labelEn: "IBAN (Sheba)" },
  { key: "salary", labelFa: "حقوق پایه", labelEn: "Base Salary" },
  { key: "hasOvertime", labelFa: "امکان اضافه‌کار", labelEn: "Has Overtime" },
  { key: "maxOvertimeHours", labelFa: "سقف ساعت اضافه‌کار", labelEn: "Max Overtime Hours" },
  { key: "monthlyBonusType", labelFa: "نوع پاداش ماهانه", labelEn: "Monthly Bonus Type" },
  { key: "monthlyBonusAmount", labelFa: "مبلغ / میزان پاداش", labelEn: "Monthly Bonus Amount" },
  { key: "monthlyBonusTitle", labelFa: "عنوان پاداش", labelEn: "Monthly Bonus Title" },
  { key: "score", labelFa: "امتیاز عملکرد", labelEn: "Score" },
  { key: "duties", labelFa: "شرح وظایف", labelEn: "Duties" },
  { key: "skills", labelFa: "مهارت‌ها", labelEn: "Skills" },
];

const IGNORED_EXTRA_KEYS = new Set<string>([
  "id",
  "name",
  "employeeId",
  "manager",
  "militaryDuty",
  "birthPlace",
  "fatherName",
  "departmentFa",
  "departmentEn",
  "departmentId",
  "jobTitleFa",
  "jobPositionEn",
  "orgPositionId",
  "orgPositionCode",
  "educationDegree",
  "educationDegreeEn",
  "educationField",
  "educationFieldEn",
  "universityEn",
  "graduationYear",
  "employmentDate",
  "joinDate",
  "insuranceNumber",
  "password",
  "avatar",
  "user",
]);

interface FieldDiffItem {
  key: string;
  label: string;
  kind: "conflict" | "fill_empty" | "unchanged";
  dbValue: string;
  excelValue: string;
  rawExcelValue: unknown;
  companionKeys?: string[];
}

interface AnalyzedRow {
  rowIndex: number;
  item: Partial<User>;
  existingUser?: User;
  matchedUsers: User[];
  identityConflict: boolean;
  isDuplicateInFile: boolean;
  diffs: FieldDiffItem[];
  unchangedFields: FieldDiffItem[];
  conflictCount: number;
  fillEmptyCount: number;
  status: RowStatus;
}

function toAsciiDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function isNonEmptyVal(val: unknown): boolean {
  if (val === undefined || val === null) return false;
  if (Array.isArray(val)) return val.length > 0;
  return String(val).trim() !== "";
}

function getRawFieldValue(
  record: Partial<User> | User | undefined,
  def: ComparableFieldDef
): unknown {
  if (!record) return undefined;
  const rec = record as Record<string, unknown>;
  const primary = rec[String(def.key)];
  if (isNonEmptyVal(primary)) {
    return primary;
  }
  if (def.fallbackKeys) {
    for (const fk of def.fallbackKeys) {
      const val = rec[String(fk)];
      if (isNonEmptyVal(val)) {
        return val;
      }
    }
  }
  return undefined;
}

function formatDisplayValue(val: unknown, isRtl: boolean): string {
  if (val === undefined || val === null) return "";
  if (typeof val === "boolean") {
    return val ? (isRtl ? "بله" : "Yes") : isRtl ? "خیر" : "No";
  }
  if (typeof val === "number") {
    if (!Number.isFinite(val)) return "";
    return val.toLocaleString("en-US");
  }
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (item && typeof item === "object" && "name" in item) {
          const obj = item as { name?: unknown; rate?: unknown };
          return obj.rate !== undefined ? `${obj.name} (${obj.rate})` : String(obj.name || "");
        }
        return String(item ?? "");
      })
      .filter(Boolean)
      .join(" | ");
  }
  if (typeof val === "object") {
    return JSON.stringify(val);
  }
  return String(val).trim();
}

function normalizeForCompare(val: unknown): string {
  if (val === undefined || val === null) return "";
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") {
    return Number.isFinite(val) ? String(val) : "";
  }
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (item && typeof item === "object" && "name" in item) {
          return String((item as { name?: unknown }).name ?? "");
        }
        return String(item ?? "");
      })
      .map((s) => toAsciiDigits(s).trim().toLowerCase())
      .filter(Boolean)
      .join("|");
  }
  return toAsciiDigits(String(val)).trim().replace(/\s+/g, " ").toLowerCase();
}

function findMatchedUsers(item: Partial<User>, existingUsers: User[]): User[] {
  const matches = new Map<string, User>();
  const uId = String(item.id || "").trim();
  const email = String(item.email || "").trim().toLowerCase();
  const natId = toAsciiDigits(String(item.nationalId || "")).trim();
  const empId = toAsciiDigits(
    String(item.personnelCode || item.employeeId || "")
  ).trim();

  for (const u of existingUsers) {
    const uNat = toAsciiDigits(String(u.nationalId || "")).trim();
    const uEmp = toAsciiDigits(String(u.personnelCode || u.employeeId || "")).trim();
    const uEmail = String(u.email || "").trim().toLowerCase();

    const matchedById = Boolean(uId && u.id === uId);
    const matchedByEmail = Boolean(email && uEmail === email);
    const matchedByNat = Boolean(natId && uNat === natId);
    const matchedByEmp = Boolean(empId && uEmp === empId);

    if (matchedById || matchedByEmail || matchedByNat || matchedByEmp) {
      matches.set(u.id, u);
    }
  }

  return Array.from(matches.values());
}

export function AdminPersonnelImportModal({
  isOpen,
  onClose,
  existingUsers,
  onImportSuccess,
}: AdminPersonnelImportModalProps) {
  const t = useTranslations("Admin");
  const locale = useLocale();
  const isRtl = locale === "fa";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedUsers, setParsedUsers] = useState<Partial<User>[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [showUnchangedCols, setShowUnchangedCols] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Per-row & per-field selection state (DEFAULT ALWAYS = "db")
  const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({});
  const [fieldResolutions, setFieldResolutions] = useState<
    Record<number, Record<string, FieldChoice>>
  >({});
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});
  const [targetMatchOverrides, setTargetMatchOverrides] = useState<
    Record<number, string>
  >({});

  // Final overwrite confirmation dialog state
  const [isFinalConfirmOpen, setIsFinalConfirmOpen] = useState(false);
  const [acknowledgeOverwrite, setAcknowledgeOverwrite] = useState(false);

  const resetAllState = () => {
    setSelectedFile(null);
    setParsedUsers([]);
    setParseErrors([]);
    setSearchQuery("");
    setStatusFilter("all");
    setShowUnchangedCols(false);
    setIsParsing(false);
    setSelectedRows({});
    setFieldResolutions({});
    setExpandedRows({});
    setTargetMatchOverrides({});
    setIsFinalConfirmOpen(false);
    setAcknowledgeOverwrite(false);
  };

  // Reset state on close
  const handleClose = () => {
    if (isSaving) return;
    resetAllState();
    onClose();
  };

  // Detailed field-by-field & identity analysis against existing DB users
  const analysis = useMemo(() => {
    const emailCounts = new Map<string, number>();
    const natCounts = new Map<string, number>();
    const empCounts = new Map<string, number>();

    for (const item of parsedUsers) {
      const email = String(item.email || "").trim().toLowerCase();
      const nat = toAsciiDigits(String(item.nationalId || "")).trim();
      const emp = toAsciiDigits(
        String(item.personnelCode || item.employeeId || "")
      ).trim();
      if (email) emailCounts.set(email, (emailCounts.get(email) || 0) + 1);
      if (nat) natCounts.set(nat, (natCounts.get(nat) || 0) + 1);
      if (emp) empCounts.set(emp, (empCounts.get(emp) || 0) + 1);
    }

    let conflictRowCount = 0;
    let fillOnlyRowCount = 0;
    let createCount = 0;
    let identicalCount = 0;
    let totalConflictFields = 0;
    let totalFillEmptyFields = 0;
    let rowsWithNewFieldsCount = 0;
    let identityConflictRowCount = 0;
    let duplicateFileRowCount = 0;

    const coveredKeySet = new Set<string>(
      COMPARABLE_FIELDS.map((f) => String(f.key))
    );

    const classified: AnalyzedRow[] = parsedUsers.map((item, rowIndex) => {
      const matchedUsers = findMatchedUsers(item, existingUsers);
      const overrideId = targetMatchOverrides[rowIndex];
      const existingMatch = overrideId
        ? matchedUsers.find((u) => u.id === overrideId) || matchedUsers[0]
        : matchedUsers[0];

      const email = String(item.email || "").trim().toLowerCase();
      const nat = toAsciiDigits(String(item.nationalId || "")).trim();
      const emp = toAsciiDigits(
        String(item.personnelCode || item.employeeId || "")
      ).trim();

      const isDuplicateInFile =
        (Boolean(email) && (emailCounts.get(email) || 0) > 1) ||
        (Boolean(nat) && (natCounts.get(nat) || 0) > 1) ||
        (Boolean(emp) && (empCounts.get(emp) || 0) > 1);

      const identityConflict = matchedUsers.length > 1;
      if (identityConflict) identityConflictRowCount++;
      if (isDuplicateInFile) duplicateFileRowCount++;

      const diffs: FieldDiffItem[] = [];
      const unchangedFields: FieldDiffItem[] = [];
      let conflictCount = 0;
      let fillEmptyCount = 0;

      if (existingMatch) {
        const dynamicFields: ComparableFieldDef[] = [...COMPARABLE_FIELDS];
        const recItem = item as Record<string, unknown>;
        for (const extraKey of Object.keys(recItem)) {
          if (coveredKeySet.has(extraKey) || IGNORED_EXTRA_KEYS.has(extraKey)) {
            continue;
          }
          if (!isNonEmptyVal(recItem[extraKey])) continue;
          dynamicFields.push({
            key: extraKey,
            labelFa: extraKey,
            labelEn: extraKey,
          });
        }

        for (const def of dynamicFields) {
          const rawExcel = getRawFieldValue(item, def);
          const excelNorm = normalizeForCompare(rawExcel);
          const rawDb = getRawFieldValue(existingMatch, def);
          const dbNorm = normalizeForCompare(rawDb);

          const fieldKeyStr = String(def.key);
          const labelStr = isRtl ? def.labelFa : def.labelEn;

          if (!excelNorm) {
            if (dbNorm) {
              unchangedFields.push({
                key: fieldKeyStr,
                label: labelStr,
                kind: "unchanged",
                dbValue: formatDisplayValue(rawDb, isRtl),
                excelValue: "",
                rawExcelValue: undefined,
                companionKeys: def.companionKeys?.map(String),
              });
            }
            continue;
          }

          if (dbNorm === excelNorm) {
            unchangedFields.push({
              key: fieldKeyStr,
              label: labelStr,
              kind: "unchanged",
              dbValue: formatDisplayValue(rawDb, isRtl),
              excelValue: formatDisplayValue(rawExcel, isRtl),
              rawExcelValue: rawExcel,
              companionKeys: def.companionKeys?.map(String),
            });
            continue;
          }

          const kind: "conflict" | "fill_empty" =
            dbNorm === "" ? "fill_empty" : "conflict";
          if (kind === "conflict") conflictCount++;
          else fillEmptyCount++;

          diffs.push({
            key: fieldKeyStr,
            label: labelStr,
            kind,
            dbValue: formatDisplayValue(rawDb, isRtl),
            excelValue: formatDisplayValue(rawExcel, isRtl),
            rawExcelValue: rawExcel,
            companionKeys: def.companionKeys?.map(String),
          });
        }
      }

      totalConflictFields += conflictCount;
      totalFillEmptyFields += fillEmptyCount;
      if (fillEmptyCount > 0) rowsWithNewFieldsCount++;

      let status: RowStatus;
      if (!existingMatch) {
        status = "create";
        createCount++;
      } else if (conflictCount > 0 || identityConflict || isDuplicateInFile) {
        status = "conflict";
        conflictRowCount++;
      } else if (fillEmptyCount > 0) {
        status = "fill_only";
        fillOnlyRowCount++;
      } else {
        status = "identical";
        identicalCount++;
      }

      return {
        rowIndex,
        item,
        existingUser: existingMatch,
        matchedUsers,
        identityConflict,
        isDuplicateInFile,
        diffs,
        unchangedFields,
        conflictCount,
        fillEmptyCount,
        status,
      };
    });

    return {
      total: parsedUsers.length,
      updateCount: conflictRowCount + fillOnlyRowCount + identicalCount,
      conflictRowCount,
      fillOnlyRowCount,
      rowsWithNewFieldsCount,
      createCount,
      identicalCount,
      totalConflictFields,
      totalFillEmptyFields,
      identityConflictRowCount,
      duplicateFileRowCount,
      classified,
    };
  }, [parsedUsers, existingUsers, targetMatchOverrides, isRtl]);

  // Initialize default selection & resolutions whenever a new file is parsed (DEFAULT ALWAYS = "db")
  const initializeReviewState = (
    rows: Partial<User>[],
    dbUsers: User[]
  ) => {
    const nextSelected: Record<number, boolean> = {};
    const nextExpanded: Record<number, boolean> = {};
    const nextResolutions: Record<number, Record<string, FieldChoice>> = {};
    let autoExpandedCount = 0;

    rows.forEach((item, idx) => {
      const matched = findMatchedUsers(item, dbUsers);
      const existingMatch = matched[0];
      let hasDiff = false;

      if (existingMatch) {
        nextResolutions[idx] = {};
        for (const def of COMPARABLE_FIELDS) {
          const rawExcel = getRawFieldValue(item, def);
          const excelNorm = normalizeForCompare(rawExcel);
          if (!excelNorm) continue;
          const rawDb = getRawFieldValue(existingMatch, def);
          const dbNorm = normalizeForCompare(rawDb);
          if (dbNorm !== excelNorm) {
            hasDiff = true;
            // Safe default: ALWAYS keep existing DB value until user explicitly chooses Excel
            nextResolutions[idx][String(def.key)] = "db";
          }
        }
      }

      // Existing users with diffs start enabled at row level so field-level approvals work in 1 click,
      // while identical users & brand-new users start unchecked until explicitly approved.
      nextSelected[idx] = Boolean(existingMatch && hasDiff);

      // Auto-expand up to the first 8 rows that have conflicts or new-for-DB fields
      if (hasDiff && autoExpandedCount < 8) {
        nextExpanded[idx] = true;
        autoExpandedCount++;
      }
    });

    setSelectedRows(nextSelected);
    setFieldResolutions(nextResolutions);
    setExpandedRows(nextExpanded);
    setTargetMatchOverrides({});
    setStatusFilter("all");
  };

  // Filtered rows in review view
  const filteredClassified = useMemo(() => {
    return analysis.classified.filter((row) => {
      if (statusFilter === "has_new_fields") {
        if (row.fillEmptyCount === 0) return false;
      } else if (statusFilter !== "all" && row.status !== statusFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      const { item, existingUser } = row;
      const name = (
        item.fullNameFa ||
        item.name ||
        item.fullName ||
        existingUser?.fullNameFa ||
        existingUser?.name ||
        ""
      ).toLowerCase();
      const email = (item.email || existingUser?.email || "").toLowerCase();
      const natId = String(item.nationalId || existingUser?.nationalId || "");
      const dept = (item.department || existingUser?.department || "").toLowerCase();
      const job = (item.jobTitle || item.jobPosition || existingUser?.jobTitle || "").toLowerCase();
      return (
        name.includes(q) ||
        email.includes(q) ||
        natId.includes(q) ||
        dept.includes(q) ||
        job.includes(q)
      );
    });
  }, [analysis.classified, statusFilter, searchQuery]);

  // Safe DB default for any field resolution
  const getFieldChoice = (rowIndex: number, fieldKey: string): FieldChoice => {
    return fieldResolutions[rowIndex]?.[fieldKey] || "db";
  };

  const setFieldChoice = (
    rowIndex: number,
    fieldKey: string,
    choice: FieldChoice
  ) => {
    setFieldResolutions((prev) => ({
      ...prev,
      [rowIndex]: {
        ...(prev[rowIndex] || {}),
        [fieldKey]: choice,
      },
    }));
    if (choice === "excel") {
      setSelectedRows((prev) => ({ ...prev, [rowIndex]: true }));
    }
  };

  // Global bulk decision helpers by field kind ("conflict" | "fill_empty" | "all")
  const handleApplyChoiceByKind = (
    targetKind: "conflict" | "fill_empty" | "all",
    choice: FieldChoice
  ) => {
    const activatedRows: Record<number, boolean> = {};
    setFieldResolutions((prev) => {
      const next: Record<number, Record<string, FieldChoice>> = { ...prev };
      for (const row of analysis.classified) {
        if (!row.existingUser || row.diffs.length === 0) continue;
        const rowMap = { ...(next[row.rowIndex] || {}) };
        let changed = false;
        for (const diff of row.diffs) {
          if (targetKind === "all" || diff.kind === targetKind) {
            rowMap[diff.key] = choice;
            changed = true;
          }
        }
        if (changed && choice === "excel") {
          activatedRows[row.rowIndex] = true;
        }
        next[row.rowIndex] = rowMap;
      }
      return next;
    });
    if (choice === "excel" && Object.keys(activatedRows).length > 0) {
      setSelectedRows((prev) => ({ ...prev, ...activatedRows }));
    }
  };

  const handleSetRowChoiceByKind = (
    rowIndex: number,
    targetKind: "conflict" | "fill_empty",
    choice: FieldChoice
  ) => {
    const row = analysis.classified.find((r) => r.rowIndex === rowIndex);
    if (!row) return;
    setFieldResolutions((prev) => {
      const rowMap = { ...(prev[rowIndex] || {}) };
      for (const diff of row.diffs) {
        if (diff.kind === targetKind) {
          rowMap[diff.key] = choice;
        }
      }
      return { ...prev, [rowIndex]: rowMap };
    });
    if (choice === "excel") {
      setSelectedRows((prev) => ({ ...prev, [rowIndex]: true }));
    }
  };

  const handleToggleAllNewUsers = (approve: boolean) => {
    setSelectedRows((prev) => {
      const next = { ...prev };
      for (const row of analysis.classified) {
        if (row.status === "create") {
          next[row.rowIndex] = approve;
        }
      }
      return next;
    });
  };

  const handleToggleSelectAllVisible = (checked: boolean) => {
    setSelectedRows((prev) => {
      const next = { ...prev };
      for (const row of filteredClassified) {
        if (row.status === "identical" && checked) continue;
        next[row.rowIndex] = checked;
      }
      return next;
    });
  };

  // Build final records & exact pre-save summary (respecting DB default)
  const savePlan = useMemo(() => {
    const payload: Partial<User>[] = [];
    let updatedUsersCount = 0;
    let createdUsersCount = 0;
    let overwrittenFieldsCount = 0;
    let filledEmptyFieldsCount = 0;
    let keptDbFieldsCount = 0;
    let skippedRowsCount = 0;
    let selectedIdentityConflicts = 0;

    for (const row of analysis.classified) {
      const isChecked = Boolean(selectedRows[row.rowIndex]);
      if (!isChecked) {
        skippedRowsCount++;
        continue;
      }

      if (!row.existingUser) {
        createdUsersCount++;
        payload.push(row.item);
        continue;
      }

      if (row.identityConflict || row.isDuplicateInFile) {
        selectedIdentityConflicts++;
      }

      const mergedUpdate: Partial<User> = {
        id: row.existingUser.id,
      };
      let appliedFieldsForRow = 0;

      for (const diff of row.diffs) {
        const choice: FieldChoice =
          fieldResolutions[row.rowIndex]?.[diff.key] || "db";
        if (choice === "excel") {
          (mergedUpdate as Record<string, unknown>)[diff.key] =
            diff.rawExcelValue;
          if (diff.companionKeys) {
            const itemRec = row.item as Record<string, unknown>;
            for (const ck of diff.companionKeys) {
              const compVal = itemRec[ck];
              if (isNonEmptyVal(compVal)) {
                (mergedUpdate as Record<string, unknown>)[ck] = compVal;
              }
            }
          }
          appliedFieldsForRow++;
          if (diff.kind === "conflict") overwrittenFieldsCount++;
          else filledEmptyFieldsCount++;
        } else {
          keptDbFieldsCount++;
        }
      }

      if (appliedFieldsForRow > 0) {
        updatedUsersCount++;
        payload.push(mergedUpdate);
      } else {
        skippedRowsCount++;
      }
    }

    return {
      payload,
      updatedUsersCount,
      createdUsersCount,
      overwrittenFieldsCount,
      filledEmptyFieldsCount,
      keptDbFieldsCount,
      skippedRowsCount,
      selectedIdentityConflicts,
      totalActiveChanges: payload.length,
    };
  }, [analysis.classified, selectedRows, fieldResolutions]);

  const handleProcessFile = async (file: File) => {
    setIsParsing(true);
    setParseErrors([]);
    try {
      const res = await parsePersonnelFile(file);
      if (res.errors.length > 0) {
        setParseErrors(res.errors);
        toast.error(res.errors[0] || t("importError"));
      }
      if (res.users.length === 0) {
        toast.warning(
          isRtl
            ? "هیچ رکوردی در فایل جهت ایمپورت تشخیص داده نشد."
            : "No valid records were found in the uploaded file."
        );
      } else {
        setSelectedFile(file);
        setParsedUsers(res.users);
        initializeReviewState(res.users, existingUsers);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : t("importError");
      setParseErrors([msg]);
      toast.error(msg);
    } finally {
      setIsParsing(false);
    }
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
    if (e.target) e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleOpenFinalConfirm = () => {
    if (savePlan.totalActiveChanges === 0) {
      toast.warning(
        isRtl
          ? "در حال حاضر همه فیلدها روی مقدار فعلی دیتابیس (DB) قرار دارند. ابتدا فیلدهای جدید یا تغییرات مورد تایید را از فایل اکسل انتخاب کنید."
          : "All fields are currently kept on existing DB values. Please approve at least one new field, conflict override, or new user first."
      );
      return;
    }
    setAcknowledgeOverwrite(false);
    setIsFinalConfirmOpen(true);
  };

  const handleConfirmImport = async () => {
    if (savePlan.payload.length === 0) return;
    setIsSaving(true);
    try {
      const result = await api.admin.importUsers(savePlan.payload);
      toast.success(
        t("importSuccess", { count: result.total || savePlan.payload.length })
      );
      onImportSuccess(result.users);
      setIsFinalConfirmOpen(false);
      resetAllState();
      onClose();
    } catch (err: unknown) {
      console.error("Import personnel failed:", err);
      const msg = err instanceof Error ? err.message : t("importError");
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
        <DialogContent
          className="sm:max-w-6xl w-[96vw] max-h-[94vh] flex flex-col p-0 overflow-hidden rounded-3xl border border-border/60 bg-background shadow-2xl animate-in fade-in duration-150"
          showCloseButton={!isSaving}
        >
          {/* Header */}
          <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/40 shrink-0 bg-muted/20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
                  <GitCompareArrows className="size-5" />
                </div>
                <div>
                  <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                    {t("importModalTitle")}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                    {parsedUsers.length === 0
                      ? t("importModalSubtitle")
                      : isRtl
                      ? "مقایسه کنارهم (مشابه VS Code Diff) — مقدار پیش‌فرض روی دیتابیس (DB) است؛ فقط موارد تاییدشده ذخیره می‌شوند."
                      : "Side-by-side diff against database — existing DB values are preserved by default until explicitly approved."}
                  </DialogDescription>
                </div>
              </div>

              {parsedUsers.length > 0 && (
                <Badge
                  variant="outline"
                  className="text-[11px] px-3 py-1 rounded-xl border-blue-500/35 bg-blue-500/10 text-blue-700 dark:text-blue-300 gap-1.5"
                >
                  <Database className="size-3.5" />
                  <span>
                    {isRtl
                      ? "پیش‌فرض ایمن: نگهداری مقدار DB"
                      : "Safe Default: DB Preserved"}
                  </span>
                </Badge>
              )}
            </div>
          </DialogHeader>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6 space-y-4">
            {parsedUsers.length === 0 ? (
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.json"
                  className="hidden"
                  onChange={onFileInputChange}
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center p-8 sm:p-12 border-2 border-dashed rounded-3xl transition-all cursor-pointer select-none text-center ${
                    isDragging
                      ? "border-primary bg-primary/5 scale-[0.99]"
                      : "border-border/70 hover:border-primary/50 hover:bg-muted/30 bg-card/60"
                  }`}
                >
                  <div className="size-16 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mb-4 border border-primary/20 shadow-xs">
                    {isParsing ? (
                      <Loader2 className="size-8 animate-spin" />
                    ) : (
                      <Upload className="size-8" />
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">
                    {t("importDropzoneTitle")}
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-md mb-4">
                    {t("importDropzoneHint")}
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Badge
                      variant="outline"
                      className="gap-1.5 text-xs py-1 px-2.5 rounded-xl border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5"
                    >
                      <FileSpreadsheet className="size-3.5" />
                      <span>Excel (.xlsx, .xls)</span>
                    </Badge>
                    <Badge
                      variant="outline"
                      className="gap-1.5 text-xs py-1 px-2.5 rounded-xl border-blue-500/30 text-blue-600 dark:text-blue-400 bg-blue-500/5"
                    >
                      <FileJson className="size-3.5" />
                      <span>JSON (.json)</span>
                    </Badge>
                  </div>
                </div>

                {parseErrors.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                    <AlertTriangle className="size-4 shrink-0" />
                    <span>{parseErrors.join(" | ")}</span>
                  </div>
                )}

                {/* Template Download Hint */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-muted/30 border border-border/40">
                  <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                    <Sparkles className="size-4 text-primary shrink-0" />
                    <span>
                      {isRtl
                        ? "آیا به الگوی پیش‌فرض ستون‌ها نیاز دارید؟"
                        : "Need the standard Excel column template?"}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={downloadPersonnelTemplate}
                    className="rounded-xl h-8 px-3 text-xs gap-1.5 border-border/60"
                  >
                    <Download className="size-3.5" />
                    <span>{t("downloadExcelTemplate")}</span>
                  </Button>
                </div>
              </div>
            ) : (
              /* Step 2: Side-by-Side VS Code Diff Review */
              <div className="space-y-4">
                {/* Summary KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div className="p-3 rounded-2xl bg-card border border-border/50 shadow-xs flex items-center gap-2.5">
                    <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-muted-foreground block truncate">
                        {t("importSummaryTotal")}
                      </span>
                      <span className="text-sm font-bold text-foreground fa-num">
                        {analysis.total} {isRtl ? "ردیف" : "rows"}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-card border border-amber-500/30 shadow-xs flex items-center gap-2.5">
                    <div className="size-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <AlertTriangle className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-muted-foreground block truncate">
                        {isRtl ? "دارای مغایرت" : "Conflicts"}
                      </span>
                      <span className="text-sm font-bold text-amber-600 dark:text-amber-400 fa-num">
                        {analysis.conflictRowCount}{" "}
                        {isRtl
                          ? `(${analysis.totalConflictFields} فیلد)`
                          : `(${analysis.totalConflictFields} fields)`}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-card border border-blue-500/30 shadow-xs flex items-center gap-2.5">
                    <div className="size-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <PlusCircle className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-muted-foreground block truncate">
                        {isRtl ? "فیلدهای جدید در فایل" : "New Fields"}
                      </span>
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400 fa-num">
                        {analysis.totalFillEmptyFields}{" "}
                        {isRtl
                          ? `(${analysis.rowsWithNewFieldsCount} کاربر)`
                          : `(${analysis.rowsWithNewFieldsCount} users)`}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-card border border-emerald-500/30 shadow-xs flex items-center gap-2.5">
                    <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <UserPlus className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-muted-foreground block truncate">
                        {t("importSummaryCreates")}
                      </span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 fa-num">
                        {analysis.createCount} {isRtl ? "کاربر جدید" : "new"}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-card border border-border/50 shadow-xs flex items-center gap-2.5">
                    <div className="size-8 rounded-xl bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                      <Equal className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-muted-foreground block truncate">
                        {isRtl ? "تطابق کامل" : "Identical"}
                      </span>
                      <span className="text-sm font-bold text-muted-foreground fa-num">
                        {analysis.identicalCount} {isRtl ? "بدون تغییر" : "unchanged"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Global warnings if identity conflict or duplicates in Excel */}
                {(analysis.identityConflictRowCount > 0 ||
                  analysis.duplicateFileRowCount > 0) && (
                  <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/25 text-destructive text-xs flex items-start gap-2.5">
                    <ShieldAlert className="size-4 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold">
                        {isRtl
                          ? "هشدار تعارض یا تکرار شناسه در فایل اکسل شناسایی شد:"
                          : "Identity collision or duplicate rows detected in file:"}
                      </p>
                      <p className="text-destructive/90 leading-relaxed">
                        {analysis.identityConflictRowCount > 0 &&
                          (isRtl
                            ? `${analysis.identityConflictRowCount} ردیف با بیش از یک کاربر در بانک اطلاعاتی تطابق دارد (مثلاً ایمیل و کد ملی به دو فرد متفاوت اشاره می‌کنند). `
                            : `${analysis.identityConflictRowCount} row(s) match multiple DB users. `)}
                        {analysis.duplicateFileRowCount > 0 &&
                          (isRtl
                            ? `${analysis.duplicateFileRowCount} ردیف دارای ایمیل، کد ملی یا کد پرسنلی تکراری درون خود فایل اکسل هستند.`
                            : `${analysis.duplicateFileRowCount} duplicate identifier row(s) found inside the file.`)}
                      </p>
                    </div>
                  </div>
                )}

                {/* Filter Tabs + Global Diff Controls */}
                <div className="flex flex-col gap-2.5 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "all", labelFa: `همه (${analysis.total})`, labelEn: `All (${analysis.total})` },
                          {
                            id: "conflict",
                            labelFa: `مغایرت‌ها (${analysis.conflictRowCount})`,
                            labelEn: `Conflicts (${analysis.conflictRowCount})`,
                          },
                          {
                            id: "has_new_fields",
                            labelFa: `فیلدهای جدید برای تایید (${analysis.rowsWithNewFieldsCount})`,
                            labelEn: `New Fields (${analysis.rowsWithNewFieldsCount})`,
                          },
                          {
                            id: "create",
                            labelFa: `کاربر جدید (${analysis.createCount})`,
                            labelEn: `New Users (${analysis.createCount})`,
                          },
                          {
                            id: "identical",
                            labelFa: `بدون تغییر (${analysis.identicalCount})`,
                            labelEn: `Identical (${analysis.identicalCount})`,
                          },
                        ] as const
                      ).map((tab) => (
                        <Button
                          key={tab.id}
                          type="button"
                          size="sm"
                          variant={statusFilter === tab.id ? "default" : "outline"}
                          onClick={() => setStatusFilter(tab.id)}
                          className="h-7.5 px-2.5 text-[11px] rounded-xl fa-num"
                        >
                          {isRtl ? tab.labelFa : tab.labelEn}
                        </Button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground truncate max-w-[160px]">
                        {selectedFile?.name}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={resetAllState}
                        className="h-7.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1 rounded-xl"
                      >
                        <RotateCcw className="size-3" />
                        <span>{isRtl ? "تغییر فایل" : "Change file"}</span>
                      </Button>
                    </div>
                  </div>

                  {/* Search + One-Click VS Code Merge Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
                      <Input
                        type="search"
                        placeholder={
                          isRtl
                            ? "جستجو در نام، ایمیل، کد ملی، واحد یا سمت..."
                            : "Search name, email, national ID, dept..."
                        }
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-8.5 text-xs ps-8.5 rounded-xl bg-muted/40 border-border/50"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {analysis.totalFillEmptyFields > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleApplyChoiceByKind("fill_empty", "excel")}
                          className="h-8 px-2.5 text-[11px] rounded-xl border-blue-500/35 text-blue-700 dark:text-blue-300 bg-blue-500/5 hover:bg-blue-500/15 gap-1.5 fa-num"
                        >
                          <PlusCircle className="size-3.5" />
                          <span>
                            {isRtl
                              ? `تایید همه فیلدهای جدید (${analysis.totalFillEmptyFields})`
                              : `Approve all new fields (${analysis.totalFillEmptyFields})`}
                          </span>
                        </Button>
                      )}

                      {analysis.totalConflictFields > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleApplyChoiceByKind("conflict", "excel")}
                          className="h-8 px-2.5 text-[11px] rounded-xl border-amber-500/35 text-amber-700 dark:text-amber-300 bg-amber-500/5 hover:bg-amber-500/15 gap-1.5 fa-num"
                        >
                          <FileSpreadsheet className="size-3.5" />
                          <span>
                            {isRtl
                              ? `جایگزینی همه مغایرت‌ها از اکسل (${analysis.totalConflictFields})`
                              : `Accept all Excel conflicts (${analysis.totalConflictFields})`}
                          </span>
                        </Button>
                      )}

                      {analysis.createCount > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleAllNewUsers(true)}
                          className="h-8 px-2.5 text-[11px] rounded-xl border-emerald-500/35 text-emerald-700 dark:text-emerald-300 bg-emerald-500/5 hover:bg-emerald-500/15 gap-1.5 fa-num"
                        >
                          <UserPlus className="size-3.5" />
                          <span>
                            {isRtl
                              ? `تایید کاربران جدید (${analysis.createCount})`
                              : `Select all new users (${analysis.createCount})`}
                          </span>
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          handleApplyChoiceByKind("all", "db");
                          handleToggleAllNewUsers(false);
                        }}
                        className="h-8 px-2.5 text-[11px] rounded-xl border-border/60 text-muted-foreground hover:text-foreground gap-1.5"
                      >
                        <Database className="size-3.5" />
                        <span>
                          {isRtl ? "بازگشت همه به DB" : "Reset all to DB"}
                        </span>
                      </Button>

                      <Button
                        type="button"
                        variant={showUnchangedCols ? "secondary" : "outline"}
                        size="sm"
                        onClick={() => setShowUnchangedCols((prev) => !prev)}
                        className="h-8 px-2.5 text-[11px] rounded-xl gap-1.5"
                      >
                        {showUnchangedCols ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                        <span>
                          {isRtl
                            ? "نمایش همه ستون‌ها (=)"
                            : "Show all columns (=)"}
                        </span>
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Per-Row VS Code Split Diff Container */}
                <div className="border border-border/60 rounded-2xl overflow-hidden bg-card/70 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-muted/70 border-b border-border/40 text-[11px] font-semibold text-muted-foreground">
                    <div className="flex items-center gap-2.5">
                      <Checkbox
                        checked={
                          filteredClassified.some(
                            (r) => r.status !== "identical" && selectedRows[r.rowIndex]
                          )
                        }
                        onCheckedChange={(checked) =>
                          handleToggleSelectAllVisible(Boolean(checked))
                        }
                        aria-label={isRtl ? "انتخاب همه" : "Select all"}
                      />
                      <span>
                        {isRtl
                          ? `نمای Diff ردیف‌ها (${filteredClassified.length})`
                          : `Diff review (${filteredClassified.length})`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const next: Record<number, boolean> = {};
                          const allOpen = filteredClassified.every(
                            (r) => expandedRows[r.rowIndex] || r.status === "identical"
                          );
                          for (const r of filteredClassified) {
                            next[r.rowIndex] = !allOpen;
                          }
                          setExpandedRows((prev) => ({ ...prev, ...next }));
                        }}
                        className="h-6.5 px-2 text-[10px] rounded-lg"
                      >
                        {isRtl ? "باز / بستن همه" : "Expand / Collapse all"}
                      </Button>
                      <span className="fa-num">
                        {isRtl
                          ? `${savePlan.totalActiveChanges} ردیف دارای تغییر تاییدشده (${savePlan.filledEmptyFieldsCount} فیلد جدید • ${savePlan.overwrittenFieldsCount} جایگزینی)`
                          : `${savePlan.totalActiveChanges} active (${savePlan.filledEmptyFieldsCount} new • ${savePlan.overwrittenFieldsCount} overwrite)`}
                      </span>
                    </div>
                  </div>

                  <div className="max-h-[460px] overflow-y-auto custom-scrollbar divide-y divide-border/40">
                    {filteredClassified.length === 0 ? (
                      <div className="py-10 text-center text-xs text-muted-foreground">
                        {isRtl
                          ? "موردی مطابق با فیلتر یا جستجو یافت نشد."
                          : "No matching records found."}
                      </div>
                    ) : (
                      filteredClassified.map((row) => {
                        const isChecked = Boolean(selectedRows[row.rowIndex]);
                        const isExpanded = Boolean(expandedRows[row.rowIndex]);
                        const displayName =
                          row.item.fullNameFa ||
                          row.item.name ||
                          row.item.fullName ||
                          row.existingUser?.fullNameFa ||
                          row.existingUser?.name ||
                          "—";

                        const conflictDiffs = row.diffs.filter(
                          (d) => d.kind === "conflict"
                        );
                        const newFieldDiffs = row.diffs.filter(
                          (d) => d.kind === "fill_empty"
                        );
                        const approvedConflictCount = conflictDiffs.filter(
                          (d) => getFieldChoice(row.rowIndex, d.key) === "excel"
                        ).length;
                        const approvedNewCount = newFieldDiffs.filter(
                          (d) => getFieldChoice(row.rowIndex, d.key) === "excel"
                        ).length;
                        const newUserPreviewEntries = !row.existingUser
                          ? COMPARABLE_FIELDS.map((def) => ({
                              key: String(def.key),
                              label: isRtl ? def.labelFa : def.labelEn,
                              val: formatDisplayValue(
                                getRawFieldValue(row.item, def),
                                isRtl
                              ),
                            })).filter((e) => Boolean(e.val))
                          : [];

                        return (
                          <div
                            key={row.rowIndex}
                            className={`transition-colors ${
                              isChecked ? "bg-background" : "bg-muted/20 opacity-85"
                            }`}
                          >
                            {/* File / User Row Header (VS Code Diff File Header style) */}
                            <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 bg-muted/20 hover:bg-muted/35">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <Checkbox
                                  checked={isChecked}
                                  disabled={row.status === "identical"}
                                  onCheckedChange={(checked) =>
                                    setSelectedRows((prev) => ({
                                      ...prev,
                                      [row.rowIndex]: Boolean(checked),
                                    }))
                                  }
                                />

                                <div className="min-w-0 space-y-1 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold text-foreground truncate">
                                      {displayName}
                                    </span>

                                    {row.status === "create" && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-emerald-500/35 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                                      >
                                        {isChecked
                                          ? isRtl
                                            ? "کاربر جدید (تایید شده)"
                                            : "New User (Approved)"
                                          : isRtl
                                          ? "کاربر جدید (نیازمند تایید)"
                                          : "New User (Pending)"}
                                      </Badge>
                                    )}
                                    {conflictDiffs.length > 0 && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10 fa-num"
                                      >
                                        {isRtl
                                          ? `M ${conflictDiffs.length} مغایرت (${approvedConflictCount} اکسل / ${
                                              conflictDiffs.length - approvedConflictCount
                                            } DB)`
                                          : `M ${conflictDiffs.length} conflict(s)`}
                                      </Badge>
                                    )}
                                    {newFieldDiffs.length > 0 && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-blue-500/40 text-blue-600 dark:text-blue-400 bg-blue-500/10 fa-num"
                                      >
                                        {isRtl
                                          ? `A ${newFieldDiffs.length} فیلد جدید (${approvedNewCount} تاییدشده)`
                                          : `A ${newFieldDiffs.length} new (${approvedNewCount} approved)`}
                                      </Badge>
                                    )}
                                    {row.status === "identical" && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-border text-muted-foreground bg-muted/40"
                                      >
                                        {isRtl ? "= تطابق کامل با DB" : "= Identical"}
                                      </Badge>
                                    )}
                                    {row.identityConflict && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-destructive/40 text-destructive bg-destructive/10"
                                      >
                                        {isRtl ? "تعارض شناسه" : "Identity conflict"}
                                      </Badge>
                                    )}
                                    {row.isDuplicateInFile && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-destructive/40 text-destructive bg-destructive/10"
                                      >
                                        {isRtl ? "تکراری در فایل" : "Duplicate"}
                                      </Badge>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground fa-num">
                                    <span>
                                      {row.item.email || row.existingUser?.email || "—"}
                                    </span>
                                    <span>•</span>
                                    <span>
                                      {isRtl ? "کد ملی: " : "NID: "}
                                      {row.item.nationalId ||
                                        row.existingUser?.nationalId ||
                                        "—"}
                                    </span>
                                    <span>•</span>
                                    <span>
                                      {isRtl ? "کد پرسنلی: " : "Code: "}
                                      {row.item.personnelCode ||
                                        row.item.employeeId ||
                                        row.existingUser?.personnelCode ||
                                        row.existingUser?.employeeId ||
                                        "—"}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {row.status === "create" && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={isChecked ? "default" : "outline"}
                                    onClick={() =>
                                      setSelectedRows((prev) => ({
                                        ...prev,
                                        [row.rowIndex]: !isChecked,
                                      }))
                                    }
                                    className="h-7.5 px-2.5 text-[11px] rounded-xl gap-1"
                                  >
                                    <Check className="size-3" />
                                    <span>
                                      {isChecked
                                        ? isRtl
                                          ? "تایید شده برای ایجاد"
                                          : "Approved"
                                        : isRtl
                                        ? "تایید ایجاد در DB"
                                        : "Approve Create"}
                                    </span>
                                  </Button>
                                )}

                                {(row.diffs.length > 0 ||
                                  row.unchangedFields.length > 0 ||
                                  newUserPreviewEntries.length > 0) && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      setExpandedRows((prev) => ({
                                        ...prev,
                                        [row.rowIndex]: !prev[row.rowIndex],
                                      }))
                                    }
                                    className="h-7.5 px-2.5 text-[11px] rounded-xl gap-1.5"
                                  >
                                    <GitCompareArrows className="size-3" />
                                    <span>
                                      {isExpanded
                                        ? isRtl
                                          ? "بستن Diff"
                                          : "Hide Diff"
                                        : isRtl
                                        ? "نمایش Diff ستون‌ها"
                                        : "Show Diff"}
                                    </span>
                                    {isExpanded ? (
                                      <ChevronUp className="size-3" />
                                    ) : (
                                      <ChevronDown className="size-3" />
                                    )}
                                  </Button>
                                )}
                              </div>
                            </div>

                            {/* Expanded VS Code Side-by-Side Diff Panel */}
                            {isExpanded && row.existingUser && (
                              <div className="px-4 pb-4 pt-3 bg-muted/10 border-t border-border/30 space-y-4">
                                {row.identityConflict && (
                                  <div className="p-2.5 rounded-xl bg-destructive/10 border border-destructive/25 text-xs space-y-2">
                                    <p className="font-semibold text-destructive">
                                      {isRtl
                                        ? "این ردیف همزمان به بیش از یک کاربر در بانک متصل شده است. کاربر مقصد را انتخاب کنید:"
                                        : "Multiple DB users matched identifiers on this row. Choose target DB record:"}
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                      {row.matchedUsers.map((mu) => (
                                        <Button
                                          key={mu.id}
                                          type="button"
                                          size="sm"
                                          variant={
                                            row.existingUser?.id === mu.id
                                              ? "default"
                                              : "outline"
                                          }
                                          onClick={() =>
                                            setTargetMatchOverrides((prev) => ({
                                              ...prev,
                                              [row.rowIndex]: mu.id,
                                            }))
                                          }
                                          className="h-7 px-2.5 text-[11px] rounded-lg"
                                        >
                                          {mu.fullNameFa || mu.name} ({mu.email})
                                        </Button>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* SECTION 1: Side-by-Side VS Code Diff for CONFLICTS */}
                                {conflictDiffs.length > 0 && (
                                  <div className="rounded-xl border border-amber-500/35 overflow-hidden bg-background shadow-2xs">
                                    <div className="px-3 py-2 bg-amber-500/10 border-b border-amber-500/25 flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-2 text-[11px] font-bold text-amber-800 dark:text-amber-300 fa-num">
                                        <span className="font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-[10px]">
                                          M
                                        </span>
                                        <span>
                                          {isRtl
                                            ? `مغایرت‌ها — مقایسه کنارهم DB با اکسل (${conflictDiffs.length} فیلد)`
                                            : `Modified Conflicts — Side-by-Side DB vs Excel (${conflictDiffs.length})`}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() =>
                                            handleSetRowChoiceByKind(
                                              row.rowIndex,
                                              "conflict",
                                              "db"
                                            )
                                          }
                                          className="h-6.5 px-2 text-[10px] rounded-lg border-blue-500/35 text-blue-700 dark:text-blue-300 hover:bg-blue-500/10"
                                        >
                                          {isRtl
                                            ? "حفظ همه در DB"
                                            : "Keep all DB"}
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() =>
                                            handleSetRowChoiceByKind(
                                              row.rowIndex,
                                              "conflict",
                                              "excel"
                                            )
                                          }
                                          className="h-6.5 px-2 text-[10px] rounded-lg border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/15"
                                        >
                                          {isRtl
                                            ? "پذیرش همه از اکسل"
                                            : "Accept all Excel"}
                                        </Button>
                                      </div>
                                    </div>

                                    {/* Split Diff Column Header */}
                                    <div className="grid grid-cols-12 border-b border-border/40 bg-muted/50 text-[10px] font-semibold text-muted-foreground">
                                      <div className="col-span-3 py-1.5 px-3 border-e border-border/30">
                                        {isRtl ? "ستون / فیلد" : "Field / Column"}
                                      </div>
                                      <div className="col-span-4 py-1.5 px-3 border-e border-border/30 flex items-center gap-1 text-rose-700 dark:text-rose-300">
                                        <span className="font-mono font-bold">-</span>
                                        <span>
                                          {isRtl
                                            ? "مقدار فعلی در دیتابیس (DB)"
                                            : "Current Database (DB)"}
                                        </span>
                                      </div>
                                      <div className="col-span-2 py-1.5 px-2 border-e border-border/30 text-center">
                                        {isRtl ? "انتخاب نهایی" : "Stage"}
                                      </div>
                                      <div className="col-span-3 py-1.5 px-3 flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                                        <span className="font-mono font-bold">+</span>
                                        <span>
                                          {isRtl
                                            ? "مقدار فایل اکسل (Excel)"
                                            : "Incoming Excel"}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Split Diff Rows */}
                                    <div className="divide-y divide-border/30">
                                      {conflictDiffs.map((diff, dIdx) => {
                                        const choice = getFieldChoice(
                                          row.rowIndex,
                                          diff.key
                                        );
                                        return (
                                          <div
                                            key={diff.key}
                                            className="grid grid-cols-12 items-stretch text-[11px]"
                                          >
                                            {/* Field Column */}
                                            <div className="col-span-3 py-2 px-3 border-e border-border/30 flex flex-col justify-center gap-0.5 bg-muted/20">
                                              <div className="flex items-center gap-1.5">
                                                <span className="font-mono text-[9px] text-muted-foreground/70 w-4 shrink-0">
                                                  {String(dIdx + 1).padStart(2, "0")}
                                                </span>
                                                <span className="font-semibold text-foreground truncate">
                                                  {diff.label}
                                                </span>
                                              </div>
                                              <span className="font-mono text-[9px] text-muted-foreground ps-5 truncate">
                                                {diff.key}
                                              </span>
                                            </div>

                                            {/* Left Split Pane: Current DB (- / Blue active when kept) */}
                                            <div
                                              className={`col-span-4 py-2 px-3 border-e border-border/30 flex items-center justify-between gap-2 transition-colors fa-num ${
                                                choice === "db"
                                                  ? "bg-blue-500/10 ring-1 ring-inset ring-blue-500/40"
                                                  : "bg-rose-500/10"
                                              }`}
                                            >
                                              <div className="flex items-start gap-2 min-w-0">
                                                <span
                                                  className={`font-mono text-xs font-bold shrink-0 ${
                                                    choice === "db"
                                                      ? "text-blue-600 dark:text-blue-400"
                                                      : "text-rose-600 dark:text-rose-400"
                                                  }`}
                                                >
                                                  -
                                                </span>
                                                <span
                                                  className={`break-words leading-relaxed ${
                                                    choice === "db"
                                                      ? "font-bold text-foreground"
                                                      : "text-muted-foreground line-through decoration-rose-500/60"
                                                  }`}
                                                >
                                                  {diff.dbValue}
                                                </span>
                                              </div>
                                              {choice === "db" && (
                                                <Badge
                                                  variant="outline"
                                                  className="text-[9px] px-1.5 py-0 rounded-md border-blue-500/40 text-blue-700 dark:text-blue-300 bg-blue-500/10 shrink-0"
                                                >
                                                  {isRtl ? "حفظ DB ✓" : "DB ✓"}
                                                </Badge>
                                              )}
                                            </div>

                                            {/* Center Stage Toggle Gutter */}
                                            <div className="col-span-2 py-2 px-1.5 border-e border-border/30 flex items-center justify-center gap-1 bg-muted/10">
                                              <Button
                                                type="button"
                                                size="sm"
                                                variant={
                                                  choice === "db" ? "default" : "outline"
                                                }
                                                onClick={() =>
                                                  setFieldChoice(
                                                    row.rowIndex,
                                                    diff.key,
                                                    "db"
                                                  )
                                                }
                                                className={`h-6 px-2 text-[10px] rounded-md ${
                                                  choice === "db"
                                                    ? "bg-blue-600 hover:bg-blue-700 text-white"
                                                    : ""
                                                }`}
                                              >
                                                DB
                                              </Button>
                                              <Button
                                                type="button"
                                                size="sm"
                                                variant={
                                                  choice === "excel"
                                                    ? "default"
                                                    : "outline"
                                                }
                                                onClick={() =>
                                                  setFieldChoice(
                                                    row.rowIndex,
                                                    diff.key,
                                                    "excel"
                                                  )
                                                }
                                                className={`h-6 px-2 text-[10px] rounded-md ${
                                                  choice === "excel"
                                                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                                    : ""
                                                }`}
                                              >
                                                {isRtl ? "اکسل" : "Excel"}
                                              </Button>
                                            </div>

                                            {/* Right Split Pane: Incoming Excel (+) */}
                                            <div
                                              className={`col-span-3 py-2 px-3 flex items-center justify-between gap-2 transition-colors fa-num ${
                                                choice === "excel"
                                                  ? "bg-emerald-500/15 ring-1 ring-inset ring-emerald-500/50"
                                                  : "bg-emerald-500/[0.04] opacity-75"
                                              }`}
                                            >
                                              <div className="flex items-start gap-2 min-w-0">
                                                <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                                                  +
                                                </span>
                                                <span
                                                  className={`break-words leading-relaxed ${
                                                    choice === "excel"
                                                      ? "font-bold text-emerald-700 dark:text-emerald-300"
                                                      : "text-foreground"
                                                  }`}
                                                >
                                                  {diff.excelValue}
                                                </span>
                                              </div>
                                              {choice === "excel" && (
                                                <Badge
                                                  variant="outline"
                                                  className="text-[9px] px-1.5 py-0 rounded-md border-emerald-500/50 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 shrink-0"
                                                >
                                                  {isRtl ? "اکسل ✓" : "Excel ✓"}
                                                </Badge>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {/* SECTION 2 (SEPARATE FOR EXPLICIT APPROVAL): New Fields Not in DB */}
                                {newFieldDiffs.length > 0 && (
                                  <div className="rounded-xl border border-blue-500/35 overflow-hidden bg-background shadow-2xs">
                                    <div className="px-3 py-2 bg-blue-500/10 border-b border-blue-500/25 flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-2 text-[11px] font-bold text-blue-800 dark:text-blue-300 fa-num">
                                        <span className="font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-[10px]">
                                          A
                                        </span>
                                        <span>
                                          {isRtl
                                            ? `فیلدهای جدید (در دیتابیس ثبت نشده) — تایید جداگانه (${newFieldDiffs.length} فیلد)`
                                            : `New Fields Missing in DB — Separate Approval (${newFieldDiffs.length})`}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() =>
                                            handleSetRowChoiceByKind(
                                              row.rowIndex,
                                              "fill_empty",
                                              "excel"
                                            )
                                          }
                                          className="h-6.5 px-2 text-[10px] rounded-lg border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"
                                        >
                                          {isRtl
                                            ? "تایید همه فیلدهای جدید"
                                            : "Approve all new fields"}
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() =>
                                            handleSetRowChoiceByKind(
                                              row.rowIndex,
                                              "fill_empty",
                                              "db"
                                            )
                                          }
                                          className="h-6.5 px-2 text-[10px] rounded-lg border-border text-muted-foreground hover:text-foreground"
                                        >
                                          {isRtl ? "خالی بماند (DB)" : "Keep empty"}
                                        </Button>
                                      </div>
                                    </div>

                                    <div className="divide-y divide-border/30">
                                      {newFieldDiffs.map((diff, nIdx) => {
                                        const isApproved =
                                          getFieldChoice(row.rowIndex, diff.key) ===
                                          "excel";
                                        return (
                                          <div
                                            key={diff.key}
                                            className={`grid grid-cols-12 items-center text-[11px] transition-colors ${
                                              isApproved
                                                ? "bg-emerald-500/[0.06]"
                                                : "bg-background"
                                            }`}
                                          >
                                            <div className="col-span-3 py-2 px-3 border-e border-border/30 flex flex-col justify-center gap-0.5">
                                              <div className="flex items-center gap-1.5">
                                                <span className="font-mono text-[9px] text-muted-foreground/70 w-4 shrink-0">
                                                  {String(nIdx + 1).padStart(2, "0")}
                                                </span>
                                                <span className="font-semibold text-foreground truncate">
                                                  {diff.label}
                                                </span>
                                              </div>
                                              <span className="font-mono text-[9px] text-muted-foreground ps-5 truncate">
                                                {diff.key}
                                              </span>
                                            </div>

                                            <div className="col-span-3 py-2 px-3 border-e border-border/30 text-muted-foreground/75 italic">
                                              -{" "}
                                              {isRtl
                                                ? "در دیتابیس خالی / موجود نیست"
                                                : "Empty / Missing in DB"}
                                            </div>

                                            <div className="col-span-4 py-2 px-3 border-e border-border/30 flex items-center gap-2 fa-num">
                                              <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                                                +
                                              </span>
                                              <span className="font-bold text-emerald-700 dark:text-emerald-300 break-words">
                                                {diff.excelValue}
                                              </span>
                                            </div>

                                            <div className="col-span-2 py-2 px-2 flex items-center justify-center">
                                              <Button
                                                type="button"
                                                size="sm"
                                                variant={
                                                  isApproved ? "default" : "outline"
                                                }
                                                onClick={() =>
                                                  setFieldChoice(
                                                    row.rowIndex,
                                                    diff.key,
                                                    isApproved ? "db" : "excel"
                                                  )
                                                }
                                                className={`h-7 px-2.5 text-[10px] rounded-lg gap-1 ${
                                                  isApproved
                                                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                                    : "border-blue-500/35 text-blue-700 dark:text-blue-300"
                                                }`}
                                              >
                                                <Check className="size-3" />
                                                <span>
                                                  {isApproved
                                                    ? isRtl
                                                      ? "تایید شد"
                                                      : "Approved"
                                                    : isRtl
                                                    ? "تایید افزودن"
                                                    : "Approve"}
                                                </span>
                                              </Button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {/* SECTION 3 (OPTIONAL ALL COLUMNS): Unchanged Fields Side-by-Side */}
                                {showUnchangedCols &&
                                  row.unchangedFields.length > 0 && (
                                    <div className="rounded-xl border border-border/50 overflow-hidden bg-background">
                                      <div className="px-3 py-1.5 bg-muted/50 border-b border-border/40 text-[10px] font-semibold text-muted-foreground flex items-center gap-2">
                                        <span className="font-mono">=</span>
                                        <span>
                                          {isRtl
                                            ? `سایر ستون‌ها و فیلدهای یکسان (${row.unchangedFields.length})`
                                            : `Unchanged / Existing Columns (${row.unchangedFields.length})`}
                                        </span>
                                      </div>
                                      <div className="divide-y divide-border/25 max-h-56 overflow-y-auto custom-scrollbar">
                                        {row.unchangedFields.map((uf) => (
                                          <div
                                            key={uf.key}
                                            className="grid grid-cols-12 items-center text-[10.5px] text-muted-foreground"
                                          >
                                            <div className="col-span-3 py-1.5 px-3 border-e border-border/25 font-medium text-foreground/80 truncate">
                                              {uf.label}{" "}
                                              <span className="font-mono text-[9px] text-muted-foreground">
                                                ({uf.key})
                                              </span>
                                            </div>
                                            <div className="col-span-4 py-1.5 px-3 border-e border-border/25 fa-num truncate">
                                              {uf.dbValue || "—"}
                                            </div>
                                            <div className="col-span-5 py-1.5 px-3 fa-num truncate">
                                              {uf.excelValue ? (
                                                uf.excelValue
                                              ) : (
                                                <span className="italic opacity-65">
                                                  {isRtl
                                                    ? "در اکسل خالی است (حفظ از DB)"
                                                    : "Not in Excel (kept in DB)"}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                              </div>
                            )}

                            {/* Expanded View for Brand-New User Rows (All Excel Columns Preview) */}
                            {isExpanded &&
                              !row.existingUser &&
                              newUserPreviewEntries.length > 0 && (
                                <div className="px-4 pb-4 pt-3 bg-emerald-500/[0.03] border-t border-border/30">
                                  <div className="rounded-xl border border-emerald-500/30 overflow-hidden bg-background">
                                    <div className="px-3 py-2 bg-emerald-500/10 border-b border-emerald-500/20 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                      {isRtl
                                        ? `++ کاربر جدید در فایل اکسل — پیش‌نمایش تمام ستون‌ها (${newUserPreviewEntries.length} فیلد) ++`
                                        : `++ New User Record Preview (${newUserPreviewEntries.length} fields) ++`}
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border/30">
                                      {newUserPreviewEntries.map((entry) => (
                                        <div
                                          key={entry.key}
                                          className="bg-background p-2.5 flex items-center justify-between gap-2 text-[11px]"
                                        >
                                          <span className="text-muted-foreground font-medium truncate">
                                            {entry.label}:
                                          </span>
                                          <span className="font-bold text-emerald-700 dark:text-emerald-300 fa-num truncate">
                                            + {entry.val}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <DialogFooter className="px-6 py-3.5 border-t border-border/40 bg-muted/15 flex items-center justify-between sm:justify-between shrink-0">
            <Button
              type="button"
              variant="ghost"
              onClick={handleClose}
              disabled={isSaving}
              className="rounded-xl h-9 text-xs"
            >
              {t("cancel")}
            </Button>

            {parsedUsers.length > 0 && (
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] text-muted-foreground hidden sm:inline fa-num">
                  {isRtl
                    ? `${savePlan.filledEmptyFieldsCount} فیلد جدید • ${savePlan.overwrittenFieldsCount} جایگزینی • ${savePlan.createdUsersCount} کاربر جدید`
                    : `${savePlan.filledEmptyFieldsCount} new fields • ${savePlan.overwrittenFieldsCount} overwrite • ${savePlan.createdUsersCount} new users`}
                </span>
                <Button
                  type="button"
                  variant="default"
                  onClick={handleOpenFinalConfirm}
                  disabled={isSaving || savePlan.totalActiveChanges === 0}
                  className="rounded-xl h-9 px-4 text-xs font-bold gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs cursor-pointer"
                >
                  <CopyCheck className="size-3.5" />
                  <span>
                    {isRtl
                      ? "بازبینی نهایی و تایید ذخیره"
                      : "Review & Confirm Import"}
                  </span>
                </Button>
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Final Overwrite Warning Confirmation Dialog */}
      <AlertDialog
        open={isFinalConfirmOpen}
        onOpenChange={(open) => {
          if (!isSaving) setIsFinalConfirmOpen(open);
        }}
      >
        <AlertDialogContent className="sm:max-w-lg rounded-3xl border border-border/60">
          <AlertDialogHeader>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0">
                <AlertTriangle className="size-5" />
              </div>
              <div>
                <AlertDialogTitle className="text-base font-bold text-foreground">
                  {isRtl
                    ? "هشدار نهایی و جایگزینی اطلاعات در بانک"
                    : "Final Import & Overwrite Warning"}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {isRtl
                    ? "پیش از ثبت نهایی در بانک اطلاعاتی، خلاصه تغییرات انتخاب‌شده را تایید کنید."
                    : "Please verify the summary of approved changes before persisting to the database."}
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>

          <div className="space-y-3 py-1 text-xs">
            {savePlan.overwrittenFieldsCount > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 leading-relaxed flex items-start gap-2.5 fa-num">
                <ShieldAlert className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  {isRtl
                    ? `توجه: در این عملیات، ${savePlan.overwrittenFieldsCount} فیلد دارای مقدار قبلی با داده‌های جدید فایل اکسل جایگزین (Overwrite) می‌شوند و مقادیر پیشین آن‌ها تغییر خواهد یافت.`
                    : `Warning: ${savePlan.overwrittenFieldsCount} existing non-empty field(s) in the database will be overwritten with values from the uploaded file.`}
                </span>
              </div>
            )}

            {savePlan.selectedIdentityConflicts > 0 && (
              <div className="p-3 rounded-2xl bg-destructive/10 border border-destructive/25 text-destructive leading-relaxed fa-num">
                {isRtl
                  ? `هشدار: ${savePlan.selectedIdentityConflicts} ردیف دارای تعارض تطابق شناسه یا تکرار در فایل اکسل هنوز در لیست ذخیره انتخاب شده است.`
                  : `Warning: ${savePlan.selectedIdentityConflicts} row(s) with identity conflicts or duplicates are included.`}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 fa-num">
              <div className="p-3 rounded-xl bg-muted/40 border border-border/40">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "کاربران به‌روزرسانی‌شونده" : "Users to update"}
                </span>
                <span className="text-sm font-bold text-foreground">
                  {savePlan.updatedUsersCount}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/25">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "جایگزینی روی اطلاعات قبلی" : "Overwritten fields"}
                </span>
                <span className="text-sm font-bold text-amber-600 dark:text-amber-400">
                  {savePlan.overwrittenFieldsCount}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/25">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "فیلدهای خالی تکمیل‌شده" : "Empty fields filled"}
                </span>
                <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                  {savePlan.filledEmptyFieldsCount}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/25">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "ایجاد کاربر جدید" : "New users created"}
                </span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {savePlan.createdUsersCount}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-muted/40 border border-border/40">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "فیلدهای حفظ‌شده بانک" : "Kept DB fields"}
                </span>
                <span className="text-sm font-bold text-foreground">
                  {savePlan.keptDbFieldsCount}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-muted/40 border border-border/40">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "ردیف‌های نادیده‌گرفته‌شده" : "Skipped rows"}
                </span>
                <span className="text-sm font-bold text-muted-foreground">
                  {savePlan.skippedRowsCount}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-card border border-border/60">
              <Checkbox
                id="confirm-overwrite-checkbox"
                checked={acknowledgeOverwrite}
                onCheckedChange={(checked) =>
                  setAcknowledgeOverwrite(Boolean(checked))
                }
                className="mt-0.5"
              />
              <Label
                htmlFor="confirm-overwrite-checkbox"
                className="text-xs leading-relaxed font-medium text-foreground cursor-pointer"
              >
                {isRtl
                  ? "تایید می‌کنم کلیه مغایرت‌ها را بررسی کرده‌ام و جایگزینی اطلاعات تاییدشده با مقادیر قبلی در بانک اطلاعاتی پرسنل را می‌پذیرم."
                  : "I confirm that I have reviewed all discrepancies and approve replacing previous database values with the selected records."}
              </Label>
            </div>
          </div>

          <AlertDialogFooter className="gap-2 sm:justify-between">
            <AlertDialogCancel
              disabled={isSaving}
              className="rounded-xl h-9 text-xs"
            >
              {isRtl ? "بازگشت و ویرایش انتخاب‌ها" : "Back to Review"}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isSaving || !acknowledgeOverwrite}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmImport();
              }}
              className="rounded-xl h-9 px-4 text-xs font-bold gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{t("importSaving")}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5" />
                  <span>
                    {isRtl
                      ? "تایید نهایی و ذخیره در بانک"
                      : "Confirm & Save to DB"}
                  </span>
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
