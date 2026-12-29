/**
 * Idempotent postinstall patcher for MLightCAD packages (`@mlightcad/data-model`
 * and `@mlightcad/three-renderer`).
 *
 * Fixes applied:
 * 1. `@mlightcad/data-model/lib/acis/AcDbAcisSatWireframe.js`
 *    - Strips SAT version/product/tolerance header from record 0 before indexing
 *      so `$0`, `$1`, ... pointers match AutoCAD/ODA ACIS 21200 streams.
 *    - Resolves real B-rep `edge` -> `vertex` / `tvertex-vertex` -> `point`
 *      topology using tail-indexed `$` pointers (works for both `-1` and `$-1`
 *      entity ids), replacing the broken `origin -> origin + dir` stub lines
 *      that rendered REGION geometry (e.g. logo `u` and wedge-wire profiles) as
 *      tiny dots.
 *    - Samples `ellipse-curve` edges along their exact `[tStart, tEnd]` bounds
 *      at high resolution (64 segments/circle, min 12) instead of full 360° loops.
 *    - Applies per-body affine `transform` in float64 before packing Float32Array
 *      so large ASM offsets (e.g. ±2.1e9) keep full precision.
 * 2. `@mlightcad/data-model/lib/entity/AcDbHatchPatternHelpers.js`
 *    - Raises `MAX_PATTERN_LINES` (8000 -> 100000) and `MAX_DASH_PERIODS`
 *      (100000 -> 500000) so dense hatches are never silently dropped.
 * 3. `@mlightcad/three-renderer` (`lib/linetype/AcTrComplexLineBuilder.js` + `dist/index.js`)
 *    - Raises `MAX_COMPLEX_LINETYPE_CYCLES` (4096 -> 32768) so long complex
 *      linetypes keep their dash/symbol patterns.
 *
 * Usage:
 *   node scripts/patch-mlightcad.mjs           # apply patches
 *   node scripts/patch-mlightcad.mjs --verify  # verify patches are active
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const verifyOnly = process.argv.includes("--verify");

const SAT_PATCH_MARKER = "/* ESP_PATCHED_ACIS_SAT_WIREFRAME_V2 */";

const PATCHED_ACIS_SAT_WIREFRAME = `${SAT_PATCH_MARKER}
/**
 * Accurate B-rep wireframe extraction from ASCII ACIS/ASM SAT text payloads.
 * Resolves edge -> vertex/tvertex-vertex -> point topology, exact ellipse
 * parameter bounds, and float64 per-body affine transforms.
 */
import { acdbAcisIdentityTransform, acdbAcisTransformIsIdentity, acdbAcisTransformPoint, acdbAcisTransformsEqual } from './AcDbAcisTransform.js';

var DEFAULT_ELLIPSE_SEGMENTS_PER_TURN = 64;
var MIN_ELLIPSE_SEGMENTS = 12;
var MAX_ELLIPSE_SEGMENTS = 128;

var RECORD_START_RE = /\\b(asmheader|body|lump|shell|face|loop|coedge|edge|vertex|tvertex-vertex|point|straight-curve|ellipse-curve|intcurve-curve|transform|ref(?:_vt-eye-attrib)?|fmesh-eye-attrib|ptlist-eye-attrib|plane-surface|cone-surface|cylinder-surface|sphere-surface|torus-surface|persubent-[^\\s]+)\\b/;
var REF_TOKEN_RE = /^\\$(-?\\d+)$/;
var FLOAT_TOKEN_RE = /^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?$/;

function satVersionFromText(satText) {
    var match = /^\\s*(\\d+)\\b/.exec(satText);
    return match ? Number(match[1]) : 0;
}

function splitSatRecords(satText) {
    var records = satText
        .split('#')
        .map(function (record) { return record.trim(); })
        .filter(function (record) { return record.length > 0; });
    if (records.length === 0) {
        return records;
    }
    var startMatch = RECORD_START_RE.exec(records[0]);
    if (startMatch && startMatch.index > 0) {
        records[0] = records[0].slice(startMatch.index);
    }
    return records;
}

function indexSatRecords(records) {
    var byIndex = [];
    records.forEach(function (record, appearanceIndex) {
        var match = /^-(\\d+)\\b/.exec(record);
        var index = match ? Number(match[1]) : appearanceIndex;
        byIndex[index] = record;
    });
    return byIndex;
}

function parseRefsWithPositions(tokens) {
    var refs = [];
    var positions = [];
    for (var i = 0; i < tokens.length; i++) {
        var m = REF_TOKEN_RE.exec(tokens[i]);
        if (m) {
            refs.push(Number.parseInt(m[1], 10));
            positions.push(i);
        }
    }
    return { refs: refs, positions: positions };
}

function parseFloatTokens(tokens, startIndex) {
    var vals = [];
    for (var i = startIndex; i < tokens.length; i++) {
        var tok = tokens[i];
        if (tok.startsWith('$') || tok === 'I' || tok === 'F' || tok === '#') {
            continue;
        }
        if (FLOAT_TOKEN_RE.test(tok)) {
            var v = Number.parseFloat(tok);
            if (Number.isFinite(v)) {
                vals.push(v);
            }
        }
    }
    return vals;
}

function readSatNumericTokens(record, skipLeadingIndex, skipEntityId) {
    if (skipLeadingIndex === void 0) { skipLeadingIndex = true; }
    if (skipEntityId === void 0) { skipEntityId = false; }
    var parts = record.split(/\\s+/).filter(function (part) { return part.length > 0; });
    var recordTypeIndex = parts.findIndex(function (part) {
        return /^(?:transform|straight-curve|ellipse-curve)$/.test(part);
    });
    var start = 0;
    if (skipLeadingIndex && recordTypeIndex === 1 && /^-\\d+$/.test(parts[0])) {
        start = 1;
    }
    var pointerIndex = recordTypeIndex >= 0 ? recordTypeIndex + 1 : -1;
    var idTokenIndex = pointerIndex >= 0 ? pointerIndex + 1 : -1;
    var hasAttributePointer = pointerIndex >= 0 && parts[pointerIndex] != null && parts[pointerIndex].startsWith('$');
    var idLooksIntegral = idTokenIndex >= 0 && /^-?\\d+$/.test(parts[idTokenIndex] || '');
    var nextAfterId = idTokenIndex >= 0 ? parts[idTokenIndex + 1] : undefined;
    var entityIdIndex = hasAttributePointer &&
        idLooksIntegral &&
        (skipEntityId || (nextAfterId != null && nextAfterId.startsWith('$')))
        ? idTokenIndex
        : -1;
    var values = [];
    for (var i = start; i < parts.length; i++) {
        if (i === entityIdIndex) continue;
        var part = parts[i];
        if (part.startsWith('$') || part === 'I' || part === 'F' || part === '#') continue;
        if (FLOAT_TOKEN_RE.test(part)) {
            var value = Number.parseFloat(part);
            if (Number.isFinite(value)) values.push(value);
        }
    }
    return values;
}

function parseSatTransform(record, skipEntityId) {
    if (skipEntityId === void 0) { skipEntityId = false; }
    if (!/(?:^|\\s)transform\\b/.test(record)) return null;
    var values = readSatNumericTokens(record, true, skipEntityId);
    if (values.length < 13) return null;
    return {
        xAxis: [values[0], values[1], values[2]],
        yAxis: [values[3], values[4], values[5]],
        zAxis: [values[6], values[7], values[8]],
        translation: [values[9], values[10], values[11]],
        scale: values[12]
    };
}

function buildBodyTransformMap(byIndex, skipEntityId) {
    var map = new Map();
    var bodyTransforms = [];
    var visit = function (idx, transform, seen) {
        if (idx < 0 || idx >= byIndex.length || seen.has(idx)) return;
        var rec = byIndex[idx];
        if (rec == null) return;
        var toks = rec.split(/\\s+/);
        var type = toks[0] === '-' || /^-\\d+$/.test(toks[0]) ? toks[1] : toks[0];
        if (!type || type.indexOf('attrib') >= 0) return;
        seen.add(idx);
        if (!map.has(idx)) map.set(idx, transform);
        var rp = parseRefsWithPositions(toks);
        for (var i = 0; i < rp.refs.length; i++) {
            visit(rp.refs[i], transform, seen);
        }
    };
    for (var i = 0; i < byIndex.length; i++) {
        var rec = byIndex[i];
        if (rec == null || !/(?:^|\\s)body\\b/.test(rec)) continue;
        var rp = parseRefsWithPositions(rec.split(/\\s+/));
        var bodyTransform = null;
        for (var j = 0; j < rp.refs.length; j++) {
            var ptr = rp.refs[j];
            if (ptr < 0 || byIndex[ptr] == null) continue;
            var t = parseSatTransform(byIndex[ptr], skipEntityId);
            if (t != null) {
                bodyTransform = t;
                break;
            }
        }
        if (bodyTransform != null) {
            bodyTransforms.push(bodyTransform);
            visit(i, bodyTransform, new Set());
        }
    }
    var fallback = acdbAcisIdentityTransform();
    if (bodyTransforms.length === 1) {
        fallback = bodyTransforms[0];
    } else if (bodyTransforms.length === 0) {
        var all = [];
        for (var k = 0; k < byIndex.length; k++) {
            if (byIndex[k] == null) continue;
            var tr = parseSatTransform(byIndex[k], skipEntityId);
            if (tr != null) all.push(tr);
        }
        if (all.length === 1) fallback = all[0];
    } else {
        var first = bodyTransforms[0];
        var same = true;
        for (var m = 1; m < bodyTransforms.length; m++) {
            if (!acdbAcisTransformsEqual(bodyTransforms[m], first)) {
                same = false;
                break;
            }
        }
        if (same) fallback = first;
    }
    return { map: map, fallback: fallback };
}

export function acdbAcisSatModelSpaceTransform(satText) {
    var skipEntityId = satVersionFromText(satText) >= 700;
    var byIndex = indexSatRecords(splitSatRecords(satText));
    return buildBodyTransformMap(byIndex, skipEntityId).fallback;
}

function getPointFromRecord(byIndex, idx) {
    if (idx < 0 || idx >= byIndex.length || byIndex[idx] == null) return null;
    var toks = byIndex[idx].split(/\\s+/);
    var t0 = /^-\\d+$/.test(toks[0]) ? 1 : 0;
    if (toks[t0] !== 'point') return null;
    var nums = parseFloatTokens(toks, t0 + 1);
    if (nums.length < 3) return null;
    return [nums[nums.length - 3], nums[nums.length - 2], nums[nums.length - 1]];
}

function getVertexPoint(byIndex, idx) {
    if (idx < 0 || idx >= byIndex.length || byIndex[idx] == null) return null;
    var toks = byIndex[idx].split(/\\s+/);
    var t0 = /^-\\d+$/.test(toks[0]) ? 1 : 0;
    if (toks[t0] !== 'vertex' && toks[t0] !== 'tvertex-vertex') return null;
    var rp = parseRefsWithPositions(toks);
    if (rp.refs.length === 0) return null;
    return getPointFromRecord(byIndex, rp.refs[rp.refs.length - 1]);
}

function parseEllipseCurve(record, skipEntityId) {
    if (!record || !record.includes('ellipse-curve')) return null;
    var values = readSatNumericTokens(record, true, skipEntityId);
    if (values.length < 10) return null;
    return {
        center: [values[0], values[1], values[2]],
        normal: [values[3], values[4], values[5]],
        majorAxis: [values[6], values[7], values[8]],
        ratio: values[9]
    };
}

function sampleEllipse(ellipse, t0, t1, startPt, endPt) {
    var n = ellipse.normal;
    var nLen = Math.hypot(n[0], n[1], n[2]) || 1;
    var nx = n[0] / nLen, ny = n[1] / nLen, nz = n[2] / nLen;
    var m = ellipse.majorAxis;
    var mx = m[0], my = m[1], mz = m[2];
    var r = ellipse.ratio;
    var bx = (ny * mz - nz * my) * r;
    var by = (nz * mx - nx * mz) * r;
    var bz = (nx * my - ny * mx) * r;
    var cx = ellipse.center[0], cy = ellipse.center[1], cz = ellipse.center[2];
    var evalAt = function (t) {
        var c = Math.cos(t);
        var s = Math.sin(t);
        return [cx + mx * c + bx * s, cy + my * c + by * s, cz + mz * c + bz * s];
    };
    var a = Number.isFinite(t0) ? t0 : 0;
    var b = Number.isFinite(t1) ? t1 : Math.PI * 2;
    if (Math.abs(b - a) < 1e-9) {
        a = 0;
        b = Math.PI * 2;
    }
    var sweep = Math.abs(b - a);
    var steps = Math.max(MIN_ELLIPSE_SEGMENTS, Math.min(MAX_ELLIPSE_SEGMENTS, Math.ceil((sweep / (Math.PI * 2)) * DEFAULT_ELLIPSE_SEGMENTS_PER_TURN)));
    var pts = [];
    for (var i = 0; i <= steps; i++) {
        pts.push(evalAt(a + ((b - a) * i) / steps));
    }
    var distSq = function (p, q) {
        var dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2];
        return dx * dx + dy * dy + dz * dz;
    };
    if (startPt && distSq(pts[0], startPt) < 1e-2) pts[0] = startPt;
    if (endPt && distSq(pts[pts.length - 1], endPt) < 1e-2) pts[pts.length - 1] = endPt;
    return pts;
}

function pushSegment(segments, a, b, transform) {
    var pa = acdbAcisTransformIsIdentity(transform) ? a : acdbAcisTransformPoint(a, transform);
    var pb = acdbAcisTransformIsIdentity(transform) ? b : acdbAcisTransformPoint(b, transform);
    segments.push(pa[0], pa[1], pa[2], pb[0], pb[1], pb[2]);
}

function parseStraightCurveFallback(record, skipEntityId) {
    if (!record || !record.includes('straight-curve')) return null;
    var values = readSatNumericTokens(record, true, skipEntityId);
    if (values.length < 6) return null;
    return [
        [values[0], values[1], values[2]],
        [values[0] + values[3], values[1] + values[4], values[2] + values[5]]
    ];
}

export function acdbAcisWireframeSegmentsFromSatText(satText) {
    if (!satText || satText.trim().length === 0) {
        return new Float32Array(0);
    }
    var skipEntityId = satVersionFromText(satText) >= 700;
    var byIndex = indexSatRecords(splitSatRecords(satText));
    var txInfo = buildBodyTransformMap(byIndex, skipEntityId);
    var segments = [];
    var sawEdge = false;

    for (var i = 0; i < byIndex.length; i++) {
        var rec = byIndex[i];
        if (rec == null) continue;
        var toks = rec.split(/\\s+/);
        var t0 = /^-\\d+$/.test(toks[0]) ? 1 : 0;
        if (toks[t0] !== 'edge') continue;
        var rp = parseRefsWithPositions(toks);
        if (rp.refs.length < 4) continue;
        sawEdge = true;
        var nRefs = rp.refs.length;
        var curveIdx = rp.refs[nRefs - 1];
        var endVIdx = rp.refs[nRefs - 3];
        var startVIdx = rp.refs[nRefs - 4];
        var startPt = getVertexPoint(byIndex, startVIdx);
        var endPt = getVertexPoint(byIndex, endVIdx);
        var transform = txInfo.map.get(i) || txInfo.fallback;

        var pStartTok = toks[rp.positions[nRefs - 4] + 1];
        var pEndTok = toks[rp.positions[nRefs - 3] + 1];
        var tStart = pStartTok && !pStartTok.startsWith('$') && FLOAT_TOKEN_RE.test(pStartTok) ? Number.parseFloat(pStartTok) : NaN;
        var tEnd = pEndTok && !pEndTok.startsWith('$') && FLOAT_TOKEN_RE.test(pEndTok) ? Number.parseFloat(pEndTok) : NaN;

        var curveRec = curveIdx >= 0 && curveIdx < byIndex.length ? byIndex[curveIdx] : null;
        if (curveRec && curveRec.includes('ellipse-curve')) {
            var ellipse = parseEllipseCurve(curveRec, skipEntityId);
            if (ellipse != null) {
                var arc = sampleEllipse(ellipse, tStart, tEnd, startPt, endPt);
                for (var j = 1; j < arc.length; j++) {
                    pushSegment(segments, arc[j - 1], arc[j], transform);
                }
                continue;
            }
        }
        if (startPt && endPt) {
            var dx = endPt[0] - startPt[0];
            var dy = endPt[1] - startPt[1];
            var dz = endPt[2] - startPt[2];
            if (dx * dx + dy * dy + dz * dz > 1e-18) {
                pushSegment(segments, startPt, endPt, transform);
            }
        }
    }

    // Fallback for legacy/partial SAT streams without edge topology records
    if (!sawEdge || segments.length === 0) {
        var fallbackTx = txInfo.fallback;
        for (var k = 0; k < byIndex.length; k++) {
            var record = byIndex[k];
            if (record == null) continue;
            var straight = parseStraightCurveFallback(record, skipEntityId);
            if (straight != null) {
                pushSegment(segments, straight[0], straight[1], fallbackTx);
                continue;
            }
            var ell = parseEllipseCurve(record, skipEntityId);
            if (ell != null) {
                var full = sampleEllipse(ell, 0, Math.PI * 2, null, null);
                for (var q = 1; q < full.length; q++) {
                    pushSegment(segments, full[q - 1], full[q], fallbackTx);
                }
            }
        }
    }

    return new Float64Array(segments);
}
`;

function applyFilePatch(relPath, checkFn, patchFn, label) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    console.warn(`[patch-mlightcad] SKIP (missing): ${relPath}`);
    return false;
  }
  const orig = fs.readFileSync(fullPath, "utf8");
  if (checkFn(orig)) {
    console.log(`[patch-mlightcad] OK (already patched): ${label}`);
    return true;
  }
  if (verifyOnly) {
    console.error(`[patch-mlightcad] NOT PATCHED: ${label} (${relPath})`);
    return false;
  }
  const next = patchFn(orig);
  if (next === orig) {
    console.warn(`[patch-mlightcad] WARN (pattern not matched): ${label} (${relPath})`);
    return false;
  }
  fs.writeFileSync(fullPath, next, "utf8");
  console.log(`[patch-mlightcad] PATCHED: ${label}`);
  return true;
}

const results = [
  applyFilePatch(
    "node_modules/@mlightcad/data-model/lib/acis/AcDbAcisSatWireframe.js",
    (src) => src.includes(SAT_PATCH_MARKER),
    () => PATCHED_ACIS_SAT_WIREFRAME,
    "data-model ACIS SAT B-rep wireframe"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/data-model/lib/entity/AcDb3dSolid.js",
    (src) =>
      src.includes("var transformed = new Float64Array(this._wireframe.length);") &&
      src.includes("vertexCount > 65535 ? new Uint32Array(vertexCount) : new Uint16Array(vertexCount)"),
    (src) =>
      src
        .replace(
          "var transformed = new Float32Array(this._wireframe.length);",
          "var transformed = new Float64Array(this._wireframe.length);"
        )
        .replace(
          "var indices_2 = new Uint16Array(vertexCount);",
          "var indices_2 = vertexCount > 65535 ? new Uint32Array(vertexCount) : new Uint16Array(vertexCount);"
        ),
    "data-model AcDb3dSolid float64 wireframe + uint32 indices"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/data-model/lib/entity/AcDbHatchPatternHelpers.js",
    (src) =>
      src.includes("var MAX_PATTERN_LINES = 100000;") &&
      src.includes("var MAX_DASH_PERIODS = 500000;"),
    (src) =>
      src
        .replace("var MAX_PATTERN_LINES = 8000;", "var MAX_PATTERN_LINES = 100000;")
        .replace("var MAX_DASH_PERIODS = 100000;", "var MAX_DASH_PERIODS = 500000;"),
    "data-model hatch pattern limits"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/three-renderer/lib/linetype/AcTrComplexLineBuilder.js",
    (src) => src.includes("export var MAX_COMPLEX_LINETYPE_CYCLES = 32768;"),
    (src) =>
      src.replace(
        "export var MAX_COMPLEX_LINETYPE_CYCLES = 4096;",
        "export var MAX_COMPLEX_LINETYPE_CYCLES = 32768;"
      ),
    "three-renderer lib complex linetype limit"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/three-renderer/dist/index.js",
    (src) => {
      const m = src.match(/\b(\w+)\s+as\s+MAX_COMPLEX_LINETYPE_CYCLES\b/);
      return m ? src.includes(`const ${m[1]} = 32768;`) : false;
    },
    (src) => {
      const m = src.match(/\b(\w+)\s+as\s+MAX_COMPLEX_LINETYPE_CYCLES\b/);
      if (!m) return src;
      return src.replace(`const ${m[1]} = 4096;`, `const ${m[1]} = 32768;`);
    },
    "three-renderer dist complex linetype limit"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/three-renderer/lib/style/AcTrFillMaterialManager.js",
    (src) => src.includes("/* ESP_PATCHED_FILL_TRANSPARENCY_V1 */"),
    (src) => {
      let next = src.replace(
        `    AcTrFillMaterialManager.prototype.applyTransparency = function (material, traits) {
        var transparency = traits.transparency;
        if (!transparency || typeof transparency.alpha !== 'number') {
            return;
        }
        var alpha = transparency.alpha;`,
        `    /* ESP_PATCHED_FILL_TRANSPARENCY_V1 */
    AcTrFillMaterialManager.prototype.applyTransparency = function (material, traits) {
        var transparency = traits.transparency;
        if (!transparency || typeof transparency.alpha !== 'number') {
            return;
        }
        // Only apply alpha when method === ByAlpha (2); ByLayer (0) and ByBlock (1)
        // carry alpha=0 in DXF group 440 (e.g. 16777216 on SOLID arrowheads).
        if (
            transparency.isByBlock === true ||
            transparency.isByLayer === true ||
            transparency.method === 0 ||
            transparency.method === 1 ||
            transparency._method === 0 ||
            transparency._method === 1 ||
            transparency.isByAlpha === false
        ) {
            return;
        }
        var alpha = transparency.alpha;`
      );
      next = next.replace(
        `    AcTrFillMaterialManager.prototype.transparencyKey = function (traits) {
        var _a;
        var alpha = (_a = traits.transparency) === null || _a === void 0 ? void 0 : _a.alpha;
        return typeof alpha === 'number' ? alpha : 255;
    };`,
        `    AcTrFillMaterialManager.prototype.transparencyKey = function (traits) {
        var t = traits.transparency;
        if (
            !t ||
            t.isByBlock === true ||
            t.isByLayer === true ||
            t.method === 0 ||
            t.method === 1 ||
            t._method === 0 ||
            t._method === 1 ||
            t.isByAlpha === false
        ) {
            return 255;
        }
        var alpha = t.alpha;
        return typeof alpha === 'number' ? alpha : 255;
    };`
      );
      return next;
    },
    "three-renderer lib fill ByBlock/ByLayer transparency"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/three-renderer/dist/index.js",
    (src) => src.includes("/* ESP_PATCHED_FILL_TRANSPARENCY_V1 */"),
    (src) => {
      let next = src.replace(
        `  applyTransparency(e, t) {
    const i = t.transparency;
    if (!i || typeof i.alpha != "number")
      return;
    const n = i.alpha;`,
        `  /* ESP_PATCHED_FILL_TRANSPARENCY_V1 */
  applyTransparency(e, t) {
    const i = t.transparency;
    if (!i || typeof i.alpha != "number")
      return;
    if (i.isByBlock === true || i.isByLayer === true || i.method === 0 || i.method === 1 || i._method === 0 || i._method === 1 || i.isByAlpha === false)
      return;
    const n = i.alpha;`
      );
      next = next.replace(
        `  transparencyKey(e) {
    var i;
    const t = (i = e.transparency) == null ? void 0 : i.alpha;
    return typeof t == "number" ? t : 255;
  }`,
        `  transparencyKey(e) {
    const i = e.transparency;
    if (!i || i.isByBlock === true || i.isByLayer === true || i.method === 0 || i.method === 1 || i._method === 0 || i._method === 1 || i.isByAlpha === false)
      return 255;
    return typeof i.alpha == "number" ? i.alpha : 255;
  }`
      );
      return next;
    },
    "three-renderer dist fill ByBlock/ByLayer transparency"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/three-renderer/lib/style/AcTrMaterialManager.js",
    (src) => src.includes("layerTraits.transparency.clone ? layerTraits.transparency.clone() : deepClone(layerTraits.transparency)"),
    (src) =>
      src.replace(
        "traits.transparency = deepClone(layerTraits.transparency);",
        "traits.transparency = layerTraits.transparency.clone ? layerTraits.transparency.clone() : deepClone(layerTraits.transparency);"
      ),
    "three-renderer lib preserve AcCmTransparency prototype on clone"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/three-renderer/dist/index.js",
    (src) => src.includes("t.transparency.clone ? t.transparency.clone() : _i(t.transparency)"),
    (src) =>
      src.replace(
        "a && t.transparency && (e.transparency = _i(t.transparency));",
        "a && t.transparency && (e.transparency = t.transparency.clone ? t.transparency.clone() : _i(t.transparency));"
      ),
    "three-renderer dist preserve AcCmTransparency prototype on clone"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/three-renderer/lib/renderer/AcTrRenderer.js",
    (src) => src.includes("/* ESP_PATCHED_PLAN_VIEW_Z_V1 */"),
    (src) => {
      let next = src.replace(
        `    AcTrRenderer.prototype.point = function (point, style) {`,
        `    /* ESP_PATCHED_PLAN_VIEW_Z_V1 */
    AcTrRenderer.prototype.point = function (point, style) {
        if (point && (!Number.isFinite(point.z) || Math.abs(point.z) > 400)) {
            point = { x: point.x, y: point.y, z: 0 };
        }`
      );
      next = next.replace(
        `    AcTrRenderer.prototype.lineSegments = function (array, itemSize, indices) {`,
        `    AcTrRenderer.prototype.lineSegments = function (array, itemSize, indices) {
        if (itemSize >= 3 && array && array.length >= 3) {
            var badSegZ = false;
            for (var zi = 2; zi < array.length; zi += itemSize) {
                var zv = array[zi];
                if (!Number.isFinite(zv) || Math.abs(zv) > 400) { badSegZ = true; break; }
            }
            if (badSegZ) {
                var flatSegs = new Float64Array(array);
                for (var zj = 2; zj < flatSegs.length; zj += itemSize) flatSegs[zj] = 0;
                array = flatSegs;
            }
        }`
      );
      next = next.replace(
        `    AcTrRenderer.prototype.linePoints = function (points) {`,
        `    AcTrRenderer.prototype.linePoints = function (points) {
        if (points && points.length > 0) {
            var badPtZ = false;
            for (var pi = 0; pi < points.length; pi++) {
                var pz = points[pi] && points[pi].z;
                if (pz !== undefined && (!Number.isFinite(pz) || Math.abs(pz) > 400)) { badPtZ = true; break; }
            }
            if (badPtZ) {
                points = points.map(function (pt) { return { x: pt.x, y: pt.y, z: 0 }; });
            }
        }`
      );
      return next;
    },
    "three-renderer lib plan-view Z-flattening for huge elevations"
  ),
  applyFilePatch(
    "node_modules/@mlightcad/three-renderer/dist/index.js",
    (src) => src.includes("/* ESP_PATCHED_PLAN_VIEW_Z_V1 */"),
    (src) => {
      let next = src.replace(
        `  point(e, t) {
    return this._directCapture !== "off"`,
        `  /* ESP_PATCHED_PLAN_VIEW_Z_V1 */
  point(e, t) {
    if (e && (!Number.isFinite(e.z) || Math.abs(e.z) > 400)) e = { x: e.x, y: e.y, z: 0 };
    return this._directCapture !== "off"`
      );
      next = next.replace(
        `  lineSegments(e, t, i) {
    return this._directCapture !== "off"`,
        `  lineSegments(e, t, i) {
    if (t >= 3 && e && e.length >= 3) {
      let _bz = false;
      for (let _i = 2; _i < e.length; _i += t) if (!Number.isFinite(e[_i]) || Math.abs(e[_i]) > 400) { _bz = true; break; }
      if (_bz) { const _f = new Float64Array(e); for (let _i = 2; _i < _f.length; _i += t) _f[_i] = 0; e = _f; }
    }
    return this._directCapture !== "off"`
      );
      next = next.replace(
        `  linePoints(e) {
    if (this._directCapture !== "off")`,
        `  linePoints(e) {
    if (e && e.length > 0) {
      let _bz = false;
      for (let _i = 0; _i < e.length; _i++) { const _z = e[_i] && e[_i].z; if (_z !== void 0 && (!Number.isFinite(_z) || Math.abs(_z) > 400)) { _bz = true; break; } }
      if (_bz) e = e.map((_p) => ({ x: _p.x, y: _p.y, z: 0 }));
    }
    if (this._directCapture !== "off")`
      );
      return next;
    },
    "three-renderer dist plan-view Z-flattening for huge elevations"
  ),
];

if (results.some((ok) => !ok)) {
  process.exitCode = 1;
}
