"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  FilePlus2,
  GripVertical,
  Loader2,
  Plus,
  Redo2,
  Rocket,
  Save,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type {
  FieldType,
  FieldWidth,
  FormDetail,
  FormFieldDef,
  FormRuleDef,
  FormSectionDef,
  FormSummary,
  WorkflowStepDef,
} from "../types/forms.types";
import { PrintableFormDocument } from "./PrintableFormDocument";

const PALETTE_GROUPS: Array<{
  groupEn: string;
  groupFa: string;
  items: Array<{ type: FieldType; labelEn: string; labelFa: string }>;
}> = [
  {
    groupEn: "Basic Inputs",
    groupFa: "فیلدهای متنی و عددی",
    items: [
      { type: "short_text", labelEn: "Short Text", labelFa: "متن کوتاه" },
      { type: "long_text", labelEn: "Long Text", labelFa: "متن بلند" },
      { type: "number", labelEn: "Number", labelFa: "عدد صحیح" },
      { type: "decimal", labelEn: "Decimal", labelFa: "عدد اعشاری" },
      { type: "currency", labelEn: "Currency", labelFa: "مبلغ / ریال" },
      { type: "email", labelEn: "Email", labelFa: "ایمیل" },
      { type: "phone", labelEn: "Phone", labelFa: "تلفن" },
    ],
  },
  {
    groupEn: "Date & Time",
    groupFa: "تاریخ و زمان",
    items: [
      { type: "date", labelEn: "Date", labelFa: "تاریخ" },
      { type: "time", labelEn: "Time", labelFa: "ساعت" },
      { type: "datetime", labelEn: "Date & Time", labelFa: "تاریخ و ساعت" },
    ],
  },
  {
    groupEn: "Choices & Organization",
    groupFa: "انتخابی و سازمانی",
    items: [
      { type: "single_select", labelEn: "Single Select", labelFa: "لیست کشویی" },
      { type: "multi_select", labelEn: "Multi Select", labelFa: "چند انتخابی" },
      { type: "radio_group", labelEn: "Radio Group", labelFa: "گزینه‌های رادیویی" },
      { type: "checkbox", labelEn: "Checkbox", labelFa: "چک‌باکس" },
      { type: "yes_no", labelEn: "Yes / No", labelFa: "بله / خیر" },
      { type: "employee_selector", labelEn: "Employee", labelFa: "انتخاب پرسنل" },
      { type: "department_selector", labelEn: "Department", labelFa: "انتخاب واحد" },
      { type: "user_selector", labelEn: "User", labelFa: "انتخاب کاربر" },
    ],
  },
  {
    groupEn: "Files & Signatures",
    groupFa: "فایل و امضا",
    items: [
      { type: "file_upload", labelEn: "File Upload", labelFa: "آپلود فایل" },
      { type: "image_upload", labelEn: "Image Upload", labelFa: "آپلود تصویر" },
      { type: "signature", labelEn: "Signature", labelFa: "امضای دیجیتال" },
    ],
  },
  {
    groupEn: "Advanced & Layout",
    groupFa: "جدول، محاسبه و ساختار",
    items: [
      { type: "repeating_table", labelEn: "Repeating Table", labelFa: "جدول سطرهای تکراری" },
      { type: "calculated", labelEn: "Calculated", labelFa: "فیلد محاسباتی" },
      { type: "readonly", labelEn: "Read-only", labelFa: "فقط خواندنی" },
      { type: "section_header", labelEn: "Subheader", labelFa: "سرتیتر داخلی" },
      { type: "description", labelEn: "Instructions", labelFa: "توضیحات / راهنما" },
      { type: "divider", labelEn: "Divider", labelFa: "خط جداکننده" },
    ],
  },
];

interface DesignerSnapshot {
  sections: FormSectionDef[];
  fields: FormFieldDef[];
  rules: FormRuleDef[];
}

function SortableFieldRow({
  field,
  isSelected,
  isFa,
  onSelect,
  onDuplicate,
  onDelete,
  onMove,
}: {
  field: FormFieldDef;
  isSelected: boolean;
  isFa: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.field_key,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer transition-colors ${
        isSelected
          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
          : "border-border bg-background hover:border-primary/40"
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab text-muted-foreground hover:text-foreground touch-none p-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="size-3.5" />
        </button>
        <Badge variant="outline" className="font-mono text-[10px] shrink-0">
          {field.field_type}
        </Badge>
        <div className="min-w-0">
          <div className="font-medium truncate">
            {isFa ? field.label_fa || field.label_en : field.label_en || field.label_fa}
            {field.required && <span className="text-destructive ms-1">*</span>}
          </div>
          <div className="text-[10px] text-muted-foreground font-mono truncate">
            {field.field_key} • {field.width}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
        <Button type="button" variant="ghost" size="icon-xs" onClick={() => onMove(-1)}>
          <ArrowUp className="size-3" />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" onClick={() => onMove(1)}>
          <ArrowDown className="size-3" />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" onClick={onDuplicate}>
          <Copy className="size-3" />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" onClick={onDelete}>
          <Trash2 className="size-3 text-destructive" />
        </Button>
      </div>
    </div>
  );
}

export function FormDesignerView() {
  const t = useTranslations("Forms");
  const searchParams = useSearchParams();
  const initialFormId = searchParams.get("form");
  const { isFa, bootstrap, canDesignForms, localized, navigateTab } = useFormsContext();

  const [subTab, setSubTab] = useState<"canvas" | "rules" | "workflow">("canvas");
  const [formsList, setFormsList] = useState<FormSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  const [formCode, setFormCode] = useState("ESP-FR-NEW");
  const [formType, setFormType] = useState("request");
  const [titleEn, setTitleEn] = useState("");
  const [titleFa, setTitleFa] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descFa, setDescFa] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [requiresApproval, setRequiresApproval] = useState(true);
  const [isFillable, setIsFillable] = useState(true);
  const [preventDuplicates, setPreventDuplicates] = useState(false);
  const [expectedMinutes, setExpectedMinutes] = useState<string>("10");

  const [sections, setSections] = useState<FormSectionDef[]>([
    { section_key: "main", title_en: "General Information", title_fa: "اطلاعات پایه", columns: 2, sort_order: 1 },
  ]);
  const [fields, setFields] = useState<FormFieldDef[]>([]);
  const [rules, setRules] = useState<FormRuleDef[]>([]);

  const [selectedSectionKey, setSelectedSectionKey] = useState<string>("main");
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);

  // Undo/Redo stack
  const [past, setPast] = useState<DesignerSnapshot[]>([]);
  const [future, setFuture] = useState<DesignerSnapshot[]>([]);

  // Approval Workflow
  const [workflowId, setWorkflowId] = useState<string | null>(null);
  const [wfAllowSelf, setWfAllowSelf] = useState(false);
  const [wfSteps, setWfSteps] = useState<WorkflowStepDef[]>([]);

  // Live Preview
  const [previewOpen, setPreviewOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const pushHistory = useCallback(
    (nextSections: FormSectionDef[], nextFields: FormFieldDef[], nextRules: FormRuleDef[]) => {
      setPast((prev) => [...prev.slice(-24), { sections, fields, rules }]);
      setFuture([]);
      setSections(nextSections);
      setFields(nextFields);
      setRules(nextRules);
    },
    [sections, fields, rules]
  );

  const handleUndo = () => {
    if (past.length === 0) return;
    const prevSnap = past[past.length - 1];
    setFuture((f) => [{ sections, fields, rules }, ...f]);
    setPast((p) => p.slice(0, -1));
    setSections(prevSnap.sections);
    setFields(prevSnap.fields);
    setRules(prevSnap.rules);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const nextSnap = future[0];
    setPast((p) => [...p, { sections, fields, rules }]);
    setFuture((f) => f.slice(1));
    setSections(nextSnap.sections);
    setFields(nextSnap.fields);
    setRules(nextSnap.rules);
  };

  const loadFormsCatalog = useCallback(async () => {
    const res = await FormsService.listForms({ limit: 300, sort: "code" });
    setFormsList(res.items);
    return res.items;
  }, []);

  const loadFormIntoDesigner = useCallback(async (fId: string) => {
    setLoading(true);
    try {
      const detail: FormDetail = await FormsService.getFormDetail(fId);
      setEditingFormId(detail.id);
      setFormCode(detail.code);
      setFormType(detail.form_type);
      setTitleEn(detail.title_en);
      setTitleFa(detail.title_fa);
      setDescEn(detail.description_en || "");
      setDescFa(detail.description_fa || "");
      setCategoryId(detail.category_id);
      setDepartmentId(detail.department_id || "");
      setRequiresApproval(detail.requires_approval);
      setIsFillable(detail.is_fillable);
      setPreventDuplicates(detail.prevent_duplicate_submissions);
      setExpectedMinutes(detail.expected_minutes ? String(detail.expected_minutes) : "10");

      const ver = detail.active_version || detail.published_version;
      const loadedSections = ver?.sections?.length
        ? ver.sections
        : [{ section_key: "main", title_en: "General Information", title_fa: "اطلاعات پایه", columns: 2, sort_order: 1 }];
      const loadedFields = ver?.fields || [];
      const loadedRules = ver?.rules || [];

      setSections(loadedSections);
      setFields(loadedFields);
      setRules(loadedRules);
      setSelectedSectionKey(loadedSections[0].section_key);
      setSelectedFieldKey(loadedFields[0]?.field_key || null);
      setPast([]);
      setFuture([]);

      setWorkflowId(detail.workflow?.id || null);
      setWfAllowSelf(Boolean(detail.workflow?.allow_self_approval));
      setWfSteps(detail.workflow?.steps || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load form");
    } finally {
      setLoading(false);
    }
  }, []);

  const startNewBlankForm = useCallback(() => {
    setEditingFormId(null);
    setFormCode(`ESP-FR-${Math.floor(400 + Math.random() * 500)}`);
    setFormType("request");
    setTitleEn("New Organizational Request");
    setTitleFa("درخواست سازمانی جدید");
    setDescEn("");
    setDescFa("");
    setCategoryId(bootstrap?.categories?.[0]?.id || "cat-general");
    setDepartmentId("");
    setRequiresApproval(true);
    setIsFillable(true);
    setPreventDuplicates(false);
    setExpectedMinutes("5");
    const initSec: FormSectionDef[] = [
      { section_key: "main", title_en: "Request Details", title_fa: "مشخصات درخواست", columns: 2, sort_order: 1 },
    ];
    setSections(initSec);
    setFields([
      {
        section_key: "main",
        field_key: "request_subject",
        field_type: "short_text",
        label_en: "Request Subject",
        label_fa: "موضوع درخواست",
        required: true,
        readonly: false,
        width: "full",
        sort_order: 1,
      },
    ]);
    setRules([]);
    setSelectedSectionKey("main");
    setSelectedFieldKey("request_subject");
    setWorkflowId(null);
    setWfAllowSelf(false);
    setWfSteps([]);
    setPast([]);
    setFuture([]);
  }, [bootstrap?.categories]);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      try {
        const list = await loadFormsCatalog();
        if (!active) return;
        const targetId = initialFormId || list.find((x) => x.is_fillable)?.id || list[0]?.id;
        if (targetId) {
          await loadFormIntoDesigner(targetId);
        } else {
          startNewBlankForm();
          setLoading(false);
        }
      } catch {
        setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [initialFormId]); // eslint-disable-line react-hooks/exhaustive-deps

  const formPickerOptions = useMemo<ComboboxOption[]>(() => {
    return formsList.map((f) => ({
      value: f.id,
      label: localized(f.title_en, f.title_fa),
      badge: f.code,
    }));
  }, [formsList, localized]);

  const categoryOptions = useMemo<ComboboxOption[]>(
    () =>
      (bootstrap?.categories || []).map((c) => ({
        value: c.id,
        label: localized(c.name_en, c.name_fa),
        badge: c.code,
      })),
    [bootstrap?.categories, localized]
  );

  const departmentOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: t("library.allDepartments") },
      ...(bootstrap?.departments || []).map((d) => ({
        value: d.id,
        label: isFa ? d.nameFa : d.nameEn,
        badge: d.code,
      })),
    ],
    [bootstrap?.departments, isFa, t]
  );

  const addFieldFromPalette = (type: FieldType, labelEn: string, labelFa: string) => {
    const idx = fields.length + 1;
    const key = `${type}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
    const newField: FormFieldDef = {
      section_key: selectedSectionKey || sections[0]?.section_key || "main",
      field_key: key,
      field_type: type,
      label_en: `${labelEn} ${idx}`,
      label_fa: `${labelFa} ${idx}`,
      required: false,
      readonly: type === "calculated" || type === "readonly",
      width: type === "repeating_table" || type === "long_text" || type === "divider" ? "full" : "half",
      sort_order: idx,
      options:
        type === "single_select" || type === "multi_select" || type === "radio_group"
          ? {
              items: [
                { value: "option_1", label_en: "Option 1", label_fa: "گزینه ۱" },
                { value: "option_2", label_en: "Option 2", label_fa: "گزینه ۲" },
              ],
            }
          : undefined,
      table_columns:
        type === "repeating_table"
          ? [
              { key: "item", label_en: "Item", label_fa: "شرح", type: "text" },
              { key: "qty", label_en: "Qty", label_fa: "تعداد", type: "number" },
              { key: "amount", label_en: "Amount", label_fa: "مبلغ", type: "number" },
            ]
          : undefined,
    };
    pushHistory(sections, [...fields, newField], rules);
    setSelectedFieldKey(key);
  };

  const selectedField = useMemo(
    () => fields.find((f) => f.field_key === selectedFieldKey) || null,
    [fields, selectedFieldKey]
  );

  const updateSelectedField = (patch: Partial<FormFieldDef>) => {
    if (!selectedFieldKey) return;
    const nextFields = fields.map((f) => (f.field_key === selectedFieldKey ? { ...f, ...patch } : f));
    if (patch.field_key && patch.field_key !== selectedFieldKey) {
      setSelectedFieldKey(patch.field_key);
    }
    setFields(nextFields);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = fields.findIndex((f) => f.field_key === active.id);
    const newIndex = fields.findIndex((f) => f.field_key === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(fields, oldIndex, newIndex).map((f, idx) => ({
      ...f,
      sort_order: idx + 1,
    }));
    pushHistory(sections, reordered, rules);
  };

  const handleSaveDraft = async () => {
    if (!titleEn.trim() && !titleFa.trim()) {
      toast.error(isFa ? "عنوان فرم را وارد کنید" : "Please enter form title");
      return;
    }
    setSaving(true);
    try {
      const normalizedSections = sections.map((s, idx) => ({ ...s, sort_order: idx + 1 }));
      const normalizedFields = fields.map((f, idx) => ({ ...f, sort_order: idx + 1 }));
      const payload = {
        code: formCode.trim(),
        form_type: formType,
        doc_prefix: "ESP-FR",
        title_en: titleEn.trim() || titleFa.trim(),
        title_fa: titleFa.trim() || titleEn.trim(),
        description_en: descEn.trim() || undefined,
        description_fa: descFa.trim() || undefined,
        category_id: categoryId || bootstrap?.categories?.[0]?.id || "cat-general",
        department_id: departmentId || null,
        is_fillable: isFillable,
        is_available: true,
        requires_approval: requiresApproval,
        expected_minutes: expectedMinutes ? Number(expectedMinutes) : null,
        prevent_duplicate_submissions: preventDuplicates,
        sections: normalizedSections,
        fields: normalizedFields,
        rules,
      };

      const saved = editingFormId
        ? await FormsService.updateFormDraft(editingFormId, payload)
        : await FormsService.createForm(payload);

      setEditingFormId(saved.id);
      toast.success(isFa ? "پیش‌نویس فرم ذخیره شد" : "Form draft saved");
      void loadFormsCatalog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save draft");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    await handleSaveDraft();
    if (!editingFormId) return;
    setPublishing(true);
    try {
      const published = await FormsService.publishForm(editingFormId, {
        changelog: isFa ? "انتشار نسخه جدید از فرم‌ساز" : "Published from visual designer",
      });
      toast.success(
        isFa
          ? `فرم ${published.code} با نسخه ${published.latest_revision} منتشر شد`
          : `Published ${published.code} (${published.latest_revision})`
      );
      void loadFormsCatalog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Publish failed");
    } finally {
      setPublishing(false);
    }
  };

  const handleSaveWorkflow = async () => {
    if (!editingFormId) {
      toast.error(isFa ? "ابتدا فرم را ذخیره کنید" : "Save the form draft first");
      return;
    }
    try {
      const payload = {
        form_id: editingFormId,
        name_en: `${formCode} Workflow`,
        name_fa: `گردش کار ${formCode}`,
        allow_self_approval: wfAllowSelf,
        steps: wfSteps.map((s, idx) => ({ ...s, step_order: idx + 1 })),
      };
      const savedWf = workflowId
        ? await FormsService.updateWorkflow(workflowId, payload)
        : await FormsService.createWorkflow(payload);
      setWorkflowId(savedWf.id);
      toast.success(isFa ? "گردش تأیید ذخیره شد" : "Approval workflow saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save workflow");
    }
  };

  const handleExportJson = async () => {
    if (!editingFormId) return;
    try {
      const jsonObj = await FormsService.exportFormJson(editingFormId);
      const blob = new Blob([JSON.stringify(jsonObj, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${formCode}-schema.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed");
    }
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const imported = await FormsService.importFormJson(parsed);
      toast.success(isFa ? `فرم ${imported.code} ایمپورت شد` : `Imported ${imported.code}`);
      await loadFormsCatalog();
      await loadFormIntoDesigner(imported.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid form JSON file");
    }
  };

  if (!canDesignForms) {
    return (
      <Card>
        <CardContent className="py-14 text-center text-sm text-muted-foreground">
          {isFa
            ? "دسترسی به فرم‌ساز فقط برای مدیران سیستم و ادمین‌های ماژول فرم‌ها مجاز است."
            : "Form Designer access is restricted to Form Administrators and Super Admins."}
        </CardContent>
      </Card>
    );
  }

  const previewDetail: FormDetail = {
    id: editingFormId || "preview",
    code: formCode,
    form_type: formType,
    doc_prefix: "ESP-FR",
    title_en: titleEn || "Preview",
    title_fa: titleFa || "پیش‌نمایش",
    category_id: categoryId,
    status: "draft",
    is_fillable: isFillable,
    is_available: true,
    requires_approval: requiresApproval,
    allow_drafts: true,
    allow_attachments: true,
    prevent_duplicate_submissions: preventDuplicates,
    source_type: "manual",
    source_files: [],
    latest_revision: "DRAFT",
    usage_count: 0,
    active_version: {
      id: "preview-v",
      form_id: editingFormId || "preview",
      version_number: 1,
      revision_label: "DRAFT",
      status: "draft",
      is_immutable: false,
      title_en: titleEn,
      title_fa: titleFa,
      sections,
      fields,
      rules,
    },
    versions: [],
  };

  return (
    <div className="space-y-4">
      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImportJson(f);
          e.target.value = "";
        }}
      />

      {/* Top Designer Action Bar */}
      <Card>
        <CardContent className="pt-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="w-full sm:w-80">
              <Combobox
                fullWidth
                options={formPickerOptions}
                value={editingFormId || ""}
                dir={isFa ? "rtl" : "ltr"}
                placeholder={t("designer.selectForm")}
                onChange={(id) => {
                  if (id) navigateTab("designer", { form: id });
                }}
              />
            </div>
            <Button type="button" variant="outline" size="sm" onClick={startNewBlankForm}>
              <FilePlus2 className="size-4" />
              {t("designer.createNew")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={past.length === 0}
              title={t("designer.undo")}
              onClick={handleUndo}
            >
              <Undo2 className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={future.length === 0}
              title={t("designer.redo")}
              onClick={handleRedo}
            >
              <Redo2 className="size-4" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => importInputRef.current?.click()}>
              <Upload className="size-3.5" />
              {t("designer.importJson")}
            </Button>
            {editingFormId && (
              <Button type="button" variant="outline" size="sm" onClick={() => void handleExportJson()}>
                <Download className="size-3.5" />
                {t("designer.exportJson")}
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => setPreviewOpen(true)}>
              <Eye className="size-3.5" />
              {t("designer.preview")}
            </Button>
            <Button type="button" variant="secondary" size="sm" disabled={saving} onClick={() => void handleSaveDraft()}>
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
              {t("designer.saveDraft")}
            </Button>
            <Button type="button" size="sm" disabled={publishing || saving} onClick={() => void handlePublish()}>
              {publishing ? <Loader2 className="size-3.5 animate-spin" /> : <Rocket className="size-3.5" />}
              {t("designer.publish")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Form Metadata Strip */}
      <Card>
        <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <Label className="text-xs mb-1">{t("designer.formCode")}</Label>
            <Input value={formCode} onChange={(e) => setFormCode(e.target.value)} dir="ltr" />
          </div>
          <div className="lg:col-span-2">
            <Label className="text-xs mb-1">{t("designer.titleFa")}</Label>
            <Input value={titleFa} onChange={(e) => setTitleFa(e.target.value)} />
          </div>
          <div className="lg:col-span-2">
            <Label className="text-xs mb-1">{t("designer.titleEn")}</Label>
            <Input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} dir="ltr" />
          </div>
          <div>
            <Label className="text-xs mb-1">{t("designer.expectedMinutes")}</Label>
            <Input
              type="number"
              value={expectedMinutes}
              onChange={(e) => setExpectedMinutes(e.target.value)}
              dir="ltr"
            />
          </div>
          <div className="lg:col-span-2">
            <Label className="text-xs mb-1">{t("designer.category")}</Label>
            <Combobox
              fullWidth
              options={categoryOptions}
              value={categoryId}
              dir={isFa ? "rtl" : "ltr"}
              onChange={setCategoryId}
            />
          </div>
          <div className="lg:col-span-2">
            <Label className="text-xs mb-1">{t("designer.department")}</Label>
            <Combobox
              fullWidth
              options={departmentOptions}
              value={departmentId}
              dir={isFa ? "rtl" : "ltr"}
              onChange={setDepartmentId}
            />
          </div>
          <div className="lg:col-span-2 flex flex-wrap items-center gap-4 pt-5">
            <Label className="flex items-center gap-2 cursor-pointer text-xs">
              <Switch checked={requiresApproval} onCheckedChange={setRequiresApproval} />
              <span>{t("designer.requiresApproval")}</span>
            </Label>
            <Label className="flex items-center gap-2 cursor-pointer text-xs">
              <Switch checked={preventDuplicates} onCheckedChange={setPreventDuplicates} />
              <span>{t("designer.preventDuplicates")}</span>
            </Label>
          </div>
        </CardContent>
      </Card>

      {/* Builder Mode Switcher */}
      <Tabs value={subTab} onValueChange={(v) => setSubTab(v as "canvas" | "rules" | "workflow")}>
        <TabsList>
          <TabsTrigger value="canvas">{t("designer.canvas")}</TabsTrigger>
          <TabsTrigger value="rules">
            {t("designer.conditionalRules")} ({rules.length})
          </TabsTrigger>
          <TabsTrigger value="workflow">
            {t("designer.workflowConfig")} ({wfSteps.length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : subTab === "canvas" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Palette */}
          <Card className="lg:col-span-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("designer.fieldPalette")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 max-h-[65dvh] overflow-y-auto">
              {PALETTE_GROUPS.map((grp) => (
                <div key={grp.groupEn} className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-muted-foreground">
                    {isFa ? grp.groupFa : grp.groupEn}
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-1.5">
                    {grp.items.map((item) => (
                      <Button
                        key={item.type}
                        type="button"
                        variant="outline"
                        size="xs"
                        className="justify-start text-[11px] h-7 px-2 truncate"
                        onClick={() => addFieldFromPalette(item.type, item.labelEn, item.labelFa)}
                      >
                        <Plus className="size-3 shrink-0" />
                        <span className="truncate">{isFa ? item.labelFa : item.labelEn}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Center Draggable Canvas */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">{t("designer.canvas")}</span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  const sKey = `section_${sections.length + 1}`;
                  pushHistory(
                    [
                      ...sections,
                      {
                        section_key: sKey,
                        title_en: `Section ${sections.length + 1}`,
                        title_fa: `بخش ${sections.length + 1}`,
                        columns: 2,
                        sort_order: sections.length + 1,
                      },
                    ],
                    fields,
                    rules
                  );
                  setSelectedSectionKey(sKey);
                }}
              >
                <Plus className="size-3.5" />
                {t("designer.addSection")}
              </Button>
            </div>

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              {sections.map((sec) => {
                const secFields = fields.filter((f) => (f.section_key || "main") === sec.section_key);
                const isActiveSec = selectedSectionKey === sec.section_key;
                return (
                  <Card
                    key={sec.section_key}
                    className={isActiveSec ? "border-primary/50" : undefined}
                    onClick={() => setSelectedSectionKey(sec.section_key)}
                  >
                    <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
                      <div className="grid grid-cols-2 gap-2 flex-1">
                        <Input
                          value={sec.title_fa}
                          className="h-7 text-xs"
                          onChange={(e) =>
                            setSections((prev) =>
                              prev.map((s) =>
                                s.section_key === sec.section_key ? { ...s, title_fa: e.target.value } : s
                              )
                            )
                          }
                        />
                        <Input
                          value={sec.title_en}
                          dir="ltr"
                          className="h-7 text-xs"
                          onChange={(e) =>
                            setSections((prev) =>
                              prev.map((s) =>
                                s.section_key === sec.section_key ? { ...s, title_en: e.target.value } : s
                              )
                            )
                          }
                        />
                      </div>
                      {sections.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            const fallback = sections.find((s) => s.section_key !== sec.section_key)!.section_key;
                            pushHistory(
                              sections.filter((s) => s.section_key !== sec.section_key),
                              fields.map((f) =>
                                f.section_key === sec.section_key ? { ...f, section_key: fallback } : f
                              ),
                              rules
                            );
                          }}
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <SortableContext
                        items={secFields.map((f) => f.field_key)}
                        strategy={verticalListSortingStrategy}
                      >
                        {secFields.length === 0 ? (
                          <div className="rounded-lg border border-dashed border-border py-5 text-center text-[11px] text-muted-foreground">
                            {isFa
                              ? "روی یکی از انواع فیلد در ستون کنار کلیک کنید تا به این بخش اضافه شود"
                              : "Click a field type on the left to add it to this section"}
                          </div>
                        ) : (
                          secFields.map((field) => (
                            <SortableFieldRow
                              key={field.field_key}
                              field={field}
                              isSelected={selectedFieldKey === field.field_key}
                              isFa={isFa}
                              onSelect={() => setSelectedFieldKey(field.field_key)}
                              onDuplicate={() => {
                                const dupKey = `${field.field_key}_copy_${Math.random().toString(36).slice(2, 5)}`;
                                const clone: FormFieldDef = { ...field, field_key: dupKey };
                                pushHistory(sections, [...fields, clone], rules);
                                setSelectedFieldKey(dupKey);
                              }}
                              onDelete={() => {
                                pushHistory(
                                  sections,
                                  fields.filter((f) => f.field_key !== field.field_key),
                                  rules
                                );
                                if (selectedFieldKey === field.field_key) setSelectedFieldKey(null);
                              }}
                              onMove={(dir) => {
                                const idx = fields.findIndex((f) => f.field_key === field.field_key);
                                const swapIdx = idx + dir;
                                if (swapIdx < 0 || swapIdx >= fields.length) return;
                                pushHistory(sections, arrayMove(fields, idx, swapIdx), rules);
                              }}
                            />
                          ))
                        )}
                      </SortableContext>
                    </CardContent>
                  </Card>
                );
              })}
            </DndContext>
          </div>

          {/* Right Properties Inspector */}
          <Card className="lg:col-span-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("designer.properties")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!selectedField ? (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  {isFa ? "یک فیلد را برای تنظیم انتخاب کنید" : "Select a field on the canvas to configure it"}
                </div>
              ) : (
                <>
                  <div>
                    <Label className="text-xs mb-1">{t("designer.fieldKey")}</Label>
                    <Input
                      value={selectedField.field_key}
                      dir="ltr"
                      onChange={(e) => updateSelectedField({ field_key: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs mb-1">{t("designer.labelFa")}</Label>
                      <Input
                        value={selectedField.label_fa}
                        onChange={(e) => updateSelectedField({ label_fa: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label className="text-xs mb-1">{t("designer.labelEn")}</Label>
                      <Input
                        value={selectedField.label_en}
                        dir="ltr"
                        onChange={(e) => updateSelectedField({ label_en: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs mb-1">{t("designer.width")}</Label>
                      <Combobox
                        fullWidth
                        value={selectedField.width}
                        options={[
                          { value: "full", label: "Full (12/12)" },
                          { value: "two_thirds", label: "2/3 (8/12)" },
                          { value: "half", label: "Half (6/12)" },
                          { value: "third", label: "1/3 (4/12)" },
                          { value: "quarter", label: "1/4 (3/12)" },
                        ]}
                        onChange={(w) => updateSelectedField({ width: (w as FieldWidth) || "full" })}
                      />
                    </div>
                    <div>
                      <Label className="text-xs mb-1">{isFa ? "بخش" : "Section"}</Label>
                      <Combobox
                        fullWidth
                        value={selectedField.section_key || sections[0]?.section_key || "main"}
                        options={sections.map((s) => ({
                          value: s.section_key,
                          label: isFa ? s.title_fa : s.title_en,
                        }))}
                        onChange={(sk) => updateSelectedField({ section_key: sk })}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-5 pt-1">
                    <Label className="flex items-center gap-2 text-xs cursor-pointer">
                      <Switch
                        checked={selectedField.required}
                        onCheckedChange={(c) => updateSelectedField({ required: Boolean(c) })}
                      />
                      <span>{t("designer.required")}</span>
                    </Label>
                    <Label className="flex items-center gap-2 text-xs cursor-pointer">
                      <Switch
                        checked={selectedField.readonly}
                        onCheckedChange={(c) => updateSelectedField({ readonly: Boolean(c) })}
                      />
                      <span>{t("designer.readonly")}</span>
                    </Label>
                  </div>

                  {selectedField.field_type === "calculated" && (
                    <div>
                      <Label className="text-xs mb-1">{t("designer.formula")}</Label>
                      <Input
                        value={selectedField.calculation_formula || ""}
                        placeholder="SUM(items.amount) * 1.1"
                        dir="ltr"
                        onChange={(e) => updateSelectedField({ calculation_formula: e.target.value })}
                      />
                    </div>
                  )}

                  {["single_select", "multi_select", "radio_group", "checkbox"].includes(
                    selectedField.field_type
                  ) && (
                    <div>
                      <Label className="text-xs mb-1">{t("designer.optionsList")}</Label>
                      <Textarea
                        rows={4}
                        dir="ltr"
                        value={(selectedField.options?.items || [])
                          .map((o) => `${o.value}:${o.label_en}:${o.label_fa}`)
                          .join("\n")}
                        onChange={(e) => {
                          const items = e.target.value
                            .split("\n")
                            .map((line) => line.trim())
                            .filter(Boolean)
                            .map((line) => {
                              const [v, en, fa] = line.split(":");
                              return {
                                value: (v || "opt").trim(),
                                label_en: (en || v || "Option").trim(),
                                label_fa: (fa || en || v || "گزینه").trim(),
                              };
                            });
                          updateSelectedField({ options: { ...(selectedField.options || {}), items } });
                        }}
                      />
                    </div>
                  )}

                  {selectedField.field_type === "repeating_table" && (
                    <div>
                      <Label className="text-xs mb-1">
                        {isFa ? "ستون‌های جدول (key:EN:FA:text|number)" : "Columns (key:EN:FA:text|number)"}
                      </Label>
                      <Textarea
                        rows={4}
                        dir="ltr"
                        value={(selectedField.table_columns || [])
                          .map((c) => `${c.key}:${c.label_en}:${c.label_fa}:${c.type}`)
                          .join("\n")}
                        onChange={(e) => {
                          const cols = e.target.value
                            .split("\n")
                            .map((line) => line.trim())
                            .filter(Boolean)
                            .map((line) => {
                              const [k, en, fa, tp] = line.split(":");
                              return {
                                key: (k || "col").trim(),
                                label_en: (en || k || "Column").trim(),
                                label_fa: (fa || en || k || "ستون").trim(),
                                type: (tp?.trim() === "number" ? "number" : "text") as "text" | "number",
                              };
                            });
                          updateSelectedField({ table_columns: cols });
                        }}
                      />
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      ) : subTab === "rules" ? (
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm">{t("designer.conditionalRules")}</CardTitle>
              <CardDescription className="text-xs">
                {isFa
                  ? "قوانین شرطی امن بدون نیاز به کدنویسی (نمایش، اجباری کردن، محاسبه و مقداردهی)"
                  : "Safe declarative rules without JavaScript"}
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                const firstKey = fields[0]?.field_key || "";
                const newRule: FormRuleDef = {
                  rule_name: `Rule ${rules.length + 1}`,
                  rule_type: "visibility",
                  trigger_conditions: {
                    logic: "AND",
                    conditions: [{ field: firstKey, op: "equals", value: "" }],
                  },
                  actions: [{ target_field: firstKey, action: "show" }],
                  priority: rules.length + 1,
                  is_active: true,
                };
                pushHistory(sections, fields, [...rules, newRule]);
              }}
            >
              <Plus className="size-4" />
              {t("designer.addRule")}
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {rules.map((r, rIdx) => {
              const cond = r.trigger_conditions?.conditions?.[0] || {
                field: fields[0]?.field_key || "",
                op: "equals" as const,
                value: "",
              };
              const act = r.actions?.[0] || { target_field: fields[0]?.field_key || "", action: "show" as const };
              const fieldOpts = fields.map((f) => ({
                value: f.field_key,
                label: isFa ? f.label_fa : f.label_en,
              }));
              return (
                <div
                  key={rIdx}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end rounded-lg border border-border p-3 bg-muted/20"
                >
                  <div className="md:col-span-2">
                    <Label className="text-[11px] mb-1">{isFa ? "وقتی فیلد" : "When Field"}</Label>
                    <Combobox
                      fullWidth
                      options={fieldOpts}
                      value={cond.field}
                      onChange={(fKey) => {
                        const next = [...rules];
                        next[rIdx] = {
                          ...r,
                          trigger_conditions: {
                            logic: "AND",
                            conditions: [{ ...cond, field: fKey }],
                          },
                        };
                        setRules(next);
                      }}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-[11px] mb-1">{isFa ? "شرط" : "Condition"}</Label>
                    <Combobox
                      fullWidth
                      value={cond.op}
                      options={[
                        { value: "equals", label: "=" },
                        { value: "not_equals", label: "!=" },
                        { value: "contains", label: "Contains" },
                        { value: "gt", label: ">" },
                        { value: "lt", label: "<" },
                        { value: "is_not_empty", label: "Not Empty" },
                      ]}
                      onChange={(op) => {
                        const next = [...rules];
                        next[rIdx] = {
                          ...r,
                          trigger_conditions: {
                            logic: "AND",
                            conditions: [{ ...cond, op: op as typeof cond.op }],
                          },
                        };
                        setRules(next);
                      }}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-[11px] mb-1">{isFa ? "مقدار" : "Value"}</Label>
                    <Input
                      value={String(cond.value ?? "")}
                      onChange={(e) => {
                        const next = [...rules];
                        next[rIdx] = {
                          ...r,
                          trigger_conditions: {
                            logic: "AND",
                            conditions: [{ ...cond, value: e.target.value }],
                          },
                        };
                        setRules(next);
                      }}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-[11px] mb-1">{isFa ? "عملیات" : "Action"}</Label>
                    <Combobox
                      fullWidth
                      value={act.action}
                      options={[
                        { value: "show", label: "Show" },
                        { value: "hide", label: "Hide" },
                        { value: "require", label: "Make Required" },
                        { value: "readonly", label: "Read-only" },
                        { value: "set_value", label: "Set Value" },
                      ]}
                      onChange={(action) => {
                        const next = [...rules];
                        next[rIdx] = { ...r, actions: [{ ...act, action: action as typeof act.action }] };
                        setRules(next);
                      }}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <Label className="text-[11px] mb-1">{isFa ? "فیلد هدف" : "Target Field"}</Label>
                    <Combobox
                      fullWidth
                      options={fieldOpts}
                      value={act.target_field}
                      onChange={(target_field) => {
                        const next = [...rules];
                        next[rIdx] = { ...r, actions: [{ ...act, target_field }] };
                        setRules(next);
                      }}
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setRules(rules.filter((_, i) => i !== rIdx))}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm">{t("designer.workflowConfig")}</CardTitle>
              <CardDescription className="text-xs">
                {isFa
                  ? "پیکربندی مراحل تأیید چندمرحله‌ای، موازی یا مبتنی بر واحد/نقش"
                  : "Configure single/multi-step, role, department manager, or user approvals"}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setWfSteps((prev) => [
                    ...prev,
                    {
                      step_order: prev.length + 1,
                      step_key: `step_${prev.length + 1}`,
                      name_en: `Approval Step ${prev.length + 1}`,
                      name_fa: `مرحله تأیید ${prev.length + 1}`,
                      approval_mode: "sequential",
                      assignee_type: "department_manager",
                      allow_delegation: true,
                      require_comment_on_reject: true,
                    },
                  ])
                }
              >
                <Plus className="size-4" />
                {t("designer.addStep")}
              </Button>
              <Button type="button" size="sm" onClick={() => void handleSaveWorkflow()}>
                <Save className="size-4" />
                {t("designer.saveDraft")}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Label className="flex items-center gap-2 text-xs cursor-pointer">
              <Switch checked={wfAllowSelf} onCheckedChange={setWfAllowSelf} />
              <span>
                {isFa ? "مجوز تأیید درخواست توسط خود متقاضی (پیش‌فرض مسدود)" : "Allow self-approval (blocked by default)"}
              </span>
            </Label>

            {wfSteps.map((step, sIdx) => (
              <div
                key={sIdx}
                className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end rounded-lg border border-border p-3"
              >
                <div className="md:col-span-3">
                  <Label className="text-[11px] mb-1">{t("designer.labelFa")}</Label>
                  <Input
                    value={step.name_fa}
                    onChange={(e) => {
                      const next = [...wfSteps];
                      next[sIdx] = { ...step, name_fa: e.target.value };
                      setWfSteps(next);
                    }}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label className="text-[11px] mb-1">{t("designer.labelEn")}</Label>
                  <Input
                    value={step.name_en}
                    dir="ltr"
                    onChange={(e) => {
                      const next = [...wfSteps];
                      next[sIdx] = { ...step, name_en: e.target.value };
                      setWfSteps(next);
                    }}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label className="text-[11px] mb-1">{isFa ? "حالت" : "Mode"}</Label>
                  <Combobox
                    fullWidth
                    value={step.approval_mode}
                    options={[
                      { value: "sequential", label: "Sequential" },
                      { value: "parallel_all", label: "Parallel All" },
                      { value: "parallel_any", label: "Parallel Any" },
                    ]}
                    onChange={(v) => {
                      const next = [...wfSteps];
                      next[sIdx] = { ...step, approval_mode: v as WorkflowStepDef["approval_mode"] };
                      setWfSteps(next);
                    }}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label className="text-[11px] mb-1">{isFa ? "تأییدکننده" : "Assignee"}</Label>
                  <Combobox
                    fullWidth
                    value={step.assignee_type}
                    options={[
                      { value: "department_manager", label: "Department Manager" },
                      { value: "specific_user", label: "Specific User" },
                      { value: "role", label: "Role" },
                      { value: "form_owner", label: "Form Owner" },
                      { value: "requester_manager", label: "Requester Manager" },
                    ]}
                    onChange={(v) => {
                      const next = [...wfSteps];
                      next[sIdx] = { ...step, assignee_type: v as WorkflowStepDef["assignee_type"] };
                      setWfSteps(next);
                    }}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label className="text-[11px] mb-1">{isFa ? "شناسه / نقش" : "User / Role Value"}</Label>
                  {step.assignee_type === "specific_user" ? (
                    <Combobox
                      fullWidth
                      value={step.assignee_value || ""}
                      options={(bootstrap?.employees || []).map((e) => ({
                        value: e.id,
                        label: isFa ? e.fullNameFa || e.fullName || e.id : e.fullName || e.id,
                      }))}
                      onChange={(v) => {
                        const next = [...wfSteps];
                        next[sIdx] = { ...step, assignee_value: v };
                        setWfSteps(next);
                      }}
                    />
                  ) : (
                    <Input
                      value={step.assignee_value || ""}
                      placeholder="hr_manager / admin"
                      dir="ltr"
                      onChange={(e) => {
                        const next = [...wfSteps];
                        next[sIdx] = { ...step, assignee_value: e.target.value };
                        setWfSteps(next);
                      }}
                    />
                  )}
                </div>
                <div className="md:col-span-1 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setWfSteps(wfSteps.filter((_, i) => i !== sIdx))}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Designer Live Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[90dvh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-5 py-4 border-b border-border shrink-0">
            <DialogTitle>{t("designer.preview")}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-5 bg-slate-100 dark:bg-slate-900">
            <PrintableFormDocument
              form={previewDetail}
              values={{}}
              visibility={{}}
              docLocale={isFa ? "fa" : "en"}
              paperSize="A4"
              orientation="portrait"
              employees={bootstrap?.employees || []}
              departments={bootstrap?.departments || []}
            />
          </div>
          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 shrink-0">
            <Button type="button" variant="outline" onClick={() => setPreviewOpen(false)}>
              {isFa ? "بستن" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
