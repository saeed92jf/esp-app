// src/modules/admin/data/corporate-org-chart.ts
// ─────────────────────────────────────────────────────────────────────────────
// چارت سازمانی رسمی و کنترل‌شده شرکت یوروسلات پارس (Euroslot Pars)
// مدرک تحت کنترل تضمین کیفیت (Quality Assurance Controlled Document)
// Doc. No.: ESP-L-ORG-000-001 | Code No.: ESP-CH-001 | Rev: 01 | Date: 01/01/18 (96/10/11)
// ─────────────────────────────────────────────────────────────────────────────

import type { User } from "../types/admin.types";

export type OrgTierLevel = 1 | 2 | 3 | 4;
export type ReportingLineType = "solid" | "dashed"; // solid = direct, dashed = matrix/project

export type OrgCategoryColor =
  | "rose"
  | "slate"
  | "amber"
  | "blue"
  | "emerald"
  | "violet"
  | "teal"
  | "indigo"
  | "cyan"
  | "yellow"
  | "orange";

export interface OrgTierDefinition {
  tier: OrgTierLevel;
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
  badgeClass: string;
  colorClass: string;
  borderClass: string;
  bgClass: string;
}

export interface OrgPositionNode {
  id: string;
  titleFa: string;
  titleEn: string;
  subtitleFa?: string;
  subtitleEn?: string;
  tier: OrgTierLevel;
  reportingLine?: ReportingLineType; // 'solid' = direct, 'dashed' = matrix/project
  count?: number; // e.g. x2, x3
  isMatrixPool?: boolean;
  notesFa?: string;
  notesEn?: string;
  /** Keywords to match against user.jobTitle / user.jobPosition (case-insensitive) */
  matchKeywords: string[];
  children?: OrgPositionNode[];
}

export interface OrgSubUnit {
  id: string;
  titleFa: string;
  titleEn: string;
  tier?: OrgTierLevel;
  reportingLine?: ReportingLineType;
  isMatrixPool?: boolean;
  positions: OrgPositionNode[];
}

export interface OrgDivision {
  id: string;
  code: string;
  letter?: string; // "A" | "B" | "C" ... "J"
  group: "support" | "vp" | "executive" | "advisory";
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
  departmentNameFa: string;
  departmentNameEn: string;
  color: OrgCategoryColor;
  headKeywords: string[];
  managerNode?: OrgPositionNode;
  directPositions: OrgPositionNode[];
  subUnits: OrgSubUnit[];
}

// ── 1. Document Metadata (شناسنامه مدرک) ──────────────────────────────────────
export const ORG_CHART_METADATA = {
  companyNameFa: "یوروسلات پارس",
  companyNameEn: "Euroslot Pars",
  documentTitleFa: "چارت سازمانی",
  documentTitleEn: "Organization Chart",
  documentNo: "ESP-L-ORG-000-001",
  codeNo: "ESP-CH-001",
  documentCode: "ESP-CH-001", // backwards-compat
  revision: "01",
  issueDateGregorian: "01/01/18",
  issueDateJalali: "96/10/11",
  controlStatusFa: "مدرک تحت کنترل - تضمین کیفیت",
  controlStatusEn: "Controlled Document - Quality Assurance",
  sourceUrl: "https://euroslotpars.com/organization-chart/",
};

// ── 2. Organizational Tiers (طبقه بندی ۴ سطحی چارت - ستون سمت راست) ─────────
export const ORGANIZATIONAL_TIERS: OrgTierDefinition[] = [
  {
    tier: 1,
    titleFa: "مدیریت ارشد",
    titleEn: "Top Management",
    subtitleFa: "ریاست هیئت مدیره، مدیرعامل و معاونت اجرایی",
    subtitleEn: "Chairman of the Board, CEO & Executive Deputy (COO)",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    colorClass: "text-rose-600 dark:text-rose-400",
    borderClass: "border-rose-500/40",
    bgClass: "bg-rose-500/5",
  },
  {
    tier: 2,
    titleFa: "مدیریت و سرپرستی",
    titleEn: "Management & Supervision",
    subtitleFa: "مدیران دپارتمان‌ها و سرپرستان واحدهای تخصصی",
    subtitleEn: "Department Managers & Unit Supervisors",
    badgeClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
    colorClass: "text-blue-600 dark:text-blue-400",
    borderClass: "border-blue-500/40",
    bgClass: "bg-blue-500/5",
  },
  {
    tier: 3,
    titleFa: "کارشناسی",
    titleEn: "Specialists / Experts",
    subtitleFa: "مهندسان، تحلیل‌گران، کارشناسان و بازرسان فنی",
    subtitleEn: "Specialists, Engineers, Technicians & Officers",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    colorClass: "text-emerald-600 dark:text-emerald-400",
    borderClass: "border-emerald-500/40",
    bgClass: "bg-emerald-500/5",
  },
  {
    tier: 4,
    titleFa: "کارگری",
    titleEn: "Blue-Collar / Operational Staff",
    subtitleFa: "استادکاران، اپراتورهای ماشین‌آلات و نیروهای عملیاتی",
    subtitleEn: "Skilled Workers, Operators & Field Staff",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    colorClass: "text-amber-600 dark:text-amber-400",
    borderClass: "border-amber-500/40",
    bgClass: "bg-amber-500/5",
  },
];

// ── 3. TIER 1: TOP MANAGEMENT (مدیریت ارشد) ───────────────────────────────────

/** Chairman of the Board | رئیس هیئت مدیره */
export const CHAIRMAN_NODE: OrgPositionNode = {
  id: "chairman",
  titleFa: "رئیس هیئت مدیره",
  titleEn: "Chairman of the Board",
  subtitleFa: "ریاست عالی و راهبری استراتژیک شرکت",
  subtitleEn: "Strategic Governance & Board Leadership",
  tier: 1,
  reportingLine: "solid",
  matchKeywords: [
    "رئیس هیئت مدیره",
    "رئیس هیئت",
    "chairman of the board",
    "chairman",
    "هیئت مدیره",
    "board",
  ],
};

/** Backwards-compatibility alias for BOARD_NODE */
export const BOARD_NODE: OrgPositionNode = CHAIRMAN_NODE;

/** Managing Director (CEO) | مدیر عامل (Reports to Chairman) */
export const CEO_NODE: OrgPositionNode = {
  id: "ceo",
  titleFa: "مدیر عامل",
  titleEn: "Managing Director (CEO)",
  subtitleFa: "مدیریت ارشد اجرایی کل سازمان",
  subtitleEn: "Chief Executive Officer & General Management",
  tier: 1,
  reportingLine: "solid",
  matchKeywords: [
    "مدیر عامل",
    "مدیرعامل",
    "managing director",
    "ceo",
    "chief executive officer",
    "مدیر ارشد",
  ],
};

/** Advisory / Staff Units connected directly to CEO (واحدهای ستادی و مشاوره‌ای) */
export const ADVISORY_STAFF_UNITS: OrgPositionNode[] = [
  {
    id: "auditing_firm",
    titleFa: "موسسه حسابرسی",
    titleEn: "Auditing Firm",
    subtitleFa: "واحد ستادی متصل به مدیرعامل - نظارت مالی مستقل",
    subtitleEn: "Staff Unit to CEO - Independent Financial Audit",
    tier: 2,
    reportingLine: "solid",
    matchKeywords: [
      "موسسه حسابرسی",
      "حسابرسی",
      "auditing firm",
      "audit",
      "حسابرس",
    ],
  },
  {
    id: "consultants",
    titleFa: "مشاوران",
    titleEn: "Consultants",
    subtitleFa: "واحد ستادی متصل به مدیرعامل - مشاوره عالی راهبردی",
    subtitleEn: "Staff Unit to CEO - Strategic & Technical Counsel",
    tier: 2,
    reportingLine: "solid",
    matchKeywords: [
      "مشاوران",
      "مشاور",
      "consultants",
      "consultant",
      "advisor",
      "مشاور عالی",
    ],
  },
  {
    id: "head_of_ceo_office",
    titleFa: "رئیس دفتر مدیر عامل",
    titleEn: "Head of CEO Office",
    subtitleFa: "واحد ستادی متصل به مدیرعامل - هماهنگی حوزه مدیریت",
    subtitleEn: "Staff Unit to CEO - Executive Office Coordination",
    tier: 3,
    reportingLine: "solid",
    matchKeywords: [
      "رئیس دفتر مدیر عامل",
      "رئیس دفتر",
      "مسئول دفتر مدیرعامل",
      "مسئول دفتر",
      "head of ceo office",
      "ceo office",
      "executive assistant",
    ],
  },
];

/** Executive Deputy (COO) | معاونت اجرایی (Reports to CEO - Oversees all 10 departments) */
export const COO_NODE: OrgPositionNode = {
  id: "executive_deputy",
  titleFa: "معاونت اجرایی",
  titleEn: "Executive Deputy (COO)",
  subtitleFa: "مدیریت و راهبری کلیه دپارتمان‌ها و عملیات اجرایی",
  subtitleEn: "Chief Operating Officer - Oversees All Departments",
  tier: 1,
  reportingLine: "solid",
  matchKeywords: [
    "معاونت اجرایی",
    "معاون اجرایی",
    "executive deputy",
    "coo",
    "قائم مقام",
    "مدیر اجرایی",
  ],
};

// ── 4. TIER 2, 3 & 4: 10 DEPARTMENTS UNDER EXECUTIVE DEPUTY (A through J) ─────

export const CORPORATE_DIVISIONS: OrgDivision[] = [
  // ── A. Project Planning & Control (برنامه ریزی و کنترل پروژه) [Olive/Yellow] ──
  {
    id: "planning_control",
    code: "PCO",
    letter: "A",
    group: "vp",
    titleFa: "برنامه‌ریزی و کنترل پروژه",
    titleEn: "Project Planning & Control",
    subtitleFa: "مدیریت زمان، منابع و کنترل یکپارچه پروژه‌ها",
    subtitleEn: "Project Scheduling, Resource & Document Control",
    departmentNameFa: "برنامه‌ریزی و کنترل پروژه",
    departmentNameEn: "Project Planning & Control",
    color: "yellow",
    headKeywords: [
      "مدیر برنامه‌ریزی و کنترل پروژه",
      "مدیر برنامه ریزی",
      "مدیر کنترل پروژه",
      "project planning & control manager",
      "planning manager",
    ],
    managerNode: {
      id: "pco_manager",
      titleFa: "مدیر برنامه‌ریزی و کنترل پروژه",
      titleEn: "Project Planning & Control Manager",
      subtitleFa: "مدیریت دپارتمان برنامه‌ریزی",
      subtitleEn: "Head of Project Planning & Control",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "مدیر برنامه‌ریزی و کنترل پروژه",
        "مدیر برنامه ریزی",
        "مدیر کنترل پروژه",
        "project planning & control manager",
        "planning manager",
      ],
    },
    directPositions: [
      {
        id: "pco_specialist",
        titleFa: "کارشناس برنامه‌ریزی و کنترل پروژه",
        titleEn: "Project Planning & Control Specialist",
        subtitleFa: "تحلیل، پایش پیشرفت و گزارش‌دهی پروژه",
        subtitleEn: "Project Progress Monitoring & Reporting",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "کارشناس برنامه‌ریزی و کنترل پروژه",
          "کارشناس برنامه ریزی",
          "کارشناس کنترل پروژه",
          "project planning & control specialist",
          "planning specialist",
        ],
      },
      {
        id: "dcc_specialist",
        titleFa: "کارشناس کنترل مستندات",
        titleEn: "Document Control Specialist",
        subtitleFa: "مدیریت و آرشیو مستندات مهندسی (DCC)",
        subtitleEn: "Document Control Center (DCC)",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "کارشناس کنترل مستندات",
          "کنترل مستندات",
          "dcc",
          "document control specialist",
          "document controller",
        ],
      },
    ],
    subUnits: [],
  },

  // ── B. Administration & Finance (اداری و مالی) [Grey] ──────────────────────
  {
    id: "admin_finance",
    code: "ADM",
    letter: "B",
    group: "vp",
    titleFa: "اداری و مالی",
    titleEn: "Administration & Finance",
    subtitleFa: "امور مالی، منابع انسانی، اداری و پشتیبانی کارخانه",
    subtitleEn: "Finance, Human Resources, Administration & Plant Support",
    departmentNameFa: "مالی و اداری",
    departmentNameEn: "Administration & Finance",
    color: "slate",
    headKeywords: [
      "مدیر اداری و مالی",
      "معاونت اداری و مالی",
      "معاون اداری و مالی",
      "administration & finance manager",
      "admin & finance manager",
      "مدیر مالی",
    ],
    managerNode: {
      id: "admin_finance_manager",
      titleFa: "مدیر اداری و مالی",
      titleEn: "Administration & Finance Manager",
      subtitleFa: "مدیریت کل حوزه اداری، مالی و منابع انسانی",
      subtitleEn: "Head of Administration & Finance",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "مدیر اداری و مالی",
        "معاونت اداری و مالی",
        "administration & finance manager",
        "admin & finance manager",
      ],
    },
    directPositions: [],
    subUnits: [
      {
        id: "plant_admin_fin_sub",
        titleFa: "سرپرستی اداری و پشتیبانی مالی کارخانه",
        titleEn: "Plant Admin & Financial Support",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "plant_admin_fin_sup",
            titleFa: "سرپرست اداری و پشتیبانی مالی کارخانه",
            titleEn: "Plant Admin & Financial Support Supervisor",
            subtitleFa: "سرپرست واحد",
            subtitleEn: "Unit Supervisor",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست اداری و پشتیبانی مالی کارخانه",
              "پشتیبانی مالی کارخانه",
              "plant admin & financial support supervisor",
            ],
          },
          {
            id: "plant_admin_fin_spec",
            titleFa: "کارشناس اداری و مالی",
            titleEn: "Admin & Financial Specialist",
            subtitleFa: "کارشناس مستقر در کارخانه",
            subtitleEn: "Plant Specialist",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس اداری و مالی",
              "admin & financial specialist",
            ],
          },
        ],
      },
      {
        id: "admin_sub",
        titleFa: "سرپرستی اداری",
        titleEn: "Administrative Section",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "admin_sup",
            titleFa: "سرپرست اداری",
            titleEn: "Administrative Supervisor",
            subtitleFa: "سرپرست واحد اداری",
            subtitleEn: "Administrative Supervisor",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست اداری",
              "administrative supervisor",
              "admin supervisor",
            ],
          },
          {
            id: "it_automation_spec",
            titleFa: "کارشناس فناوری اطلاعات و اتوماسیون",
            titleEn: "IT & Automation Specialist",
            subtitleFa: "زیرساخت شبکه، سیستم‌ها و اتوماسیون اداری",
            subtitleEn: "IT Infrastructure, Systems & Automation",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس فناوری اطلاعات و اتوماسیون",
              "فناوری اطلاعات",
              "اتوماسیون",
              "it & automation specialist",
              "it specialist",
              "انفورماتیک",
            ],
          },
          {
            id: "admin_officer",
            titleFa: "کارمند اداری",
            titleEn: "Administrative Officer",
            subtitleFa: "امور دفتری، پرونده‌های پرسنلی و مکاتبات",
            subtitleEn: "Office Administration & Records",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارمند اداری",
              "administrative officer",
              "امور اداری",
            ],
          },
          {
            id: "purchasing_officer_local",
            titleFa: "مسئول خرید (تنخواه‌دار / محلی)",
            titleEn: "Purchasing Officer (Local/Petty)",
            subtitleFa: "خرید اقلام جزئی و تنخواه اداری",
            subtitleEn: "Petty Cash & Local Supplies",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: [
              "مسئول خرید",
              "purchasing officer",
              "تنخواه",
              "خرید محلی",
            ],
          },
          {
            id: "logistics_transport_officer",
            titleFa: "مسئول حمل و نقل",
            titleEn: "Logistics & Transportation Officer",
            subtitleFa: "مدیریت ناوگان ترابری و لجستیک داخلی",
            subtitleEn: "Fleet & Internal Logistics",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: [
              "مسئول حمل و نقل",
              "حمل و نقل",
              "logistics & transportation officer",
              "ترابری",
              "راننده",
            ],
          },
          {
            id: "services_janitorial_staff",
            titleFa: "کارمند خدماتی & مسئول خدمات",
            titleEn: "Services / Janitorial Staff",
            subtitleFa: "نظافت، خدمات عمومی و پذیرایی دفاتر",
            subtitleEn: "General Cleaning & Office Support",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: [
              "کارمند خدماتی",
              "مسئول خدمات",
              "خدمات",
              "services / janitorial staff",
              "janitor",
              "نیروی خدماتی",
            ],
          },
          {
            id: "security_officer",
            titleFa: "مسئول حراست",
            titleEn: "Security Officer",
            subtitleFa: "حفاظت فیزیکی، انتظام و نگهبانی",
            subtitleEn: "Physical Security & Access Control",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: [
              "مسئول حراست",
              "حراست",
              "نگهبان",
              "security officer",
              "انتظامات",
            ],
          },
          {
            id: "catering_restaurant_officer",
            titleFa: "مسئول رستوران",
            titleEn: "Catering / Restaurant Officer",
            subtitleFa: "طبخ، پذیرایی و تشریفات غذاخوری",
            subtitleEn: "Catering, Kitchen & Dining Support",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: [
              "مسئول رستوران",
              "رستوران",
              "آشپز",
              "catering / restaurant officer",
              "پذیرایی",
            ],
          },
        ],
      },
      {
        id: "financial_sub",
        titleFa: "سرپرستی مالی",
        titleEn: "Financial Section",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "financial_sup",
            titleFa: "سرپرست مالی",
            titleEn: "Financial Supervisor",
            subtitleFa: "سرپرست حسابداری مالی و بهای تمام‌شده",
            subtitleEn: "Financial Accounting Supervisor",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست مالی",
              "financial supervisor",
              "رئیس حسابداری",
            ],
          },
          {
            id: "accounting_spec",
            titleFa: "کارشناس حسابداری",
            titleEn: "Accounting Specialist",
            subtitleFa: "ثبت اسناد، حسابداری دفاتر و انبار",
            subtitleEn: "General Ledger & Cost Accounting",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس حسابداری",
              "حسابدار",
              "accounting specialist",
              "حسابداری",
            ],
          },
        ],
      },
      {
        id: "banking_credits_sub",
        titleFa: "سرپرستی امور بانکی و اعتبارات",
        titleEn: "Banking & Credits Section",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "banking_credits_sup",
            titleFa: "سرپرست امور بانکی و اعتبارات",
            titleEn: "Banking & Credits Supervisor",
            subtitleFa: "تسهیلات بانکی، اعتبارات اسنادی و ضمانت‌نامه‌ها",
            subtitleEn: "Credit Lines, Letters of Credit & Guarantees",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست امور بانکی و اعتبارات",
              "سرپرست امور بانکی",
              "banking & credits supervisor",
              "اعتبارات",
            ],
          },
          {
            id: "procurement_buyer_agent",
            titleFa: "تحصیلدار",
            titleEn: "Procurement / Buyer Agent",
            subtitleFa: "پیگیری امور اداری، بانکی و دریافت/پرداخت‌های خارجی",
            subtitleEn: "Field Courier & Banking Operations Agent",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "تحصیلدار",
              "procurement / buyer agent",
              "buyer agent",
              "مامور وصول",
            ],
          },
        ],
      },
    ],
  },

  // ── C. Commercial (بازرگانی) [Terracotta/Brown] ───────────────────────────
  {
    id: "commercial",
    code: "COM",
    letter: "C",
    group: "vp",
    titleFa: "بازرگانی",
    titleEn: "Commercial",
    subtitleFa: "تأمین، خرید خارجی، خرید داخلی و امور گمرکی",
    subtitleEn: "Foreign & Domestic Purchasing & Customs Clearance",
    departmentNameFa: "تدارکات، ساخت و خرید",
    departmentNameEn: "Commercial & Procurement",
    color: "orange",
    headKeywords: [
      "مدیر بازرگانی",
      "مدیر تدارکات و بازرگانی",
      "commercial manager",
      "procurement manager",
    ],
    managerNode: {
      id: "commercial_manager",
      titleFa: "مدیر بازرگانی",
      titleEn: "Commercial Manager",
      subtitleFa: "مدیریت تأمین و خرید کلیه اقلام پروژه و کارخانه",
      subtitleEn: "Head of Commercial & Supply Chain",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "مدیر بازرگانی",
        "مدیر تدارکات و بازرگانی",
        "commercial manager",
      ],
    },
    directPositions: [],
    subUnits: [
      {
        id: "foreign_purchasing_sub",
        titleFa: "سرپرستی خرید خارجی",
        titleEn: "Foreign Purchasing Section",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "foreign_purchasing_sup",
            titleFa: "سرپرست خرید خارجی",
            titleEn: "Foreign Purchasing Supervisor",
            subtitleFa: "تأمین بین‌المللی مواد اولیه و تجهیزات خاص",
            subtitleEn: "International Sourcing & Procurement",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست خرید خارجی",
              "foreign purchasing supervisor",
            ],
          },
          {
            id: "foreign_purchasing_spec",
            titleFa: "کارشناس خرید خارجی",
            titleEn: "Foreign Purchasing Specialist",
            subtitleFa: "مکاتبات بازرگانی، استعلام قیمت و سفارش‌گذاری",
            subtitleEn: "Foreign Inquiries & Purchase Orders",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس خرید خارجی",
              "foreign purchasing specialist",
              "خرید خارجی",
            ],
          },
          {
            id: "customs_clearance_spec",
            titleFa: "کارشناس ترخیص و امور گمرک",
            titleEn: "Customs Clearance Specialist",
            subtitleFa: "ثبت سفارش، تشریفات ترخیص کالا و امور ارزی گمرک",
            subtitleEn: "Customs Clearances, Tariffs & Transit",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس ترخیص و امور گمرک",
              "کارشناس ترخیص",
              "امور گمرک",
              "customs clearance specialist",
              "ترخیص",
            ],
          },
        ],
      },
      {
        id: "domestic_purchasing_sub",
        titleFa: "سرپرستی خرید داخلی",
        titleEn: "Domestic Purchasing Section",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "domestic_purchasing_sup",
            titleFa: "سرپرست خرید داخلی",
            titleEn: "Domestic Purchasing Supervisor",
            subtitleFa: "تأمین متریال، قطعات و خدمات از بازارهای داخلی",
            subtitleEn: "Local Sourcing & Vendor Management",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست خرید داخلی",
              "domestic purchasing supervisor",
            ],
          },
          {
            id: "domestic_purchasing_spec",
            titleFa: "کارشناس خرید داخلی",
            titleEn: "Domestic Purchasing Specialist",
            subtitleFa: "استعلام متریال، ارزیابی فروشندگان و سفارش‌گذاری داخلی",
            subtitleEn: "Domestic Vendor Inquiries & Contracts",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس خرید داخلی",
              "domestic purchasing specialist",
              "خرید داخلی",
            ],
          },
        ],
      },
    ],
  },

  // ── D. Research & Development - R&D (تحقیق و توسعه) [Purple] ───────────────
  {
    id: "rnd",
    code: "RND",
    letter: "D",
    group: "vp",
    titleFa: "تحقیق و توسعه (R&D)",
    titleEn: "Research & Development (R&D)",
    subtitleFa: "توسعه محصولات نوین، نمونه‌سازی آزمایشگاهی و مهندسی معکوس",
    subtitleEn: "Innovation, Prototype Engineering & Product Development",
    departmentNameFa: "مهندسی و طراحی",
    departmentNameEn: "Research & Development",
    color: "violet",
    headKeywords: [
      "مدیر تحقیق و توسعه",
      "مدیر r&d",
      "r&d manager",
      "مدیر پژوهش",
    ],
    managerNode: {
      id: "rnd_manager",
      titleFa: "مدیر تحقیق و توسعه",
      titleEn: "R&D Manager",
      subtitleFa: "مدیریت نوآوری، توسعه محصولات و ثبت دانش فنی",
      subtitleEn: "Head of Research & Development",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "مدیر تحقیق و توسعه",
        "مدیر r&d",
        "r&d manager",
      ],
    },
    directPositions: [
      {
        id: "rnd_specialist",
        titleFa: "کارشناس تحقیق و توسعه",
        titleEn: "R&D Specialist",
        subtitleFa: "تحقیق علمی، طراحی نمونه و تست‌های اولیه فرآیندی",
        subtitleEn: "Scientific Research, Design & Testing",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "کارشناس تحقیق و توسعه",
          "کارشناس r&d",
          "r&d specialist",
        ],
      },
      {
        id: "rnd_technician",
        titleFa: "کاردان فنی تحقیق و توسعه",
        titleEn: "R&D Technician",
        subtitleFa: "آماده‌سازی پایلوت، اندازه‌گیری و کار با تجهیزات آزمایشگاهی",
        subtitleEn: "Lab Pilot Setup & Measurement",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "کاردان فنی تحقیق و توسعه",
          "تکنسین تحقیق و توسعه",
          "r&d technician",
        ],
      },
      {
        id: "rnd_skilled_worker",
        titleFa: "کارگر فنی تحقیق و توسعه",
        titleEn: "R&D Skilled Worker",
        subtitleFa: "ساخت نمونه‌های آزمایشگاهی و قطعات تست",
        subtitleEn: "Prototype Fabrication & Machining",
        tier: 4,
        reportingLine: "solid",
        matchKeywords: [
          "کارگر فنی تحقیق و توسعه",
          "کارگر r&d",
          "r&d skilled worker",
        ],
      },
    ],
    subUnits: [],
  },

  // ── E. Plant / Factory Operations (کارخانه و تولید) [Green] ────────────────
  {
    id: "plant_operations",
    code: "PLT",
    letter: "E",
    group: "vp",
    titleFa: "کارخانه و تولید",
    titleEn: "Plant / Factory Operations",
    subtitleFa: "مدیریت خطوط تولید، انبارها، تعمیرات، کارگاه و برون‌سپاری",
    subtitleEn: "Plant Management, Warehouses, Maintenance & Workshops",
    departmentNameFa: "تولید و عملیات کارخانه",
    departmentNameEn: "Plant / Factory Operations",
    color: "emerald",
    headKeywords: [
      "مدیر کارخانه",
      "plant manager",
      "factory manager",
      "مدیریت کارخانه",
    ],
    managerNode: {
      id: "plant_manager",
      titleFa: "مدیر کارخانه",
      titleEn: "Plant Manager",
      subtitleFa: "فرماندهی عملیات تولید و پشتیبانی سایت کارخانه",
      subtitleEn: "Executive Head of Factory & Manufacturing",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "مدیر کارخانه",
        "plant manager",
        "factory manager",
      ],
    },
    directPositions: [
      {
        id: "external_field_ops_sup",
        titleFa: "سرپرست امور برون‌سپاری",
        titleEn: "External / Field Operations Supervisor",
        subtitleFa: "مدیریت عملیات پیمانکاران خارج از کارخانه و ساب‌کانتراکتورها",
        subtitleEn: "Outsourcing & Subcontractor Supervision",
        tier: 2,
        reportingLine: "solid",
        matchKeywords: [
          "سرپرست امور برون سپاری",
          "سرپرست امور برون‌سپاری",
          "برون‌سپاری",
          "برون سپاری",
          "external / field operations supervisor",
        ],
      },
    ],
    subUnits: [
      {
        id: "warehouses_sub",
        titleFa: "سرپرستی انبارها",
        titleEn: "Warehouses Management",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "warehouses_sup",
            titleFa: "سرپرست انبارها",
            titleEn: "Warehouse Supervisor",
            subtitleFa: "مدیریت جامع موجودی، لجستیک و انبارداری",
            subtitleEn: "General Warehousing Head",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست انبارها",
              "سرپرست انبار",
              "warehouse supervisor",
            ],
          },
          {
            id: "raw_materials_warehouse_sup",
            titleFa: "سرپرست انبار مواد اولیه و قطعات نیمه‌ساخته",
            titleEn: "Raw Materials & Semi-Finished Parts Warehouse Supervisor",
            subtitleFa: "سرپرست انبار متریال ورودی و قطعات در جریان ساخت",
            subtitleEn: "Raw Materials & Semi-Finished Parts Storage",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "انبار مواد اولیه",
              "قطعات نیمه ساخته",
              "قطعات نیمه‌ساخته",
              "raw materials warehouse supervisor",
            ],
          },
          {
            id: "tools_consumables_warehouse_sup",
            titleFa: "سرپرست انبار ابزار و مواد مصرفی",
            titleEn: "Tools & Consumables Warehouse Supervisor",
            subtitleFa: "سرپرست ابزارآلات دقیق، الکترود، روانکارها و مصرفی کارگاه",
            subtitleEn: "Tools & Consumables Storage",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "انبار ابزار",
              "مواد مصرفی",
              "tools & consumables warehouse supervisor",
            ],
          },
          {
            id: "warehouse_keeper_storekeeper",
            titleFa: "متصدی انبار (انباردار)",
            titleEn: "Warehouse Keeper / Storekeeper (x2)",
            subtitleFa: "رسید، حواله و چینش فیزیکی اقلام انبار",
            subtitleEn: "Inventory Reception & Stacking (2 Positions)",
            tier: 4,
            count: 2,
            reportingLine: "solid",
            matchKeywords: [
              "متصدی انبار",
              "انباردار",
              "کمک انباردار",
              "warehouse keeper",
              "storekeeper",
            ],
          },
        ],
      },
      {
        id: "maintenance_sub",
        titleFa: "سرپرستی نگهداری و تعمیرات (نت)",
        titleEn: "Maintenance & Repairs (PM/CM)",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "maintenance_repairs_sup",
            titleFa: "سرپرست نگهداری و تعمیرات (نت)",
            titleEn: "Maintenance & Repairs Supervisor",
            subtitleFa: "تعمیرات پیشگیرانه، سرویس ماشین‌آلات و تأسیسات کارخانه",
            subtitleEn: "Preventive Maintenance & Equipment Repairs",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست نگهداری و تعمیرات",
              "سرپرست نت",
              "maintenance & repairs supervisor",
              "نگهداری و تعمیرات",
            ],
          },
          {
            id: "maintenance_specialist",
            titleFa: "کارشناس نت",
            titleEn: "Maintenance Specialist",
            subtitleFa: "برنامه‌ریزی PM، عیب‌یابی مکانیکی و الکتریکی ماشین‌آلات",
            subtitleEn: "PM Planning & Technical Troubleshooting",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس نت",
              "کارشناس نگهداری و تعمیرات",
              "maintenance specialist",
            ],
          },
        ],
      },
      {
        id: "production_sub",
        titleFa: "سرپرستی تولید و ساخت",
        titleEn: "Production & Manufacturing Supervision",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "production_supervisor",
            titleFa: "سرپرست تولید",
            titleEn: "Production Supervisor",
            subtitleFa: "هدایت ایستگاه‌های کاری، کنترل تیراژ و برنامه‌های تولید روزانه",
            subtitleEn: "Shop-Floor Production Lead",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست تولید",
              "production supervisor",
            ],
          },
          {
            id: "production_control",
            titleFa: "کنترل تولید",
            titleEn: "Production Control",
            subtitleFa: "پایش زمان‌سنجی، ایستگاه‌ها و گلوگاه‌های ساخت",
            subtitleEn: "Line Balancing & Production Routing Control",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "کنترل تولید",
              "production control",
            ],
          },
          {
            id: "inspection_installation",
            titleFa: "بازرسی و نصب",
            titleEn: "Inspection & Installation",
            subtitleFa: "بازرسی پیش از تحویل و نصب تجهیزات فرآیندی در سایت",
            subtitleEn: "Pre-Delivery Inspection & Site Assembly",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "بازرسی و نصب",
              "inspection & installation",
              "نصب",
            ],
          },
          {
            id: "plant_tech_office_sup",
            titleFa: "سرپرست دفتر فنی (کارخانه)",
            titleEn: "Technical Office Supervisor (Plant)",
            subtitleFa: "سرپرست مهندسی شاپ دراوینگ و فرآیندهای ساخت در محل کارخانه",
            subtitleEn: "Shop Drawing & Fabrication Engineering Lead",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست دفتر فنی کارخانه",
              "سرپرست دفتر فنی",
              "technical office supervisor (plant)",
            ],
          },
          {
            id: "plant_tech_office_spec",
            titleFa: "کارشناس دفتر فنی",
            titleEn: "Technical Office Specialist",
            subtitleFa: "تهیه نقشه‌های کارگاهی، برش و جزئیات اجرایی",
            subtitleEn: "Shop Drawings & Fabrication Details",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس دفتر فنی",
              "technical office specialist",
              "نقشه کشی کارگاهی",
            ],
          },
          {
            id: "workshop_sup",
            titleFa: "سرپرست کارگاه",
            titleEn: "Workshop Supervisor",
            subtitleFa: "فرماندهی مستقیم ۱۲ واحد اجرایی و عملیاتی کارگاه ساخت",
            subtitleEn: "Direct Supervision of 12 Shop Operational Units",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست کارگاه",
              "workshop supervisor",
              "رئیس کارگاه",
            ],
          },
          // ── Tier 4: Workshop Operational Units (۱۲ واحد اجرایی کارگاه) ──
          {
            id: "demister_operator",
            titleFa: "اپراتور دمیستر -> کارگر فنی",
            titleEn: "Demister Operator -> Skilled Worker",
            subtitleFa: "تولید دمیستر پد و قطره‌گیرهای صنعتی",
            subtitleEn: "Demister Mesh & Mist Eliminator Assembly",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["دمیستر", "demister", "اپراتور دمیستر"],
          },
          {
            id: "cutting_drilling_operator",
            titleFa: "اپراتور برشکاری و سوراخکاری -> کارگر فنی",
            titleEn: "Cutting & Drilling Operator -> Skilled Worker",
            subtitleFa: "اره نواری، دریل ستونی و برش گیوتین",
            subtitleEn: "Band Saw, Pillar Drill & Plate Shearing",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["برشکاری", "سوراخکاری", "cutting & drilling"],
          },
          {
            id: "screen_weaving_officer",
            titleFa: "مسئول اسکرین بافی -> کارگر فنی",
            titleEn: "Screen Weaving Officer -> Skilled Worker",
            subtitleFa: "بافت اسکرین و وایر مش‌های تخصصی",
            subtitleEn: "Wedge Wire & Screen Weaving Machine Operations",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["اسکرین بافی", "اسکرین", "screen weaving"],
          },
          {
            id: "welding_officer",
            titleFa: "مسئول جوشکاری (نقطه جوش / کمک جوشکار -> جوشکار)",
            titleEn: "Welding Officer (Spot Welding / Assistant -> Welder)",
            subtitleFa: "جوش آرگون، برق، زیر پودری و نقطه جوش قطعات حساس",
            subtitleEn: "TIG, MIG/MAG & Resistance Spot Welding",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["جوشکاری", "جوشکار", "نقطه جوش", "welding", "welder"],
          },
          {
            id: "drill_68_operator",
            titleFa: "اپراتور دریل ۶۸ محور -> کارگر فنی / جوشکار / کمک جوشکار",
            titleEn: "68-Spindle Drill Operator -> Skilled Worker / Welder",
            subtitleFa: "سوراخکاری چندمحوره صفحات لوله‌گیر و بافل‌ها",
            subtitleEn: "Multi-Spindle Tube Sheet CNC/Pneumatic Drilling",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["دریل ۶۸ محور", "دریل", "68-spindle"],
          },
          {
            id: "acid_pickling_officer",
            titleFa: "مسئول اسیدشویی -> کارگر فنی",
            titleEn: "Acid Pickling Officer -> Skilled Worker",
            subtitleFa: "پسیواسیون و اسیدشویی مخازن و قطعات استنلس استیل",
            subtitleEn: "Stainless Steel Chemical Pickling & Passivation",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["اسید شویی", "اسیدشویی", "acid pickling", "پسیواسیون"],
          },
          {
            id: "cnc_slotting_parting_officer",
            titleFa: "مسئول CNC کندزنی و قطعه‌زنی -> کارگر فنی / اپراتور دستگاه",
            titleEn: "CNC Slotting & Parting Officer -> Machine Operator",
            subtitleFa: "تراشکاری، فرزکاری و شیارزنی دقیق با ماشین‌آلات CNC",
            subtitleEn: "Precision CNC Slot Milling & Parting Operations",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["کندزنی", "قطعه زنی", "cnc slotting", "cnc"],
          },
          {
            id: "structure_packing_operator",
            titleFa: "اپراتور استراکچر پکینگ -> کارگر فنی",
            titleEn: "Structure Packing Operator -> Skilled Worker",
            subtitleFa: "فرم‌دهی و ساخت پکینگ‌های ساختاریافته برج‌ها",
            subtitleEn: "Structured Tower Packing Assembly & Crimping",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["استراکچر پکینگ", "پکینگ", "structure packing"],
          },
          {
            id: "pressing_officer",
            titleFa: "مسئول پرس‌کاری -> کارگر فنی",
            titleEn: "Pressing Officer -> Skilled Worker",
            subtitleFa: "شکل‌دهی، خم‌کاری و قالب‌گیری هیدرولیک و ضربه‌ای",
            subtitleEn: "Hydraulic & Mechanical Metal Press Operations",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["پرس کاری", "پرس‌کاری", "pressing", "خمکاری"],
          },
          {
            id: "packaging_carpentry_officer",
            titleFa: "مسئول بسته‌بندی و نجاری -> کارگر فنی",
            titleEn: "Packaging & Carpentry Officer -> Skilled Worker",
            subtitleFa: "ساخت جعبه‌های چوبی صادراتی، شرینک و مهاربندی بار",
            subtitleEn: "Export Wooden Crating, Palletizing & Packaging",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["بسته بندی", "نجاری", "packaging & carpentry", "بسته‌بندی"],
          },
          {
            id: "assembly_officer",
            titleFa: "مسئول مونتاژ -> کارگر فنی / مونتاژکار / کمک مونتاژکار",
            titleEn: "Assembly Officer -> Skilled Worker / Assembler",
            subtitleFa: "انطباق نهایی قطعات، پرچ‌کاری، پیچ و مهره و سوارکردن سینی‌ها",
            subtitleEn: "Final Mechanical Fit-Up & Assembly Operations",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["مونتاژ", "مونتاژکار", "assembly officer", "assembler"],
          },
          {
            id: "forklift_operator",
            titleFa: "مسئول لیفتراک",
            titleEn: "Forklift Operator",
            subtitleFa: "حمل و جابجایی متریال سنگین در محوطه و سوله‌های کارخانه",
            subtitleEn: "Forklift & Heavy Material Handling",
            tier: 4,
            reportingLine: "solid",
            matchKeywords: ["لیفتراک", "مسئول لیفتراک", "forklift operator", "forklift"],
          },
        ],
      },
    ],
  },

  // ── F. Engineering (مهندسی) [Blue] ────────────────────────────────────────
  {
    id: "engineering",
    code: "ENG",
    letter: "F",
    group: "vp",
    titleFa: "مهندسی",
    titleEn: "Engineering",
    subtitleFa: "طراحی مکانیک، پروسس، اینترنال برج، راکتور و واحد ماتریسی پروژه",
    subtitleEn: "Mechanical & Process Design, Internals & Matrix Project Engineering",
    departmentNameFa: "مهندسی و طراحی",
    departmentNameEn: "Engineering & Design",
    color: "blue",
    headKeywords: [
      "مدیر مهندسی",
      "مدیر دپارتمان مهندسی",
      "engineering manager",
      "معاونت مهندسی",
    ],
    managerNode: {
      id: "engineering_manager",
      titleFa: "مدیر مهندسی",
      titleEn: "Engineering Manager",
      subtitleFa: "راهبری فنی کلیه دیسیپلین‌های مهندسی و تیم‌های طراحی",
      subtitleEn: "Head of Engineering Disciplines & Technical Office",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "مدیر مهندسی",
        "مدیر دپارتمان مهندسی",
        "engineering manager",
      ],
    },
    directPositions: [
      {
        id: "eng_reactors_filtration_sup",
        titleFa: "سرپرست واحد راکتورها و فیلتراسیون",
        titleEn: "Reactors & Filtration Unit Supervisor",
        subtitleFa: "سرپرست طراحی تجهیزات راکتوری، مخازن و فیلترهای تحت فشار",
        subtitleEn: "Reactors & Pressure Filtration Engineering Lead",
        tier: 2,
        reportingLine: "solid",
        matchKeywords: [
          "واحد راکتورها و فیلتراسیون",
          "سرپرست واحد راکتورها",
          "reactors & filtration unit supervisor",
        ],
      },
      {
        id: "eng_towers_internals_sup",
        titleFa: "سرپرست واحد برج‌ها و جداکننده‌ها",
        titleEn: "Towers & Internals Unit Supervisor",
        subtitleFa: "سرپرست طراحی اینترنال‌های فرآیندی، سینی‌ها و پکینگ برج",
        subtitleEn: "Distillation Columns, Separators & Tower Internals Lead",
        tier: 2,
        reportingLine: "solid",
        matchKeywords: [
          "واحد برجها و جداکننده ها",
          "واحد برج‌ها و جداکننده‌ها",
          "towers & internals unit supervisor",
        ],
      },
      {
        id: "eng_process_sup",
        titleFa: "سرپرست مهندسی فرآیند",
        titleEn: "Process Engineering Supervisor",
        subtitleFa: "شبیه‌سازی فرآیندی، PFD/P&ID و تعادل هیدرولیکی",
        subtitleEn: "Process Simulation, Hydraulic Balance & P&IDs Lead",
        tier: 2,
        reportingLine: "solid",
        matchKeywords: [
          "سرپرست مهندسی فرآیند",
          "سرپرست فرآیند",
          "process engineering supervisor",
        ],
      },
      {
        id: "eng_process_spec",
        titleFa: "کارشناس مهندسی فرآیند",
        titleEn: "Process Engineering Specialist",
        subtitleFa: "محاسبات سایزینگ، دیتاشیت فرآیندی و شبیه‌سازی ASPEN/HYSYS",
        subtitleEn: "Process Simulation, Sizing Calculations & Datasheets",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "کارشناس مهندسی فرآیند",
          "مهندس فرآیند",
          "process engineering specialist",
        ],
      },
      {
        id: "eng_technical_office_sup",
        titleFa: "سرپرست دفتر فنی",
        titleEn: "Technical Office Supervisor",
        subtitleFa: "سرپرست آرشیو فنی، بازبینی نقشه‌ها و انطباق استانداردها",
        subtitleEn: "Engineering Standards, Technical Review & Documentation Lead",
        tier: 2,
        reportingLine: "solid",
        matchKeywords: [
          "سرپرست دفتر فنی",
          "technical office supervisor",
        ],
      },
    ],
    subUnits: [
      {
        id: "project_engineering_pool",
        titleFa: "واحد ماتریسی مهندسی پروژه",
        titleEn: "Project Engineering Pool (Matrix / Project Unit)",
        tier: 3,
        reportingLine: "dashed", // Matrix / Project reporting line
        isMatrixPool: true,
        positions: [
          {
            id: "matrix_project_eng_spec",
            titleFa: "کارشناس مهندسی پروژه (x3)",
            titleEn: "Project Engineering Specialist (x3)",
            subtitleFa: "تخصیص ماتریسی به پروژه‌ها - ارتباط فنی با کارفرما",
            subtitleEn: "Matrix Assignment to EPC Projects (3 Positions)",
            tier: 3,
            count: 3,
            reportingLine: "dashed",
            isMatrixPool: true,
            notesFa: "خط ارتباطی ماتریسی / پروژه‌ای (Dashed Line)",
            notesEn: "Matrix / Project Reporting Relationship (Dashed Line)",
            matchKeywords: [
              "کارشناس مهندسی پروژه",
              "مهندسی پروژه",
              "project engineering specialist",
              "مهندس پروژه",
            ],
          },
          {
            id: "matrix_mech_spec",
            titleFa: "کارشناس مکانیک (x2)",
            titleEn: "Mechanical Specialist (x2)",
            subtitleFa: "تخصیص ماتریسی - محاسبات مکانیکی ASME/FEA و طراحی",
            subtitleEn: "Matrix Mechanical Design & Stress Analysis (2 Positions)",
            tier: 3,
            count: 2,
            reportingLine: "dashed",
            isMatrixPool: true,
            notesFa: "خط ارتباطی ماتریسی / پروژه‌ای (Dashed Line)",
            notesEn: "Matrix / Project Reporting Relationship (Dashed Line)",
            matchKeywords: [
              "کارشناس مکانیک",
              "مهندس مکانیک",
              "mechanical specialist",
              "mechanical engineer",
            ],
          },
          {
            id: "matrix_draftsman",
            titleFa: "نقشه‌کش",
            titleEn: "Draftsman",
            subtitleFa: "مدل‌سازی سه‌بعدی SolidWorks/AutoCAD و نقشه‌های ساخت",
            subtitleEn: "3D CAD Modeling & Manufacturing Drawings",
            tier: 3,
            reportingLine: "dashed",
            isMatrixPool: true,
            notesFa: "خط ارتباطی ماتریسی / پروژه‌ای (Dashed Line)",
            notesEn: "Matrix / Project Reporting Relationship (Dashed Line)",
            matchKeywords: [
              "نقشه کش",
              "نقشه‌کش",
              "draftsman",
              "طراح صنعتی",
              "cad",
            ],
          },
        ],
      },
    ],
  },

  // ── G. Quality Control - QC (کنترل کیفیت) [Light Green] ────────────────────
  {
    id: "quality_control",
    code: "QC",
    letter: "G",
    group: "vp",
    titleFa: "کنترل کیفیت (QC)",
    titleEn: "Quality Control (QC)",
    subtitleFa: "بازرسی ابعادی، تست‌های غیرمخرب (NDT) و صدور مدارک کیفی",
    subtitleEn: "Dimensional Inspection, NDT & Manufacturing Quality Clearance",
    departmentNameFa: "کنترل کیفیت کارخانه",
    departmentNameEn: "Quality Control",
    color: "teal",
    headKeywords: [
      "سرپرست کنترل کیفیت",
      "مدیر کنترل کیفیت",
      "quality control supervisor",
      "qc supervisor",
      "qc manager",
    ],
    managerNode: {
      id: "qc_supervisor",
      titleFa: "سرپرست کنترل کیفیت",
      titleEn: "Quality Control Supervisor",
      subtitleFa: "سرپرست بازرسی و تضمین کیفیت فرآیند ساخت و مونتاژ",
      subtitleEn: "Shop Quality Control Lead",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "سرپرست کنترل کیفیت",
        "مدیر کنترل کیفیت",
        "quality control supervisor",
        "qc supervisor",
      ],
    },
    directPositions: [
      {
        id: "qc_specialist",
        titleFa: "کارشناس کنترل کیفیت",
        titleEn: "Quality Control Specialist",
        subtitleFa: "تهیه ITP، مدارک بازرسی و انطباق با استاندارد متریال",
        subtitleEn: "Inspection & Test Plan (ITP) & Material Compliance",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "کارشناس کنترل کیفیت",
          "quality control specialist",
          "qc specialist",
        ],
      },
      {
        id: "qc_inspector",
        titleFa: "بازرس کنترل کیفیت",
        titleEn: "Quality Control Inspector",
        subtitleFa: "بازرسی جوش، NDT (PT/VT/UT)، تست هیدرواستاتیک و ابعادی",
        subtitleEn: "Welding Inspection, NDT Testing & Dimensional Check",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "بازرس کنترل کیفیت",
          "quality control inspector",
          "qc inspector",
          "بازرس جوش",
        ],
      },
    ],
    subUnits: [],
  },

  // ── H. Market Development (توسعه بازار) [Pink/Magenta] ────────────────────
  {
    id: "market_development",
    code: "MKT",
    letter: "H",
    group: "vp",
    titleFa: "توسعه بازار",
    titleEn: "Market Development",
    subtitleFa: "مهندسی فروش، مناقصات، انتقال جرم و بازاریابی تجهیزات نفت و گاز",
    subtitleEn: "Sales Engineering, Mass Transfer & Market Expansion",
    departmentNameFa: "توسعه بازار و فروش",
    departmentNameEn: "Market Development",
    color: "rose",
    headKeywords: [
      "مدیر توسعه بازار",
      "مدیر توسعه بازار و فروش",
      "market development manager",
      "sales manager",
    ],
    managerNode: {
      id: "mkt_manager",
      titleFa: "مدیر توسعه بازار",
      titleEn: "Market Development Manager",
      subtitleFa: "رهبری پروپوزال‌های تجاری، مناقصات و توسعه بازارهای صادراتی",
      subtitleEn: "Head of Proposals, Tendering & Market Expansion",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "مدیر توسعه بازار",
        "مدیر توسعه بازار و فروش",
        "market development manager",
      ],
    },
    directPositions: [],
    subUnits: [
      {
        id: "mkt_reactors_filtration_sub",
        titleFa: "سرپرستی واحد راکتورها و فیلتراسیون",
        titleEn: "Reactors & Filtration Unit",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "mkt_reactors_filt_sup",
            titleFa: "سرپرست واحد راکتورها و فیلتراسیون",
            titleEn: "Reactors & Filtration Unit Supervisor",
            subtitleFa: "سرپرست فروش و پروپوزال‌های حوزه راکتور و پکیج‌های فیلتر",
            subtitleEn: "Reactors & Filtration Commercial Lead",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست واحد راکتورها و فیلتراسیون - توسعه بازار",
              "سرپرست راکتور و فیلتراسیون",
              "mkt reactors & filtration supervisor",
            ],
          },
          {
            id: "mkt_filtration_spec",
            titleFa: "کارشناس فیلتراسیون",
            titleEn: "Filtration Specialist",
            subtitleFa: "مهندسی فروش سیستم‌های فیلتراسیون، المان‌ها و بگ‌فیلترها",
            subtitleEn: "Industrial Filtration Systems & Sizing Proposals",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس فیلتراسیون",
              "filtration specialist",
            ],
          },
          {
            id: "mkt_reactor_spec",
            titleFa: "کارشناس راکتور",
            titleEn: "Reactor Specialist",
            subtitleFa: "پروپوزال فنی اینترنال‌های راکتور و بسترهای کاتالیستی",
            subtitleEn: "Reactor Internals & Catalyst Bed Proposals",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس راکتور",
              "reactor specialist",
            ],
          },
          {
            id: "mkt_sales_eng_spec_1",
            titleFa: "کارشناس مهندس فروش",
            titleEn: "Sales Engineering Specialist",
            subtitleFa: "استعلام‌های فنی، جلسات توجیهی و قیمت‌گذاری اولیه",
            subtitleEn: "Technical Inquiries & Cost Estimation",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس مهندس فروش",
              "مهندس فروش",
              "sales engineering specialist",
            ],
          },
          {
            id: "mkt_dev_officer",
            titleFa: "کارمند توسعه بازار",
            titleEn: "Market Development Officer",
            subtitleFa: "پایگاه داده مشتریان، مناقصات، نمایشگاه‌ها و بازاریابی دیجیتال",
            subtitleEn: "CRM, B2B Leads & Tendering Administration",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارمند توسعه بازار",
              "market development officer",
              "کارشناس توسعه بازار",
            ],
          },
        ],
      },
      {
        id: "mkt_towers_internals_sub",
        titleFa: "سرپرستی واحد برج‌ها و جداکننده‌ها",
        titleEn: "Towers & Internals Unit",
        tier: 2,
        reportingLine: "solid",
        positions: [
          {
            id: "mkt_towers_internals_sup",
            titleFa: "سرپرست واحد برج‌ها و جداکننده‌ها",
            titleEn: "Towers & Internals Unit Supervisor",
            subtitleFa: "سرپرست فروش سینی‌های تقطیر، پکینگ‌ها و جداکننده‌ها",
            subtitleEn: "Distillation Trays & Column Internals Commercial Lead",
            tier: 2,
            reportingLine: "solid",
            matchKeywords: [
              "سرپرست واحد برجها و جداکننده ها - توسعه بازار",
              "سرپرست برجها و جداکننده ها",
              "mkt towers & internals supervisor",
            ],
          },
          {
            id: "mkt_sales_eng_spec_2",
            titleFa: "کارشناس مهندس فروش",
            titleEn: "Sales Engineering Specialist",
            subtitleFa: "تحلیل نیازمندی کارفرمایان صنایع نفت، گاز و پتروشیمی",
            subtitleEn: "Oil, Gas & Petrochemical Commercial Interface",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس مهندس فروش",
              "sales engineering specialist",
            ],
          },
          {
            id: "mkt_mass_transfer_spec",
            titleFa: "کارشناس انتقال جرم (Mass Transfer)",
            titleEn: "Mass Transfer Specialist",
            subtitleFa: "طراحی هیدرولیکی سینی‌ها و پکینگ برج‌های تفکیک",
            subtitleEn: "Hydraulic Calculation for Trays & Column Packing",
            tier: 3,
            reportingLine: "solid",
            matchKeywords: [
              "کارشناس انتقال جرم",
              "انتقال جرم",
              "mass transfer specialist",
            ],
          },
        ],
      },
    ],
  },

  // ── I. Quality Assurance - QA (تضمین کیفیت) [Teal/Turquoise] ───────────────
  {
    id: "quality_assurance",
    code: "QA",
    letter: "I",
    group: "vp",
    titleFa: "تضمین کیفیت (QA)",
    titleEn: "Quality Assurance (QA)",
    subtitleFa: "استقرار سیستم‌های مدیریت کیفیت، ایزو، ممیزی و آموزش پرسنل",
    subtitleEn: "Quality Management Systems, ISO Standards, Auditing & Training",
    departmentNameFa: "تضمین کیفیت و سیستم‌ها",
    departmentNameEn: "Quality Assurance",
    color: "cyan",
    headKeywords: [
      "سرپرست تضمین کیفیت",
      "مدیر تضمین کیفیت",
      "quality assurance supervisor",
      "qa supervisor",
      "مدیر کیفیت",
    ],
    managerNode: {
      id: "qa_supervisor",
      titleFa: "سرپرست تضمین کیفیت",
      titleEn: "Quality Assurance Supervisor",
      subtitleFa: "سرپرست نظام کیفیت، ممیزی‌های دوره‌ای و استانداردهای ISO",
      subtitleEn: "Head of QMS, Compliance & Continual Improvement",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "سرپرست تضمین کیفیت",
        "quality assurance supervisor",
        "qa supervisor",
      ],
    },
    directPositions: [
      {
        id: "qa_specialist",
        titleFa: "کارشناس تضمین کیفیت",
        titleEn: "Quality Assurance Specialist",
        subtitleFa: "تدوین روش‌های اجرایی، کنترل مدارک سیستماتیک و ممیزی داخلی",
        subtitleEn: "SOP Development, Quality Audits & Corrective Actions",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "کارشناس تضمین کیفیت",
          "quality assurance specialist",
          "qa specialist",
        ],
      },
      {
        id: "qa_training_specialist",
        titleFa: "کارشناس آموزش",
        titleEn: "Training Specialist",
        subtitleFa: "نیازسنجی آموزشی، برگزاری دوره‌های مهندسی و ارزیابی اثربخشی",
        subtitleEn: "Competency Development & Corporate Training Programs",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "کارشناس آموزش",
          "آموزش",
          "training specialist",
        ],
      },
    ],
    subUnits: [],
  },

  // ── J. Health & Safety - HSE (ایمنی و بهداشت) [Medium Green] ───────────────
  {
    id: "hse",
    code: "HSE",
    letter: "J",
    group: "vp",
    titleFa: "ایمنی و بهداشت (HSE)",
    titleEn: "Health & Safety (HSE)",
    subtitleFa: "ایمنی صنعتی، بهداشت حرفه‌ای، محیط زیست و مدیریت ریسک کارگاه",
    subtitleEn: "Industrial Safety, Occupational Health & Environmental Management",
    departmentNameFa: "تولید و عملیات کارخانه",
    departmentNameEn: "Health, Safety & Environment",
    color: "emerald",
    headKeywords: [
      "سرپرست ایمنی و بهداشت",
      "سرپرست hse",
      "health & safety supervisor",
      "hse supervisor",
      "مدیر hse",
    ],
    managerNode: {
      id: "hse_supervisor",
      titleFa: "سرپرست ایمنی و بهداشت",
      titleEn: "Health & Safety Supervisor",
      subtitleFa: "سرپرست ایمنی کارگاه، وسایل حفاظت فردی و مدیریت بحران",
      subtitleEn: "Occupational Safety & Site HSE Supervisor",
      tier: 2,
      reportingLine: "solid",
      matchKeywords: [
        "سرپرست ایمنی و بهداشت",
        "سرپرست hse",
        "health & safety supervisor",
        "hse supervisor",
      ],
    },
    directPositions: [
      {
        id: "hse_specialist",
        titleFa: "کارشناس ایمنی و بهداشت",
        titleEn: "Health & Safety Specialist",
        subtitleFa: "ارزیابی ریسک‌های شغلی، بازرسی ایمنی کارخانه و مانورها",
        subtitleEn: "Hazard Identification, Risk Assessment & Site Safety Audits",
        tier: 3,
        reportingLine: "solid",
        matchKeywords: [
          "کارشناس ایمنی و بهداشت",
          "کارشناس hse",
          "health & safety specialist",
          "افسر hse",
        ],
      },
    ],
    subUnits: [],
  },
];

// ── 5. Helper Functions ──────────────────────────────────────────────────────

/**
 * Evaluates whether a user is active.
 * Inactive / terminated personnel must not appear in the organizational chart.
 */
export function isOrgUserActive(u: User | undefined | null): boolean {
  if (!u) return false;
  if (u.accountStatus === "inactive" || u.status === "inactive") return false;
  if (u.employmentStatus === "قطع همکاری") return false;
  if (typeof u.employmentStatus === "string") {
    const emp = u.employmentStatus.trim().toLowerCase();
    if (emp.includes("قطع") || emp.includes("غیرفعال") || emp.includes("inactive")) return false;
  }
  return true;
}

/**
 * Matches users strictly by their unique orgPositionId (when present) or exact/safe organizational jobTitle / jobPosition.
 * Inactive/terminated users are strictly excluded.
 */
export function matchUsersForKeywords(
  users: User[],
  keywords: string[],
  requiredDept?: string,
  roleId?: string,
  includeInactive: boolean = false
): User[] {
  if (!keywords || !keywords.length) return [];
  return users.filter((u) => {
    // Only active employees appear in the organizational chart unless includeInactive is true
    if (!includeInactive && !isOrgUserActive(u)) return false;

    // 1. If roleId is provided and user has explicit unique orgPositionId / extraPositions[].roleId,
    //    match strictly by unique ID so roles are never cross-assigned by fuzzy text.
    if (roleId) {
      if (u.orgPositionId && u.orgPositionId === roleId) return true;
      if (Array.isArray(u.extraPositions) && u.extraPositions.some((ep) => ep?.roleId === roleId)) {
        return true;
      }
      // If user already has an explicit orgPositionId and none of their IDs match roleId,
      // only check extraPositions that lack a roleId.
      if (u.orgPositionId) {
        const legacyExtras = (u.extraPositions || []).filter((ep) => ep?.position?.trim() && !ep.roleId);
        if (legacyExtras.length === 0) return false;
      }
    }

    // Build candidate (title, department) pairs from primary role + extraPositions
    const candidates: Array<{ title: string; dept: string }> = [];
    const rawPrimary = (u.jobTitle || u.jobPosition || "").trim();
    if (rawPrimary && (!roleId || !u.orgPositionId)) {
      candidates.push({
        title: `${u.jobTitle || ""} ${u.jobPosition || ""} ${u.jobTitleEn || ""} ${u.jobPositionEn || ""}`
          .toLowerCase()
          .replace(/\s*\(x\d+\)/gi, "")
          .replace(/[\u200c\s]+/g, " ")
          .trim(),
        dept: u.department || "",
      });
    }
    if (Array.isArray(u.extraPositions)) {
      for (const ep of u.extraPositions) {
        if (ep?.position?.trim() && (!roleId || !ep.roleId)) {
          candidates.push({
            title: ep.position
              .toLowerCase()
              .replace(/\s*\(x\d+\)/gi, "")
              .replace(/[\u200c\s]+/g, " ")
              .trim(),
            dept: ep.department || "",
          });
        }
      }
    }
    if (candidates.length === 0) return false;

    return candidates.some(({ title, dept }) => {
      if (!title) return false;

      if (requiredDept && dept) {
        const uDeptNorm = dept.trim().toLowerCase().replace(/[\u200c\s]+/g, "");
        const reqDeptNorm = requiredDept.trim().toLowerCase().replace(/[\u200c\s]+/g, "");
        if (
          uDeptNorm &&
          reqDeptNorm &&
          !uDeptNorm.includes(reqDeptNorm) &&
          !reqDeptNorm.includes(uDeptNorm) &&
          !reqDeptNorm.includes("مدیریت") &&
          !uDeptNorm.includes("مدیریت")
        ) {
          return false;
        }
      }

      return keywords.some((kw) => {
        const normKw = kw
          .toLowerCase()
          .replace(/\s*\(x\d+\)/gi, "")
          .replace(/[\u200c\s]+/g, " ")
          .trim();
        if (!normKw) return false;

        // Exact or full-keyword-contained match only (never normKw.includes(title) which causes short titles to match specific roles)
        return title === normKw || title.includes(normKw);
      });
    });
  });
}

/**
 * Counts all unique positions across the corporate org chart.
 */
export function getTotalCorporatePositionsCount(): number {
  let count = 1 + 1 + ADVISORY_STAFF_UNITS.length + 1; // Chairman + CEO + 3 Advisory Units + Executive Deputy (COO)
  CORPORATE_DIVISIONS.forEach((div) => {
    count += 1; // Division manager
    count += div.directPositions.length;
    div.subUnits.forEach((sub) => {
      count += sub.positions.length;
    });
  });
  return count;
}
