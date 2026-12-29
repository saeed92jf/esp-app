"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { Binary, Stack as Layers, Copy, ArrowCounterClockwise as RotateCcw, Info, Image as ImageIcon, ArrowsOutSimple as Maximize2, MagnifyingGlass as Search, SlidersHorizontal, Check } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Combobox } from "@/components/ui/combobox";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { EspCodingClientService } from "../services/esp-coding.service";
import { CodeGenerationResult, ProductTreeCombination } from "../types";
import { CODING_COMBO_LABELS } from "../utils/coding-standards";
import {
  isVesselBodyCategory,
  isVesselPlaceholderValue,
  resolveVesselMtoConsolidation,
} from "../utils/vessel-specs";
import { CodingGuideDialog } from "./CodingGuideDialog";

function naturalCompare(a: string, b: string): number {
  const numA = parseFloat(a);
  const numB = parseFloat(b);
  if (!isNaN(numA) && !isNaN(numB)) {
    return numA - numB;
  }
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function normalizePicUrl(val: any): string {
  if (!val || typeof val !== "string") return "";
  const trimmed = val.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/coding-docs/")) return trimmed;
  const m = trimmed.match(/Document[\/\\](.+)$/i);
  if (m) {
    return "/coding-docs/" + m[1].replace(/\\/g, "/");
  }
  return trimmed;
}

export function ProductCodingView() {
  const t = useTranslations("espCoding.products");
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [combinations, setCombinations] = useState<ProductTreeCombination[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected State for all 7 levels
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedInternalProduct, setSelectedInternalProduct] = useState<string>("");
  const [selectedProductType, setSelectedProductType] = useState<string>("");
  const [selectedShape, setSelectedShape] = useState<string>("");
  const [selectedType, setSelectedType] = useState<string>("");
  const [selectedLiftSize, setSelectedLiftSize] = useState<string>("");
  const [selectedThickness, setSelectedThickness] = useState<string>("");

  // Preview Modal for Document / Drawing
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const [generatedResult, setGeneratedResult] = useState<CodeGenerationResult | null>(null);

  // Reverse Mode State
  const [codingMode, setCodingMode] = useState<"forward" | "reverse">("forward");
  const [reverseCodeInput, setReverseCodeInput] = useState<string>("");
  const [reverseMatchStatus, setReverseMatchStatus] = useState<"idle" | "matched" | "not_found">("idle");
  const [matchedCombination, setMatchedCombination] = useState<ProductTreeCombination | null>(null);

  // Load combinations on mount
  useEffect(() => {
    async function init() {
      try {
        setLoading(true);
        const res = await EspCodingClientService.getHierarchyOptions();
        if (res.available && res.options) {
          if (Array.isArray(res.options.combinations)) {
            setCombinations(res.options.combinations);
            if (res.options.combinations.length > 0) {
              setSelectedCategory(res.options.combinations[0].cat);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load options:", err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  // Filter combinations based on active selections, ignoring a specified field
  const getMatchingRecords = (
    ignoreField?: "cat" | "ip" | "pt" | "shape" | "type" | "lift" | "thk"
  ) => {
    return combinations.filter((r) => {
      if (ignoreField !== "cat" && selectedCategory && r.cat !== selectedCategory) return false;
      if (ignoreField !== "ip" && selectedInternalProduct && r.ip !== selectedInternalProduct) return false;
      if (ignoreField !== "pt" && selectedProductType && r.pt !== selectedProductType) return false;
      if (ignoreField !== "shape" && selectedShape && r.shape !== selectedShape) return false;
      if (ignoreField !== "type" && selectedType && r.type !== selectedType) return false;
      if (ignoreField !== "lift" && selectedLiftSize && r.lift !== selectedLiftSize) return false;
      if (ignoreField !== "thk" && selectedThickness && r.thk !== selectedThickness) return false;
      return true;
    });
  };

  // Derive available options strictly cascading from top to bottom
  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    combinations.forEach((r) => {
      if (r.cat && !map.has(r.cat)) map.set(r.cat, r.catCode);
    });
    return Array.from(map.entries())
      .map(([name, code]) => ({ name, code }))
      .sort((a, b) => naturalCompare(a.name, b.name));
  }, [combinations]);

  const internalProductOptions = useMemo(() => {
    if (!selectedCategory) return [];
    const map = new Map<string, string>();
    combinations.forEach((r) => {
      if (r.cat === selectedCategory && r.ip && !map.has(r.ip)) {
        map.set(r.ip, r.ipCode);
      }
    });
    return Array.from(map.entries())
      .map(([name, code]) => ({ name, code }))
      .sort((a, b) => naturalCompare(a.name, b.name));
  }, [combinations, selectedCategory]);

  const productTypeOptions = useMemo(() => {
    if (!selectedCategory || !selectedInternalProduct) return [];
    const map = new Map<string, string>();
    combinations.forEach((r) => {
      if (
        r.cat === selectedCategory &&
        r.ip === selectedInternalProduct &&
        r.pt &&
        !map.has(r.pt)
      ) {
        map.set(r.pt, r.ptCode);
      }
    });
    return Array.from(map.entries())
      .map(([name, code]) => ({ name, code }))
      .sort((a, b) => naturalCompare(a.name, b.name));
  }, [combinations, selectedCategory, selectedInternalProduct]);

  const shapeOptions = useMemo(() => {
    if (!selectedCategory || !selectedInternalProduct || !selectedProductType) return [];
    const map = new Map<string, string>();
    combinations.forEach((r) => {
      if (
        r.cat === selectedCategory &&
        r.ip === selectedInternalProduct &&
        r.pt === selectedProductType &&
        r.shape &&
        !map.has(r.shape)
      ) {
        map.set(r.shape, r.shapeCode);
      }
    });
    return Array.from(map.entries())
      .map(([name, code]) => ({ name, code }))
      .sort((a, b) => naturalCompare(a.name, b.name));
  }, [combinations, selectedCategory, selectedInternalProduct, selectedProductType]);

  const typeOptions = useMemo(() => {
    if (!selectedCategory || !selectedInternalProduct || !selectedProductType || !selectedShape) return [];
    const map = new Map<string, string>();
    combinations.forEach((r) => {
      if (
        r.cat === selectedCategory &&
        r.ip === selectedInternalProduct &&
        r.pt === selectedProductType &&
        r.shape === selectedShape &&
        r.type &&
        !map.has(r.type)
      ) {
        map.set(r.type, r.typeCode);
      }
    });
    return Array.from(map.entries())
      .map(([name, code]) => ({ name, code }))
      .sort((a, b) => naturalCompare(a.name, b.name));
  }, [combinations, selectedCategory, selectedInternalProduct, selectedProductType, selectedShape]);

  const liftSizeOptions = useMemo(() => {
    if (
      !selectedCategory ||
      !selectedInternalProduct ||
      !selectedProductType ||
      !selectedShape ||
      !selectedType
    )
      return [];
    const map = new Map<string, string>();
    combinations.forEach((r) => {
      if (
        r.cat === selectedCategory &&
        r.ip === selectedInternalProduct &&
        r.pt === selectedProductType &&
        r.shape === selectedShape &&
        r.type === selectedType &&
        r.lift &&
        !map.has(r.lift)
      ) {
        map.set(r.lift, r.liftCode);
      }
    });
    return Array.from(map.entries())
      .map(([name, code]) => ({ name, code }))
      .sort((a, b) => naturalCompare(a.name, b.name));
  }, [
    combinations,
    selectedCategory,
    selectedInternalProduct,
    selectedProductType,
    selectedShape,
    selectedType,
  ]);

  const thicknessOptions = useMemo(() => {
    if (
      !selectedCategory ||
      !selectedInternalProduct ||
      !selectedProductType ||
      !selectedShape ||
      !selectedType ||
      !selectedLiftSize
    )
      return [];
    const map = new Map<string, string>();
    combinations.forEach((r) => {
      if (
        r.cat === selectedCategory &&
        r.ip === selectedInternalProduct &&
        r.pt === selectedProductType &&
        r.shape === selectedShape &&
        r.type === selectedType &&
        r.lift === selectedLiftSize &&
        r.thk &&
        !map.has(r.thk)
      ) {
        map.set(r.thk, r.thkCode);
      }
    });
    return Array.from(map.entries())
      .map(([name, code]) => ({ name, code }))
      .sort((a, b) => naturalCompare(a.name, b.name));
  }, [
    combinations,
    selectedCategory,
    selectedInternalProduct,
    selectedProductType,
    selectedShape,
    selectedType,
    selectedLiftSize,
  ]);

  // Dynamic titles for comboboxes 4-7 based on P1-P4 of matching records
  const dynamicTitles = useMemo(() => {
    const clean = (val?: string) => {
      if (!val) return "";
      const s = val.trim();
      return s && s !== "--" ? s : "";
    };

    // Find candidate record based on current selections (most specific to least specific)
    const matching = combinations.filter((r) => {
      if (selectedCategory && r.cat !== selectedCategory) return false;
      if (selectedInternalProduct && r.ip !== selectedInternalProduct) return false;
      if (selectedProductType && r.pt !== selectedProductType) return false;
      if (selectedShape && r.shape !== selectedShape) return false;
      if (selectedType && r.type !== selectedType) return false;
      if (selectedLiftSize && r.lift !== selectedLiftSize) return false;
      if (selectedThickness && r.thk !== selectedThickness) return false;
      return true;
    });

    const candidate =
      matching.find((r) => r.p1 || r.p2 || r.p3 || r.p4) ||
      combinations.find(
        (r) =>
          (!selectedCategory || r.cat === selectedCategory) &&
          (!selectedInternalProduct || r.ip === selectedInternalProduct) &&
          (!selectedProductType || r.pt === selectedProductType) &&
          (r.p1 || r.p2 || r.p3 || r.p4)
      ) ||
      combinations.find(
        (r) =>
          (!selectedCategory || r.cat === selectedCategory) &&
          (!selectedInternalProduct || r.ip === selectedInternalProduct) &&
          (r.p1 || r.p2 || r.p3 || r.p4)
      ) ||
      combinations.find((r) => (!selectedCategory || r.cat === selectedCategory) && (r.p1 || r.p2 || r.p3 || r.p4)) ||
      combinations[0];

    if (selectedInternalProduct.trim().toLowerCase() === "random packing") {
      return {
        p1: "Packing Type",
        p2: "Packing Size",
        p3: "Thickness (mm)",
        p4: "",
      };
    }

    return {
      p1: clean(candidate?.p1),
      p2: clean(candidate?.p2),
      p3: clean(candidate?.p3),
      p4: clean(candidate?.p4),
    };
  }, [
    combinations,
    selectedCategory,
    selectedInternalProduct,
    selectedProductType,
    selectedShape,
    selectedType,
    selectedLiftSize,
    selectedThickness,
  ]);

  // Set any field and strictly reset all downstream selections
  const setFieldAndValidate = (
    field: "cat" | "ip" | "pt" | "shape" | "type" | "lift" | "thk",
    value: string
  ) => {
    if (field === "cat") {
      setSelectedCategory(value);
      setSelectedInternalProduct("");
      setSelectedProductType("");
      setSelectedShape("");
      setSelectedType("");
      setSelectedLiftSize("");
      setSelectedThickness("");
    } else if (field === "ip") {
      setSelectedInternalProduct(value);
      setSelectedProductType("");
      setSelectedShape("");
      setSelectedType("");
      setSelectedLiftSize("");
      setSelectedThickness("");
    } else if (field === "pt") {
      setSelectedProductType(value);
      setSelectedShape("");
      setSelectedType("");
      setSelectedLiftSize("");
      setSelectedThickness("");
    } else if (field === "shape") {
      setSelectedShape(value);
      setSelectedType("");
      setSelectedLiftSize("");
      setSelectedThickness("");
    } else if (field === "type") {
      setSelectedType(value);
      setSelectedLiftSize("");
      setSelectedThickness("");
    } else if (field === "lift") {
      setSelectedLiftSize(value);
      setSelectedThickness("");
    } else if (field === "thk") {
      setSelectedThickness(value);
    }
  };

  // Auto-select single placeholder options inside Vessel Body so hidden placeholder combos don't stall cascade
  useEffect(() => {
    if (!isVesselBodyCategory(selectedCategory)) return;
    if (selectedInternalProduct && !selectedProductType && productTypeOptions.length === 1 && productTypeOptions[0].name.toLowerCase() === selectedInternalProduct.toLowerCase()) {
      setSelectedProductType(productTypeOptions[0].name);
      return;
    }
    if (selectedProductType && !selectedShape && shapeOptions.length === 1 && isVesselPlaceholderValue(shapeOptions[0].name)) {
      setSelectedShape(shapeOptions[0].name);
      return;
    }
    if (selectedShape && !selectedType && typeOptions.length === 1 && isVesselPlaceholderValue(typeOptions[0].name)) {
      setSelectedType(typeOptions[0].name);
      return;
    }
    if (selectedType && !selectedLiftSize && liftSizeOptions.length === 1 && isVesselPlaceholderValue(liftSizeOptions[0].name)) {
      setSelectedLiftSize(liftSizeOptions[0].name);
      return;
    }
    if (selectedLiftSize && !selectedThickness && thicknessOptions.length === 1 && isVesselPlaceholderValue(thicknessOptions[0].name)) {
      setSelectedThickness(thicknessOptions[0].name);
    }
  }, [
    selectedCategory,
    selectedInternalProduct,
    selectedProductType,
    selectedShape,
    selectedType,
    selectedLiftSize,
    selectedThickness,
    productTypeOptions,
    shapeOptions,
    typeOptions,
    liftSizeOptions,
    thicknessOptions,
  ]);

  // Active matching drawing / image from production tree
  const activeProductPic = useMemo(() => {
    const matching = getMatchingRecords();
    const found = matching.find((r) => r.pic && r.pic.trim());
    if (found?.pic) {
      return normalizePicUrl(found.pic);
    }
    return "";
  }, [
    combinations,
    selectedCategory,
    selectedInternalProduct,
    selectedProductType,
    selectedShape,
    selectedType,
    selectedLiftSize,
    selectedThickness,
  ]);

  // Active codes for the current selection
  const activeCodes = useMemo(() => {
    const matching = getMatchingRecords();
    const first = matching[0];

    const catObj = categoryOptions.find((c) => c.name === selectedCategory);
    const ipObj = internalProductOptions.find((ip) => ip.name === selectedInternalProduct);
    const ptObj = productTypeOptions.find((pt) => pt.name === selectedProductType);
    const shapeObj = shapeOptions.find((s) => s.name === selectedShape);
    const typeObj = typeOptions.find((t) => t.name === selectedType);
    const liftObj = liftSizeOptions.find((l) => l.name === selectedLiftSize);
    const thkObj = thicknessOptions.find((th) => th.name === selectedThickness);

    return {
      catCode: catObj?.code || first?.catCode || "",
      ipCode: ipObj?.code || first?.ipCode || "",
      ptCode: ptObj?.code || first?.ptCode || "",
      shapeCode: shapeObj?.code || first?.shapeCode || "",
      typeCode: typeObj?.code || first?.typeCode || "",
      liftCode: liftObj?.code || first?.liftCode || "",
      thkCode: thkObj?.code || first?.thkCode || "",
    };
  }, [
    selectedCategory,
    selectedInternalProduct,
    selectedProductType,
    selectedShape,
    selectedType,
    selectedLiftSize,
    selectedThickness,
    categoryOptions,
    internalProductOptions,
    productTypeOptions,
    shapeOptions,
    typeOptions,
    liftSizeOptions,
    thicknessOptions,
  ]);

  const vesselConsolidation = useMemo(
    () =>
      resolveVesselMtoConsolidation({
        productionCategory: selectedCategory,
        internalProduct: selectedInternalProduct,
        productType: selectedProductType,
        shape: selectedShape,
        type: selectedType,
        liftHoleSize: selectedLiftSize,
        thk: selectedThickness,
        codes: {
          prodCode: activeCodes.catCode,
          ipCode: activeCodes.ipCode,
          ptCode: activeCodes.ptCode,
          shapeCode: activeCodes.shapeCode,
          typeCode: activeCodes.typeCode,
          liftCode: activeCodes.liftCode,
          thkCode: activeCodes.thkCode,
        },
      }),
    [
      selectedCategory,
      selectedInternalProduct,
      selectedProductType,
      selectedShape,
      selectedType,
      selectedLiftSize,
      selectedThickness,
      activeCodes,
    ]
  );

  // Recalculate standardized fixed-length code (E-PP-II-TT-SS-YY-LL-XX) whenever selections change
  useEffect(() => {
    const pad2 = (v: string) => (v && v !== "--" ? v.trim().padStart(2, "0").slice(-2) : "00");
    const cat = selectedCategory ? pad2(activeCodes.catCode) : "00";
    const ip = selectedInternalProduct ? pad2(activeCodes.ipCode) : "00";
    const pt = selectedProductType ? pad2(activeCodes.ptCode) : "00";
    const shape = selectedShape ? pad2(activeCodes.shapeCode) : "00";
    const ty = selectedType ? pad2(activeCodes.typeCode) : "00";
    const lift = selectedLiftSize ? pad2(activeCodes.liftCode) : "00";
    const tech = selectedThickness ? pad2(activeCodes.thkCode) : "00";
    const code = vesselConsolidation.isVesselBody
      ? vesselConsolidation.consolidatedFullCode
      : `E-${cat}-${ip}-${pt}-${shape}-${ty}-${lift}-${tech}`;

    setGeneratedResult({
      code,
      segments: [
        { segmentId: "esp", fieldKey: "ESP_Code", labelEn: "ESP", labelFa: "ESP", rawValue: "E", formattedValue: "E", separator: "" },
        { segmentId: "cat", fieldKey: "Production_Code", labelEn: "Production", labelFa: "دسته تولید", rawValue: activeCodes.catCode, formattedValue: cat, separator: "-" },
        { segmentId: "ip", fieldKey: "Internal_Product_Code", labelEn: "Internal Product", labelFa: "محصول داخلی", rawValue: activeCodes.ipCode, formattedValue: ip, separator: "-" },
        { segmentId: "pt", fieldKey: "Product_Type_Code", labelEn: "Product Type", labelFa: "نوع محصول", rawValue: activeCodes.ptCode, formattedValue: pt, separator: "-" },
        { segmentId: "sh", fieldKey: "Shape_Code", labelEn: "Shape", labelFa: "شکل", rawValue: activeCodes.shapeCode, formattedValue: shape, separator: "-" },
        { segmentId: "ty", fieldKey: "Type_Code", labelEn: "Type", labelFa: "تیپ", rawValue: activeCodes.typeCode, formattedValue: vesselConsolidation.isTypeMtoOnly ? "00" : ty, separator: "-" },
        { segmentId: "lf", fieldKey: "Lift_Size_Code", labelEn: "Lift Size", labelFa: "لیفت", rawValue: activeCodes.liftCode, formattedValue: vesselConsolidation.isLiftMtoOnly ? "00" : lift, separator: "-" },
        { segmentId: "th", fieldKey: "Tech_Spec_Code", labelEn: "Tech Spec", labelFa: "مشخصه فنی", rawValue: activeCodes.thkCode, formattedValue: vesselConsolidation.isThkMtoOnly ? "00" : tech, separator: "-" },
      ],
      profileId: "prof_general_production",
      versionId: "ver_prod_2_0",
      versionNumber: "2.0",
      isValid: Boolean(selectedCategory && selectedInternalProduct && selectedProductType),
      errors: [],
      warnings: [],
    });
  }, [
    selectedCategory,
    selectedInternalProduct,
    selectedProductType,
    selectedShape,
    selectedType,
    selectedLiftSize,
    selectedThickness,
    activeCodes,
    vesselConsolidation,
  ]);

  const handleCopyCode = () => {
    if (generatedResult?.code) {
      navigator.clipboard.writeText(generatedResult.code);
      toast.success(isRtl ? "کد در حافظه کپی شد" : "Code copied to clipboard");
    }
  };

  const combinationsWithCodes = useMemo(() => {
    const pad2 = (v: string | undefined) => (v && v !== "--" ? String(v).trim().padStart(2, "0").slice(-2) : "00");
    return combinations.map((c) => {
      const cat = pad2(c.catCode);
      const ip = pad2(c.ipCode);
      const pt = pad2(c.ptCode);
      const sh = pad2(c.shapeCode);
      const ty = pad2(c.typeCode);
      const lf = pad2(c.liftCode);
      const th = pad2(c.thkCode);
      const code = `E-${cat}-${ip}-${pt}-${sh}-${ty}-${lf}-${th}`.toUpperCase();
      const consolidated = resolveVesselMtoConsolidation({
        productionCategory: c.cat,
        internalProduct: c.ip,
        productType: c.pt,
        shape: c.shape,
        type: c.type,
        liftHoleSize: c.lift,
        thk: c.thk,
        codes: {
          prodCode: c.catCode,
          ipCode: c.ipCode,
          ptCode: c.ptCode,
          shapeCode: c.shapeCode,
          typeCode: c.typeCode,
          liftCode: c.liftCode,
          thkCode: c.thkCode,
        },
      });
      return {
        combo: c,
        code,
        compactCode: `E${cat}${ip}${pt}${sh}${ty}${lf}${th}`.toUpperCase(),
        consolidatedCode: consolidated.consolidatedFullCode,
        consolidatedCompact: consolidated.consolidatedCompactCode.toUpperCase(),
      };
    });
  }, [combinations]);

  const handleReverseLookup = (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
    const compact = clean.replace(/-/g, "");
    setReverseCodeInput(clean);

    if (!compact) {
      setReverseMatchStatus("idle");
      setMatchedCombination(null);
      return;
    }

    // Exact match lookup (supports full legacy, consolidated MTO base, and compact forms)
    const found = combinationsWithCodes.find(
      (item) =>
        item.code === clean ||
        item.compactCode === compact ||
        item.consolidatedCode === clean ||
        item.consolidatedCompact === compact
    );
    if (found) {
      const c = found.combo;
      setMatchedCombination(c);
      setSelectedCategory(c.cat);
      setSelectedInternalProduct(c.ip);
      setSelectedProductType(c.pt);
      setSelectedShape(c.shape);
      setSelectedType(c.type);
      setSelectedLiftSize(c.lift);
      setSelectedThickness(c.thk);
      setReverseMatchStatus("matched");
      toast.success(isRtl ? `قطعه شناسایی شد: ${c.cat} • ${c.pt}` : `Product identified: ${c.cat} • ${c.pt}`);
      return;
    }

    // Prefix progressive match
    if (clean.length >= 2) {
      const prefixMatches = combinationsWithCodes.filter((item) => item.code.startsWith(clean));
      if (prefixMatches.length > 0) {
        const first = prefixMatches[0].combo;
        setMatchedCombination(first);
        if (clean.length >= 2) setSelectedCategory(first.cat);
        if (clean.length >= 3) setSelectedInternalProduct(first.ip);
        if (clean.length >= 5) setSelectedProductType(first.pt);
        if (clean.length >= 6) setSelectedShape(first.shape);
        if (clean.length >= 8) setSelectedType(first.type);
        if (clean.length >= 10) setSelectedLiftSize(first.lift);
        if (clean.length >= 11) setSelectedThickness(first.thk);
        setReverseMatchStatus(clean.length >= 10 ? "matched" : "idle");
        return;
      }
    }

    setMatchedCombination(null);
    setReverseMatchStatus("not_found");
  };

  const handleReset = () => {
    const firstCat = combinations[0]?.cat || "";
    setSelectedCategory(firstCat);
    setSelectedInternalProduct("");
    setSelectedProductType("");
    setSelectedShape("");
    setSelectedType("");
    setSelectedLiftSize("");
    setSelectedThickness("");
    setReverseCodeInput("");
    setReverseMatchStatus("idle");
    setMatchedCombination(null);
  };

  const matchingCount = getMatchingRecords().length;

  const comboConfig = [
    {
      id: "cat" as const,
      num: 1,
      labelFa: CODING_COMBO_LABELS.product.productionCategory.fa,
      labelEn: CODING_COMBO_LABELS.product.productionCategory.en,
      value: selectedCategory,
      options: categoryOptions,
      placeholderFa: "انتخاب دسته تولید...",
      placeholderEn: "Select Production Category...",
      disabled: false,
    },
    {
      id: "ip" as const,
      num: 2,
      labelFa: CODING_COMBO_LABELS.product.internalProduct.fa,
      labelEn: CODING_COMBO_LABELS.product.internalProduct.en,
      value: selectedInternalProduct,
      options: internalProductOptions,
      placeholderFa: selectedCategory ? "انتخاب محصول داخلی..." : "ابتدا دسته تولید را انتخاب کنید...",
      placeholderEn: selectedCategory ? "Select Internal Product..." : "Select Production Category first...",
      disabled: !selectedCategory || internalProductOptions.length === 0,
    },
    {
      id: "pt" as const,
      num: 3,
      labelFa:
        selectedInternalProduct.trim().toLowerCase() === "random packing"
          ? "Material Type"
          : CODING_COMBO_LABELS.product.productType.fa,
      labelEn:
        selectedInternalProduct.trim().toLowerCase() === "random packing"
          ? "Material Type"
          : CODING_COMBO_LABELS.product.productType.en,
      value: selectedProductType,
      options: productTypeOptions,
      placeholderFa: selectedInternalProduct
        ? selectedInternalProduct.trim().toLowerCase() === "random packing"
          ? "انتخاب نوع متریال (Material Type)..."
          : "انتخاب نوع محصول..."
        : "ابتدا محصول داخلی را انتخاب کنید...",
      placeholderEn: selectedInternalProduct
        ? selectedInternalProduct.trim().toLowerCase() === "random packing"
          ? "Select Material Type..."
          : "Select Product Type..."
        : "Select Internal Product first...",
      disabled: !selectedInternalProduct || productTypeOptions.length === 0,
    },
    {
      id: "shape" as const,
      num: 4,
      labelFa: dynamicTitles.p1 || CODING_COMBO_LABELS.product.shape.fa,
      labelEn: dynamicTitles.p1 || CODING_COMBO_LABELS.product.shape.en,
      value: selectedShape,
      options: shapeOptions,
      placeholderFa: selectedProductType
        ? dynamicTitles.p1 ? `انتخاب (${dynamicTitles.p1})...` : "انتخاب شکل هندسی..."
        : "ابتدا نوع محصول را انتخاب کنید...",
      placeholderEn: selectedProductType
        ? dynamicTitles.p1 ? `Select (${dynamicTitles.p1})...` : "Select Shape..."
        : "Select Product Type first...",
      disabled: !selectedProductType || shapeOptions.length === 0,
    },
    {
      id: "type" as const,
      num: 5,
      labelFa: dynamicTitles.p2 || CODING_COMBO_LABELS.product.type.fa,
      labelEn: dynamicTitles.p2 || CODING_COMBO_LABELS.product.type.en,
      value: selectedType,
      options: typeOptions,
      placeholderFa: selectedShape
        ? dynamicTitles.p2 ? `انتخاب (${dynamicTitles.p2})...` : "انتخاب تیپ ساختار..."
        : "ابتدا مرحله قبل را انتخاب کنید...",
      placeholderEn: selectedShape
        ? dynamicTitles.p2 ? `Select (${dynamicTitles.p2})...` : "Select Type..."
        : "Select previous step first...",
      disabled: !selectedShape || typeOptions.length === 0,
    },
    {
      id: "lift" as const,
      num: 6,
      labelFa: dynamicTitles.p3 || CODING_COMBO_LABELS.product.liftHoleSize.fa,
      labelEn: dynamicTitles.p3 || CODING_COMBO_LABELS.product.liftHoleSize.en,
      value: selectedLiftSize,
      options: liftSizeOptions,
      placeholderFa: selectedType
        ? dynamicTitles.p3 ? `انتخاب (${dynamicTitles.p3})...` : "انتخاب سایز سوراخ / لیفت..."
        : "ابتدا مرحله قبل را انتخاب کنید...",
      placeholderEn: selectedType
        ? dynamicTitles.p3 ? `Select (${dynamicTitles.p3})...` : "Select Lift / Hole Size..."
        : "Select previous step first...",
      disabled: !selectedType || liftSizeOptions.length === 0,
    },
    {
      id: "thk" as const,
      num: 7,
      labelFa: dynamicTitles.p4 || CODING_COMBO_LABELS.product.techSpec.fa,
      labelEn: dynamicTitles.p4 || CODING_COMBO_LABELS.product.techSpec.en,
      value: selectedThickness,
      options: thicknessOptions,
      placeholderFa: selectedLiftSize
        ? dynamicTitles.p4 ? `انتخاب (${dynamicTitles.p4})...` : "انتخاب مشخصه فنی / MTO..."
        : "ابتدا مرحله قبل را انتخاب کنید...",
      placeholderEn: selectedLiftSize
        ? dynamicTitles.p4 ? `Select (${dynamicTitles.p4})...` : "Select Tech Spec / MTO..."
        : "Select previous step first...",
      disabled: !selectedLiftSize || thicknessOptions.length === 0,
    },
  ];

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto animate-in fade-in duration-150">
      {/* Top Title & Mode Selector Bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-1">
          <h1 className="text-lg sm:text-xl font-black text-foreground tracking-tight flex items-center gap-2">
            <Binary className="size-5 text-primary" />
            <span>{t("title")}</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            {codingMode === "forward"
              ? isRtl
                ? "انتخاب مشخصات، فیلتر به هم وابسته کومبوباکس‌ها و صدور آنی کد محصول"
                : "Interdependent cascading specification filters & real-time product code generation"
              : isRtl
                ? "حالت معکوس: وارد کردن کد محصول و استخراج آنی مشخصات و نقشه مهندسی قطعه"
                : "Reverse mode: Enter product code to instantly decode specifications & engineering drawing"}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Mode Switcher Pills */}
          <div className="flex items-center p-1 rounded-xl bg-muted/60 border border-border/50 text-xs font-semibold shadow-2xs">
            <button
              type="button"
              onClick={() => setCodingMode("forward")}
              className={cn(
                "px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 select-none",
                codingMode === "forward"
                  ? "bg-background text-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <SlidersHorizontal className="size-3.5" />
              <span>{isRtl ? "تولید با مشخصات" : "Forward (Specs)"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCodingMode("reverse");
                if (generatedResult?.code && generatedResult.code !== "E---------") {
                  handleReverseLookup(generatedResult.code);
                }
              }}
              className={cn(
                "px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 select-none",
                codingMode === "reverse"
                  ? "bg-primary text-primary-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Search className="size-3.5" />
              <span>{isRtl ? "رمزگشایی با کد (حالت معکوس)" : "Reverse Lookup"}</span>
            </button>
          </div>

          <CodingGuideDialog defaultTab="product" triggerClassName="h-8 text-xs" />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="rounded-xl gap-1.5 text-xs cursor-pointer h-8"
          >
            <RotateCcw className="size-3.5" />
            <span>{isRtl ? "تنظیم مجدد" : "Reset"}</span>
          </Button>
        </div>
      </div>

      {/* Two Column Layout: Classification Cascades & Live Code Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form: Code Preview on top + 7 Comboboxes stacked under each other (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <Card className="p-5 sm:p-6 rounded-2xl border-border/50 bg-card shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-border/30 pb-3">
              <span className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
                <Layers className="size-4.5 text-primary" />
                <span>{isRtl ? "سلسله‌مراتب و مشخصات محصول" : "Product Specifications"}</span>
              </span>
              <Badge variant="outline" className="text-[10px] font-mono">
                {matchingCount} {isRtl ? "رکورد معتبر" : "Valid records"}
              </Badge>
            </div>

            {/* Reverse Mode: Interactive Code Input and Instant Decoder */}
            {codingMode === "reverse" ? (
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 shadow-2xs flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Search className="size-4 text-primary" />
                    <span>{isRtl ? "ورود کد محصول جهت استخراج قطعه" : "Enter Product Code to Decode"}</span>
                  </span>
                  {reverseMatchStatus === "matched" && (
                    <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/30 font-semibold gap-1">
                      <Check className="size-3" />
                      <span>{isRtl ? "قطعه شناسایی شد" : "Product Identified"}</span>
                    </Badge>
                  )}
                  {reverseMatchStatus === "not_found" && (
                    <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/30 font-semibold">
                      {isRtl ? "کد در پایگاه داده یافت نشد" : "Code Not Found"}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Input
                      type="text"
                      value={reverseCodeInput}
                      onChange={(e) => handleReverseLookup(e.target.value)}
                      placeholder={isRtl ? "کد محصول را وارد یا الصاق کنید (مثال: E1101101011)..." : "Enter or paste product code (e.g. E1101101011)..."}
                      className="h-11 rounded-xl text-sm font-mono tracking-wider uppercase ps-3 pe-8 bg-background border-primary/30"
                      dir="ltr"
                    />
                    {reverseCodeInput && (
                      <button
                        type="button"
                        onClick={() => handleReverseLookup("")}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <Button
                    type="button"
                    onClick={() => handleReverseLookup(reverseCodeInput)}
                    className="h-11 rounded-xl px-4 text-xs font-bold gap-1.5 cursor-pointer bg-primary text-primary-foreground"
                  >
                    <Search className="size-3.5" />
                    <span>{isRtl ? "استخراج" : "Decode"}</span>
                  </Button>
                </div>

                {/* Quick Test Samples */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px]">
                  <span className="text-muted-foreground text-[10px]">{isRtl ? "نمونه‌های سریع:" : "Quick samples:"}</span>
                  {[
                    { code: "E1101101011", label: "Sieve Tray" },
                    { code: "E2101101011", label: "Mist Eliminator" },
                    { code: "E4101101021", label: "Strainer" },
                    { code: "E3101101011", label: "Reactor Internal" },
                  ].map((s) => (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => handleReverseLookup(s.code)}
                      className="px-2 py-0.5 rounded-md bg-background border border-border/60 hover:border-primary/50 text-[10px] font-mono text-foreground hover:text-primary transition-colors cursor-pointer"
                    >
                      {s.code} ({s.label})
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Forward Mode: Live Product Code Preview (without buttons or segments) */
              <div className="p-3.5 sm:p-4 rounded-xl bg-background border border-border/60 shadow-2xs flex items-center justify-between gap-3 overflow-hidden">
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                    ProductCode
                  </span>
                  <div className="flex items-center gap-0.5 mt-1 overflow-x-auto py-1" dir="ltr">
                    {(generatedResult?.code || "E---------").split("").map((char, idx) => (
                      <div
                        key={idx}
                        className="relative h-9 w-6 sm:w-7 rounded-md bg-muted/30 border border-border/40 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs"
                      >
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span
                            key={`${idx}-${char}`}
                            initial={{ y: 24, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: -24, opacity: 0 }}
                            transition={{
                              type: "spring",
                              stiffness: 450,
                              damping: 28,
                              delay: idx * 0.02,
                            }}
                            className={cn(
                              "font-mono font-black text-base sm:text-lg select-none",
                              char === "-" ? "text-muted-foreground/40" : "text-primary"
                            )}
                          >
                            {char}
                          </motion.span>
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyCode}
                  className="size-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                  title="Copy Code"
                >
                  <Copy className="size-4" />
                </Button>
              </div>
            )}

            {codingMode === "forward" && vesselConsolidation.isVesselBody && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/8 border border-emerald-500/25 flex items-center justify-between flex-wrap gap-2 text-[11px]">
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  {isRtl
                    ? "کد پایه تجمیع‌شده Vessel Body / Support (بدون افزایش کد از روی ابعاد و سایزها)"
                    : "Consolidated Vessel Body / Support Base Code (Sizes stored in MTO)"}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap" dir="ltr">
                  <Badge variant="outline" className="font-mono text-[10.5px] bg-background">
                    Base-62: {vesselConsolidation.consolidatedCompactCode}
                  </Badge>
                  {vesselConsolidation.mtoAttributes.map((attr) => (
                    <Badge key={attr.labelEn} variant="secondary" className="font-mono text-[10px]">
                      {isRtl ? attr.labelFa : attr.labelEn}: {attr.value}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {codingMode === "forward" ? (
              /* Forward Mode: 7 Comboboxes stacked vertically (hiding redundant Vessel Body placeholders) */
              <div className="flex flex-col divide-y divide-border/25">
                {comboConfig
                  .filter((item) => {
                    if (
                      selectedInternalProduct.trim().toLowerCase() === "random packing" &&
                      item.id === "thk"
                    ) {
                      return false;
                    }
                    if (!isVesselBodyCategory(selectedCategory)) return true;
                    if (
                      (item.id === "shape" || item.id === "type" || item.id === "lift" || item.id === "thk") &&
                      item.options.length === 1 &&
                      isVesselPlaceholderValue(item.options[0]?.name)
                    ) {
                      return false;
                    }
                    return true;
                  })
                  .map((item) => {
                    const label = isRtl ? item.labelFa : item.labelEn;
                    const placeholder = isRtl ? item.placeholderFa : item.placeholderEn;
                    const isMtoConsolidated =
                      (item.id === "type" && vesselConsolidation.isTypeMtoOnly) ||
                      (item.id === "lift" && vesselConsolidation.isLiftMtoOnly);

                    return (
                      <div
                        key={item.id}
                        dir="ltr"
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 py-3 first:pt-0 last:pb-0"
                      >
                        {/* Title on the LEFT beside the combobox */}
                        <div dir={isRtl ? "rtl" : "ltr"} className="flex items-center gap-2.5 sm:w-52 md:w-60 shrink-0">
                          <span className="size-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs fa-num shrink-0">
                            {item.num}
                          </span>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Label className="text-xs sm:text-[13px] font-semibold text-foreground truncate cursor-pointer select-none">
                              {label}
                            </Label>
                            {isMtoConsolidated && (
                              <Badge variant="outline" className="text-[9.5px] px-1.5 py-0 h-4 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 shrink-0">
                                MTO
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Combobox */}
                        <div className="flex-1 min-w-0 flex items-center">
                          <Combobox
                            value={item.value}
                            onChange={(val) => setFieldAndValidate(item.id, val)}
                            disabled={item.disabled}
                            placeholder={placeholder}
                            dir="ltr"
                            options={item.options.map((opt) => ({
                              value: opt.name,
                              label: opt.name,
                              hint: isMtoConsolidated ? "(MTO • 00)" : `(${opt.code})`,
                            }))}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              /* Reverse Mode: Decoded Specifications View (NO comboboxes) */
              <div className="flex flex-col gap-3">
                {matchedCombination || selectedCategory ? (
                  <div className="flex flex-col divide-y divide-border/25 rounded-xl border border-border/50 bg-background/50 overflow-hidden shadow-2xs">
                    {[
                      {
                        num: 1,
                        label: isRtl ? "رده تولید (Category)" : "Production Category",
                        val: matchedCombination?.cat || selectedCategory,
                        code: matchedCombination?.catCode || activeCodes.catCode,
                      },
                      {
                        num: 2,
                        label: isRtl ? "محصول داخلی (Internal Product)" : "Internal Product",
                        val: matchedCombination?.ip || selectedInternalProduct,
                        code: matchedCombination?.ipCode || activeCodes.ipCode,
                      },
                      {
                        num: 3,
                        label: isRtl ? "نوع محصول (Product Type)" : "Product Type",
                        val: matchedCombination?.pt || selectedProductType,
                        code: matchedCombination?.ptCode || activeCodes.ptCode,
                      },
                      {
                        num: 4,
                        label:
                          (matchedCombination?.p1 && matchedCombination.p1 !== "--" ? matchedCombination.p1 : "") ||
                          dynamicTitles.p1 ||
                          (isRtl ? "شکل هندسی (Shape)" : "Shape"),
                        val: matchedCombination?.shape || selectedShape,
                        code: matchedCombination?.shapeCode || activeCodes.shapeCode,
                      },
                      {
                        num: 5,
                        label:
                          (matchedCombination?.p2 && matchedCombination.p2 !== "--" ? matchedCombination.p2 : "") ||
                          dynamicTitles.p2 ||
                          (isRtl ? "تیپ ساختار (Type)" : "Type"),
                        val: matchedCombination?.type || selectedType,
                        code: matchedCombination?.typeCode || activeCodes.typeCode,
                      },
                      {
                        num: 6,
                        label:
                          (matchedCombination?.p3 && matchedCombination.p3 !== "--" ? matchedCombination.p3 : "") ||
                          dynamicTitles.p3 ||
                          (isRtl ? "سایز سوراخکاری / لیفت (Lift)" : "Lift / Hole Size"),
                        val: matchedCombination?.lift || selectedLiftSize,
                        code: matchedCombination?.liftCode || activeCodes.liftCode,
                      },
                      {
                        num: 7,
                        label:
                          (matchedCombination?.p4 && matchedCombination.p4 !== "--" ? matchedCombination.p4 : "") ||
                          dynamicTitles.p4 ||
                          (isRtl ? "ضخامت متریال (Thickness)" : "Thickness (mm)"),
                        val: matchedCombination?.thk || selectedThickness,
                        code: matchedCombination?.thkCode || activeCodes.thkCode,
                      },
                    ].map((row) => (
                      <div
                        key={row.num}
                        className="flex items-center justify-between gap-4 p-3 hover:bg-muted/20 transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="size-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs fa-num shrink-0">
                            {row.num}
                          </span>
                          <span className="text-xs sm:text-[13px] font-semibold text-muted-foreground">
                            {row.label}:
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-[13px] font-bold text-foreground">
                            {row.val || "—"}
                          </span>
                          {row.code && (
                            <Badge variant="outline" className="font-mono text-[11px] bg-muted/40">
                              {row.code}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 rounded-xl border border-dashed border-border/60 flex flex-col items-center justify-center text-center gap-2 bg-muted/5">
                    <Search className="size-8 text-muted-foreground/40" />
                    <span className="text-xs font-semibold text-foreground">
                      {isRtl ? "در انتظار ورود کد محصول" : "Waiting for Product Code"}
                    </span>
                    <p className="text-[11px] text-muted-foreground max-w-sm">
                      {isRtl
                        ? "کد محصول را در کادر بالا وارد نمایید تا مشخصات فنی و نقشه قطعه به صورت خودکار استخراج شود."
                        : "Enter or paste product code above to automatically decode technical specifications and drawing."}
                    </p>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>

        {/* Right Panel: Technical Drawing & Inspection Document (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4 sticky top-20">
          <Card className="p-4 rounded-2xl border-border/50 bg-card shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ImageIcon className="size-4 text-emerald-500" />
                <span>{isRtl ? "نقشه و داکیومنت فنی قطعه" : "Technical Drawing & Spec"}</span>
              </span>
              {activeProductPic && (
                <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                  {isRtl ? "نقشه موجود است" : "Drawing Attached"}
                </Badge>
              )}
            </div>

            {activeProductPic ? (
              <div
                onClick={() => setPreviewImage(activeProductPic)}
                className="relative group rounded-xl overflow-hidden border border-border/60 bg-muted/20 aspect-video flex items-center justify-center cursor-pointer transition-all hover:border-primary/50 shadow-2xs"
              >
                {activeProductPic.toLowerCase().endsWith(".pdf") ? (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground group-hover:text-primary transition-colors p-4 text-center">
                    <Info className="size-8" />
                    <span className="text-xs font-semibold">{isRtl ? "فایل مستندات فنی (PDF)" : "Technical Document (PDF)"}</span>
                    <span className="text-[10px] underline">{isRtl ? "جهت مشاهده و مطالعه کلیک کنید" : "Click to view document"}</span>
                  </div>
                ) : (
                  <>
                    <img
                      src={activeProductPic}
                      alt="Technical Drawing"
                      className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-200"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white">
                      <Maximize2 className="size-5" />
                      <span className="text-xs font-bold">{isRtl ? "بزرگ‌نمایی نقشه" : "Full View"}</span>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border/60 p-6 flex flex-col items-center justify-center text-center text-muted-foreground gap-1.5 bg-muted/10">
                <ImageIcon className="size-7 opacity-40" />
                <span className="text-xs font-medium">
                  {isRtl ? "نقشه‌ای برای ترکیب فیلترهای جاری ثبت نشده است" : "No technical drawing for current selection"}
                </span>
                <span className="text-[10px] text-muted-foreground/70">
                  {isRtl ? "با انتخاب مشخصات قطعه نقشه‌های مرتبط بارگذاری می‌شوند" : "Selecting specific shapes or types reveals attached drawings"}
                </span>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Fullscreen Drawing Preview Modal */}
      <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="max-w-4xl w-full p-4 sm:p-6 rounded-2xl">
          <DialogHeader className="border-b border-border/30 pb-3">
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <ImageIcon className="size-4 text-primary" />
              <span>{isRtl ? "پیش‌نمایش نقشه فنی مهندسی" : "Technical Engineering Drawing"}</span>
              <span className="text-xs font-mono text-muted-foreground">
                ({selectedCategory} {selectedInternalProduct ? `• ${selectedInternalProduct}` : ""} {selectedProductType ? `• ${selectedProductType}` : ""})
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="mt-2 rounded-xl overflow-hidden bg-slate-950/5 flex items-center justify-center min-h-[400px] max-h-[75vh]">
            {previewImage?.toLowerCase().endsWith(".pdf") ? (
              <iframe src={previewImage} className="w-full h-[70vh] border-0 rounded-lg" title="Document Preview" />
            ) : (
              <img
                src={previewImage || ""}
                alt="Product Drawing Preview"
                className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-sm"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
