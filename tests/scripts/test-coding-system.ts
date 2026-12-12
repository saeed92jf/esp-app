// scripts/test-coding-system.ts
import assert from "node:assert/strict";
import {
  isSentinelValue,
  normalizeCodeString,
  parseActiveFlag,
  parseCodingRows,
} from "../src/lib/coding-parser";
import { loadCodingWorkbookFromFile } from "../src/lib/server/coding-workbook-loader";
import {
  assembleCompositeItemCode,
  generateFormMtoCode,
  generateMaterialCode,
  generateProductCode,
  queryFormCascadingOptions,
  queryMaterialCascadingOptions,
  queryProductCascadingOptions,
} from "../src/lib/coding-engine";
import {
  doesMaterialMatchFormTokens,
  packDimsToBase62,
  validateAndExplainFlatDimensions,
  validateFlatFormDimensions,
} from "../src/modules/esp-coding/utils/coding-standards";

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`✅ PASS: ${name}`);
}

// 1. Parser & Leading Zero Preservation
test("Normalizer preserves leading zeros ('01', '00') and parses -1/0 flags", () => {
  assert.equal(normalizeCodeString("01"), "01");
  assert.equal(normalizeCodeString("00"), "00");
  assert.equal(isSentinelValue("--"), true);
  assert.equal(isSentinelValue("00"), true);
  assert.equal(isSentinelValue("01"), false);
  assert.equal(parseActiveFlag("-1"), true);
  assert.equal(parseActiveFlag("0"), false);
});

// 2. Unit test: Product Code generation, leading zeros, sentinel warnings, duplicate detection
const unitDataset = parseCodingRows({
  productRows: [
    {
      ID: "1",
      ESP_Type: "EPT",
      ESP_Code: "E",
      Production_Category: "Tower Internal",
      Production_Category_ID: "1",
      Production_Code: "1",
      Internal_Product: "Tray with Downcomer",
      Internal_Product_ID: "1",
      Internal_Product_Code: "1",
      Product_Type: "Sieve",
      Product_Type_Code: "01",
      Product_Type_ID: "1",
      Shape: "Circular",
      Shape_Code: "1",
      Shape_ID: "1",
      Type: "Standard",
      Type_Code: "01",
      Type_ID: "1",
      Lift_Hole_Size: "12.5mm",
      Lift_Size_Code: "01",
      Lift_Size_ID: "1",
      Thk: "2mm",
      Thk_Code: "1",
      GeometryForm: "-1",
      MTOForm: "-1",
    },
    {
      ID: "2",
      ESP_Type: "EPT",
      ESP_Code: "E",
      Production_Category: "Tower Internal",
      Production_Category_ID: "1",
      Production_Code: "1",
      Internal_Product: "Tray with Downcomer",
      Internal_Product_ID: "1",
      Internal_Product_Code: "1",
      Product_Type: "Sieve",
      Product_Type_Code: "01",
      Product_Type_ID: "1",
      Shape: "--",
      Shape_Code: "0",
      Shape_ID: "0",
      Type: "--",
      Type_Code: "00",
      Type_ID: "0",
      Lift_Hole_Size: "--",
      Lift_Size_Code: "00",
      Lift_Size_ID: "0",
      Thk: "--",
      Thk_Code: "0",
      GeometryForm: "0",
    },
  ],
  formRows: [
    {
      ID: "1",
      General_Form_ID: "1",
      General_Form: "Flat Form",
      Category_Form_ID: "1",
      Category_Form: "General",
      Sub_Form_ID: "1",
      Sub_Form: "Plate",
      DefaultDetailForms: "10,1500,6000",
      TitileDetailsForm: "Thickness ≥ 4.76 (mm),Width > 250 (mm)",
      Material_Form: "Plate,General Form1",
      MtoDoc: "ESP-F-MTO-",
      MtoFormat: "PL",
      MtoFormatDescription: "Plate",
      Reference_Name: "ASME SA-20",
    },
  ],
  materialRows: [
    {
      MAT_ID: "1",
      Basic_Material: "Metal-Group",
      Basic_Material_ID: "1",
      Basic_Material_Code: "1",
      Sub_Material: "Ferritic",
      Sub_Material_ID: "1",
      Sub_Material_Code: "1",
      GROUP_MAT1: "Carbon Steel",
      GROUP_MAT_ID1: "1",
      GROUP_MAT_Code1: "1",
      SPEC: "SA-516",
      SPEC_ID: "1",
      SPEC_Code: "01",
      GRADE: "70",
      GRADE_ID: "1",
      GRADE_Code: "01",
      CLASS: "--",
      CLASS_ID: "0",
      CLASS_Code: "0",
      FORM: "Plate, Sheet and Strip",
      UNS: "K02700",
    },
  ],
});

test("Product code preserves '01' segments and active form flags", () => {
  const res = generateProductCode(unitDataset.products[0], unitDataset.products);
  assert.equal(res.code, "E-01-01-01-01-01-01-01");
  assert.equal(res.code.length, 22);
  assert.equal(res.isValid, true);
  assert.equal(unitDataset.products[0].activeForms.geometryForm, true);
  assert.equal(unitDataset.products[0].activeForms.hydraulic, false);
});

test("Sentinel '--' / '0' / '00' and inactive form flags produce warnings", () => {
  const res = generateProductCode(unitDataset.products[1], unitDataset.products);
  assert.equal(res.code, "E-01-01-01-00-00-00-00");
  assert.equal(res.code.length, 22);
  assert.ok(res.warnings.length >= 4, "Expected sentinel & inactive form warnings");
});

test("Missing product/form/material returns structured errors", () => {
  assert.equal(generateProductCode(null).isValid, false);
  assert.equal(generateFormMtoCode(null).isValid, false);
  assert.equal(generateMaterialCode(null).isValid, false);
});

test("Form/MTO code generation, 1-char variant, Base-62 4-char & compound FORM linking", () => {
  const expectedB62 = packDimsToBase62(20, 75, 120);
  assert.equal(expectedB62.length, 4);
  const formRes = generateFormMtoCode(unitDataset.forms[0]);
  assert.equal(formRes.code, `R01-01-01-0-${expectedB62}`);
  assert.equal(formRes.warnings.length, 0);

  const b62Check = validateAndExplainFlatDimensions("10", "1500", "6000", true);
  assert.equal(b62Check.isValid, true);
  assert.ok(b62Check.hexBreakdown.includes(expectedB62));

  const outOfRange = validateAndExplainFlatDimensions("200", "1500", "6000", true);
  assert.equal(outOfRange.isValid, false);

  const badFlat = validateFlatFormDimensions("Plate", 2.0, 1500);
  assert.equal(badFlat.isValid, false);
  assert.equal(badFlat.suggestedSubForm, "Sheet");

  assert.equal(doesMaterialMatchFormTokens("Plate, Sheet and Strip", ["plate"]), true);
});

test("Material code & Composite Item Code assembly", () => {
  const matRes = generateMaterialCode(unitDataset.materials[0]);
  assert.equal(matRes.code, "1-01-01-01-01-00");
  assert.equal(matRes.code.length, 16);

  const expectedB62 = packDimsToBase62(20, 75, 120);
  const comp = assembleCompositeItemCode({
    product: unitDataset.products[0],
    form: unitDataset.forms[0],
    material: unitDataset.materials[0],
    allProducts: unitDataset.products,
    allMaterials: unitDataset.materials,
  });
  assert.equal(comp.compositeCode, `E-01-01-01-01-01-01-01 / R01-01-01-0-${expectedB62} / 1-01-01-01-01-00`);
  assert.equal(comp.isFormMaterialCompatible, true);
});

// 3. Integration Test against real Coding.xlsx
test("Integration: loads Coding.xlsx and executes cascading queries across all 3 sheets", () => {
  const ds = loadCodingWorkbookFromFile();
  assert.equal(ds.products.length, 3425);
  assert.equal(ds.mtoDimensions.length, 4682);
  assert.equal(ds.forms.length, 282);
  assert.equal(ds.materials.length, 1396);

  const pQ = queryProductCascadingOptions(ds.products, {
    productionCategory: "Tower Internal",
    internalProduct: "Tray with Downcomer",
    productType: "Sieve",
  });
  assert.ok(pQ.shapes.length > 0);
  assert.ok(pQ.matchingRows.length > 0);

  const fQ = queryFormCascadingOptions(ds.forms, {
    generalForm: "Flat Form",
    categoryForm: "General",
    subForm: "Plate",
  });
  assert.equal(fQ.matchingRows.length, 1);

  const mQ = queryMaterialCascadingOptions(
    ds.materials,
    { basicMaterial: "Metal-Group", subMaterial: "Ferritic", spec: "SA-516" },
    ["plate"]
  );
  assert.ok(mQ.matchingRows.length > 0);
  const comp = assembleCompositeItemCode({
    product: pQ.matchingRows[0],
    form: fQ.matchingRows[0],
    material: mQ.matchingRows[0],
    allProducts: ds.products,
    allMaterials: ds.materials,
  });
  assert.equal(comp.productCode.length, 22);
  assert.ok(comp.productCode.startsWith("E-01-"));
  assert.ok(comp.formCode.startsWith("R01-01-01-0-"));
  assert.equal(comp.materialCode.length, 16);
});

console.log(`\n🎉 All ${passed} Coding System tests passed!`);
