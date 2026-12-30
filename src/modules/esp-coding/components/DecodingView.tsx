"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowSquareOut, Atom, Binary, CheckCircle as CheckCircle2, Copy, Image as ImageIcon, Stack as Layers, ArrowCounterClockwise as RotateCcw, MagnifyingGlass as ScanSearch, MagnifyingGlass as Search, Shapes, Sparkle as Sparkles } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodingGuideDialog } from "./CodingGuideDialog";
import { cn } from "@/lib/utils";
import { subscribeSyncEvent } from "@/lib/realtime-sync";
import {
  fromBase62Char,
  toBase62OneChar,
  unpackDimsFromBase62,
} from "@/modules/esp-coding/utils/coding-standards";
import {
  isVesselBodyCategory,
  resolveVesselMtoConsolidation,
} from "@/modules/esp-coding/utils/vessel-specs";
import type {
  CodingDataset,
  FormMtoRow,
  MaterialRow,
  MtoDimensionParamRow,
  ProductTreeRow,
} from "@/types/coding";

type DecodeDomainTab = "all" | "product" | "form" | "material";

interface DecodedProductResult {
  rawToken: string;
  formatLabel: string;
  row: ProductTreeRow;
  consolidatedFullCode: string;
  compactBase62: string;
  mtoDim: MtoDimensionParamRow | null;
  decodedSlotNums: number[];
}

interface DecodedFormResult {
  rawToken: string;
  formatLabel: string;
  row: FormMtoRow;
  compactBase62: string;
  unpackedDims: {
    u1: number;
    u2: number;
    u3: number;
    packed: number;
    flatEstimateText: string;
  } | null;
}

interface DecodedMaterialResult {
  rawToken: string;
  formatLabel: string;
  row: MaterialRow;
  compactBase62: string;
}

const nInt = (v?: string | null) => parseInt((v || "0").trim(), 10) || 0;

export function DecodingView() {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") || searchParams.get("search") || "";

  const [loading, setLoading] = useState(true);
  const [dataset, setDataset] = useState<CodingDataset>({
    products: [],
    mtoDimensions: [],
    forms: [],
    materials: [],
  });
  const [domainTab, setDomainTab] = useState<DecodeDomainTab>(
    initialCode && /^[Ee]/.test(initialCode.trim()) ? "product" : "all"
  );
  const [codeInput, setCodeInput] = useState(initialCode);

  useEffect(() => {
    const paramCode = searchParams.get("code") || searchParams.get("search") || "";
    if (paramCode) {
      setCodeInput(paramCode);
      if (/^[Ee]/.test(paramCode.trim())) setDomainTab("product");
      else if (/^[Rr]/.test(paramCode.trim())) setDomainTab("form");
      else if (/^[Mm]/.test(paramCode.trim())) setDomainTab("material");
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    fetch("/api/esp-coding/dataset")
      .then((r) => r.json())
      .then((data: CodingDataset) => {
        if (active && data?.products) {
          setDataset(data);
        }
      })
      .catch((err) => {
        console.error("Failed to load coding dataset for decoding:", err);
        toast.error(isRtl ? "خطا در بارگذاری پایگاه داده کدگذاری" : "Failed to load coding dataset");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isRtl]);

  // Live registered coding products (esp_coding_products.json — 540 canonical records)
  const [registeredProducts, setRegisteredProducts] = useState<Array<{
    productId?: string;
    productCode?: string;
    nameEn?: string;
    nameFa?: string;
    productionCategory?: string;
    internalProduct?: string;
    productType?: string;
    shape?: string;
    type?: string;
    liftHoleSize?: string;
    thk?: string;
    attributes?: Record<string, string>;
  }>>([]);

  // Map product codes (7-char, 9-char, or full) to live Product Gallery record & image
  const [liveProducts, setLiveProducts] = useState<Array<{ slug?: string; categoryId?: string; code?: string; name?: { en?: string; fa?: string }; cardImage?: string | null; espCoding?: { code?: string; baseCode?: string; espCode?: string; productionCategory?: string; internalProduct?: string; productType?: string; productionCode?: string; internalProductCode?: string; productTypeCode?: string } }>>([]);
  const [liveMediaMap, setLiveMediaMap] = useState<Record<string, { cardImageUrl?: string | null; heroImageUrl?: string | null }>>({});

  useEffect(() => {
    let cancelled = false;
    const loadSources = () => {
      Promise.all([
        fetch("/api/esp-coding/products?source=registered", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
        fetch("/api/products/catalog", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
        fetch("/api/products/media", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      ])
        .then(([regData, catData, mediaData]) => {
          if (cancelled) return;
          if (Array.isArray(regData?.registered)) {
            setRegisteredProducts(regData.registered);
          }
          if (Array.isArray(catData?.products)) {
            setLiveProducts(catData.products);
          }
          if (mediaData && typeof mediaData === "object") {
            setLiveMediaMap(mediaData);
          }
        })
        .catch(() => {});
    };
    loadSources();
    const unsub = subscribeSyncEvent(["product-media", "catalog", "coding"], loadSources);
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const registeredByCode = useMemo(() => {
    const map = new Map<string, (typeof registeredProducts)[number]>();
    for (const r of registeredProducts) {
      if (r.productCode) {
        map.set(r.productCode.trim().toUpperCase(), r);
      }
    }
    return map;
  }, [registeredProducts]);

  const productByCode = useMemo(() => {
    const map = new Map<string, { slug: string; categoryId: string; code: string; nameEn: string; nameFa?: string; image: string }>();
    for (const p of liveProducts) {
      const override = p.slug ? liveMediaMap[p.slug] : undefined;
      const imgUrl = override?.cardImageUrl || override?.heroImageUrl || p.cardImage || "";
      if (!p.slug || !p.categoryId) continue;
      const entry = {
        slug: p.slug,
        categoryId: p.categoryId,
        code: (p.code || "").toUpperCase(),
        nameEn: p.name?.en || p.slug,
        nameFa: p.name?.fa,
        image: imgUrl,
      };
      if (p.code) map.set(p.code.toUpperCase(), entry);
      if (p.espCoding?.baseCode) map.set(p.espCoding.baseCode.toUpperCase(), entry);
    }
    return map;
  }, [liveProducts, liveMediaMap]);

  const productImageByCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const [k, v] of productByCode.entries()) {
      if (v.image) map.set(k, v.image);
    }
    return map;
  }, [productByCode]);

  // Pre-compute MTO lookup by Full_Product_Code
  const mtoByFullCode = useMemo(() => {
    const map = new Map<string, MtoDimensionParamRow[]>();
    for (const m of dataset.mtoDimensions) {
      const k = (m.fullProductCode || "").trim().toUpperCase();
      if (!k) continue;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(m);
    }
    return map;
  }, [dataset.mtoDimensions]);

  const decodeProductToken = (token: string): DecodedProductResult | null => {
    const raw = token.trim();
    const upper = raw.toUpperCase();
    if (!raw) return null;

    // 0. Priority #1: Live canonical registered coding registry (esp_coding_products.json)
    //    Ensures codes like E010810 (Chimney Tray) or E010801 (Drip Angle Trough Distributor)
    //    never fall back to stale legacy Excel workbook definitions.
    const regHit = registeredByCode.get(upper);
    if (regHit) {
      const attrs = regHit.attributes || {};
      const prodCode = attrs.Production_Code || upper.slice(1, 3) || "00";
      const ipCode = attrs.Internal_Product_Code || upper.slice(3, 5) || "00";
      const ptCode = attrs.Product_Type_Code || upper.slice(5, 7) || "00";
      const shCode = attrs.Shape_Code || (upper.length >= 9 ? upper.slice(7, 9) : "00");
      const tyCode = attrs.Type_Code || "00";
      const lfCode = attrs.Lift_Size_Code || "00";
      const thCode = attrs.Thk_Code || "00";
      const row: ProductTreeRow = {
        espCode: attrs.ESP_Code || "E",
        productionCode: prodCode,
        internalProductCode: ipCode,
        productTypeCode: ptCode,
        shapeCode: shCode,
        typeCode: tyCode,
        liftSizeCode: lfCode,
        thkCode: thCode,
        productionCategory: regHit.productionCategory || "",
        internalProduct: regHit.internalProduct || "",
        productType: regHit.productType || regHit.nameEn || "",
        shape: regHit.shape || "",
        type: regHit.type || "",
        liftHoleSize: regHit.liftHoleSize || "",
        thk: regHit.thk || "",
        fullProductCode: regHit.productCode || upper,
      } as ProductTreeRow;
      return {
        rawToken: raw,
        formatLabel:
          upper.length === 9
            ? "Canonical 9-Char Coding Registry (E-PP-II-TT-SS)"
            : "Canonical 7-Char Coding Registry (E-PP-II-TT)",
        row,
        consolidatedFullCode: `${row.espCode}-${prodCode.padStart(2, "0")}-${ipCode.padStart(2, "0")}-${ptCode.padStart(2, "0")}${shCode && shCode !== "00" ? `-${shCode.padStart(2, "0")}` : ""}`,
        compactBase62: regHit.productCode || upper,
        mtoDim: null,
        decodedSlotNums: [nInt(prodCode), nInt(ipCode), nInt(ptCode), nInt(shCode), nInt(tyCode), nInt(lfCode), nInt(thCode)],
      };
    }

    // 0.5. Priority #2: Live published product catalog (catalog/products.json)
    const liveMatch = liveProducts.find(
      (p) =>
        (p.code || "").toUpperCase() === upper ||
        (p.espCoding?.code || "").toUpperCase() === upper ||
        (p.espCoding?.baseCode || "").toUpperCase() === upper
    );
    if (liveMatch?.espCoding) {
      const ec = liveMatch.espCoding;
      const prodCode = ec.productionCode || upper.slice(1, 3) || "00";
      const ipCode = ec.internalProductCode || upper.slice(3, 5) || "00";
      const ptCode = ec.productTypeCode || upper.slice(5, 7) || "00";
      const shCode = upper.length >= 9 ? upper.slice(7, 9) : "00";
      const row: ProductTreeRow = {
        espCode: ec.espCode || "E",
        productionCode: prodCode,
        internalProductCode: ipCode,
        productTypeCode: ptCode,
        shapeCode: shCode,
        typeCode: "00",
        liftSizeCode: "00",
        thkCode: "00",
        productionCategory: ec.productionCategory || liveMatch.categoryId || "",
        internalProduct: ec.internalProduct || "",
        productType: ec.productType || liveMatch.name?.en || "",
        shape: "",
        type: "",
        liftHoleSize: "",
        thk: "",
        fullProductCode: ec.code || ec.baseCode || upper,
      } as ProductTreeRow;
      return {
        rawToken: raw,
        formatLabel: "Live Product Catalog Code",
        row,
        consolidatedFullCode: `${row.espCode}-${prodCode.padStart(2, "0")}-${ipCode.padStart(2, "0")}-${ptCode.padStart(2, "0")}${shCode && shCode !== "00" ? `-${shCode.padStart(2, "0")}` : ""}`,
        compactBase62: ec.code || ec.baseCode || upper,
        mtoDim: null,
        decodedSlotNums: [nInt(prodCode), nInt(ipCode), nInt(ptCode), nInt(shCode), 0, 0, 0],
      };
    }

    if (dataset.products.length === 0) return null;

    // 1. Uniform 8-char Base-62 Product Code: E + 7 Base-62 chars (preserve case!)
    if (/^[Ee][0-9A-Za-z]{7}$/.test(raw)) {
      const nums = Array.from(raw.slice(1)).map(fromBase62Char);
      if (nums.some((n) => n < 0)) return null;
      const [pN, ipN, ptN, shN, tyN, lfN, thN] = nums;

      // Match against consolidated Vessel Body rules or direct 7 numeric segments
      let matched: ProductTreeRow | undefined;
      let matchedMto: MtoDimensionParamRow | null = null;

      for (const r of dataset.products) {
        const isV = isVesselBodyCategory(r.productionCategory);
        if (isV) {
          const cons = resolveVesselMtoConsolidation({
            productionCategory: r.productionCategory,
            internalProduct: r.internalProduct,
            productType: r.productType,
            shape: r.shape,
            type: r.type,
            liftHoleSize: r.liftHoleSize,
            thk: r.thk,
            codes: {
              prodCode: r.productionCode,
              ipCode: r.internalProductCode,
              ptCode: r.productTypeCode,
              shapeCode: r.shapeCode,
              typeCode: r.typeCode,
              liftCode: r.liftSizeCode,
              thkCode: r.thkCode,
            },
          });
          if (cons.consolidatedCompactCode === `E${raw.slice(1)}`) {
            matched = r;
            break;
          }
        } else if (
          nInt(r.productionCode) === pN &&
          nInt(r.internalProductCode) === ipN &&
          nInt(r.productTypeCode) === ptN &&
          nInt(r.shapeCode) === shN &&
          nInt(r.typeCode) === tyN &&
          nInt(r.liftSizeCode) === lfN
        ) {
          const rThk = r.thk === "MTO_Parameter" ? 0 : nInt(r.thkCode);
          if (rThk === thN) {
            matched = r;
            break;
          }
          if (r.thk === "MTO_Parameter" && thN > 0) {
            const list = mtoByFullCode.get((r.fullProductCode || "").toUpperCase()) || [];
            const foundDim =
              list.find((d) => nInt(d.originalThkCode) === thN) || list[thN - 1] || null;
            if (foundDim) {
              matched = r;
              matchedMto = foundDim;
              break;
            }
          }
        }
      }

      if (matched) {
        const cons = resolveVesselMtoConsolidation({
          productionCategory: matched.productionCategory,
          internalProduct: matched.internalProduct,
          productType: matched.productType,
          shape: matched.shape,
          type: matched.type,
          liftHoleSize: matched.liftHoleSize,
          thk: matched.thk,
          codes: {
            prodCode: matched.productionCode,
            ipCode: matched.internalProductCode,
            ptCode: matched.productTypeCode,
            shapeCode: matched.shapeCode,
            typeCode: matched.typeCode,
            liftCode: matched.liftSizeCode,
            thkCode: matched.thkCode,
          },
        });
        return {
          rawToken: raw,
          formatLabel: "Uniform 8-Char Base-62",
          row: matched,
          consolidatedFullCode: cons.consolidatedFullCode,
          compactBase62: raw,
          mtoDim: matchedMto,
          decodedSlotNums: nums,
        };
      }
    }

    // 1.5. 7-char Product Base Code: E + PP + II + TT (e.g., E010101, E050101, E100101)
    if (/^[Ee]\d{6}$/.test(raw)) {
      const pN = parseInt(raw.slice(1, 3), 10);
      const ipN = parseInt(raw.slice(3, 5), 10);
      const ptN = parseInt(raw.slice(5, 7), 10);
      const matched = dataset.products.find(
        (r) =>
          nInt(r.productionCode) === pN &&
          nInt(r.internalProductCode) === ipN &&
          nInt(r.productTypeCode) === ptN
      );
      if (matched) {
        const cons = resolveVesselMtoConsolidation({
          productionCategory: matched.productionCategory,
          internalProduct: matched.internalProduct,
          productType: matched.productType,
          shape: matched.shape,
          type: matched.type,
          liftHoleSize: matched.liftHoleSize,
          thk: matched.thk,
          codes: {
            prodCode: matched.productionCode,
            ipCode: matched.internalProductCode,
            ptCode: matched.productTypeCode,
            shapeCode: matched.shapeCode,
            typeCode: matched.typeCode,
            liftCode: matched.liftSizeCode,
            thkCode: matched.thkCode,
          },
        });
        return {
          rawToken: raw,
          formatLabel: "7-Char Base Product Code (E-PP-II-TT)",
          row: matched,
          consolidatedFullCode: `${matched.espCode || "E"}-${String(pN).padStart(2, "0")}-${String(ipN).padStart(2, "0")}-${String(ptN).padStart(2, "0")}`,
          compactBase62: cons.consolidatedCompactCode || raw.toUpperCase(),
          mtoDim: null,
          decodedSlotNums: [pN, ipN, ptN, nInt(matched.shapeCode), nInt(matched.typeCode), nInt(matched.liftSizeCode), nInt(matched.thkCode)],
        };
      }
    }

    // 1.6. 9-char Base Product Code: E + PP + II + TT + SS (e.g., E01042108 Plastic Pall Ring)
    if (/^[Ee]\d{8}$/.test(raw)) {
      const pN = parseInt(raw.slice(1, 3), 10);
      const ipN = parseInt(raw.slice(3, 5), 10);
      const ptN = parseInt(raw.slice(5, 7), 10);
      const shN = parseInt(raw.slice(7, 9), 10);
      const matched = dataset.products.find(
        (r) =>
          nInt(r.productionCode) === pN &&
          nInt(r.internalProductCode) === ipN &&
          nInt(r.productTypeCode) === ptN &&
          nInt(r.shapeCode) === shN
      );
      if (matched) {
        const cons = resolveVesselMtoConsolidation({
          productionCategory: matched.productionCategory,
          internalProduct: matched.internalProduct,
          productType: matched.productType,
          shape: matched.shape,
          type: matched.type,
          liftHoleSize: matched.liftHoleSize,
          thk: matched.thk,
          codes: {
            prodCode: matched.productionCode,
            ipCode: matched.internalProductCode,
            ptCode: matched.productTypeCode,
            shapeCode: matched.shapeCode,
            typeCode: matched.typeCode,
            liftCode: matched.liftSizeCode,
            thkCode: matched.thkCode,
          },
        });
        return {
          rawToken: raw,
          formatLabel: "9-Char Base Product Code (E-PP-II-TT-SS)",
          row: matched,
          consolidatedFullCode: `${matched.espCode || "E"}${String(pN).padStart(2, "0")}${String(ipN).padStart(2, "0")}${String(ptN).padStart(2, "0")}${String(shN).padStart(2, "0")}`,
          compactBase62: cons.consolidatedCompactCode || raw.toUpperCase(),
          mtoDim: null,
          decodedSlotNums: [pN, ipN, ptN, shN, nInt(matched.typeCode), nInt(matched.liftSizeCode), nInt(matched.thkCode)],
        };
      }
    }

    // 2. Legacy 22-char hyphenated (E-PP-II-TT-SS-YY-LL-XX) or 15-char stripped (E01010101010100)
    const upperCompact = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (/^E\d{14}$/.test(upperCompact)) {
      const matched = dataset.products.find(
        (r) => (r.fullProductCode || "").toUpperCase().replace(/[^A-Z0-9]/g, "") === upperCompact
      );
      if (matched) {
        const cons = resolveVesselMtoConsolidation({
          productionCategory: matched.productionCategory,
          internalProduct: matched.internalProduct,
          productType: matched.productType,
          shape: matched.shape,
          type: matched.type,
          liftHoleSize: matched.liftHoleSize,
          thk: matched.thk,
          codes: {
            prodCode: matched.productionCode,
            ipCode: matched.internalProductCode,
            ptCode: matched.productTypeCode,
            shapeCode: matched.shapeCode,
            typeCode: matched.typeCode,
            liftCode: matched.liftSizeCode,
            thkCode: matched.thkCode,
          },
        });
        return {
          rawToken: raw,
          formatLabel: "Full 22-Char ERP Code",
          row: matched,
          consolidatedFullCode: cons.consolidatedFullCode,
          compactBase62: cons.consolidatedCompactCode,
          mtoDim: null,
          decodedSlotNums: [
            nInt(matched.productionCode),
            nInt(matched.internalProductCode),
            nInt(matched.productTypeCode),
            nInt(matched.shapeCode),
            nInt(matched.typeCode),
            nInt(matched.liftSizeCode),
            nInt(matched.thkCode),
          ],
        };
      }
    }

    return null;
  };

  const decodeFormToken = (token: string): DecodedFormResult | null => {
    const raw = token.trim();
    if (!raw || dataset.forms.length === 0) return null;

    // 1. Compact Base-62 Form: R + 4 base chars + 4 packed dim chars (9 chars) or R + 4 base chars (5 chars)
    if (/^[Rr][0-9A-Za-z]{4}([0-9A-Za-z]{4})?$/.test(raw)) {
      const gf = fromBase62Char(raw[1]);
      const cf = fromBase62Char(raw[2]);
      const sf = fromBase62Char(raw[3]);
      const vChar = raw[4];
      const matched =
        dataset.forms.find(
          (f) =>
            nInt(f.generalFormId) === gf &&
            nInt(f.categoryFormId) === cf &&
            nInt(f.subFormId) === sf &&
            toBase62OneChar((f.subFormIdOtherTbl || "0").slice(-1)) === vChar
        ) ||
        dataset.forms.find(
          (f) =>
            nInt(f.generalFormId) === gf &&
            nInt(f.categoryFormId) === cf &&
            nInt(f.subFormId) === sf
        );

      if (matched) {
        const dimsPart = raw.length === 9 ? raw.slice(5) : "";
        const unpacked = dimsPart ? unpackDimsFromBase62(dimsPart) : null;
        return {
          rawToken: raw,
          formatLabel: dimsPart ? "Compact 9-Char Form Base-62" : "Compact 5-Char Base Form",
          row: matched,
          compactBase62: raw,
          unpackedDims: unpacked
            ? {
                ...unpacked,
                flatEstimateText:
                  matched.generalForm === "Flat Form"
                    ? `Thk ≈ ${(unpacked.u1 * 0.5).toFixed(1)} mm • W ≈ ${unpacked.u2 * 20} mm • L ≈ ${unpacked.u3 * 50} mm`
                    : `Units (${unpacked.u1}, ${unpacked.u2}, ${unpacked.u3})`,
              }
            : null,
        };
      }
    }

    // 2. Legacy Form code (R01-01-01-000...)
    const upperClean = raw.toUpperCase().replace(/[^A-Z0-9-]/g, "");
    const digitsOnly = upperClean.replace(/^R/, "").replace(/-/g, "");
    if (digitsOnly.length >= 9) {
      const gf = parseInt(digitsOnly.slice(0, 2), 10);
      const cf = parseInt(digitsOnly.slice(2, 4), 10);
      const sf = parseInt(digitsOnly.slice(4, 6), 10);
      const varTail = digitsOnly.slice(6, 9);
      const matched =
        dataset.forms.find(
          (f) =>
            nInt(f.generalFormId) === gf &&
            nInt(f.categoryFormId) === cf &&
            nInt(f.subFormId) === sf &&
            (f.subFormIdOtherTbl || "000").padStart(3, "0") === varTail
        ) ||
        dataset.forms.find(
          (f) =>
            nInt(f.generalFormId) === gf &&
            nInt(f.categoryFormId) === cf &&
            nInt(f.subFormId) === sf
        );

      if (matched) {
        return {
          rawToken: raw,
          formatLabel: "Legacy Form Code",
          row: matched,
          compactBase62: `R${toBase62OneChar(gf)}${toBase62OneChar(cf)}${toBase62OneChar(sf)}${toBase62OneChar((matched.subFormIdOtherTbl || "0").slice(-1))}`,
          unpackedDims: null,
        };
      }
    }

    return null;
  };

  const decodeMaterialToken = (token: string): DecodedMaterialResult | null => {
    const raw = token.trim();
    if (!raw || dataset.materials.length === 0) return null;

    // 1. Compact 7-char Base-62 Material: M + 6 chars
    if (/^[Mm][0-9A-Za-z]{6}$/.test(raw)) {
      const [bm, sm, gm, sp, gr, cl] = Array.from(raw.slice(1)).map(fromBase62Char);
      const matched = dataset.materials.find(
        (m) =>
          nInt(m.basicMaterialCode) === bm &&
          nInt(m.subMaterialCode) === sm &&
          nInt(m.groupMatCode1) === gm &&
          nInt(m.specCode) === sp &&
          nInt(m.gradeCode) === gr &&
          nInt(m.classCode) === cl
      );
      if (matched) {
        return {
          rawToken: raw,
          formatLabel: "Compact 7-Char Material Base-62",
          row: matched,
          compactBase62: raw,
        };
      }
    }

    // 2. Legacy Material Code (1-01-01-01-01-00 or MAT_ID)
    const upperClean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const matched = dataset.materials.find(
      (m) =>
        (m.fullMaterialCode || "").toUpperCase().replace(/[^A-Z0-9]/g, "") === upperClean ||
        (m.matId || "").toUpperCase() === raw.toUpperCase()
    );
    if (matched) {
      const compact = `M${toBase62OneChar(matched.basicMaterialCode)}${toBase62OneChar(matched.subMaterialCode)}${toBase62OneChar(matched.groupMatCode1)}${toBase62OneChar(matched.specCode)}${toBase62OneChar(matched.gradeCode)}${toBase62OneChar(matched.classCode)}`;
      return {
        rawToken: raw,
        formatLabel: "Legacy Material / MAT_ID",
        row: matched,
        compactBase62: compact,
      };
    }

    return null;
  };

  const decodedResults = useMemo(() => {
    const trimmed = codeInput.trim();
    if (!trimmed) {
      return { products: [], forms: [], materials: [], hasAny: false };
    }

    // Split composite inputs separated by /, +, whitespace, or comma
    const tokens = trimmed.split(/[\s/,+]+/).filter(Boolean);
    const products: DecodedProductResult[] = [];
    const forms: DecodedFormResult[] = [];
    const materials: DecodedMaterialResult[] = [];

    for (const tok of tokens) {
      if (domainTab === "all" || domainTab === "product") {
        const p = decodeProductToken(tok);
        if (p) products.push(p);
      }
      if (domainTab === "all" || domainTab === "form") {
        const f = decodeFormToken(tok);
        if (f) forms.push(f);
      }
      if (domainTab === "all" || domainTab === "material") {
        const m = decodeMaterialToken(tok);
        if (m) materials.push(m);
      }
    }

    return {
      products,
      forms,
      materials,
      hasAny: products.length > 0 || forms.length > 0 || materials.length > 0,
    };
  }, [codeInput, domainTab, dataset, mtoByFullCode, registeredByCode, liveProducts]);

  const sampleCodes = [
    { label: "Sieve Tray (E)", code: "E1111110" },
    { label: "Saddle Support (E)", code: "E8641100" },
    { label: "Cylinderical Shell (E)", code: "E8111100" },
    { label: "SA-516 Gr.70 (M)", code: "M111520" },
    { label: "Composite (E/R/M)", code: "E1111110 / R11101100 / M111520" },
  ];

  const copyText = (val: string) => {
    navigator.clipboard.writeText(val);
    toast.success(isRtl ? "کپی شد" : "Copied");
  };

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="flex flex-col gap-3 w-full max-w-7xl mx-auto animate-in fade-in duration-150">
      {/* Header + Unified Global Tabs (aligned 1:1 with Unified Engineering Coding Workbench width) */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
          <div>
            <h1 className="text-lg sm:text-xl font-black text-foreground flex items-center gap-2">
              <ScanSearch className="size-5 text-primary" />
              <span>
                {isRtl ? "دیکدینگ و رمزگشایی هوشمند کدها" : "Universal ESP Code Decoder"}
              </span>
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isRtl
                ? "رمزگشایی فوری کدهای ۸ کاراکتری Base-62، کدهای کامل ۲۲ کاراکتری، فرم، متریال و کدهای ترکیبی"
                : "Instant reverse decoding for 8-char Base-62, full 22-char ERP, Form, Material & composite codes"}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <CodingGuideDialog defaultTab="product" triggerClassName="h-8 text-xs" />
            {codeInput && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCodeInput("")}
                className="h-8 rounded-xl gap-1.5 text-xs"
              >
                <RotateCcw className="size-3.5" />
                <span>{isRtl ? "پاک کردن" : "Clear"}</span>
              </Button>
            )}
          </div>
        </div>

        <Tabs
          value={domainTab}
          onValueChange={(v) => setDomainTab(v as DecodeDomainTab)}
        >
          <TabsList>
            <TabsTrigger value="all">
              <Sparkles />
              <span>{isRtl ? "خودکار / ترکیبی" : "Auto / Composite"}</span>
            </TabsTrigger>
            <TabsTrigger value="product">
              <Binary />
              <span>{isRtl ? "کد محصول (E)" : "Product (E)"}</span>
            </TabsTrigger>
            <TabsTrigger value="form">
              <Shapes />
              <span>{isRtl ? "کد فرم (R)" : "Form & MTO (R)"}</span>
            </TabsTrigger>
            <TabsTrigger value="material">
              <Atom />
              <span>{isRtl ? "کد متریال (M)" : "Material (M)"}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Input Search Card */}
      <Card className="p-4 sm:p-5 rounded-2xl border-border/60 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="size-4 text-muted-foreground absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              dir="ltr"
              placeholder={
                isRtl
                  ? "کد را وارد یا الصاق کنید (مثلاً E1111110 یا E-08-06-04-01-01-00-00 یا M111520 یا ترکیبی با / )..."
                  : "Paste code(s) here (e.g. E1111110, E-08-06-04-01-01-00-00, M111520, or E.../R.../M...)..."
              }
              className="h-11 ps-10 font-mono text-xs sm:text-sm tracking-wide rounded-xl"
            />
          </div>
          {loading && (
            <Badge variant="outline" className="h-11 px-4 font-medium shrink-0">
              {isRtl ? "در حال بارگذاری کاتالوگ..." : "Loading catalog..."}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-muted-foreground me-1">
            {isRtl ? "نمونه‌های سریع:" : "Quick samples:"}
          </span>
          {sampleCodes.map((s) => (
            <Button
              key={s.code}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCodeInput(s.code)}
              className="h-6.5 px-2.5 rounded-lg text-[10.5px] font-mono gap-1.5 cursor-pointer"
              dir="ltr"
            >
              <span className="text-muted-foreground font-sans">{s.label}:</span>
              <span className="font-bold text-primary">{s.code}</span>
            </Button>
          ))}
        </div>
      </Card>

      {/* Decoded Results */}
      {!codeInput.trim() ? (
        <Card className="p-8 rounded-2xl border-dashed border-border/70 bg-muted/10 flex flex-col items-center justify-center text-center gap-2">
          <ScanSearch className="size-9 text-muted-foreground/40" />
          <p className="text-sm font-semibold text-foreground">
            {isRtl ? "در انتظار ورود کد برای رمزگشایی" : "Enter any ESP code above to decode"}
          </p>
          <p className="text-xs text-muted-foreground max-w-lg">
            {isRtl
              ? "حروف کوچک و بزرگ در Base-62 حساس هستند؛ کد دقیق ۸ کاراکتری محصول، کد فرم R یا متریال M یا فرمت ۲۲ کاراکتری قدیمی را وارد کنید."
              : "Base-62 decoding is case-sensitive (0–9, A–Z, a–z). Supports 8-char Base-62 Product codes, Vessel/Support consolidated codes, Form dimensions, Material specs, and legacy ERP codes."}
          </p>
        </Card>
      ) : !decodedResults.hasAny ? (
        <Card className="p-8 rounded-2xl border-amber-500/30 bg-amber-500/5 flex flex-col items-center justify-center text-center gap-2">
          <Layers className="size-8 text-amber-500/70" />
          <p className="text-sm font-bold text-foreground">
            {isRtl ? "کد وارد شده در کاتالوگ استاندارد یافت نشد" : "No matching catalog entry found"}
          </p>
          <p className="text-xs text-muted-foreground">
            {isRtl
              ? "حساسیت حروف بزرگ و کوچک Base-62 یا تب دامنه انتخابی را بررسی کنید."
              : "Check case-sensitivity of Base-62 characters or switch back to Auto/Composite tab."}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {decodedResults.products.map((res, idx) => {
            const baseKey = `${res.row.espCode || "E"}${String(nInt(res.row.productionCode)).padStart(2, "0")}${String(nInt(res.row.internalProductCode)).padStart(2, "0")}${String(nInt(res.row.productTypeCode)).padStart(2, "0")}`.toUpperCase();
            const baseKey9 = `${baseKey}${String(nInt(res.row.shapeCode)).padStart(2, "0")}`.toUpperCase();
            const matchedProduct =
              productByCode.get(res.rawToken.toUpperCase()) ||
              productByCode.get(baseKey9) ||
              productByCode.get(baseKey) ||
              (nInt(res.row.productionCode) === 8 ? productByCode.get("E080000") : undefined) ||
              null;
            const displayImg =
              matchedProduct?.image ||
              productImageByCode.get(res.rawToken.toUpperCase()) ||
              productImageByCode.get(baseKey9) ||
              productImageByCode.get(baseKey) ||
              res.row.pic ||
              "";
            return (
              <Card key={`p-${idx}`} className="lg:col-span-2 p-4 rounded-2xl border-border/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 pb-2.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                    <span className="text-xs font-bold text-foreground">
                      {isRtl ? "محصول شناسایی‌شده (Product)" : "Decoded Product"}
                    </span>
                    {matchedProduct && (
                      <Button asChild variant="outline" size="sm" className="h-6 gap-1 rounded-md px-2 text-[11px]">
                        <Link href={`/esp-bank/product/${matchedProduct.categoryId}/${matchedProduct.slug}`}>
                          <span>{isRtl && matchedProduct.nameFa ? matchedProduct.nameFa : matchedProduct.nameEn}</span>
                          <ArrowSquareOut className="size-3" />
                        </Link>
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5" dir="ltr">
                    <Badge variant="outline" className="font-mono text-[10px]">{res.formatLabel}</Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copyText(res.compactBase62)}
                      className="h-6 px-2 font-mono text-xs text-primary gap-1"
                    >
                      <span>{res.compactBase62}</span>
                      <Copy className="size-3" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row items-stretch gap-4">
                  <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                      { k: "Production Category", v: res.row.productionCategory },
                      { k: "Internal Product", v: res.row.internalProduct },
                      { k: "Product Type", v: res.row.productType },
                      { k: res.row.p1 && res.row.p1 !== "--" ? res.row.p1 : "Shape", v: res.row.shape },
                      { k: res.row.p2 && res.row.p2 !== "--" ? res.row.p2 : "Type", v: res.row.type },
                      { k: res.row.p3 && res.row.p3 !== "--" ? res.row.p3 : "Lift / Hole", v: res.row.liftHoleSize },
                      {
                        k: res.row.p4 && res.row.p4 !== "--" ? res.row.p4 : "Tech Spec / MTO",
                        v: res.mtoDim ? `${res.mtoDim.allowedValue} (${res.mtoDim.parameterName})` : res.row.thk,
                      },
                      { k: "Legacy ERP Code", v: res.consolidatedFullCode },
                    ].map((item) => (
                      <div key={item.k} className="p-2 rounded-xl bg-muted/25 border border-border/40 flex flex-col gap-0.5">
                        <span className="text-[10px] text-muted-foreground">{item.k}</span>
                        <span className="font-semibold text-foreground font-mono text-[11.5px] truncate" dir="ltr">
                          {item.v || "--"}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="w-full md:w-72 shrink-0 rounded-xl border border-border/60 bg-white dark:bg-zinc-900 p-3 flex items-center justify-center min-h-[180px] overflow-hidden">
                    {displayImg ? (
                      <img
                        src={displayImg}
                        alt={res.row.productType || res.row.internalProduct}
                        className="max-h-56 w-full object-contain rounded"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-[11px] text-muted-foreground">
                        <ImageIcon className="size-6 opacity-50" />
                        <span>{isRtl ? "تصویر محصول ثبت نشده" : "No preview image attached"}</span>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          {decodedResults.forms.map((res, idx) => (
            <Card key={`f-${idx}`} className="p-4 rounded-2xl border-border/60 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-2.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                  <span className="text-xs font-bold text-foreground">
                    {isRtl ? "فرم شناسایی‌شده (Form & MTO)" : "Decoded Form & Dimensions"}
                  </span>
                </div>
                <Badge variant="outline" className="font-mono text-[10px]" dir="ltr">
                  {res.formatLabel}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { k: "General Form", v: res.row.generalForm },
                  { k: "Category Form", v: res.row.categoryForm },
                  { k: "Sub Form", v: res.row.subForm },
                  { k: "MTO Doc / Format", v: `${res.row.mtoDoc || "--"} • ${res.row.mtoFormat || "--"}` },
                ].map((item) => (
                  <div key={item.k} className="p-2 rounded-xl bg-muted/25 border border-border/40 flex flex-col gap-0.5">
                    <span className="text-[10px] text-muted-foreground">{item.k}</span>
                    <span className="font-semibold text-foreground font-mono text-[11.5px] truncate" dir="ltr">
                      {item.v}
                    </span>
                  </div>
                ))}
              </div>

              {res.unpackedDims && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono text-emerald-700 dark:text-emerald-300" dir="ltr">
                  {res.unpackedDims.flatEstimateText}
                </div>
              )}
            </Card>
          ))}

          {decodedResults.materials.map((res, idx) => (
            <Card key={`m-${idx}`} className="p-4 rounded-2xl border-border/60 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-2.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                  <span className="text-xs font-bold text-foreground">
                    {isRtl ? "متریال شناسایی‌شده (Material)" : "Decoded Material"}
                  </span>
                </div>
                <Badge variant="outline" className="font-mono text-[10px]" dir="ltr">
                  {res.formatLabel}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { k: "Basic / Sub Material", v: `${res.row.basicMaterial} • ${res.row.subMaterial}` },
                  { k: "Material Group", v: res.row.groupMat1 || res.row.groupMat },
                  { k: "SPEC / GRADE", v: `${res.row.spec} • ${res.row.grade}` },
                  { k: "UNS / MAT_ID", v: `${res.row.uns || "--"} • ${res.row.matId}` },
                  { k: "Density (g/cm³)", v: res.row.density },
                  { k: "Yield / Tensile (MPa)", v: `${res.row.yieldMpa || "--"} / ${res.row.tensileMpa || "--"}` },
                ].map((item) => (
                  <div key={item.k} className="p-2 rounded-xl bg-muted/25 border border-border/40 flex flex-col gap-0.5">
                    <span className="text-[10px] text-muted-foreground">{item.k}</span>
                    <span className="font-semibold text-foreground font-mono text-[11.5px] truncate" dir="ltr">
                      {item.v || "--"}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
