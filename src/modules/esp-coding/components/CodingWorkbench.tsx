"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import { Warning as AlertTriangle, Atom, Binary, BookOpen, CaretDown as ChevronDown, Copy, DownloadSimple as Download, FileXls as FileSpreadsheet, Funnel as Filter, Image as ImageIcon, Stack as Layers, PencilSimple as Pencil, ArrowCounterClockwise as RotateCcw, Shapes, Trash as Trash2, UploadSimple as Upload } from "@phosphor-icons/react";
import { toast } from "sonner";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { getAuthToken } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { canAccess } from "@/types/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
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
  toBase62OneChar,
  tokenizeMaterialForm,
  validateAndExplainFlatDimensions,
} from "@/modules/esp-coding/utils/coding-standards";
import { getFormDimensionFields } from "@/modules/esp-coding/utils/form-specs";
import {
  getVesselUiSpec,
  isVesselBodyCategory,
  isVesselPlaceholderValue,
  matchSaddleDiameterBand,
  resolveVesselMtoConsolidation,
} from "@/modules/esp-coding/utils/vessel-specs";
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
  const { user } = useAuth();
  const isAdmin = canAccess(user?.role, "admin");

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

  // Image overrides & upload refs
  const [imageOverrides, setImageOverrides] = useState<{
    products: Record<string, string>;
    forms: Record<string, string>;
    materials: Record<string, string>;
  }>({ products: {}, forms: {}, materials: {} });
  const [visualTarget, setVisualTarget] = useState<"form" | "material">("form");
  const [uploadingImg, setUploadingImg] = useState<"product" | "form" | "material" | null>(null);
  const productFileInputRef = useRef<HTMLInputElement>(null);
  const formFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/esp-coding/images")
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.overrides) {
          setImageOverrides({
            products: data.overrides.products || {},
            forms: data.overrides.forms || {},
            materials: data.overrides.materials || {},
          });
        }
      })
      .catch(() => {});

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
  const activeProductContext = prodQuery.matchingRows[0] || selectedProductRow;

  const allowedMtoDimensions = useMemo(() => {
    if (!selectedProductRow?.fullProductCode || !dataset.mtoDimensions?.length) return [];
    const seen = new Set<string>();
    return dataset.mtoDimensions
      .filter((m) => m.fullProductCode === selectedProductRow.fullProductCode)
      .filter((m) => {
        const key = (m.allowedValue || "").trim().toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [dataset.mtoDimensions, selectedProductRow]);

  const dynamicProdLabels = useMemo(() => {
    const ctx = prodCat || intProd || prodType ? activeProductContext : null;
    const clean = (v?: string | null) => {
      const t = (v || "").trim();
      return t && t !== "--" && t !== "0" ? t : "";
    };
    const isRandomPacking = intProd.trim().toLowerCase() === "random packing";
    if (isRandomPacking) {
      return {
        productType: "Material Type",
        shape: "Packing Type",
        type: "Packing Size",
        liftHoleSize: "Thickness (mm)",
        mtoParam: "",
      };
    }
    return {
      productType: clean(ctx?.p1) || (isRtl ? CODING_COMBO_LABELS.product.productType.fa : CODING_COMBO_LABELS.product.productType.en),
      shape: isRtl ? CODING_COMBO_LABELS.product.shape.fa : CODING_COMBO_LABELS.product.shape.en,
      type: clean(ctx?.p2) || (isRtl ? CODING_COMBO_LABELS.product.type.fa : CODING_COMBO_LABELS.product.type.en),
      liftHoleSize: clean(ctx?.p3) || (isRtl ? CODING_COMBO_LABELS.product.liftHoleSize.fa : CODING_COMBO_LABELS.product.liftHoleSize.en),
      mtoParam:
        clean(ctx?.p4) ||
        allowedMtoDimensions[0]?.parameterName ||
        (isRtl ? "پارامتر ابعادی MTO" : "MTO Parameter"),
    };
  }, [prodCat, intProd, prodType, activeProductContext, allowedMtoDimensions, isRtl]);

  const isPlaceholderForSlot = (
    opts: Array<{ value: string }>,
    allowVesselWords: boolean
  ) =>
    opts.length === 1 &&
    (allowVesselWords
      ? isVesselPlaceholderValue(opts[0]?.value)
      : opts[0]?.value === "--");

  const isVesselBody = isVesselBodyCategory(prodCat);
  const isRandomPackingSel = intProd.trim().toLowerCase() === "random packing";
  const isOnlyPlaceholderShape = isPlaceholderForSlot(prodQuery.shapes, isVesselBody);
  const isOnlyPlaceholderType = isPlaceholderForSlot(prodQuery.types, isVesselBody);
  const isOnlyPlaceholderLift = isPlaceholderForSlot(prodQuery.liftSizes, isVesselBody);
  const isOnlyPlaceholderThk = isPlaceholderForSlot(prodQuery.thicknesses, isVesselBody);
  const isSaddleSupport = isVesselBody && intProd === "Support" && prodType === "Saddle";
  // Hide Shape globally without breaking codes (keep only Random Packing where shape slot holds Packing Type)
  const shouldHideShape = !isRandomPackingSel;
  // Hide any fixed single-item combo (e.g. single Hole Size / single Type / single Thickness) and auto-select silently
  const shouldHideType = isOnlyPlaceholderType || isSaddleSupport || prodQuery.types.length <= 1;
  const shouldHideLift = isOnlyPlaceholderLift || prodQuery.liftSizes.length <= 1;
  const shouldHideThk =
    isRandomPackingSel ||
    (prodQuery.thicknesses.length === 1 && prodQuery.thicknesses[0]?.value === "MTO_Parameter") ||
    isOnlyPlaceholderThk ||
    prodQuery.thicknesses.length <= 1;

  const vesselUiSpec = useMemo(
    () => (isVesselBody ? getVesselUiSpec(intProd, prodType) : null),
    [isVesselBody, intProd, prodType]
  );

  const [vesselFieldVals, setVesselFieldVals] = useState<Record<string, string>>({});
  const [vesselFlags, setVesselFlags] = useState<Record<string, boolean>>({});
  const [vesselSubParts, setVesselSubParts] = useState<Record<string, boolean>>({});
  const [vesselSubPartVals, setVesselSubPartVals] = useState<Record<string, Record<string, string>>>({});
  const [openVesselSpecs, setOpenVesselSpecs] = useState(true);
  const [openSupportBom, setOpenSupportBom] = useState(false);

  useEffect(() => {
    if (!vesselUiSpec) return;
    setVesselFieldVals((prev) => {
      const next: Record<string, string> = {};
      for (const f of vesselUiSpec.fields) {
        next[f.key] = prev[f.key] ?? f.defaultValue;
      }
      return next;
    });
  }, [vesselUiSpec]);

  // Map Support -> Saddle numeric diameter directly to matching MTO band without rendering an 80-row dropdown
  useEffect(() => {
    if (!isSaddleSupport || prodQuery.types.length <= 1) return;
    const dia = parseFloat(vesselFieldVals.diameter || "1500");
    const matchedBand = matchSaddleDiameterBand(
      dia,
      prodQuery.types.map((o) => o.value)
    );
    if (matchedBand && matchedBand !== subType) {
      setSubType(matchedBand);
    }
  }, [isSaddleSupport, vesselFieldVals.diameter, prodQuery.types, subType]);

  const vesselConsolidation = useMemo(() => {
    const prodCode = prodCat ? (prodQuery.productionCategories.find((o) => o.value === prodCat)?.code || "0") : "";
    const ipCode = intProd ? (prodQuery.internalProducts.find((o) => o.value === intProd)?.code || "0") : "";
    const ptCode = prodType ? (prodQuery.productTypes.find((o) => o.value === prodType)?.code || "0") : "";
    const shapeCode = shape ? (prodQuery.shapes.find((o) => o.value === shape)?.code || "0") : "";
    const typeCode = subType ? (prodQuery.types.find((o) => o.value === subType)?.code || "0") : "";
    const liftCode = liftSize ? (prodQuery.liftSizes.find((o) => o.value === liftSize)?.code || "0") : "";
    const isAutoMto = prodQuery.thicknesses.length === 1 && prodQuery.thicknesses[0]?.value === "MTO_Parameter";
    const thkCode = !isAutoMto && thk ? (prodQuery.thicknesses.find((o) => o.value === thk)?.code || "0") : "0";

    return resolveVesselMtoConsolidation({
      productionCategory: prodCat,
      internalProduct: intProd,
      productType: prodType,
      shape,
      type: subType,
      liftHoleSize: liftSize,
      thk,
      codes: { prodCode, ipCode, ptCode, shapeCode, typeCode, liftCode, thkCode },
    });
  }, [prodCat, intProd, prodType, shape, subType, liftSize, thk, prodQuery]);

  const vesselEngineeringSpec = useMemo(() => {
    if (!isVesselBody) return null;
    const primaryFields: Record<string, string> = {};
    for (const f of vesselUiSpec?.fields || []) {
      const val = (vesselFieldVals[f.key] ?? f.defaultValue ?? "").trim();
      if (val) primaryFields[f.key] = val;
    }
    const activeFlags = Object.entries(vesselFlags)
      .filter(([, checked]) => checked)
      .map(([name]) => name);
    const activeSubParts = (vesselUiSpec?.subParts || [])
      .filter((sp) => vesselSubParts[sp.key])
      .map((sp) => ({
        key: sp.key,
        label: sp.label,
        values: vesselSubPartVals[sp.key] || {},
      }));
    return {
      consolidatedProductCode: vesselConsolidation.consolidatedCompactCode,
      consolidatedLegacyCode: vesselConsolidation.consolidatedFullCode,
      mtoAttributes: vesselConsolidation.mtoAttributes,
      primaryFields,
      activeFlags,
      subParts: activeSubParts,
    };
  }, [
    isVesselBody,
    vesselUiSpec,
    vesselFieldVals,
    vesselFlags,
    vesselSubParts,
    vesselSubPartVals,
    vesselConsolidation,
  ]);

  // Auto-select single placeholder or same-as-parent option so downstream combos stay uncluttered
  useEffect(() => {
    if (
      isVesselBody &&
      intProd &&
      !prodType &&
      prodQuery.productTypes.length === 1 &&
      isSameAsPrev(prodQuery.productTypes[0]?.value || "", intProd)
    ) {
      setProdType(prodQuery.productTypes[0].value);
    }
  }, [isVesselBody, intProd, prodType, prodQuery.productTypes]);

  useEffect(() => {
    if (prodType && shouldHideShape && prodQuery.shapes[0]?.value && shape !== prodQuery.shapes[0].value) {
      setShape(prodQuery.shapes[0].value);
    }
  }, [prodType, shouldHideShape, prodQuery.shapes, shape]);

  useEffect(() => {
    if (shape && shouldHideType && prodQuery.types.length === 1 && prodQuery.types[0]?.value && subType !== prodQuery.types[0].value) {
      setSubType(prodQuery.types[0].value);
    }
  }, [shape, shouldHideType, prodQuery.types, subType]);

  useEffect(() => {
    if (subType && shouldHideLift && prodQuery.liftSizes.length === 1 && prodQuery.liftSizes[0]?.value && liftSize !== prodQuery.liftSizes[0].value) {
      setLiftSize(prodQuery.liftSizes[0].value);
    }
  }, [subType, shouldHideLift, prodQuery.liftSizes, liftSize]);

  useEffect(() => {
    if (liftSize && isOnlyPlaceholderThk && prodQuery.thicknesses[0]?.value && thk !== prodQuery.thicknesses[0].value) {
      setThk(prodQuery.thicknesses[0].value);
    }
  }, [liftSize, isOnlyPlaceholderThk, prodQuery.thicknesses, thk]);

  const isSameAsPrev = (val: string, prevVal: string) =>
    Boolean(val && prevVal && val.trim().toLowerCase() === prevVal.trim().toLowerCase());

  useEffect(() => {
    if (allowedMtoDimensions.length > 0) {
      setSelectedMtoDimValue(allowedMtoDimensions[0].allowedValue);
    } else {
      setSelectedMtoDimValue("");
    }
  }, [allowedMtoDimensions]);

  // Auto-select first valid option for each cascading Product combo
  useEffect(() => {
    if (dataset.products.length === 0) return;
    if (!prodCat || !prodQuery.productionCategories.some((o) => o.value === prodCat)) {
      const next = prodQuery.productionCategories[0]?.value || "";
      if (next && prodCat !== next) setProdCat(next);
      return;
    }
    if (!intProd || !prodQuery.internalProducts.some((o) => o.value === intProd)) {
      const next = prodQuery.internalProducts[0]?.value || "";
      if (intProd !== next) setIntProd(next);
      return;
    }
    if (!prodType || !prodQuery.productTypes.some((o) => o.value === prodType)) {
      const next = prodQuery.productTypes[0]?.value || "";
      if (prodType !== next) setProdType(next);
      return;
    }
    if (!shape || !prodQuery.shapes.some((o) => o.value === shape)) {
      const next = prodQuery.shapes[0]?.value || "";
      if (shape !== next) setShape(next);
      return;
    }
    if (!subType || !prodQuery.types.some((o) => o.value === subType)) {
      const next = prodQuery.types[0]?.value || "";
      if (subType !== next) setSubType(next);
      return;
    }
    if (!liftSize || !prodQuery.liftSizes.some((o) => o.value === liftSize)) {
      const next = prodQuery.liftSizes[0]?.value || "";
      if (liftSize !== next) setLiftSize(next);
      return;
    }
    if (!thk || !prodQuery.thicknesses.some((o) => o.value === thk)) {
      const next = prodQuery.thicknesses[0]?.value || "";
      if (thk !== next) setThk(next);
    }
  }, [dataset.products.length, prodQuery, prodCat, intProd, prodType, shape, subType, liftSize, thk]);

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

  // Auto-select first valid option for each cascading Form combo
  useEffect(() => {
    if (dataset.forms.length === 0) return;
    if (!genForm || !formQuery.generalForms.some((o) => o.value === genForm)) {
      const next = formQuery.generalForms[0]?.value || "";
      if (next && genForm !== next) setGenForm(next);
      return;
    }
    if (!catForm || !formQuery.categoryForms.some((o) => o.value === catForm)) {
      const next = formQuery.categoryForms[0]?.value || "";
      if (catForm !== next) setCatForm(next);
      return;
    }
    if (!subForm || !formQuery.subForms.some((o) => o.value === subForm)) {
      const next = formQuery.subForms[0]?.value || "";
      if (subForm !== next) setSubForm(next);
    }
  }, [dataset.forms.length, formQuery, genForm, catForm, subForm]);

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

  // Auto-select first valid option for each cascading Material combo (and reconcile when Form Filter is ON)
  useEffect(() => {
    if (dataset.materials.length === 0) return;
    if (!basicMat || !matQuery.basicMaterials.some((o) => o.value === basicMat)) {
      const next = matQuery.basicMaterials[0]?.value || "";
      if (basicMat !== next) setBasicMat(next);
      return;
    }
    if (!subMat || !matQuery.subMaterials.some((o) => o.value === subMat)) {
      const next = matQuery.subMaterials[0]?.value || "";
      if (subMat !== next) setSubMat(next);
      return;
    }
    if (!groupMat || !matQuery.materialGroups.some((o) => o.value === groupMat)) {
      const next = matQuery.materialGroups[0]?.value || "";
      if (groupMat !== next) setGroupMat(next);
      return;
    }
    if (!spec || !matQuery.specs.some((o) => o.value === spec)) {
      const next = matQuery.specs[0]?.value || "";
      if (spec !== next) setSpec(next);
      return;
    }
    if (!grade || !matQuery.grades.some((o) => o.value === grade)) {
      const next = matQuery.grades[0]?.value || "";
      if (grade !== next) setGrade(next);
      return;
    }
    if (!classVal || !matQuery.classes.some((o) => o.value === classVal)) {
      const next = matQuery.classes[0]?.value || "";
      if (classVal !== next) setClassVal(next);
    }
  }, [dataset.materials.length, matQuery, basicMat, subMat, groupMat, spec, grade, classVal]);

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
    const exportedProductCode = vesselConsolidation.isVesselBody
      ? vesselConsolidation.consolidatedFullCode
      : composite.productCode;
    const payload = {
      exportedAt: new Date().toISOString(),
      compositeCode: composite.compositeCode,
      productCode: exportedProductCode,
      compactProductCode: vesselConsolidation.isVesselBody
        ? vesselConsolidation.consolidatedCompactCode
        : undefined,
      formCode: composite.formCode,
      materialCode: composite.materialCode,
      product: selectedProductRow,
      vesselEngineeringSpec,
      form: selectedFormRow,
      material: selectedMaterialRow,
      warnings: composite.warnings,
      errors: composite.errors,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `esp-coding-${exportedProductCode || "item"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const exportedProductCode = vesselConsolidation.isVesselBody
      ? vesselConsolidation.consolidatedFullCode
      : composite.productCode;
    const headers = [
      "Composite_Code",
      "Product_Code",
      "Compact_Base_Code",
      "Form_Code",
      "Material_Code",
      "ESP_Type",
      "Production_Category",
      "Internal_Product",
      "Product_Type",
      "MTO_Engineering_Spec",
      "MtoDoc",
      "MtoFormat",
      "MAT_ID",
      "SPEC",
      "GRADE",
      "UNS",
    ];
    const row = [
      composite.compositeCode,
      exportedProductCode,
      vesselConsolidation.isVesselBody ? vesselConsolidation.consolidatedCompactCode : "",
      composite.formCode,
      composite.materialCode,
      selectedProductRow?.espType || "",
      selectedProductRow?.productionCategory || "",
      selectedProductRow?.internalProduct || "",
      selectedProductRow?.productType || "",
      vesselEngineeringSpec ? JSON.stringify(vesselEngineeringSpec) : "",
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
    const techRaw =
      allowedMtoDimensions.length > 0 && selectedMtoDimValue
        ? selectedMtoDimCode
        : !isAutoMto && thk
        ? toBase62OneChar(prodQuery.thicknesses.find((o) => o.value === thk)?.code || "0")
        : "0";

    if (isVesselBody) {
      const legacyCode =
        (selectedProductRow?.fullProductCode || "").replace(/-/g, "") ||
        vesselConsolidation.consolidatedFullCode.replace(/-/g, "");
      const compactCode = vesselConsolidation.consolidatedCompactCode || "E8000000";

      rows.push({
        key: "vessel-summary",
        label: isRtl ? "فول کد مخزن ← کد یکسان ۸ کاراکتری Base-62" : "Vessel Full → Uniform 8-Char Base-62",
        from: `${legacyCode} (${legacyCode.length})`,
        to: `${compactCode} (${compactCode.length})`,
        dotClass: "bg-indigo-500",
        fromClass: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
        toClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30 font-bold",
      });

      if (vesselConsolidation.consolidatedFullCode !== (selectedProductRow?.fullProductCode || "")) {
        rows.push({
          key: "vessel-mto-fold",
          label: isRtl ? "تجمیع ابعاد و سایزها در جدول مرجع (کد ثابت)" : "MTO Size/Band Consolidation",
          from: selectedProductRow?.fullProductCode || legacyCode,
          to: vesselConsolidation.consolidatedFullCode,
          dotClass: "bg-emerald-500",
          fromClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
          toClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 font-bold",
        });
      }

      return rows;
    }

    if (selectedProductRow) {
      const legacyCode =
        (selectedProductRow.fullProductCode || "").replace(/-/g, "") ||
        `E${pCode.padStart(2, "0")}${ipCode.padStart(2, "0")}${ptCode.padStart(2, "0")}${shCode.padStart(2, "0")}${tpCode.padStart(2, "0")}${lfCode.padStart(2, "0")}${(selectedProductRow.thkCode || "0").padStart(2, "0")}`;
      const option1Code = `E${toBase62OneChar(pCode)}${toBase62OneChar(ipCode)}${toBase62OneChar(ptCode)}${toBase62OneChar(shCode)}${toBase62OneChar(tpCode)}${toBase62OneChar(lfCode)}${techRaw}`;
      rows.push({
        key: "full-summary",
        label: isRtl ? "فول کد ← کد یکسان ۸ کاراکتری Base-62" : "Full Code → Uniform 8-Char Base-62",
        from: `${legacyCode} (${legacyCode.length})`,
        to: `${option1Code} (${option1Code.length})`,
        dotClass: "bg-indigo-500",
        fromClass: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
        toClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30 font-bold",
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
    isVesselBody,
    vesselConsolidation,
    isRtl,
  ]);

  const [activeTab, setActiveTab] = useState<"product" | "form-material">("product");
  const [openGuideSections, setOpenGuideSections] = useState({
    specs: true,
    conversion: true,
  });
  const [openFormGuideSections, setOpenFormGuideSections] = useState({
    form: true,
    material: false,
    formConv: true,
    matConv: true,
  });

  const toggleGuideSection = (key: "specs" | "conversion") => {
    setOpenGuideSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleFormGuideSection = (key: "form" | "material" | "formConv" | "matConv") => {
    setOpenFormGuideSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const formBase62Summary = useMemo(() => {
    if (!genForm || !catForm || !subForm) return null;
    const gfCode = formQuery.generalForms.find((o) => o.value === genForm)?.code || "0";
    const cfCode = formQuery.categoryForms.find((o) => o.value === catForm)?.code || "0";
    const sfCode = formQuery.subForms.find((o) => o.value === subForm)?.code || "0";
    const varCode = selectedFormRow ? (selectedFormRow.subFormIdOtherTbl || "0").slice(-1) : "0";
    const legacyForm = `R${gfCode.padStart(2, "0")}${cfCode.padStart(2, "0")}${sfCode.padStart(2, "0")}${varCode || "0"}`;
    const compactForm = `R${toBase62OneChar(gfCode)}${toBase62OneChar(cfCode)}${toBase62OneChar(sfCode)}${toBase62OneChar(varCode || "0")}${formDimBase62Breakdown.base62}`;
    return {
      label: isRtl ? "فول کد فرم ← کد فشرده Base-62" : "Full Form → Compact Base-62",
      from: `${legacyForm} (${legacyForm.length})`,
      to: `${compactForm} (${compactForm.length})`,
    };
  }, [genForm, catForm, subForm, selectedFormRow, formQuery, formDimBase62Breakdown, isRtl]);

  const materialBase62Summary = useMemo(() => {
    if (!basicMat || !subMat || !spec) return null;
    const bmCode = matQuery.basicMaterials.find((o) => o.value === basicMat)?.code || "0";
    const smCode = matQuery.subMaterials.find((o) => o.value === subMat)?.code || "0";
    const gmCode = groupMat ? (matQuery.materialGroups.find((o) => o.value === groupMat)?.code || "0") : "0";
    const spCode = matQuery.specs.find((o) => o.value === spec)?.code || "0";
    const grCode = grade ? (matQuery.grades.find((o) => o.value === grade)?.code || "0") : "0";
    const clCode = classVal ? (matQuery.classes.find((o) => o.value === classVal)?.code || "0") : "0";
    const legacyMat = `M${bmCode}${smCode.padStart(2, "0")}${gmCode.padStart(2, "0")}${spCode.padStart(2, "0")}${grCode.padStart(2, "0")}${clCode.padStart(2, "0")}`;
    const compactMat = `M${toBase62OneChar(bmCode)}${toBase62OneChar(smCode)}${toBase62OneChar(gmCode)}${toBase62OneChar(spCode)}${toBase62OneChar(grCode)}${toBase62OneChar(clCode)}`;
    return {
      label: isRtl ? "فول کد متریال ← کد فشرده Base-62" : "Full Material → Compact Base-62",
      from: `${legacyMat} (${legacyMat.length})`,
      to: `${compactMat} (${compactMat.length})`,
    };
  }, [basicMat, subMat, groupMat, spec, grade, classVal, matQuery, isRtl]);

  const formImageKey = useMemo(
    () => (genForm && catForm && subForm ? `${genForm}::${catForm}::${subForm}` : ""),
    [genForm, catForm, subForm]
  );

  const materialImageKey = useMemo(
    () =>
      selectedMaterialRow?.matId ||
      (basicMat && subMat && spec ? `${basicMat}::${subMat}::${spec}::${grade}` : ""),
    [selectedMaterialRow, basicMat, subMat, spec, grade]
  );

  const hasCustomProductPic = Boolean(selectedProductRow?.id && imageOverrides.products[selectedProductRow.id]);
  const hasCustomFormPic = Boolean(formImageKey && imageOverrides.forms[formImageKey]);
  const hasCustomMaterialPic = Boolean(materialImageKey && imageOverrides.materials[materialImageKey]);

  const productPicUrl = useMemo(() => {
    if (selectedProductRow?.id && imageOverrides.products[selectedProductRow.id]) {
      const ov = imageOverrides.products[selectedProductRow.id];
      return ov === "__DELETED__" ? "" : ov;
    }
    const raw = selectedProductRow?.pic?.trim() || "";
    if (!raw) return "";
    if (raw.startsWith("/coding-docs/")) return raw;
    const m = raw.match(/Document[\/\\](.+)$/i);
    return m ? "/coding-docs/" + m[1].replace(/\\/g, "/") : raw;
  }, [selectedProductRow, imageOverrides.products]);

  const formPicUrl = useMemo(() => {
    if (formImageKey && imageOverrides.forms[formImageKey]) {
      const ov = imageOverrides.forms[formImageKey];
      return ov === "__DELETED__" ? "" : ov;
    }
    if (catForm === "Perforated Sheet") return "/coding-docs/Production Form/PerfRound.png";
    if (selectedFormRow?.refPic) return selectedFormRow.refPic;
    return "/coding-docs/Production Form/Plate2.png";
  }, [formImageKey, imageOverrides.forms, catForm, selectedFormRow]);

  const materialPicUrl = useMemo(() => {
    if (materialImageKey && imageOverrides.materials[materialImageKey]) {
      const ov = imageOverrides.materials[materialImageKey];
      return ov === "__DELETED__" ? "" : ov;
    }
    return selectedMaterialRow?.pic || "";
  }, [materialImageKey, imageOverrides.materials, selectedMaterialRow]);

  const effectiveVisualTarget = linkFormToMat ? "form" : visualTarget;
  const activeTab2PicUrl = effectiveVisualTarget === "material" ? materialPicUrl : formPicUrl;
  const activeTab2TargetKey = effectiveVisualTarget === "material" ? materialImageKey : formImageKey;
  const activeTab2HasCustom = effectiveVisualTarget === "material" ? hasCustomMaterialPic : hasCustomFormPic;

  const handleUploadImage = async (targetType: "product" | "form" | "material", targetKey: string, file?: File | null) => {
    if (!isAdmin || !file || !targetKey) return;
    setUploadingImg(targetType);
    try {
      const fd = new FormData();
      fd.append("targetType", targetType);
      fd.append("targetKey", targetKey);
      fd.append("file", file);
      const token = getAuthToken();
      const res = await fetchWithTimeout("/api/esp-coding/images", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: fd,
      }, 45000);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed");
      if (data?.overrides) {
        setImageOverrides({
          products: data.overrides.products || {},
          forms: data.overrides.forms || {},
          materials: data.overrides.materials || {},
        });
      }
      toast.success(isRtl ? "تصویر با موفقیت ذخیره شد" : "Image saved successfully");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : isRtl ? "خطا در آپلود تصویر" : "Failed to upload image");
    } finally {
      setUploadingImg(null);
    }
  };

  const handleDeleteOrResetImage = async (
    targetType: "product" | "form" | "material",
    targetKey: string,
    mode: "delete" | "reset"
  ) => {
    if (!isAdmin || !targetKey) return;
    try {
      const token = getAuthToken();
      const res = await fetchWithTimeout("/api/esp-coding/images", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ targetType, targetKey, mode }),
      }, 20000);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Action failed");
      if (data?.overrides) {
        setImageOverrides({
          products: data.overrides.products || {},
          forms: data.overrides.forms || {},
          materials: data.overrides.materials || {},
        });
        toast.success(
          mode === "delete"
            ? isRtl ? "تصویر حذف شد" : "Image deleted"
            : isRtl ? "تصویر به حالت پیش‌فرض برگشت" : "Reverted to default image"
        );
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : mode === "delete"
          ? isRtl ? "خطا در حذف تصویر" : "Failed to delete image"
          : isRtl ? "خطا در بازنشانی تصویر" : "Failed to reset image"
      );
    }
  };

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

      {/* 2-Tab Interactive Workbench */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "product" | "form-material")}
        className="flex flex-col gap-3 lg:flex-1 lg:min-h-0"
      >
        <TabsList className="shrink-0">
          <TabsTrigger value="product">
            <Binary />
            <span>{isRtl ? "۱. کدگذاری محصول و راهنمای تصویری" : "1. Product Coding & Visual Guide"}</span>
          </TabsTrigger>
          <TabsTrigger value="form-material">
            <Shapes />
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
            segments={
              isVesselBody
                ? vesselConsolidation.segments
                : [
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
                      label: dynamicProdLabels.productType,
                      isEmpty: !prodType,
                    },
                    {
                      code: shape ? toBase62OneChar(prodQuery.shapes.find((o) => o.value === shape)?.code || "0") : "-",
                      label: dynamicProdLabels.shape,
                      isEmpty: !shape,
                    },
                    {
                      code: subType ? toBase62OneChar(prodQuery.types.find((o) => o.value === subType)?.code || "0") : "-",
                      label: dynamicProdLabels.type,
                      isEmpty: !subType,
                    },
                    {
                      code: liftSize ? toBase62OneChar(prodQuery.liftSizes.find((o) => o.value === liftSize)?.code || "0") : "-",
                      label: dynamicProdLabels.liftHoleSize,
                      isEmpty: !liftSize,
                    },
                    ...(allowedMtoDimensions.length > 0
                      ? [{ code: selectedMtoDimValue ? selectedMtoDimCode : "0", label: allowedMtoDimensions[0].parameterName || "MTO", isEmpty: false }]
                      : prodQuery.thicknesses.length === 1 && prodQuery.thicknesses[0]?.value === "MTO_Parameter"
                      ? [{ code: "0", label: "MTO_Parameter", isEmpty: false }]
                      : [
                          {
                            code: thk ? toBase62OneChar(prodQuery.thicknesses.find((o) => o.value === thk)?.code || "0") : "0",
                            label: "Tech Spec",
                            isEmpty: false,
                          },
                        ]),
                  ]
            }
            onCopy={(c) => copyText(c, isRtl ? "کد محصول" : "Product Code")}
            copyTitle={isRtl ? "کپی کد محصول" : "Copy Product Code"}
          />

          <div className="space-y-2.5 lg:flex-1 lg:overflow-y-auto px-1 py-0.5">
            {[
              { key: "prodCat", label: isRtl ? CODING_COMBO_LABELS.product.productionCategory.fa : CODING_COMBO_LABELS.product.productionCategory.en, val: prodCat, prevVal: "", opts: prodQuery.productionCategories, isMtoSlot: false, onChange: (v: string) => { setProdCat(v); setIntProd(""); setProdType(""); setShape(""); setSubType(""); setLiftSize(""); setThk(""); } },
              { key: "intProd", label: isRtl ? CODING_COMBO_LABELS.product.internalProduct.fa : CODING_COMBO_LABELS.product.internalProduct.en, val: intProd, prevVal: prodCat, opts: prodQuery.internalProducts, isMtoSlot: false, onChange: (v: string) => { setIntProd(v); setProdType(""); setShape(""); setSubType(""); setLiftSize(""); setThk(""); } },
              ...(isVesselBody && prodQuery.productTypes.length <= 1 && isSameAsPrev(prodQuery.productTypes[0]?.value || "", intProd)
                ? []
                : [{ key: "prodType", label: dynamicProdLabels.productType, val: prodType, prevVal: intProd, opts: prodQuery.productTypes, isMtoSlot: false, onChange: (v: string) => { setProdType(v); setShape(""); setSubType(""); setLiftSize(""); setThk(""); } }]),
              ...(shouldHideShape
                ? []
                : [{ key: "shape", label: dynamicProdLabels.shape, val: shape, prevVal: prodType, opts: prodQuery.shapes, isMtoSlot: false, onChange: (v: string) => { setShape(v); setSubType(""); setLiftSize(""); setThk(""); } }]),
              ...(shouldHideType
                ? []
                : [{ key: "subType", label: dynamicProdLabels.type, val: subType, prevVal: shouldHideShape ? prodType : shape, opts: prodQuery.types, isMtoSlot: vesselConsolidation.isTypeMtoOnly, onChange: (v: string) => { setSubType(v); setLiftSize(""); setThk(""); } }]),
              ...(shouldHideLift
                ? []
                : [{ key: "liftSize", label: dynamicProdLabels.liftHoleSize, val: liftSize, prevVal: shouldHideType ? (shouldHideShape ? prodType : shape) : subType, opts: prodQuery.liftSizes, isMtoSlot: vesselConsolidation.isLiftMtoOnly, onChange: (v: string) => { setLiftSize(v); setThk(""); } }]),
              ...(shouldHideThk
                ? []
                : [{ key: "thk", label: dynamicProdLabels.mtoParam, val: thk, prevVal: shouldHideLift ? subType : liftSize, opts: prodQuery.thicknesses, isMtoSlot: vesselConsolidation.isThkMtoOnly, onChange: setThk }]),
            ].map((field) => {
              const selectedOpt = field.opts.find((o) => o.value === field.val);
              const isMtoConsolidated = field.isMtoSlot;
              const badgeCode = isMtoConsolidated
                ? "MTO"
                : field.val
                ? isVesselBody && isVesselPlaceholderValue(field.val)
                  ? "0"
                  : selectedOpt?.code || ""
                : "";
              return (
                <div
                  key={field.key}
                  dir="ltr"
                  className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3"
                >
                  {/* Exception for Product Coding: title sits to the physical LEFT of the combobox */}
                  <div
                    dir={isRtl ? "rtl" : "ltr"}
                    className="sm:w-44 md:w-52 shrink-0 flex items-center justify-between sm:justify-start gap-1.5"
                  >
                    <Label className="text-[11px] font-medium text-muted-foreground text-start leading-tight">
                      {field.label}
                    </Label>
                    {isMtoConsolidated && (
                      <Badge
                        variant="outline"
                        className="text-[9px] px-1.5 py-0 h-4 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 shrink-0"
                      >
                        MTO
                      </Badge>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 flex items-center gap-1.5">
                    <Combobox
                      value={field.val}
                      onChange={field.onChange}
                      options={field.opts.map((o) => ({ value: o.value, label: o.value }))}
                      placeholder={`Select ${field.label}`}
                      size="sm"
                      dir="ltr"
                      className="flex-1"
                    />
                    <span
                      className={cn(
                        "h-8 min-w-8 px-1.5 shrink-0 rounded-lg border font-mono text-[10px] font-bold flex items-center justify-center select-none",
                        isMtoConsolidated
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                          : badgeCode
                          ? "bg-primary/10 border-primary/25 text-primary"
                          : "bg-muted/40 border-border/50 text-muted-foreground/50"
                      )}
                      dir="ltr"
                      title={isMtoConsolidated ? (isRtl ? "این پارامتر در MTO ذخیره می‌شود و کد جدیدی نمی‌سازد" : "Stored as MTO attribute; Base Product Code stays unchanged") : undefined}
                    >
                      {badgeCode || "-"}
                    </span>
                  </div>
                </div>
              );
            })}

            {isVesselBody && vesselUiSpec && (vesselUiSpec.fields.length > 0 || (vesselUiSpec.subParts && vesselUiSpec.subParts.length > 0)) && (() => {
              const activeSubPartsCount = (vesselUiSpec.subParts || []).filter((sp) => vesselSubParts[sp.key]).length;
              const summaryText = vesselUiSpec.fields
                .slice(0, 3)
                .map((f) => `${f.labelEn.split(" (")[0]}: ${vesselFieldVals[f.key] ?? f.defaultValue}`)
                .join(" • ");

              return (
                <div className="space-y-2 pt-1.5 border-t border-border/40">
                  {/* Collapsible Engineering & MTO Dimensions Drawer (Does NOT inflate Product Code) */}
                  <div className="rounded-xl border border-border/50 bg-muted/20 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenVesselSpecs((v) => !v)}
                      className="w-full px-3 py-2 flex items-center justify-between gap-2 text-start hover:bg-muted/40 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Layers className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="text-[11px] font-bold text-foreground truncate">
                          {isRtl ? "مشخصات ابعادی و MTO (بدون تولید کد جدید)" : "Engineering / MTO Specs (Fixed Base Code)"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isSaddleSupport && subType && (
                          <Badge variant="secondary" className="font-mono text-[9.5px] h-5 px-1.5">
                            MTO: {subType}
                          </Badge>
                        )}
                        {!openVesselSpecs && summaryText && (
                          <span className="hidden sm:inline text-[10px] font-mono text-muted-foreground truncate max-w-[180px]" dir="ltr">
                            {summaryText}
                          </span>
                        )}
                        <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", openVesselSpecs && "rotate-180")} />
                      </div>
                    </button>

                    {openVesselSpecs && (
                      <div className="px-3 pb-3 pt-2 border-t border-border/40 space-y-2.5 bg-background/40">
                        {vesselUiSpec.fields.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {vesselUiSpec.fields.map((vf) => (
                              <div key={vf.key} className="space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <Label className="text-[10.5px] text-muted-foreground">
                                    {isRtl ? vf.labelFa : vf.labelEn}
                                  </Label>
                                  {isSaddleSupport && vf.key === "diameter" && subType && (
                                    <span className="text-[9.5px] font-mono text-emerald-600 dark:text-emerald-400" dir="ltr">
                                      [{subType}]
                                    </span>
                                  )}
                                </div>
                                {vf.kind === "select" && vf.options ? (
                                  <Combobox
                                    value={vesselFieldVals[vf.key] ?? vf.defaultValue}
                                    onChange={(v) => setVesselFieldVals((prev) => ({ ...prev, [vf.key]: v }))}
                                    options={vf.options.map((opt) => ({ value: opt, label: opt }))}
                                    size="sm"
                                    dir="ltr"
                                    className="font-mono"
                                  />
                                ) : (
                                  <Input
                                    value={vesselFieldVals[vf.key] ?? vf.defaultValue}
                                    onChange={(e) => setVesselFieldVals((prev) => ({ ...prev, [vf.key]: e.target.value }))}
                                    className="h-8 text-xs font-mono"
                                    dir="ltr"
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {vesselUiSpec.flags && vesselUiSpec.flags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {vesselUiSpec.flags.map((flag) => {
                              const active = Boolean(vesselFlags[flag]);
                              return (
                                <button
                                  key={flag}
                                  type="button"
                                  onClick={() => setVesselFlags((prev) => ({ ...prev, [flag]: !prev[flag] }))}
                                  className={cn(
                                    "px-2.5 py-1 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors",
                                    active
                                      ? "bg-primary/15 border-primary/40 text-primary"
                                      : "bg-muted/30 border-border/50 text-muted-foreground hover:text-foreground"
                                  )}
                                >
                                  {flag}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {vesselUiSpec.subParts && vesselUiSpec.subParts.length > 0 && (
                          <div className="rounded-lg border border-border/50 bg-background/60 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => setOpenSupportBom((v) => !v)}
                              className="w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-start hover:bg-muted/30 transition-colors cursor-pointer"
                            >
                              <span className="text-[10.5px] font-semibold text-foreground/85">
                                {isRtl ? "اجزای فرعی BOM ساپورت (خارج از کد محصول)" : "Support BOM Sub-Components (Non-Code Specs)"}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Badge variant={activeSubPartsCount > 0 ? "default" : "secondary"} className="h-4.5 px-1.5 text-[9.5px] fa-num">
                                  {activeSubPartsCount}/{vesselUiSpec.subParts.length}
                                </Badge>
                                <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", openSupportBom && "rotate-180")} />
                              </div>
                            </button>

                            {openSupportBom && (
                              <div className="p-2.5 pt-2 border-t border-border/40 space-y-2">
                                <div className="flex flex-wrap gap-1.5">
                                  {vesselUiSpec.subParts.map((sp) => {
                                    const checked = Boolean(vesselSubParts[sp.key]);
                                    return (
                                      <button
                                        key={sp.key}
                                        type="button"
                                        onClick={() => setVesselSubParts((prev) => ({ ...prev, [sp.key]: !prev[sp.key] }))}
                                        className={cn(
                                          "px-2 py-1 rounded-lg border text-[10px] font-medium cursor-pointer transition-colors",
                                          checked
                                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                                            : "bg-muted/30 border-border/50 text-muted-foreground hover:text-foreground"
                                        )}
                                      >
                                        {sp.label}
                                      </button>
                                    );
                                  })}
                                </div>
                                {vesselUiSpec.subParts
                                  .filter((sp) => vesselSubParts[sp.key])
                                  .map((sp) => (
                                    <div key={sp.key} className="p-2 rounded-xl bg-muted/25 border border-border/50 space-y-1.5">
                                      <div className="text-[10.5px] font-bold text-foreground/85">{sp.label}</div>
                                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                        {sp.fields.map((fld) => (
                                          <div key={fld} className="space-y-0.5">
                                            <Label className="text-[9.5px] text-muted-foreground">{fld}</Label>
                                            <Input
                                              value={vesselSubPartVals[sp.key]?.[fld] || ""}
                                              onChange={(e) =>
                                                setVesselSubPartVals((prev) => ({
                                                  ...prev,
                                                  [sp.key]: { ...(prev[sp.key] || {}), [fld]: e.target.value },
                                                }))
                                              }
                                              className="h-7 text-[11px] font-mono"
                                              dir="ltr"
                                            />
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {intProd.trim().toLowerCase() !== "random packing" && selectedProductRow && allowedMtoDimensions.length > 0 && (() => {
              const mtoIdx = allowedMtoDimensions.findIndex((d) => d.allowedValue === selectedMtoDimValue);
              const mtoItem = mtoIdx >= 0 ? allowedMtoDimensions[mtoIdx] : null;
              const mtoBadgeNum = mtoItem
                ? String(!Number.isNaN(parseInt(mtoItem.originalThkCode || "", 10)) && parseInt(mtoItem.originalThkCode || "", 10) > 0 ? parseInt(mtoItem.originalThkCode || "", 10) : mtoIdx + 1)
                : "";
              return (
                <div
                  dir="ltr"
                  className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3"
                >
                  <div
                    dir={isRtl ? "rtl" : "ltr"}
                    className="sm:w-44 md:w-52 shrink-0 flex items-center gap-1.5"
                  >
                    <Label className="text-[11px] font-medium text-muted-foreground text-start leading-tight">
                      {dynamicProdLabels.mtoParam}
                    </Label>
                  </div>
                  <div className="flex-1 min-w-0 flex items-center gap-1.5">
                    <Combobox
                      value={selectedMtoDimValue}
                      onChange={setSelectedMtoDimValue}
                      options={allowedMtoDimensions.map((d) => ({ value: d.allowedValue, label: d.allowedValue }))}
                      size="sm"
                      dir="ltr"
                      className="flex-1"
                    />
                    <span
                      className={cn(
                        "size-8 shrink-0 rounded-lg border font-mono text-xs font-bold flex items-center justify-center select-none",
                        mtoBadgeNum
                          ? "bg-primary/10 border-primary/25 text-primary"
                          : "bg-muted/40 border-border/50 text-muted-foreground/50"
                      )}
                      dir="ltr"
                    >
                      {mtoBadgeNum || "-"}
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        </Card>

        {/* PRODUCT PREVIEW & GUIDE */}
        <Card className="p-4 rounded-2xl border-border/60 flex flex-col gap-3 lg:h-full lg:min-h-0">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5 min-h-[38px] gap-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <ImageIcon className="size-4 text-primary" />
              <span>{isRtl ? "تصویر و راهنمای مهندسی محصول" : "Product Visual & Engineering Guide"}</span>
            </span>
            <div className="flex items-center gap-1.5">
              {isAdmin && selectedProductRow && (
                <>
                  <input
                    ref={productFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      handleUploadImage("product", selectedProductRow.id, f);
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploadingImg === "product"}
                    onClick={() => productFileInputRef.current?.click()}
                    className="h-7 px-2 text-[10px] rounded-lg gap-1"
                  >
                    {productPicUrl ? <Pencil className="size-3" /> : <Upload className="size-3" />}
                    <span>
                      {uploadingImg === "product"
                        ? isRtl ? "در حال ذخیره..." : "Saving..."
                        : productPicUrl
                        ? isRtl ? "ویرایش عکس" : "Edit Photo"
                        : isRtl ? "افزودن عکس" : "Add Photo"}
                    </span>
                  </Button>
                  {productPicUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteOrResetImage("product", selectedProductRow.id, "delete")}
                      className="h-7 px-1.5 text-[10px] rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10"
                      title={isRtl ? "حذف عکس" : "Delete photo"}
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  )}
                  {hasCustomProductPic && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteOrResetImage("product", selectedProductRow.id, "reset")}
                      className="h-7 px-1.5 text-[10px] rounded-lg text-muted-foreground hover:text-foreground"
                      title={isRtl ? "بازگشت به عکس پیش‌فرض" : "Revert to default image"}
                    >
                      <RotateCcw className="size-3" />
                    </Button>
                  )}
                </>
              )}
              {selectedProductRow?.espType && (
                <Badge variant="outline" className="font-mono text-[10px]">{selectedProductRow.espType}</Badge>
              )}
            </div>
          </div>
          <div className="flex-1 lg:overflow-y-auto px-1 py-0.5 space-y-3">
            {(composite.errors.length > 0 || composite.warnings.length > 0) && (
              <div className="p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 flex flex-col gap-1">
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
                      {isVesselBody
                        ? isRtl
                          ? "در بخش Vessel Body و Support تمام ابعاد عددی، بازه‌های قطر (مثل ۸۰ ردیف Saddle)، سایزهای Body Flange/پروفیل/پیچ و اجزای فرعی BOM بدون تغییر کد محصول در مشخصات MTO نگهداری می‌شوند تا تعداد کدهای پایه کاتالوگ ثابت و محدود بماند."
                          : "In Vessel Body & Support, continuous dimensions, Saddle diameter bands, Body Flange/Leg/Lug sizes, and BOM sub-components attach as MTO specs so the Base Product Code count never explodes."
                        : isRtl
                        ? "تمامی محصولات (از جمله Vessel Body و Support) به فرمت یکپارچه و طول ثابت دقیقاً ۸ کاراکتری Base-62 (پیشوند E + ۷ بخش تک‌کاراکتری) بدون تغییر طول کدگذاری می‌شوند."
                        : "Every product (including Vessel Body & Support) encodes into a uniform, fixed 8-character Base-62 code (prefix E + 7 single-char slots) with zero length variance."}
                    </div>
                    {isVesselBody && vesselConsolidation.mtoAttributes.length > 0 && (
                      <div className="px-2 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-800 dark:text-emerald-200 flex flex-wrap items-center gap-1.5">
                        {vesselConsolidation.mtoAttributes.map((attr) => (
                          <span key={attr.labelEn} className="px-1.5 py-0.5 rounded bg-background/80 border border-emerald-500/25 font-mono">
                            {isRtl ? attr.labelFa : attr.labelEn}: {attr.value}
                          </span>
                        ))}
                      </div>
                    )}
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
                code: genForm ? toBase62OneChar(formQuery.generalForms.find((o) => o.value === genForm)?.code || "0") : "-",
                label: "General Form",
                isEmpty: !genForm,
              },
              {
                code: catForm ? toBase62OneChar(formQuery.categoryForms.find((o) => o.value === catForm)?.code || "0") : "-",
                label: "Category Form",
                isEmpty: !catForm,
              },
              {
                code: subForm ? toBase62OneChar(formQuery.subForms.find((o) => o.value === subForm)?.code || "0") : "-",
                label: "Sub Form",
                isEmpty: !subForm,
              },
              {
                code: subForm && selectedFormRow ? toBase62OneChar(selectedFormRow.subFormIdOtherTbl || "0") : "-",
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

          <div className="space-y-2.5 lg:flex-1 lg:overflow-y-auto px-1 py-0.5">
            {[
              { label: isRtl ? CODING_COMBO_LABELS.form.generalForm.fa : CODING_COMBO_LABELS.form.generalForm.en, val: genForm, opts: formQuery.generalForms, onChange: (v: string) => { setGenForm(v); setCatForm(""); setSubForm(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.form.categoryForm.fa : CODING_COMBO_LABELS.form.categoryForm.en, val: catForm, opts: formQuery.categoryForms, onChange: (v: string) => { setCatForm(v); setSubForm(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.form.subForm.fa : CODING_COMBO_LABELS.form.subForm.en, val: subForm, opts: formQuery.subForms, onChange: setSubForm },
            ].map((field) => {
              const badgeCode = field.val ? (field.opts.find((o) => o.value === field.val)?.code || "") : "";
              return (
                <div key={field.label} className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">{field.label}</Label>
                  <div className="flex items-center gap-1.5">
                    <Combobox
                      value={field.val}
                      onChange={field.onChange}
                      options={field.opts.map((o) => ({ value: o.value, label: o.value }))}
                      placeholder={`Select ${field.label}`}
                      size="sm"
                      className="flex-1"
                    />
                    <span
                      className={cn(
                        "size-8 shrink-0 rounded-lg border font-mono text-xs font-bold flex items-center justify-center select-none",
                        badgeCode
                          ? "bg-primary/10 border-primary/25 text-primary"
                          : "bg-muted/40 border-border/50 text-muted-foreground/50"
                      )}
                      dir="ltr"
                    >
                      {badgeCode || "-"}
                    </span>
                  </div>
                </div>
              );
            })}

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
                    {field.kind === "select" && field.options ? (() => {
                      const optCode = field.options.find((opt) => opt.value === val)?.code ?? "";
                      return (
                        <div className="flex items-center gap-1.5">
                          <Combobox
                            value={val}
                            onChange={setVal}
                            options={field.options.map((opt) => ({
                              value: opt.value,
                              label: `${opt.value}${opt.meta ? ` (${opt.meta} mm)` : ""}`,
                            }))}
                            placeholder={fieldLabel}
                            size="sm"
                            dir="ltr"
                            className="flex-1 font-mono"
                          />
                          <span
                            className={cn(
                              "size-8 shrink-0 rounded-lg border font-mono text-xs font-bold flex items-center justify-center select-none",
                              optCode !== ""
                                ? "bg-primary/10 border-primary/25 text-primary"
                                : "bg-muted/40 border-border/50 text-muted-foreground/50"
                            )}
                            dir="ltr"
                          >
                            {optCode !== "" ? optCode : "-"}
                          </span>
                        </div>
                      );
                    })() : (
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
          </div>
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
              { code: basicMat ? "M" : "-", label: "Prefix", isEmpty: !basicMat },
              {
                code: basicMat ? toBase62OneChar(matQuery.basicMaterials.find((o) => o.value === basicMat)?.code || "0") : "-",
                label: "Basic Material",
                isEmpty: !basicMat,
              },
              {
                code: subMat ? toBase62OneChar(matQuery.subMaterials.find((o) => o.value === subMat)?.code || "0") : "-",
                label: "Sub Material",
                isEmpty: !subMat,
              },
              {
                code: groupMat ? toBase62OneChar(matQuery.materialGroups.find((o) => o.value === groupMat)?.code || "0") : "-",
                label: "Material Group",
                isEmpty: !groupMat,
              },
              {
                code: spec ? toBase62OneChar(matQuery.specs.find((o) => o.value === spec)?.code || "0") : "-",
                label: "SPEC",
                isEmpty: !spec,
              },
              {
                code: grade ? toBase62OneChar(matQuery.grades.find((o) => o.value === grade)?.code || "0") : "-",
                label: "Grade",
                isEmpty: !grade,
              },
              {
                code: classVal ? toBase62OneChar(matQuery.classes.find((o) => o.value === classVal)?.code || "0") : "-",
                label: "Class",
                isEmpty: !classVal,
              },
            ]}
            onCopy={(c) => copyText(c, isRtl ? "کد متریال" : "Material Code")}
            copyTitle={isRtl ? "کپی کد متریال" : "Copy Material Code"}
          />

          <div className="space-y-2.5 lg:flex-1 lg:overflow-y-auto px-1 py-0.5">
            {[
              { label: isRtl ? CODING_COMBO_LABELS.material.basicMaterial.fa : CODING_COMBO_LABELS.material.basicMaterial.en, val: basicMat, opts: matQuery.basicMaterials, onChange: (v: string) => { setBasicMat(v); setSubMat(""); setGroupMat(""); setSpec(""); setGrade(""); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.subMaterial.fa : CODING_COMBO_LABELS.material.subMaterial.en, val: subMat, opts: matQuery.subMaterials, onChange: (v: string) => { setSubMat(v); setGroupMat(""); setSpec(""); setGrade(""); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.materialGroup.fa : CODING_COMBO_LABELS.material.materialGroup.en, val: groupMat, opts: matQuery.materialGroups, onChange: (v: string) => { setGroupMat(v); setSpec(""); setGrade(""); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.specification.fa : CODING_COMBO_LABELS.material.specification.en, val: spec, opts: matQuery.specs, onChange: (v: string) => { setSpec(v); setGrade(""); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.grade.fa : CODING_COMBO_LABELS.material.grade.en, val: grade, opts: matQuery.grades, onChange: (v: string) => { setGrade(v); setClassVal(""); } },
              { label: isRtl ? CODING_COMBO_LABELS.material.class.fa : CODING_COMBO_LABELS.material.class.en, val: classVal, opts: matQuery.classes, onChange: setClassVal },
            ].map((field) => {
              const badgeCode = field.val ? (field.opts.find((o) => o.value === field.val)?.code || "") : "";
              return (
                <div key={field.label} className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">{field.label}</Label>
                  <div className="flex items-center gap-1.5">
                    <Combobox
                      value={field.val}
                      onChange={field.onChange}
                      options={field.opts.map((o) => ({ value: o.value, label: o.value }))}
                      placeholder={`Select ${field.label}`}
                      size="sm"
                      className="flex-1"
                    />
                    <span
                      className={cn(
                        "size-8 shrink-0 rounded-lg border font-mono text-xs font-bold flex items-center justify-center select-none",
                        badgeCode
                          ? "bg-primary/10 border-primary/25 text-primary"
                          : "bg-muted/40 border-border/50 text-muted-foreground/50"
                      )}
                      dir="ltr"
                    >
                      {badgeCode || "-"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* FORM & MATERIAL VISUAL GUIDE */}
        <Card className="p-4 rounded-2xl border-border/60 flex flex-col gap-3 lg:h-full lg:min-h-0">
          <div className="flex items-center justify-between border-b border-border/40 pb-2.5 min-h-[38px] gap-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <ImageIcon className="size-4 text-primary" />
              <span>{isRtl ? "راهنمای تصویری فرم و متریال" : "Form & Material Visual Guide"}</span>
            </span>
            {isAdmin && activeTab2TargetKey && (
              <div className="flex items-center gap-1.5">
                <input
                  ref={formFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    handleUploadImage(effectiveVisualTarget, activeTab2TargetKey, f);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingImg === effectiveVisualTarget}
                  onClick={() => formFileInputRef.current?.click()}
                  className="h-7 px-2 text-[10px] rounded-lg gap-1"
                >
                  {activeTab2PicUrl ? <Pencil className="size-3" /> : <Upload className="size-3" />}
                  <span>
                    {uploadingImg === effectiveVisualTarget
                      ? isRtl ? "در حال ذخیره..." : "Saving..."
                      : activeTab2PicUrl
                      ? isRtl ? "ویرایش عکس" : "Edit Photo"
                      : isRtl ? "افزودن عکس" : "Add Photo"}
                  </span>
                </Button>
                {activeTab2PicUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteOrResetImage(effectiveVisualTarget, activeTab2TargetKey, "delete")}
                    className="h-7 px-1.5 text-[10px] rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10"
                    title={isRtl ? "حذف عکس" : "Delete photo"}
                  >
                    <Trash2 className="size-3" />
                  </Button>
                )}
                {activeTab2HasCustom && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteOrResetImage(effectiveVisualTarget, activeTab2TargetKey, "reset")}
                    className="h-7 px-1.5 text-[10px] rounded-lg text-muted-foreground hover:text-foreground"
                    title={isRtl ? "بازگشت به عکس پیش‌فرض" : "Revert to default image"}
                  >
                    <RotateCcw className="size-3" />
                  </Button>
                )}
              </div>
            )}
          </div>
          {!linkFormToMat && (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg bg-muted/60 p-0.5 border border-border/50">
                <button
                  type="button"
                  onClick={() => setVisualTarget("form")}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer flex items-center gap-1",
                    visualTarget === "form"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Shapes className="size-3" />
                  <span>{isRtl ? "عکس فرم" : "Form Photo"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisualTarget("material")}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer flex items-center gap-1",
                    visualTarget === "material"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Atom className="size-3" />
                  <span>{isRtl ? "عکس متریال" : "Material Photo"}</span>
                </button>
              </div>
              <span className="text-[9.5px] text-amber-600 dark:text-amber-400 font-medium">
                {isRtl ? "فیلتر فرم خاموش" : "Filter OFF"}
              </span>
            </div>
          )}
          <div className="flex-1 lg:overflow-y-auto px-1 py-0.5 space-y-2.5">
            {(composite.errors.length > 0 || composite.warnings.length > 0) && (
              <div className="p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 flex flex-col gap-1">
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
            <div className="rounded-xl border border-border/50 bg-muted/20 p-3 flex items-center justify-center min-h-[160px] max-h-[200px] overflow-hidden">
              {activeTab2PicUrl ? (
                <img
                  src={activeTab2PicUrl}
                  alt={effectiveVisualTarget === "material" ? (selectedMaterialRow?.spec || "Material Preview") : (catForm || genForm || "Form Preview")}
                  className="max-h-[175px] w-auto object-contain rounded-lg"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground text-xs py-6">
                  <ImageIcon className="size-7 opacity-40" />
                  <span>
                    {effectiveVisualTarget === "material"
                      ? isRtl ? "عکسی برای این متریال ثبت نشده است" : "No photo set for this material"
                      : isRtl ? "تصویر فرم انتخابی" : "Form Technical Preview"}
                  </span>
                </div>
              )}
            </div>

            {selectedFormRow && (
              <div className="rounded-xl bg-muted/30 border border-border/50 overflow-hidden text-[11px]">
                <button
                  type="button"
                  onClick={() => toggleFormGuideSection("form")}
                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-start hover:bg-muted/40 transition-colors cursor-pointer"
                >
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <Shapes className="size-3.5 text-primary" />
                    <span>{isRtl ? "راهنمای فرم و MTO" : "Form & MTO Guide"}</span>
                  </span>
                  <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", openFormGuideSections.form && "rotate-180")} />
                </button>
                {openFormGuideSections.form && (
                  <div className="px-3 pb-3 pt-1.5 border-t border-border/40 space-y-1.5">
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
              </div>
            )}

            {selectedMaterialRow && (
              <div className="rounded-xl bg-muted/20 border border-border/40 overflow-hidden text-[11px]">
                <button
                  type="button"
                  onClick={() => toggleFormGuideSection("material")}
                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-start hover:bg-muted/30 transition-colors cursor-pointer"
                >
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <Atom className="size-3.5 text-primary" />
                    <span>{isRtl ? "راهنمای متریال انتخابی" : "Selected Material Guide"}</span>
                  </span>
                  <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", openFormGuideSections.material && "rotate-180")} />
                </button>
                {openFormGuideSections.material && (
                  <div className="px-3 pb-3 pt-1.5 border-t border-border/40 space-y-1.5">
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
            )}

            {formBase62Summary && (
              <div className="rounded-xl bg-gradient-to-br from-muted/50 via-muted/30 to-primary/5 border border-border/60 text-[10.5px] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFormGuideSection("formConv")}
                  className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-start hover:bg-muted/40 transition-colors cursor-pointer"
                >
                  <span className="font-bold text-foreground/90">
                    {isRtl ? "راهنمای تبدیل کد فرم (Base-62)" : "Form Code Conversion Guide (Base-62)"}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-background/80 border border-border/50 text-muted-foreground" dir="ltr">
                      0–9, A–Z, a–z
                    </span>
                    <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", openFormGuideSections.formConv && "rotate-180")} />
                  </div>
                </button>
                {openFormGuideSections.formConv && (
                  <div className="px-2.5 pb-2.5 pt-1.5 border-t border-border/40 space-y-1.5">
                    <div className="px-2 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-[10px] text-indigo-800 dark:text-indigo-200 leading-relaxed">
                      {isRtl
                        ? "هر بخش ۲ رقمی کد فرم به ۱ کاراکتر Base-62 تبدیل شده و ابعاد سه‌گانه با فرمول Base-245 در ۴ کاراکتر Base-62 فشرده می‌شوند."
                        : "Each 2-digit Form segment converts to 1 Base-62 char, and the 3 dimensions pack via Base-245 into 4 Base-62 chars."}
                    </div>
                    <div className="px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[9.5px] text-amber-800 dark:text-amber-200 font-mono" dir="ltr">
                      {formDimBase62Breakdown.formulaText}
                    </div>
                    <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-background/75 border border-border/40">
                      <span className="flex items-center gap-1.5 text-[10px] font-medium text-foreground/85 truncate">
                        <span className="size-1.5 rounded-full shrink-0 bg-indigo-500" />
                        <span className="truncate">{formBase62Summary.label}</span>
                      </span>
                      <div className="flex items-center gap-1.5 font-mono text-[10px] shrink-0" dir="ltr">
                        <span className="px-1.5 py-0.5 rounded border bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25">
                          {formBase62Summary.from}
                        </span>
                        <span className="text-muted-foreground font-bold">→</span>
                        <span className="px-1.5 py-0.5 rounded border bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30 font-bold">
                          {formBase62Summary.to}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {materialBase62Summary && (
              <div className="rounded-xl bg-gradient-to-br from-muted/50 via-muted/30 to-violet-500/5 border border-border/60 text-[10.5px] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFormGuideSection("matConv")}
                  className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-start hover:bg-muted/40 transition-colors cursor-pointer"
                >
                  <span className="font-bold text-foreground/90">
                    {isRtl ? "راهنمای تبدیل کد متریال (Base-62)" : "Material Code Conversion Guide (Base-62)"}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-background/80 border border-border/50 text-muted-foreground" dir="ltr">
                      0–9, A–Z, a–z
                    </span>
                    <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", openFormGuideSections.matConv && "rotate-180")} />
                  </div>
                </button>
                {openFormGuideSections.matConv && (
                  <div className="px-2.5 pb-2.5 pt-1.5 border-t border-border/40 space-y-1.5">
                    <div className="px-2 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20 text-[10px] text-violet-800 dark:text-violet-200 leading-relaxed">
                      {isRtl
                        ? "پیشوند M ثابت مانده و هر بخش ۲ رقمی کد کامل متریال به ۱ کاراکتر Base-62 (اعداد ۰–۹، حروف بزرگ A–Z و حروف کوچک a–z) تبدیل می‌شود."
                        : "The M prefix stays fixed and each 2-digit Material segment converts to 1 Base-62 char (0–9, A–Z, a–z)."}
                    </div>
                    <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-background/75 border border-border/40">
                      <span className="flex items-center gap-1.5 text-[10px] font-medium text-foreground/85 truncate">
                        <span className="size-1.5 rounded-full shrink-0 bg-violet-500" />
                        <span className="truncate">{materialBase62Summary.label}</span>
                      </span>
                      <div className="flex items-center gap-1.5 font-mono text-[10px] shrink-0" dir="ltr">
                        <span className="px-1.5 py-0.5 rounded border bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25">
                          {materialBase62Summary.from}
                        </span>
                        <span className="text-muted-foreground font-bold">→</span>
                        <span className="px-1.5 py-0.5 rounded border bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30 font-bold">
                          {materialBase62Summary.to}
                        </span>
                      </div>
                    </div>
                  </div>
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
