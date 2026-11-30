// src/lib/coding-engine.ts
import { isSentinelValue } from "@/lib/coding-parser";
import {
  computeFormDimensionCode,
  doesMaterialMatchFormTokens,
  parseDefaultDetailForms,
  validateFlatFormDimensions,
} from "@/modules/esp-coding/utils/coding-standards";
import type {
  CascadingOption,
  CodeSegment,
  CompositeItemCodeResult,
  FormMtoRow,
  GeneratedCodeResult,
  MaterialRow,
  ProductTreeRow,
  ValidationIssue,
} from "@/types/coding";

function dedupeOptions(
  items: Array<{ value: string; code: string; id?: string }>
): CascadingOption[] {
  const map = new Map<string, CascadingOption>();
  for (const it of items) {
    const val = (it.value || "").trim();
    if (!val) continue;
    if (!map.has(val)) {
      map.set(val, {
        value: val,
        code: (it.code || "").trim(),
        id: it.id,
        isPlaceholder: isSentinelValue(val),
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.isPlaceholder !== b.isPlaceholder) return a.isPlaceholder ? 1 : -1;
    const na = parseFloat(a.code || a.value);
    const nb = parseFloat(b.code || b.value);
    if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
    return a.value.localeCompare(b.value, undefined, { numeric: true, sensitivity: "base" });
  });
}

// ============================================================================
// 1. PRODUCT CODING (TBL_M_Production_Tree_Coding)
// ============================================================================

export interface ProductSelection {
  productionCategory?: string;
  internalProduct?: string;
  productType?: string;
  shape?: string;
  type?: string;
  liftHoleSize?: string;
  thk?: string;
}

export function queryProductCascadingOptions(
  products: ProductTreeRow[],
  sel: ProductSelection
): {
  productionCategories: CascadingOption[];
  internalProducts: CascadingOption[];
  productTypes: CascadingOption[];
  shapes: CascadingOption[];
  types: CascadingOption[];
  liftSizes: CascadingOption[];
  thicknesses: CascadingOption[];
  matchingRows: ProductTreeRow[];
} {
  const productionCategories = dedupeOptions(
    products.map((r) => ({
      value: r.productionCategory,
      code: r.productionCode,
      id: r.productionCategoryId,
    }))
  );

  const byCat = sel.productionCategory
    ? products.filter((r) => r.productionCategory === sel.productionCategory)
    : products;
  const internalProducts = dedupeOptions(
    byCat.map((r) => ({
      value: r.internalProduct,
      code: r.internalProductCode,
      id: r.internalProductId,
    }))
  );

  const byIp = sel.internalProduct
    ? byCat.filter((r) => r.internalProduct === sel.internalProduct)
    : byCat;
  const productTypes = dedupeOptions(
    byIp.map((r) => ({
      value: r.productType,
      code: r.productTypeCode,
      id: r.productTypeId,
    }))
  );

  const byPt = sel.productType
    ? byIp.filter((r) => r.productType === sel.productType)
    : byIp;
  const shapes = dedupeOptions(
    byPt.map((r) => ({ value: r.shape, code: r.shapeCode, id: r.shapeId }))
  );

  const byShape = sel.shape ? byPt.filter((r) => r.shape === sel.shape) : byPt;
  const types = dedupeOptions(
    byShape.map((r) => ({ value: r.type, code: r.typeCode, id: r.typeId }))
  );

  const byType = sel.type ? byShape.filter((r) => r.type === sel.type) : byShape;
  const liftSizes = dedupeOptions(
    byType.map((r) => ({
      value: r.liftHoleSize,
      code: r.liftSizeCode,
      id: r.liftSizeId,
    }))
  );

  const byLift = sel.liftHoleSize
    ? byType.filter((r) => r.liftHoleSize === sel.liftHoleSize)
    : byType;
  const thicknesses = dedupeOptions(
    byLift.map((r) => ({ value: r.thk, code: r.thkCode }))
  );

  const matchingRows = sel.thk
    ? byLift.filter((r) => r.thk === sel.thk)
    : byLift;

  return {
    productionCategories,
    internalProducts,
    productTypes,
    shapes,
    types,
    liftSizes,
    thicknesses,
    matchingRows,
  };
}

function padSeg(val: string | undefined | null, len: number): string {
  const s = (val || "").trim();
  if (!s || s === "--" || s === "-") return "0".repeat(len);
  return s.padStart(len, "0").slice(-len);
}

export function formatProductCode(row: ProductTreeRow): string {
  if (row.fullProductCode) return row.fullProductCode.trim().toUpperCase();
  const esp = (row.espCode || "E").trim().toUpperCase();
  const cat = padSeg(row.productionCode, 2);
  const ip = padSeg(row.internalProductCode, 2);
  const pt = padSeg(row.productTypeCode, 2);
  const shape = padSeg(row.shapeCode, 2);
  const type = padSeg(row.typeCode, 2);
  const lift = padSeg(row.liftSizeCode, 2);
  const tech = padSeg(row.techSpecCode || row.thkCode, 2);
  return `${esp}-${cat}-${ip}-${pt}-${shape}-${type}-${lift}-${tech}`.toUpperCase();
}

export function generateProductCode(
  row: ProductTreeRow | null | undefined,
  allProducts?: ProductTreeRow[]
): GeneratedCodeResult {
  if (!row) {
    return {
      domain: "product",
      code: "",
      segments: [],
      isValid: false,
      isComplete: false,
      errors: [
        {
          severity: "error",
          field: "product",
          messageEn: "No product record selected.",
          messageFa: "هیچ ردیف محصولی انتخاب نشده است.",
        },
      ],
      warnings: [],
    };
  }

  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const cat = padSeg(row.productionCode, 2);
  const ip = padSeg(row.internalProductCode, 2);
  const pt = padSeg(row.productTypeCode, 2);
  const shape = padSeg(row.shapeCode, 2);
  const type = padSeg(row.typeCode, 2);
  const lift = padSeg(row.liftSizeCode, 2);
  const tech = padSeg(row.techSpecCode || row.thkCode, 2);

  const segments: CodeSegment[] = [
    {
      key: "ESP_Code",
      labelEn: "ESP Code",
      labelFa: "کد ESP",
      rawValue: row.espType || row.espCode,
      code: (row.espCode || "E").trim().toUpperCase(),
      isPlaceholder: false,
    },
    {
      key: "Production_Code",
      labelEn: "Production Category",
      labelFa: "دسته تولید",
      rawValue: row.productionCategory,
      code: cat,
      isPlaceholder: isSentinelValue(row.productionCategory),
    },
    {
      key: "Internal_Product_Code",
      labelEn: "Internal Product",
      labelFa: "محصول داخلی",
      rawValue: row.internalProduct,
      code: ip,
      isPlaceholder: isSentinelValue(row.internalProduct),
    },
    {
      key: "Product_Type_Code",
      labelEn: "Product Type",
      labelFa: "نوع محصول",
      rawValue: row.productType,
      code: pt,
      isPlaceholder: isSentinelValue(row.productType),
    },
    {
      key: "Shape_Code",
      labelEn: "Shape",
      labelFa: "شکل هندسی",
      rawValue: row.shape,
      code: shape,
      isPlaceholder: isSentinelValue(row.shape) || isSentinelValue(row.shapeCode),
    },
    {
      key: "Type_Code",
      labelEn: "Type",
      labelFa: "تیپ ساختار",
      rawValue: row.type,
      code: type,
      isPlaceholder: isSentinelValue(row.type) || isSentinelValue(row.typeCode),
    },
    {
      key: "Lift_Size_Code",
      labelEn: "Lift / Hole Size",
      labelFa: "اندازه سوراخ / لیفت",
      rawValue: row.liftHoleSize,
      code: lift,
      isPlaceholder: isSentinelValue(row.liftHoleSize) || isSentinelValue(row.liftSizeCode),
    },
    {
      key: "Tech_Spec_Code",
      labelEn: "Tech Spec / MTO",
      labelFa: "مشخصه فنی / MTO",
      rawValue: row.thk,
      code: tech,
      isPlaceholder: isSentinelValue(row.thk) || isSentinelValue(tech),
    },
  ];

  for (const seg of segments) {
    if (!seg.code) {
      errors.push({
        severity: "error",
        field: seg.key,
        messageEn: `Missing required code for ${seg.labelEn}.`,
        messageFa: `کد بخش «${seg.labelFa}» خالی است.`,
      });
    } else if (seg.isPlaceholder) {
      warnings.push({
        severity: "warning",
        field: seg.key,
        messageEn: `${seg.labelEn} uses sentinel/not-applicable value ("${seg.rawValue || seg.code}").`,
        messageFa: `بخش «${seg.labelFa}» دارای مقدار پیش‌فرض/نامشخص ("${seg.rawValue || seg.code}") است.`,
      });
    }
  }

  const anyActiveForm = Object.values(row.activeForms).some(Boolean);
  if (!anyActiveForm) {
    warnings.push({
      severity: "warning",
      field: "activeForms",
      messageEn: "All engineering form flags (Geometry, Technical, MTO, etc.) are inactive (0).",
      messageFa: "تمام پرچم‌های فرم مهندسی برای این ردیف غیرفعال (0) هستند.",
    });
  }

  const code = formatProductCode(row);

  if (allProducts && allProducts.length > 0 && code) {
    const dupCount = allProducts.filter((p) => formatProductCode(p) === code).length;
    if (dupCount > 1) {
      warnings.push({
        severity: "warning",
        field: "duplicate",
        messageEn: `Product code ${code} appears ${dupCount} times in the source table (check P1–P4/ESP_Type).`,
        messageFa: `کد محصول ${code} تعداد ${dupCount} بار در جدول مرجع تکرار شده است (پارامترهای P1–P4 بررسی شود).`,
      });
    }
  }

  return {
    domain: "product",
    code,
    segments,
    isValid: errors.length === 0,
    isComplete: segments.every((s) => Boolean(s.code)),
    errors,
    warnings,
  };
}

// ============================================================================
// 2. FORM & MTO CODING (TBL_Material_Coding_New)
// ============================================================================

export interface FormSelection {
  generalForm?: string;
  categoryForm?: string;
  subForm?: string;
}

export interface FormDimensionInput {
  thkValue?: string;
  widthValue?: string;
  lengthValue?: string;
  isLengthMode?: boolean;
  pitchTypeCode?: string;
  holeSizeCode?: string;
  pitchSizeCode?: string;
  specDim1?: string;
  specDim2?: string;
  specDim3?: string;
}

export function queryFormCascadingOptions(
  forms: FormMtoRow[],
  sel: FormSelection
): {
  generalForms: CascadingOption[];
  categoryForms: CascadingOption[];
  subForms: CascadingOption[];
  matchingRows: FormMtoRow[];
} {
  const generalForms = dedupeOptions(
    forms.map((f) => ({ value: f.generalForm, code: f.generalFormId, id: f.generalFormId }))
  );

  const byGen = sel.generalForm
    ? forms.filter((f) => f.generalForm === sel.generalForm)
    : forms;
  const categoryForms = dedupeOptions(
    byGen.map((f) => ({ value: f.categoryForm, code: f.categoryFormId, id: f.categoryFormId }))
  );

  const byCat = sel.categoryForm
    ? byGen.filter((f) => f.categoryForm === sel.categoryForm)
    : byGen;
  const subForms = dedupeOptions(
    byCat.map((f) => ({ value: f.subForm, code: f.subFormId, id: f.subFormId }))
  );

  const matchingRows = sel.subForm
    ? byCat.filter((f) => f.subForm === sel.subForm)
    : byCat;

  return { generalForms, categoryForms, subForms, matchingRows };
}

export function generateFormMtoCode(
  row: FormMtoRow | null | undefined,
  dims?: FormDimensionInput
): GeneratedCodeResult {
  if (!row) {
    return {
      domain: "form",
      code: "",
      segments: [],
      isValid: false,
      isComplete: false,
      errors: [
        {
          severity: "error",
          field: "form",
          messageEn: "No Form/MTO record selected.",
          messageFa: "هیچ فرم یا ردیف MTO انتخاب نشده است.",
        },
      ],
      warnings: [],
    };
  }

  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const defaults = parseDefaultDetailForms(row);

  const thkValue = dims?.thkValue ?? defaults[0] ?? "10";
  const widthValue = dims?.widthValue ?? defaults[1] ?? "1500";
  const lengthValue = dims?.lengthValue ?? defaults[2] ?? "6000";

  const dimCode = computeFormDimensionCode({
    generalForm: row.generalForm,
    categoryForm: row.categoryForm,
    subForm: row.subForm,
    thkValue,
    widthValue,
    lengthValue,
    isLengthMode: dims?.isLengthMode ?? true,
    pitchTypeCode: dims?.pitchTypeCode ?? "1",
    holeSizeCode: dims?.holeSizeCode ?? "01",
    pitchSizeCode: dims?.pitchSizeCode ?? "01",
    specDim1: dims?.specDim1 ?? defaults[0] ?? '2"',
    specDim2: dims?.specDim2 ?? defaults[1] ?? "Welding Neck",
    specDim3: dims?.specDim3 ?? defaults[2] ?? "Class 150",
  });

  if (row.generalForm === "Flat Form" && row.categoryForm !== "Perforated Sheet") {
    const flatCheck = validateFlatFormDimensions(
      row.subForm,
      parseFloat(thkValue),
      parseFloat(widthValue)
    );
    if (!flatCheck.isValid) {
      warnings.push({
        severity: "warning",
        field: "dimensions",
        messageEn: flatCheck.messageEn || "Flat form dimensions do not match standard boundary.",
        messageFa: flatCheck.messageFa || "ابعاد واردشده با مرز استاندارد فرم هم‌خوانی ندارد.",
      });
    }
  }

  if (isSentinelValue(row.mtoFormat)) {
    warnings.push({
      severity: "warning",
      field: "MtoFormat",
      messageEn: "MTO Format is not defined for this form.",
      messageFa: "فرمت MTO برای این فرم تعریف نشده است.",
    });
  }

  const gg = padSeg(row.generalFormId, 2);
  const cc = padSeg(row.categoryFormId, 2);
  const ss = padSeg(row.subFormId, 2);
  const ooo = (row.subFormIdOtherTbl || "0").trim().slice(-1) || "0";
  const baseFormCode = row.fullFormCode || `${gg}-${cc}-${ss}-${ooo}`;

  const segments: CodeSegment[] = [
    {
      key: "General_Form_ID",
      labelEn: "General Form",
      labelFa: "فرم کلان",
      rawValue: row.generalForm,
      code: gg,
      isPlaceholder: isSentinelValue(gg),
    },
    {
      key: "Category_Form_ID",
      labelEn: "Category Form",
      labelFa: "دسته فرم",
      rawValue: row.categoryForm,
      code: cc,
      isPlaceholder: isSentinelValue(cc),
    },
    {
      key: "Sub_Form_ID",
      labelEn: "Sub Form",
      labelFa: "زیرفرم",
      rawValue: row.subForm,
      code: ss,
      isPlaceholder: isSentinelValue(ss),
    },
    {
      key: "Sub_Form_ID_OtherTbl",
      labelEn: "Sub Form Variant",
      labelFa: "کد زیرجدول فرم",
      rawValue: row.subFormIdOtherTbl || "000",
      code: ooo,
      isPlaceholder: false,
    },
    {
      key: "Dimension_Code",
      labelEn: "Dimension Code",
      labelFa: "کد ابعادی",
      rawValue: `${thkValue}×${widthValue}×${lengthValue}`,
      code: dimCode,
      isPlaceholder: !dimCode,
    },
  ];

  for (const seg of segments) {
    if (!seg.code) {
      errors.push({
        severity: "error",
        field: seg.key,
        messageEn: `Missing ${seg.labelEn}.`,
        messageFa: `مقدار «${seg.labelFa}» خالی است.`,
      });
    }
  }

  const code = `R${baseFormCode}-${dimCode}`;

  return {
    domain: "form",
    code,
    segments,
    isValid: errors.length === 0,
    isComplete: segments.every((s) => Boolean(s.code)),
    errors,
    warnings,
  };
}

// ============================================================================
// 3. MATERIAL CODING (TBL_Material_New)
// ============================================================================

export interface MaterialSelection {
  basicMaterial?: string;
  subMaterial?: string;
  groupMat?: string;
  spec?: string;
  grade?: string;
  classVal?: string;
}

export function queryMaterialCascadingOptions(
  materials: MaterialRow[],
  sel: MaterialSelection,
  formFilterTokens?: string[]
): {
  basicMaterials: CascadingOption[];
  subMaterials: CascadingOption[];
  materialGroups: CascadingOption[];
  specs: CascadingOption[];
  grades: CascadingOption[];
  classes: CascadingOption[];
  matchingRows: MaterialRow[];
} {
  const pool =
    formFilterTokens && formFilterTokens.length > 0
      ? materials.filter((m) => doesMaterialMatchFormTokens(m.form, formFilterTokens))
      : materials;

  const effectivePool = pool.length > 0 ? pool : materials;

  const basicMaterials = dedupeOptions(
    effectivePool.map((m) => ({
      value: m.basicMaterial,
      code: m.basicMaterialCode,
      id: m.basicMaterialId,
    }))
  );

  const byBm = sel.basicMaterial
    ? effectivePool.filter((m) => m.basicMaterial === sel.basicMaterial)
    : effectivePool;
  const subMaterials = dedupeOptions(
    byBm.map((m) => ({
      value: m.subMaterial,
      code: m.subMaterialCode,
      id: m.subMaterialId,
    }))
  );

  const bySm = sel.subMaterial
    ? byBm.filter((m) => m.subMaterial === sel.subMaterial)
    : byBm;
  const materialGroups = dedupeOptions(
    bySm.map((m) => ({
      value: m.groupMat1 || m.groupMat,
      code: m.groupMatCode1,
      id: m.groupMatId1,
    }))
  );

  const byGm = sel.groupMat
    ? bySm.filter((m) => (m.groupMat1 || m.groupMat) === sel.groupMat)
    : bySm;
  const specs = dedupeOptions(
    byGm.map((m) => ({ value: m.spec, code: m.specCode, id: m.specId }))
  );

  const bySpec = sel.spec ? byGm.filter((m) => m.spec === sel.spec) : byGm;
  const grades = dedupeOptions(
    bySpec.map((m) => ({ value: m.grade, code: m.gradeCode, id: m.gradeId }))
  );

  const byGrade = sel.grade ? bySpec.filter((m) => m.grade === sel.grade) : bySpec;
  const classes = dedupeOptions(
    byGrade.map((m) => ({
      value: m.classVal || "--",
      code: m.classCode || "0",
      id: m.classId,
    }))
  );

  const matchingRows = sel.classVal
    ? byGrade.filter((m) => (m.classVal || "--") === sel.classVal)
    : byGrade;

  return {
    basicMaterials,
    subMaterials,
    materialGroups,
    specs,
    grades,
    classes,
    matchingRows,
  };
}

export function formatMaterialCode(row: MaterialRow): string {
  if (row.fullMaterialCode) return row.fullMaterialCode.trim().toUpperCase();
  const bm = (row.basicMaterialCode || "1").trim();
  const sm = padSeg(row.subMaterialCode, 2);
  const gm = padSeg(row.groupMatCode1, 2);
  const sp = padSeg(row.specCode, 2);
  const gr = padSeg(row.gradeCode, 2);
  const cl = padSeg(row.classCode, 2);
  return `${bm}-${sm}-${gm}-${sp}-${gr}-${cl}`.toUpperCase();
}

export function generateMaterialCode(
  row: MaterialRow | null | undefined,
  allMaterials?: MaterialRow[]
): GeneratedCodeResult {
  if (!row) {
    return {
      domain: "material",
      code: "",
      segments: [],
      isValid: false,
      isComplete: false,
      errors: [
        {
          severity: "error",
          field: "material",
          messageEn: "No material record selected.",
          messageFa: "هیچ ردیف متریالی انتخاب نشده است.",
        },
      ],
      warnings: [],
    };
  }

  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const bm = (row.basicMaterialCode || "1").trim();
  const sm = padSeg(row.subMaterialCode, 2);
  const gm = padSeg(row.groupMatCode1, 2);
  const sp = padSeg(row.specCode, 2);
  const gr = padSeg(row.gradeCode, 2);
  const cl = padSeg(row.classCode, 2);

  const segments: CodeSegment[] = [
    {
      key: "Basic_Material_Code",
      labelEn: "Basic Material",
      labelFa: "متریال پایه",
      rawValue: row.basicMaterial,
      code: bm,
      isPlaceholder: isSentinelValue(bm),
    },
    {
      key: "Sub_Material_Code",
      labelEn: "Sub Material",
      labelFa: "زیرگروه متریال",
      rawValue: row.subMaterial,
      code: sm,
      isPlaceholder: isSentinelValue(sm),
    },
    {
      key: "GROUP_MAT_Code1",
      labelEn: "Material Group",
      labelFa: "گروه متریال",
      rawValue: row.groupMat1 || row.groupMat,
      code: gm,
      isPlaceholder: isSentinelValue(gm),
    },
    {
      key: "SPEC_Code",
      labelEn: "Specification",
      labelFa: "استاندارد (SPEC)",
      rawValue: row.spec,
      code: sp,
      isPlaceholder: isSentinelValue(row.spec),
    },
    {
      key: "GRADE_Code",
      labelEn: "Grade",
      labelFa: "گرید (GRADE)",
      rawValue: row.grade,
      code: gr,
      isPlaceholder: isSentinelValue(row.grade) || isSentinelValue(gr),
    },
    {
      key: "CLASS_Code",
      labelEn: "Class",
      labelFa: "کلاس (CLASS)",
      rawValue: row.classVal || "--",
      code: cl,
      isPlaceholder: isSentinelValue(row.classVal) || isSentinelValue(cl),
    },
  ];

  for (const seg of segments) {
    if (!seg.code) {
      errors.push({
        severity: "error",
        field: seg.key,
        messageEn: `Missing required material code segment: ${seg.labelEn}.`,
        messageFa: `کد بخش «${seg.labelFa}» خالی است.`,
      });
    } else if (seg.isPlaceholder && seg.key !== "CLASS_Code") {
      warnings.push({
        severity: "warning",
        field: seg.key,
        messageEn: `${seg.labelEn} is a placeholder ("${seg.rawValue || seg.code}").`,
        messageFa: `بخش «${seg.labelFa}» مقدار پیش‌فرض ("${seg.rawValue || seg.code}") دارد.`,
      });
    }
  }

  const code = formatMaterialCode(row);

  if (allMaterials && allMaterials.length > 0 && code) {
    const dupCount = allMaterials.filter((m) => formatMaterialCode(m) === code).length;
    if (dupCount > 1) {
      warnings.push({
        severity: "warning",
        field: "duplicate",
        messageEn: `Material code ${code} matches ${dupCount} rows (e.g. different FORM or THK_Range).`,
        messageFa: `کد متریال ${code} با ${dupCount} ردیف (مثلاً فرم یا بازه ضخامت متفاوت) مشترک است.`,
      });
    }
  }

  return {
    domain: "material",
    code,
    segments,
    isValid: errors.length === 0,
    isComplete: segments.every((s) => Boolean(s.code)),
    errors,
    warnings,
  };
}

// ============================================================================
// 4. COMPOSITE ITEM CODE ASSEMBLY (Product + Form/MTO + Material)
// ============================================================================

export function assembleCompositeItemCode(params: {
  product?: ProductTreeRow | null;
  form?: FormMtoRow | null;
  material?: MaterialRow | null;
  formDimensions?: FormDimensionInput;
  allProducts?: ProductTreeRow[];
  allMaterials?: MaterialRow[];
}): CompositeItemCodeResult {
  const productResult = params.product
    ? generateProductCode(params.product, params.allProducts)
    : null;
  const formResult = params.form
    ? generateFormMtoCode(params.form, params.formDimensions)
    : null;
  const materialResult = params.material
    ? generateMaterialCode(params.material, params.allMaterials)
    : null;

  const errors: ValidationIssue[] = [
    ...(productResult?.errors || []),
    ...(formResult?.errors || []),
    ...(materialResult?.errors || []),
  ];
  const warnings: ValidationIssue[] = [
    ...(productResult?.warnings || []),
    ...(formResult?.warnings || []),
    ...(materialResult?.warnings || []),
  ];

  let isFormMaterialCompatible = true;
  if (params.form && params.material) {
    const formTokens = (params.form.materialForm || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (formTokens.length > 0 && !doesMaterialMatchFormTokens(params.material.form, formTokens)) {
      isFormMaterialCompatible = false;
      warnings.push({
        severity: "warning",
        field: "compatibility",
        messageEn: `Material form "${params.material.form}" may not match selected Form "${params.form.subForm}".`,
        messageFa: `فرم متریال («${params.material.form}») ممکن است با زیرفرم انتخابی («${params.form.subForm}») سازگار نباشد.`,
      });
    }
  }

  const productCode = productResult?.code || "";
  const formCode = formResult?.code || "";
  const materialCode = materialResult?.code || "";
  const compositeCode = [productCode, formCode, materialCode].filter(Boolean).join(" / ");

  return {
    compositeCode,
    productCode,
    formCode,
    materialCode,
    productResult,
    formResult,
    materialResult,
    isFormMaterialCompatible,
    errors,
    warnings,
  };
}
