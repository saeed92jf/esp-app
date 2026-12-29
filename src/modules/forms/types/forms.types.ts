// src/modules/forms/types/forms.types.ts

export type FormsTab =
  | "overview"
  | "library"
  | "submissions"
  | "approvals"
  | "archive"
  | "settings";

export const VALID_FORMS_TABS: FormsTab[] = [
  "overview",
  "library",
  "submissions",
  "approvals",
  "archive",
  "settings",
];

export type FieldType =
  | "short_text"
  | "long_text"
  | "number"
  | "decimal"
  | "currency"
  | "date"
  | "time"
  | "datetime"
  | "single_select"
  | "multi_select"
  | "radio_group"
  | "checkbox"
  | "yes_no"
  | "email"
  | "phone"
  | "employee_selector"
  | "department_selector"
  | "user_selector"
  | "file_upload"
  | "image_upload"
  | "signature"
  | "description"
  | "section_header"
  | "divider"
  | "repeating_table"
  | "calculated"
  | "readonly";

export type FieldWidth = "full" | "half" | "third" | "quarter" | "two_thirds";

export interface ConditionItem {
  field: string;
  op:
    | "equals"
    | "not_equals"
    | "contains"
    | "not_contains"
    | "gt"
    | "gte"
    | "lt"
    | "lte"
    | "in"
    | "not_in"
    | "is_empty"
    | "is_not_empty";
  value?: unknown;
}

export interface ConditionGroup {
  logic?: "AND" | "OR";
  conditions?: ConditionItem[];
  field?: string;
  op?: ConditionItem["op"];
  value?: unknown;
}

export interface FormCategoryItem {
  id: string;
  slug: string;
  code: string;
  name_en: string;
  name_fa: string;
  description_en?: string | null;
  description_fa?: string | null;
  icon: string;
  color: string;
  department_id?: string | null;
  sort_order: number;
  is_system: boolean;
  is_active: boolean;
}

export interface DepartmentLookup {
  id: string;
  code: string;
  nameEn: string;
  nameFa: string;
}

export interface EmployeeLookup {
  id: string;
  email?: string;
  name?: string;
  fullName?: string;
  fullNameFa?: string;
  department?: string;
  departmentId?: string;
  jobTitle?: string;
  employeeId?: string;
  role?: string;
  status?: string | null;
  accountStatus?: string | null;
  account_status?: string | null;
  employmentStatus?: string | null;
  employment_status?: string | null;
  isActive?: boolean | null;
  is_active?: boolean | null;
  isDeleted?: boolean | null;
  is_deleted?: boolean | null;
}

export interface NumberingRuleDef {
  id: string;
  name_en: string;
  name_fa: string;
  pattern: string;
  prefix: string;
  reset_cycle: "never" | "yearly" | "monthly";
  last_sequence: number;
  padding: number;
  is_default: boolean;
}

export interface FormsUserProfile {
  id: string;
  email: string;
  full_name: string;
  full_name_fa: string;
  role: string;
  department_id?: string | null;
  department_name?: string | null;
  employee_id?: string | null;
  manager_id?: string | null;
  is_super_admin: boolean;
  is_forms_admin: boolean;
  is_archive_manager: boolean;
  form_roles: string[];
}

export interface FormsBootstrapData {
  user: FormsUserProfile;
  categories: FormCategoryItem[];
  departments: DepartmentLookup[];
  employees: EmployeeLookup[];
  numbering_rules: NumberingRuleDef[];
}

export interface SourceFileMeta {
  slot?: number;
  filename: string;
  original_rel?: string;
  rel_path?: string;
  ext: string;
  mime_type: string;
  size: number;
  storage_key: string;
}

export interface FormSummary {
  id: string;
  code: string;
  document_number_pattern?: string | null;
  form_type: string;
  doc_prefix: string;
  title_en: string;
  title_fa: string;
  description_en?: string | null;
  description_fa?: string | null;
  category_id: string;
  category_name_en?: string | null;
  category_name_fa?: string | null;
  category_color?: string;
  department_id?: string | null;
  department_name_en?: string | null;
  department_name_fa?: string | null;
  owner_id?: string | null;
  owner_name?: string | null;
  status: string;
  is_fillable: boolean;
  is_available: boolean;
  requires_approval: boolean;
  expected_minutes?: number | null;
  allow_drafts: boolean;
  allow_attachments: boolean;
  prevent_duplicate_submissions: boolean;
  current_version_id?: string | null;
  published_version_id?: string | null;
  default_template_id?: string | null;
  default_workflow_id?: string | null;
  numbering_rule_id?: string | null;
  source_type: string;
  source_files: SourceFileMeta[];
  latest_revision: string;
  issue_date?: string | null;
  revoked_date?: string | null;
  usage_count: number;
  last_used_at?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
}

export interface FormSectionDef {
  id?: string;
  section_key: string;
  title_en: string;
  title_fa: string;
  description_en?: string | null;
  description_fa?: string | null;
  columns: number;
  collapsible?: boolean;
  default_collapsed?: boolean;
  sort_order: number;
  visibility_rules?: ConditionGroup | null;
}

export interface TableColumnDef {
  key: string;
  label_en: string;
  label_fa: string;
  type: "text" | "number";
}

export interface FormFieldOption {
  value: string;
  label_en: string;
  label_fa: string;
}

export interface FormFieldDef {
  id?: string;
  section_id?: string | null;
  section_key?: string;
  field_key: string;
  field_type: FieldType;
  label_en: string;
  label_fa: string;
  description_en?: string | null;
  description_fa?: string | null;
  placeholder_en?: string | null;
  placeholder_fa?: string | null;
  help_text_en?: string | null;
  help_text_fa?: string | null;
  required: boolean;
  readonly: boolean;
  hidden_by_default?: boolean;
  default_value?: unknown;
  min_value?: number | null;
  max_value?: number | null;
  min_length?: number | null;
  max_length?: number | null;
  validation?: { pattern?: string; message_en?: string; message_fa?: string } | null;
  options?: { items?: FormFieldOption[]; data_source?: string } | null;
  table_columns?: TableColumnDef[] | null;
  calculation_formula?: string | null;
  editable_roles?: string[] | null;
  conditional_visibility?: ConditionGroup | null;
  conditional_required?: ConditionGroup | null;
  width: FieldWidth;
  sort_order: number;
}

export interface FormRuleAction {
  target_field: string;
  action: "show" | "hide" | "require" | "optional" | "enable" | "disable" | "readonly" | "set_value" | "calculate";
  value?: unknown;
  formula?: string;
}

export interface FormRuleDef {
  id?: string;
  rule_name: string;
  rule_type: "visibility" | "required" | "readonly" | "enable" | "calculate" | "approval_route";
  trigger_conditions: ConditionGroup;
  actions: FormRuleAction[];
  priority: number;
  is_active: boolean;
}

export interface FormVersionDetail {
  id: string;
  form_id: string;
  version_number: number;
  revision_label: string;
  status: string;
  is_immutable: boolean;
  title_en: string;
  title_fa: string;
  description_en?: string | null;
  description_fa?: string | null;
  layout_config?: { direction?: "rtl" | "ltr" | "auto"; bilingual?: boolean };
  changelog?: string | null;
  published_at?: string | null;
  published_by?: string | null;
  created_at?: string | null;
  sections: FormSectionDef[];
  fields: FormFieldDef[];
  rules: FormRuleDef[];
}

export interface WorkflowStepDef {
  id?: string;
  step_order: number;
  step_key: string;
  name_en: string;
  name_fa: string;
  approval_mode: "sequential" | "parallel_all" | "parallel_any";
  assignee_type: "department_manager" | "specific_user" | "role" | "form_owner" | "requester_manager";
  assignee_value?: string | null;
  condition?: ConditionGroup | null;
  allow_delegation: boolean;
  escalation_hours?: number | null;
  escalate_to_user_id?: string | null;
  require_comment_on_reject: boolean;
}

export interface ApprovalWorkflowDef {
  id: string;
  form_id?: string | null;
  name_en: string;
  name_fa: string;
  description_en?: string | null;
  description_fa?: string | null;
  allow_self_approval: boolean;
  is_active: boolean;
  steps: WorkflowStepDef[];
}

export interface FormDetail extends FormSummary {
  active_version?: FormVersionDetail | null;
  published_version?: FormVersionDetail | null;
  versions: Array<{
    id: string;
    version_number: number;
    revision_label: string;
    status: string;
    is_immutable: boolean;
    published_at?: string | null;
    created_at?: string | null;
  }>;
  workflow?: ApprovalWorkflowDef | null;
}

export interface SubmissionAttachmentItem {
  id: string;
  field_key?: string | null;
  original_filename: string;
  mime_type: string;
  file_size: number;
  uploaded_by: string;
  uploaded_by_name?: string | null;
  created_at?: string | null;
  download_url: string;
}

export interface ApprovalTaskOnSubmission {
  id: string;
  step_order: number;
  step_name_en: string;
  step_name_fa: string;
  approver_id: string;
  approver_name?: string | null;
  approver_role?: string | null;
  delegated_from_id?: string | null;
  status: string;
  due_at?: string | null;
  acted_at?: string | null;
  comment?: string | null;
  signature_data?: string | null;
}

export interface PersonalSignatureState {
  user_id?: string;
  has_signature: boolean;
  data_url?: string | null;
  updated_at?: string | null;
  pending_request?: boolean;
  requested_at?: string | null;
}

export interface ApprovalHistoryItem {
  id: string;
  step_order?: number | null;
  step_name?: string | null;
  actor_id: string;
  actor_name: string;
  actor_role?: string | null;
  action: string;
  previous_status?: string | null;
  new_status: string;
  comment?: string | null;
  created_at: string;
}

export interface GeneratedDocumentItem {
  id: string;
  revision: number;
  filename: string;
  file_size: number;
  engine: string;
  generated_by: string;
  generated_by_name?: string | null;
  reason?: string | null;
  created_at: string;
  download_url: string;
}

export interface SubmissionSummary {
  id: string;
  submission_number?: string | null;
  form_id: string;
  version_id: string;
  workflow_id?: string | null;
  template_id?: string | null;
  applicant_id: string;
  applicant_name: string;
  applicant_name_fa?: string | null;
  applicant_email?: string | null;
  department_id?: string | null;
  department_name?: string | null;
  status:
    | "draft"
    | "submitted"
    | "under_review"
    | "returned"
    | "approved"
    | "rejected"
    | "cancelled"
    | "archived";
  current_step_order?: number | null;
  title_snapshot_en: string;
  title_snapshot_fa: string;
  form_code_snapshot: string;
  submitted_at?: string | null;
  completed_at?: string | null;
  archived_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubmissionDetail extends SubmissionSummary {
  data: Record<string, unknown>;
  computed: Record<string, unknown>;
  archive_metadata?: Record<string, unknown> | null;
  attachments: SubmissionAttachmentItem[];
  approval_tasks: ApprovalTaskOnSubmission[];
  approval_history: ApprovalHistoryItem[];
  generated_documents: GeneratedDocumentItem[];
  form_version?: FormVersionDetail | null;
}

export interface ApprovalInboxItem {
  task_id: string;
  submission_id: string;
  submission_number?: string | null;
  form_id: string;
  form_code: string;
  title_en: string;
  title_fa: string;
  applicant_id: string;
  applicant_name: string;
  department_name?: string | null;
  submission_status: string;
  step_order: number;
  step_name_en: string;
  step_name_fa: string;
  approver_id: string;
  approver_name?: string | null;
  status: string;
  due_at?: string | null;
  acted_at?: string | null;
  comment?: string | null;
  created_at: string;
}

export interface DocumentTemplateVersionDef {
  id: string;
  version_number: number;
  status: string;
  paper_size: "A4" | "A5" | "Letter";
  orientation: "portrait" | "landscape";
  margins: { top: number; right: number; bottom: number; left: number };
  font_family: string;
  font_size_pt: number;
  direction: "auto" | "rtl" | "ltr";
  header_config: Record<string, unknown>;
  footer_config: Record<string, unknown>;
  layout_blocks: Array<Record<string, unknown>>;
  field_mapping: Record<string, string>;
  flatten_acroform: boolean;
  published_at?: string | null;
}

export interface DocumentTemplateDef {
  id: string;
  form_id?: string | null;
  code: string;
  name_en: string;
  name_fa: string;
  template_type: "html_pdf" | "fillable_pdf";
  active_version_id?: string | null;
  source_pdf_filename?: string | null;
  acroform_fields: Array<{ pdf_field_name: string; field_type: string; default_value?: string; alt_name?: string }>;
  updated_at?: string | null;
  versions: DocumentTemplateVersionDef[];
}

export interface FormsDashboardData {
  stats: {
    total_forms: number;
    published_forms: number;
    draft_forms: number;
    fillable_forms: number;
    request_forms: number;
    my_drafts: number;
    pending_submissions: number;
    awaiting_approval: number;
    completed_submissions: number;
  };
  recently_used_forms: FormSummary[];
  recently_updated_forms: FormSummary[];
  my_pending_tasks: Array<{
    task_id: string;
    submission_id: string;
    submission_number?: string | null;
    form_code?: string | null;
    title_en: string;
    title_fa: string;
    applicant_name?: string | null;
    step_name_en: string;
    step_name_fa: string;
    due_at?: string | null;
    created_at: string;
  }>;
}
