import type { DrawingEntity, DrawingUnit, EntityPropertyRow } from "../types";
import { cleanCadText } from "../utils/drawing-format";
import { convertArea, convertLength, formatArea, formatLength, formatNumber } from "../utils/drawing-units";

export function buildEntityPropertyRows(
  entity: DrawingEntity,
  sourceUnit: DrawingUnit,
  displayUnit: DrawingUnit = sourceUnit,
  precision = 2
): EntityPropertyRow[] {
  const rows: EntityPropertyRow[] = [
    {
      key: "kind",
      labelEn: "Entity Type",
      labelFa: "نوع المان",
      value: entity.nativeType || entity.kind,
      group: "general",
    },
    {
      key: "id",
      labelEn: "Entity ID / Handle",
      labelFa: "شناسه / Handle",
      value: entity.handle || entity.id,
      group: "general",
    },
    {
      key: "layer",
      labelEn: "Layer",
      labelFa: "لایه",
      value: entity.layer || "0",
      group: "general",
    },
    {
      key: "color",
      labelEn: "Color (ACI)",
      labelFa: "رنگ (ACI)",
      value: entity.colorIndex === 256 ? "ByLayer" : `ACI ${entity.colorIndex}`,
      group: "general",
    },
  ];

  if (entity.lineType) {
    rows.push({
      key: "lineType",
      labelEn: "Line Type",
      labelFa: "نوع خط",
      value: entity.lineType,
      group: "general",
    });
  }

  if (typeof entity.lineweight === "number" && entity.lineweight > 0) {
    rows.push({
      key: "lineweight",
      labelEn: "Line Weight",
      labelFa: "ضخامت خط",
      value: `${(entity.lineweight / 100).toFixed(2)} mm`,
      group: "general",
    });
  }

  if (entity.start) {
    rows.push({
      key: "start",
      labelEn: "Start Point",
      labelFa: "نقطه شروع",
      value: `X ${formatNumber(convertLength(entity.start.x, sourceUnit, displayUnit), precision)}, Y ${formatNumber(convertLength(entity.start.y, sourceUnit, displayUnit), precision)}`,
      group: "geometry",
    });
  }

  if (entity.end) {
    rows.push({
      key: "end",
      labelEn: "End Point",
      labelFa: "نقطه پایان",
      value: `X ${formatNumber(convertLength(entity.end.x, sourceUnit, displayUnit), precision)}, Y ${formatNumber(convertLength(entity.end.y, sourceUnit, displayUnit), precision)}`,
      group: "geometry",
    });
  }

  if (entity.center) {
    rows.push({
      key: "center",
      labelEn: "Center",
      labelFa: "مرکز",
      value: `X ${formatNumber(convertLength(entity.center.x, sourceUnit, displayUnit), precision)}, Y ${formatNumber(convertLength(entity.center.y, sourceUnit, displayUnit), precision)}`,
      group: "geometry",
    });
  }

  if (typeof entity.length === "number" && entity.length > 0) {
    rows.push({
      key: "length",
      labelEn: "Length",
      labelFa: "طول",
      value: formatLength(convertLength(entity.length, sourceUnit, displayUnit), displayUnit, precision),
      group: "geometry",
    });
  }

  if (typeof entity.radius === "number" && entity.radius > 0) {
    rows.push({
      key: "radius",
      labelEn: "Radius",
      labelFa: "شعاع",
      value: formatLength(convertLength(entity.radius, sourceUnit, displayUnit), displayUnit, precision),
      group: "geometry",
    });
    rows.push({
      key: "diameter",
      labelEn: "Diameter",
      labelFa: "قطر",
      value: formatLength(convertLength(entity.radius * 2, sourceUnit, displayUnit), displayUnit, precision),
      group: "geometry",
    });
  }

  if (typeof entity.area === "number" && entity.area > 0) {
    rows.push({
      key: "area",
      labelEn: "Area",
      labelFa: "مساحت",
      value: formatArea(convertArea(entity.area, sourceUnit, displayUnit), displayUnit, precision),
      group: "geometry",
    });
  }

  if (entity.text) {
    const cleaned = cleanCadText(entity.text);
    if (cleaned) {
      rows.push({
        key: "text",
        labelEn: "Text",
        labelFa: "متن",
        value: cleaned,
        group: "geometry",
      });
    }
  }

  if (typeof entity.dimensionMeasurement === "number") {
    rows.push({
      key: "dimNative",
      labelEn: "CAD Dimension Value",
      labelFa: "مقدار ثبت‌شده در CAD",
      value: formatLength(
        convertLength(entity.dimensionMeasurement, sourceUnit, displayUnit),
        displayUnit,
        precision
      ),
      group: "dimension",
    });
  }

  return rows;
}
