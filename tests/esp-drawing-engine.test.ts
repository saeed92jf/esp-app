import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { DxfParserAdapter } from "../src/modules/esp-drawing/engine/dxf/dxf.adapter";
import {
  bulgeSegmentLength,
  computePolygonArea,
  computePolylineLength,
  measureCircleRadius,
  measureClosedArea,
  measurePointDistance,
  measureThreePointAngle,
} from "../src/modules/esp-drawing/services/drawing-measurement.service";
import { convertArea, convertLength, parseInsUnits } from "../src/modules/esp-drawing/utils/drawing-units";
import { detectDwgVersion, sanitizeFileName, validateDrawingFile } from "../src/modules/esp-drawing/utils/drawing-validation";

test("validateDrawingFile accepts dwg and dxf and rejects others", () => {
  assert.equal(validateDrawingFile("part.dwg", 1024).valid, true);
  assert.equal(validateDrawingFile("part.DXF", 512).valid, true);
  assert.equal(validateDrawingFile("part.pdf", 1024).valid, false);
  assert.equal(validateDrawingFile("empty.dwg", 0).valid, false);
});

test("sanitizeFileName strips dangerous characters", () => {
  assert.equal(sanitizeFileName("../bad<name>.dwg"), ".._bad_name_.dwg");
});

test("detectDwgVersion parses AutoCAD header codes", () => {
  const buf = new Uint8Array([0x41, 0x43, 0x31, 0x30, 0x32, 0x31, 0, 0]).buffer;
  const info = detectDwgVersion(buf);
  assert.equal(info?.code, "AC1021");
  assert.equal(info?.label, "AutoCAD 2007");
});

test("parseInsUnits never silently assumes mm when undefined", () => {
  assert.equal(parseInsUnits(4), "mm");
  assert.equal(parseInsUnits(1), "in");
  assert.equal(parseInsUnits(0), "unitless");
  assert.equal(parseInsUnits(undefined), "unitless");
});

test("unit conversions are exact", () => {
  assert.equal(convertLength(25.4, "mm", "in"), 1);
  assert.equal(convertLength(1, "m", "cm"), 100);
  assert.equal(convertArea(1, "m", "cm"), 10000);
});

test("distance measurement computes exact drawing-unit distance and delta", () => {
  const rec = measurePointDistance({ x: 0, y: 0 }, { x: 3, y: 4 }, "mm", "mm", 2);
  assert.equal(rec.value, 5);
  assert.equal(rec.dx, 3);
  assert.equal(rec.dy, 4);
  assert.equal(rec.label, "5.00 mm");
});

test("angle measurement returns exact 90 degrees", () => {
  const rec = measureThreePointAngle({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }, 2);
  assert.ok(Math.abs(rec.value - 90) < 1e-6);
});

test("radius and diameter measurements are exact", () => {
  const rec = measureCircleRadius({ x: 0, y: 0 }, { x: 5, y: 0 }, "mm", "mm", 2);
  assert.equal(rec.value, 5);
  assert.equal(rec.diameter, 10);
});

test("polygon area and perimeter match rectangle", () => {
  const rect = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 4 },
    { x: 0, y: 4 },
  ];
  assert.equal(computePolygonArea(rect), 40);
  assert.equal(computePolylineLength(rect, true), 28);
  const rec = measureClosedArea(rect, "mm", "mm", 2);
  assert.equal(rec.value, 40);
  assert.equal(rec.perimeter, 28);
});

test("bulgeSegmentLength computes exact semicircle arc length", () => {
  // Semicircle from (0,0) to (10,0) has bulge = 1, radius = 5, arc length = 5 * pi
  const len = bulgeSegmentLength({ x: 0, y: 0, bulge: 1 }, { x: 10, y: 0 });
  assert.ok(Math.abs(len - Math.PI * 5) < 1e-6);
});

test("Wire50.dxf regression: accounts for all 360 entities including 18 POINTs with 0 skipped", async () => {
  const samplePath =
    "C:/Users/s.jalili/.gemini/antigravity/brain/8aa0f945-1d1d-41ab-bd22-699447183645/scratch/wire50_test/wire50.dxf";
  if (!fs.existsSync(samplePath)) return;

  const buf = fs.readFileSync(samplePath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const adapter = new DxfParserAdapter();
  const doc = await adapter.loadFile(ab, { fileName: "Wire50.dxf" });

  assert.equal(doc.metadata.entityCount, 360);
  assert.equal(doc.metadata.renderedEntityCount, 360);
  assert.equal(doc.metadata.skippedEntityCount, 0);
  assert.equal(doc.metadata.failedEntityCount, 0);
  assert.equal(doc.metadata.entityCountsByType?.POINT, 18);
  assert.equal(doc.metadata.layerCount, 13);
  assert.equal(doc.metadata.blockCount, 46);
  assert.equal(doc.metadata.units, "mm");
});
