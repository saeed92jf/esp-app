// src/modules/projects/components/dcc/dcc.types.ts
export interface DccPoiScenario {
  purpose: "IFR" | "IFA" | "IFC" | "IFI" | "As-Built";
  progressPct: number;
  labelEn: string;
  labelFa: string;
}

export interface DccSettings {
  numberingPattern: string; // e.g. "{ESP}-{DISC}-{TYPE}-{SEQ}"
  transmittalPrefix: string; // e.g. "{ESP}-TRS-"
  commentPrefix: string; // e.g. "{ESP}-C-"
  replyPrefix: string; // e.g. "{ESP}-R-"
  contractorSlaDays: number; // Allowed days for contractor to prepare/resubmit
  clientSlaDays: number; // Allowed days for client/consultant to review
  poiScenarios: DccPoiScenario[];
  reservedTransmittals: string[];
  customFields: string[];
}

export const DEFAULT_DCC_SETTINGS: DccSettings = {
  numberingPattern: "{ESP}-{DISC}-{TYPE}-{SEQ}",
  transmittalPrefix: "TRS-",
  commentPrefix: "CMT-",
  replyPrefix: "RSH-",
  contractorSlaDays: 10,
  clientSlaDays: 7,
  poiScenarios: [
    { purpose: "IFR", progressPct: 30, labelEn: "Issued for Review", labelFa: "جهت بررسی" },
    { purpose: "IFA", progressPct: 60, labelEn: "Issued for Approval", labelFa: "جهت تایید" },
    { purpose: "IFI", progressPct: 75, labelEn: "Issued for Info", labelFa: "جهت اطلاع" },
    { purpose: "IFC", progressPct: 90, labelEn: "Issued for Construction", labelFa: "جهت ساخت" },
    { purpose: "As-Built", progressPct: 100, labelEn: "As-Built Final", labelFa: "چون‌ساخت نهایی" },
  ],
  reservedTransmittals: [],
  customFields: [],
};

export interface DccCommentSheet {
  id: string;
  sheetNo: string;
  docNo: string;
  rev: string;
  issuer: "client" | "consultant";
  commentCount: number;
  isRework: boolean;
  reworkResponsible?: string;
  summary: string;
  issueDate: string;
  dueDate?: string;
  status: "open" | "replied" | "closed";
  replyNo?: string;
  replyType?: "accepted" | "rejected" | "noted" | "clarification";
  replySummary?: string;
  clientConclusion?: "accepted" | "revise_resubmit" | "closed";
}

export interface DccHoldRecord {
  id: string;
  docNo: string;
  tagNo?: string;
  reason: string;
  owner: "client" | "vendor" | "engineering" | "procurement";
  holdDate: string;
  releaseDate?: string;
  status: "hold" | "released";
}

export interface DccTqRecord {
  id: string;
  tqNo: string;
  docNo?: string;
  mrNo?: string;
  subject: string;
  party: "vendor" | "client" | "procurement";
  question: string;
  answer?: string;
  date: string;
  status: "open" | "answered" | "closed";
}

export interface DccWorkflowStep {
  id: string;
  docNo: string;
  title: string;
  stage: "prepare" | "internal_check" | "client_review" | "approved";
  assignedRole: string;
  assignee?: string;
  slaDays: number;
  dueDate?: string;
  ownerParty: "contractor" | "client";
  notes?: string;
  updatedAt: string;
}

export interface DccTimesheetEntry {
  id: string;
  docNo?: string;
  discipline: string;
  personName: string;
  planHours: number;
  actualHours: number;
  date: string;
  source?: "workflow" | "standalone";
  notes?: string;
}

export interface DccCbsItem {
  id: string;
  code: string;
  title: string;
  docNo?: string;
  weightFactor: number; // %
  budgetAmount: number;
  invoicedAmount: number;
  paidAmount: number;
  progressPct: number;
  paymentStatus?: "not_invoiced" | "invoiced" | "approved" | "paid";
}

export interface DccScheduleActivity {
  id: string;
  name: string;
  discipline: string;
  plannedDate?: string;
  weightFactor: number;
  plannedProgressPct: number;
  actualProgressPct: number;
}

export interface DccProcurementDoc {
  id: string;
  docNo: string;
  docType: "MTO" | "MR" | "TBE" | "TBA";
  title: string;
  linkedDocs?: string;
  vendorName?: string;
  bomCount?: number;
  stage: "draft" | "issued_to_procurement" | "offers_received" | "tbe_ready" | "awarded";
  date: string;
}

export interface DccVpisItem {
  id: string;
  vendorName: string;
  mrNo?: string;
  docCode: string;
  title: string;
  plannedDate?: string;
  actualDate?: string;
  status: "pending" | "received" | "under_review" | "commented" | "approved";
}

export interface DccLibraryItem {
  id: string;
  kind: "standard" | "feed" | "checklist" | "lesson_learned" | "tech_sheet" | "non_mdr";
  title: string;
  refCode?: string;
  linkedDocNo?: string;
  tags?: string;
  notes?: string;
  date: string;
}

export type DccAccessLevel = "none" | "info" | "review" | "action";

export interface DccDistributionRow {
  id: string;
  docNo: string;
  roles: Record<string, DccAccessLevel>;
}

export interface DccReviewNote {
  id: string;
  docNo: string;
  reviewer: string;
  role: string;
  note: string;
  date: string;
}

export type DccCorrType = "letter" | "mom" | "email";
export type DccCorrDirection = "in" | "out" | "internal";
export type DccCorrActionStatus = "assigned" | "in_progress" | "pending" | "completed";

export interface DccCorrAction {
  id: string;
  title: string;
  assignee: string;
  dueDate?: string;
  status: DccCorrActionStatus;
  report?: string;
}

export interface DccCorrespondence {
  id: string;
  refNo: string;
  type: DccCorrType;
  direction: DccCorrDirection;
  discipline: string;
  subject: string;
  linkedDocNo?: string;
  date: string;
  senderOrRecipient?: string;
  summary?: string;
  actions: DccCorrAction[];
}

export interface DccPhaseProgress {
  key: string;
  labelEn: string;
  labelFa: string;
  weightPct: number;
  planPct: number;
  actualPct: number;
}

export const DEFAULT_ESP_PHASES: DccPhaseProgress[] = [
  { key: "engineering", labelEn: "Engineering", labelFa: "مهندسی", weightPct: 5, planPct: 100, actualPct: 0 },
  { key: "raw_material", labelEn: "Raw Material / Supply", labelFa: "تامین متریال", weightPct: 25, planPct: 0, actualPct: 0 },
  { key: "manufacturing", labelEn: "Manufacturing / Fab.", labelFa: "ساخت و تولید", weightPct: 50, planPct: 0, actualPct: 0 },
  { key: "inspection", labelEn: "Final Inspection & Cert.", labelFa: "بازرسی نهایی و ترخیص", weightPct: 5, planPct: 0, actualPct: 0 },
  { key: "transportation", labelEn: "Transportation", labelFa: "حمل و نقل", weightPct: 10, planPct: 0, actualPct: 0 },
  { key: "final_book", labelEn: "Final Book", labelFa: "فاینال بوک", weightPct: 5, planPct: 0, actualPct: 0 },
];

export interface DccNarrativeReport {
  thisMonth: string;
  nextMonth: string;
  openItems: string;
  problemsAndImpact: string;
  urgentClientInfo: string;
}

export interface DccSuiteData {
  settings: DccSettings;
  commentSheets: DccCommentSheet[];
  holds: DccHoldRecord[];
  tqs: DccTqRecord[];
  workflows: DccWorkflowStep[];
  timesheets: DccTimesheetEntry[];
  cbsItems: DccCbsItem[];
  procurementDocs: DccProcurementDoc[];
  library: DccLibraryItem[];
  distributionMatrix: DccDistributionRow[];
  reviewNotes: DccReviewNote[];
  docWeights: Record<string, number>;
  scheduleActivities: DccScheduleActivity[];
  correspondences: DccCorrespondence[];
  vpisItems: DccVpisItem[];
  overallPhases: DccPhaseProgress[];
  narrative: DccNarrativeReport;
}

export interface DccDeleteRequest {
  title: string;
  description?: string;
  onConfirm: () => Promise<any> | any;
}

export function generateNextDocNo(
  pattern: string,
  espNumber: string,
  discipline: string,
  seqNum: number,
  docType = "DWG"
): string {
  const discCode = (discipline || "MEC")
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 3)
    .toUpperCase() || "GEN";
  const seq = String(Math.max(1, seqNum)).padStart(4, "0");
  return (pattern || "{ESP}-{DISC}-{TYPE}-{SEQ}")
    .replace(/\{ESP\}/gi, espNumber || "PRJ")
    .replace(/\{DISC\}/gi, discCode)
    .replace(/\{TYPE\}/gi, docType.toUpperCase())
    .replace(/\{SEQ\}/gi, seq);
}

export function getDccSuite(project: any): DccSuiteData {
  const raw = (project?.dccSuite || {}) as Partial<DccSuiteData>;
  return {
    settings: {
      ...DEFAULT_DCC_SETTINGS,
      ...(raw.settings || {}),
      poiScenarios: raw.settings?.poiScenarios?.length
        ? raw.settings.poiScenarios
        : DEFAULT_DCC_SETTINGS.poiScenarios,
      reservedTransmittals: raw.settings?.reservedTransmittals || [],
      customFields: raw.settings?.customFields || [],
    },
    commentSheets: raw.commentSheets || [],
    holds: raw.holds || [],
    tqs: raw.tqs || [],
    workflows: raw.workflows || [],
    timesheets: raw.timesheets || [],
    cbsItems: raw.cbsItems || [],
    procurementDocs: raw.procurementDocs || [],
    library: raw.library || [],
    distributionMatrix: raw.distributionMatrix || [],
    reviewNotes: raw.reviewNotes || [],
    docWeights: raw.docWeights || {},
    scheduleActivities: raw.scheduleActivities || [],
    correspondences: raw.correspondences || [],
    vpisItems: raw.vpisItems || [],
    overallPhases:
      raw.overallPhases && raw.overallPhases.length > 0
        ? raw.overallPhases
        : DEFAULT_ESP_PHASES,
    narrative: raw.narrative || {
      thisMonth: "",
      nextMonth: "",
      openItems: "",
      problemsAndImpact: "",
      urgentClientInfo: "",
    },
  };
}
