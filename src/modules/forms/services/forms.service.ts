// src/modules/forms/services/forms.service.ts
import { getAuthToken } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import type {
  ApprovalInboxItem,
  ApprovalWorkflowDef,
  DocumentTemplateDef,
  FormCategoryItem,
  FormDetail,
  FormsBootstrapData,
  FormsDashboardData,
  FormSummary,
  NumberingRuleDef,
  PersonalSignatureState,
  SubmissionAttachmentItem,
  SubmissionDetail,
  SubmissionSummary,
} from "../types/forms.types";

function getHeaders(isJson = true): HeadersInit {
  const headers: Record<string, string> = {};
  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (isJson) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
}

async function apiJson<T>(url: string, init?: RequestInit, timeoutMs = 25000): Promise<T> {
  const effectiveTimeout =
    init?.body instanceof FormData ? Math.max(timeoutMs, 60000) : timeoutMs;
  const res = await fetchWithTimeout(url, {
    ...init,
    headers: {
      ...getHeaders(!(init?.body instanceof FormData)),
      ...(init?.headers || {}),
    },
    cache: "no-store",
  }, effectiveTimeout);

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === "string") msg = errBody.detail;
      else if (errBody?.detail?.message) msg = errBody.detail.message;
      else if (errBody?.message) msg = errBody.message;
    } catch {}
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const FormsService = {
  getBootstrap: () => apiJson<FormsBootstrapData>("/api/forms/meta/bootstrap"),

  getDashboard: () => apiJson<FormsDashboardData>("/api/forms/dashboard"),

  listForms: (params: {
    q?: string;
    category_id?: string;
    department_id?: string;
    status?: string;
    form_type?: string;
    doc_prefix?: string;
    fillable_only?: boolean;
    sort?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== null) {
        qs.set(k, String(v));
      }
    });
    return apiJson<{ items: FormSummary[]; total: number; page: number; limit: number; highlight_terms?: string[] }>(
      `/api/forms?${qs.toString()}`
    );
  },

  getFormDetail: (formId: string, versionId?: string) => {
    const qs = versionId ? `?version_id=${encodeURIComponent(versionId)}` : "";
    return apiJson<FormDetail>(`/api/forms/${encodeURIComponent(formId)}${qs}`);
  },

  createForm: (payload: Record<string, unknown>) =>
    apiJson<FormDetail>("/api/forms", { method: "POST", body: JSON.stringify(payload) }),

  updateFormDraft: (formId: string, payload: Record<string, unknown>) =>
    apiJson<FormDetail>(`/api/forms/${encodeURIComponent(formId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  publishForm: (formId: string, payload: { revision_label?: string; changelog?: string } = {}) =>
    apiJson<FormDetail>(`/api/forms/${encodeURIComponent(formId)}/publish`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  cloneForm: (formId: string, newCode?: string) => {
    const qs = newCode ? `?new_code=${encodeURIComponent(newCode)}` : "";
    return apiJson<FormDetail>(`/api/forms/${encodeURIComponent(formId)}/clone${qs}`, { method: "POST" });
  },

  deleteForm: (formId: string) =>
    apiJson<{ success: boolean }>(`/api/forms/${encodeURIComponent(formId)}`, { method: "DELETE" }),

  exportFormJson: (formId: string) =>
    apiJson<Record<string, unknown>>(`/api/forms/${encodeURIComponent(formId)}/export-json`),

  importFormJson: (payload: Record<string, unknown>) =>
    apiJson<FormDetail>("/api/forms/import-json", { method: "POST", body: JSON.stringify(payload) }),

  listSubmissions: (params: {
    scope: "mine" | "all" | "archive";
    search?: string;
    form_id?: string;
    department_id?: string;
    status?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== null) qs.set(k, String(v));
    });
    return apiJson<{ items: SubmissionSummary[]; total: number; page: number; limit: number }>(
      `/api/forms/submissions?${qs.toString()}`
    );
  },

  getSubmissionDetail: (submissionId: string) =>
    apiJson<SubmissionDetail>(`/api/forms/submissions/${encodeURIComponent(submissionId)}`),

  createSubmission: (payload: { form_id: string; data: Record<string, unknown>; submit: boolean }) =>
    apiJson<SubmissionDetail>("/api/forms/submissions", { method: "POST", body: JSON.stringify(payload) }),

  updateSubmission: (submissionId: string, payload: { data: Record<string, unknown>; submit: boolean }) =>
    apiJson<SubmissionDetail>(`/api/forms/submissions/${encodeURIComponent(submissionId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  cancelSubmission: (submissionId: string) =>
    apiJson<{ success: boolean }>(`/api/forms/submissions/${encodeURIComponent(submissionId)}/cancel`, {
      method: "POST",
    }),

  archiveSubmission: (submissionId: string, metadata?: Record<string, unknown>) =>
    apiJson<{ success: boolean }>(`/api/forms/submissions/${encodeURIComponent(submissionId)}/archive`, {
      method: "POST",
      body: JSON.stringify(metadata || {}),
    }),

  uploadAttachment: async (submissionId: string, file: File, fieldKey?: string, imagesOnly = false) => {
    const fd = new FormData();
    fd.append("file", file);
    if (fieldKey) fd.append("field_key", fieldKey);
    fd.append("images_only", String(imagesOnly));
    return apiJson<SubmissionAttachmentItem>(
      `/api/forms/submissions/${encodeURIComponent(submissionId)}/attachments`,
      { method: "POST", body: fd }
    );
  },

  listApprovals: (includeHistory = false) =>
    apiJson<ApprovalInboxItem[]>(`/api/forms/approvals/pending?include_history=${includeHistory}`),

  decideApproval: (
    taskId: string,
    decision: "approve" | "reject" | "return" | "delegate",
    payload: { comment?: string; delegate_to_user_id?: string; signature_data_url?: string }
  ) =>
    apiJson<SubmissionDetail>(`/api/forms/approvals/${encodeURIComponent(taskId)}/${decision}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMySignature: () => apiJson<PersonalSignatureState>("/api/forms/signatures/me"),

  requestMySignature: (note?: string) =>
    apiJson<{ success: boolean; pending_request: boolean; requested_at?: string }>("/api/forms/signatures/request", {
      method: "POST",
      body: JSON.stringify({ note: note || "" }),
    }),

  getUserSignatureAdmin: (userId: string) =>
    apiJson<PersonalSignatureState>(`/api/forms/signatures/users/${encodeURIComponent(userId)}`),

  uploadUserSignatureAdmin: (userId: string, data_url: string) =>
    apiJson<PersonalSignatureState>(`/api/forms/signatures/users/${encodeURIComponent(userId)}`, {
      method: "PUT",
      body: JSON.stringify({ data_url }),
    }),

  deleteUserSignatureAdmin: (userId: string) =>
    apiJson<PersonalSignatureState>(`/api/forms/signatures/users/${encodeURIComponent(userId)}`, {
      method: "DELETE",
    }),

  saveMySignature: (data_url: string) =>
    apiJson<PersonalSignatureState>("/api/forms/signatures/me", {
      method: "PUT",
      body: JSON.stringify({ data_url }),
    }),

  deleteMySignature: () =>
    apiJson<PersonalSignatureState>("/api/forms/signatures/me", {
      method: "DELETE",
    }),

  listWorkflows: (formId?: string) => {
    const qs = formId ? `?form_id=${encodeURIComponent(formId)}` : "";
    return apiJson<ApprovalWorkflowDef[]>(`/api/forms/workflows/list${qs}`);
  },

  createWorkflow: (payload: Record<string, unknown>) =>
    apiJson<ApprovalWorkflowDef>("/api/forms/workflows", { method: "POST", body: JSON.stringify(payload) }),

  updateWorkflow: (wfId: string, payload: Record<string, unknown>) =>
    apiJson<ApprovalWorkflowDef>(`/api/forms/workflows/${encodeURIComponent(wfId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  listTemplates: (formId?: string) => {
    const qs = formId ? `?form_id=${encodeURIComponent(formId)}` : "";
    return apiJson<DocumentTemplateDef[]>(`/api/forms/templates/list${qs}`);
  },

  saveTemplate: (payload: Record<string, unknown>) =>
    apiJson<DocumentTemplateDef>("/api/forms/templates", { method: "POST", body: JSON.stringify(payload) }),

  uploadAcroformTemplate: async (payload: {
    file: File;
    code: string;
    name_en: string;
    name_fa: string;
    form_id?: string;
  }) => {
    const fd = new FormData();
    fd.append("file", payload.file);
    fd.append("code", payload.code);
    fd.append("name_en", payload.name_en);
    fd.append("name_fa", payload.name_fa);
    if (payload.form_id) fd.append("form_id", payload.form_id);
    return apiJson<DocumentTemplateDef>("/api/forms/templates/upload-acroform", {
      method: "POST",
      body: fd,
    });
  },

  generatePdf: (
    submissionId: string,
    payload: { template_id?: string; locale?: string; paper_size?: string; orientation?: string; reason?: string }
  ) =>
    apiJson<{ id: string; revision: number; filename: string; download_url: string }>(
      `/api/forms/submissions/${encodeURIComponent(submissionId)}/generate-pdf`,
      { method: "POST", body: JSON.stringify(payload) },
      90000
    ),

  downloadAuthorizedFile: async (url: string, filename: string) => {
    const res = await fetch(url, { headers: getHeaders(false) });
    if (!res.ok) throw new Error(`Download failed (${res.status})`);
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objUrl);
  },

  openAuthorizedInline: async (url: string) => {
    const res = await fetch(url, { headers: getHeaders(false) });
    if (!res.ok) throw new Error(`Preview failed (${res.status})`);
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    window.open(objUrl, "_blank", "noopener,noreferrer");
  },

  syncCategoriesFromDepartments: () =>
    apiJson<{ success: boolean; created: number; updated: number; total: number; categories: FormCategoryItem[] }>(
      "/api/forms/categories/sync-departments",
      { method: "POST" }
    ),

  createNumberingRule: (payload: Partial<NumberingRuleDef>) =>
    apiJson<NumberingRuleDef>("/api/forms/numbering-rules", { method: "POST", body: JSON.stringify(payload) }),

  updateNumberingRule: (ruleId: string, payload: Partial<NumberingRuleDef>) =>
    apiJson<NumberingRuleDef>(`/api/forms/numbering-rules/${encodeURIComponent(ruleId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  setDefaultNumberingRule: (ruleId: string) =>
    apiJson<{ success: boolean; id: string }>(
      `/api/forms/numbering-rules/${encodeURIComponent(ruleId)}/set-default`,
      { method: "POST" }
    ),

  deleteNumberingRule: (ruleId: string) =>
    apiJson<{ success: boolean }>(`/api/forms/numbering-rules/${encodeURIComponent(ruleId)}`, {
      method: "DELETE",
    }),

  runIsoSync: (forceRefresh = false) =>
    apiJson<{ success: boolean; imported: number; updated: number; total_forms: number }>(
      `/api/forms/import-iso?force_refresh=${forceRefresh}`,
      { method: "POST" },
      120000
    ),
};
