"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import {
  AlertTriangle,
  Atom,
  Binary,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Filter,
  Layers,
  RotateCcw,
  Shapes,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  assembleCompositeItemCode,
  queryFormCascadingOptions,
  queryMaterialCascadingOptions,
  queryProductCascadingOptions,
} from "@/lib/coding-engine";
import { CODING_COMBO_LABELS, parseDefaultDetailForms, tokenizeMaterialForm } from "@/modules/esp-coding/utils/coding-standards";
import { CodingGuideDialog } from "./CodingGuideDialog";
import type { CodingDataset } from "@/types/coding";

export function CodingWorkbench() {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [dataset, setDataset] = useState<CodingDataset>({
    products: [],
    mtoDimensions: [],
    forms: [],
    materials: [],
  });
  const [selectedMtoDimValue, setSelectedMtoDimValue] = useState("");
  const [loading, setLoading] = useState(true);

  // Product selection
  const [prodCat, setProdCat] = useState("");
  const [intProd, setIntProd] = useState("");
  const [prodType, setProdType] = useState("");
  const [shape, setShape] = useState("");
  const [subType, setSubType] = useState("");
  const [liftSize, setLiftSize] = useState("");
  const [thk, setThk] = useState("");

  // Form / MTO selection & dimensions
  const [genForm, setGenForm] = useState("");
  const [catForm, setCatForm] = useState("");
  const [subForm, setSubForm] = useState("");
  const [dim1, setDim1] = useState("10");
  const [dim2, setDim2] = useState("1500");
  const [dim3, setDim3] = useState("6000");

  // Material selection
  const [linkFormToMat, setLinkFormToMat] = useState(true);
  const [basicMat, setBasicMat] = useState("");
  const [subMat, setSubMat] = useState("");
  const [groupMat, setGroupMat] = useState("");
  const [spec, setSpec] = useState("");
  const [grade, setGrade] = useState("");
  const [classVal, setClassVal] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/esp-coding/dataset")
      .then((r) => r.json())
      .then((data: CodingDataset) => {
        if (!active || !data?.products) return;
        setDataset(data);

        // Initialize sensible defaults from first rows
        if (data.products.length > 0) {
          const p0 = data.products[0];
          setProdCat(p0.productionCategory);
          setIntProd(p0.internalProduct);
          setProdType(p0.productType);
          setShape(p0.shape);
          setSubType(p0.type);
          setLiftSize(p0.liftHoleSize);
          setThk(p0.thk);
        }
        if (data.forms.length > 0) {
          const f0 = data.forms[0];
          setGenForm(f0.generalForm);
          setCatForm(f0.categoryForm);
          setSubForm(f0.subForm);
        }
        if (data.materials.length > 0) {
          const m0 = data.materials[0];
          setBasicMat(m0.basicMaterial);
          setSubMat(m0.subMaterial);
          setGroupMat(m0.groupMat1 || m0.groupMat);
          setSpec(m0.spec);
          setGrade(m0.grade);
          setClassVal(m0.classVal || "--");
        }
      })
      .catch((err) => {
        console.error("Failed to load coding dataset:", err);
        toast.error(isRtl ? "خطا در بارگذاری داده‌های کدگذاری" : "Failed to load coding dataset");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isRtl]);

  // 1. Cascading Product Options
  const prodQuery = useMemo(
    () =>
      queryProductCascadingOptions(dataset.products, {
        productionCategory: prodCat,
        internalProduct: intProd,
        productType: prodType,
        shape,
        type: subType,
        liftHoleSize: liftSize,
        thk,
      }),
    [dataset.products, prodCat, intProd, prodType, shape, subType, liftSize, thk]
  );

  const selectedProductRow = prodQuery.matchingRows[0] || null;

  const allowedMtoDimensions = useMemo(() => {
    if (!selectedProductRow?.fullProductCode || !dataset.mtoDimensions?.length) return [];
    return dataset.mtoDimensions.filter(
      (m) => m.fullProductCode === selectedProductRow.fullProductCode
    );
  }, [dataset.mtoDimensions, selectedProductRow]);

  useEffect(() => {
    if (allowedMtoDimensions.length > 0) {
      setSelectedMtoDimValue(allowedMtoDimensions[0].allowedValue);
    } else {
      setSelectedMtoDimValue("");
    }
  }, [allowedMtoDimensions]);

  // 2. Cascading Form / MTO Options
  const formQuery = useMemo(
    () =>
      queryFormCascadingOptions(dataset.forms, {
        generalForm: genForm,
        categoryForm: catForm,
        subForm,
      }),
    [dataset.forms, genForm, catForm, subForm]
  );

  const selectedFormRow = formQuery.matchingRows[0] || null;

  // Prefill DefaultDetailForms when Form selection changes
  useEffect(() => {
    if (!selectedFormRow) return;
    const defs = parseDefaultDetailForms(selectedFormRow);
    if (defs[0]) setDim1(defs[0]);
    if (defs[1]) setDim2(defs[1]);
    if (defs[2]) setDim3(defs[2]);
  }, [selectedFormRow]);

  // 3. Cascading Material Options
  const formTokens = useMemo(
    () => (linkFormToMat && selectedFormRow ? tokenizeMaterialForm(selectedFormRow.materialForm) : []),
    [linkFormToMat, selectedFormRow]
  );

  const matQuery = useMemo(
    () =>
      queryMaterialCascadingOptions(
        dataset.materials,
        {
          basicMaterial: basicMat,
          subMaterial: subMat,
          groupMat,
          spec,
          grade,
          classVal,
        },
        formTokens
      ),
    [dataset.materials, basicMat, subMat, groupMat, spec, grade, classVal, formTokens]
  );

  const selectedMaterialRow = matQuery.matchingRows[0] || null;

  // 4. Composite Code & Validation
  const composite = useMemo(
    () =>
      assembleCompositeItemCode({
        product: selectedProductRow,
        form: selectedFormRow,
        material: selectedMaterialRow,
        formDimensions: {
          thkValue: dim1,
          widthValue: dim2,
          lengthValue: dim3,
          isLengthMode: true,
          specDim1: dim1,
          specDim2: dim2,
          specDim3: dim3,
        },
        allProducts: dataset.products,
        allMaterials: dataset.materials,
      }),
    [
      selectedProductRow,
      selectedFormRow,
      selectedMaterialRow,
      dim1,
      dim2,
      dim3,
      dataset.products,
      dataset.materials,
    ]
  );

  const copyText = (val: string, label: string) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    toast.success(isRtl ? `${label} کپی شد` : `${label} copied`);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      compositeCode: composite.compositeCode,
      productCode: composite.productCode,
      formCode: composite.formCode,
      materialCode: composite.materialCode,
      product: selectedProductRow,
      form: selectedFormRow,
      material: selectedMaterialRow,
      warnings: composite.warnings,
      errors: composite.errors,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `esp-coding-${composite.productCode || "item"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const headers = [
      "Composite_Code",
      "Product_Code",
      "Form_Code",
      "Material_Code",
      "ESP_Type",
      "Production_Category",
      "Internal_Product",
      "Product_Type",
      "MtoDoc",
      "MtoFormat",
      "MAT_ID",
      "SPEC",
      "GRADE",
      "UNS",
    ];
    const row = [
      composite.compositeCode,
      composite.productCode,
      composite.formCode,
      composite.materialCode,
      selectedProductRow?.espType || "",
      selectedProductRow?.productionCategory || "",
      selectedProductRow?.internalProduct || "",
      selectedProductRow?.productType || "",
      selectedFormRow?.mtoDoc || "",
      selectedFormRow?.mtoFormat || "",
      selectedMaterialRow?.matId || "",
      selectedMaterialRow?.spec || "",
      selectedMaterialRow?.grade || "",
      selectedMaterialRow?.uns || "",
    ].map((c) => `"${String(c).replace(/"/g, '""')}"`);

    const blob = new Blob(["\uFEFF" + headers.join(",") + "\n" + row.join(",")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `esp-coding-${composite.productCode || "item"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    if (dataset.products[0]) {
      const p0 = dataset.products[0];
      setProdCat(p0.productionCategory);
      setIntProd(p0.internalProduct);
      setProdType(p0.productType);
      setShape(p0.shape);
      setSubType(p0.type);
      setLiftSize(p0.liftHoleSize);
      setThk(p0.thk);
    }
    if (dataset.forms[0]) {
      const f0 = dataset.forms[0];
      setGenForm(f0.generalForm);
      setCatForm(f0.categoryForm);
      setSubForm(f0.subForm);
    }
    if (dataset.materials[0]) {
      const m0 = dataset.materials[0];
      setBasicMat(m0.basicMaterial);
      setSubMat(m0.subMaterial);
      setGroupMat(m0.groupMat1 || m0.groupMat);
      setSpec(m0.spec);
      setGrade(m0.grade);
      setClassVal(m0.classVal || "--");
    }
  };

  // Dynamic dimension labels for Form & MTO based on selected General/Category Form
  const dynamicFormDimLabels = useMemo(() => {
    const gf = genForm;
    const cf = catForm;
    if (gf === "Flat Form" && cf === "Perforated Sheet") {
      return {
        d1: isRtl ? "نوع گام (Pitch Type)" : "Pitch Type",
        d2: isRtl ? "قطر سوراخ (Hole mm)" : "Hole Size (mm)",
        d3: isRtl ? "گام سوراخ (Pitch mm)" : "Pitch Size (mm)",
      };
    }
    if (gf === "Flat Form") {
      return {
        d1: isRtl ? "ضخامت (Thickness mm)" : "Thickness (mm)",
        d2: isRtl ? "عرض (Width mm)" : "Width (mm)",
        d3: isRtl ? "طول (Length mm)" : "Length (mm)",
      };
    }
    if (gf === "Forge Form") {
      return {
        d1: isRtl ? "سایز نامی (NPS)" : "Nominal Size (NPS)",
        d2: isRtl ? "نوع فلنج / فورج" : "Flange / Forge Type",
        d3: isRtl ? "کلاس فشار (Class)" : "Rating Class",
      };
    }
    if (gf === "Cylinder Form") {
      return {
        d1: isRtl ? "سایز / قطر (NPS / OD)" : "Pipe Size (NPS / OD)",
        d2: isRtl ? "رده ضخامت (Schedule)" : "Wall Schedule",
        d3: isRtl ? "طول شاخه (Length mm)" : "Length (mm)",
      };
    }
    if (gf === "Fitting Form") {
      return {
        d1: isRtl ? "سایز نامی اتصال" : "Nominal Size",
        d2: isRtl ? "رده ضخامت (Schedule)" : "Schedule",
        d3: isRtl ? "زاویه / نوع (Angle)" : "Angle / Type",
      };
    }
    if (gf === "Connection Form") {
      return {
        d1: isRtl ? "استاندارد پیچ/مهره" : "Fastener Standard",
        d2: isRtl ? "سایز رزوه (Thread)" : "Thread Size",
        d3: isRtl ? "طول کارگیر (mm)" : "Bolt Length (mm)",
      };
    }
    return {
      d1: isRtl ? "ضخامت / بعد اول (mm)" : "Thickness / Dim 1 (mm)",
      d2: isRtl ? "عرض / قطر (mm)" : "Width / Dia (mm)",
      d3: isRtl ? "طول (Length mm)" : "Length (mm)",
    };
  }, [genForm, catForm, isRtl]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] gap-3">
        <div className="size-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-muted-foreground">
          {isRtl ? "در حال بارگذاری میزکار یکپارچه کدگذاری..." : "Loading Engineering Coding Workbench..."}
        </span>
      </div>
    );
  }

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="flex flex-col gap-5 w-full max-w-5xl mx-auto animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-foreground flex items-center gap-2">
            <Layers className="size-5 text-primary" />
            <span>
              {isRtl
                ? "میزکار یکپارچه کدگذاری مهندسی (Product • Form/MTO • Material)"
                : "Unified Engineering Coding Workbench"}
            </span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isRtl
              ? "انتخاب آبشاری محصول، فرم/MTO و متریال با اعتبارسنجی لحظه‌ای و خروجی کد ترکیبی استاندارد"
              : "Strict cascading selection for Product, Form/MTO, and Material with real-time validation & composite code output"}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <CodingGuideDialog defaultTab="product" triggerClassName="h-8 text-xs" />
          <Button variant="outline" size="sm" onClick={handleExportCsv} className="h-8 rounded-xl gap-1.5 text-xs">
            <FileSpreadsheet className="size-3.5" />
            <span>CSV</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportJson} className="h-8 rounded-xl gap-1.5 text-xs">
            <Download className="size-3.5" />
            <span>JSON</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleReset} className="h-8 rounded-xl gap-1.5 text-xs">
            <RotateCcw className="size-3.5" />
            <span>{isRtl ? "بازنشانی" : "Reset"}</span>
          </Button>
        </div>
      </div>

      {/* Composite Code Banner */}
      <Card className="p-4 sm:p-5 rounded-2xl border-primary/25 bg-gradient-to-br from-primary/5 via-background to-background shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {isRtl ? "کد ترکیبی نهایی قلم مهندسی (Composite Item Code)" : "Composite Engineering Item Code"}
            </span>
            <div className="text-base sm:text-xl font-mono font-black text-primary break-all" dir="ltr">
              {composite.compositeCode || "---"}
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => copyText(composite.compositeCode, isRtl ? "کد ترکیبی" : "Composite Code")}
            className="rounded-xl gap-1.5 shrink-0"
          >
            <Copy className="size-3.5" />
            <span>{isRtl ? "کپی کد کامل" : "Copy Full Code"}</span>
          </Button>
        </div>

        {/* Validation Alerts */}
        {(composite.errors.length > 0 || composite.warnings.length > 0) && (
          <div className="flex flex-col gap-1.5 pt-2 border-t border-border/40">
            {composite.errors.map((err, i) => (
              <div key={`err-${i}`} className="flex items-center gap-2 text-xs text-destructive font-medium">
                <AlertTriangle className="size-3.5 shrink-0" />
                <span>{isRtl ? err.messageFa : err.messageEn}</span>
              </div>
            ))}
            {composite.warnings.map((w, i) => (
              <div key={`warn-${i}`} className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                <AlertTriangle className="size-3.5 shrink-0" />
                <span>{isRtl ? w.messageFa : w.messageEn}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 3-Column Interactive Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. PRODUCT CODING */}
        <Card className="p-4 rounded-2xl border-border/60 space-y-3">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Binary className="size-4 text-primary" />
              <span>{isRtl ? "۱. کدگذاری محصول" : "1. Product Coding"}</span>
            </span>
            <Badge
              variant="secondary"
              className="font-mono text-xs cursor-pointer"
              onClick={() => copyText(composite.productCode, "Product Code")}
              dir="ltr"
            >
              {composite.productCode || "---"}
            </Badge>
          </div>

          <div className="space-y-3">
            {[
              {
                label: isRtl ? CODING_COMBO_LABELS.product.productionCategory.fa : CODING_COMBO_LABELS.product.productionCategory.en,
                val: prodCat,
                opts: prodQuery.productionCategories,
                onChange: (v: string) => { setProdCat(v); setIntProd(""); setProdType(""); setShape(""); setSubType(""); setLiftSize(""); setThk(""); },
                hint: selectedProductRow
                  ? isRtl
                    ? `کد [${selectedProductRow.productionCode}] • نوع سیستم: ${selectedProductRow.espType || "EPT"}`
                    : `Code [${selectedProductRow.productionCode}] • System: ${selectedProductRow.espType || "EPT"}`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.product.internalProduct.fa : CODING_COMBO_LABELS.product.internalProduct.en,
                val: intProd,
                opts: prodQuery.internalProducts,
                onChange: (v: string) => { setIntProd(v); setProdType(""); setShape(""); setSubType(""); setLiftSize(""); setThk(""); },
                hint: selectedProductRow
                  ? isRtl
                    ? selectedProductRow.productionCode === "08"
                      ? `کد یکتای [${selectedProductRow.internalProductCode}] در Vessel Body (01=Cylinderical, 02=Concentric, 03=E-Centric)`
                      : `کد [${selectedProductRow.internalProductCode}] — فیلترشده بر اساس «${prodCat}»`
                    : `Code [${selectedProductRow.internalProductCode}] — filtered by "${prodCat}"`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.product.productType.fa : CODING_COMBO_LABELS.product.productType.en,
                val: prodType,
                opts: prodQuery.productTypes,
                onChange: (v: string) => { setProdType(v); setShape(""); setSubType(""); setLiftSize(""); setThk(""); },
                hint: selectedProductRow
                  ? isRtl
                    ? `کد ۲ رقمی [${selectedProductRow.productTypeCode}] — یکتاسازی‌شده زیر «${intProd}»`
                    : `2-digit code [${selectedProductRow.productTypeCode}] under "${intProd}"`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.product.shape.fa : CODING_COMBO_LABELS.product.shape.en,
                val: shape,
                opts: prodQuery.shapes,
                onChange: (v: string) => { setShape(v); setSubType(""); setLiftSize(""); setThk(""); },
                hint: selectedProductRow
                  ? isRtl
                    ? selectedProductRow.shapeCode === "00"
                      ? "کد «00» چون شکل هندسی برای این تجهیز کاربرد ندارد"
                      : `کد [${selectedProductRow.shapeCode}]${selectedProductRow.p1 ? ` • پارامتر P1: ${selectedProductRow.p1}` : ""}`
                    : selectedProductRow.shapeCode === "00"
                    ? "Code '00' (not applicable)"
                    : `Code [${selectedProductRow.shapeCode}]${selectedProductRow.p1 ? ` • P1: ${selectedProductRow.p1}` : ""}`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.product.type.fa : CODING_COMBO_LABELS.product.type.en,
                val: subType,
                opts: prodQuery.types,
                onChange: (v: string) => { setSubType(v); setLiftSize(""); setThk(""); },
                hint: selectedProductRow
                  ? isRtl
                    ? selectedProductRow.typeCode === "00"
                      ? "کد «00» — بدون زیرتیپ مجزا"
                      : `کد یکتای [${selectedProductRow.typeCode}]${selectedProductRow.p2 ? ` • P2: ${selectedProductRow.p2}` : ""}`
                    : `Code [${selectedProductRow.typeCode}]${selectedProductRow.p2 ? ` • P2: ${selectedProductRow.p2}` : ""}`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.product.liftHoleSize.fa : CODING_COMBO_LABELS.product.liftHoleSize.en,
                val: liftSize,
                opts: prodQuery.liftSizes,
                onChange: (v: string) => { setLiftSize(v); setThk(""); },
                hint: selectedProductRow
                  ? isRtl
                    ? selectedProductRow.liftSizeCode === "00"
                      ? "کد «00» — بدون سایز لیفت/سوراخکاری"
                      : `کد [${selectedProductRow.liftSizeCode}]${selectedProductRow.liftHoleSizeDescription ? ` • ${selectedProductRow.liftHoleSizeDescription}` : ""}`
                    : `Code [${selectedProductRow.liftSizeCode}]`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.product.techSpec.fa : CODING_COMBO_LABELS.product.techSpec.en,
                val: thk,
                opts: prodQuery.thicknesses,
                onChange: setThk,
                hint: selectedProductRow
                  ? isRtl
                    ? selectedProductRow.techSpecCode === "00" && allowedMtoDimensions.length > 0
                      ? `کد «00» چون ضخامت/طول به MTO منتقل شده (${allowedMtoDimensions.length} مقدار مجاز)`
                      : selectedProductRow.techSpecCode === "00"
                      ? "کد «00» — بدون مشخصه فنی اضافه"
                      : `کد [${selectedProductRow.techSpecCode}] برای ویژگی غیرضخامتی (${selectedProductRow.p4 || "Tech Spec"})`
                    : selectedProductRow.techSpecCode === "00" && allowedMtoDimensions.length > 0
                    ? `Code '00': Thickness/Length moved to MTO (${allowedMtoDimensions.length} values)`
                    : `Tech Spec Code [${selectedProductRow.techSpecCode}]`
                  : "",
              },
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{field.label}</Label>
                <Select value={field.val} onValueChange={field.onChange}>
                  <SelectTrigger className="h-8 w-full max-w-[290px] text-xs rounded-lg">
                    <SelectValue placeholder={`Select ${field.label}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {field.opts.map((o) => (
                      <SelectItem key={o.value} value={o.value} className="text-xs">
                        {o.value} {o.code ? `[${o.code}]` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {field.hint && (
                  <p className="text-[10px] text-muted-foreground/85 leading-snug">{field.hint}</p>
                )}
              </div>
            ))}
          </div>

          {selectedProductRow && (
            <div className="pt-2 border-t border-border/40 space-y-2 text-[11px]">
              <div className="flex flex-wrap gap-1">
                {Object.entries(selectedProductRow.activeForms).map(([k, active]) => (
                  <Badge
                    key={k}
                    variant={active ? "default" : "outline"}
                    className={cn("text-[9.5px] px-1.5 py-0", !active && "opacity-45")}
                  >
                    {k.replace(/Form$/i, "")}
                  </Badge>
                ))}
              </div>
              {(selectedProductRow.p1 || selectedProductRow.p2 || selectedProductRow.p3 || selectedProductRow.p4) && (
                <div className="text-muted-foreground">
                  {[selectedProductRow.p1, selectedProductRow.p2, selectedProductRow.p3, selectedProductRow.p4]
                    .filter(Boolean)
                    .join(" • ")}
                </div>
              )}
              {allowedMtoDimensions.length > 0 && (
                <div className="pt-1.5 space-y-1">
                  <Label className="text-[10.5px] text-primary font-semibold">
                    {isRtl
                      ? `پارامتر ابعادی MTO (${allowedMtoDimensions[0].parameterName})`
                      : `MTO Parameter (${allowedMtoDimensions[0].parameterName})`}
                  </Label>
                  <Select value={selectedMtoDimValue} onValueChange={setSelectedMtoDimValue}>
                    <SelectTrigger className="h-7 text-xs rounded-lg">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {allowedMtoDimensions.map((d) => (
                        <SelectItem key={d.mtoParamId} value={d.allowedValue} className="text-xs font-mono">
                          {d.allowedValue}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* 2. FORM / MTO CODING */}
        <Card className="p-4 rounded-2xl border-border/60 space-y-3">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Shapes className="size-4 text-primary" />
              <span>{isRtl ? "۲. کدگذاری فرم و MTO" : "2. Form & MTO Coding"}</span>
            </span>
            <Badge
              variant="secondary"
              className="font-mono text-xs cursor-pointer"
              onClick={() => copyText(composite.formCode, "Form Code")}
              dir="ltr"
            >
              {composite.formCode || "---"}
            </Badge>
          </div>

          <div className="space-y-3">
            {[
              {
                label: isRtl ? CODING_COMBO_LABELS.form.generalForm.fa : CODING_COMBO_LABELS.form.generalForm.en,
                val: genForm,
                opts: formQuery.generalForms,
                onChange: (v: string) => { setGenForm(v); setCatForm(""); setSubForm(""); },
                hint: selectedFormRow
                  ? isRtl
                    ? `شناسه [${selectedFormRow.generalFormId}] از ۹ فرم کلان استاندارد`
                    : `ID [${selectedFormRow.generalFormId}] of 9 General Forms`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.form.categoryForm.fa : CODING_COMBO_LABELS.form.categoryForm.en,
                val: catForm,
                opts: formQuery.categoryForms,
                onChange: (v: string) => { setCatForm(v); setSubForm(""); },
                hint: selectedFormRow
                  ? isRtl
                    ? `شناسه [${selectedFormRow.categoryFormId}] — فیلترشده زیر «${genForm}»`
                    : `ID [${selectedFormRow.categoryFormId}] under "${genForm}"`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.form.subForm.fa : CODING_COMBO_LABELS.form.subForm.en,
                val: subForm,
                opts: formQuery.subForms,
                onChange: setSubForm,
                hint: selectedFormRow
                  ? isRtl
                    ? `شناسه [${selectedFormRow.subFormId}] + زیرجدول [${selectedFormRow.subFormIdOtherTbl || "000"}] • MTO: ${selectedFormRow.mtoFormat || "--"}`
                    : `ID [${selectedFormRow.subFormId}] + Variant [${selectedFormRow.subFormIdOtherTbl || "000"}] • MTO: ${selectedFormRow.mtoFormat || "--"}`
                  : "",
              },
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{field.label}</Label>
                <Select value={field.val} onValueChange={field.onChange}>
                  <SelectTrigger className="h-8 w-full max-w-[290px] text-xs rounded-lg">
                    <SelectValue placeholder={`Select ${field.label}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {field.opts.map((o) => (
                      <SelectItem key={o.value} value={o.value} className="text-xs">
                        {o.value} [{o.code}]
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {field.hint && (
                  <p className="text-[10px] text-muted-foreground/85 leading-snug">{field.hint}</p>
                )}
              </div>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 max-w-[290px] sm:max-w-none">
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{dynamicFormDimLabels.d1}</Label>
                <Input value={dim1} onChange={(e) => setDim1(e.target.value)} className="h-8 text-xs font-mono" dir="ltr" />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{dynamicFormDimLabels.d2}</Label>
                <Input value={dim2} onChange={(e) => setDim2(e.target.value)} className="h-8 text-xs font-mono" dir="ltr" />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{dynamicFormDimLabels.d3}</Label>
                <Input value={dim3} onChange={(e) => setDim3(e.target.value)} className="h-8 text-xs font-mono" dir="ltr" />
              </div>
            </div>
          </div>

          {selectedFormRow && (
            <div className="pt-2 border-t border-border/40 space-y-1.5 text-[11px]">
              <div className="flex flex-wrap gap-1.5">
                {selectedFormRow.mtoDoc && <Badge variant="outline" className="font-mono text-[10px]">{selectedFormRow.mtoDoc}</Badge>}
                {selectedFormRow.mtoFormat && (
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {selectedFormRow.mtoFormat} ({selectedFormRow.mtoFormatDescription})
                  </Badge>
                )}
              </div>
              {selectedFormRow.referenceName && (
                <div className="text-muted-foreground">Ref: {selectedFormRow.referenceName}</div>
              )}
              {selectedFormRow.titleDetailsForm && (
                <div className="text-muted-foreground">{selectedFormRow.titleDetailsForm}</div>
              )}
            </div>
          )}
        </Card>

        {/* 3. MATERIAL CODING */}
        <Card className="p-4 rounded-2xl border-border/60 space-y-3">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Atom className="size-4 text-primary" />
              <span>{isRtl ? "۳. کدگذاری متریال" : "3. Material Coding"}</span>
            </span>
            <Badge
              variant="secondary"
              className="font-mono text-xs cursor-pointer"
              onClick={() => copyText(composite.materialCode, "Material Code")}
              dir="ltr"
            >
              {composite.materialCode || "---"}
            </Badge>
          </div>

          <button
            type="button"
            onClick={() => setLinkFormToMat((v) => !v)}
            className={cn(
              "w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-between cursor-pointer",
              linkFormToMat
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                : "bg-muted/40 border-border/50 text-muted-foreground"
            )}
          >
            <span className="flex items-center gap-1.5">
              <Filter className="size-3" />
              <span>{isRtl ? "فیلتر هوشمند بر اساس فرم" : "Filter by Selected Form"}</span>
            </span>
            <CheckCircle2 className={cn("size-3.5", !linkFormToMat && "opacity-30")} />
          </button>

          <div className="space-y-3">
            {[
              {
                label: isRtl ? CODING_COMBO_LABELS.material.basicMaterial.fa : CODING_COMBO_LABELS.material.basicMaterial.en,
                val: basicMat,
                opts: matQuery.basicMaterials,
                onChange: (v: string) => { setBasicMat(v); setSubMat(""); setGroupMat(""); setSpec(""); setGrade(""); setClassVal(""); },
                hint: selectedMaterialRow
                  ? isRtl
                    ? `کد [${selectedMaterialRow.basicMaterialCode}] — ${selectedMaterialRow.basicMaterialCode === "1" ? "گروه فلزات (Metal)" : "گروه غیرفلزات (Non-Metal)"}`
                    : `Code [${selectedMaterialRow.basicMaterialCode}]`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.material.subMaterial.fa : CODING_COMBO_LABELS.material.subMaterial.en,
                val: subMat,
                opts: matQuery.subMaterials,
                onChange: (v: string) => { setSubMat(v); setGroupMat(""); setSpec(""); setGrade(""); setClassVal(""); },
                hint: selectedMaterialRow
                  ? isRtl
                    ? `کد ۲ رقمی [${selectedMaterialRow.subMaterialCode}] — زیرگروه متالورژیکی در «${basicMat}»`
                    : `2-digit code [${selectedMaterialRow.subMaterialCode}] under "${basicMat}"`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.material.materialGroup.fa : CODING_COMBO_LABELS.material.materialGroup.en,
                val: groupMat,
                opts: matQuery.materialGroups,
                onChange: (v: string) => { setGroupMat(v); setSpec(""); setGrade(""); setClassVal(""); },
                hint: selectedMaterialRow
                  ? isRtl
                    ? `کد ۲ رقمی [${selectedMaterialRow.groupMatCode1}]${linkFormToMat ? " • فیلترشده با فرم انتخابی" : ""}`
                    : `2-digit code [${selectedMaterialRow.groupMatCode1}]`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.material.specification.fa : CODING_COMBO_LABELS.material.specification.en,
                val: spec,
                opts: matQuery.specs,
                onChange: (v: string) => { setSpec(v); setGrade(""); setClassVal(""); },
                hint: selectedMaterialRow
                  ? isRtl
                    ? `کد ۲ رقمی [${selectedMaterialRow.specCode}] — استاندارد مرجع (${selectedMaterialRow.standardGroup || "ASME/ASTM"})`
                    : `2-digit code [${selectedMaterialRow.specCode}] (${selectedMaterialRow.standardGroup || "ASME/ASTM"})`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.material.grade.fa : CODING_COMBO_LABELS.material.grade.en,
                val: grade,
                opts: matQuery.grades,
                onChange: (v: string) => { setGrade(v); setClassVal(""); },
                hint: selectedMaterialRow
                  ? isRtl
                    ? `کد ۲ رقمی [${selectedMaterialRow.gradeCode}] — گرید یکتاسازی‌شده در ${spec}`
                    : `2-digit unique code [${selectedMaterialRow.gradeCode}] in ${spec}`
                  : "",
              },
              {
                label: isRtl ? CODING_COMBO_LABELS.material.class.fa : CODING_COMBO_LABELS.material.class.en,
                val: classVal,
                opts: matQuery.classes,
                onChange: setClassVal,
                hint: selectedMaterialRow
                  ? isRtl
                    ? selectedMaterialRow.classCode === "00"
                      ? "کد «00» — این استاندارد/گرید بدون کلاس مجزا («--») است"
                      : `کد ۲ رقمی [${selectedMaterialRow.classCode}] — کلاس یا تمایز یکتای ردیف`
                    : `2-digit code [${selectedMaterialRow.classCode}]`
                  : "",
              },
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{field.label}</Label>
                <Select value={field.val} onValueChange={field.onChange}>
                  <SelectTrigger className="h-8 w-full max-w-[290px] text-xs rounded-lg">
                    <SelectValue placeholder={`Select ${field.label}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {field.opts.map((o) => (
                      <SelectItem key={o.value} value={o.value} className="text-xs">
                        {o.value} [{o.code}]
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {field.hint && (
                  <p className="text-[10px] text-muted-foreground/85 leading-snug">{field.hint}</p>
                )}
              </div>
            ))}
          </div>

          {selectedMaterialRow && (
            <div className="pt-2 border-t border-border/40 space-y-1 text-[11px] text-muted-foreground">
              <div className="flex flex-wrap gap-1.5">
                {selectedMaterialRow.uns && selectedMaterialRow.uns !== "--" && (
                  <Badge variant="outline" className="font-mono text-[10px]">UNS: {selectedMaterialRow.uns}</Badge>
                )}
                {selectedMaterialRow.density && (
                  <Badge variant="outline" className="font-mono text-[10px]">ρ: {selectedMaterialRow.density}</Badge>
                )}
              </div>
              {selectedMaterialRow.nominalComposition && (
                <div>{selectedMaterialRow.nominalComposition}</div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
