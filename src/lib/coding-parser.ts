// src/lib/coding-parser.ts
import * as xlsx from "xlsx";
import type {
  CodingDataset,
  FormMtoRow,
  MaterialRow,
  MtoDimensionParamRow,
  ProductTreeRow,
} from "@/types/coding";

/**
 * Preserves string formatting and leading zeros (e.g. "01", "00") without numeric coercion.
 */
export function normalizeCodeString(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val).trim();
}

/**
 * Returns true if the value is a Coding.xlsx sentinel/placeholder ("--", "0", "00", or empty).
 */
export function isSentinelValue(val: unknown): boolean {
  const s = normalizeCodeString(val);
  return s === "" || s === "--" || s === "-" || s === "0" || s === "00";
}

/**
 * Parses Coding.xlsx boolean flag columns where -1 = active and 0/empty = inactive.
 */
export function parseActiveFlag(val: unknown): boolean {
  const s = normalizeCodeString(val);
  return s === "-1" || s.toLowerCase() === "true";
}

export function normalizePicPath(val: unknown): string {
  const trimmed = normalizeCodeString(val);
  if (!trimmed || trimmed === "--") return "";
  if (trimmed.startsWith("/coding-docs/")) return trimmed;
  const m = trimmed.match(/Document[\/\\](.+)$/i);
  if (m) {
    return "/coding-docs/" + m[1].replace(/\\/g, "/");
  }
  return trimmed;
}

export function normalizeProductTreeRow(r: Record<string, unknown>): ProductTreeRow {
  return {
    id: normalizeCodeString(r.ID),
    espType: normalizeCodeString(r.ESP_Type),
    espCode: normalizeCodeString(r.ESP_Code),
    defaultProductionCategoryId: normalizeCodeString(r.Default_Production_Category_ID),
    productionCategory: normalizeCodeString(r.Production_Category),
    productionCategoryAbb: normalizeCodeString(r.Production_Category_Abb),
    productionCategoryId: normalizeCodeString(r.Production_Category_ID),
    productionCode: normalizeCodeString(r.Production_Code),
    otherTblId: normalizeCodeString(r.OtherTBL_ID),
    defaultInternalProductId: normalizeCodeString(r.Default_Internal_Product_ID),
    internalProduct: normalizeCodeString(r.Internal_Product),
    internalProductId: normalizeCodeString(r.Internal_Product_ID),
    internalProductCode: normalizeCodeString(r.Internal_Product_Code),
    productType: normalizeCodeString(r.Product_Type),
    productTypeCode: normalizeCodeString(r.Product_Type_Code),
    defaultProductTypeId: normalizeCodeString(r.Default_Product_Type_ID),
    productTypeId: normalizeCodeString(r.Product_Type_ID),
    userControlName: normalizeCodeString(r.UserControlName),
    shape: normalizeCodeString(r.Shape),
    shapeCode: normalizeCodeString(r.Shape_Code),
    shapeId: normalizeCodeString(r.Shape_ID),
    type: normalizeCodeString(r.Type),
    typeCode: normalizeCodeString(r.Type_Code),
    typeId: normalizeCodeString(r.Type_ID),
    liftHoleSize: normalizeCodeString(r.Lift_Hole_Size),
    liftSizeCode: normalizeCodeString(r.Lift_Size_Code),
    liftSizeId: normalizeCodeString(r.Lift_Size_ID),
    liftHoleSizeDescription: normalizeCodeString(r.Lift_Hole_Size_Description),
    thk: normalizeCodeString(r.Thk),
    thkCode: normalizeCodeString(r.Thk_Code),
    techSpecCode: normalizeCodeString(r.Tech_Spec_Code || r.Thk_Code),
    fullProductCode: normalizeCodeString(r.Full_Product_Code),
    p1: normalizeCodeString(r.P1),
    p2: normalizeCodeString(r.P2),
    p3: normalizeCodeString(r.P3),
    p4: normalizeCodeString(r.P4),
    parameter: normalizeCodeString(r.Parameter),
    pic: normalizePicPath(r.Pic),
    activeForms: {
      geometryForm: parseActiveFlag(r.GeometryForm),
      arrangementForm: parseActiveFlag(r.ArrangmentForm),
      technicalForm: parseActiveFlag(r.TechnicalForm),
      weightEstimationForm: parseActiveFlag(r.WeightEstimationForm),
      connectionForm: parseActiveFlag(r.ConnectionForm),
      mtoForm: parseActiveFlag(r.MTOForm),
      mechanicalForm: parseActiveFlag(r.MechanicalForm),
      hydraulic: parseActiveFlag(r.Hydraulic),
    },
  };
}

export function normalizeFormMtoRow(r: Record<string, unknown>): FormMtoRow {
  return {
    id: normalizeCodeString(r.ID),
    generalFormId: normalizeCodeString(r.General_Form_ID),
    generalForm: normalizeCodeString(r.General_Form),
    categoryFormId: normalizeCodeString(r.Category_Form_ID),
    categoryForm: normalizeCodeString(r.Category_Form),
    subFormId: normalizeCodeString(r.Sub_Form_ID),
    subForm: normalizeCodeString(r.Sub_Form),
    subFormIdOtherTbl: normalizeCodeString(r.Sub_Form_ID_OtherTbl),
    subAdditional: normalizeCodeString(r.Sub_Additional),
    defaultDetailForms: normalizeCodeString(r.DefaultDetailForms),
    titleDetailsForm: normalizeCodeString(r.TitileDetailsForm),
    materialFormName: normalizeCodeString(r.Material_Form_Name),
    materialForm: normalizeCodeString(r.Material_Form),
    materialNonMetal: normalizeCodeString(r.MaterialNonMetal) === "1",
    reference: normalizeCodeString(r.Reference),
    referenceName: normalizeCodeString(r.Reference_Name),
    referenceDescription: normalizeCodeString(r.Reference_Description),
    unitRelation: normalizeCodeString(r.UnitRelation),
    mtoDoc: normalizeCodeString(r.MtoDoc),
    mtoFormat: normalizeCodeString(r.MtoFormat),
    mtoFormatDescription: normalizeCodeString(r.MtoFormatDescription),
    refPic: normalizePicPath(r.Ref_Pic),
    fullFormCode: normalizeCodeString(r.Full_Form_Code),
  };
}

export function normalizeMaterialRow(
  r: Record<string, unknown>,
  formPicLookup?: Map<string, string>
): MaterialRow {
  const form = normalizeCodeString(r.FORM);
  const pic =
    (formPicLookup && form ? formPicLookup.get(form.toLowerCase()) : "") || "";

  return {
    matId: normalizeCodeString(r.MAT_ID),
    basicMaterial: normalizeCodeString(r.Basic_Material),
    basicMaterialId: normalizeCodeString(r.Basic_Material_ID),
    basicMaterialCode: normalizeCodeString(r.Basic_Material_Code),
    standardGroup: normalizeCodeString(r.Stanard_Group || r.Standard_Group),
    subMaterial: normalizeCodeString(r.Sub_Material),
    subMaterialId: normalizeCodeString(r.Sub_Material_ID),
    subMaterialCode: normalizeCodeString(r.Sub_Material_Code),
    groupMat: normalizeCodeString(r.GROUP_MAT),
    groupMatId: normalizeCodeString(r.GROUP_MAT_ID),
    groupMat1: normalizeCodeString(r.GROUP_MAT1 || r.GROUP_MAT),
    groupMatId1: normalizeCodeString(r.GROUP_MAT_ID1 || r.GROUP_MAT_ID),
    groupMatCode1: normalizeCodeString(r.GROUP_MAT_Code1),
    spec: normalizeCodeString(r.SPEC),
    specId: normalizeCodeString(r.SPEC_ID),
    specCode: normalizeCodeString(r.SPEC_Code),
    grade: normalizeCodeString(r.GRADE),
    gradeId: normalizeCodeString(r.GRADE_ID),
    gradeCode: normalizeCodeString(r.GRADE_Code),
    classVal: normalizeCodeString(r.CLASS),
    classId: normalizeCodeString(r.CLASS_ID),
    classCode: normalizeCodeString(r.CLASS_Code),
    uns: normalizeCodeString(r.UNS),
    thkRange: normalizeCodeString(r.THK_Range),
    p: normalizeCodeString(r.P),
    pId: normalizeCodeString(r.P_ID),
    g: normalizeCodeString(r.G),
    aNo: normalizeCodeString(r.A_No),
    ptRating: normalizeCodeString(r.PT_RATING),
    ptRatingId: normalizeCodeString(r.PT_RATING_ID),
    density: normalizeCodeString(r.Density),
    nominalComposition: normalizeCodeString(r.Nominal_Composition),
    form,
    formId: normalizeCodeString(r.FORM_ID),
    smaw: normalizeCodeString(r.SMAW),
    gtaw: normalizeCodeString(r.GTAW),
    gmaw: normalizeCodeString(r.GMAW),
    pqrGroup: normalizeCodeString(r.PQR_GROUP),
    impactTestTemp: normalizeCodeString(r.IMPACT_TEST_TEMP),
    elongation50: normalizeCodeString(r.Elongation_50),
    elongation200: normalizeCodeString(r.Elongation_200),
    tensileMpa: normalizeCodeString(r.Tensile_MPa || r.TENSILE_MIN_MPA),
    yieldMpa: normalizeCodeString(r.Yield_MPa || r.YIELD_MIN_MPA),
    minTemp: normalizeCodeString(r.Min_Temp || r.MIN_TEMP),
    maxTemp: normalizeCodeString(r.Max_Temp || r.MAX_TEMP),
    pic,
    fullMaterialCode: normalizeCodeString(r.Full_Material_Code),
  };
}

export function normalizeMtoDimensionRow(r: Record<string, unknown>): MtoDimensionParamRow {
  return {
    mtoParamId: normalizeCodeString(r.MTO_Param_ID),
    fullProductCode: normalizeCodeString(r.Full_Product_Code),
    productionCategory: normalizeCodeString(r.Production_Category),
    internalProduct: normalizeCodeString(r.Internal_Product),
    productType: normalizeCodeString(r.Product_Type),
    parameterName: normalizeCodeString(r.Parameter_Name),
    allowedValue: normalizeCodeString(r.Allowed_Value),
    originalThkCode: normalizeCodeString(r.Original_Thk_Code),
    sourceRowId: normalizeCodeString(r.Source_Row_ID),
  };
}

export function parseCodingRows(input: {
  productRows?: Record<string, unknown>[];
  mtoDimensionRows?: Record<string, unknown>[];
  formRows?: Record<string, unknown>[];
  materialRows?: Record<string, unknown>[];
}): CodingDataset {
  const forms = (input.formRows || []).map(normalizeFormMtoRow);
  const formPicLookup = new Map<string, string>();
  for (const f of forms) {
    if (f.refPic) {
      if (f.subForm) formPicLookup.set(f.subForm.toLowerCase(), f.refPic);
      if (f.categoryForm) formPicLookup.set(f.categoryForm.toLowerCase(), f.refPic);
      if (f.materialForm) formPicLookup.set(f.materialForm.toLowerCase(), f.refPic);
    }
  }

  return {
    products: (input.productRows || []).map(normalizeProductTreeRow),
    mtoDimensions: (input.mtoDimensionRows || []).map(normalizeMtoDimensionRow),
    forms,
    materials: (input.materialRows || []).map((r) => normalizeMaterialRow(r, formPicLookup)),
  };
}

export function parseCodingWorkbookFromBuffer(buffer: Buffer): CodingDataset {
  const wb = xlsx.read(buffer, { type: "buffer", raw: false });
  const toRows = (sheetName: string): Record<string, unknown>[] => {
    const ws = wb.Sheets[sheetName];
    return ws ? xlsx.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "", raw: false }) : [];
  };
  return parseCodingRows({
    productRows: toRows("TBL_M_Production_Tree_Coding"),
    mtoDimensionRows: toRows("MTO_Dimension_Parameters"),
    formRows: toRows("TBL_Material_Coding_New"),
    materialRows: toRows("TBL_Material_New"),
  });
}
