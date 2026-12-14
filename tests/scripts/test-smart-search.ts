// esp-app/tests/scripts/test-smart-search.ts
import assert from "node:assert/strict";
import { normalizeSearchText, normalizeCompact } from "../../src/core/search/search-normalizer";
import { detectKeyboardLayoutMistake, mapEnToFa, mapFaToEn } from "../../src/core/search/keyboard-layout";
import { fuzzyTokenMatch, fuzzyTextMatch } from "../../src/core/search/fuzzy-matcher";
import { getTransliterationVariants } from "../../src/core/search/transliteration";
import { getSynonymsForQuery } from "../../src/core/search/synonym-dictionary";
import { parseSearchOperators } from "../../src/core/search/search-operators";
import { scoreTextMatch } from "../../src/core/search/search-ranking";
import { splitHighlightSegments } from "../../src/core/search/search-highlighter";
import { smartFilter, smartMatchesStrings } from "../../src/core/search/search-engine";

// 1. Normalization (Persian/Arabic Yeh/Kaf/Alef/Heh, digits, ZWNJ, diacritics)
assert.equal(normalizeSearchText("يوسف كرمي آذر ة ١٢۳"), "یوسف کرمی اذر ه 123");
assert.equal(normalizeCompact("پترو‌شیمی"), "پتروشیمی");

// 2. Bidirectional Keyboard Layout Correction
assert.equal(mapEnToFa("slv"), "سمر");
const kb1 = detectKeyboardLayoutMistake("sghl");
assert.equal(kb1.converted, "سلام");
assert.equal(kb1.direction, "en-to-fa");
assert.ok(kb1.confidence >= 0.55);

const kb2 = detectKeyboardLayoutMistake("l,j,v");
assert.equal(kb2.converted, "موتور");
assert.equal(kb2.direction, "en-to-fa");
assert.ok(kb2.confidence >= 0.55);

const kb2b = detectKeyboardLayoutMistake("l,pv");
assert.equal(kb2b.converted, "موحر");
assert.ok(kb2b.confidence >= 0.55);

const kb3 = detectKeyboardLayoutMistake(";hvg");
assert.equal(kb3.converted, "کارل");
assert.equal(kb3.direction, "en-to-fa");
assert.ok(kb3.confidence >= 0.55);

const kb4 = detectKeyboardLayoutMistake("حعپح");
assert.equal(kb4.converted, "pump");
assert.equal(kb4.direction, "fa-to-en");
assert.ok(kb4.confidence >= 0.55);

const kbTech = detectKeyboardLayoutMistake("pump");
assert.ok(kbTech.confidence < 0.3, "Valid English technical word must have low false-correction confidence");

// 3. Technical Synonyms & Transliteration
const pumpSyns = getSynonymsForQuery("پمپ");
assert.ok(pumpSyns.includes("pump"));
const vesselSyns = getSynonymsForQuery("vessel");
assert.ok(vesselSyns.includes("مخزن"));

const trans = getTransliterationVariants("makhzan");
assert.ok(trans.includes("مخزن"));

// 4. Fuzzy Matching
assert.equal(fuzzyTokenMatch("pumpp", "pump").matched, true);
assert.equal(fuzzyTextMatch("presure vesel", "Pressure Vessel").matched, true);

// 5. Advanced Operators
const ops = parseSearchOperators('status:approved department:engineering "pressure vessel" -draft');
assert.equal(ops.hasOperators, true);
assert.deepEqual(ops.fields.status, ["approved"]);
assert.deepEqual(ops.fields.department, ["engineering"]);
assert.deepEqual(ops.exactPhrases, ["pressure vessel"]);
assert.deepEqual(ops.excludedTerms, ["draft"]);

// 6. Ranking Order (Exact > NormalizedExact > StartsWith > Partial > Synonym > Fuzzy)
const sExact = scoreTextMatch("Pump", "Pump").score;
const sStarts = scoreTextMatch("Pump", "Pump Station").score;
const sSyn = scoreTextMatch("پمپ", "Centrifugal Pump").score;
const sFuzzy = scoreTextMatch("Pumpp", "Centrifugal Pump").score;
assert.ok(sExact > sStarts && sStarts > sSyn && sSyn > sFuzzy);

// 7. Highlighting
const segs = splitHighlightSegments("طراحی مخزن تحت فشار ASME", "مخزن");
assert.ok(segs.some((s) => s.highlighted && s.text === "مخزن"));

// 8. Large Dataset Performance (5,000 records)
const dataset = Array.from({ length: 5000 }, (_, i) => ({
  id: `EQ-${1000 + i}`,
  title: i === 4200 ? "Centrifugal Pump P-101" : `Heat Exchanger Unit ${i}`,
  status: i % 2 === 0 ? "approved" : "draft",
}));

const t0 = performance.now();
const filtered = smartFilter(dataset, "P-101", {
  fields: [
    { name: "id", isIdentifier: true, accessor: (d) => d.id },
    { name: "title", weight: 2, accessor: (d) => d.title },
    { name: "status", accessor: (d) => d.status },
  ],
  enableFuzzy: false,
});
const elapsedMs = performance.now() - t0;
assert.equal(filtered.length, 1);
assert.equal(filtered[0].item.id, "EQ-5200");
assert.equal(smartMatchesStrings("l,j,v", ["موتور اصلی"]), true);
assert.ok(elapsedMs < 350, `Expected <350ms for 5,000 items, got ${elapsedMs.toFixed(2)}ms`);

console.log(
  JSON.stringify({
    status: "ALL_SEARCH_TESTS_PASSED",
    kbTests: { sghl: kb1.converted, "l,pv": kb2.converted, ";hvg": kb3.converted, "حعلح": kb4.converted },
    perf5000Ms: Number(elapsedMs.toFixed(2)),
  })
);
