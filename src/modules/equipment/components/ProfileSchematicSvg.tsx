"use client";

import React, { useId } from "react";

export type ProfileCategory =
  | "wire-vee"
  | "wire-wedge"
  | "rod-round"
  | "rod-teardrop"
  | "rod-trapezoid"
  | "rod-flat"
  | "special";

interface ProfileSchematicSvgProps {
  category: ProfileCategory;
  profileRef?: string;
  width?: number | null;
  height?: number | null;
  sectionArea?: number | null;
  gravityCenterY?: number | null;
  className?: string;
}

// Dedicated CAD typography & line-weight tokens shared by all profile schematics
const CAD_STYLE = {
  fontFamily: "var(--font-inter, ui-sans-serif), system-ui, -apple-system, sans-serif",
  dimFontSize: 7.2,
  dimFontWeight: 400,
  refFontSize: 6.4,
  refFontWeight: 400,
  outlineColor: "#0f172a",
  outlineStrokeWidth: 1.35,
  guideColor: "#94a3b8",
  dimColor: "#0369a1",
  dimStrokeWidth: 0.75,
  extStrokeWidth: 0.55,
  hatchColor: "#64748b",
  centerlineColor: "#94a3b8",
  ygColor: "#dc2626",
} as const;

/**
 * Genuine parametric CAD-style vector SVG cross-section renderer for
 * Euroslot ROD & Wire profiles:
 * - True proportional W × H geometry with exact tangent curves
 * - ISO 128 45° diagonal section hatching
 * - ISO centerline dash-dot axes
 * - Uniform font/weight for all dimension text & numbers
 * - Dedicated weight & color for dimension lines, extension lines & arrowheads
 * - Exact scaled Center-of-Gravity (Yg) quadrant marker
 */
export function ProfileSchematicSvg({
  category,
  profileRef,
  width,
  height,
  gravityCenterY,
  className = "h-32 w-full",
}: ProfileSchematicSvgProps) {
  const uid = useId().replace(/:/g, "");
  const hatchId = `cad-hatch-${uid}`;
  const gridId = `cad-grid-${uid}`;
  const arrowId = `cad-arrow-${uid}`;

  // True proportional bounding box (mm → SVG px inside drawing frame)
  const rawW = width && width > 0 ? width : category === "rod-round" ? 3.2 : 2.0;
  const rawH = height && height > 0 ? height : category === "rod-round" ? rawW : rawW * 1.85;

  // Keep drawing visually balanced while strictly honoring real aspect ratio (clamped gently for extreme ratios)
  const ratio = Math.min(2.6, Math.max(0.32, rawW / rawH));
  const maxBoxW = 78;
  const maxBoxH = 62;
  let drawW: number;
  let drawH: number;
  if (ratio >= maxBoxW / maxBoxH) {
    drawW = maxBoxW;
    drawH = drawW / ratio;
  } else {
    drawH = maxBoxH;
    drawW = drawH * ratio;
  }
  drawW = Math.max(drawW, 22);
  drawH = Math.max(drawH, 22);

  const cx = 104;
  const cy = 58;
  const left = cx - drawW / 2;
  const right = cx + drawW / 2;
  const top = cy - drawH / 2;
  const bottom = cy + drawH / 2;

  // True scaled Yg coordinate measured from bottom (fallback: geometric centroid)
  const ygRatio =
    gravityCenterY != null && rawH > 0
      ? Math.min(0.88, Math.max(0.18, gravityCenterY / rawH))
      : category.startsWith("wire")
      ? 0.62
      : 0.5;
  const ygY = bottom - ygRatio * drawH;

  const wLabel = width != null ? `${width}` : "W";
  const hLabel = height != null ? `${height}` : "H";
  const ygLabel = gravityCenterY != null ? `${gravityCenterY}` : null;

  const renderGeometry = () => {
    const commonProps = {
      fill: `url(#${hatchId})`,
      stroke: CAD_STYLE.outlineColor,
      strokeWidth: CAD_STYLE.outlineStrokeWidth,
      strokeLinejoin: "round" as const,
      strokeLinecap: "round" as const,
    };

    switch (category) {
      case "rod-round": {
        const r = Math.min(drawW, drawH) / 2;
        return <circle cx={cx} cy={cy} r={r} {...commonProps} />;
      }

      case "rod-teardrop": {
        // Exact circle-tangent teardrop support rod: bottom arc meets side tangents smoothly
        const r = Math.min(drawW * 0.46, drawH * 0.36);
        const arcCy = bottom - r;
        const dist = Math.max(r * 1.12, arcCy - top);
        const sinAlpha = Math.min(0.95, r / dist);
        const cosAlpha = Math.sqrt(1 - sinAlpha * sinAlpha);
        // Tangent contact points on the circular bottom bulb
        const tx = r * cosAlpha;
        const ty = r * sinAlpha;
        const d = [
          `M ${cx.toFixed(2)} ${top.toFixed(2)}`,
          `L ${(cx + tx).toFixed(2)} ${(arcCy - ty).toFixed(2)}`,
          `A ${r.toFixed(2)} ${r.toFixed(2)} 0 1 1 ${(cx - tx).toFixed(2)} ${(arcCy - ty).toFixed(2)}`,
          "Z",
        ].join(" ");
        return <path d={d} {...commonProps} />;
      }

      case "rod-trapezoid": {
        const inset = drawW * 0.19;
        const cr = Math.min(2.2, Math.min(drawW, drawH) * 0.08);
        const d = [
          `M ${(left + cr).toFixed(2)} ${top.toFixed(2)}`,
          `L ${(right - cr).toFixed(2)} ${top.toFixed(2)}`,
          `Q ${right.toFixed(2)} ${top.toFixed(2)} ${(right - cr * 0.25).toFixed(2)} ${(top + cr).toFixed(2)}`,
          `L ${(right - inset + cr * 0.2).toFixed(2)} ${(bottom - cr).toFixed(2)}`,
          `Q ${(right - inset).toFixed(2)} ${bottom.toFixed(2)} ${(right - inset - cr).toFixed(2)} ${bottom.toFixed(2)}`,
          `L ${(left + inset + cr).toFixed(2)} ${bottom.toFixed(2)}`,
          `Q ${(left + inset).toFixed(2)} ${bottom.toFixed(2)} ${(left + inset - cr * 0.2).toFixed(2)} ${(bottom - cr).toFixed(2)}`,
          `L ${(left + cr * 0.25).toFixed(2)} ${(top + cr).toFixed(2)}`,
          `Q ${left.toFixed(2)} ${top.toFixed(2)} ${(left + cr).toFixed(2)} ${top.toFixed(2)}`,
          "Z",
        ].join(" ");
        return <path d={d} {...commonProps} />;
      }

      case "rod-flat": {
        const rx = Math.min(3.5, Math.min(drawW, drawH) * 0.12);
        return (
          <rect
            x={left}
            y={top}
            width={drawW}
            height={drawH}
            rx={rx}
            {...commonProps}
          />
        );
      }

      case "wire-wedge": {
        // Precision wedge wire with exact circular bottom nose arc and rounded top corners
        const cr = Math.min(2.5, drawW * 0.08);
        const footR = Math.max(2.6, Math.min(drawW * 0.12, drawH * 0.1));
        const footCy = bottom - footR;
        const d = [
          `M ${(left + cr).toFixed(2)} ${top.toFixed(2)}`,
          `L ${(right - cr).toFixed(2)} ${top.toFixed(2)}`,
          `A ${cr.toFixed(2)} ${cr.toFixed(2)} 0 0 1 ${right.toFixed(2)} ${(top + cr).toFixed(2)}`,
          `L ${(cx + footR).toFixed(2)} ${footCy.toFixed(2)}`,
          `A ${footR.toFixed(2)} ${footR.toFixed(2)} 0 0 1 ${(cx - footR).toFixed(2)} ${footCy.toFixed(2)}`,
          `L ${left.toFixed(2)} ${(top + cr).toFixed(2)}`,
          `A ${cr.toFixed(2)} ${cr.toFixed(2)} 0 0 1 ${(left + cr).toFixed(2)} ${top.toFixed(2)}`,
          "Z",
        ].join(" ");
        return <path d={d} {...commonProps} />;
      }

      case "special": {
        // Stepped T-head special wire/rod profile with smooth fillet corners
        const headH = drawH * 0.34;
        const neckW = drawW * 0.44;
        const d = [
          `M ${left} ${top}`,
          `L ${right} ${top}`,
          `L ${right} ${top + headH * 0.72}`,
          `L ${cx + neckW / 2} ${top + headH * 1.18}`,
          `L ${cx + neckW * 0.38} ${bottom}`,
          `L ${cx - neckW * 0.38} ${bottom}`,
          `L ${cx - neckW / 2} ${top + headH * 1.18}`,
          `L ${left} ${top + headH * 0.72}`,
          "Z",
        ].join(" ");
        return <path d={d} {...commonProps} />;
      }

      case "wire-vee":
      default: {
        // Classic Euroslot V-shaped wedge wire with true circular top relief fillets and rounded base arc
        const topCornerR = Math.min(3.2, drawW * 0.08);
        const shoulderY = top + drawH * 0.16;
        const footR = Math.max(3.2, Math.min(drawW * 0.14, drawH * 0.12));
        const footCy = bottom - footR;
        const d = [
          `M ${(left + topCornerR).toFixed(2)} ${top.toFixed(2)}`,
          `L ${(right - topCornerR).toFixed(2)} ${top.toFixed(2)}`,
          `A ${topCornerR.toFixed(2)} ${topCornerR.toFixed(2)} 0 0 1 ${right.toFixed(2)} ${(top + topCornerR).toFixed(2)}`,
          `L ${right.toFixed(2)} ${shoulderY.toFixed(2)}`,
          `L ${(cx + footR).toFixed(2)} ${footCy.toFixed(2)}`,
          `A ${footR.toFixed(2)} ${footR.toFixed(2)} 0 0 1 ${(cx - footR).toFixed(2)} ${footCy.toFixed(2)}`,
          `L ${left.toFixed(2)} ${shoulderY.toFixed(2)}`,
          `L ${left.toFixed(2)} ${(top + topCornerR).toFixed(2)}`,
          `A ${topCornerR.toFixed(2)} ${topCornerR.toFixed(2)} 0 0 1 ${(left + topCornerR).toFixed(2)} ${top.toFixed(2)}`,
          "Z",
        ].join(" ");
        return <path d={d} {...commonProps} />;
      }
    }
  };

  // Dimension line positions
  const dimTopY = top - 11;
  const dimRightX = right + 14;

  return (
    <svg
      viewBox="0 0 216 118"
      className={className}
      role="img"
      aria-label={`${profileRef || category} CAD cross-section`}
    >
      <defs>
        {/* Subtle technical graph grid */}
        <pattern id={gridId} width="10" height="10" patternUnits="userSpaceOnUse">
          <path
            d="M 10 0 L 0 0 0 10"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="0.45"
          />
        </pattern>
        {/* ISO 128 ANSI31 diagonal 45° section hatch */}
        <pattern
          id={hatchId}
          width="5.5"
          height="5.5"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <rect width="5.5" height="5.5" fill="#f8fafc" />
          <line x1="0" y1="0" x2="0" y2="5.5" stroke={CAD_STYLE.hatchColor} strokeWidth="0.7" strokeOpacity="0.4" />
        </pattern>
        {/* Crisp CAD arrowhead (exact userSpaceOnUse: tip sits right on extension line, line ends at triangle center) */}
        <marker
          id={arrowId}
          viewBox="0 0 8 8"
          refX="4"
          refY="4"
          markerUnits="userSpaceOnUse"
          markerWidth="5.2"
          markerHeight="5.2"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.3 L 8 4 L 0 6.7 z" fill={CAD_STYLE.dimColor} stroke="none" />
        </marker>
      </defs>

      {/* Blueprint background frame */}
      <rect width="216" height="118" rx="5" fill="#ffffff" />
      <rect width="216" height="118" rx="5" fill={`url(#${gridId})`} />
      <rect x="2" y="2" width="212" height="114" rx="4" fill="none" stroke="#cbd5e1" strokeWidth="0.6" />

      {/* Vertical ISO centerline (dash-dot) */}
      <line
        x1={cx}
        y1={Math.max(8, top - 6)}
        x2={cx}
        y2={Math.min(108, bottom + 8)}
        stroke={CAD_STYLE.centerlineColor}
        strokeWidth="0.65"
        strokeDasharray="8 2 1.6 2"
      />

      {/* Profile cross-section geometry with ISO hatching */}
      {renderGeometry()}

      {/* Center of Gravity (Yg) classic quadrant-filled CAD marker */}
      <g>
        <line
          x1={left - 8}
          y1={ygY}
          x2={cx - 4}
          y2={ygY}
          stroke={CAD_STYLE.ygColor}
          strokeWidth={CAD_STYLE.extStrokeWidth}
          strokeDasharray="2.5 1.5"
        />
        <circle cx={cx} cy={ygY} r="3.4" fill="#ffffff" stroke={CAD_STYLE.ygColor} strokeWidth="0.85" />
        <path d={`M ${cx} ${ygY} L ${cx + 3.4} ${ygY} A 3.4 3.4 0 0 1 ${cx} ${ygY + 3.4} Z`} fill={CAD_STYLE.ygColor} />
        <path d={`M ${cx} ${ygY} L ${cx - 3.4} ${ygY} A 3.4 3.4 0 0 1 ${cx} ${ygY - 3.4} Z`} fill={CAD_STYLE.ygColor} />
        {ygLabel && (
          <text
            x={left - 10}
            y={ygY + 2.5}
            textAnchor="end"
            fontFamily={CAD_STYLE.fontFamily}
            fontSize={CAD_STYLE.dimFontSize}
            fontWeight={CAD_STYLE.dimFontWeight}
            fill={CAD_STYLE.dimColor}
          >
            Yg {ygLabel}
          </text>
        )}
      </g>

      {/* Width (W) extension lines + dimension arrow */}
      <g>
        <line x1={left} y1={top - 1} x2={left} y2={dimTopY - 2.5} stroke={CAD_STYLE.guideColor} strokeWidth={CAD_STYLE.extStrokeWidth} />
        <line x1={right} y1={top - 1} x2={right} y2={dimTopY - 2.5} stroke={CAD_STYLE.guideColor} strokeWidth={CAD_STYLE.extStrokeWidth} />
        <line
          x1={left + 2.6}
          y1={dimTopY}
          x2={right - 2.6}
          y2={dimTopY}
          stroke={CAD_STYLE.dimColor}
          strokeWidth={CAD_STYLE.dimStrokeWidth}
          strokeLinecap="butt"
          markerStart={`url(#${arrowId})`}
          markerEnd={`url(#${arrowId})`}
        />
        <rect x={cx - 12} y={dimTopY - 8.5} width="24" height="8" rx="1.5" fill="#ffffff" fillOpacity="0.92" />
        <text
          x={cx}
          y={dimTopY - 2.2}
          textAnchor="middle"
          fontFamily={CAD_STYLE.fontFamily}
          fontSize={CAD_STYLE.dimFontSize}
          fontWeight={CAD_STYLE.dimFontWeight}
          fill={CAD_STYLE.dimColor}
        >
          {wLabel}
        </text>
      </g>

      {/* Height (H) extension lines + dimension arrow */}
      <g>
        <line x1={right + 1} y1={top} x2={dimRightX + 2.5} y2={top} stroke={CAD_STYLE.guideColor} strokeWidth={CAD_STYLE.extStrokeWidth} />
        <line x1={right + 1} y1={bottom} x2={dimRightX + 2.5} y2={bottom} stroke={CAD_STYLE.guideColor} strokeWidth={CAD_STYLE.extStrokeWidth} />
        <line
          x1={dimRightX}
          y1={top + 2.6}
          x2={dimRightX}
          y2={bottom - 2.6}
          stroke={CAD_STYLE.dimColor}
          strokeWidth={CAD_STYLE.dimStrokeWidth}
          strokeLinecap="butt"
          markerStart={`url(#${arrowId})`}
          markerEnd={`url(#${arrowId})`}
        />
        <text
          x={dimRightX + 5}
          y={cy + 2.5}
          textAnchor="start"
          fontFamily={CAD_STYLE.fontFamily}
          fontSize={CAD_STYLE.dimFontSize}
          fontWeight={CAD_STYLE.dimFontWeight}
          fill={CAD_STYLE.dimColor}
        >
          {hLabel}
        </text>
      </g>

      {/* Subtle corner REF tag */}
      {profileRef && (
        <text
          x="8"
          y="111"
          fontFamily={CAD_STYLE.fontFamily}
          fontSize={CAD_STYLE.refFontSize}
          fontWeight={CAD_STYLE.refFontWeight}
          fill="#64748b"
        >
          SEC. {profileRef} (mm)
        </text>
      )}
    </svg>
  );
}

interface WindingAssemblySchematicProps {
  diaExternal?: number | null;
  diaInternal?: number | null;
  numberOfRods?: number | null;
  recommendedWire?: string;
  rods?: string;
}

/**
 * Precision radial cross-section schematic of a Wedge-Wire Winding Tool
 * illustrating OD, ID, support rods around perimeter, and outer wire ring.
 */
export function WindingAssemblySchematic({
  diaExternal,
  diaInternal,
  numberOfRods,
  recommendedWire,
  rods,
}: WindingAssemblySchematicProps) {
  const rodCount = Math.min(36, Math.max(6, numberOfRods || 12));
  const cx = 110;
  const cy = 96;
  const outerR = 66;
  const innerR = 46;
  const rodAngles = Array.from({ length: rodCount }, (_, i) => (i * 2 * Math.PI) / rodCount);

  return (
    <svg viewBox="0 0 220 192" className="h-48 w-full" role="img" aria-label="Winding tool cross section">
      <rect width="220" height="192" rx="6" fill="#ffffff" />
      {/* Outer surface wire ring */}
      <circle cx={cx} cy={cy} r={outerR} fill="#e0f2fe" stroke="#0284c7" strokeWidth="5.5" />
      {/* Inner hollow bore */}
      <circle cx={cx} cy={cy} r={innerR} fill="#f8fafc" stroke="#64748b" strokeWidth="1.2" strokeDasharray="3 3" />

      {/* Support Rods around perimeter */}
      {rodAngles.map((a, idx) => {
        const rx = cx + Math.cos(a) * (innerR + 7);
        const ry = cy + Math.sin(a) * (innerR + 7);
        return (
          <circle
            key={idx}
            cx={rx}
            cy={ry}
            r={rodCount > 24 ? 2.5 : 3.5}
            fill="#0f172a"
            stroke="#fff"
            strokeWidth="0.6"
          />
        );
      })}

      {/* Center axes */}
      <line x1={cx - 76} y1={cy} x2={cx + 76} y2={cy} stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="8 2 1.5 2" />
      <line x1={cx} y1={cy - 76} x2={cx} y2={cy + 76} stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="8 2 1.5 2" />

      <text
        x={cx}
        y="14"
        textAnchor="middle"
        fontFamily={CAD_STYLE.fontFamily}
        fontSize="8.8"
        fontWeight={CAD_STYLE.dimFontWeight}
        fill={CAD_STYLE.dimColor}
      >
        OD: {diaExternal != null ? `${diaExternal} mm` : "—"}
      </text>
      <text
        x={cx}
        y={cy + 3}
        textAnchor="middle"
        fontFamily={CAD_STYLE.fontFamily}
        fontSize="8.8"
        fontWeight={CAD_STYLE.dimFontWeight}
        fill={CAD_STYLE.dimColor}
      >
        ID: {diaInternal != null ? `${diaInternal} mm` : "—"}
      </text>
      <text
        x={cx}
        y="182"
        textAnchor="middle"
        fontFamily={CAD_STYLE.fontFamily}
        fontSize="8.8"
        fontWeight={CAD_STYLE.dimFontWeight}
        fill="#475569"
      >
        {rodCount} × {rods || "Rod"}  •  Wire: {recommendedWire || "—"}
      </text>
    </svg>
  );
}
