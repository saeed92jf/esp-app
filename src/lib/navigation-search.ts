// src/lib/navigation-search.ts
// ─────────────────────────────────────────────────────────────────────────────
// Rich Bilingual Navigation & Tools Auto-Search Registry

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { NAVIGATION, type NavColor } from "@/config/navigation";
import enMessages from "../../messages/en.json";
import faMessages from "../../messages/fa.json";

export interface NavSearchSource {
  href: string;
  labelKey: string;
  sectionLabelKey: string;
  icon?: PhosphorIcon;
  color?: NavColor;
  keywordsEn?: string[];
  keywordsFa?: string[];
}

export interface NavSearchItem {
  href: string;
  title: string;
  section: string;
  icon?: PhosphorIcon;
  color?: NavColor;
  keywords: string[];
  description?: string;
}

export interface AutoModuleSearchDoc {
  id: string;
  href: string;
  titleFa: string;
  titleEn: string;
  descriptionFa: string;
  descriptionEn: string;
  sectionFa: string;
  sectionEn: string;
  breadcrumbsFa: string[];
  breadcrumbsEn: string[];
  iconName: string;
  color: NavColor;
  keywords: string[];
}

const PERSIAN_DIGIT_MAP: Record<string, string> = {
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
  "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
  "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

/**
 * Normalizes text for fast, accurate Persian & English search (mirrors backend normalizer 1:1).
 */
export function normalizeSearchText(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .replace(/[۰-۹٠-٩]/g, (ch) => PERSIAN_DIGIT_MAP[ch] ?? ch)
    .replace(/[\u200C\u200D\u200E\u200F\ufeff]/g, " ")
    .replace(/[يىئ]/g, "ی")
    .replace(/[ك]/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .replace(/[ةۀ]/g, "ه")
    .replace(/[ؤ]/g, "و")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[-_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Built-in phonetic & semantic bridge so newly added English or Persian module names
 * automatically generate rich cross-language search keywords even without manual edits.
 */
const AUTO_TOKEN_TRANSLATIONS: Record<string, string[]> = {
  flow: ["فلو", "جریان", "فرایند", "دیاگرام", "مخزن"],
  datasheet: ["دیتاشیت", "مشخصات", "هوش مصنوعی", "pdf"],
  coding: ["کدینگ", "کدگذاری", "کد محصول", "قطعات"],
  material: ["متریال", "مواد", "فولاد", "ورق", "آلیاژ"],
  asset: ["اسست", "تجهیزات", "ماشین آلات", "دارایی", "کارخانه"],
  assets: ["اسست", "تجهیزات", "ماشین آلات", "دارایی ها"],
  warehouse: ["ویرهاوس", "انبار", "انبارداری", "موجودی", "قطعات", "کالا"],
  projects: ["پروژه", "پروژه‌ها", "مدیریت پروژه", "ترنسمیتال"],
  project: ["پروژه", "پروژه‌ها"],
  tasks: ["تسک", "تسک‌ها", "وظایف", "کارتابل", "کانبان"],
  task: ["تسک", "وظیفه"],
  experience: ["سوابق", "تجربیات", "سوابق پروژه"],
  atlas: ["اطلس", "مشتریان", "کارفرمایان", "صنایع"],
  clients: ["کلاینت", "کلاینت‌ها", "مشتریان", "کارفرمایان", "شرکت‌ها"],
  customers: ["مشتریان", "کارفرمایان", "کارفرما", "اطلس"],
  holdings: ["هلدینگ", "هلدینگ‌ها", "گروه صنعتی", "شرکت مادر"],
  licensors: ["لایسنسور", "لایسنسورها", "فناوری", "دانش فنی"],
  phonebook: ["دفترچه تلفن", "تلفن", "شماره داخلی", "تماس"],
  dictionary: ["دیکشنری", "واژه‌نامه", "اصطلاحات", "لغت"],
  insights: ["دانستنی", "دانستنی‌ها", "آیا می‌دانید", "نکات علمی"],
  videos: ["ویدیو", "ویدیوها", "فیلم", "آپارات", "آموزش"],
  gallery: ["گالری", "تصاویر", "عکس", "عکس‌ها", "گالری پروژه"],
  community: ["کامیونیتی", "انجمن", "تالار گفتگو", "پرسش و پاسخ"],
  personnel: ["پرسنل", "همکاران", "کارکنان", "دایرکتوری"],
  directory: ["دایرکتوری", "پرسنل", "دفترچه تلفن", "همکاران"],
  forms: ["فرم", "فرم‌ها", "فرم‌های سازمانی", "درخواست", "ایزو", "اسناد", "پرینت"],
  form: ["فرم", "درخواست", "مدرک"],
  dashboard: ["داشبورد", "میز کار", "آمار", "گزارش"],
  admin: ["ادمین", "مدیریت سیستم", "کاربران", "دسترسی"],
  profile: ["پروفایل", "حساب کاربری", "تنظیمات"],
  sitemap: ["نقشه سایت", "سایت مپ"],
  report: ["گزارش", "گزارشات"],
  reports: ["گزارشات", "گزارش"],
  bug: ["باگ", "خطا", "گزارش خطا", "پشتیبانی"],
  factory: ["کارخانه", "تولید", "کارگاه"],
  engineering: ["مهندسی", "فنی", "طراحی"],
  operations: ["عملیات", "اجرا"],
  media: ["رسانه", "آموزش"],
  organization: ["سازمان", "سازمانی", "چارت"],
};

const EXTRA_SYSTEM_ROUTES: Array<{
  href: string;
  labelKey: string;
  titleEn: string;
  titleFa: string;
  sectionEn: string;
  sectionFa: string;
  iconName: string;
  color: NavColor;
}> = [
  {
    href: "/dashboard",
    labelKey: "dashboard",
    titleEn: "ESP Dashboard",
    titleFa: "داشبورد مرکزی",
    sectionEn: "Workspace",
    sectionFa: "میز کار",
    iconName: "PresentationChart",
    color: "blue",
  },
  {
    href: "/admin",
    labelKey: "admin",
    titleEn: "ESP Admin Panel",
    titleFa: "پنل مدیریت سیستم",
    sectionEn: "System Admin",
    sectionFa: "مدیریت سیستم",
    iconName: "Fingerprint",
    color: "indigo",
  },
  {
    href: "/profile",
    labelKey: "profile",
    titleEn: "ESP Profile",
    titleFa: "پروفایل کاربری",
    sectionEn: "Account",
    sectionFa: "حساب کاربری",
    iconName: "User",
    color: "sky",
  },
  {
    href: "/bug-reports",
    labelKey: "bugReports",
    titleEn: "ESP Support & Issue Center",
    titleFa: "مرکز گزارش خطا و پشتیبانی",
    sectionEn: "Support",
    sectionFa: "پشتیبانی",
    iconName: "Lifebuoy",
    color: "rose",
  },
  {
    href: "/projects/all-projects",
    labelKey: "espExperience",
    titleEn: "ESP All Projects",
    titleFa: "همه پروژه‌ها",
    sectionEn: "ESP Projects",
    sectionFa: "پروژه‌ها",
    iconName: "Database",
    color: "indigo",
  },
  {
    href: "/sitemap",
    labelKey: "sitemap",
    titleEn: "ESP Sitemap",
    titleFa: "نقشه سایت",
    sectionEn: "Navigation",
    sectionFa: "ناوبری",
    iconName: "TreeStructure",
    color: "slate",
  },
];

/**
 * Comprehensive bilingual keywords for routes
 */
const BILINGUAL_KEYWORDS: Record<
  string,
  { en: string[]; fa: string[]; descriptionEn?: string; descriptionFa?: string; iconName?: string }
> = {
  "/ESP-Flow": {
    en: ["esp flow", "process flow", "diagram", "engineering flow", "simulation", "vessel", "pressure vessel", "asme", "asme sec viii", "shell", "head", "nozzle", "jacket", "calculation"],
    fa: ["ای اس پی فلو", "فلو", "جریان فرایند", "شبیه سازی", "دیاگرام مهندسی", "مخزن", "مخازن تحت فشار", "طراحی مخزن", "استاندارد ازمی", "محاسبات مهندسی"],
    descriptionEn: "ASME Section VIII Pressure Vessel Design & Interactive Flow",
    descriptionFa: "طراحی و محاسبات جامع مخازن تحت فشار استاندارد ASME",
    iconName: "TreeStructure",
  },
  "/datasheet-ai": {
    en: ["esp datasheet", "datasheet", "ai datasheet", "specification extraction", "ocr", "pdf", "document intelligence"],
    fa: ["ای اس پی دیتاشیت", "دیتاشیت", "استخراج مشخصات", "هوش مصنوعی", "تحلیل اسناد", "فایل pdf"],
    descriptionEn: "AI-Powered Technical Specification Extraction",
    descriptionFa: "استخراج هوشمند مشخصات فنی از دیتاشیت با هوش مصنوعی",
    iconName: "FileMagnifyingGlass",
  },
  "/engineering/esp-coding": {
    en: ["esp coding", "coding", "classification", "catalog", "equipment codification", "mesc", "product code", "formula"],
    fa: ["ای اس پی کدینگ", "کدگذاری", "کدینگ", "طبقه‌بندی قطعات", "کاتالوگ تجهیزات", "کد محصول", "فرمول کدگذاری"],
    descriptionEn: "Equipment Classification & Codification System",
    descriptionFa: "سامانه جامع کدگذاری قطعات، محصولات و مشخصات متریال",
    iconName: "TreeStructure",
  },
  "/engineering/esp-material": {
    en: ["esp material", "material", "materials", "master data", "steel", "alloy", "astm", "asme material", "form"],
    fa: ["ای اس پی متریال", "متریال", "بانک متریال", "مستر دیتای متریال", "فولاد", "آلیاژ", "ورق", "خواص مکانیکی"],
    descriptionEn: "Master Material Data & Mechanical Properties Directory",
    descriptionFa: "بانک مستر دیتای متریال، خواص مکانیکی و طبقه‌بندی فرم‌ها",
    iconName: "Database",
  },
  "/assets": {
    en: ["esp asset", "assets", "machinery", "equipment", "plant assets", "asset registry", "specifications", "maintenance"],
    fa: ["ای اس پی اسست", "اسست", "تجهیزات", "ماشین‌آلات", "شناسنامه تجهیزات", "دارایی‌ها", "اموال", "دستگاه‌ها"],
    descriptionEn: "Industrial Machinery & Asset Management Registry",
    descriptionFa: "شناسنامه ماشین‌آلات، اموال و تجهیزات صنعتی کارخانه",
    iconName: "Gauge",
  },
  "/warehouse": {
    en: ["esp warehouse", "warehouse", "inventory", "stock", "raw materials", "spare parts", "parts", "logistics", "sku", "pallet"],
    fa: ["ای اس پی ویرهاوس", "ویرهاوس", "انبار", "انبارداری", "موجودی", "قطعات", "متریال خام", "لجستیک", "پارت", "کالا"],
    descriptionEn: "Warehouse Inventory, Parts & Materials Storage",
    descriptionFa: "انبارداری، پالت‌بندی و مدیریت موجودی بیش از ۱۸,۰۰۰ قلم کالا",
    iconName: "Warehouse",
  },
  "/projects": {
    en: ["esp projects", "projects", "management", "project list", "deadlines", "engineering portfolio", "vdis", "transmittal"],
    fa: ["ای اس پی پروجکتس", "پروژه‌ها", "مدیریت پروژه", "لیست پروژه‌ها", "پروژه‌های مهندسی", "ترنسمیتال"],
    descriptionEn: "Engineering Projects Portfolio & Management",
    descriptionFa: "مدیریت و پیگیری پروژه‌های مهندسی، فازها و اسناد VDIS",
    iconName: "Kanban",
  },
  "/tasks": {
    en: ["esp tasks", "tasks", "todo", "activities", "checklist", "assignments", "kanban", "board"],
    fa: ["ای اس پی تسکس", "وظایف", "تسک‌ها", "تسک", "کارها", "چک‌لیست", "اقدامات", "کانبان", "کارتابل"],
    descriptionEn: "Task Tracking, Kanban Board & Workflow",
    descriptionFa: "مدیریت وظایف، بردهای کانبان و کارتابل مهندسی",
    iconName: "ListChecks",
  },
  "/projects/all-projects": {
    en: ["esp all projects", "all projects", "esp experience", "experience", "track record", "reference list", "supplied equipment", "case study"],
    fa: ["همه پروژه‌ها", "لیست همه پروژه‌ها", "ای اس پی اکسپرینس", "سوابق پروژه", "تجربیات", "لیست سوابق", "پروژه‌های انجام شده", "رزومه پروژه‌ها"],
    descriptionEn: "ESP All Projects — Company Project Records & Reference Track Record",
    descriptionFa: "همه پروژه‌های شرکت، سوابق فنی تجهیزات و مستندات مرجع",
    iconName: "Database",
  },
  "/projects/gallery": {
    en: ["esp gallery", "project gallery", "gallery", "photos", "images", "manufacturing photos", "site progress", "general png", "valves", "transparent png"],
    fa: ["گالری", "گالری پروژه", "گالری تصاویر", "تصاویر پروژه", "عکس ساخت", "پیشرفت سایت", "تصاویر عمومی", "بدون بک", "شیرآلات"],
    descriptionEn: "Project Photo Gallery, Products & Transparent PNG Assets Archive",
    descriptionFa: "گالری متمرکز تصاویر پروژه‌ها، محصولات و بانک تصاویر PNG بدون پس‌زمینه",
    iconName: "Images",
  },
  "/customers": {
    en: ["esp atlas", "esp clients", "esp customers", "customers", "clients", "petrochemical", "refinery", "holdings", "licensors"],
    fa: ["ای اس پی اطلس", "اطلس", "مشتریان", "کارفرمایان", "کلاینت‌ها", "پتروشیمی", "پالایشگاه", "هلدینگ", "لایسنسور"],
    descriptionEn: "Petrochemical, Refinery & Industrial Clients Directory",
    descriptionFa: "بانک اطلاعات جامع مجتمع‌ها، مشتریان، کارفرمایان و صنایع",
    iconName: "Buildings",
  },
  "/customers?tab=holdings": {
    en: ["esp holdings", "holdings", "parent companies", "industrial groups", "subsidiaries"],
    fa: ["هلدینگ‌ها", "هلدینگ", "شرکت‌های مادر", "گروه‌های صنعتی", "زیرمجموعه‌ها"],
    descriptionEn: "Industrial Holdings & Corporate Groups Directory",
    descriptionFa: "فهرست هلدینگ‌های صنعتی، شرکت‌های مادر و زیرمجموعه‌ها",
    iconName: "Database",
  },
  "/customers?tab=licensors": {
    en: ["esp licensors", "licensors", "technology licensors", "process licensors", "know how"],
    fa: ["لایسنسورها", "لایسنسور", "دارندگان دانش فنی", "تکنولوژی فرایندی"],
    descriptionEn: "Process Technology Licensors & Engineering Partners",
    descriptionFa: "لایسنسورهای فرآیندی و دارندگان دانش فنی مهندسی",
    iconName: "Factory",
  },
  "/customers?tab=phonebook": {
    en: ["esp phonebook", "phonebook", "client contacts", "managers contacts"],
    fa: ["دفترچه تلفن", "تماس کارفرمایان", "مدیران صنعتی", "شماره تماس"],
    descriptionEn: "Direct Contacts & Industrial Managers Phonebook",
    descriptionFa: "دفترچه تلفن مستقیم مدیران، کارشناسان و واحدهای صنعتی",
    iconName: "AddressBook",
  },
  "/directory": {
    en: ["esp personnel", "esp directory", "directory", "personnel", "staff", "employees", "organization", "phonebook", "contacts"],
    fa: ["ای اس پی پرسنل", "ای اس پی دایرکتوری", "همکاران", "پرسنل", "کارکنان", "راهنمای سازمانی", "دفترچه تلفن", "شماره داخلی"],
    descriptionEn: "Personnel Directory & Organizational Structure",
    descriptionFa: "اطلاعات پرسنلی، شماره‌های داخلی و راهنمای سازمانی همکاران",
    iconName: "AddressBook",
  },
  "/forms": {
    en: ["esp forms", "forms", "organizational forms", "iso", "requests", "leave", "purchase", "pdf", "archive", "approvals", "form builder"],
    fa: ["ای اس پی فرمز", "فرم‌ها", "فرم‌های سازمانی", "درخواست مرخصی", "درخواست کالا", "درخواست خرید", "فرم‌ساز", "آرشیو اسناد", "چاپ pdf", "تاییدات"],
    descriptionEn: "Organizational Forms, Requests, Approvals & PDF Document Archive",
    descriptionFa: "مدیریت جامع فرم‌های سازمانی، درخواست‌ها، گردش تأیید، صدور PDF و بایگانی اسناد",
    iconName: "FileText",
  },
  "/community": {
    en: ["esp community", "community", "q&a", "questions", "answers", "forum", "discussion"],
    fa: ["تالار گفتگو", "پرسش و پاسخ", "انجمن", "سوالات فنی", "کامیونیتی"],
    descriptionEn: "Collaborative Engineering Community & Q&A Forum",
    descriptionFa: "تالار گفتگو و پرسش و پاسخ تخصصی مهندسی",
    iconName: "ChatCircleDots",
  },
  "/dictionary": {
    en: ["esp dictionary", "dictionary", "glossary", "engineering dictionary", "terminology", "standards", "materials", "asme", "astm"],
    fa: ["دیکشنری", "واژه‌نامه", "اصطلاحات مهندسی", "دیکشنری تخصصی", "استانداردها", "واژگان فنی"],
    descriptionEn: "Engineering & Technical Terms Dictionary",
    descriptionFa: "مرجع واژگان تخصصی مهندسی، متریال و استانداردها",
    iconName: "BookOpenText",
  },
  "/did-you-know": {
    en: ["esp insights", "did you know", "engineering facts", "science", "formulas", "insights", "tips"],
    fa: ["آیا می‌دانید", "دانستنی‌های مهندسی", "نکات علمی", "فرمول‌ها", "دانستنی‌ها"],
    descriptionEn: "Engineering Facts, Empirical Formulas & Knowledge Cards",
    descriptionFa: "دانستنی‌های مهندسی، نکات علمی و فرمول‌های تجربی",
    iconName: "Lightbulb",
  },
  "/aparat": {
    en: ["esp videos", "videos", "recordings", "clips", "training", "tutorials", "aparat", "education"],
    fa: ["ویدیوها", "فیلم‌ها", "آموزش‌های ویدیویی", "آپارات", "دوره‌های آموزشی"],
    descriptionEn: "Educational Video Archive & Engineering Courses",
    descriptionFa: "آرشیو ویدئوهای آموزشی و دوره‌های تخصصی مهندسی",
    iconName: "VideoCamera",
  },
  "/sitemap": {
    en: ["esp sitemap", "sitemap", "map", "structure", "navigation", "architecture"],
    fa: ["نقشه سایت", "ساختار سامانه", "درخت ناوبری", "مسیرها"],
    descriptionEn: "Interactive System Sitemap & Tree Hierarchy",
    descriptionFa: "نمای درختی و تعاملی دسترسی به کلیه بخش‌های سامانه",
    iconName: "TreeStructure",
  },
  "/dashboard": {
    en: ["esp dashboard", "dashboard", "home", "overview", "kpi", "stats", "metrics", "analytics"],
    fa: ["داشبورد", "میز کار", "آمار کلی", "شاخص‌ها", "نمای کلی", "گزارشات"],
    descriptionEn: "Main Dashboard & Overview Analytics",
    descriptionFa: "داشبورد مرکزی، شاخص‌های کلیدی و آمار عملکرد",
    iconName: "PresentationChart",
  },
  "/admin": {
    en: ["esp admin", "admin", "users", "permissions", "rbac", "settings", "audit"],
    fa: ["ادمین", "مدیریت سیستم", "کاربران", "دسترسی‌ها", "تنظیمات سیستم"],
    descriptionEn: "System Administration & User Access Management",
    descriptionFa: "مدیریت کاربران، سطوح دسترسی ماژول‌ها و تنظیمات سیستم",
    iconName: "Fingerprint",
  },
  "/profile": {
    en: ["esp profile", "profile", "user", "account", "settings", "avatar"],
    fa: ["پروفایل", "حساب کاربری", "اطلاعات پرسنلی", "تنظیمات کاربر"],
    descriptionEn: "Personnel Profile & Account Management",
    descriptionFa: "پروفایل پرسنلی و مدیریت حساب کاربری",
    iconName: "User",
  },
  "/bug-reports": {
    en: ["bug reports", "issues", "issue center", "support", "error", "feedback"],
    fa: ["گزارش باگ", "ثبت خطا", "ایشو سنتر", "پشتیبانی", "تیکت"],
    descriptionEn: "Issue Center & System Bug Reports",
    descriptionFa: "مرکز ثبت خطاها، گزارش باگ‌ها و پشتیبانی سامانه",
    iconName: "Lifebuoy",
  },
};

function inferAutoKeywords(tokens: string[]): string[] {
  const out = new Set<string>();
  for (const raw of tokens) {
    const norm = normalizeSearchText(raw);
    if (!norm) continue;
    for (const part of norm.split(/\s+/)) {
      if (part.length < 2) continue;
      out.add(part);
      const mapped = AUTO_TOKEN_TRANSLATIONS[part];
      if (mapped) {
        mapped.forEach((m) => out.add(m));
      }
    }
  }
  return Array.from(out);
}

/**
 * Dynamically extracts EVERY module from NAVIGATION + EXTRA_SYSTEM_ROUTES + i18n messages
 * so any new module added to navigation.ts is automatically searchable in both FA & EN.
 */
export function buildNavigationModuleDocs(): AutoModuleSearchDoc[] {
  const enMenu = (enMessages as any)?.Menu || {};
  const faMenu = (faMessages as any)?.Menu || {};
  const seenHref = new Set<string>();
  const docs: AutoModuleSearchDoc[] = [];

  for (const group of NAVIGATION) {
    const sectionEn = enMenu.sections?.[group.labelKey] || group.title || group.labelKey;
    const sectionFa = faMenu.sections?.[group.labelKey] || group.titleFa || group.title || group.labelKey;

    for (const item of group.items) {
      if (seenHref.has(item.href)) continue;
      seenHref.add(item.href);

      const enItemTitle = enMenu.items?.[item.labelKey] || item.title || item.labelKey;
      const faItemTitle =
        item.titleFa && item.titleFa !== enItemTitle
          ? item.titleFa
          : faMenu.items?.[item.labelKey] || item.titleFa || item.title || item.labelKey;

      const known =
        BILINGUAL_KEYWORDS[item.href] ||
        BILINGUAL_KEYWORDS[item.href.toLowerCase()] || { en: [], fa: [] };

      const descEn = known.descriptionEn || enMenu.descriptions?.[item.labelKey] || `${enItemTitle} (${sectionEn})`;
      const descFa = known.descriptionFa || faMenu.descriptions?.[item.labelKey] || `${faItemTitle} (${sectionFa})`;

      const titleEn = enItemTitle === descEn ? enItemTitle : `${enItemTitle} — ${descEn.split(".")[0]}`;
      const titleFa =
        faItemTitle === enItemTitle
          ? `${faItemTitle} — ${descFa.split(".")[0]}`
          : `${faItemTitle} (${enItemTitle})`;

      const autoKw = inferAutoKeywords([
        enItemTitle,
        faItemTitle,
        item.labelKey,
        item.href,
        sectionEn,
        sectionFa,
      ]);

      const keywords = Array.from(
        new Set([
          enItemTitle,
          faItemTitle,
          item.labelKey,
          sectionEn,
          sectionFa,
          ...(known.en || []),
          ...(known.fa || []),
          ...autoKw,
          "ماژول",
          "module",
        ])
      ).filter(Boolean);

      docs.push({
        id: `mod-${item.href}`,
        href: item.href,
        titleFa,
        titleEn,
        descriptionFa: descFa,
        descriptionEn: descEn,
        sectionFa,
        sectionEn,
        breadcrumbsFa: ["سامانه پارس", sectionFa, faItemTitle],
        breadcrumbsEn: ["ESP Platform", sectionEn, enItemTitle],
        iconName: known.iconName || "SquaresFour",
        color: item.color ?? group.color ?? "blue",
        keywords,
      });
    }
  }

  for (const extra of EXTRA_SYSTEM_ROUTES) {
    if (seenHref.has(extra.href)) continue;
    seenHref.add(extra.href);

    const known = BILINGUAL_KEYWORDS[extra.href] || { en: [], fa: [] };
    const descEn = known.descriptionEn || enMenu.descriptions?.[extra.labelKey] || extra.titleEn;
    const descFa = known.descriptionFa || faMenu.descriptions?.[extra.labelKey] || extra.titleFa;
    const autoKw = inferAutoKeywords([extra.titleEn, extra.titleFa, extra.labelKey, extra.href]);

    docs.push({
      id: `mod-${extra.href}`,
      href: extra.href,
      titleFa: extra.titleFa,
      titleEn: extra.titleEn,
      descriptionFa: descFa,
      descriptionEn: descEn,
      sectionFa: extra.sectionFa,
      sectionEn: extra.sectionEn,
      breadcrumbsFa: ["سامانه پارس", extra.sectionFa, extra.titleFa],
      breadcrumbsEn: ["ESP Platform", extra.sectionEn, extra.titleEn],
      iconName: extra.iconName,
      color: extra.color,
      keywords: Array.from(
        new Set([extra.titleEn, extra.titleFa, ...(known.en || []), ...(known.fa || []), ...autoKw, "ماژول", "module"])
      ),
    });
  }

  return docs;
}

export const ALL_AUTO_MODULE_DOCS: AutoModuleSearchDoc[] = buildNavigationModuleDocs();

export const NAV_SEARCH_SOURCE: NavSearchSource[] = NAVIGATION.flatMap((group) =>
  group.items.map((item) => {
    const bilingual =
      BILINGUAL_KEYWORDS[item.href] ||
      BILINGUAL_KEYWORDS[item.href.toLowerCase()] || { en: [], fa: [] };
    const autoKw = inferAutoKeywords([item.title || "", item.titleFa || "", item.labelKey, item.href]);
    return {
      href: item.href,
      labelKey: item.labelKey,
      sectionLabelKey: group.labelKey,
      icon: item.icon ?? group.icon,
      color: item.color ?? group.color,
      keywordsEn: Array.from(new Set([...(bilingual.en || []), ...autoKw])),
      keywordsFa: Array.from(new Set([...(bilingual.fa || []), ...autoKw])),
    };
  })
);

export function getBilingualKeywords(href: string) {
  return (
    BILINGUAL_KEYWORDS[href] ??
    BILINGUAL_KEYWORDS[href.toLowerCase()] ?? { en: [], fa: [] }
  );
}
