import { getLiveOrganizationDepartments, resolveOrganizationDepartment } from "@/config/organization";
import { formatPersonName, formatWorkLocation } from "@/lib/person-names";
import {
  formatCorporateEmailDisplay,
  getLocalizedDepartmentName,
  getLocalizedDirectManagerName,
  getLocalizedJobTitle as getAdminLocalizedJobTitle,
  isPlaceholderOrMissingEmail,
} from "@/modules/admin/components/AdminUsersTable";
import type { User } from "@/modules/admin/types/admin.types";
import type { PersonnelItem } from "./types";

/**
 * Extracts the appropriate language segment from bilingual slash-separated strings,
 * e.g., "Engineering / مهندسی" or "دفتر تهران / Tehran Office".
 */
export function getLocalizedText(rawText: string | null | undefined, locale: string): string {
  if (!rawText) return "";
  const trimmed = rawText.trim();
  if (!trimmed.includes("/")) return trimmed;

  const parts = trimmed.split("/").map((s) => s.trim());
  if (parts.length < 2) return trimmed;

  const isFirstFa = /[\u0600-\u06FF]/.test(parts[0]);
  const isSecondFa = /[\u0600-\u06FF]/.test(parts[1]);

  if (locale === "fa") {
    if (isFirstFa) return parts[0];
    if (isSecondFa) return parts[1];
    return parts[0];
  }
  if (!isFirstFa && isSecondFa) return parts[0];
  if (isFirstFa && !isSecondFa) return parts[1];
  return parts[1] || parts[0];
}

/**
 * Resolves a stable canonical department key so Combobox selection persists seamlessly across FA <-> EN switches.
 */
export function getDirectoryDepartmentKey(rawDept: string | null | undefined): string {
  const clean = (rawDept || "").trim();
  if (!clean) return "";
  const resolved = resolveOrganizationDepartment(clean, getLiveOrganizationDepartments());
  if (resolved) return resolved.id;
  return clean.toLowerCase();
}

/**
 * Resolves localized department label strictly in the active language.
 */
export function getDirectoryDepartmentLabel(rawDept: string | null | undefined, locale: string): string {
  const clean = (rawDept || "").trim();
  if (!clean) return "";
  const localized = getLocalizedDepartmentName(clean, locale);
  if (localized === clean && clean.includes("/")) {
    return getLocalizedText(clean, locale);
  }
  return localized;
}

/**
 * Resolves job title strictly in the active language using org position catalog + bilingual formatter.
 */
export function getLocalizedJobTitle(person: PersonnelItem | undefined | null, locale: string): string {
  if (!person) return "";
  const isFa = locale === "fa";
  const liveDepts = getLiveOrganizationDepartments();

  if (isFa) {
    const rawFa = person.jobTitleFa || person.jobPosition || person.jobTitleEn || person.jobPositionEn || "";
    const resolved = getAdminLocalizedJobTitle(
      rawFa,
      person.department || undefined,
      "fa",
      person.orgPositionId || undefined,
      liveDepts
    );
    return resolved === "بدون سمت" && rawFa && /[\u0600-\u06FF]/.test(rawFa)
      ? getLocalizedText(rawFa, "fa")
      : resolved;
  }

  const rawEn = person.jobTitleEn || person.jobPositionEn || person.jobTitleFa || person.jobPosition || "";
  if (person.jobTitleEn && !/[\u0600-\u06FF]/.test(person.jobTitleEn)) {
    return getLocalizedText(person.jobTitleEn, "en");
  }
  const resolved = getAdminLocalizedJobTitle(
    rawEn,
    person.department || undefined,
    "en",
    person.orgPositionId || undefined,
    liveDepts
  );
  return resolved;
}

/**
 * Returns strictly the name in the active language (transliterated/resolved cleanly if one side is missing).
 */
export function getSingleLocalizedName(person: PersonnelItem, locale: string): string {
  const isFa = locale === "fa";
  if (isFa) {
    const faCandidate = person.fullNameFa || person.fullNameEn || "";
    return /[\u0600-\u06FF]/.test(faCandidate)
      ? faCandidate
      : formatPersonName(faCandidate, "fa");
  }
  const combinedEn =
    person.firstName && person.lastName
      ? `${person.firstName} ${person.lastName}`.trim()
      : "";
  const enCandidate = combinedEn || person.fullNameEn || "";
  if (enCandidate && !/[\u0600-\u06FF]/.test(enCandidate)) {
    return enCandidate;
  }
  return formatPersonName(person.fullNameFa || person.fullNameEn, "en");
}

/**
 * Adapts directory records to User-compatible objects for direct manager localization.
 */
export function toDirectoryUsersForLookup(personnel: PersonnelItem[]): User[] {
  return personnel.map(
    (p) =>
      ({
        id: p.id,
        name: p.fullNameFa || p.fullNameEn,
        fullName: p.fullNameEn,
        fullNameFa: p.fullNameFa,
        firstName: p.firstName,
        lastName: p.lastName,
        firstNameFa: p.firstNameFa,
        lastNameFa: p.lastNameFa,
        email: p.email || "",
        role: (p.role as User["role"]) || "staff",
        department: p.department || undefined,
        jobTitle: p.jobTitleFa || p.jobPosition || undefined,
        jobPosition: p.jobPosition || undefined,
        orgPositionId: p.orgPositionId || undefined,
        manager: p.manager || undefined,
        directManager: p.manager || undefined,
        personnelCode: p.personnelCode ? String(p.personnelCode) : undefined,
        employeeId: p.personnelCode ? String(p.personnelCode) : undefined,
        accountStatus: p.isActive ? "active" : "inactive",
        employmentStatus: p.isActive ? "فعال" : "قطع همکاری",
        status: p.isActive ? "online" : "offline",
      }) as User
  );
}

/**
 * Resolves direct manager display name in active locale cleanly.
 */
export function getDirectoryManagerLabel(
  person: PersonnelItem,
  allUsersLookup: User[],
  locale: string
): string {
  const rawManager = (person.manager || "").trim();
  if (!rawManager || rawManager === "-" || rawManager === "--") return "";
  const targetUser = allUsersLookup.find((u) => u.id === person.id);
  const resolved = getLocalizedDirectManagerName(rawManager, allUsersLookup, locale, {
    targetUser,
    departments: getLiveOrganizationDepartments(),
  });
  return resolved.replace(/\s*\(.*?\)/, "").trim();
}

const PERSIAN_DIGIT_CHARS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

function toFaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGIT_CHARS[Number(d)] ?? d);
}

function toEnDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

const ORDINAL_FLOORS: Array<{ num: number; en: string; fa: string; patterns: RegExp }> = [
  { num: 0, en: "Ground Floor", fa: "طبقه همکف", patterns: /\b(ground|grourd)\b|همکف/i },
  { num: 1, en: "First Floor", fa: "طبقه اول", patterns: /\b(first|1st)\b|اول|یکم/i },
  { num: 2, en: "Second Floor", fa: "طبقه دوم", patterns: /\b(second|2nd)\b|دوم/i },
  { num: 3, en: "Third Floor", fa: "طبقه سوم", patterns: /\b(third|3rd)\b|سوم/i },
  { num: 4, en: "Fourth Floor", fa: "طبقه چهارم", patterns: /\b(fourth|4th)\b|چهارم/i },
  { num: 5, en: "Fifth Floor", fa: "طبقه پنجم", patterns: /\b(fifth|5th)\b|پنجم/i },
  { num: 6, en: "Sixth Floor", fa: "طبقه ششم", patterns: /\b(sixth|6th)\b|ششم/i },
];

/**
 * Formats building floor & optional unit label cleanly in active locale (FA / EN).
 */
export function getDirectoryFloorLabel(
  rawFloor: string | null | undefined,
  locale: string
): string {
  const clean = (rawFloor || "").trim();
  if (!clean) return "";
  if (clean.includes("/")) {
    const picked = getLocalizedText(clean, locale);
    return locale === "fa" ? toFaDigits(picked) : toEnDigits(picked);
  }

  const isFa = locale === "fa";
  const normalizedEnDigits = toEnDigits(clean);

  if (/\bfactory\b|کارخانه/i.test(clean)) {
    return isFa ? "کارخانه" : "Factory";
  }
  if (/\bbasement\b|زیرزمین/i.test(clean)) {
    return isFa ? "زیرزمین" : "Basement";
  }

  // Extract optional unit suffix such as "واحد 5" / "Unit 5"
  const unitMatch = normalizedEnDigits.match(/(?:واحد|unit)\s*[-:#]?\s*(\d+)/i);
  const unitSuffix = unitMatch
    ? isFa
      ? ` - واحد ${toFaDigits(unitMatch[1])}`
      : ` - Unit ${unitMatch[1]}`
    : "";

  for (const item of ORDINAL_FLOORS) {
    if (item.patterns.test(normalizedEnDigits)) {
      return `${isFa ? item.fa : item.en}${unitSuffix}`;
    }
  }

  const numMatch = normalizedEnDigits.replace(/(?:واحد|unit)\s*[-:#]?\s*\d+/i, "").match(/\b(\d+)\b/);
  if (numMatch) {
    const floorNum = Number(numMatch[1]);
    const matchedOrd = ORDINAL_FLOORS.find((o) => o.num === floorNum);
    if (matchedOrd) {
      return `${isFa ? matchedOrd.fa : matchedOrd.en}${unitSuffix}`;
    }
    return isFa ? `طبقه ${toFaDigits(floorNum)}${unitSuffix}` : `Floor ${floorNum}${unitSuffix}`;
  }

  return isFa ? toFaDigits(clean) : toEnDigits(clean);
}

/**
 * Formats work location strictly in active locale.
 */
export function getDirectoryLocationLabel(rawLoc: string | null | undefined, locale: string): string {
  const clean = (rawLoc || "").trim();
  if (!clean) return "";
  if (clean.includes("/")) {
    return getLocalizedText(clean, locale);
  }
  return formatWorkLocation(clean, locale);
}

/**
 * Validates and formats email display (returns empty string for placeholder/missing emails).
 */
export function getDirectoryValidEmail(email: string | null | undefined): string {
  if (!email || isPlaceholderOrMissingEmail(email)) return "";
  return email.trim();
}

export { formatCorporateEmailDisplay };
