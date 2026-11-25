// src/modules/admin/data/corporate-org-chart.ts
// ─────────────────────────────────────────────────────────────────────────────
// چارت سازمانی رسمی شرکت یورواسلات پارس (برگرفته از euroslotpars.com/organization-chart)
// Document: ESP-CH-001-04 | Date: 08/19/2020 | Revision: 04
// ─────────────────────────────────────────────────────────────────────────────

import type { User } from "../types/admin.types";

export type OrgCategoryColor =
  | "rose"
  | "slate"
  | "amber"
  | "blue"
  | "emerald"
  | "violet"
  | "teal"
  | "indigo"
  | "cyan";

export interface OrgPositionNode {
  id: string;
  titleFa: string;
  titleEn: string;
  subtitleFa?: string;
  subtitleEn?: string;
  /** Keywords to match against user.jobTitle / user.jobPosition (case-insensitive) */
  matchKeywords: string[];
}

export interface OrgSubUnit {
  id: string;
  titleFa: string;
  titleEn: string;
  positions: OrgPositionNode[];
}

export interface OrgDivision {
  id: string;
  code: string;
  group: "support" | "vp";
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
  departmentNameFa: string;
  color: OrgCategoryColor;
  headKeywords: string[];
  directPositions: OrgPositionNode[];
  subUnits: OrgSubUnit[];
}

export const ORG_CHART_METADATA = {
  documentCode: "ESP-CH-001-04",
  revision: "04",
  date: "08/19/2020",
  sourceUrl: "https://euroslotpars.com/organization-chart/",
};

export const BOARD_NODE: OrgPositionNode = {
  id: "board",
  titleFa: "هیئت مدیره",
  titleEn: "Board of Directors",
  subtitleFa: "رئیس و اعضای هیئت مدیره",
  subtitleEn: "Chairman & Board Members",
  matchKeywords: ["هیئت مدیره", "رئیس هیئت", "نایب رئیس", "عضو هیئت", "board", "chairman"],
};

export const CEO_NODE: OrgPositionNode = {
  id: "ceo",
  titleFa: "مدیر عامل",
  titleEn: "Chief Executive Officer (CEO)",
  subtitleFa: "مدیریت ارشد اجرایی",
  subtitleEn: "Executive Management",
  matchKeywords: ["مدیر عامل", "مدیرعامل", "ceo", "chief executive", "managing director"],
};

export const CORPORATE_DIVISIONS: OrgDivision[] = [
  // ── Executive Support: Audit Institute & Advisors ──
  {
    id: "audit",
    code: "AUD",
    group: "support",
    titleFa: "موسسه حسابرسی",
    titleEn: "Audit Institute",
    subtitleFa: "حسابرسی مالی و انطباق",
    subtitleEn: "Financial Audit & Compliance",
    departmentNameFa: "مالی و اداری",
    color: "slate",
    headKeywords: ["حسابرسی", "audit"],
    directPositions: [
      {
        id: "internal_audit",
        titleFa: "حسابرسی داخلی",
        titleEn: "Internal Audit",
        subtitleFa: "مدیر و کارشناسان",
        subtitleEn: "Manager & Specialists",
        matchKeywords: ["حسابرسی داخلی", "internal audit"],
      },
      {
        id: "financial_compliance",
        titleFa: "انطباق مالی",
        titleEn: "Financial Compliance",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["انطباق مالی", "financial compliance"],
      },
      {
        id: "risk_management",
        titleFa: "مدیریت ریسک",
        titleEn: "Risk Management",
        subtitleFa: "کارشناس",
        subtitleEn: "Specialist",
        matchKeywords: ["مدیریت ریسک", "risk management"],
      },
    ],
    subUnits: [],
  },
  {
    id: "advisors",
    code: "ADV",
    group: "support",
    titleFa: "مشاوران",
    titleEn: "Advisors",
    subtitleFa: "مشاوره راهبردی و تخصصی",
    subtitleEn: "Strategic Counsel",
    departmentNameFa: "مدیریت ارشد و هیئت مدیره",
    color: "cyan",
    headKeywords: ["مشاور", "advisor"],
    directPositions: [
      {
        id: "legal_advisor",
        titleFa: "مشاور حقوقی",
        titleEn: "Legal Advisor",
        subtitleFa: "امور حقوقی",
        subtitleEn: "Legal Affairs",
        matchKeywords: ["مشاور حقوقی", "legal advisor"],
      },
      {
        id: "technical_advisor",
        titleFa: "مشاور فنی",
        titleEn: "Technical Advisor",
        subtitleFa: "مهندسی و فناوری",
        subtitleEn: "Engineering & Technology",
        matchKeywords: ["مشاور فنی", "technical advisor"],
      },
      {
        id: "financial_advisor",
        titleFa: "مشاور مالی",
        titleEn: "Financial Advisor",
        subtitleFa: "سرمایه‌گذاری و مالی",
        subtitleEn: "Investment & Finance",
        matchKeywords: ["مشاور مالی", "financial advisor"],
      },
      {
        id: "strategic_advisor",
        titleFa: "مشاور استراتژی",
        titleEn: "Strategic Advisor",
        subtitleFa: "استراتژی کسب‌وکار",
        subtitleEn: "Business Strategy",
        matchKeywords: ["مشاور استراتژی", "strategic advisor"],
      },
    ],
    subUnits: [],
  },

  // ── 7 Vice Presidents / Core Divisions ──
  {
    id: "factory-manager",
    code: "FACT",
    group: "vp",
    titleFa: "مدیر کارخانه",
    titleEn: "Factory Manager",
    subtitleFa: "عملیات و خطوط تولید",
    subtitleEn: "Operations",
    departmentNameFa: "تولید و عملیات کارخانه",
    color: "amber",
    headKeywords: ["مدیر کارخانه", "factory manager"],
    directPositions: [
      {
        id: "fact_planning_sup",
        titleFa: "سرپرست برنامه‌ریزی و کنترل پروژه",
        titleEn: "Planning & Control Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["سرپرست برنامه", "planning & control supervisor", "planning supervisor"],
      },
      {
        id: "fact_prod_sup",
        titleFa: "سرپرست تولید",
        titleEn: "Production Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["سرپرست تولید", "production supervisor"],
      },
      {
        id: "fact_warehouse_sup",
        titleFa: "سرپرست انبارها",
        titleEn: "Warehouses Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["سرپرست انبار", "انباردار", "warehouse"],
      },
      {
        id: "fact_workshop_sup",
        titleFa: "سرپرست کارگاه",
        titleEn: "Workshop Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["سرپرست کارگاه", "workshop supervisor"],
      },
      {
        id: "fact_inspection_install",
        titleFa: "بازرسی و نصب",
        titleEn: "Inspection & Installation",
        subtitleFa: "تیم",
        subtitleEn: "Team",
        matchKeywords: ["بازرسی و نصب", "inspection & installation"],
      },
      {
        id: "fact_prod_control",
        titleFa: "کنترل تولید",
        titleEn: "Production Control",
        subtitleFa: "کنترل",
        subtitleEn: "Control",
        matchKeywords: ["کنترل تولید", "production control"],
      },
    ],
    subUnits: [
      {
        id: "planning_control_team",
        titleFa: "تیم برنامه‌ریزی و کنترل",
        titleEn: "Planning & Control Team",
        positions: [
          {
            id: "planning_control_spec",
            titleFa: "کارشناس برنامه‌ریزی و کنترل پروژه",
            titleEn: "Planning & Control Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["کارشناس برنامه", "کارشناس کنترل پروژه", "planning & control specialist"],
          },
        ],
      },
      {
        id: "production_team",
        titleFa: "تیم تولید و ساخت",
        titleEn: "Production Team",
        positions: [
          {
            id: "assembly_sup",
            titleFa: "مسئول مونتاژ",
            titleEn: "Assembly Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["مونتاژ", "assembly"],
          },
          {
            id: "cnc_sup",
            titleFa: "مسئول CNC",
            titleEn: "CNC Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["cnc", "ماشین‌کاری", "تراشکار", "فرزکار"],
          },
          {
            id: "welding_sup",
            titleFa: "مسئول جوشکاری",
            titleEn: "Welding Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["جوشکاری", "جوش", "welding", "welder"],
          },
          {
            id: "acid_wash_sup",
            titleFa: "مسئول اسید شویی",
            titleEn: "Acid Washing Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["اسید", "acid wash"],
          },
          {
            id: "packaging_carpentry_sup",
            titleFa: "مسئول بسته‌بندی و نجاری",
            titleEn: "Packaging & Carpentry Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["بسته‌بندی", "بسته بندی", "نجاری", "نجار", "carpentry", "packaging"],
          },
          {
            id: "spot_welding_sup",
            titleFa: "مسئول نقطه جوش",
            titleEn: "Spot Welding Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["نقطه جوش", "spot welding"],
          },
        ],
      },
    ],
  },
  {
    id: "engineering",
    code: "ENG",
    group: "vp",
    titleFa: "معاونت مهندسی و پژوهش",
    titleEn: "Engineering & Research VP",
    subtitleFa: "مهندسی و تحقیق و توسعه",
    subtitleEn: "Engineering & R&D",
    departmentNameFa: "مهندسی و طراحی",
    color: "blue",
    headKeywords: ["معاونت مهندسی", "مدیر دپارتمان مهندسی", "engineering & research vp", "vp of engineering"],
    directPositions: [
      {
        id: "mech_eng_manager",
        titleFa: "مدیر مهندسی مکانیک",
        titleEn: "Mechanical Engineering Manager",
        subtitleFa: "مدیر",
        subtitleEn: "Manager",
        matchKeywords: ["مدیر مهندسی مکانیک", "mechanical engineering manager"],
      },
      {
        id: "process_engineer",
        titleFa: "مهندس فرآیند",
        titleEn: "Process Engineer",
        subtitleFa: "مهندس",
        subtitleEn: "Engineer",
        matchKeywords: ["مهندس فرآیند", "فرآیند", "process engineer", "process specialist"],
      },
      {
        id: "product_design_sup",
        titleFa: "سرپرست بخش طراحی محصول",
        titleEn: "Product Design Section Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["طراحی محصول", "طراح", "product design", "cad"],
      },
      {
        id: "manufacturing_sec_sup",
        titleFa: "سرپرست بخش ساخت",
        titleEn: "Manufacturing Section Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["بخش ساخت", "manufacturing section"],
      },
    ],
    subUnits: [
      {
        id: "mech_eng_team",
        titleFa: "تیم مهندسی مکانیک",
        titleEn: "Mechanical Engineering Team",
        positions: [
          {
            id: "mech_specialist",
            titleFa: "کارشناس مکانیک",
            titleEn: "Mechanical Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["مکانیک", "mechanical"],
          },
          {
            id: "eng_separators_spec",
            titleFa: "کارشناس جداکننده‌ها",
            titleEn: "Separators Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["جداکننده", "separator"],
          },
          {
            id: "eng_mass_transfer_spec",
            titleFa: "کارشناس انتقال جرم",
            titleEn: "Mass Transfer Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["انتقال جرم", "mass transfer"],
          },
          {
            id: "eng_filtration_spec",
            titleFa: "کارشناس فیلتراسیون",
            titleEn: "Filtration Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["فیلتراسیون", "فیلتر", "filtration"],
          },
          {
            id: "eng_reactors_spec",
            titleFa: "کارشناس راکتورها",
            titleEn: "Reactors Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["راکتور", "reactor"],
          },
        ],
      },
    ],
  },
  {
    id: "admin-finance",
    code: "FIN",
    group: "vp",
    titleFa: "معاونت اداری و مالی",
    titleEn: "Administrative & Financial VP",
    subtitleFa: "امور اداری، منابع انسانی و مالی",
    subtitleEn: "Admin & Finance",
    departmentNameFa: "مالی و اداری",
    color: "indigo",
    headKeywords: ["معاونت اداری", "معاون اداری", "administrative & financial vp", "finance vp"],
    directPositions: [
      {
        id: "financial_manager",
        titleFa: "مدیر مالی",
        titleEn: "Financial Manager",
        subtitleFa: "مدیر",
        subtitleEn: "Manager",
        matchKeywords: ["مدیر مالی", "financial manager"],
      },
      {
        id: "admin_manager",
        titleFa: "مدیر اداری",
        titleEn: "Administrative Manager",
        subtitleFa: "مدیر",
        subtitleEn: "Manager",
        matchKeywords: ["مدیر اداری", "administrative manager"],
      },
      {
        id: "banking_affairs_sup",
        titleFa: "سرپرست امور بانکی",
        titleEn: "Banking Affairs Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["امور بانکی", "banking"],
      },
      {
        id: "accounting_spec",
        titleFa: "کارشناس حسابداری",
        titleEn: "Accounting Specialist",
        subtitleFa: "کارشناس",
        subtitleEn: "Specialist",
        matchKeywords: ["حسابدار", "حسابداری", "accounting"],
      },
    ],
    subUnits: [
      {
        id: "factory_admin_finance_support",
        titleFa: "پشتیبانی اداری و مالی کارخانه",
        titleEn: "Factory Administrative & Financial Support",
        positions: [
          {
            id: "factory_admin_fin_mgr",
            titleFa: "مدیر اداری و پشتیبانی مالی کارخانه",
            titleEn: "Factory Admin & Financial Manager",
            subtitleFa: "مدیر",
            subtitleEn: "Manager",
            matchKeywords: ["پشتیبانی مالی کارخانه", "اداری کارخانه", "factory admin"],
          },
          {
            id: "service_employee",
            titleFa: "کارمند خدماتی",
            titleEn: "Service Employee",
            subtitleFa: "کارمند",
            subtitleEn: "Employee",
            matchKeywords: ["کارمند خدماتی", "service employee"],
          },
          {
            id: "admin_fin_spec",
            titleFa: "کارشناس اداری و مالی",
            titleEn: "Administrative & Financial Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["کارشناس اداری", "کارشناس مالی", "administrative & financial specialist"],
          },
          {
            id: "transportation_sup",
            titleFa: "مسئول حمل و نقل",
            titleEn: "Transportation Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["حمل و نقل", "راننده", "transportation"],
          },
          {
            id: "services_sup",
            titleFa: "مسئول خدمات",
            titleEn: "Services Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["مسئول خدمات", "services supervisor"],
          },
          {
            id: "security_sup",
            titleFa: "مسئول حراست",
            titleEn: "Security Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["حراست", "نگهبان", "security"],
          },
          {
            id: "restaurant_sup",
            titleFa: "مسئول رستوران",
            titleEn: "Restaurant Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["رستوران", "آشپز", "restaurant"],
          },
        ],
      },
    ],
  },
  {
    id: "procurement",
    code: "PROC",
    group: "vp",
    titleFa: "معاونت تامین و خرید",
    titleEn: "Procurement VP",
    subtitleFa: "زنجیره تامین و بازرگانی",
    subtitleEn: "Supply Chain",
    departmentNameFa: "تامین و بازرگانی (خرید)",
    color: "teal",
    headKeywords: ["معاونت تامین", "معاون تامین", "procurement vp"],
    directPositions: [
      {
        id: "internal_purchasing_mgr",
        titleFa: "مدیر خرید داخلی",
        titleEn: "Internal Purchasing Manager",
        subtitleFa: "مدیر",
        subtitleEn: "Manager",
        matchKeywords: ["مدیر خرید داخلی", "internal purchasing manager"],
      },
      {
        id: "external_purchasing_mgr",
        titleFa: "مدیر خرید خارجی",
        titleEn: "External Purchasing Manager",
        subtitleFa: "مدیر",
        subtitleEn: "Manager",
        matchKeywords: ["مدیر خرید خارجی", "external purchasing manager"],
      },
      {
        id: "customs_spec",
        titleFa: "کارشناس ترخیص و امور گمرک",
        titleEn: "Customs Affairs Specialist",
        subtitleFa: "کارشناس",
        subtitleEn: "Specialist",
        matchKeywords: ["ترخیص", "گمرک", "customs"],
      },
    ],
    subUnits: [
      {
        id: "internal_purchasing_team",
        titleFa: "تیم خرید داخلی",
        titleEn: "Internal Purchasing Team",
        positions: [
          {
            id: "internal_purchasing_spec",
            titleFa: "کارشناس خرید داخلی",
            titleEn: "Internal Purchasing Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["کارشناس خرید داخلی", "internal purchasing specialist"],
          },
        ],
      },
      {
        id: "external_purchasing_team",
        titleFa: "تیم خرید خارجی",
        titleEn: "External Purchasing Team",
        positions: [
          {
            id: "external_purchasing_spec",
            titleFa: "کارشناس خرید خارجی",
            titleEn: "External Purchasing Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["کارشناس خرید خارجی", "external purchasing specialist"],
          },
        ],
      },
    ],
  },
  {
    id: "hseq",
    code: "HSEQ",
    group: "vp",
    titleFa: "معاونت HSEQ",
    titleEn: "HSEQ VP",
    subtitleFa: "ایمنی، بهداشت، محیط زیست و کیفیت",
    subtitleEn: "Health, Safety, Environment & Quality",
    departmentNameFa: "ایمنی، بهداشت و تضمین کیفیت (HSEQ)",
    color: "emerald",
    headKeywords: ["معاونت hseq", "مدیر hseq", "hseq vp"],
    directPositions: [
      {
        id: "qc_supervisor",
        titleFa: "سرپرست کنترل کیفیت",
        titleEn: "Quality Control Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["سرپرست کنترل کیفیت", "qc supervisor", "quality control supervisor"],
      },
      {
        id: "qa_supervisor",
        titleFa: "سرپرست تضمین کیفیت",
        titleEn: "Quality Assurance Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["سرپرست تضمین کیفیت", "qa supervisor", "quality assurance supervisor"],
      },
      {
        id: "safety_health_sup",
        titleFa: "سرپرست ایمنی و بهداشت",
        titleEn: "Safety & Health Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["سرپرست ایمنی", "hse supervisor", "safety & health supervisor"],
      },
    ],
    subUnits: [
      {
        id: "qc_team",
        titleFa: "تیم کنترل کیفیت",
        titleEn: "Quality Control Team",
        positions: [
          {
            id: "qc_specialist",
            titleFa: "کارشناس کنترل کیفیت",
            titleEn: "Quality Control Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["کارشناس کنترل کیفیت", "qc specialist", "quality control specialist"],
          },
          {
            id: "qc_inspector",
            titleFa: "بازرس کنترل کیفیت",
            titleEn: "Quality Inspector",
            subtitleFa: "بازرس",
            subtitleEn: "Inspector",
            matchKeywords: ["بازرس کنترل کیفیت", "بازرس کیفیت", "quality inspector"],
          },
        ],
      },
      {
        id: "qa_team",
        titleFa: "تیم تضمین کیفیت",
        titleEn: "Quality Assurance Team",
        positions: [
          {
            id: "qa_specialist",
            titleFa: "کارشناس تضمین کیفیت",
            titleEn: "Quality Assurance Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["کارشناس تضمین کیفیت", "qa specialist", "quality assurance specialist"],
          },
        ],
      },
      {
        id: "safety_health_team",
        titleFa: "تیم ایمنی و بهداشت",
        titleEn: "Safety & Health Team",
        positions: [
          {
            id: "safety_health_spec",
            titleFa: "کارشناس ایمنی و بهداشت",
            titleEn: "Safety & Health Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["کارشناس ایمنی", "بهداشت", "safety & health specialist", "hse"],
          },
        ],
      },
    ],
  },
  {
    id: "market-dev",
    code: "MKT",
    group: "vp",
    titleFa: "معاونت توسعه بازار",
    titleEn: "Market Development VP",
    subtitleFa: "توسعه کسب‌وکار و بازار",
    subtitleEn: "Business Development",
    departmentNameFa: "توسعه بازار و فروش",
    color: "violet",
    headKeywords: ["معاونت توسعه بازار", "مدیر توسعه بازار", "market development vp"],
    directPositions: [
      {
        id: "rnd_unit",
        titleFa: "تحقیق و توسعه",
        titleEn: "Research & Development",
        subtitleFa: "کارشناسان و کاردان‌ها",
        subtitleEn: "Specialists & Technicians",
        matchKeywords: ["تحقیق و توسعه", "r&d"],
      },
      {
        id: "product_dev_spec",
        titleFa: "کارشناس توسعه محصول",
        titleEn: "Product Development Specialist",
        subtitleFa: "کارشناس",
        subtitleEn: "Specialist",
        matchKeywords: ["توسعه محصول", "product development"],
      },
    ],
    subUnits: [
      {
        id: "rnd_team",
        titleFa: "تیم تحقیق و توسعه و بازار",
        titleEn: "Research & Development Team",
        positions: [
          {
            id: "rnd_specialist",
            titleFa: "کارشناس تحقیق و توسعه",
            titleEn: "R&D Specialist",
            subtitleFa: "کارشناس",
            subtitleEn: "Specialist",
            matchKeywords: ["کارشناس تحقیق و توسعه", "r&d specialist"],
          },
          {
            id: "rnd_technician",
            titleFa: "کاردان فنی تحقیق و توسعه",
            titleEn: "R&D Technician",
            subtitleFa: "کاردان فنی",
            subtitleEn: "Technician",
            matchKeywords: ["کاردان فنی تحقیق", "r&d technician"],
          },
          {
            id: "rnd_worker",
            titleFa: "کارگر فنی تحقیق و توسعه",
            titleEn: "R&D Technical Worker",
            subtitleFa: "کارگر فنی",
            subtitleEn: "Worker",
            matchKeywords: ["کارگر فنی تحقیق", "r&d technical worker"],
          },
          {
            id: "mkt_dev_employee",
            titleFa: "کارمند توسعه بازار",
            titleEn: "Market Development Employee",
            subtitleFa: "کارمند",
            subtitleEn: "Employee",
            matchKeywords: ["توسعه بازار", "فروش", "مارکتینگ", "market development", "sales"],
          },
        ],
      },
    ],
  },
  {
    id: "project-manager",
    code: "PMO",
    group: "vp",
    titleFa: "معاونت اجرایی پروژه‌ها",
    titleEn: "Executive Project Manager",
    subtitleFa: "اجرای پروژه‌ها و بخش‌های فنی",
    subtitleEn: "Project Execution",
    departmentNameFa: "کنترل و مدیریت پروژه‌ها",
    color: "rose",
    headKeywords: ["معاونت اجرایی", "مدیر پروژه", "executive project manager"],
    directPositions: [
      {
        id: "outsourcing_sup",
        titleFa: "سرپرست امور برون‌سپاری",
        titleEn: "Outsourcing Affairs Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["برون‌سپاری", "برون سپاری", "outsourcing"],
      },
      {
        id: "doc_control_spec",
        titleFa: "کارشناس کنترل مستندات",
        titleEn: "Document Control Specialist",
        subtitleFa: "کارشناس",
        subtitleEn: "Specialist",
        matchKeywords: ["کنترل مستندات", "dcc", "document control"],
      },
      {
        id: "factory_tech_office_sup",
        titleFa: "سرپرست دفتر فنی کارخانه",
        titleEn: "Factory Technical Office Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["دفتر فنی کارخانه", "technical office"],
      },
      {
        id: "maintenance_sup",
        titleFa: "سرپرست نگهداری و تعمیرات",
        titleEn: "Maintenance Supervisor",
        subtitleFa: "سرپرست",
        subtitleEn: "Supervisor",
        matchKeywords: ["نگهداری و تعمیرات", "نت", "تأسیسات", "maintenance"],
      },
    ],
    subUnits: [
      {
        id: "technical_sections",
        titleFa: "بخش‌های فنی تخصصی",
        titleEn: "Technical Sections",
        positions: [
          {
            id: "pm_separators_sup",
            titleFa: "سرپرست بخش جداکننده‌ها",
            titleEn: "Separators Section Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["سرپرست بخش جداکننده", "separators section"],
          },
          {
            id: "pm_reactors_sup",
            titleFa: "سرپرست بخش راکتورها",
            titleEn: "Reactors Section Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["سرپرست بخش راکتور", "reactors section"],
          },
          {
            id: "pm_mass_transfer_sup",
            titleFa: "سرپرست بخش انتقال جرم",
            titleEn: "Mass Transfer Section Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["سرپرست بخش انتقال جرم", "mass transfer section"],
          },
          {
            id: "pm_filtration_sup",
            titleFa: "سرپرست بخش فیلتراسیون",
            titleEn: "Filtration Section Supervisor",
            subtitleFa: "سرپرست",
            subtitleEn: "Supervisor",
            matchKeywords: ["سرپرست بخش فیلتراسیون", "filtration section"],
          },
        ],
      },
    ],
  },
];

/**
 * Matches users strictly by their organizational jobTitle / jobPosition (never system role).
 */
export function matchUsersForKeywords(users: User[], keywords: string[]): User[] {
  if (!keywords.length) return [];
  return users.filter((u) => {
    const title = `${u.jobTitle || ""} ${u.jobPosition || ""} ${u.jobTitleEn || ""} ${u.jobPositionEn || ""}`
      .toLowerCase()
      .replace(/[\u200c\s]+/g, " ");
    if (!title.trim()) return false;
    return keywords.some((kw) => {
      const normKw = kw.toLowerCase().replace(/[\u200c\s]+/g, " ");
      return title.includes(normKw);
    });
  });
}

/**
 * Counts all unique positions across the corporate org chart.
 */
export function getTotalCorporatePositionsCount(): number {
  let count = 2; // Board + CEO
  CORPORATE_DIVISIONS.forEach((div) => {
    count += 1; // Division head
    count += div.directPositions.length;
    div.subUnits.forEach((sub) => {
      count += sub.positions.length;
    });
  });
  return count;
}
