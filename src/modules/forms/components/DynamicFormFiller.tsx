"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Clock, DownloadSimple as Download, Eraser, ArrowSquareOut as ExternalLink, FileArrowDown as FileDown, FileText, Image as ImageIcon, SpinnerGap as Loader2, Paperclip, Plus, Printer, FloppyDisk as Save, PaperPlaneRight as Send, ShieldCheck, Trash as Trash2, UploadSimple as Upload, X } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { filterActivePersonnel } from "@/lib/active-personnel";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { getAuthToken } from "@/lib/auth/token-storage";
import { DynamicPdfjsViewer } from "@/lib/pdf/DynamicPdfjsViewer";
import { downloadPdfBlob, printPdfBlob } from "@/lib/pdf/PdfjsViewer";
import { getStatusBadgeClass, useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type {
  FormDetail,
  FormFieldDef,
  FormSectionDef,
  SubmissionAttachmentItem,
  SubmissionDetail,
} from "../types/forms.types";
import { buildFormPdfBlob, type PdfViewMode } from "../utils/pdf-generator-engine";
import { evaluateFormState } from "../utils/rule-evaluator";
import { PrintableFormDocument } from "./PrintableFormDocument";
import { SignatureFieldControl } from "./SignaturePadModal";

interface DynamicFormFillerProps {
  formId?: string | null;
  submissionId?: string | null;
  onBack?: () => void;
  onSubmissionChanged?: (submission: SubmissionDetail) => void;
}

function parseIsoDateToLocalNoon(val: unknown): Date | undefined {
  if (!val) return undefined;
  const raw = String(val).slice(0, 10);
  const parts = raw.split("-");
  if (parts.length !== 3) return undefined;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d, 12, 0, 0);
}

function formatDateToIsoYmd(date?: Date): string {
  if (!date) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function AuthorizedImageThumb({ url, alt }: { url: string; alt: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objUrl = "";
    const token = getAuthToken();
    fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (blob && active) {
          objUrl = URL.createObjectURL(blob);
          setSrc(objUrl);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [url]);

  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      className="h-14 w-14 rounded-md object-cover border border-border shrink-0"
    />
  );
}

function SignaturePad({
  value,
  disabled,
  hintText,
  typedPlaceholder,
  clearLabel,
  onChange,
}: {
  value: string;
  disabled: boolean;
  hintText: string;
  typedPlaceholder: string;
  clearLabel: string;
  onChange: (nextVal: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const isImageData = typeof value === "string" && value.startsWith("data:image/");

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y } = getCoords(e);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) {
      onChange(canvas.toDataURL("image/png"));
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    onChange("");
  };

  return (
    <div className="space-y-2">
      <div className="relative rounded-lg border border-input bg-white overflow-hidden">
        {isImageData && disabled ? (
          <img src={value} alt="Signature" className="h-28 w-full object-contain p-2" />
        ) : (
          <canvas
            ref={canvasRef}
            width={520}
            height={110}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full h-28 touch-none cursor-crosshair block bg-white"
          />
        )}
        {isImageData && !disabled && (
          <div className="border-t border-border/60 bg-muted/30 px-2.5 py-1 flex items-center justify-between text-xs">
            <img src={value} alt="Captured signature" className="h-7 object-contain bg-white rounded border px-1" />
            <Button type="button" variant="ghost" size="xs" onClick={handleClear}>
              <Eraser className="size-3.5" />
              {clearLabel}
            </Button>
          </div>
        )}
      </div>
      {!disabled && (
        <div className="flex items-center gap-2">
          <Input
            value={isImageData ? "" : value || ""}
            placeholder={typedPlaceholder}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1"
          />
          <Button type="button" variant="outline" size="sm" onClick={handleClear}>
            <Eraser className="size-3.5" />
            {clearLabel}
          </Button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">{hintText}</p>
    </div>
  );
}

export function DynamicFormFiller({
  formId,
  submissionId,
  onBack,
  onSubmissionChanged,
}: DynamicFormFillerProps) {
  const t = useTranslations("Forms");
  const { isFa, bootstrap, localized, formatDateTime } = useFormsContext();

  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormDetail | null>(null);
  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  const [rawValues, setRawValues] = useState<Record<string, unknown>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pendingUploads, setPendingUploads] = useState<
    Array<{ id: string; fieldKey: string; file: File; imagesOnly: boolean }>
  >([]);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // Print & PDF options
  const [previewOpen, setPreviewOpen] = useState(false);
  const [paperSize, setPaperSize] = useState<"A4" | "A5" | "Letter">("A4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [docLocale, setDocLocale] = useState<"fa" | "en">(isFa ? "fa" : "en");
  const [pdfViewMode, setPdfViewMode] = useState<PdfViewMode>("tabular");
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [mobileWorkspaceTab, setMobileWorkspaceTab] = useState<"form" | "preview">("form");
  const [livePdfBlob, setLivePdfBlob] = useState<Blob | null>(null);
  const [livePdfMs, setLivePdfMs] = useState<number | null>(null);
  const [livePdfLoading, setLivePdfLoading] = useState(false);
  const [livePdfError, setLivePdfError] = useState<string | null>(null);
  const livePreviewReqRef = useRef(0);
  const printRef = useRef<HTMLDivElement>(null);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setFieldErrors({});
      try {
        if (submissionId) {
          const sub = await FormsService.getSubmissionDetail(submissionId);
          const f = await FormsService.getFormDetail(sub.form_id, sub.version_id);
          if (!active) return;
          setSubmission(sub);
          setForm(f);
          if ((f.code || "").toUpperCase() === "ESP-ADM-LTR") {
            setPdfViewMode("letter");
          }
          setRawValues({ ...(sub.data || {}) });
        } else if (formId) {
          const f = await FormsService.getFormDetail(formId);
          if (!active) return;
          setSubmission(null);
          setForm(f);
          if ((f.code || "").toUpperCase() === "ESP-ADM-LTR") {
            setPdfViewMode("letter");
          }
          const version = f.published_version || f.active_version;
          const defaults: Record<string, unknown> = {};
          for (const field of version?.fields || []) {
            if (field.default_value !== undefined && field.default_value !== null && field.default_value !== "") {
              defaults[field.field_key] = field.default_value;
            }
          }
          setRawValues(defaults);
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load form");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [formId, submissionId]);

  const version = useMemo(() => {
    if (submission?.form_version) return submission.form_version;
    return form?.published_version || form?.active_version || null;
  }, [form, submission]);

  // Auto-preselect Applicant, Department, Current Date, Personnel Code, and Direct Manager on new forms
  useEffect(() => {
    if (submissionId || !version?.fields || !bootstrap?.user) return;
    const u = bootstrap.user;
    const todayIso = new Date().toISOString().slice(0, 10);
    setRawValues((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const fld of version.fields || []) {
        const cur = next[fld.field_key];
        const isEmpty = cur === undefined || cur === null || cur === "";
        if (!isEmpty) continue;

        if (
          (fld.field_key === "applicant_employee" || fld.field_key === "applicant") &&
          u.id
        ) {
          next[fld.field_key] = u.id;
          changed = true;
        } else if (
          (fld.field_key === "applicant_department" || fld.field_key === "department") &&
          u.department_id
        ) {
          next[fld.field_key] = u.department_id;
          changed = true;
        } else if (fld.field_key === "personnel_code" && u.employee_id) {
          next[fld.field_key] = u.employee_id;
          changed = true;
        } else if (
          fld.field_type === "date" &&
          (fld.field_key === "request_date" ||
            fld.field_key === "doc_date" ||
            fld.field_key === "req_date" ||
            fld.field_key === "submission_date")
        ) {
          next[fld.field_key] = todayIso;
          changed = true;
        } else if (
          (fld.field_key === "recipient_manager" ||
            fld.field_key === "direct_manager" ||
            fld.field_key === "unit_supervisor" ||
            fld.field_key === "manager") &&
          u.manager_id
        ) {
          next[fld.field_key] = u.manager_id;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [submissionId, version, bootstrap?.user]);

  const evaluated = useMemo(() => {
    const fields = version?.fields || [];
    const rules = version?.rules || [];
    return evaluateFormState(fields, rules, rawValues, {
      role: bootstrap?.user?.role,
      department_id: bootstrap?.user?.department_id,
    });
  }, [version, rawValues, bootstrap?.user]);

  const isReadOnlyMode = useMemo(() => {
    if (!submission) return false;
    return !["draft", "returned"].includes(submission.status);
  }, [submission]);

  const updateValue = useCallback((fieldKey: string, nextValue: unknown) => {
    setRawValues((prev) => ({ ...prev, [fieldKey]: nextValue }));
    setFieldErrors((prev) => {
      if (!prev[fieldKey]) return prev;
      const copy = { ...prev };
      delete copy[fieldKey];
      return copy;
    });
  }, []);

  const employeeOptions = useMemo<ComboboxOption[]>(() => {
    const defaultDept = isFa ? "سایر بخش‌ها" : "Other Departments";
    return filterActivePersonnel(bootstrap?.employees || [])
      .sort((a, b) => (a.department || defaultDept).localeCompare(b.department || defaultDept, isFa ? "fa" : "en"))
      .map((emp) => {
        const displayName = isFa
          ? emp.fullNameFa || emp.fullName || emp.name || emp.email || emp.id
          : emp.fullName || emp.name || emp.email || emp.id;
        return {
          value: emp.id,
          label: displayName,
          group: (emp.department || "").trim() || defaultDept,
          subLabel: emp.department || emp.employeeId || emp.email || undefined,
          searchTerms: [emp.fullNameFa || "", emp.fullName || "", emp.name || "", emp.email || "", emp.department || "", emp.employeeId || ""],
        };
      });
  }, [bootstrap?.employees, isFa]);

  const departmentOptions = useMemo<ComboboxOption[]>(() => {
    return (bootstrap?.departments || []).map((d) => ({
      value: d.id,
      label: isFa ? d.nameFa : d.nameEn,
      badge: d.code,
    }));
  }, [bootstrap?.departments, isFa]);

  const validateBeforeSubmit = useCallback((): boolean => {
    const fields = version?.fields || [];
    const errs: Record<string, string> = {};

    for (const f of fields) {
      if (["section_header", "divider", "description", "calculated", "readonly"].includes(f.field_key)) continue;
      if (["section_header", "divider", "description", "calculated", "readonly"].includes(f.field_type)) continue;
      if (evaluated.visibility[f.field_key] === false) continue;

      const val = evaluated.data[f.field_key];
      const isReq = Boolean(evaluated.required[f.field_key]);
      const empty =
        val === undefined ||
        val === null ||
        val === "" ||
        (Array.isArray(val) && val.length === 0);

      if (f.field_type === "file_upload" || f.field_type === "image_upload") {
        const existingCount = (submission?.attachments || []).filter((a) => a.field_key === f.field_key).length;
        const queuedCount = pendingUploads.filter((q) => q.fieldKey === f.field_key).length;
        if (isReq && existingCount + queuedCount === 0) {
          errs[f.field_key] = isFa ? "بارگذاری فایل الزامی است" : "File upload is required";
        }
        continue;
      }

      if (isReq && empty) {
        errs[f.field_key] = isFa ? "تکمیل این فیلد الزامی است" : "This field is required";
        continue;
      }
      if (empty) continue;

      if (f.field_type === "email") {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(String(val))) {
          errs[f.field_key] = isFa ? "ایمیل معتبر نیست" : "Invalid email format";
        }
      }
      if (["number", "decimal", "currency"].includes(f.field_type)) {
        const num = Number(val);
        if (Number.isNaN(num)) {
          errs[f.field_key] = isFa ? "عدد معتبر وارد کنید" : "Enter a valid number";
        } else {
          if (f.min_value !== undefined && f.min_value !== null && num < f.min_value) {
            errs[f.field_key] = isFa ? `حداقل مقدار ${f.min_value} است` : `Minimum value is ${f.min_value}`;
          }
          if (f.max_value !== undefined && f.max_value !== null && num > f.max_value) {
            errs[f.field_key] = isFa ? `حداکثر مقدار ${f.max_value} است` : `Maximum value is ${f.max_value}`;
          }
        }
      }
      if (typeof val === "string") {
        if (f.min_length && val.length < f.min_length) {
          errs[f.field_key] = isFa ? `حداقل ${f.min_length} کاراکتر` : `Min ${f.min_length} characters`;
        }
        if (f.max_length && val.length > f.max_length) {
          errs[f.field_key] = isFa ? `حداکثر ${f.max_length} کاراکتر` : `Max ${f.max_length} characters`;
        }
        if (f.validation?.pattern) {
          try {
            const re = new RegExp(f.validation.pattern);
            if (!re.test(val)) {
              errs[f.field_key] =
                (isFa ? f.validation.message_fa : f.validation.message_en) ||
                (isFa ? "فرمت مقدار صحیح نیست" : "Invalid format");
            }
          } catch {}
        }
      }
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }, [version, evaluated, isFa, pendingUploads, submission?.attachments]);

  const flushPendingUploads = useCallback(
    async (subId: string) => {
      if (pendingUploads.length === 0) return null;
      for (const item of pendingUploads) {
        await FormsService.uploadAttachment(subId, item.file, item.fieldKey, item.imagesOnly);
      }
      setPendingUploads([]);
      return FormsService.getSubmissionDetail(subId);
    },
    [pendingUploads]
  );

  const persistSubmission = useCallback(
    async (submitNow: boolean): Promise<SubmissionDetail | null> => {
      if (!form) return null;
      if (submitNow && !validateBeforeSubmit()) {
        toast.error(t("filler.validationFailed"));
        return null;
      }

      if (submitNow) setSubmitting(true);
      else setSaving(true);

      try {
        let saved: SubmissionDetail;
        if (submission?.id) {
          saved = await FormsService.updateSubmission(submission.id, {
            data: evaluated.data,
            submit: submitNow,
          });
        } else {
          saved = await FormsService.createSubmission({
            form_id: form.id,
            data: evaluated.data,
            submit: submitNow,
          });
        }

        if (pendingUploads.length > 0) {
          const updatedAfterUpload = await flushPendingUploads(saved.id);
          if (updatedAfterUpload) saved = updatedAfterUpload;
        }

        setSubmission(saved);
        onSubmissionChanged?.(saved);

        if (submitNow) {
          toast.success(
            t("filler.submittedSuccess", {
              number: saved.submission_number || saved.id.slice(0, 8),
            })
          );
        } else {
          toast.success(t("filler.savedDraftSuccess"));
        }
        return saved;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Operation failed");
        return null;
      } finally {
        setSaving(false);
        setSubmitting(false);
      }
    },
    [form, submission?.id, evaluated.data, validateBeforeSubmit, pendingUploads.length, flushPendingUploads, onSubmissionChanged, t]
  );

  const handleUploadNow = useCallback(
    async (field: FormFieldDef, file: File) => {
      const imagesOnly = field.field_type === "image_upload";
      if (submission?.id && !isReadOnlyMode) {
        try {
          await FormsService.uploadAttachment(submission.id, file, field.field_key, imagesOnly);
          const refreshed = await FormsService.getSubmissionDetail(submission.id);
          setSubmission(refreshed);
          onSubmissionChanged?.(refreshed);
          toast.success(isFa ? "فایل پیوست شد" : "Attachment uploaded");
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Upload failed");
        }
      } else {
        setPendingUploads((prev) => [
          ...prev,
          { id: `${Date.now()}-${Math.random()}`, fieldKey: field.field_key, file, imagesOnly },
        ]);
      }
    },
    [submission?.id, isReadOnlyMode, onSubmissionChanged, isFa]
  );

  const triggerPrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${form?.code || "ESP-FORM"}-${submission?.submission_number || "DRAFT"}`,
  });

  // Live debounced PDF preview (350ms, latest-request-wins)
  const regenerateLivePreview = useCallback(async () => {
    if (!form) return;
    const reqId = ++livePreviewReqRef.current;
    setLivePdfLoading(true);
    setLivePdfError(null);
    try {
      const built = await buildFormPdfBlob({
        brandName: "ESP CORE",
        form,
        submission,
        values: evaluated.data,
        visibility: evaluated.visibility,
        docLocale,
        paperSize,
        orientation,
        viewMode: pdfViewMode,
        employees: bootstrap?.employees || [],
        departments: bootstrap?.departments || [],
      });
      if (reqId !== livePreviewReqRef.current) return; // Discard stale result
      setLivePdfBlob(built.blob);
      setLivePdfMs(built.durationMs);
    } catch (err) {
      if (reqId !== livePreviewReqRef.current) return;
      setLivePdfError(err instanceof Error ? err.message : "Failed to generate PDF preview");
    } finally {
      if (reqId === livePreviewReqRef.current) {
        setLivePdfLoading(false);
      }
    }
  }, [
    form,
    submission,
    evaluated.data,
    evaluated.visibility,
    docLocale,
    paperSize,
    orientation,
    pdfViewMode,
    bootstrap?.employees,
    bootstrap?.departments,
  ]);

  useEffect(() => {
    if (!form || (!showLivePreview && !previewOpen)) return;
    const timer = window.setTimeout(() => {
      void regenerateLivePreview();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [form, showLivePreview, previewOpen, regenerateLivePreview]);

  useEffect(() => {
    return () => {
      livePreviewReqRef.current += 1;
    };
  }, []);

  const handleGeneratePdf = useCallback(async () => {
    if (!form) return;
    setGeneratingPdf(true);
    try {
      let targetSubmission = submission;
      if (!targetSubmission?.id) {
        targetSubmission = await persistSubmission(false);
      }
      if (!targetSubmission?.id) return;

      const res = await FormsService.generatePdf(targetSubmission.id, {
        template_id: form.default_template_id || undefined,
        locale: docLocale,
        paper_size: paperSize,
        orientation,
        reason: "User generated PDF from form filler",
      });
      await FormsService.downloadAuthorizedFile(res.download_url, res.filename);
      const refreshed = await FormsService.getSubmissionDetail(targetSubmission.id);
      setSubmission(refreshed);
      onSubmissionChanged?.(refreshed);
      toast.success(isFa ? "فایل PDF با موفقیت تولید و دانلود شد" : "PDF generated and downloaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "PDF generation failed");
    } finally {
      setGeneratingPdf(false);
    }
  }, [form, submission, persistSubmission, docLocale, paperSize, orientation, onSubmissionChanged, isFa]);

  const renderFieldInput = (field: FormFieldDef) => {
    const val = evaluated.data[field.field_key];
    const disabled = isReadOnlyMode || Boolean(evaluated.readonly[field.field_key]);
    const isReq = Boolean(evaluated.required[field.field_key]);
    const label = localized(field.label_en, field.label_fa) || field.field_key;
    const placeholder = localized(field.placeholder_en, field.placeholder_fa);
    const helpText = localized(field.help_text_en, field.help_text_fa);
    const errorMsg = fieldErrors[field.field_key];

    if (field.field_type === "divider") {
      return <Separator className="my-2" />;
    }
    if (field.field_type === "section_header") {
      return (
        <div className="pt-2 pb-1 border-b border-border flex items-center justify-between">
          <h4 className="text-sm font-semibold text-foreground">{label}</h4>
        </div>
      );
    }
    if (field.field_type === "description") {
      return (
        <div className="rounded-lg border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-xs text-foreground/85 leading-relaxed">
          {localized(field.description_en || field.label_en, field.description_fa || field.label_fa)}
        </div>
      );
    }

    const fieldLabel = (
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <Label htmlFor={`field-${field.field_key}`} className="text-xs font-medium text-foreground">
          <span>{label}</span>
          {isReq && <span className="text-destructive">*</span>}
        </Label>
        {field.field_type === "calculated" && (
          <Badge variant="secondary" className="text-[10px]">
            {isFa ? "محاسبه خودکار" : "Auto"}
          </Badge>
        )}
      </div>
    );

    const wrapField = (control: React.ReactNode) => (
      <div>
        {fieldLabel}
        {control}
        {helpText && <p className="mt-1 text-[11px] text-muted-foreground">{helpText}</p>}
        {errorMsg && <p className="mt-1 text-[11px] font-medium text-destructive">{errorMsg}</p>}
      </div>
    );

    switch (field.field_type) {
      case "long_text":
        return wrapField(
          <Textarea
            id={`field-${field.field_key}`}
            value={val === undefined || val === null ? "" : String(val)}
            disabled={disabled}
            placeholder={placeholder}
            rows={3}
            onChange={(e) => updateValue(field.field_key, e.target.value)}
            aria-invalid={Boolean(errorMsg)}
          />
        );

      case "number":
      case "decimal":
      case "currency":
        return wrapField(
          <div className="relative flex items-center gap-2">
            <Input
              id={`field-${field.field_key}`}
              type="number"
              step={field.field_type === "number" ? "1" : "0.01"}
              min={field.min_value ?? undefined}
              max={field.max_value ?? undefined}
              value={val === undefined || val === null ? "" : String(val)}
              disabled={disabled}
              placeholder={placeholder}
              onChange={(e) => updateValue(field.field_key, e.target.value === "" ? "" : Number(e.target.value))}
              aria-invalid={Boolean(errorMsg)}
              dir="ltr"
            />
            {field.field_type === "currency" && (
              <Badge variant="outline" className="shrink-0 h-10 px-2.5">
                {isFa ? "ریال / تومان" : "IRR"}
              </Badge>
            )}
          </div>
        );

      case "calculated":
        return wrapField(
          <Input
            id={`field-${field.field_key}`}
            readOnly
            disabled
            value={
              val === undefined || val === null || val === ""
                ? "0"
                : new Intl.NumberFormat(isFa ? "fa-IR" : "en-US").format(Number(val) || 0)
            }
            dir="ltr"
          />
        );

      case "readonly":
        return wrapField(
          <Input
            id={`field-${field.field_key}`}
            readOnly
            disabled
            value={String(val ?? field.default_value ?? "")}
          />
        );

      case "date":
        return wrapField(
          <DatePicker
            value={parseIsoDateToLocalNoon(val)}
            disabled={disabled}
            isJalali={isFa}
            size="lg"
            className="w-full"
            placeholder={placeholder || (isFa ? "انتخاب تاریخ" : "Select date")}
            onChange={(d) => updateValue(field.field_key, formatDateToIsoYmd(d))}
          />
        );

      case "time":
        return wrapField(
          <Input
            id={`field-${field.field_key}`}
            type="time"
            disabled={disabled}
            value={val ? String(val) : ""}
            onChange={(e) => updateValue(field.field_key, e.target.value)}
            dir="ltr"
          />
        );

      case "datetime": {
        const strVal = val ? String(val) : "";
        const [datePart, timePart] = strVal.split("T");
        return wrapField(
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <DatePicker
              value={parseIsoDateToLocalNoon(datePart)}
              disabled={disabled}
              isJalali={isFa}
              size="lg"
              className="w-full"
              placeholder={isFa ? "انتخاب تاریخ" : "Select date"}
              onChange={(d) => {
                const ymd = formatDateToIsoYmd(d);
                updateValue(field.field_key, ymd ? `${ymd}T${timePart || "09:00"}` : "");
              }}
            />
            <Input
              type="time"
              disabled={disabled}
              value={timePart || ""}
              onChange={(e) => {
                const ymd = datePart || formatDateToIsoYmd(new Date());
                updateValue(field.field_key, `${ymd}T${e.target.value}`);
              }}
              dir="ltr"
            />
          </div>
        );
      }

      case "single_select": {
        const opts: ComboboxOption[] = (field.options?.items || []).map((opt) => ({
          value: opt.value,
          label: localized(opt.label_en, opt.label_fa),
        }));
        return wrapField(
          <Combobox
            options={opts}
            value={val ? String(val) : ""}
            disabled={disabled}
            fullWidth
            allowClear={!isReq}
            dir={isFa ? "rtl" : "ltr"}
            placeholder={placeholder || t("filler.selectPlaceholder")}
            onChange={(v) => updateValue(field.field_key, v)}
          />
        );
      }

      case "multi_select": {
        const selectedArr = Array.isArray(val) ? val.map(String) : [];
        const items = field.options?.items || [];
        const opts: ComboboxOption[] = items.map((opt) => ({
          value: opt.value,
          label: `${selectedArr.includes(opt.value) ? "✓ " : ""}${localized(opt.label_en, opt.label_fa)}`,
        }));
        return wrapField(
          <div className="space-y-2">
            {!disabled && (
              <Combobox
                options={opts}
                value=""
                fullWidth
                dir={isFa ? "rtl" : "ltr"}
                placeholder={placeholder || t("filler.selectPlaceholder")}
                onChange={(picked) => {
                  if (!picked) return;
                  const exists = selectedArr.includes(picked);
                  const next = exists
                    ? selectedArr.filter((x) => x !== picked)
                    : [...selectedArr, picked];
                  updateValue(field.field_key, next);
                }}
              />
            )}
            <div className="flex flex-wrap gap-1.5">
              {selectedArr.map((itemVal) => {
                const found = items.find((o) => o.value === itemVal);
                return (
                  <Badge key={itemVal} variant="secondary" className="gap-1 px-2 py-1">
                    <span>{found ? localized(found.label_en, found.label_fa) : itemVal}</span>
                    {!disabled && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        className="h-4 w-4 p-0"
                        onClick={() =>
                          updateValue(
                            field.field_key,
                            selectedArr.filter((x) => x !== itemVal)
                          )
                        }
                      >
                        <X className="size-3" />
                      </Button>
                    )}
                  </Badge>
                );
              })}
            </div>
          </div>
        );
      }

      case "radio_group": {
        const items = field.options?.items || [];
        return wrapField(
          <RadioGroup
            value={val ? String(val) : ""}
            disabled={disabled}
            onValueChange={(v) => updateValue(field.field_key, v)}
            className="flex flex-wrap gap-3 pt-1"
          >
            {items.map((opt) => (
              <Label
                key={opt.value}
                htmlFor={`radio-${field.field_key}-${opt.value}`}
                className="flex items-center gap-2 rounded-lg border border-input px-3 py-2 cursor-pointer bg-background hover:bg-muted/40"
              >
                <RadioGroupItem value={opt.value} id={`radio-${field.field_key}-${opt.value}`} />
                <span className="text-xs font-medium">{localized(opt.label_en, opt.label_fa)}</span>
              </Label>
            ))}
          </RadioGroup>
        );
      }

      case "checkbox": {
        const items = field.options?.items || [];
        if (items.length > 0) {
          const selectedArr = Array.isArray(val) ? val.map(String) : [];
          return wrapField(
            <div className="flex flex-wrap gap-3 pt-1">
              {items.map((opt) => {
                const checked = selectedArr.includes(opt.value);
                return (
                  <Label
                    key={opt.value}
                    htmlFor={`chk-${field.field_key}-${opt.value}`}
                    className="flex items-center gap-2 rounded-lg border border-input px-3 py-2 cursor-pointer bg-background hover:bg-muted/40"
                  >
                    <Checkbox
                      id={`chk-${field.field_key}-${opt.value}`}
                      checked={checked}
                      disabled={disabled}
                      onCheckedChange={(c) => {
                        const next = c
                          ? [...selectedArr, opt.value]
                          : selectedArr.filter((x) => x !== opt.value);
                        updateValue(field.field_key, next);
                      }}
                    />
                    <span className="text-xs font-medium">{localized(opt.label_en, opt.label_fa)}</span>
                  </Label>
                );
              })}
            </div>
          );
        }
        return wrapField(
          <Label
            htmlFor={`chk-${field.field_key}`}
            className="flex items-center gap-2.5 rounded-lg border border-input px-3 py-2.5 cursor-pointer bg-background"
          >
            <Checkbox
              id={`chk-${field.field_key}`}
              checked={Boolean(val)}
              disabled={disabled}
              onCheckedChange={(c) => updateValue(field.field_key, Boolean(c))}
            />
            <span className="text-xs font-normal">{placeholder || label}</span>
          </Label>
        );
      }

      case "yes_no": {
        const checked = val === true || val === "true" || val === "yes";
        return wrapField(
          <div className="flex items-center gap-3 rounded-lg border border-input px-3 py-2 bg-background w-fit">
            <Switch
              id={`field-${field.field_key}`}
              checked={checked}
              disabled={disabled}
              onCheckedChange={(c) => updateValue(field.field_key, c ? "yes" : "no")}
            />
            <span className="text-xs font-medium">{checked ? t("filler.yes") : t("filler.no")}</span>
          </div>
        );
      }

      case "employee_selector":
      case "user_selector":
        return wrapField(
          <Combobox
            options={employeeOptions}
            value={val ? String(val) : ""}
            disabled={disabled}
            fullWidth
            allowClear={!isReq}
            dir={isFa ? "rtl" : "ltr"}
            placeholder={placeholder || t("filler.selectEmployee")}
            onChange={(v) => updateValue(field.field_key, v)}
          />
        );

      case "department_selector":
        return wrapField(
          <Combobox
            options={departmentOptions}
            value={val ? String(val) : ""}
            disabled={disabled}
            fullWidth
            allowClear={!isReq}
            dir={isFa ? "rtl" : "ltr"}
            placeholder={placeholder || t("filler.selectDepartment")}
            onChange={(v) => updateValue(field.field_key, v)}
          />
        );

      case "file_upload":
      case "image_upload": {
        const isImg = field.field_type === "image_upload";
        const uploadedForField: SubmissionAttachmentItem[] = (submission?.attachments || []).filter(
          (a) => a.field_key === field.field_key
        );
        const queuedForField = pendingUploads.filter((q) => q.fieldKey === field.field_key);

        return wrapField(
          <div className="space-y-2 rounded-lg border border-dashed border-border p-3 bg-muted/20">
            <input
              ref={(el) => {
                fileInputRefs.current[field.field_key] = el;
              }}
              type="file"
              accept={isImg ? "image/png,image/jpeg,image/webp" : undefined}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUploadNow(field, file);
                e.target.value = "";
              }}
            />
            {!disabled && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRefs.current[field.field_key]?.click()}
              >
                {isImg ? <ImageIcon className="size-4" /> : <Upload className="size-4" />}
                {isImg ? t("filler.uploadImage") : t("filler.uploadFile")}
              </Button>
            )}
            <div className="space-y-1.5">
              {uploadedForField.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {att.mime_type.startsWith("image/") ? (
                      <AuthorizedImageThumb url={att.download_url} alt={att.original_filename} />
                    ) : (
                      <Paperclip className="size-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <span className="truncate font-medium">{att.original_filename}</span>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      ({Math.max(1, Math.round(att.file_size / 1024))} KB)
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() =>
                      void FormsService.downloadAuthorizedFile(att.download_url, att.original_filename)
                    }
                  >
                    <Download className="size-3.5" />
                  </Button>
                </div>
              ))}
              {queuedForField.map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate font-medium">
                    {q.file.name} ({isFa ? "در صف آپلود" : "Queued"})
                  </span>
                  {!disabled && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setPendingUploads((prev) => prev.filter((item) => item.id !== q.id))}
                    >
                      <X className="size-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "signature":
        return wrapField(
          <SignatureFieldControl
            value={typeof val === "string" ? val : ""}
            disabled={disabled}
            isFa={isFa}
            hintText={t("filler.signatureHint")}
            onChange={(nextVal) => updateValue(field.field_key, nextVal)}
          />
        );

      case "repeating_table": {
        const cols = field.table_columns || [];
        const rows = Array.isArray(val) ? (val as Array<Record<string, unknown>>) : [];
        return wrapField(
          <div className="space-y-2">
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-muted/60 border-b border-border">
                    <th className="px-2 py-2 text-center w-10">#</th>
                    {cols.map((c) => (
                      <th key={c.key} className="px-2 py-2 text-start font-medium">
                        {localized(c.label_en, c.label_fa)}
                      </th>
                    ))}
                    {!disabled && <th className="px-2 py-2 w-12" />}
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={cols.length + (disabled ? 1 : 2)}
                        className="px-3 py-4 text-center text-muted-foreground"
                      >
                        {isFa ? "ردیفی اضافه نشده است" : "No rows added yet"}
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, idx) => (
                      <tr key={idx} className="border-b last:border-b-0 border-border/60">
                        <td className="px-2 py-1.5 text-center text-muted-foreground">{idx + 1}</td>
                        {cols.map((c) => (
                          <td key={c.key} className="p-1.5 min-w-[110px]">
                            <Input
                              type={c.type === "number" ? "number" : "text"}
                              disabled={disabled}
                              value={row[c.key] === undefined || row[c.key] === null ? "" : String(row[c.key])}
                              dir={c.type === "number" ? "ltr" : undefined}
                              className="h-8 text-xs"
                              onChange={(e) => {
                                const nextRows = [...rows];
                                nextRows[idx] = {
                                  ...nextRows[idx],
                                  [c.key]:
                                    c.type === "number"
                                      ? e.target.value === ""
                                        ? ""
                                        : Number(e.target.value)
                                      : e.target.value,
                                };
                                updateValue(field.field_key, nextRows);
                              }}
                            />
                          </td>
                        ))}
                        {!disabled && (
                          <td className="px-1.5 py-1.5 text-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => {
                                const nextRows = rows.filter((_, rIdx) => rIdx !== idx);
                                updateValue(field.field_key, nextRows);
                              }}
                            >
                              <Trash2 className="size-3.5 text-destructive" />
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!disabled && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const emptyRow: Record<string, unknown> = {};
                  cols.forEach((c) => {
                    emptyRow[c.key] = c.type === "number" ? 0 : "";
                  });
                  updateValue(field.field_key, [...rows, emptyRow]);
                }}
              >
                <Plus className="size-3.5" />
                {t("filler.addRow")}
              </Button>
            )}
          </div>
        );
      }

      case "email":
      case "phone":
      case "short_text":
      default:
        return wrapField(
          <Input
            id={`field-${field.field_key}`}
            type={field.field_type === "email" ? "email" : field.field_type === "phone" ? "tel" : "text"}
            disabled={disabled}
            value={val === undefined || val === null ? "" : String(val)}
            placeholder={placeholder}
            dir={field.field_type === "email" || field.field_type === "phone" ? "ltr" : undefined}
            onChange={(e) => updateValue(field.field_key, e.target.value)}
            aria-invalid={Boolean(errorMsg)}
          />
        );
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!form || !version) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          {t("library.emptyTitle")}
        </CardContent>
      </Card>
    );
  }

  const sections: FormSectionDef[] = [...(version.sections || [])].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  const allFields = [...(version.fields || [])]
    .filter((f) => evaluated.visibility[f.field_key] !== false)
    .sort((a, b) => a.sort_order - b.sort_order);

  const sectionKeys = new Set(sections.map((s) => s.section_key));
  const ungroupedFields = allFields.filter((f) => !f.section_key || !sectionKeys.has(f.section_key));

  const getColSpanClass = (w: FormFieldDef["width"]) => {
    switch (w) {
      case "quarter":
        return "col-span-12 md:col-span-3";
      case "third":
        return "col-span-12 md:col-span-4";
      case "half":
        return "col-span-12 md:col-span-6";
      case "two_thirds":
        return "col-span-12 md:col-span-8";
      case "full":
      default:
        return "col-span-12";
    }
  };

  const livePreviewFilename = `${form.code}-${submission?.submission_number || "DRAFT"}.pdf`;

  const formSectionsContent = (
    <div className="space-y-5">
      {/* Form Sections */}
      {sections.map((section) => {
        const items = allFields.filter((f) => f.section_key === section.section_key);
        if (items.length === 0) return null;
        return (
          <Card key={section.section_key}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">
                {localized(section.title_en, section.title_fa)}
              </CardTitle>
              {(section.description_en || section.description_fa) && (
                <CardDescription className="text-xs">
                  {localized(section.description_en, section.description_fa)}
                </CardDescription>
              )}
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-12 gap-4">
                {items.map((field) => (
                  <div key={field.field_key} className={getColSpanClass(field.width)}>
                    {renderFieldInput(field)}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {ungroupedFields.length > 0 && (
        <Card>
          <CardContent className="pt-5">
            <div className="grid grid-cols-12 gap-4">
              {ungroupedFields.map((field) => (
                <div key={field.field_key} className={getColSpanClass(field.width)}>
                  {renderFieldInput(field)}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  const livePdfPreviewPanel = (
    <div className="flex flex-col gap-2 h-full min-h-[540px]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <FileText className="size-4 text-primary" />
          <span>{isFa ? "پیش‌نمایش زنده PDF" : "Live PDF Preview"}</span>
          <Badge variant="outline" className="font-sans text-xs font-medium">
            {paperSize} • {orientation === "portrait" ? (isFa ? "عمودی" : "Portrait") : isFa ? "افقی" : "Landscape"}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex h-9 items-center rounded-lg border border-input bg-white dark:bg-black p-0.5 gap-0.5">
            <Button
              type="button"
              variant={pdfViewMode === "tabular" ? "default" : "ghost"}
              size="sm"
              className="h-full px-3 text-xs font-medium rounded-md"
              onClick={() => setPdfViewMode("tabular")}
            >
              {isFa ? "جدولی" : "Tabular"}
            </Button>
            <Button
              type="button"
              variant={pdfViewMode === "letter" ? "default" : "ghost"}
              size="sm"
              className="h-full px-3 text-xs font-medium rounded-md"
              onClick={() => setPdfViewMode("letter")}
            >
              {isFa ? "متنی" : "Letter"}
            </Button>
          </div>
          <div className="w-28">
            <Combobox
              fullWidth
              value={docLocale}
              options={[
                { value: "fa", label: "فارسی (RTL)" },
                { value: "en", label: "English (LTR)" },
              ]}
              onChange={(v) => setDocLocale((v as "fa" | "en") || (isFa ? "fa" : "en"))}
            />
          </div>
          <div className="w-24">
            <Combobox
              fullWidth
              value={paperSize}
              options={[
                { value: "A4", label: "A4" },
                { value: "A5", label: "A5" },
                { value: "Letter", label: "Letter" },
              ]}
              onChange={(v) => setPaperSize((v as "A4" | "A5" | "Letter") || "A4")}
            />
          </div>
          <div className="w-28">
            <Combobox
              fullWidth
              value={orientation}
              options={[
                { value: "portrait", label: isFa ? "عمودی" : "Portrait" },
                { value: "landscape", label: isFa ? "افقی" : "Landscape" },
              ]}
              onChange={(v) => setOrientation((v as "portrait" | "landscape") || "portrait")}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <DynamicPdfjsViewer
          file={livePdfBlob}
          filename={livePreviewFilename}
          isGenerating={livePdfLoading}
          generationError={livePdfError}
          generationMs={livePdfMs}
          isFa={isFa}
          onRetry={() => void regenerateLivePreview()}
          onDownload={() => {
            if (livePdfBlob) downloadPdfBlob(livePdfBlob, livePreviewFilename);
          }}
          onPrint={() => {
            if (livePdfBlob) printPdfBlob(livePdfBlob);
          }}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-2.5">
      {/* Compact Form Title Header */}
      <Card>
        <CardHeader className="px-3 py-1.5 border-b border-border/60 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
              {onBack && (
                <Button type="button" variant="ghost" size="xs" className="h-6 px-1.5" onClick={onBack}>
                  {isFa ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                  {t("filler.backToLibrary")}
                </Button>
              )}
              <CardTitle className="text-sm font-bold truncate">
                {localized(form.title_en, form.title_fa)}
              </CardTitle>
              <Badge variant="outline" className="font-mono text-[10px] py-0 h-5">
                {form.code}
              </Badge>
              <Badge variant="secondary" className="text-[10px] py-0 h-5">
                {t("library.version", { rev: version.revision_label })}
              </Badge>
              {submission?.submission_number && (
                <Badge variant="outline" className="font-mono font-semibold text-[10px] py-0 h-5">
                  {submission.submission_number}
                </Badge>
              )}
              {submission && (
                <Badge variant="outline" className={`text-[10px] py-0 h-5 ${getStatusBadgeClass(submission.status)}`}>
                  {t(`statuses.${submission.status}` as Parameters<typeof t>[0])}
                </Badge>
              )}
            </div>
            <div className="hidden lg:inline-flex items-center gap-2 text-[11px] text-muted-foreground shrink-0">
              <span>{localized(form.department_name_en, form.department_name_fa) || "ESP CORE"}</span>
              {form.expected_minutes && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3" />
                  {t("library.minutesEst", { minutes: form.expected_minutes })}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="size-3" />
                {form.requires_approval ? t("library.approvalRequired") : t("library.noApproval")}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 pt-0.5">
            <Button
              type="button"
              variant={showLivePreview ? "secondary" : "outline"}
              size="xs"
              className="hidden lg:inline-flex h-6.5"
              onClick={() => setShowLivePreview((v) => !v)}
            >
              <FileText className="size-3.5" />
              {isFa
                ? showLivePreview
                  ? "مخفی‌سازی پیش‌نمایش"
                  : "پیش‌نمایش زنده"
                : showLivePreview
                ? "Hide Preview"
                : "Live Preview"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="h-6.5"
              onClick={() => setPreviewOpen(true)}
            >
              <Printer className="size-3.5" />
              {t("filler.previewPrint")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="h-6.5"
              disabled={generatingPdf}
              onClick={() => void handleGeneratePdf()}
            >
              {generatingPdf ? <Loader2 className="size-3.5 animate-spin" /> : <FileDown className="size-3.5" />}
              {t("filler.generatePdf")}
            </Button>
            {!isReadOnlyMode && form.allow_drafts && (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                className="h-6.5"
                disabled={saving || submitting}
                onClick={() => void persistSubmission(false)}
              >
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                {saving ? t("filler.saving") : t("filler.saveDraft")}
              </Button>
            )}
            {!isReadOnlyMode && form.is_fillable && (
              <Button
                type="button"
                size="xs"
                className="h-6.5"
                disabled={saving || submitting}
                onClick={() => void persistSubmission(true)}
              >
                {submitting ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                {submitting ? t("filler.submitting") : t("filler.submitForm")}
              </Button>
            )}
          </div>
        </CardHeader>

        {/* Reference ISO Files Strip */}
        {form.source_files?.length > 0 && (
          <CardContent className="px-3 py-1 bg-muted/25">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <FileText className="size-3.5" />
                {t("filler.sourceDocs")}:
              </span>
              {form.source_files.map((sf) => {
                const baseUrl = `/api/forms/${encodeURIComponent(form.id)}/sources/${encodeURIComponent(sf.filename)}`;
                return (
                  <div key={sf.filename} className="inline-flex items-center gap-1">
                    {sf.ext === ".pdf" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => void FormsService.openAuthorizedInline(`${baseUrl}?inline=true`)}
                      >
                        <ExternalLink className="size-3" />
                        {sf.filename}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => void FormsService.downloadAuthorizedFile(baseUrl, sf.filename)}
                    >
                      <Download className="size-3" />
                      {sf.ext !== ".pdf" ? sf.filename : "PDF"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Split-Screen Workspace (Desktop) & Tabs (Mobile/Tablet) */}
      <div className="lg:hidden">
        <Tabs
          value={mobileWorkspaceTab}
          onValueChange={(v) => setMobileWorkspaceTab((v as "form" | "preview") || "form")}
          className="space-y-4"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="form">{isFa ? "فرم اطلاعات" : "Input Form"}</TabsTrigger>
            <TabsTrigger value="preview">{isFa ? "پیش‌نمایش PDF" : "PDF Preview"}</TabsTrigger>
          </TabsList>
          <TabsContent value="form" className="mt-0 animate-in fade-in duration-150">
            {formSectionsContent}
          </TabsContent>
          <TabsContent value="preview" className="mt-0 animate-in fade-in duration-150">
            {livePdfPreviewPanel}
          </TabsContent>
        </Tabs>
      </div>

      <div className="hidden lg:block">
        {showLivePreview ? (
          <ResizablePanelGroup
            orientation="horizontal"
            className="min-h-[640px] gap-2 items-stretch"
          >
            <ResizablePanel defaultSize="48%" minSize="32%">
              <div className="pe-2 h-full overflow-y-auto max-h-[82dvh]">
                {formSectionsContent}
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize="52%" minSize="30%">
              <div className="ps-2 h-full max-h-[82dvh] sticky top-4">
                {livePdfPreviewPanel}
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          formSectionsContent
        )}
      </div>

      {/* Existing Submission History & PDF Revisions */}
      {submission && (submission.approval_history.length > 0 || submission.generated_documents.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {submission.approval_history.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">{t("approvals.timeline")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {submission.approval_history.map((h) => (
                  <div key={h.id} className="rounded-lg border border-border px-3 py-2 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{h.actor_name}</span>
                      <Badge variant="outline" className={getStatusBadgeClass(h.new_status)}>
                        {h.action}
                      </Badge>
                    </div>
                    {h.step_name && <div className="text-muted-foreground">{h.step_name}</div>}
                    {h.comment && <div className="text-foreground/90">{h.comment}</div>}
                    <div className="text-[11px] text-muted-foreground">{formatDateTime(h.created_at, true)}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {submission.generated_documents.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">{t("archive.pdfRevisions")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {submission.generated_documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{doc.filename}</div>
                      <div className="text-[11px] text-muted-foreground">
                        Rev {doc.revision} • {formatDateTime(doc.created_at, true)}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => void FormsService.downloadAuthorizedFile(doc.download_url, doc.filename)}
                    >
                      <Download className="size-3.5" />
                      {t("filler.downloadPdf")}
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Unified PDF Preview & Print Config Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-5xl h-[90dvh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-5 py-3 border-b border-border shrink-0">
            <DialogTitle className="text-base">{t("filler.previewPrint")}</DialogTitle>
            <DialogDescription className="text-xs">
              {form.code} — {localized(form.title_en, form.title_fa)}
            </DialogDescription>
          </DialogHeader>

          <div className="px-5 py-2.5 border-b border-border bg-muted/30 grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div>
              <Label className="text-[11px] mb-1">{isFa ? "حالت نمایش" : "Layout Mode"}</Label>
              <Combobox
                modal
                fullWidth
                value={pdfViewMode}
                options={[
                  { value: "tabular", label: isFa ? "جدولی" : "Tabular" },
                  { value: "letter", label: isFa ? "متنی (نامه)" : "Letter" },
                ]}
                onChange={(v) => setPdfViewMode((v as PdfViewMode) || "tabular")}
              />
            </div>
            <div>
              <Label className="text-[11px] mb-1">{t("filler.paperSize")}</Label>
              <Combobox
                modal
                fullWidth
                value={paperSize}
                options={[
                  { value: "A4", label: "A4" },
                  { value: "A5", label: "A5" },
                  { value: "Letter", label: "Letter" },
                ]}
                onChange={(v) => setPaperSize((v as "A4" | "A5" | "Letter") || "A4")}
              />
            </div>
            <div>
              <Label className="text-[11px] mb-1">{t("filler.orientation")}</Label>
              <Combobox
                modal
                fullWidth
                value={orientation}
                options={[
                  { value: "portrait", label: t("filler.portrait") },
                  { value: "landscape", label: t("filler.landscape") },
                ]}
                onChange={(v) => setOrientation((v as "portrait" | "landscape") || "portrait")}
              />
            </div>
            <div>
              <Label className="text-[11px] mb-1">{t("filler.pdfLanguage")}</Label>
              <Combobox
                modal
                fullWidth
                value={docLocale}
                options={[
                  { value: "fa", label: "فارسی (RTL - Shabnam)" },
                  { value: "en", label: "English (LTR)" },
                ]}
                onChange={(v) => setDocLocale((v as "fa" | "en") || (isFa ? "fa" : "en"))}
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 p-3 bg-slate-100 dark:bg-slate-900">
            <DynamicPdfjsViewer
              file={livePdfBlob}
              filename={livePreviewFilename}
              isGenerating={livePdfLoading}
              generationError={livePdfError}
              generationMs={livePdfMs}
              isFa={isFa}
              onRetry={() => void regenerateLivePreview()}
              onDownload={() => {
                if (livePdfBlob) downloadPdfBlob(livePdfBlob, livePreviewFilename);
              }}
              onPrint={() => {
                if (livePdfBlob) printPdfBlob(livePdfBlob);
              }}
            />
          </div>

          <DialogFooter className="mx-0 mb-0 px-5 py-3 shrink-0 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={!livePdfBlob}
              onClick={() => {
                if (livePdfBlob) printPdfBlob(livePdfBlob);
              }}
            >
              <Printer className="size-4" />
              {t("filler.printNow")}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!livePdfBlob}
              onClick={() => {
                if (livePdfBlob) downloadPdfBlob(livePdfBlob, livePreviewFilename);
              }}
            >
              <Download className="size-4" />
              {t("filler.downloadPdf")}
            </Button>
            <Button type="button" disabled={generatingPdf} onClick={() => void handleGeneratePdf()}>
              {generatingPdf ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
              {t("filler.generatePdf")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
