// src/types/coding.ts

export type SentinelValue = "--" | "0" | "00" | "";

export interface ProductActiveForms {
  geometryForm: boolean;
  arrangementForm: boolean;
  technicalForm: boolean;
  weightEstimationForm: boolean;
  connectionForm: boolean;
  mtoForm: boolean;
  mechanicalForm: boolean;
  hydraulic: boolean;
}

export interface ProductTreeRow {
  id: string;
  espType: string;
  espCode: string;
  defaultProductionCategoryId: string;
  productionCategory: string;
  productionCategoryAbb: string;
  productionCategoryId: string;
  productionCode: string;
  otherTblId: string;
  defaultInternalProductId: string;
  internalProduct: string;
  internalProductId: string;
  internalProductCode: string;
  productType: string;
  productTypeCode: string;
  defaultProductTypeId: string;
  productTypeId: string;
  userControlName: string;
  shape: string;
  shapeCode: string;
  shapeId: string;
  type: string;
  typeCode: string;
  typeId: string;
  liftHoleSize: string;
  liftSizeCode: string;
  liftSizeId: string;
  liftHoleSizeDescription: string;
  thk: string;
  thkCode: string;
  techSpecCode: string;
  fullProductCode: string;
  p1: string;
  p2: string;
  p3: string;
  p4: string;
  parameter: string;
  pic: string;
  activeForms: ProductActiveForms;
}

export interface FormMtoRow {
  id: string;
  generalFormId: string;
  generalForm: string;
  categoryFormId: string;
  categoryForm: string;
  subFormId: string;
  subForm: string;
  subFormIdOtherTbl: string;
  subAdditional: string;
  defaultDetailForms: string;
  titleDetailsForm: string;
  materialFormName: string;
  materialForm: string;
  materialNonMetal: boolean;
  reference: string;
  referenceName: string;
  referenceDescription: string;
  unitRelation: string;
  mtoDoc: string;
  mtoFormat: string;
  mtoFormatDescription: string;
  refPic: string;
  fullFormCode: string;
}

export interface MaterialRow {
  matId: string;
  basicMaterial: string;
  basicMaterialId: string;
  basicMaterialCode: string;
  standardGroup: string;
  subMaterial: string;
  subMaterialId: string;
  subMaterialCode: string;
  groupMat: string;
  groupMatId: string;
  groupMat1: string;
  groupMatId1: string;
  groupMatCode1: string;
  spec: string;
  specId: string;
  specCode: string;
  grade: string;
  gradeId: string;
  gradeCode: string;
  classVal: string;
  classId: string;
  classCode: string;
  uns: string;
  thkRange: string;
  p: string;
  pId: string;
  g: string;
  aNo: string;
  ptRating: string;
  ptRatingId: string;
  density: string;
  nominalComposition: string;
  form: string;
  formId: string;
  smaw: string;
  gtaw: string;
  gmaw: string;
  pqrGroup: string;
  impactTestTemp: string;
  elongation50: string;
  elongation200: string;
  tensileMpa: string;
  yieldMpa: string;
  minTemp: string;
  maxTemp: string;
  pic: string;
  fullMaterialCode: string;
}

export interface MtoDimensionParamRow {
  mtoParamId: string;
  fullProductCode: string;
  productionCategory: string;
  internalProduct: string;
  productType: string;
  parameterName: string;
  allowedValue: string;
  originalThkCode: string;
  sourceRowId: string;
}

export interface CodingDataset {
  products: ProductTreeRow[];
  mtoDimensions: MtoDimensionParamRow[];
  forms: FormMtoRow[];
  materials: MaterialRow[];
}

export interface CodeSegment {
  key: string;
  labelEn: string;
  labelFa: string;
  rawValue: string;
  code: string;
  isPlaceholder: boolean;
}

export interface ValidationIssue {
  severity: "error" | "warning";
  field: string;
  messageEn: string;
  messageFa: string;
}

export interface GeneratedCodeResult {
  domain: "product" | "form" | "material";
  code: string;
  segments: CodeSegment[];
  isValid: boolean;
  isComplete: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export interface CompositeItemCodeResult {
  compositeCode: string;
  productCode: string;
  formCode: string;
  materialCode: string;
  productResult: GeneratedCodeResult | null;
  formResult: GeneratedCodeResult | null;
  materialResult: GeneratedCodeResult | null;
  isFormMaterialCompatible: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export interface CascadingOption {
  value: string;
  code: string;
  id?: string;
  isPlaceholder: boolean;
}
