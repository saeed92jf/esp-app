// src/lib/server/coding-workbook-loader.ts
import fs from "fs";
import path from "path";
import { parseCodingWorkbookFromBuffer } from "@/lib/coding-parser";
import { resolveEspDataDir } from "@/lib/server/esp-data-dir";
import type { CodingDataset } from "@/types/coding";

type RandomPackingSpec = {
  material: string;
  materialCode: string;
  types: { name: string; code: string }[];
  sizes: string[];
  thicknesses: string[];
};

const WINFLECTOR_RANDOM_PACKING_SPECS: RandomPackingSpec[] = [
  {
    material: "Metallic",
    materialCode: "20",
    types: [
      { name: "IMTP (ESP-I-Ring)", code: "01" },
      { name: "CMR (Cascade Mini-Rings / LPR)", code: "02" },
      { name: "Pall Ring (ESP-P-Ring / Flexi Ring)", code: "03" },
      { name: "Raschig Ring", code: "04" },
      { name: "Raschig Super Ring (ESP-SR-Ring)", code: "06" },
      { name: "Intalox Ultra", code: "07" },
      { name: "Ralu-Ring", code: "08" },
      { name: "Fleximax", code: "10" },
      { name: "Nutter Ring", code: "11" },
      { name: "Hiflow Ring", code: "12" },
      { name: "VSP", code: "13" },
    ],
    sizes: ["15 mm", "25 mm", "40 mm", "50 mm", "60 mm", "70 mm"],
    thicknesses: ["0.2", "0.25", "0.3"],
  },
  {
    material: "Plastic",
    materialCode: "21",
    types: [
      { name: "Heilex Ring (HP)", code: "01" },
      { name: "Super Torus Saddle (TP)", code: "02" },
      { name: "Raschig Ring", code: "04" },
      { name: "VSP", code: "06" },
      { name: "Hiflow Ring", code: "07" },
      { name: "Pall Ring (Flexi Ring)", code: "08" },
      { name: "CMR (Cascade Mini-Rings / LPR)", code: "09" },
      { name: "Raschig Super Ring", code: "11" },
      { name: "Ralu-Ring", code: "12" },
      { name: "Intalox Snowflake", code: "13" },
      { name: "Intalox Saddle", code: "14" },
      { name: "Super Intalox Saddle", code: "15" },
      { name: "Tellerette Ring", code: "16" },
      { name: "Tri-Pack", code: "17" },
      { name: "β-ETA Ring", code: "18" },
      { name: "Q-Pack Sphere", code: "19" },
      { name: "Lanpac", code: "20" },
    ],
    sizes: ["1 Inch", "1 1/2 Inch", "2 Inch"],
    thicknesses: ["1", "1.5", "2"],
  },
  {
    material: "Ceramic",
    materialCode: "22",
    types: [
      { name: "Intalox Saddle", code: "01" },
      { name: "CMR (Cascade Mini-Rings)", code: "02" },
      { name: "Raschig Ring", code: "03" },
      { name: "Super Intalox Saddle", code: "04" },
      { name: "Cross Partition Ring", code: "05" },
      { name: "Berl Saddle", code: "06" },
      { name: "Hiflow Ring", code: "07" },
      { name: "Pall Ring", code: "08" },
    ],
    sizes: ["1/4 Inch", "3/8 Inch", "1/2 Inch", "3/4 Inch", "1 Inch", "1 1/2 Inch", "2 Inch", "3 Inch"],
    thicknesses: ["2", "3", "3.5", "4", "5"],
  },
  {
    material: "Graphite",
    materialCode: "23",
    types: [{ name: "Raschig Ring", code: "01" }],
    sizes: ["3/4 Inch", "1 Inch", "1 1/2 Inch", "2 Inch"],
    thicknesses: ["4"],
  },
];

const WINFLECTOR_LABEL_OVERRIDES: Record<
  string,
  { p1: string; p2: string; p3: string; p4: string }
> = {
  "tower internals|tray with downcomer": { p1: "Internal Subtype", p2: "Hole Type", p3: "Hole Diameter (mm)", p4: "Deck Thickness (mm)" },
  "tower internals|tray without downcomer": { p1: "Internal Subtype", p2: "--", p3: "--", p4: "--" },
  "tower internals|collector": { p1: "Internal Subtype", p2: "Chimney Type", p3: "Hat Type", p4: "Thickness (mm)" },
  "tower internals|random packing bed": { p1: "Internal Subtype", p2: "Type", p3: "Slot Size", p4: "Thickness (mm)" },
  "tower internals|structure packing bed": { p1: "Internal Subtype", p2: "Type", p3: "Height (mm)", p4: "Thickness (mm)" },
  "tower internals|distributor": { p1: "Internal Subtype", p2: "Gas Dist. Type", p3: "Type", p4: "Riser Type" },
  "tower internals|mist eliminator": { p1: "Internal Subtype", p2: "Demister Material", p3: "Demister Type", p4: "Pad Thickness (mm)" },
  "separator internals|mist eliminator": { p1: "Internal Subtype", p2: "Demister Material", p3: "Demister Type", p4: "Pad Thickness (mm)" },
  "separator internals|coalescer": { p1: "Internal Subtype", p2: "Coalescer Material", p3: "Coalescer Type", p4: "Thickness (mm)" },
  "separator internals|foam breaker": { p1: "Internal Subtype", p2: "Type", p3: "Sub Type", p4: "Thickness (mm)" },
  "separator internals|sand jet": { p1: "Internal Subtype", p2: "Type", p3: "Sub Type", p4: "Thickness (mm)" },
  "separator internals|baffle": { p1: "Internal Subtype", p2: "Type", p3: "Sub Type", p4: "Thickness (mm)" },
  "separator internals|distributor": { p1: "Internal Subtype", p2: "Type", p3: "Size (Inch)", p4: "Thickness (mm)" },
  "reactor internals|catalyst fixed bed": { p1: "Flow Direction", p2: "Internal Sub Type", p3: "Size (Inch)", p4: "License" },
  "reactor internals|continuous catalyst regeneration": { p1: "Flow Direction", p2: "Internal Sub Type", p3: "Size (Inch)", p4: "License" },
  "filtration|strainer": { p1: "Strainer Type", p2: "Filtration Size (Micron)", p3: "Size & Class (inch/psi)", p4: "Element Form" },
  "filtration|basket": { p1: "Flow Direction", p2: "Filtration Size (Micron)", p3: "Type", p4: "Element Form" },
  "filtration|media": { p1: "Media Type", p2: "Filtration Size (Micron)", p3: "Type", p4: "Element Form" },
  "filtration|water application": { p1: "Media Type", p2: "Filtration Size (Micron)", p3: "Type", p4: "Element Form" },
  "miscellaneous|static mixer": { p1: "Type", p2: "--", p3: "--", p4: "--" },
  "hardware|bolting connection": { p1: "Used For", p2: "--", p3: "--", p4: "--" },
  "hardware|sulzer tray connection": { p1: "Used For", p2: "Connection Code", p3: "--", p4: "--" },
  "hardware|hardware connection": { p1: "Hardware Type", p2: "Clamp Code", p3: "Clamp Size", p4: "Thickness" },
  "vessel body|head": { p1: "Head Type", p2: "--", p3: "--", p4: "--" },
  "vessel body|support": { p1: "Support Type", p2: "--", p3: "--", p4: "--" },
};

function cleanLabel(val: string): string {
  return (val || "")
    .replace(/&&/g, "&")
    .replace(/\bAttachement\b/gi, "Attachment")
    .replace(/\bCylinderical\b/gi, "Cylindrical")
    .replace(/\bE-Centric\b/gi, "Eccentric")
    .replace(/\bVessle\b/gi, "Vessel")
    .replace(/\bSepration\b/gi, "Separation")
    .trim();
}

const HIDE_SHAPE_FOR_PRODUCTS = new Set([
  "tower internals|collector",
  "tower internals|random packing bed",
  "tower internals|structure packing",
  "tower internals|structure packing bed",
  "tower internals|tray without downcomer",
  "tower internals|distributor",
  "tower internals|mist eliminator",
  "separator internals|mist eliminator",
  "separator internals|coalescer",
  "separator internals|foam breaker",
  "separator internals|sand jet",
  "separator internals|baffle",
  "separator internals|distributor",
  "reactor internals|catalyst fixed bed",
  "reactor internals|continuous catalyst regeneration",
  "miscellaneous|mixer",
  "miscellaneous|static mixer",
  "hardware|bolting connection",
  "hardware|sulzer tray connection",
  "hardware|hardware connection",
]);

const RANDOM_PACKING_PIC_BY_CODE: Record<string, string> = {
  "20-01": "/api/projects/gallery/media/photo-5de6dea174594235/preview",
  "20-02": "/api/projects/gallery/media/692d8034-f423-4ad7-9937-d01cd974e265/preview",
  "20-03": "/api/projects/gallery/media/photo-82f5e3d3c81243f5/preview",
  "20-04": "/api/projects/gallery/media/photo-b35a35ffd47a4916/preview",
  "20-06": "/api/projects/gallery/media/photo-cd9d3ed217664cc5/preview",
  "20-07": "/api/projects/gallery/media/5f212eb3-9186-421e-a8a7-bebdd97130f1/preview",
  "20-08": "/api/projects/gallery/media/photo-20ba603efec74b1e/preview",
  "20-10": "/api/projects/gallery/media/photo-c44016fa7e6d4a5e/preview",
  "20-11": "/api/projects/gallery/media/photo-b4030ef6ce5c40c9/preview",
  "20-12": "/api/projects/gallery/media/photo-87123bb2fd67473e/preview",
  "20-13": "/api/projects/gallery/media/photo-20ba603efec74b1e/preview",
  "21-01": "/api/projects/gallery/media/photo-9a69166657924794/preview",
  "21-02": "/api/projects/gallery/media/photo-20e54b6ecbdb4777/preview",
  "21-04": "/api/projects/gallery/media/photo-76ea48f9e526454f/preview",
  "21-06": "/api/projects/gallery/media/photo-20ba603efec74b1e/preview",
  "21-07": "/api/projects/gallery/media/photo-939edd43ac424845/preview",
  "21-08": "/api/projects/gallery/media/photo-296e831d955f43ef/preview",
  "21-09": "/api/projects/gallery/media/photo-c5c834bf88b54bc1/preview",
  "21-11": "/api/projects/gallery/media/photo-f4e0bf15ec304ad4/preview",
  "21-12": "/api/projects/gallery/media/photo-9f45b2d5fa514ec2/preview",
  "21-13": "/api/projects/gallery/media/photo-5d0091f5254a4ea6/preview",
  "21-14": "/api/projects/gallery/media/photo-7d71b2df03d34782/preview",
  "21-15": "/api/projects/gallery/media/photo-aeed600aa7774451/preview",
  "21-16": "/api/projects/gallery/media/photo-b05992223d154515/preview",
  "21-17": "/api/projects/gallery/media/photo-84ad227bf37b4e38/preview",
  "21-18": "/api/projects/gallery/media/photo-b4b3b59fdc8c473b/preview",
  "21-19": "/api/projects/gallery/media/photo-f081aa7ae61b4cf1/preview",
  "21-20": "/api/projects/gallery/media/photo-d6759dd334394d2f/preview",
  "22-01": "/api/projects/gallery/media/photo-9516c76c54514d33/preview",
  "22-02": "/api/projects/gallery/media/photo-48bc51e0f9b44fb1/preview",
  "22-03": "/api/projects/gallery/media/photo-c6af9a155452499a/preview",
  "22-04": "/api/projects/gallery/media/photo-adb9a9e8d78e4103/preview",
  "22-05": "/api/projects/gallery/media/photo-5d6b5e58050b426a/preview",
  "22-06": "/api/projects/gallery/media/photo-b478c7c1f5ce4f3f/preview",
  "22-07": "/api/projects/gallery/media/photo-939edd43ac424845/preview",
  "22-08": "/api/projects/gallery/media/photo-6bbc9e8e69c044cd/preview",
  "23-01": "/api/projects/gallery/media/photo-34e469fbfff64dc5/preview",
};

const CATEGORY_FALLBACK_PIC: Record<string, string> = {
  "tower internals": "/api/projects/gallery/media/8ab187f2-80ee-426c-af9f-ce5460ff324c/preview",
  "separator internals": "/api/projects/gallery/media/0271cc45-7dbe-4f0f-b771-fde9e123d2e9/preview",
  filtration: "/api/projects/gallery/media/f8fba9cf-5ee2-411f-b269-8ef2cd9f6165/preview",
  "reactor internals": "/api/projects/gallery/media/3cc68d70-569b-40d3-a2f9-f958b9a4411b/preview",
  package: "/api/projects/gallery/media/faf9dcfc-7aac-465e-bf4b-0969b91c3a4b/preview",
  miscellaneous: "/api/projects/gallery/media/6277ddda-d060-426c-af9f-ce5460ff324c/preview",
  "well screen": "/api/projects/gallery/media/c4761a73-55db-46bb-88a5-a44c9dc25ceb/preview",
  "special equipment": "/api/projects/gallery/media/f1f4a9dd-0c00-44e0-9a31-6d3278bde2a7/preview",
  hardware: "/coding-docs/Production Form/Bolt.png",
  "vessel body": "/coding-docs/Production Form/CastFlange.png",
};

function enhanceRandomPackingRows(dataset: CodingDataset): CodingDataset {
  // Identify every (category|internalProduct) that has real non-"Standard" rows
  const hasRealRows = new Set<string>();
  for (const row of dataset.products) {
    const k = `${row.productionCategory.trim().toLowerCase()}|${row.internalProduct.trim().toLowerCase()}`;
    if (row.shape.trim().toLowerCase() !== "standard") {
      hasRealRows.add(k);
    }
  }

  const nonRandomPacking = dataset.products
    .filter((row) => {
      if (row.internalProduct.trim().toLowerCase() === "random packing") return false;
      const k = `${row.productionCategory.trim().toLowerCase()}|${row.internalProduct.trim().toLowerCase()}`;
      // Drop legacy duplicate "Standard" rows wherever real Winflector rows exist
      if (row.shape.trim().toLowerCase() === "standard" && hasRealRows.has(k)) {
        return false;
      }
      // In Miscellaneous (EPM), Winflector only has "Static Mixer" (renaming real "Mixer" rows below)
      const cat = row.productionCategory.trim().toLowerCase();
      const ip = row.internalProduct.trim().toLowerCase();
      if (cat === "miscellaneous" && ip !== "mixer") {
        return false;
      }
      return true;
    })
    .map((row) => {
      // Fix typos in internalProduct & productType across all rows without altering codes
      const fixedIp = cleanLabel(row.internalProduct);
      const fixedPt = cleanLabel(row.productType);
      const cat = fixedIp ? row.productionCategory.trim().toLowerCase() : row.productionCategory.trim().toLowerCase();
      const ip = fixedIp.toLowerCase();
      const key = `${cat}|${ip}`;
      const rowClean =
        fixedIp !== row.internalProduct || fixedPt !== row.productType
          ? { ...row, internalProduct: fixedIp, productType: fixedPt }
          : row;

      // Normalize Miscellaneous (EPM) to Winflector: single sub-group "Static Mixer", Type only
      if (cat === "miscellaneous") {
        return {
          ...row,
          internalProduct: "Static Mixer",
          internalProductCode: "01",
          shape: "--",
          shapeCode: "00",
          type: "--",
          typeCode: "00",
          liftHoleSize: "--",
          liftSizeCode: "00",
          p1: "Type",
          p2: "--",
          p3: "--",
          p4: "--",
        };
      }

      // Remove duplicate second "Type" combobox in Package (EPP) rows while preserving all real items
      if (cat === "package" || row.productionCode.trim() === "09") {
        return {
          ...row,
          shape: "--",
          shapeCode: "00",
          type: "--",
          typeCode: "00",
          liftHoleSize: "--",
          liftSizeCode: "00",
          p1: "Type",
          p2: "--",
          p3: "--",
          p4: "--",
        };
      }

      // Match Collector (EPT-3) strictly to Winflector (including Channel Type on Lamellar)
      if (key === "tower internals|collector") {
        const isLamellar = row.productType.trim().toLowerCase().includes("lamellar");
        return {
          ...row,
          shape: "--",
          shapeCode: "00",
          p1: "Internal Subtype",
          p2: "Chimney Type",
          p3: isLamellar ? "Channel Type" : "Hat Type",
          p4: "Thickness (mm)",
        };
      }

      // Align Structure Packing P1..P4 to actual columns & hide Shape (per Winflector)
      if (key === "tower internals|structure packing") {
        return {
          ...row,
          shape: "--",
          shapeCode: "00",
          p1: "Material Type",
          p2: "Packing Type",
          p3: "Packing Size",
          p4: "Thickness (mm)",
        };
      }

      const labelOverride = WINFLECTOR_LABEL_OVERRIDES[key];
      const nextP = labelOverride
        ? labelOverride
        : {
            p1: cleanLabel(row.p1),
            p2: cleanLabel(row.p2),
            p3: cleanLabel(row.p3),
            p4: cleanLabel(row.p4),
          };

      if (HIDE_SHAPE_FOR_PRODUCTS.has(key)) {
        return {
          ...row,
          shape: "--",
          shapeCode: "00",
          ...nextP,
        };
      }

      return { ...rowClean, ...nextP };
    });

  const wfRows: CodingDataset["products"] = [];
  for (const spec of WINFLECTOR_RANDOM_PACKING_SPECS) {
    for (const pType of spec.types) {
      const isFleximax = spec.materialCode === "20" && pType.code === "10";
      const fleximaxThkMap: Record<string, string[]> = {
        "#200": ["0.3", "0.35", "0.4", "0.45", "0.5"],
        "#300": ["0.3", "0.35", "0.4", "0.45", "0.5"],
        "#400": ["0.4", "0.45", "0.5"],
        "#700": ["0.4", "0.45", "0.5", "0.55", "0.6"],
      };
      const PER_TYPE_SIZES: Record<string, string[]> = {
        "20-10": ["#200", "#300", "#400", "#700"],
        "20-13": ["25 mm", "38 mm", "50 mm", "76 mm"],
        "21-16": ["1 Inch", "2 Inch", "3 Inch"],
        "21-17": ["1 Inch", "2 Inch", "3.5 Inch"],
        "21-19": ["1 Inch", "2 Inch", "3 Inch"],
        "21-20": ["1.5 Inch", "2.3 Inch", "3.5 Inch"],
        "22-01": ["3/4 Inch", "1/2 Inch", "1 Inch", "1 1/2 Inch", "2 Inch", "3 Inch"],
        "22-02": ["0X #", "1/2X #", "1X #", "1 1/2 #", "2 #", "3 #", "5X #", "7X #"],
        "22-03": ["1/4 Inch", "3/8 Inch", "1/2 Inch", "1 Inch", "1 1/2 Inch", "2 Inch", "3 Inch"],
        "22-04": ["1 Inch", "2 Inch", "3 Inch"],
        "22-05": ["Ø100 #", "Ø120 #", "Ø150 #"],
        "22-06": ["1/4 Inch", "1/2 Inch", "3/4 Inch", "1 Inch", "1 1/2 Inch", "2 Inch"],
        "22-07": ["38 mm", "50 mm", "70 mm"],
        "22-08": ["25 mm", "38 mm", "50 mm", "75 mm"],
      };
      const typeKey = `${spec.materialCode}-${pType.code}`;
      const typeSizes = PER_TYPE_SIZES[typeKey] || spec.sizes;
      typeSizes.forEach((sizeVal, sIdx) => {
        const sizeCode = String(sIdx + 1).padStart(2, "0");
        const sizeThks = isFleximax ? fleximaxThkMap[sizeVal] : spec.thicknesses;
        sizeThks.forEach((thkVal, tIdx) => {
          const thkCode = String(tIdx + 1).padStart(2, "0");
          wfRows.push({
            id: `wf_rp_${spec.materialCode}_${pType.code}_${sizeCode}_${thkCode}`,
            espType: "EPT",
            espCode: "E",
            defaultProductionCategoryId: "1",
            productionCategory: "Tower Internals",
            productionCategoryAbb: "T.I.",
            productionCategoryId: "1",
            productionCode: "01",
            otherTblId: "1",
            defaultInternalProductId: "4",
            internalProduct: "Random Packing",
            internalProductId: "4",
            internalProductCode: "04",
            productType: spec.material,
            productTypeCode: spec.materialCode,
            defaultProductTypeId: "1",
            productTypeId: spec.materialCode,
            userControlName: "ESPProductionInternalsView",
            shape: pType.name,
            shapeCode: pType.code,
            shapeId: pType.code,
            type: sizeVal,
            typeCode: sizeCode,
            typeId: sizeCode,
            liftHoleSize: thkVal,
            liftSizeCode: thkCode,
            liftSizeId: thkCode,
            liftHoleSizeDescription: "",
            thk: "",
            thkCode: "00",
            techSpecCode: "00",
            fullProductCode: `E-01-04-${spec.materialCode}-${pType.code}-${sizeCode}-${thkCode}-00`,
            p1: "Packing Type",
            p2: "Packing Size",
            p3: "Thickness (mm)",
            p4: "",
            parameter: "Nominal Size",
            pic:
              RANDOM_PACKING_PIC_BY_CODE[`${spec.materialCode}-${pType.code}`] ||
              "/coding-docs/Production Tree/Cover Sheet/rp_02.png",
            activeForms: {
              geometryForm: false,
              arrangementForm: false,
              technicalForm: true,
              weightEstimationForm: true,
              connectionForm: true,
              mtoForm: true,
              mechanicalForm: false,
              hydraulic: true,
            },
          });
        });
      });
    }
  }

  const extraTraySpecs: Array<{
    ip: string;
    ipCode: string;
    pt: string;
    ptCode: string;
    pic: string;
  }> = [
    { ip: "Tray with Downcomer", ipCode: "01", pt: "HiFi Tray", ptCode: "11", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-07.png" },
    { ip: "Tray with Downcomer", ipCode: "01", pt: "SUPERFRAC Tray", ptCode: "13", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-08.png" },
    { ip: "Tray with Downcomer", ipCode: "01", pt: "NYE Tray", ptCode: "14", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-09.png" },
    { ip: "Tray with Downcomer", ipCode: "01", pt: "MAX-FRAC Tray", ptCode: "15", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-10.png" },
    { ip: "Tray with Downcomer", ipCode: "01", pt: "ULTRA-FRAC Tray", ptCode: "16", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-11.png" },
    { ip: "Tray with Downcomer", ipCode: "01", pt: "BI-FRAC Tray", ptCode: "17", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-12.png" },
    { ip: "Tray with Downcomer", ipCode: "01", pt: "ConSep Tray", ptCode: "18", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-13.png" },
    { ip: "Tray without Downcomer", ipCode: "02", pt: "Dualflow Tray", ptCode: "05", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-15.png" },
    { ip: "Tray without Downcomer", ipCode: "02", pt: "Shed Deck Tray", ptCode: "06", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-16.png" },
    { ip: "Tray without Downcomer", ipCode: "02", pt: "Side-by-Side Baffle Tray", ptCode: "07", pic: "/coding-docs/Production Tree/Cover Sheet/BaffleTray.png" },
    { ip: "Tray without Downcomer", ipCode: "02", pt: "Jet Tray", ptCode: "08", pic: "/coding-docs/Production Tree/Cover Sheet/Tray-14.png" },
  ];

  const extraTrayRows: CodingDataset["products"] = extraTraySpecs.map((t) => ({
    id: `wf_tray_${t.ipCode}_${t.ptCode}`,
    espType: "EPT",
    espCode: "E",
    defaultProductionCategoryId: "1",
    productionCategory: "Tower Internals",
    productionCategoryAbb: "T.I.",
    productionCategoryId: "1",
    productionCode: "01",
    otherTblId: "1",
    defaultInternalProductId: t.ipCode,
    internalProduct: t.ip,
    internalProductId: t.ipCode,
    internalProductCode: t.ipCode,
    productType: t.pt,
    productTypeCode: t.ptCode,
    defaultProductTypeId: t.ptCode,
    productTypeId: t.ptCode,
    userControlName: "ESPProductionInternalsView",
    shape: "--",
    shapeCode: "00",
    shapeId: "00",
    type: "Standard",
    typeCode: "01",
    typeId: "01",
    liftHoleSize: "Standard",
    liftSizeCode: "01",
    liftSizeId: "01",
    liftHoleSizeDescription: "",
    thk: "2.5 mm",
    thkCode: "01",
    techSpecCode: "01",
    fullProductCode: `E-01-${t.ipCode}-${t.ptCode}-00-01-01-01`,
    p1: "Internal Subtype",
    p2: t.ipCode === "01" ? "Deck Type" : "--",
    p3: t.ipCode === "01" ? "Spacing / Size" : "--",
    p4: "Deck Thickness (mm)",
    parameter: "Nominal Size",
    pic: t.pic,
    activeForms: {
      geometryForm: true,
      arrangementForm: true,
      technicalForm: true,
      weightEstimationForm: true,
      connectionForm: true,
      mtoForm: true,
      mechanicalForm: true,
      hydraulic: true,
    },
  }));

  const normalizedNonRp = nonRandomPacking.map((row) => {
    const pt = row.productType;
    if (pt === "Fix Valve") return { ...row, productType: "Fixed Valve" };
    if (pt === "Fix Valve Cartridge") return { ...row, productType: "Fixed Valve Cartridge" };
    if (pt === "Shower Deck") return { ...row, productType: "Shower Deck Tray" };
    if (pt === "Disc Donut") return { ...row, productType: "Disc & Donut Tray" };
    return row;
  });

  const withImages = [...normalizedNonRp, ...extraTrayRows, ...wfRows].map((row) => {
    if (row.pic && row.pic !== "--") return row;
    const catKey = row.productionCategory.trim().toLowerCase();
    const fallbackPic = CATEGORY_FALLBACK_PIC[catKey] || "";
    return fallbackPic ? { ...row, pic: fallbackPic } : row;
  });

  return { ...dataset, products: withImages };
}

export function loadCodingWorkbookFromFile(filePath?: string): CodingDataset {
  const resolved =
    filePath ||
    [
      path.join(resolveEspDataDir(), "Coding.xlsx"),
      path.join(process.cwd(), "src", "lib", "server", "data", "Coding.xlsx"),
    ].find((p) => fs.existsSync(p));

  if (!resolved || !fs.existsSync(resolved)) {
    return { products: [], mtoDimensions: [], forms: [], materials: [] };
  }
  return enhanceRandomPackingRows(
    parseCodingWorkbookFromBuffer(fs.readFileSync(resolved))
  );
}
