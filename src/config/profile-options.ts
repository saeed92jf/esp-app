// src/config/profile-options.ts
// ─────────────────────────────────────────────────────────────────────────────
// کاتالوگ جامع و یکپارچه انتخاب‌ها (Comboboxes) برای تمام بخش‌های سامانه:
// - فرم پروفایل کاربری (PersonnelForm)
// - درخواست‌های ویرایش پروفایل و تایید مدارک در ادمین (AdminRequests)
// - ایجاد و ویرایش کاربر توسط ادمین (AdminUserConfig)
// - جدول و کارتهای نمایش کاربران (AdminUsersTable / UserInfo)
// ─────────────────────────────────────────────────────────────────────────────

import { ComboboxOption } from "@/components/ui/combobox";
export {
  DEGREE_DEFINITIONS,
  STUDY_FIELD_DEFINITIONS,
  UNIVERSITY_DEFINITIONS,
  getDegreeOptions,
  getStudyFieldOptions,
  getUniversityOptions,
  getGraduationYearOptions,
  resolveDegreeLabel,
  resolveStudyFieldLabel,
  resolveUniversityLabel,
} from "@/modules/profile/data/education-options";

export interface OptionDefinition {
  key: string;
  labelFa: string;
  labelEn: string;
}

// ─── ۱. بیمه تکمیلی (Supplementary Insurance Plans) ──────────────────────────
export const SUPPLEMENTARY_PLAN_DEFINITIONS: OptionDefinition[] = [
  { key: "golden", labelFa: "طرح طلایی (کامل)", labelEn: "Golden Plan" },
  { key: "silver", labelFa: "طرح نقره‌ای", labelEn: "Silver Plan" },
  { key: "special", labelFa: "طرح ویژه", labelEn: "Special Plan" },
  { key: "none", labelFa: "فاقد بیمه تکمیلی (تقاضا ندارم)", labelEn: "None" },
  { key: "other", labelFa: "سایر طرح‌ها", labelEn: "Other Plan" },
];

export function getSupplementaryPlanOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  return SUPPLEMENTARY_PLAN_DEFINITIONS.map((p) => ({
    value: p.key,
    label: isFa ? p.labelFa : p.labelEn,
    triggerLabel: isFa ? p.labelFa : p.labelEn,
  }));
}

// ─── ۲. بیمه پایه (Basic Insurance Providers) ────────────────────────────────
export const INSURANCE_PROVIDER_DEFINITIONS: OptionDefinition[] = [
  { key: "social_security", labelFa: "تأمین اجتماعی", labelEn: "Social Security" },
  { key: "health_insurance", labelFa: "خدمات درمانی / سلامت", labelEn: "Health Services" },
  { key: "armed_forces", labelFa: "خدمات درمانی نیروهای مسلح", labelEn: "Armed Forces" },
  { key: "none", labelFa: "فاقد بیمه پایه", labelEn: "None" },
  { key: "other", labelFa: "سایر صندوق‌های بیمه", labelEn: "Other" },
];

export function getInsuranceProviderOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  return INSURANCE_PROVIDER_DEFINITIONS.map((p) => ({
    value: isFa ? p.labelFa : p.key,
    label: isFa ? p.labelFa : p.labelEn,
    triggerLabel: isFa ? p.labelFa : p.labelEn,
  }));
}

// ─── ۳. محل خدمت (Work Locations: فقط کارخانه و دفتر) ─────────────────────
export const WORK_LOCATION_DEFINITIONS: OptionDefinition[] = [
  { key: "factory", labelFa: "کارخانه", labelEn: "Factory" },
  { key: "office", labelFa: "دفتر", labelEn: "Office" },
];

export function getWorkLocationOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  return WORK_LOCATION_DEFINITIONS.map((w) => ({
    value: w.key,
    label: isFa ? w.labelFa : w.labelEn,
    triggerLabel: isFa ? w.labelFa : w.labelEn,
  }));
}

// ─── ۴. نوع قرارداد (Contract Types) ────────────────────────────────────────
export const CONTRACT_TYPE_DEFINITIONS: OptionDefinition[] = [
  { key: "full_time", labelFa: "تمام وقت", labelEn: "Full-Time" },
  { key: "part_time", labelFa: "پاره وقت", labelEn: "Part-Time" },
  { key: "contractual", labelFa: "قراردادی", labelEn: "Contractual" },
  { key: "project", labelFa: "پروژه‌ای", labelEn: "Project-Based" },
  { key: "probation", labelFa: "آزمایشی", labelEn: "Probationary" },
];

export function getContractTypeOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  return CONTRACT_TYPE_DEFINITIONS.map((c) => ({
    value: c.key,
    label: isFa ? c.labelFa : c.labelEn,
    triggerLabel: isFa ? c.labelFa : c.labelEn,
  }));
}

// ─── ۵. وضعیت تاهل (Marital Status) ─────────────────────────────────────────
export const MARITAL_STATUS_DEFINITIONS: OptionDefinition[] = [
  { key: "single", labelFa: "مجرد", labelEn: "Single" },
  { key: "married", labelFa: "متأهل", labelEn: "Married" },
  { key: "other", labelFa: "سایر", labelEn: "Other" },
];

export function getMaritalStatusOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  return MARITAL_STATUS_DEFINITIONS.map((m) => ({
    value: m.key,
    label: isFa ? m.labelFa : m.labelEn,
    triggerLabel: isFa ? m.labelFa : m.labelEn,
  }));
}

// ─── ۶. وضعیت نظام وظیفه (Military Duty - Unified with ESP_MILITARY_STATUSES) ──
export const MILITARY_STATUS_DEFINITIONS: OptionDefinition[] = [
  { key: "پایان خدمت", labelFa: "کارت پایان خدمت", labelEn: "Completed Military Service" },
  { key: "معافیت دائم", labelFa: "معافیت دائم (پزشکی / کفالت / موارد خاص)", labelEn: "Permanent Exemption (Medical / Sponsorship / Special)" },
  { key: "معافیت تحصیلی", labelFa: "معافیت تحصیلی", labelEn: "Educational Exemption" },
  { key: "در حال خدمت", labelFa: "در حال خدمت", labelEn: "In Service" },
  { key: "مشمول", labelFa: "مشمول خدمت نظام وظیفه", labelEn: "Eligible for Service" },
  { key: "عدم شمول (بانوان)", labelFa: "عدم شمول (بانوان)", labelEn: "Not Applicable (Female)" },
];

export function getMilitaryStatusOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  return MILITARY_STATUS_DEFINITIONS.map((m) => ({
    value: m.key,
    label: isFa ? m.labelFa : m.labelEn,
    triggerLabel: isFa ? m.labelFa : m.labelEn,
  }));
}

// ─── ۷. نسبت تکفل (Relationships) ──────────────────────────────────────────
export const RELATIONSHIP_DEFINITIONS: OptionDefinition[] = [
  { key: "spouse", labelFa: "همسر", labelEn: "Spouse" },
  { key: "child", labelFa: "فرزند", labelEn: "Child" },
  { key: "father", labelFa: "پدر", labelEn: "Father" },
  { key: "mother", labelFa: "مادر", labelEn: "Mother" },
  { key: "other", labelFa: "سایر بستگان تحت تکفل", labelEn: "Other Dependent" },
];

export function getRelationshipOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  return RELATIONSHIP_DEFINITIONS.map((r) => ({
    value: r.key,
    label: isFa ? r.labelFa : r.labelEn,
    triggerLabel: isFa ? r.labelFa : r.labelEn,
  }));
}

// ─── ۸. بانک‌های کشور (Iranian Banks) ────────────────────────────────────────
export const IRANIAN_BANK_LIST: OptionDefinition[] = [
  { key: "بانک ملت", labelFa: "بانک ملت", labelEn: "Bank Mellat" },
  { key: "بانک ملی ایران", labelFa: "بانک ملی ایران", labelEn: "Bank Melli Iran" },
  { key: "بانک صادرات ایران", labelFa: "بانک صادرات ایران", labelEn: "Bank Saderat Iran" },
  { key: "بانک تجارت", labelFa: "بانک تجارت", labelEn: "Tejarat Bank" },
  { key: "بانک سپه", labelFa: "بانک سپه", labelEn: "Bank Sepah" },
  { key: "بانک پاسارگاد", labelFa: "بانک پاسارگاد", labelEn: "Bank Pasargad" },
  { key: "بانک سامان", labelFa: "بانک سامان", labelEn: "Saman Bank" },
  { key: "بانک پارسیان", labelFa: "بانک پارسیان", labelEn: "Parsian Bank" },
  { key: "بانک رفاه کارگران", labelFa: "بانک رفاه کارگران", labelEn: "Refah Bank" },
  { key: "بانک کشاورزی", labelFa: "بانک کشاورزی", labelEn: "Keshavarzi Bank" },
  { key: "بانک مسکن", labelFa: "بانک مسکن", labelEn: "Bank Maskan" },
  { key: "بانک شهر", labelFa: "بانک شهر", labelEn: "Shahr Bank" },
  { key: "بانک اقتصاد نوین", labelFa: "بانک اقتصاد نوین", labelEn: "EN Bank (Eghtesad Novin)" },
  { key: "بانک کارآفرین", labelFa: "بانک کارآفرین", labelEn: "Karafarin Bank" },
  { key: "بانک سینا", labelFa: "بانک سینا", labelEn: "Sina Bank" },
  { key: "بانک آینده", labelFa: "بانک آینده", labelEn: "Ayandeh Bank" },
  { key: "بانک دی", labelFa: "بانک دی", labelEn: "Day Bank" },
  { key: "بانک گردشگری", labelFa: "بانک گردشگری", labelEn: "Tourism Bank" },
  { key: "بانک خاورمیانه", labelFa: "بانک خاورمیانه", labelEn: "Middle East Bank" },
  { key: "بانک سرمایه", labelFa: "بانک سرمایه", labelEn: "Sarmayeh Bank" },
  { key: "بانک ایران زمین", labelFa: "بانک ایران زمین", labelEn: "Iran Zamin Bank" },
  { key: "پست بانک ایران", labelFa: "پست بانک ایران", labelEn: "Post Bank of Iran" },
  { key: "بانک قرض‌الحسنه مهر ایران", labelFa: "بانک قرض‌الحسنه مهر ایران", labelEn: "Mehr Iran Bank" },
  { key: "بانک قرض‌الحسنه رسالت", labelFa: "بانک قرض‌الحسنه رسالت", labelEn: "Resalat Bank" },
  { key: "بلوبانک (سامان)", labelFa: "بلوبانک (سامان)", labelEn: "BluBank (Saman)" },
  { key: "سایر بانک‌ها", labelFa: "سایر بانک‌ها", labelEn: "Other Bank" },
];

export function getBankNameOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  return IRANIAN_BANK_LIST.map((b) => ({
    value: b.key,
    label: isFa ? b.labelFa : b.labelEn,
    triggerLabel: isFa ? b.labelFa : b.labelEn,
  }));
}

export function resolveBankNameLabel(raw?: string, locale = "fa"): string {
  const clean = (raw || "").trim();
  if (!clean) return "";
  const isFa = locale === "fa";
  const matched = IRANIAN_BANK_LIST.find(
    (b) => b.key === clean || b.labelFa === clean || b.labelEn.toLowerCase() === clean.toLowerCase()
  );
  if (matched) return isFa ? matched.labelFa : matched.labelEn;
  return clean;
}

// ─── ۹. سال‌ها و ماه‌های سابقه بیمه (Insurance History Years & Months) ───────
export function getInsuranceHistoryYearOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  const opts: ComboboxOption[] = [];
  for (let y = 1410; y >= 1375; y--) {
    const str = String(y);
    opts.push({
      value: str,
      label: isFa ? `سال ${str}` : `Year ${str}`,
      triggerLabel: isFa ? `سال ${str}` : str,
    });
  }
  return opts;
}

export function getInsuranceHistoryMonthsOptions(locale: string): ComboboxOption[] {
  const isFa = locale === "fa";
  const opts: ComboboxOption[] = [];
  for (let m = 12; m >= 1; m--) {
    opts.push({
      value: String(m),
      label: isFa ? `${m} ماه` : `${m} ${m === 1 ? "month" : "months"}`,
      triggerLabel: isFa ? `${m} ماه` : `${m} mo`,
    });
  }
  return opts;
}

