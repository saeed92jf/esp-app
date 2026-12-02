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
import {
  Upload,
  FileSpreadsheet,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  Search,
  Download,
  UserCheck,
  UserPlus,
  Loader2,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Database,
  ArrowLeftRight,
  ShieldAlert,
  Equal,
  CopyCheck,
} from "lucide-react";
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
type StatusFilter = "all" | RowStatus;

interface ComparableFieldDef {
  key: keyof User;
  labelFa: string;
  labelEn: string;
  fallbackKeys?: (keyof User)[];
  companionKeys?: (keyof User)[];
}

const COMPARABLE_FIELDS: ComparableFieldDef[] = [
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
    key: "personnelCode",
    labelFa: "کد پرسنلی",
    labelEn: "Personnel Code",
    fallbackKeys: ["employeeId"],
    companionKeys: ["employeeId"],
  },
  {
    key: "phone",
    labelFa: "شماره موبایل",
    labelEn: "Mobile Phone",
    fallbackKeys: ["mobile"],
    companionKeys: ["mobile"],
  },
  { key: "extensionNumber", labelFa: "شماره داخلی", labelEn: "Extension" },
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
  { key: "accountStatus", labelFa: "وضعیت حساب", labelEn: "Account Status" },
  { key: "employmentStatus", labelFa: "وضعیت اشتغال", labelEn: "Employment Status" },
  {
    key: "company",
    labelFa: "شرکت",
    labelEn: "Company",
    companionKeys: ["companyId"],
  },
  {
    key: "department",
    labelFa: "واحد / دپارتمان",
    labelEn: "Department",
    fallbackKeys: ["departmentFa"],
    companionKeys: ["departmentId", "departmentFa", "departmentEn"],
  },
  { key: "unit", labelFa: "بخش / زیرواحد", labelEn: "Unit" },
  { key: "subUnit", labelFa: "زیرمجموعه واحد", labelEn: "Sub-unit" },
  {
    key: "jobTitle",
    labelFa: "عنوان شغلی",
    labelEn: "Job Title",
    fallbackKeys: ["jobTitleFa"],
    companionKeys: ["jobTitleFa", "jobTitleEn"],
  },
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
    key: "joinDate",
    labelFa: "تاریخ استخدام",
    labelEn: "Join Date",
    fallbackKeys: ["employmentDate"],
    companionKeys: ["employmentDate"],
  },
  { key: "contractType", labelFa: "نوع قرارداد", labelEn: "Contract Type" },
  {
    key: "educationDegree",
    labelFa: "مدرک تحصیلی",
    labelEn: "Education Degree",
    companionKeys: ["educationDegreeEn"],
  },
  {
    key: "educationField",
    labelFa: "رشته تحصیلی",
    labelEn: "Field of Study",
    companionKeys: ["educationFieldEn", "fieldOfStudy"],
  },
  {
    key: "university",
    labelFa: "دانشگاه",
    labelEn: "University",
    companionKeys: ["universityEn"],
  },
  { key: "graduationYear", labelFa: "سال فارغ‌التحصیلی", labelEn: "Graduation Year" },
  { key: "insuranceType", labelFa: "نوع بیمه", labelEn: "Insurance Type" },
  {
    key: "insuranceCode",
    labelFa: "کد / شماره بیمه",
    labelEn: "Insurance Code",
    fallbackKeys: ["insuranceNumber"],
    companionKeys: ["insuranceNumber"],
  },
  { key: "supplementaryPlan", labelFa: "طرح بیمه تکمیلی", labelEn: "Supplementary Plan" },
  {
    key: "shebaNumber",
    labelFa: "شماره شبا / حساب",
    labelEn: "IBAN / Bank Account",
    fallbackKeys: ["bankAccount"],
    companionKeys: ["bankAccount"],
  },
  { key: "salary", labelFa: "حقوق پایه", labelEn: "Base Salary" },
  { key: "hasOvertime", labelFa: "امکان اضافه‌کار", labelEn: "Has Overtime" },
  { key: "maxOvertimeHours", labelFa: "سقف ساعت اضافه‌کار", labelEn: "Max Overtime Hours" },
  { key: "monthlyBonusType", labelFa: "نوع پاداش ماهانه", labelEn: "Monthly Bonus Type" },
  { key: "monthlyBonusAmount", labelFa: "مبلغ / میزان پاداش", labelEn: "Monthly Bonus Amount" },
  { key: "monthlyBonusTitle", labelFa: "عنوان پاداش", labelEn: "Monthly Bonus Title" },
  { key: "score", labelFa: "امتیاز عملکرد", labelEn: "Score" },
];

interface FieldDiffItem {
  key: keyof User;
  label: string;
  kind: "conflict" | "fill_empty";
  dbValue: string;
  excelValue: string;
  rawExcelValue: unknown;
  companionKeys?: (keyof User)[];
}

interface AnalyzedRow {
  rowIndex: number;
  item: Partial<User>;
  existingUser?: User;
  matchedUsers: User[];
  identityConflict: boolean;
  isDuplicateInFile: boolean;
  diffs: FieldDiffItem[];
  conflictCount: number;
  fillEmptyCount: number;
  status: RowStatus;
}

function toAsciiDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function getRawFieldValue(
  record: Partial<User> | User | undefined,
  def: ComparableFieldDef
): unknown {
  if (!record) return undefined;
  const primary = record[def.key];
  if (primary !== undefined && primary !== null && String(primary).trim() !== "") {
    return primary;
  }
  if (def.fallbackKeys) {
    for (const fk of def.fallbackKeys) {
      const val = record[fk];
      if (val !== undefined && val !== null && String(val).trim() !== "") {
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
  return String(val).trim();
}

function normalizeForCompare(val: unknown): string {
  if (val === undefined || val === null) return "";
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") {
    return Number.isFinite(val) ? String(val) : "";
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
  const [isDragging, setIsDragging] = useState(false);

  // Per-row & per-field selection state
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
    let identityConflictRowCount = 0;
    let duplicateFileRowCount = 0;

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
      let conflictCount = 0;
      let fillEmptyCount = 0;

      if (existingMatch) {
        for (const def of COMPARABLE_FIELDS) {
          const rawExcel = getRawFieldValue(item, def);
          const excelNorm = normalizeForCompare(rawExcel);
          if (!excelNorm) continue;

          const rawDb = getRawFieldValue(existingMatch, def);
          const dbNorm = normalizeForCompare(rawDb);

          if (dbNorm === excelNorm) continue;

          const kind: "conflict" | "fill_empty" =
            dbNorm === "" ? "fill_empty" : "conflict";
          if (kind === "conflict") conflictCount++;
          else fillEmptyCount++;

          diffs.push({
            key: def.key,
            label: isRtl ? def.labelFa : def.labelEn,
            kind,
            dbValue: formatDisplayValue(rawDb, isRtl),
            excelValue: formatDisplayValue(rawExcel, isRtl),
            rawExcelValue: rawExcel,
            companionKeys: def.companionKeys,
          });
        }
      }

      totalConflictFields += conflictCount;
      totalFillEmptyFields += fillEmptyCount;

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
      createCount,
      identicalCount,
      totalConflictFields,
      totalFillEmptyFields,
      identityConflictRowCount,
      duplicateFileRowCount,
      classified,
    };
  }, [parsedUsers, existingUsers, targetMatchOverrides, isRtl]);

  // Initialize default selection & resolutions whenever a new file is parsed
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
      let hasConflict = matched.length > 1;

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
            if (dbNorm !== "") hasConflict = true;
            // Default to applying Excel value (user can toggle individual conflicts to "db")
            nextResolutions[idx][String(def.key)] = "excel";
          }
        }
      }

      // Identical rows are unchecked by default to avoid redundant writes
      nextSelected[idx] = !existingMatch || hasDiff;

      // Auto-expand up to the first 5 conflict rows so discrepancies are immediately visible
      if (hasConflict && autoExpandedCount < 5) {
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
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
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

  // Helper to get effective choice for a given row & field
  const getFieldChoice = (rowIndex: number, fieldKey: string): FieldChoice => {
    return fieldResolutions[rowIndex]?.[fieldKey] || "excel";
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
  };

  // Bulk decision helpers for conflicts
  const handleApplyAllConflictChoice = (choice: FieldChoice) => {
    setFieldResolutions((prev) => {
      const next: Record<number, Record<string, FieldChoice>> = { ...prev };
      for (const row of analysis.classified) {
        if (!row.existingUser || row.diffs.length === 0) continue;
        const rowMap = { ...(next[row.rowIndex] || {}) };
        for (const diff of row.diffs) {
          if (diff.kind === "conflict") {
            rowMap[String(diff.key)] = choice;
          }
        }
        next[row.rowIndex] = rowMap;
      }
      return next;
    });
  };

  const handleSetRowConflictChoice = (rowIndex: number, choice: FieldChoice) => {
    const row = analysis.classified.find((r) => r.rowIndex === rowIndex);
    if (!row) return;
    setFieldResolutions((prev) => {
      const rowMap = { ...(prev[rowIndex] || {}) };
      for (const diff of row.diffs) {
        if (diff.kind === "conflict") {
          rowMap[String(diff.key)] = choice;
        }
      }
      return { ...prev, [rowIndex]: rowMap };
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

  // Build final records & exact pre-save summary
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
          fieldResolutions[row.rowIndex]?.[String(diff.key)] || "excel";
        if (choice === "excel") {
          (mergedUpdate as Record<string, unknown>)[String(diff.key)] =
            diff.rawExcelValue;
          if (diff.companionKeys) {
            for (const ck of diff.companionKeys) {
              const compVal = row.item[ck];
              if (
                compVal !== undefined &&
                compVal !== null &&
                String(compVal).trim() !== ""
              ) {
                (mergedUpdate as Record<string, unknown>)[String(ck)] = compVal;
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
          ? "هیچ تغییر تاییدشده‌ای برای ثبت در بانک اطلاعاتی انتخاب نشده است."
          : "No approved changes are selected to save."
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
          className="sm:max-w-5xl max-h-[92vh] flex flex-col p-0 overflow-hidden rounded-3xl border border-border/60 bg-background shadow-2xl animate-in fade-in duration-150"
          showCloseButton={!isSaving}
        >
          {/* Header */}
          <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/40 shrink-0 bg-muted/20">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
                <Upload className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                  {t("importModalTitle")}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {parsedUsers.length === 0
                    ? t("importModalSubtitle")
                    : isRtl
                    ? "مغایرت‌ها و فیلدهای تغییریافته را بررسی کنید و مشخص نمایید کدام مقدار در بانک اطلاعاتی ذخیره شود."
                    : "Review detected discrepancies per field and choose which values should be written to the database."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-5">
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
              /* Step 2: Discrepancy Analysis & Per-Field Resolution */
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
                      <UserCheck className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-muted-foreground block truncate">
                        {isRtl ? "تکمیل فیلد خالی" : "Fill Empty"}
                      </span>
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400 fa-num">
                        {analysis.fillOnlyRowCount}{" "}
                        {isRtl
                          ? `(${analysis.totalFillEmptyFields} فیلد)`
                          : `(${analysis.totalFillEmptyFields} fields)`}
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

                {/* Filter Tabs + Search + Bulk Conflict Controls */}
                <div className="flex flex-col gap-3 pt-1">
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
                            id: "fill_only",
                            labelFa: `تکمیل خالی (${analysis.fillOnlyRowCount})`,
                            labelEn: `Fill Empty (${analysis.fillOnlyRowCount})`,
                          },
                          {
                            id: "create",
                            labelFa: `کاربر جدید (${analysis.createCount})`,
                            labelEn: `New (${analysis.createCount})`,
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
                        onClick={() => {
                          resetAllState();
                        }}
                        className="h-7.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1 rounded-xl"
                      >
                        <RotateCcw className="size-3" />
                        <span>{isRtl ? "تغییر فایل" : "Change file"}</span>
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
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

                    {analysis.totalConflictFields > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleApplyAllConflictChoice("excel")}
                          className="h-8 px-2.5 text-[11px] rounded-xl border-amber-500/35 text-amber-700 dark:text-amber-300 bg-amber-500/5 hover:bg-amber-500/15 gap-1.5"
                        >
                          <FileSpreadsheet className="size-3.5" />
                          <span>
                            {isRtl
                              ? "اعمال مقادیر اکسل در همه مغایرت‌ها"
                              : "Use Excel for all conflicts"}
                          </span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleApplyAllConflictChoice("db")}
                          className="h-8 px-2.5 text-[11px] rounded-xl border-blue-500/35 text-blue-700 dark:text-blue-300 bg-blue-500/5 hover:bg-blue-500/15 gap-1.5"
                        >
                          <Database className="size-3.5" />
                          <span>
                            {isRtl
                              ? "حفظ مقادیر فعلی بانک در همه مغایرت‌ها"
                              : "Keep DB for all conflicts"}
                          </span>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Per-Row Review List with Expandable Field-Level Comparison */}
                <div className="border border-border/50 rounded-2xl overflow-hidden bg-card/60 shadow-xs">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-muted/60 border-b border-border/40 text-[11px] font-semibold text-muted-foreground">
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
                          ? `لیست بررسی ردیف‌ها (${filteredClassified.length})`
                          : `Review rows (${filteredClassified.length})`}
                      </span>
                    </div>
                    <span className="fa-num">
                      {isRtl
                        ? `${savePlan.totalActiveChanges} ردیف آماده اعمال (${savePlan.overwrittenFieldsCount} جایگزینی مقدار قبلی)`
                        : `${savePlan.totalActiveChanges} active changes (${savePlan.overwrittenFieldsCount} overwrites)`}
                    </span>
                  </div>

                  <div className="max-h-[380px] overflow-y-auto custom-scrollbar divide-y divide-border/35">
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
                        const approvedCount = row.diffs.filter(
                          (d) => getFieldChoice(row.rowIndex, String(d.key)) === "excel"
                        ).length;

                        return (
                          <div
                            key={row.rowIndex}
                            className={`transition-colors ${
                              isChecked ? "bg-background" : "bg-muted/20 opacity-75"
                            }`}
                          >
                            {/* Row Summary Line */}
                            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-muted/25">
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
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-emerald-500/35 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5"
                                      >
                                        {t("importActionCreate")}
                                      </Badge>
                                    )}
                                    {row.status === "conflict" && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-amber-500/35 text-amber-600 dark:text-amber-400 bg-amber-500/10 fa-num"
                                      >
                                        {isRtl
                                          ? `${row.conflictCount} مغایرت`
                                          : `${row.conflictCount} conflict(s)`}
                                      </Badge>
                                    )}
                                    {row.status === "fill_only" && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-blue-500/35 text-blue-600 dark:text-blue-400 bg-blue-500/10 fa-num"
                                      >
                                        {isRtl
                                          ? `تکمیل ${row.fillEmptyCount} فیلد خالی`
                                          : `${row.fillEmptyCount} empty field(s)`}
                                      </Badge>
                                    )}
                                    {row.status === "identical" && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-border text-muted-foreground bg-muted/40"
                                      >
                                        {isRtl ? "تطابق کامل با بانک" : "Identical"}
                                      </Badge>
                                    )}
                                    {row.identityConflict && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-destructive/40 text-destructive bg-destructive/10"
                                      >
                                        {isRtl
                                          ? "تعارض تطابق شناسه"
                                          : "Identity conflict"}
                                      </Badge>
                                    )}
                                    {row.isDuplicateInFile && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] px-2 py-0.5 rounded-lg border-destructive/40 text-destructive bg-destructive/10"
                                      >
                                        {isRtl ? "تکراری در فایل" : "Duplicate in file"}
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
                                    {row.diffs.length > 0 && (
                                      <>
                                        <span>•</span>
                                        <span className="text-primary font-medium">
                                          {isRtl
                                            ? `${approvedCount} از ${row.diffs.length} تغییر تایید شده`
                                            : `${approvedCount}/${row.diffs.length} fields from Excel`}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {row.diffs.length > 0 && (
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
                                    <ArrowLeftRight className="size-3" />
                                    <span>
                                      {isExpanded
                                        ? isRtl
                                          ? "بستن مقایسه"
                                          : "Hide diffs"
                                        : isRtl
                                        ? `بررسی فیلدها (${row.diffs.length})`
                                        : `Review diffs (${row.diffs.length})`}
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

                            {/* Expanded Field-by-Field Discrepancy Picker */}
                            {isExpanded && row.existingUser && (
                              <div className="px-4 pb-4 pt-1 bg-muted/15 border-t border-border/30 space-y-3">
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

                                {row.conflictCount > 0 && (
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <span className="text-muted-foreground">
                                      {isRtl
                                        ? `مقایسه با رکورد فعلی: ${row.existingUser.fullNameFa || row.existingUser.name}`
                                        : `Comparing against: ${row.existingUser.fullNameFa || row.existingUser.name}`}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                          handleSetRowConflictChoice(
                                            row.rowIndex,
                                            "excel"
                                          )
                                        }
                                        className="h-6.5 px-2 text-[11px] rounded-lg text-amber-700 dark:text-amber-300 hover:bg-amber-500/10"
                                      >
                                        {isRtl
                                          ? "همه مغایرت‌ها از اکسل"
                                          : "All conflicts: Excel"}
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                          handleSetRowConflictChoice(row.rowIndex, "db")
                                        }
                                        className="h-6.5 px-2 text-[11px] rounded-lg text-blue-700 dark:text-blue-300 hover:bg-blue-500/10"
                                      >
                                        {isRtl
                                          ? "همه مغایرت‌ها از بانک"
                                          : "All conflicts: DB"}
                                      </Button>
                                    </div>
                                  </div>
                                )}

                                <div className="rounded-xl border border-border/50 overflow-hidden bg-background">
                                  <table className="w-full text-[11px] border-collapse">
                                    <thead className="bg-muted/50 text-muted-foreground border-b border-border/40">
                                      <tr>
                                        <th className="py-2 px-3 text-start">
                                          {isRtl ? "فیلد" : "Field"}
                                        </th>
                                        <th className="py-2 px-3 text-start">
                                          {isRtl
                                            ? "مقدار فعلی در بانک"
                                            : "Current DB Value"}
                                        </th>
                                        <th className="py-2 px-3 text-start">
                                          {isRtl ? "مقدار فایل اکسل" : "Excel Value"}
                                        </th>
                                        <th className="py-2 px-3 text-end">
                                          {isRtl ? "انتخاب نهایی" : "Selected Source"}
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/30">
                                      {row.diffs.map((diff) => {
                                        const choice = getFieldChoice(
                                          row.rowIndex,
                                          String(diff.key)
                                        );
                                        return (
                                          <tr
                                            key={String(diff.key)}
                                            className={
                                              diff.kind === "conflict"
                                                ? "bg-amber-500/[0.04]"
                                                : "bg-blue-500/[0.03]"
                                            }
                                          >
                                            <td className="py-2 px-3 font-semibold text-foreground">
                                              <div className="flex items-center gap-1.5">
                                                <span>{diff.label}</span>
                                                <Badge
                                                  variant="outline"
                                                  className={`text-[9px] px-1.5 py-0 rounded-md ${
                                                    diff.kind === "conflict"
                                                      ? "border-amber-500/40 text-amber-600 dark:text-amber-400"
                                                      : "border-blue-500/40 text-blue-600 dark:text-blue-400"
                                                  }`}
                                                >
                                                  {diff.kind === "conflict"
                                                    ? isRtl
                                                      ? "مغایرت"
                                                      : "Conflict"
                                                    : isRtl
                                                    ? "خالی در بانک"
                                                    : "Empty in DB"}
                                                </Badge>
                                              </div>
                                            </td>
                                            <td
                                              className={`py-2 px-3 fa-num ${
                                                choice === "db"
                                                  ? "font-bold text-blue-600 dark:text-blue-400"
                                                  : "text-muted-foreground line-through decoration-muted-foreground/50"
                                              }`}
                                            >
                                              {diff.dbValue || (
                                                <span className="italic opacity-60">
                                                  {isRtl ? "خالی" : "Empty"}
                                                </span>
                                              )}
                                            </td>
                                            <td
                                              className={`py-2 px-3 fa-num ${
                                                choice === "excel"
                                                  ? "font-bold text-emerald-600 dark:text-emerald-400"
                                                  : "text-muted-foreground opacity-70"
                                              }`}
                                            >
                                              {diff.excelValue}
                                            </td>
                                            <td className="py-2 px-3 text-end">
                                              <div className="inline-flex items-center gap-1">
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
                                                      String(diff.key),
                                                      "excel"
                                                    )
                                                  }
                                                  className="h-6 px-2 text-[10px] rounded-lg"
                                                >
                                                  {isRtl ? "اکسل" : "Excel"}
                                                </Button>
                                                <Button
                                                  type="button"
                                                  size="sm"
                                                  variant={
                                                    choice === "db"
                                                      ? "secondary"
                                                      : "outline"
                                                  }
                                                  onClick={() =>
                                                    setFieldChoice(
                                                      row.rowIndex,
                                                      String(diff.key),
                                                      "db"
                                                    )
                                                  }
                                                  className="h-6 px-2 text-[10px] rounded-lg"
                                                >
                                                  {isRtl ? "حفظ بانک" : "Keep DB"}
                                                </Button>
                                              </div>
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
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
                    ? `${savePlan.updatedUsersCount} ویرایش • ${savePlan.createdUsersCount} جدید • ${savePlan.overwrittenFieldsCount} جایگزینی`
                    : `${savePlan.updatedUsersCount} update • ${savePlan.createdUsersCount} new • ${savePlan.overwrittenFieldsCount} overwrite`}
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
