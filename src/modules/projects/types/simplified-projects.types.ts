// src/modules/projects/types/simplified-projects.types.ts
// Simplified Euroslot Pars project domain models

import type { ProjectLetter } from "./project-letters.types";

export type ProjectCategory =
  | "COLUMN INT."
  | "SEPARATOR INT."
  | "FILTRATION"
  | "REACTOR INT."
  | "SPECIAL ITEMS"
  | "MISCELLANEOUS"
  | "PROCESSING PKG.";

export interface ProjectCategoryMeta {
  key: ProjectCategory;
  labelEn: string;
  labelFa: string;
  descriptionFa: string;
}

export const PROJECT_CATEGORIES: ProjectCategoryMeta[] = [
  {
    key: "COLUMN INT.",
    labelEn: "COLUMN INT.",
    labelFa: "اینترنال‌های برج (Column Internals)",
    descriptionFa: "سینی‌های تقطیر، غربالی، پکینگ‌های ساختاریافته و توزیع‌کننده‌ها",
  },
  {
    key: "SEPARATOR INT.",
    labelEn: "SEPARATOR INT.",
    labelFa: "اینترنال‌های تفکیک‌گر (Separator Internals)",
    descriptionFa: "سیستم‌های کوالسر، وین‌پک و تجهیزات جداسازی دوفازی و سه‌فازی",
  },
  {
    key: "FILTRATION",
    labelEn: "FILTRATION",
    labelFa: "فیلتراسیون (Filtration)",
    descriptionFa: "المنت‌های اسلات‌دار وج‌وایر، سبدهای صافی، بسترهای شنی و فیلترهای میکرونی",
  },
  {
    key: "REACTOR INT.",
    labelEn: "REACTOR INT.",
    labelFa: "اینترنال‌های راکتور (Reactor Internals)",
    descriptionFa: "توزیع‌کننده‌های ورودی راکتور، شبکه‌های نگهدارنده کاتالیست و اسکلوب",
  },
  {
    key: "SPECIAL ITEMS",
    labelEn: "SPECIAL ITEMS",
    labelFa: "اقلام و تجهیزات خاص (Special Items)",
    descriptionFa: "تجهیزات و قطعات مهندسی خاص، استرینرهای سفارشی و آلیاژهای پیشرفته",
  },
  {
    key: "MISCELLANEOUS",
    labelEn: "MISCELLANEOUS",
    labelFa: "متفرقه (Miscellaneous)",
    descriptionFa: "اسپول‌های پایپینگ، قطعات ابزاردقیق، و تجهیزات جانبی",
  },
  {
    key: "PROCESSING PKG.",
    labelEn: "PROCESSING PKG.",
    labelFa: "پکیج‌های فرآیندی (Processing Packages)",
    descriptionFa: "اسکیدها و پکیج‌های یکپارچه تصفیه، فیلتراسیون و تزریق مواد شیمیایی",
  },
];

export const PROJECT_STAGE_OPTIONS = [
  { id: "مهندسی", labelFa: "مهندسی", labelEn: "Engineering" },
  { id: "تامین", labelFa: "تامین", labelEn: "Procurement" },
  { id: "ساخت", labelFa: "ساخت", labelEn: "Fabrication" },
  { id: "حمل و نقل", labelFa: "حمل و نقل", labelEn: "Transportation" },
  { id: "نصب و راه‌اندازی", labelFa: "نصب و راه‌اندازی", labelEn: "Installation" },
];

export const PROJECT_SPECIAL_TRACK_OPTIONS = [
  { id: "تحقیق و توسعه", labelFa: "تحقیق و توسعه", labelEn: "R&D" },
];

export const PROJECT_TYPE_OPTIONS = [
  ...PROJECT_STAGE_OPTIONS,
  ...PROJECT_SPECIAL_TRACK_OPTIONS,
  { id: "قطعات یدکی", labelFa: "قطعات یدکی", labelEn: "Spare Parts" },
];

export interface ProjectDocument {
  id: string;
  title: string;       // عنوان مستند، مثلا "نقشه چیدمان عمومی", "دیتاشیت فرآیندی"
  fileName: string;
  fileSize?: string;
  fileType?: string;
  url?: string;        // Base64 data URL
  uploadedAt: string;
  uploadedBy?: string;
}

export interface ProjectSchedulePhase {
  id: string;
  title: string;       // e.g. "مهندسی", "نقشه‌های ارسالی جهت تایید (DFA)", "تاییدیه کارفرما", "تامین و ساخت", "بسته‌بندی و بارگیری"
  titleEn: string;
  durationDays: number;
  progress: number;    // 0 - 100
  startDate?: string;
  endDate?: string;
  status: "pending" | "in_progress" | "completed";
}

export interface ProjectSchedule {
  totalDays: number;
  startDate?: string;
  endDate?: string;
  phases: ProjectSchedulePhase[];
}

export type ProjectStatus = "todo" | "in_progress" | "review" | "done" | "on_hold";

export interface SparePartsScope {
  commissioning: boolean;
  twoYearsOperation: boolean;
  installation: boolean;
}

export interface PaymentTerms {
  advancePayment: number;
  engineeringApproval: number;
  orderOfRawMaterial: number;
  approvalOfRawMaterial: number;
  afterInspectionAndPacking: number;
  afterShipment: number;
  approvalOfFinalBook: number;
  ssic: number;
}

export interface ProjectTeamMember {
  id: string;
  name: string;
  email?: string;
  role: string;
  discipline?: string;
  assignedAt: string;
}

export type RiskSeverity = "low" | "medium" | "high" | "critical";
export type RiskStatus = "open" | "mitigating" | "closed";

export interface ProjectRisk {
  id: string;
  title: string;
  category: string;
  severity: RiskSeverity;
  status: RiskStatus;
  description?: string;
  mitigationPlan?: string;
  ownerName?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ProjectTagItem {
  id: string;
  tagNo: string;
  equipmentType?: string;
  service?: string;
  material?: string;
  qty?: number;
  status: "pending" | "engineering" | "fabrication" | "ready" | "delivered";
  notes?: string;
}

export interface ProjectVdisRevision {
  id: string;
  rev: string;
  purpose: "IFA" | "IFC" | "IFR" | "IFI" | "As-Built";
  transmittalNo?: string;
  direction: "out" | "in";
  sentDate?: string;
  receivedDate?: string;
  status: "issued" | "code1_approved" | "code2_comments" | "code3_commented" | "code4_rejected" | "info";
  fileName?: string;
  url?: string;
  notes?: string;
}

export interface ProjectVdisItem {
  id: string;
  docNo: string;
  title: string;
  discipline: string;
  tagNo?: string;
  rev: string;
  purpose: "IFA" | "IFC" | "IFR" | "IFI" | "As-Built";
  dueDate?: string;
  status: "pending" | "submitted" | "under_review" | "approved" | "rejected";
  notes?: string;
  revisions?: ProjectVdisRevision[];
}

export interface ProjectDccDocument {
  id: string;
  transmittalNo: string;
  docRef?: string;
  title: string;
  rev: string;
  direction: "in" | "out";
  docType: string;
  date: string;
  status: "received" | "sent" | "approved" | "superseded" | "action_required";
  fileName?: string;
  url?: string;
  notes?: string;
}

export interface ProjectMrDocument {
  id: string;
  category: "Data Sheet" | "Specification" | "Drawing" | "Procedure" | "Engineering";
  docNo: string;
  title: string;
  remark?: string;
}

export interface ProjectMrEquipmentItem {
  tagNo: string;
  description: string;
  qty: number;
  remark?: string;
}

export interface ProjectMrPackage {
  id: string;
  mrNo: string;
  title: string;
  rev: string;
  date: string;
  purpose?: string;
  owner?: string;
  contractor?: string;
  location?: string;
  language?: string;
  spareParts?: string;
  meetings?: string;
  warrantyRef?: string;
  precedence?: string[];
  equipments: ProjectMrEquipmentItem[];
  documents: ProjectMrDocument[];
  attachmentsList?: string[];
  notes?: string;
}

export interface SimilarProjectRef {
  espJobNo: string;
  client?: string;
  description?: string;
  year?: string;
  category?: string;
  docRefUrl?: string;
  matchReason?: string;
}

export interface SimplifiedProject {
  id: string;
  name: string;             // نام پروژه
  category: ProjectCategory;// دسته بندی کومبو طبق عکس
  client: string;           // کارفرما کومبو
  endUser?: string;
  contractNo?: string;
  quotationNo?: string;
  incoterms?: string;
  espNumber: string;        // ESP number
  service: string;          // سرویس
  managerId?: string;       // Engineering Coordinator
  managerName: string;      // Engineering Coordinator
  planningCoordinatorId?: string;
  planningCoordinatorName?: string;
  clientCoordinatorName?: string;
  clientCoordinatorPhone?: string;
  clientCoordinatorEmail?: string;
  projectTypes: string[];   // مراحل اجرایی پروژه (چند انتخابی)
  documents: ProjectDocument[]; // بخش مستندات
  letters?: ProjectLetter[];    // بخش نامه‌ها و مکاتبات اداری
  schedule: ProjectSchedule;// بخش اسکجول
  sparePartsScope?: SparePartsScope;
  paymentTerms?: PaymentTerms;
  teamMembers?: ProjectTeamMember[];
  risks?: ProjectRisk[];
  tags?: ProjectTagItem[];
  vdis?: ProjectVdisItem[];
  dccDocuments?: ProjectDccDocument[];
  dccSuite?: Record<string, any>;
  mrPackages?: ProjectMrPackage[];
  similarProjects?: SimilarProjectRef[];
  status: ProjectStatus;
  progressPercentage: number;
  company?: string;
  description?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface SimplifiedProjectCreate {
  name: string;
  category: ProjectCategory;
  client: string;
  endUser?: string;
  contractNo?: string;
  quotationNo?: string;
  incoterms?: string;
  espNumber: string;
  service: string;
  managerId?: string;
  managerName: string;
  planningCoordinatorId?: string;
  planningCoordinatorName?: string;
  clientCoordinatorName?: string;
  clientCoordinatorPhone?: string;
  clientCoordinatorEmail?: string;
  projectTypes: string[];
  documents?: ProjectDocument[];
  letters?: ProjectLetter[];
  schedule: ProjectSchedule;
  sparePartsScope?: SparePartsScope;
  paymentTerms?: PaymentTerms;
  teamMembers?: ProjectTeamMember[];
  risks?: ProjectRisk[];
  tags?: ProjectTagItem[];
  vdis?: ProjectVdisItem[];
  dccDocuments?: ProjectDccDocument[];
  dccSuite?: Record<string, any>;
  mrPackages?: ProjectMrPackage[];
  similarProjects?: SimilarProjectRef[];
  company?: string;
  description?: string;
  status?: ProjectStatus;
  createTelegramGroup?: boolean;
  telegramMembers?: string[];
}

