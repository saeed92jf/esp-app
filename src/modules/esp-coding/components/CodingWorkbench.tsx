"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Atom,
  Binary,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  FileSpreadsheet,
  Filter,
  ImageIcon,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  assembleCompositeItemCode,
  queryFormCascadingOptions,
  queryMaterialCascadingOptions,
  queryProductCascadingOptions,
} from "@/lib/coding-engine";
import {
  CODING_COMBO_LABELS,
  explainFormDimensionBase62,
  parseDefaultDetailForms,
  toBase62Fixed,
  toBase62OneChar,
  tokenizeMaterialForm,
  validateAndExplainFlatDimensions,
} from "@/modules/esp-coding/utils/coding-standards";
import { getFormDimensionFields } from "@/modules/esp-coding/utils/form-specs";
import { CodingGuideDialog } from "./CodingGuideDialog";
import type { CodingDataset } from "@/types/coding";

function AnimatedCodeTiles({
  segments,
  onCopy,
  copyTitle,
}: {
  segments: Array<{ code: string; label?: string; isEmpty?: boolean }>;
  onCopy: (compactCode: string) => void;
  copyTitle: string;
}) {
  const validSegments = segments.filter((s) => s.code);
  const compactCode = validSegments
    .filter((s) => !s.isEmpty)
    .map((s) => s.code)
    .join("");

  let globalCharIdx = 0;

  return (
    <div className="p-2.5 rounded-xl bg-muted/25 border border-border/50 flex items-center justify-between gap-2 overflow-hidden">
      <div className="flex items-center gap-0.5 overflow-x-auto py-0.5 min-w-0" dir="ltr">
        {validSegments.map((seg, segIdx) => {
          const isEven = segIdx % 2 === 0;
          return (
            <div
              key={`${segIdx}-${seg.label || segIdx}`}
              className="flex items-center gap-0.5 shrink-0"
              title={seg.label}
            >
              {seg.code.split("").map((char, cIdx) => {
                const idx = globalCharIdx++;
                return (
                  <div
                    key={`${segIdx}-${cIdx}`}
                    className={cn(
                      "relative h-8 w-4 sm:w-[19px] rounded border flex items-center justify-center overflow-hidden shrink-0 shadow-2xs",
                      seg.isEmpty
                        ? "bg-background/60 border-border/40 text-muted-foreground/45"
                        : isEven
                        ? "bg-primary/10 border-primary/25 text-primary"
                        : "bg-muted/70 border-border/70 text-foreground"
                    )}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={`${idx}-${char}`}
                        initial={{ y: 16, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -16, opacity: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 450,
                          damping: 28,
                          delay: idx * 0.012,
                        }}
                        className="font-mono font-black text-xs select-none"
                      >
                        {char}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onCopy(compactCode)}
        className="size-7 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
        title={copyTitle}
      >
        <Copy className="size-3.5" />
      </Button>
    </div>
  );
}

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

  const formDimFields = useMemo(
    () => getFormDimensionFields(genForm, catForm, subForm),
    [genForm, catForm, subForm]
  );

  // Sync form dimensions to appropriate defaults/combos when Form selection changes
  useEffect(() => {
    const defs = selectedFormRow ? parseDefaultDetailForms(selectedFormRow) : [];
    const f1 = formDimFields[0];
    const f2 = formDimFields[1];
    const f3 = formDimFields[2];

    if (f1) {
      setDim1((prev) => {
        if (f1.kind === "select") {
          return f1.options?.some((o) => o.value === prev) ? prev : f1.defaultValue;
        }
        return defs[0] || f1.defaultValue;
      });
    }
    if (f2) {
      setDim2((prev) => {
        if (f2.kind === "select") {
          return f2.options?.some((o) => o.value === prev) ? prev : f2.defaultValue;
        }
        return defs[1] || f2.defaultValue;
      });
    }
    if (f3) {
      setDim3((prev) => {
        if (f3.kind === "select") {
          return f3.options?.some((o) => o.value === prev) ? prev : f3.defaultValue;
        }
        return defs[2] || f3.defaultValue;
      });
    }
  }, [selectedFormRow, formDimFields]);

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

  const selectedMtoDimCode = useMemo(() => {
    if (allowedMtoDimensions.length === 0) return "0";
    const idx = allowedMtoDimensions.findIndex((d) => d.allowedValue === selectedMtoDimValue);
    const item = idx >= 0 ? allowedMtoDimensions[idx] : allowedMtoDimensions[0];
    const rawNum = parseInt(item?.originalThkCode || "", 10);
    return toBase62OneChar(!Number.isNaN(rawNum) && rawNum > 0 ? rawNum : idx + 1);
  }, [allowedMtoDimensions, selectedMtoDimValue]);

  const flatDimValidation = useMemo(() => {
    if (genForm !== "Flat Form" || catForm === "Perforated Sheet") return null;
    return validateAndExplainFlatDimensions(dim1, dim2, dim3, true);
  }, [genForm, catForm, dim1, dim2, dim3]);

  const formDimBase62Breakdown = useMemo(
    () =>
      explainFormDimensionBase62({
        generalForm: genForm,
        categoryForm: catForm,
        subForm,
        thkValue: dim1,
        widthValue: dim2,
        lengthValue: dim3,
        isLengthMode: true,
        pitchTypeCode: dim1,
        holeSizeCode: dim2,
        pitchSizeCode: dim3,
        specDim1: dim1,
        specDim2: dim2,
        specDim3: dim3,
      }),
    [genForm, catForm, subForm, dim1, dim2, dim3]
  );

  const productBase62Breakdown = useMemo(() => {
    const rows: {
      key: string;
      label: string;
      from: string;
      to: string;
      dotClass: string;
      fromClass: string;
      toClass: string;
    }[] = [];

    const pCode = prodCat ? (prodQuery.productionCategories.find((o) => o.value === prodCat)?.code || "0") : "";
    const ipCode = intProd ? (prodQuery.internalProducts.find((o) => o.value === intProd)?.code || "0") : "";
    const ptCode = prodType ? (prodQuery.productTypes.find((o) => o.value === prodType)?.code || "0") : "";
    const shCode = shape ? (prodQuery.shapes.find((o) => o.value === shape)?.code || "0") : "";
    const tpCode = subType ? (prodQuery.types.find((o) => o.value === subType)?.code || "0") : "";
    const lfCode = liftSize ? (prodQuery.liftSizes.find((o) => o.value === liftSize)?.code || "0") : "";

    const isAutoMto = prodQuery.thicknesses.length === 1 && prodQuery.thicknesses[0]?.value === "MTO_Parameter";
    const techRaw = !isAutoMto && thk ? (prodQuery.thicknesses.find((o) => o.value === thk)?.code || "0") : "0";

    if (selectedProductRow) {
      const legacyCode =
        (selectedProductRow.fullProductCode || "").replace(/-/g, "") ||
        `E${pCode.padStart(2, "0")}${ipCode.padStart(2, "0")}${ptCode.padStart(2, "0")}${shCode.padStart(2, "0")}${tpCode.padStart(2, "0")}${lfCode.padStart(2, "0")}${techRaw.padStart(2, "0")}`;
      const mtoChar = allowedMtoDimensions.length > 0 && selectedMtoDimValue ? selectedMtoDimCode : "";
      const option1Code = `E${toBase62OneChar(pCode)}${toBase62OneChar(ipCode)}${toBase62OneChar(ptCode)}${toBase62OneChar(shCode)}${toBase62Fixed(tpCode, 2)}${toBase62OneChar(lfCode)}${toBase62OneChar(techRaw)}${mtoChar}`;
      rows.push({
        key: "full-summary",
        label: isRtl ? "فول کد ← کد فشرده Base-62" : "Full Code → Compact Base-62",
        from: `${legacyCode} (${legacyCode.length})`,
        to: `${option1Code} (${option1Code.length})`,
        dotClass: "bg-indigo-500",
        fromClass: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
        toClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30 font-bold",
      });
    }

    const segs: { key: string; label: string; raw: string; conv: string; dot: string; fromCls: string }[] = [
      { key: "prod", label: "Production", raw: pCode, conv: pCode ? toBase62OneChar(pCode) : "", dot: "bg-sky-500", fromCls: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25" },
      { key: "int", label: "Internal Product", raw: ipCode, conv: ipCode ? toBase62OneChar(ipCode) : "", dot: "bg-cyan-500", fromCls: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25" },
      { key: "ptype", label: "Product Type", raw: ptCode, conv: ptCode ? toBase62OneChar(ptCode) : "", dot: "bg-teal-500", fromCls: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25" },
      { key: "shape", label: "Shape", raw: shCode, conv: shCode ? toBase62OneChar(shCode) : "", dot: "bg-blue-500", fromCls: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25" },
      { key: "type", label: "Type (2-Char)", raw: tpCode, conv: tpCode ? toBase62Fixed(tpCode, 2) : "", dot: "bg-fuchsia-500", fromCls: "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/25" },
      { key: "lift", label: "Lift / Hole Size", raw: lfCode, conv: lfCode ? toBase62OneChar(lfCode) : "", dot: "bg-rose-500", fromCls: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25" },
    ];

    for (const s of segs) {
      if (s.raw) {
        rows.push({
          key: s.key,
          label: s.label,
          from: s.raw.padStart(2, "0"),
          to: `${s.conv}₆₂`,
          dotClass: s.dot,
          fromClass: s.fromCls,
          toClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 font-bold",
        });
      }
    }

    if (!isAutoMto && thk) {
      const dec = parseInt(techRaw, 10) || 0;
      rows.push({
        key: "tech-spec",
        label: "Tech Spec",
        from: `${dec}₁₀`,
        to: `${toBase62OneChar(techRaw)}₆₂`,
        dotClass: "bg-amber-500",
        fromClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
        toClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 font-bold",
      });
    } else if (isAutoMto && liftSize) {
      rows.push({
        key: "mto-param",
        label: "MTO_Parameter",
        from: "00",
        to: "0₆₂",
        dotClass: "bg-amber-500",
        fromClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
        toClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 font-bold",
      });
    }

    if (allowedMtoDimensions.length > 0 && selectedMtoDimValue) {
      const idx = allowedMtoDimensions.findIndex((d) => d.allowedValue === selectedMtoDimValue);
      const item = idx >= 0 ? allowedMtoDimensions[idx] : allowedMtoDimensions[0];
      const rawNum = parseInt(item?.originalThkCode || "", 10);
      const dec = !Number.isNaN(rawNum) && rawNum > 0 ? rawNum : idx + 1;
      rows.push({
        key: "mto-dim",
        label: item?.parameterName || "MTO",
        from: `${dec}₁₀`,
        to: `${selectedMtoDimCode}₆₂`,
        dotClass: "bg-violet-500",
        fromClass: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25",
        toClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 font-bold",
      });
    }

    return rows;
  }, [
    selectedProductRow,
    prodCat,
    intProd,
    prodType,
    shape,
    subType,
    liftSize,
    thk,
    prodQuery,
    allowedMtoDimensions,
    selectedMtoDimValue,
    selectedMtoDimCode,
    isRtl,
  ]);

  const [activeTab, setActiveTab] = useState<"product" | "form-material">("product");
  const [openGuideSections, setOpenGuideSections] = useState({
    specs: true,
    forms: false,
    conversion: true,
  });

  const toggleGuideSection = (key: "specs" | "forms" | "conversion") => {
    setOpenGuideSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const productPicUrl = useMemo(() => {
    const raw = selectedProductRow?.pic?.trim() || "";
    if (!raw) return "";
    if (raw.startsWith("/coding-docs/")) return raw;
    const m = raw.match(/Document[\/\\](.+)$/i);
    return m ? "/coding-docs/" + m[1].replace(/\\/g, "/") : raw;
  }, [selectedProductRow]);

  const formPicUrl = useMemo(() => {
    if (catForm === "Perforated Sheet") return "/coding-docs/Production Form/PerfRound.png";
    if (selectedFormRow?.refPic) return selectedFormRow.refPic;
    return "/coding-docs/Production Form/Plate2.png";
  }, [catForm, selectedFormRow]);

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
    <div dir={isRtl ? "rtl" : "ltr"} className="flex flex-col gap-3 w-full max-w-7xl mx-auto lg:h-[calc(100dvh-var(--header-height)-var(--footer-height)-4rem)] lg:overflow-hidden animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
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

      {/* Compact Validation Alerts (if any) */}
      {(composite.errors.length > 0 || composite.warnings.length > 0) && (
        <Card className="p-3 rounded-2xl border-amber-500/30 bg-amber-500/5 flex flex-col gap-1">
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
        </Card>
      )}

      {/* 2-Tab Interactive Workbench */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "product" | "form-material")}
        className="flex flex-col gap-3 lg:flex-1 lg:min-h-0"
      >
        <TabsList className="w-fit shrink-0">
          <TabsTrigger value="product" className="gap-1.5 text-xs">
            <Binary className="size-3.5" />
            <span>{isRtl ? "۱. کدگذاری محصول و راهنمای تصویری" : "1. Product Coding & Visual Guide"}</span>
          </TabsTrigger>
          <TabsTrigger value="form-material" className="gap-1.5 text-xs">
            <Shapes className="size-3.5" />
            <span>{isRtl ? "۲. فرم، متریال و راهنمای تصویری" : "2. Form, Material & Visual Guide"}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="product" className="m-0 lg:flex-1 lg:min-h-0 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-4 items-stretch lg:h-full lg:min-h-0">
            {/* 1. PRODUCT CODING */}
            <Card className="p-4 rounded-2xl border-border/60 flex flex-col gap-3 lg:h-full lg:min-h-0">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5 min-h-[38px]">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Binary className="size-4 text-primary" />
              <span>{isRtl ? "۱. کدگذاری محصول" : "1. Product Coding"}</span>
            </span>
          </div>
          <AnimatedCodeTiles
            segments={[
              { code: prodCat ? "E" : "-", label: "ESP", isEmpty: !prodCat },
              {
                code: prodCat ? toBase62OneChar(prodQuery.productionCategories.find((o) => o.value === prodCat)?.code || "0") : "-",
                label: "Production",
                isEmpty: !prodCat,
              },
              {
                code: intProd ? toBase62OneChar(prodQuery.internalProducts.find((o) => o.value === intProd)?.code || "0") : "-",
                label: "Internal Product",
                isEmpty: !intProd,
              },
              {
                code: prodType ? toBase62OneChar(prodQuery.productTypes.find((o) => o.value === prodType)?.code || "0") : "-",
                label: "Product Type",
                isEmpty: !prodType,
              },
              {
                code: shape ? toBase62OneChar(prodQuery.shapes.find((o) => o.value === shape)?.code || "0") : "-",
                label: "Shape",
                isEmpty: !shape,
              },
              {
                code: subType ? toBase62Fixed(prodQuery.types.find((o) => o.value === subType)?.code || "0", 2) : "--",
                label: "Type",
                isEmpty: !subType,
              },
              {
                code: liftSize ? toBase62OneChar(prodQuery.liftSizes.find((o) => o.value === liftSize)?.code || "0") : "-",
                label: "Lift / Hole Size",
                isEmpty: !liftSize,
              },
              ...(prodQuery.thicknesses.length === 1 && prodQuery.thicknesses[0]?.value === "MTO_Parameter"
                ? [{ code: "0", label: "MTO_Parameter", isEmpty: !liftSize }]
                : [
                    {
                      code: thk ? toBase62OneChar(prodQuery.thicknesses.find((o) => o.value === thk)?.code || "0") : "-",
                      label: "Tech Spec",
                      isEmpty: !thk,
                    },
                  ]),
              ...(allowedMtoDimensions.length > 0
                ? [{ code: selectedMtoDimValue ? selectedMtoDimCode : "-", label: allowedMtoDimensions[0].parameterName || "MTO", isEmpty: !selectedMtoDimValue }]
                : []),
            ]}
            onCopy={(c) => copyText(c, isRtl ? "کد محصول" : "Product Code")}
            copyTitle={isRtl ? "کپی کد محصول" : "Copy Product Code"}
          />

          <div className="space-y-2.5 lg:flex-1 lg:overflow-y-auto lg:pe-1">
            {[
              { label: isRtl ? CODING_COMBO_LABELS.product.productionCategory.fa : CODING_COMBO_LABELS.product.productionCategory.en, val: prodCat, opts: prodQuery.productionCategories, onChange: (v: string) => { setProdCat(v); setIntProd(""); setProdType(""); setShape(""); setSubType(""); setLiftSize(""); setThk(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.product.internalProduct.fa : CODING_COMBO_LABELS.product.internalProduct.en, val: intProd, opts: prodQuery.internalProducts, onChange: (v: string) => { setIntProd(v); setProdType(""); setShape(""); setSubType(""); setLiftSize(""); setThk(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.product.productType.fa : CODING_COMBO_LABELS.product.productType.en, val: prodType, opts: prodQuery.productTypes, onChange: (v: string) => { setProdType(v); setShape(""); setSubType(""); setLiftSize(""); setThk(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.product.shape.fa : CODING_COMBO_LABELS.product.shape.en, val: shape, opts: prodQuery.shapes, onChange: (v: string) => { setShape(v); setSubType(""); setLiftSize(""); setThk(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.product.type.fa : CODING_COMBO_LABELS.product.type.en, val: subType, opts: prodQuery.types, onChange: (v: string) => { setSubType(v); setLiftSize(""); setThk(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.product.liftHoleSize.fa : CODING_COMBO_LABELS.product.liftHoleSize.en, val: liftSize, opts: prodQuery.liftSizes, onChange: (v: string) => { setLiftSize(v); setThk(""); } },
              ...(prodQuery.thicknesses.length === 1 && prodQuery.thicknesses[0]?.value === "MTO_Parameter"
                ? []
                : [{ label: isRtl ? CODING_COMBO_LABELS.product.techSpec.fa : CODING_COMBO_LABELS.product.techSpec.en, val: thk, opts: prodQuery.thicknesses, onChange: setThk }]),
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{field.label}</Label>
                <Select value={field.val} onValueChange={field.onChange}>
                  <SelectTrigger className="h-8 w-full text-xs rounded-lg">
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
              </div>
            ))}

            {selectedProductRow && allowedMtoDimensions.length > 0 && (
              <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">
                  {isRtl
                    ? `پارامتر ابعادی MTO (${allowedMtoDimensions[0].parameterName})`
                    : `MTO Parameter (${allowedMtoDimensions[0].parameterName})`}
                </Label>
                <Select value={selectedMtoDimValue} onValueChange={setSelectedMtoDimValue}>
                  <SelectTrigger className="h-8 w-full text-xs rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {allowedMtoDimensions.map((d, idx) => {
                      const rawNum = parseInt(d.originalThkCode || "", 10);
                      const b62 = toBase62OneChar(!Number.isNaN(rawNum) && rawNum > 0 ? rawNum : idx + 1);
                      return (
                        <SelectItem key={d.mtoParamId} value={d.allowedValue} className="text-xs">
                          {d.allowedValue} [{b62}]
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </Card>

        {/* PRODUCT PREVIEW & GUIDE */}
        <Card className="p-4 rounded-2xl border-border/60 flex flex-col gap-3 lg:h-full lg:min-h-0">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5 min-h-[38px]">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <ImageIcon className="size-4 text-primary" />
              <span>{isRtl ? "تصویر و راهنمای مهندسی محصول" : "Product Visual & Engineering Guide"}</span>
            </span>
            {selectedProductRow?.espType && (
              <Badge variant="outline" className="font-mono text-[10px]">{selectedProductRow.espType}</Badge>
            )}
          </div>
          <div className="flex-1 lg:overflow-y-auto lg:pe-1 space-y-3">
            <div className="rounded-xl border border-border/50 bg-muted/20 p-3 flex items-center justify-center min-h-[190px] max-h-[230px] overflow-hidden">
              {productPicUrl ? (
                <img
                  src={productPicUrl}
                  alt={selectedProductRow?.internalProduct || "Product"}
                  className="max-h-[205px] w-auto object-contain rounded-lg"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground text-xs py-8">
                  <ImageIcon className="size-8 opacity-40" />
                  <span>{isRtl ? "برای نمایش تصویر، محصول را انتخاب کنید" : "Select a product to view technical preview"}</span>
                </div>
              )}
            </div>

            {selectedProductRow && (
              <div className="space-y-2 text-xs">
                {/* 1. Key Specifications & Parameters (Collapsible) */}
                <div className="rounded-xl bg-muted/30 border border-border/50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleGuideSection("specs")}
                    className="w-full px-3 py-2 flex items-center justify-between gap-2 text-start hover:bg-muted/40 transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-foreground flex items-center gap-1.5 text-[11px]">
                      <BookOpen className="size-3.5 text-primary" />
                      <span>{isRtl ? "مشخصات و پارامترهای کلیدی" : "Key Specifications & Parameters"}</span>
                    </span>
                    <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", openGuideSections.specs && "rotate-180")} />
                  </button>
                  {openGuideSections.specs && (
                    <div className="px-3 pb-3 pt-1 space-y-1.5 border-t border-border/40">
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <div><span className="font-semibold text-foreground/80">Category:</span> {selectedProductRow.productionCategory}</div>
                        <div><span className="font-semibold text-foreground/80">Product:</span> {selectedProductRow.internalProduct}</div>
                        <div><span className="font-semibold text-foreground/80">Type:</span> {selectedProductRow.productType}</div>
                        <div><span className="font-semibold text-foreground/80">Shape:</span> {selectedProductRow.shape}</div>
                        <div><span className="font-semibold text-foreground/80">Sub-Type:</span> {selectedProductRow.type}</div>
                        <div><span className="font-semibold text-foreground/80">Lift/Hole:</span> {selectedProductRow.liftHoleSize}</div>
                      </div>
                      {[selectedProductRow.p1, selectedProductRow.p2, selectedProductRow.p3, selectedProductRow.p4].some(Boolean) && (
                        <div className="pt-1.5 border-t border-border/40 flex flex-wrap gap-1.5">
                          {[selectedProductRow.p1, selectedProductRow.p2, selectedProductRow.p3, selectedProductRow.p4]
                            .filter(Boolean)
                            .map((p, idx) => (
                              <Badge key={`${p}-${idx}`} variant="secondary" className="text-[10px]">
                                P{idx + 1}: {p}
                              </Badge>
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Active Engineering Forms (Collapsible) */}
                <div className="rounded-xl bg-muted/20 border border-border/40 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleGuideSection("forms")}
                    className="w-full px-3 py-2 flex items-center justify-between gap-2 text-start hover:bg-muted/30 transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] font-semibold text-foreground/85 flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-emerald-500" />
                      <span>{isRtl ? "فرم‌های مهندسی فعال" : "Active Engineering Forms"}</span>
                    </span>
                    <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", openGuideSections.forms && "rotate-180")} />
                  </button>
                  {openGuideSections.forms && (
                    <div className="px-3 pb-3 pt-1.5 border-t border-border/40 flex flex-wrap gap-1.5">
                      {Object.entries(selectedProductRow.activeForms)
                        .filter(([, active]) => active)
                        .map(([key]) => (
                          <Badge key={key} variant="outline" className="text-[10px] border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="size-2.5 me-1" />
                            {key.replace(/Form$/, "")}
                          </Badge>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. Code Conversion Guide (Original -> Compact Base-62) - LAST & Collapsible */}
            {productBase62Breakdown.length > 0 && (
              <div className="rounded-xl bg-gradient-to-br from-muted/50 via-muted/30 to-primary/5 border border-border/60 text-[10.5px] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleGuideSection("conversion")}
                  className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-start hover:bg-muted/40 transition-colors cursor-pointer"
                >
                  <span className="font-bold text-foreground/90">
                    {isRtl ? "راهنمای تبدیل کد (کد اولیه ← کد فشرده Base-62)" : "Code Conversion Guide (Original → Compact Base-62)"}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-background/80 border border-border/50 text-muted-foreground" dir="ltr">
                      0–9, A–Z, a–z
                    </span>
                    <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", openGuideSections.conversion && "rotate-180")} />
                  </div>
                </button>
                {openGuideSections.conversion && (
                  <div className="px-2.5 pb-2.5 pt-1.5 border-t border-border/40 space-y-1.5">
                    <div className="px-2 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-[10px] text-indigo-800 dark:text-indigo-200 leading-relaxed">
                      {isRtl
                        ? "هر بخش ۲ رقمی کد کامل در مبنای ۶۲ به ۱ کاراکتر (و بخش Type تا ۸۱ به ۲ کاراکتر) فشرده می‌شود تا کد بدون نیاز به فایل مرجع قابل خواندن بماند."
                        : "Each 2-digit segment of the full code compresses to 1 Base-62 char (and Type up to 81 to 2 chars), keeping the code self-describing without lookup files."}
                    </div>
                    <div className="flex flex-col gap-1">
                      {productBase62Breakdown.map((row) => (
                        <div
                          key={row.key}
                          className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-background/75 border border-border/40"
                        >
                          <span className="flex items-center gap-1.5 text-[10px] font-medium text-foreground/85 truncate">
                            <span className={cn("size-1.5 rounded-full shrink-0", row.dotClass)} />
                            <span className="truncate">{row.label}</span>
                          </span>
                          <div className="flex items-center gap-1.5 font-mono text-[10px] shrink-0" dir="ltr">
                            <span className={cn("px-1.5 py-0.5 rounded border", row.fromClass)}>
                              {row.from}
                            </span>
                            <span className="text-muted-foreground font-bold">→</span>
                            <span className={cn("px-1.5 py-0.5 rounded border", row.toClass)}>
                              {row.to}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
          </div>
        </TabsContent>

        <TabsContent value="form-material" className="m-0 lg:flex-1 lg:min-h-0 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr_0.95fr] gap-4 items-stretch lg:h-full lg:min-h-0">
        {/* 2. FORM / MTO CODING */}
        <Card className="p-4 rounded-2xl border-border/60 flex flex-col gap-3 lg:h-full lg:min-h-0">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5 min-h-[38px]">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Shapes className="size-4 text-primary" />
              <span>{isRtl ? "۲. کدگذاری فرم و MTO" : "2. Form & MTO Coding"}</span>
            </span>
          </div>
          <AnimatedCodeTiles
            segments={[
              { code: genForm ? "R" : "-", label: "Prefix", isEmpty: !genForm },
              {
                code: genForm ? (formQuery.generalForms.find((o) => o.value === genForm)?.code || "--").padStart(2, "0") : "--",
                label: "General Form",
                isEmpty: !genForm,
              },
              {
                code: catForm ? (formQuery.categoryForms.find((o) => o.value === catForm)?.code || "--").padStart(2, "0") : "--",
                label: "Category Form",
                isEmpty: !catForm,
              },
              {
                code: subForm ? (formQuery.subForms.find((o) => o.value === subForm)?.code || "--").padStart(2, "0") : "--",
                label: "Sub Form",
                isEmpty: !subForm,
              },
              {
                code: subForm && selectedFormRow ? (selectedFormRow.subFormIdOtherTbl || "0").slice(-1) : "-",
                label: "Variant",
                isEmpty: !subForm || !selectedFormRow,
              },
              {
                code: subForm && composite.formResult?.segments?.[4]?.code ? composite.formResult.segments[4].code : "----",
                label: "Dimensions (Base-62)",
                isEmpty: !subForm,
              },
            ]}
            onCopy={(c) => copyText(c, isRtl ? "کد فرم" : "Form Code")}
            copyTitle={isRtl ? "کپی کد فرم" : "Copy Form Code"}
          />

          <div className="space-y-2.5 lg:flex-1 lg:overflow-y-auto lg:pe-1">
            {[
              { label: isRtl ? CODING_COMBO_LABELS.form.generalForm.fa : CODING_COMBO_LABELS.form.generalForm.en, val: genForm, opts: formQuery.generalForms, onChange: (v: string) => { setGenForm(v); setCatForm(""); setSubForm(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.form.categoryForm.fa : CODING_COMBO_LABELS.form.categoryForm.en, val: catForm, opts: formQuery.categoryForms, onChange: (v: string) => { setCatForm(v); setSubForm(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.form.subForm.fa : CODING_COMBO_LABELS.form.subForm.en, val: subForm, opts: formQuery.subForms, onChange: setSubForm },
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{field.label}</Label>
                <Select value={field.val} onValueChange={field.onChange}>
                  <SelectTrigger className="h-8 w-full text-xs rounded-lg">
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
              </div>
            ))}

            <div
              className={cn(
                "grid grid-cols-1 gap-2 pt-1",
                formDimFields.length === 1
                  ? "sm:grid-cols-1"
                  : formDimFields.length === 2
                  ? "sm:grid-cols-2"
                  : "sm:grid-cols-3"
              )}
            >
              {formDimFields.map((field) => {
                const val = field.slot === 1 ? dim1 : field.slot === 2 ? dim2 : dim3;
                const setVal = field.slot === 1 ? setDim1 : field.slot === 2 ? setDim2 : setDim3;
                const fieldLabel = isRtl ? field.labelFa : field.labelEn;
                const readoutText = field.readout ? field.readout(dim1, dim2, dim3) : null;
                const numVal = parseFloat(val);
                const isOutOfRange =
                  field.kind === "number" &&
                  field.min !== undefined &&
                  field.max !== undefined &&
                  (Number.isNaN(numVal) || numVal < field.min || numVal > field.max);

                return (
                  <div key={`${genForm}-${catForm}-${subForm}-${field.slot}`} className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground">{fieldLabel}</Label>
                    {field.kind === "select" && field.options ? (
                      <Select value={val} onValueChange={setVal}>
                        <SelectTrigger className="h-8 w-full text-xs rounded-lg font-mono" dir="ltr">
                          <SelectValue placeholder={fieldLabel} />
                        </SelectTrigger>
                        <SelectContent>
                          {field.options.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="text-xs font-mono">
                              {opt.value} [{opt.code}]
                              {opt.meta ? ` (${opt.meta} mm)` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        value={val}
                        maxLength={6}
                        onChange={(e) => setVal(e.target.value)}
                        className={cn(
                          "h-8 text-xs font-mono",
                          isOutOfRange ? "border-amber-500 focus-visible:ring-amber-500" : ""
                        )}
                        dir="ltr"
                      />
                    )}
                    {readoutText && (
                      <span className="text-[9.5px] text-emerald-600 dark:text-emerald-400 font-mono block" dir="ltr">
                        {readoutText}
                      </span>
                    )}
                    {field.rangeHint && !readoutText && (
                      <span className="text-[9.5px] text-muted-foreground block" dir="ltr">
                        {field.rangeHint}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {flatDimValidation && !flatDimValidation.isValid && (
              <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[10.5px] text-amber-800 dark:text-amber-200 flex items-start gap-1.5">
                <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
                <span>{(isRtl ? flatDimValidation.warningsFa : flatDimValidation.warningsEn).join(" • ")}</span>
              </div>
            )}

            <div className="p-2 rounded-lg bg-muted/40 border border-border/50 text-[10px] text-muted-foreground space-y-0.5">
              <div className="font-semibold text-foreground/80 flex items-center justify-between gap-2">
                <span>{isRtl ? "تبدیل ۴ رقمی به مبنای ۶۲ (Base-62):" : "Base-62 4-Char Packing:"}</span>
                <span className="font-mono text-[9px] opacity-75" dir="ltr">Base-245 → Base-62</span>
              </div>
              <div className="font-mono" dir="ltr">
                {formDimBase62Breakdown.formulaText}
              </div>
            </div>
          </div>

          {selectedFormRow && (
            <div className="pt-2 border-t border-border/40 space-y-1.5 text-[11px] shrink-0">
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
        <Card className="p-4 rounded-2xl border-border/60 flex flex-col gap-3 lg:h-full lg:min-h-0">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5 min-h-[38px] gap-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Atom className="size-4 text-primary" />
              <span>{isRtl ? "۳. کدگذاری متریال" : "3. Material Coding"}</span>
            </span>
            <button
              type="button"
              onClick={() => setLinkFormToMat((v) => !v)}
              className={cn(
                "px-2 py-0.5 rounded-full border text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-colors shrink-0",
                linkFormToMat
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                  : "bg-muted/40 border-border/50 text-muted-foreground"
              )}
              title={isRtl ? "فیلتر متریال بر اساس فرم انتخابی" : "Filter materials by selected form"}
            >
              <Filter className="size-3" />
              <span>{linkFormToMat ? (isRtl ? "فیلتر فرم: فعال" : "Form Filter: ON") : (isRtl ? "فیلتر فرم: خاموش" : "Form Filter: OFF")}</span>
            </button>
          </div>
          <AnimatedCodeTiles
            segments={[
              {
                code: basicMat ? (matQuery.basicMaterials.find((o) => o.value === basicMat)?.code || "-") : "-",
                label: "Basic Material",
                isEmpty: !basicMat,
              },
              {
                code: subMat ? (matQuery.subMaterials.find((o) => o.value === subMat)?.code || "--").padStart(2, "0") : "--",
                label: "Sub Material",
                isEmpty: !subMat,
              },
              {
                code: groupMat ? (matQuery.materialGroups.find((o) => o.value === groupMat)?.code || "--").padStart(2, "0") : "--",
                label: "Material Group",
                isEmpty: !groupMat,
              },
              {
                code: spec ? (matQuery.specs.find((o) => o.value === spec)?.code || "--").padStart(2, "0") : "--",
                label: "SPEC",
                isEmpty: !spec,
              },
              {
                code: grade ? (matQuery.grades.find((o) => o.value === grade)?.code || "--").padStart(2, "0") : "--",
                label: "Grade",
                isEmpty: !grade,
              },
              {
                code: classVal ? (matQuery.classes.find((o) => o.value === classVal)?.code || "--").padStart(2, "0") : "--",
                label: "Class",
                isEmpty: !classVal,
              },
            ]}
            onCopy={(c) => copyText(c, isRtl ? "کد متریال" : "Material Code")}
            copyTitle={isRtl ? "کپی کد متریال" : "Copy Material Code"}
          />

          <div className="space-y-2.5 lg:flex-1 lg:overflow-y-auto lg:pe-1">
            {[
              { label: isRtl ? CODING_COMBO_LABELS.material.basicMaterial.fa : CODING_COMBO_LABELS.material.basicMaterial.en, val: basicMat, opts: matQuery.basicMaterials, onChange: (v: string) => { setBasicMat(v); setSubMat(""); setGroupMat(""); setSpec(""); setGrade(""); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.subMaterial.fa : CODING_COMBO_LABELS.material.subMaterial.en, val: subMat, opts: matQuery.subMaterials, onChange: (v: string) => { setSubMat(v); setGroupMat(""); setSpec(""); setGrade(""); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.materialGroup.fa : CODING_COMBO_LABELS.material.materialGroup.en, val: groupMat, opts: matQuery.materialGroups, onChange: (v: string) => { setGroupMat(v); setSpec(""); setGrade(""); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.specification.fa : CODING_COMBO_LABELS.material.specification.en, val: spec, opts: matQuery.specs, onChange: (v: string) => { setSpec(v); setGrade(""); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.grade.fa : CODING_COMBO_LABELS.material.grade.en, val: grade, opts: matQuery.grades, onChange: (v: string) => { setGrade(v); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.class.fa : CODING_COMBO_LABELS.material.class.en, val: classVal, opts: matQuery.classes, onChange: setClassVal },
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{field.label}</Label>
                <Select value={field.val} onValueChange={field.onChange}>
                  <SelectTrigger className="h-8 w-full text-xs rounded-lg">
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

        {/* FORM & MATERIAL VISUAL GUIDE */}
        <Card className="p-4 rounded-2xl border-border/60 flex flex-col gap-3 lg:h-full lg:min-h-0">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5 min-h-[38px]">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <ImageIcon className="size-4 text-primary" />
              <span>{isRtl ? "راهنمای تصویری فرم و متریال" : "Form & Material Visual Guide"}</span>
            </span>
          </div>
          <div className="flex-1 lg:overflow-y-auto lg:pe-1 space-y-3">
            <div className="rounded-xl border border-border/50 bg-muted/20 p-3 flex items-center justify-center min-h-[170px] max-h-[210px] overflow-hidden">
              {formPicUrl ? (
                <img
                  src={formPicUrl}
                  alt={catForm || genForm || "Form Preview"}
                  className="max-h-[180px] w-auto object-contain rounded-lg"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground text-xs py-6">
                  <ImageIcon className="size-7 opacity-40" />
                  <span>{isRtl ? "تصویر فرم انتخابی" : "Form Technical Preview"}</span>
                </div>
              )}
            </div>

            {selectedFormRow && (
              <div className="p-3 rounded-xl bg-muted/30 border border-border/50 space-y-1.5 text-[11px]">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <Shapes className="size-3.5 text-primary" />
                  <span>{isRtl ? "راهنمای فرم و MTO" : "Form & MTO Guide"}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFormRow.mtoDoc && <Badge variant="outline" className="font-mono text-[10px]">{selectedFormRow.mtoDoc}</Badge>}
                  {selectedFormRow.mtoFormat && (
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {selectedFormRow.mtoFormat}
                    </Badge>
                  )}
                </div>
                {selectedFormRow.referenceName && (
                  <div className="text-muted-foreground"><span className="font-semibold text-foreground/80">Ref:</span> {selectedFormRow.referenceName}</div>
                )}
                {selectedFormRow.titleDetailsForm && (
                  <div className="text-muted-foreground">{selectedFormRow.titleDetailsForm}</div>
                )}
              </div>
            )}

            {selectedMaterialRow && (
              <div className="p-3 rounded-xl bg-muted/20 border border-border/40 space-y-1.5 text-[11px]">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <Atom className="size-3.5 text-primary" />
                  <span>{isRtl ? "راهنمای متریال انتخابی" : "Selected Material Guide"}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMaterialRow.spec && (
                    <Badge variant="outline" className="font-mono text-[10px]">{selectedMaterialRow.spec} {selectedMaterialRow.grade}</Badge>
                  )}
                  {selectedMaterialRow.uns && selectedMaterialRow.uns !== "--" && (
                    <Badge variant="secondary" className="font-mono text-[10px]">UNS: {selectedMaterialRow.uns}</Badge>
                  )}
                  {selectedMaterialRow.density && (
                    <Badge variant="outline" className="font-mono text-[10px]">ρ: {selectedMaterialRow.density}</Badge>
                  )}
                </div>
                {selectedMaterialRow.nominalComposition && (
                  <div className="text-muted-foreground">{selectedMaterialRow.nominalComposition}</div>
                )}
              </div>
            )}
          </div>
        </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
