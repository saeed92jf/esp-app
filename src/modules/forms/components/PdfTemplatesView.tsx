"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FileCode2, FileUp, Loader2, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type { DocumentTemplateDef, FormDetail, FormSummary } from "../types/forms.types";
import { inspectPdfAcroformFields } from "../utils/pdf-client";

export function PdfTemplatesView() {
  const t = useTranslations("Forms");
  const { isFa, canDesignForms, localized } = useFormsContext();

  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState<DocumentTemplateDef[]>([]);
  const [formsList, setFormsList] = useState<FormSummary[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string>("");
  const [selectedFormDetail, setSelectedFormDetail] = useState<FormDetail | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");

  const [templateType, setTemplateType] = useState<"html_pdf" | "fillable_pdf">("html_pdf");
  const [code, setCode] = useState("TPL-ESP-DEFAULT");
  const [nameEn, setNameEn] = useState("Standard Euroslot ISO Header PDF");
  const [nameFa, setNameFa] = useState("قالب استاندارد اسناد یورواسلات پارس");
  const [paperSize, setPaperSize] = useState<"A4" | "A5" | "Letter">("A4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [fontFamily, setFontFamily] = useState("Shabnam, Inter, sans-serif");
  const [fontSizePt, setFontSizePt] = useState("10");
  const [direction, setDirection] = useState<"auto" | "rtl" | "ltr">("auto");
  const [marginTop, setMarginTop] = useState("16");
  const [marginBottom, setMarginBottom] = useState("16");
  const [marginLeft, setMarginLeft] = useState("14");
  const [marginRight, setMarginRight] = useState("14");
  const [companyTitle, setCompanyTitle] = useState("EUROSLOT PARS CO.");
  const [footerNote, setFooterNote] = useState("Controlled Organizational Document — ESP CORE");
  const [showLogo, setShowLogo] = useState(true);
  const [showHistory, setShowHistory] = useState(true);
  const [showPageNumbers, setShowPageNumbers] = useState(true);
  const [flattenAcroform, setFlattenAcroform] = useState(true);
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({});
  const [acroFields, setAcroFields] = useState<Array<{ pdf_field_name: string; field_type: string }>>([]);

  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const pdfFileRef = useRef<HTMLInputElement | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tpls, frms] = await Promise.all([
        FormsService.listTemplates(),
        FormsService.listForms({ limit: 300, sort: "code" }),
      ]);
      setTemplates(tpls);
      setFormsList(frms.items);
      if (tpls.length > 0 && !selectedTemplateId) {
        const first = tpls[0];
        setSelectedTemplateId(first.id);
        setSelectedFormId(first.form_id || "");
        setCode(first.code);
        setNameEn(first.name_en);
        setNameFa(first.name_fa);
        setTemplateType(first.template_type);
        setAcroFields(first.acroform_fields || []);
        const ver = first.versions[0];
        if (ver) {
          setPaperSize(ver.paper_size);
          setOrientation(ver.orientation);
          setFontFamily(ver.font_family);
          setFontSizePt(String(ver.font_size_pt));
          setDirection(ver.direction);
          setMarginTop(String(ver.margins?.top ?? 16));
          setMarginBottom(String(ver.margins?.bottom ?? 16));
          setMarginLeft(String(ver.margins?.left ?? 14));
          setMarginRight(String(ver.margins?.right ?? 14));
          setCompanyTitle(String(ver.header_config?.company_title || "EUROSLOT PARS CO."));
          setFooterNote(String(ver.footer_config?.note || ""));
          setShowLogo(ver.header_config?.show_logo !== false);
          setShowHistory(ver.footer_config?.show_history !== false);
          setShowPageNumbers(ver.footer_config?.show_page_numbers !== false);
          setFieldMapping(ver.field_mapping || {});
          setFlattenAcroform(ver.flatten_acroform);
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load PDF templates");
    } finally {
      setLoading(false);
    }
  }, [selectedTemplateId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedFormId) {
      setSelectedFormDetail(null);
      return;
    }
    FormsService.getFormDetail(selectedFormId)
      .then(setSelectedFormDetail)
      .catch(() => setSelectedFormDetail(null));
  }, [selectedFormId]);

  const templateOptions = useMemo<ComboboxOption[]>(() => {
    return [
      { value: "__new__", label: isFa ? "+ قالب جدید" : "+ New Template" },
      ...templates.map((tpl) => ({
        value: tpl.id,
        label: localized(tpl.name_en, tpl.name_fa),
        badge: tpl.code,
      })),
    ];
  }, [templates, isFa, localized]);

  const formOptions = useMemo<ComboboxOption[]>(() => {
    return [
      { value: "", label: isFa ? "قالب عمومی (پیش‌فرض کل سیستم)" : "Global Default Template" },
      ...formsList.map((f) => ({
        value: f.id,
        label: localized(f.title_en, f.title_fa),
        badge: f.code,
      })),
    ];
  }, [formsList, isFa, localized]);

  const mappingTargetOptions = useMemo<ComboboxOption[]>(() => {
    const formFields =
      (selectedFormDetail?.published_version || selectedFormDetail?.active_version)?.fields || [];
    return [
      { value: "", label: isFa ? "بدون نگاشت" : "Unmapped" },
      { value: "__submission_number", label: "Submission Number" },
      { value: "__applicant_name", label: "Applicant Name" },
      { value: "__department_name", label: "Department Name" },
      { value: "__submitted_at", label: "Submission Date" },
      ...formFields.map((f) => ({
        value: f.field_key,
        label: `${localized(f.label_en, f.label_fa)} (${f.field_key})`,
      })),
    ];
  }, [selectedFormDetail, isFa, localized]);

  const selectTemplate = (tplId: string) => {
    if (tplId === "__new__") {
      setSelectedTemplateId("");
      setCode(`TPL-${Math.floor(100 + Math.random() * 899)}`);
      setNameEn("Custom Print Template");
      setNameFa("قالب چاپی اختصاصی");
      setAcroFields([]);
      setFieldMapping({});
      return;
    }
    const found = templates.find((x) => x.id === tplId);
    if (!found) return;
    setSelectedTemplateId(found.id);
    setSelectedFormId(found.form_id || "");
    setCode(found.code);
    setNameEn(found.name_en);
    setNameFa(found.name_fa);
    setTemplateType(found.template_type);
    setAcroFields(found.acroform_fields || []);
    const ver = found.versions[0];
    if (ver) {
      setPaperSize(ver.paper_size);
      setOrientation(ver.orientation);
      setFontFamily(ver.font_family);
      setFontSizePt(String(ver.font_size_pt));
      setDirection(ver.direction);
      setFieldMapping(ver.field_mapping || {});
      setFlattenAcroform(ver.flatten_acroform);
    }
  };

  const handleSaveTemplate = async () => {
    setSaving(true);
    try {
      const saved = await FormsService.saveTemplate({
        id: selectedTemplateId || undefined,
        form_id: selectedFormId || null,
        code: code.trim(),
        name_en: nameEn.trim(),
        name_fa: nameFa.trim(),
        template_type: templateType,
        paper_size: paperSize,
        orientation,
        margins: {
          top: Number(marginTop) || 16,
          right: Number(marginRight) || 14,
          bottom: Number(marginBottom) || 16,
          left: Number(marginLeft) || 14,
        },
        font_family: fontFamily,
        font_size_pt: Number(fontSizePt) || 10,
        direction,
        header_config: { company_title: companyTitle, show_logo: showLogo },
        footer_config: {
          note: footerNote,
          show_history: showHistory,
          show_page_numbers: showPageNumbers,
        },
        field_mapping: fieldMapping,
        flatten_acroform: flattenAcroform,
        publish: true,
      });
      setSelectedTemplateId(saved.id);
      toast.success(isFa ? "قالب PDF ذخیره و منتشر شد" : "PDF template saved");
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save template");
    } finally {
      setSaving(false);
    }
  };

  const handleAcroformUpload = async (file: File) => {
    setUploadingPdf(true);
    try {
      // Immediate client inspection via pdf-lib
      const inspected = await inspectPdfAcroformFields(file);
      const uploaded = await FormsService.uploadAcroformTemplate({
        file,
        code: code.trim() || `ACRO-${Date.now()}`,
        name_en: nameEn.trim() || file.name,
        name_fa: nameFa.trim() || file.name,
        form_id: selectedFormId || undefined,
      });
      setSelectedTemplateId(uploaded.id);
      setTemplateType("fillable_pdf");
      setAcroFields(uploaded.acroform_fields || []);
      toast.success(
        isFa
          ? `فایل PDF آپلود شد (${inspected.pageCount} صفحه، ${uploaded.acroform_fields.length} فیلد پرشونده)`
          : `AcroForm PDF uploaded (${inspected.pageCount} pages, ${uploaded.acroform_fields.length} fields)`
      );
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "PDF upload failed");
    } finally {
      setUploadingPdf(false);
    }
  };

  if (!canDesignForms) {
    return (
      <Card>
        <CardContent className="py-14 text-center text-sm text-muted-foreground">
          {isFa
            ? "مدیریت قالب‌های PDF فقط برای مدیران فرم‌ها مجاز است."
            : "PDF Template Designer is restricted to Form Administrators."}
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }

  return (
    <div className="space-y-4">
      <input
        ref={pdfFileRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleAcroformUpload(f);
          e.target.value = "";
        }}
      />

      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <FileCode2 className="size-4 text-primary" />
              {t("nav.templates")}
            </CardTitle>
            <CardDescription className="text-xs">{t("templates.emptyDesc")}</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploadingPdf}
              onClick={() => pdfFileRef.current?.click()}
            >
              {uploadingPdf ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
              {t("templates.uploadAcroform")}
            </Button>
            <Button type="button" size="sm" disabled={saving} onClick={() => void handleSaveTemplate()}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {t("templates.createTemplate")}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <Label className="text-xs mb-1">{isFa ? "انتخاب قالب" : "Select Template"}</Label>
            <Combobox fullWidth options={templateOptions} value={selectedTemplateId} onChange={selectTemplate} />
          </div>
          <div>
            <Label className="text-xs mb-1">{t("designer.selectForm")}</Label>
            <Combobox fullWidth options={formOptions} value={selectedFormId} onChange={setSelectedFormId} />
          </div>
          <div>
            <Label className="text-xs mb-1">{t("templates.templateType")}</Label>
            <Combobox
              fullWidth
              value={templateType}
              options={[
                { value: "html_pdf", label: t("templates.htmlPdf") },
                { value: "fillable_pdf", label: t("templates.fillablePdf") },
              ]}
              onChange={(v) => setTemplateType((v as "html_pdf" | "fillable_pdf") || "html_pdf")}
            />
          </div>
          <div>
            <Label className="text-xs mb-1">{isFa ? "کد قالب" : "Template Code"}</Label>
            <Input value={code} onChange={(e) => setCode(e.target.value)} dir="ltr" />
          </div>
          <div>
            <Label className="text-xs mb-1">{t("designer.titleFa")}</Label>
            <Input value={nameFa} onChange={(e) => setNameFa(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs mb-1">{t("designer.titleEn")}</Label>
            <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} dir="ltr" />
          </div>
          <div>
            <Label className="text-xs mb-1">{t("filler.paperSize")}</Label>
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
          <div>
            <Label className="text-xs mb-1">{t("filler.orientation")}</Label>
            <Combobox
              fullWidth
              value={orientation}
              options={[
                { value: "portrait", label: t("filler.portrait") },
                { value: "landscape", label: t("filler.landscape") },
              ]}
              onChange={(v) => setOrientation((v as "portrait" | "landscape") || "portrait")}
            />
          </div>
        </CardContent>
      </Card>

      {templateType === "html_pdf" ? (
        <Card>
          <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-xs mb-1">{t("templates.fontFamily")}</Label>
              <Combobox
                fullWidth
                value={fontFamily}
                options={[
                  { value: "Shabnam, Inter, sans-serif", label: "Shabnam + Inter (Bilingual)" },
                  { value: "Shabnam, sans-serif", label: "Shabnam (Persian)" },
                  { value: "Inter, sans-serif", label: "Inter (English)" },
                ]}
                onChange={setFontFamily}
              />
            </div>
            <div>
              <Label className="text-xs mb-1">{t("templates.fontSize")}</Label>
              <Input type="number" value={fontSizePt} onChange={(e) => setFontSizePt(e.target.value)} dir="ltr" />
            </div>
            <div>
              <Label className="text-xs mb-1">{t("templates.direction")}</Label>
              <Combobox
                fullWidth
                value={direction}
                options={[
                  { value: "auto", label: "Auto (By Locale)" },
                  { value: "rtl", label: "RTL" },
                  { value: "ltr", label: "LTR" },
                ]}
                onChange={(v) => setDirection((v as "auto" | "rtl" | "ltr") || "auto")}
              />
            </div>
            <div>
              <Label className="text-xs mb-1">{t("templates.companyTitle")}</Label>
              <Input value={companyTitle} onChange={(e) => setCompanyTitle(e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs mb-1">{t("templates.footerNote")}</Label>
              <Input value={footerNote} onChange={(e) => setFooterNote(e.target.value)} />
            </div>
            <div className="md:col-span-3 flex flex-wrap gap-6 pt-1">
              <Label className="flex items-center gap-2 text-xs cursor-pointer">
                <Switch checked={showLogo} onCheckedChange={setShowLogo} />
                <span>{t("templates.showLogo")}</span>
              </Label>
              <Label className="flex items-center gap-2 text-xs cursor-pointer">
                <Switch checked={showHistory} onCheckedChange={setShowHistory} />
                <span>{t("templates.showHistory")}</span>
              </Label>
              <Label className="flex items-center gap-2 text-xs cursor-pointer">
                <Switch checked={showPageNumbers} onCheckedChange={setShowPageNumbers} />
                <span>{t("templates.showPageNumbers")}</span>
              </Label>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm">{t("templates.acroformMapping")}</CardTitle>
              <CardDescription className="text-xs">
                {acroFields.length} AcroForm fields detected
              </CardDescription>
            </div>
            <Label className="flex items-center gap-2 text-xs cursor-pointer">
              <Switch checked={flattenAcroform} onCheckedChange={setFlattenAcroform} />
              <span>{t("templates.flattenPdf")}</span>
            </Label>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {acroFields.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {t("templates.emptyTitle")}
              </div>
            ) : (
              acroFields.map((af) => (
                <div
                  key={af.pdf_field_name}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center rounded-lg border border-border px-3 py-2"
                >
                  <div className="md:col-span-5 flex items-center gap-2 min-w-0">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {af.field_type}
                    </Badge>
                    <span className="font-mono text-xs font-medium truncate">{af.pdf_field_name}</span>
                  </div>
                  <div className="md:col-span-7">
                    <Combobox
                      fullWidth
                      options={mappingTargetOptions}
                      value={fieldMapping[af.pdf_field_name] || ""}
                      onChange={(formFieldKey) =>
                        setFieldMapping((prev) => ({ ...prev, [af.pdf_field_name]: formFieldKey }))
                      }
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
