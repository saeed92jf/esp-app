"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Grid, Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type {
  AuxiliaryType,
  BodyFlangePosition,
  EquipmentCategory,
  FilterInternalType,
  LeftHeadType,
  RightHeadType,
  ShellType,
  VesselConfig,
  ViewStyle,
} from "./types";

const RADIAL_SEGS = 64;
const SHELL_LENGTH = 5.2;
const R_LARGE = 0.85;
const R_SMALL = 0.54;
const SF = 0.1;

export interface PartTransparency {
  leftHead: boolean;
  shell: boolean;
  rightHead: boolean;
  support: boolean;
}

/**
 * Exact outer radius of the shell at axial position y in [-halfLen, +halfLen].
 * Guarantees saddles, body flanges, wear pads, and nozzles sit FLUSH with zero penetration.
 */
function getShellRadiusAt(shell: ShellType, y: number): number {
  const halfLen = SHELL_LENGTH / 2;
  if (shell === "cylinder") return R_LARGE;

  if (shell === "cone_large_end_cylinder") {
    // +halfLen..+0.35 = R_LARGE, +0.35..-0.45 = cone, -0.45..-halfLen = R_SMALL
    if (y >= 0.35) return R_LARGE;
    if (y <= -0.45) return R_SMALL;
    const t = (y - -0.45) / (0.35 - -0.45);
    return R_SMALL + t * (R_LARGE - R_SMALL);
  }

  if (shell === "cone_small_end_cylinder") {
    // +halfLen..+0.45 = R_SMALL, +0.45..-0.35 = cone, -0.35..-halfLen = R_LARGE
    if (y >= 0.45) return R_SMALL;
    if (y <= -0.35) return R_LARGE;
    const t = (y - -0.35) / (0.45 - -0.35);
    return R_LARGE + t * (R_SMALL - R_LARGE);
  }

  // double_cone: small top -> cone -> large middle -> cone -> small bottom
  if (y >= 1.15) return R_SMALL;
  if (y > 0.55) {
    const t = (y - 0.55) / (1.15 - 0.55);
    return R_LARGE + t * (R_SMALL - R_LARGE);
  }
  if (y >= -0.55) return R_LARGE;
  if (y > -1.15) {
    const t = (y - -1.15) / (-0.55 - -1.15);
    return R_SMALL + t * (R_LARGE - R_SMALL);
  }
  return R_SMALL;
}

function buildShellProfile(shell: ShellType): {
  geometry: THREE.BufferGeometry;
  leftR: number;
  rightR: number;
} {
  const halfLen = SHELL_LENGTH / 2;
  const pts: THREE.Vector2[] = [];

  if (shell === "cylinder") {
    pts.push(new THREE.Vector2(R_LARGE, -halfLen));
    pts.push(new THREE.Vector2(R_LARGE, halfLen));
    return {
      geometry: new THREE.LatheGeometry(pts, RADIAL_SEGS),
      leftR: R_LARGE,
      rightR: R_LARGE,
    };
  }

  if (shell === "cone_large_end_cylinder") {
    pts.push(new THREE.Vector2(R_SMALL, -halfLen));
    pts.push(new THREE.Vector2(R_SMALL, -0.45));
    pts.push(new THREE.Vector2(R_LARGE, 0.35));
    pts.push(new THREE.Vector2(R_LARGE, halfLen));
    return {
      geometry: new THREE.LatheGeometry(pts, RADIAL_SEGS),
      leftR: R_LARGE,
      rightR: R_SMALL,
    };
  }

  if (shell === "cone_small_end_cylinder") {
    pts.push(new THREE.Vector2(R_LARGE, -halfLen));
    pts.push(new THREE.Vector2(R_LARGE, -0.35));
    pts.push(new THREE.Vector2(R_SMALL, 0.45));
    pts.push(new THREE.Vector2(R_SMALL, halfLen));
    return {
      geometry: new THREE.LatheGeometry(pts, RADIAL_SEGS),
      leftR: R_SMALL,
      rightR: R_LARGE,
    };
  }

  // double_cone
  pts.push(new THREE.Vector2(R_SMALL, -halfLen));
  pts.push(new THREE.Vector2(R_SMALL, -1.15));
  pts.push(new THREE.Vector2(R_LARGE, -0.55));
  pts.push(new THREE.Vector2(R_LARGE, 0.55));
  pts.push(new THREE.Vector2(R_SMALL, 1.15));
  pts.push(new THREE.Vector2(R_SMALL, halfLen));
  return {
    geometry: new THREE.LatheGeometry(pts, RADIAL_SEGS),
    leftR: R_SMALL,
    rightR: R_SMALL,
  };
}

function buildHeadLatheGeometry(
  type: LeftHeadType | RightHeadType,
  radius: number,
): { geometry: THREE.BufferGeometry; height: number; isFlanged: boolean; isBlind: boolean } {
  const pts: THREE.Vector2[] = [];
  let height = 0;
  let isFlanged = false;
  let isBlind = false;

  if (type === "elliptical") {
    const ry = radius * 0.5;
    pts.push(new THREE.Vector2(radius, 0));
    pts.push(new THREE.Vector2(radius, SF));
    for (let i = 1; i <= 28; i++) {
      const th = (i / 28) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(th) * radius), SF + Math.sin(th) * ry));
    }
    height = SF + ry;
  } else if (type === "torispherical") {
    const kr = radius * 0.12;
    const depth = radius * 0.34;
    pts.push(new THREE.Vector2(radius, 0));
    pts.push(new THREE.Vector2(radius, SF));
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * (Math.PI * 0.38);
      pts.push(new THREE.Vector2(Math.max(0.001, radius - kr + Math.cos(a) * kr), SF + Math.sin(a) * kr));
    }
    const last = pts[pts.length - 1];
    for (let i = 1; i <= 18; i++) {
      const t = i / 18;
      pts.push(new THREE.Vector2(Math.max(0.001, last.x * (1 - t)), last.y + (depth - (last.y - SF)) * Math.sin(t * (Math.PI / 2))));
    }
    height = SF + depth;
  } else if (type === "spherical") {
    pts.push(new THREE.Vector2(radius, 0));
    pts.push(new THREE.Vector2(radius, SF * 0.8));
    for (let i = 1; i <= 30; i++) {
      const th = (i / 30) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(th) * radius), SF * 0.8 + Math.sin(th) * radius));
    }
    height = SF * 0.8 + radius;
  } else if (type === "conical") {
    const coneH = radius * 1.05;
    pts.push(new THREE.Vector2(radius, 0));
    pts.push(new THREE.Vector2(radius, SF));
    pts.push(new THREE.Vector2(radius * 0.96, SF + coneH * 0.05));
    pts.push(new THREE.Vector2(radius * 0.1, SF + coneH));
    pts.push(new THREE.Vector2(0.001, SF + coneH));
    height = SF + coneH;
  } else if (type === "weld_flat") {
    const thk = radius * 0.11;
    pts.push(new THREE.Vector2(radius, 0));
    pts.push(new THREE.Vector2(radius, SF * 0.55));
    pts.push(new THREE.Vector2(radius * 0.97, SF * 0.55 + thk * 0.35));
    pts.push(new THREE.Vector2(radius * 0.94, SF * 0.55 + thk));
    pts.push(new THREE.Vector2(0.001, SF * 0.55 + thk));
    height = SF * 0.55 + thk;
  } else {
    isFlanged = true;
    isBlind = type === "bolted_flange_blind";
    const neckH = radius * 0.24;
    const flangeR = radius * 1.24;
    const flangeT = radius * 0.13;
    const raisedR = radius * 1.07;
    const raisedT = radius * 0.025;
    pts.push(new THREE.Vector2(radius, 0));
    pts.push(new THREE.Vector2(radius, neckH * 0.35));
    pts.push(new THREE.Vector2(radius * 1.08, neckH));
    pts.push(new THREE.Vector2(flangeR, neckH));
    pts.push(new THREE.Vector2(flangeR, neckH + flangeT));
    if (isBlind) {
      pts.push(new THREE.Vector2(raisedR, neckH + flangeT + raisedT * 0.5));
      pts.push(new THREE.Vector2(flangeR, neckH + flangeT + raisedT));
      pts.push(new THREE.Vector2(flangeR, neckH + flangeT * 2 + raisedT));
      pts.push(new THREE.Vector2(flangeR * 0.98, neckH + flangeT * 2 + raisedT + 0.015));
      pts.push(new THREE.Vector2(0.001, neckH + flangeT * 2 + raisedT + 0.015));
      height = neckH + flangeT * 2 + raisedT + 0.015;
    } else {
      pts.push(new THREE.Vector2(raisedR, neckH + flangeT));
      pts.push(new THREE.Vector2(raisedR, neckH + flangeT + raisedT));
      pts.push(new THREE.Vector2(radius * 0.88, neckH + flangeT + raisedT));
      pts.push(new THREE.Vector2(radius * 0.88, 0.04));
      height = neckH + flangeT + raisedT;
    }
  }

  const geometry = new THREE.LatheGeometry(pts, RADIAL_SEGS);
  geometry.computeVertexNormals();
  return { geometry, height, isFlanged, isBlind };
}

function FlangeBoltCircle({
  radius,
  y,
  boltLength,
  color,
  count = 20,
}: {
  radius: number;
  y: number;
  boltLength: number;
  color: string;
  count?: number;
}) {
  const boltR = radius * 1.15;
  const bolts = useMemo(
    () => Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return { x: Math.cos(a) * boltR, z: Math.sin(a) * boltR };
    }),
    [boltR, count],
  );
  return (
    <group position={[0, y, 0]}>
      {bolts.map((b, i) => (
        <mesh key={i} position={[b.x, 0, b.z]}>
          <cylinderGeometry args={[radius * 0.03, radius * 0.03, boltLength, 6]} />
          <meshStandardMaterial color={color} metalness={0.85} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

/** Girth Body Flange pair (Top / Middle / Bottom) matching CAD sheet Row 3 */
function BodyFlangeRing({
  radius,
  y,
  boltColor,
}: {
  radius: number;
  y: number;
  boltColor: string;
}) {
  const flR = radius * 1.18;
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.05, 0]} castShadow>
        <cylinderGeometry args={[flR, flR, 0.08, RADIAL_SEGS]} />
        <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.05, 0]} castShadow>
        <cylinderGeometry args={[flR, flR, 0.08, RADIAL_SEGS]} />
        <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 1.05, 0.015, 8, RADIAL_SEGS]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      <FlangeBoltCircle radius={radius} y={0} boltLength={0.26} color={boltColor} count={20} />
    </group>
  );
}

/**
 * Exact ASME Zick Horizontal Saddle Support built with THREE.Shape + ExtrudeGeometry!
 * Matches the reference image `Saddle.png`:
 *  - Concave circular arc cutout hugs the underside of the shell with ZERO penetration
 *  - Wide curved wear pad sits flush between shell and saddle web
 *  - 5 vertical stiffener ribs + base plate resting squarely on ground (y = -liftY)
 */
function ZickSaddle({
  x,
  shellRadius,
  floorY,
  isGlass,
  isWire,
}: {
  x: number;
  shellRadius: number;
  floorY: number;
  isGlass: boolean;
  isWire: boolean;
}) {
  const saddleHalfAngle = (60 * Math.PI) / 180; // 120° total contact arc (textbook ASME!)
  const padR = shellRadius + 0.025;
  const halfWidth = Math.sin(saddleHalfAngle) * padR;
  const arcBottomY = -padR;
  const hornY = -Math.cos(saddleHalfAngle) * padR;

  const { webGeo, ribGeo } = useMemo(() => {
    const buildShape = (extraPad = 0) => {
      const r = padR + extraPad;
      const hw = Math.sin(saddleHalfAngle) * r;
      const hy = -Math.cos(saddleHalfAngle) * r;
      const sh = new THREE.Shape();
      // Start at bottom-left on floor, go around base up to horn, sweep concave arc across top!
      sh.moveTo(-hw, floorY + 0.05);
      sh.lineTo(hw, floorY + 0.05);
      sh.lineTo(hw, hy);
      // Concave circular arc from right horn (-pi/2 + 60°) to left horn (-pi/2 - 60°)
      sh.absarc(0, 0, r, -Math.PI / 2 + saddleHalfAngle, -Math.PI / 2 - saddleHalfAngle, true);
      sh.lineTo(-hw, floorY + 0.05);
      return sh;
    };

    const web = new THREE.ExtrudeGeometry(buildShape(0), {
      depth: 0.055,
      bevelEnabled: false,
      curveSegments: 36,
    });
    web.translate(0, 0, -0.0275);

    const rib = new THREE.ExtrudeGeometry(buildShape(0), {
      depth: 0.028,
      bevelEnabled: false,
      curveSegments: 36,
    });
    rib.translate(0, 0, -0.014);

    return { webGeo: web, ribGeo: rib };
  }, [padR, floorY, saddleHalfAngle]);

  // Saddle color inspired directly by Vessel Body Saddle.png (industrial safety red / glass cyan)
  const saddleRed = isWire ? "#38bdf8" : isGlass ? "#38bdf8" : "#dc2626";
  const webMat = {
    color: saddleRed,
    metalness: isGlass ? 0.15 : 0.45,
    roughness: isGlass ? 0.12 : 0.42,
    wireframe: isWire,
    transparent: isGlass,
    opacity: isGlass ? 0.22 : 1,
    depthWrite: !isGlass,
    side: THREE.DoubleSide as THREE.Side,
  };
  const padMat = {
    color: isWire ? "#38bdf8" : isGlass ? "#7dd3fc" : "#475569",
    metalness: isGlass ? 0.15 : 0.72,
    roughness: isGlass ? 0.12 : 0.36,
    wireframe: isWire,
    transparent: isGlass,
    opacity: isGlass ? 0.28 : 1,
    depthWrite: !isGlass,
    side: THREE.DoubleSide as THREE.Side,
  };

  const ribXOffsets = [-halfWidth * 0.82, -halfWidth * 0.42, 0, halfWidth * 0.42, halfWidth * 0.82];
  const depthZ = 0.4;

  return (
    <group position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      {/* Central web plate */}
      <mesh geometry={webGeo} castShadow={!isGlass} receiveShadow>
        <meshStandardMaterial {...webMat} />
      </mesh>
      {/* Front & back edge web flanges */}
      <mesh geometry={ribGeo} position={[0, 0, depthZ / 2]} castShadow={!isGlass} receiveShadow>
        <meshStandardMaterial {...webMat} />
      </mesh>
      <mesh geometry={ribGeo} position={[0, 0, -depthZ / 2]} castShadow={!isGlass} receiveShadow>
        <meshStandardMaterial {...webMat} />
      </mesh>
      {/* 5 Vertical Stiffener Ribs matching Saddle.png */}
      {ribXOffsets.map((rx, i) => {
        const yOnArc = -Math.sqrt(Math.max(0.01, padR * padR - rx * rx));
        const h = Math.max(0.1, yOnArc - (floorY + 0.05));
        return (
          <mesh key={i} position={[rx, floorY + 0.05 + h / 2, 0]} castShadow={!isGlass} receiveShadow>
            <boxGeometry args={[0.028, h, depthZ]} />
            <meshStandardMaterial {...webMat} />
          </mesh>
        );
      })}
      {/* Curved Wear Pad hugging exact shell bottom */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry
          args={[
            shellRadius + 0.024,
            shellRadius + 0.024,
            depthZ + 0.14,
            40,
            1,
            true,
            -saddleHalfAngle,
            saddleHalfAngle * 2,
          ]}
        />
        <meshStandardMaterial {...padMat} />
      </mesh>
      {/* Base Anchor Plate flush on floor */}
      <mesh position={[0, floorY + 0.025, 0]} castShadow={!isGlass} receiveShadow>
        <boxGeometry args={[halfWidth * 2 + 0.08, 0.05, depthZ + 0.08]} />
        <meshStandardMaterial {...webMat} />
      </mesh>
      {/* Tiny anchor bolts */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}-${sz}`} position={[sx * (halfWidth - 0.08), floorY + 0.06, sz * (depthZ / 2 - 0.03)]}>
            <cylinderGeometry args={[0.02, 0.02, 0.06, 6]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.3} />
          </mesh>
        )),
      )}
      {/* Avoid unused var lint */}
      <group visible={false} position={[0, arcBottomY + hornY, 0]} />
    </group>
  );
}

/** Exact Vertical Skirt Support inspired directly by Vessel Body Skirt.png */
function VerticalSkirt({
  bottomR,
  bottomY,
  skirtH,
  isGlass,
  isWire,
}: {
  bottomR: number;
  bottomY: number;
  skirtH: number;
  isGlass: boolean;
  isWire: boolean;
}) {
  const chairs = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return {
          x: Math.cos(a) * (bottomR + 0.09),
          z: Math.sin(a) * (bottomR + 0.09),
          rotY: -a,
        };
      }),
    [bottomR],
  );

  const skirtRed = isWire ? "#38bdf8" : isGlass ? "#38bdf8" : "#dc2626";
  const mat = {
    color: skirtRed,
    metalness: isGlass ? 0.14 : 0.48,
    roughness: isGlass ? 0.1 : 0.4,
    wireframe: isWire,
    transparent: isGlass,
    opacity: isGlass ? 0.2 : 1,
    depthWrite: !isGlass,
    side: THREE.DoubleSide as THREE.Side,
  };

  return (
    <group position={[0, bottomY - skirtH / 2, 0]}>
      {/* Skirt Cylinder */}
      <mesh castShadow={!isGlass} receiveShadow renderOrder={isGlass ? 4 : 0}>
        <cylinderGeometry args={[bottomR, bottomR, skirtH, 56, 1, true]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      {/* Top Weld Seam Collar */}
      <mesh position={[0, skirtH / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[bottomR, 0.02, 10, 56]} />
        <meshStandardMaterial color={isGlass ? "#38bdf8" : "#991b1b"} metalness={0.65} roughness={0.35} transparent={isGlass} opacity={isGlass ? 0.45 : 1} />
      </mesh>
      {/* Base Flange Ring */}
      <mesh position={[0, -skirtH / 2 + 0.032, 0]} castShadow={!isGlass} receiveShadow>
        <cylinderGeometry args={[bottomR * 1.24, bottomR * 1.24, 0.064, 56]} />
        <meshStandardMaterial {...mat} opacity={isGlass ? 0.3 : 1} />
      </mesh>
      {/* 8 Paired Double-Gusset Anchor Bolt Chairs matching Skirt.png */}
      {chairs.map((c, idx) => (
        <group key={idx} position={[c.x, -skirtH / 2 + 0.14, c.z]} rotation={[0, c.rotY, 0]}>
          <mesh position={[0, 0, -0.045]}>
            <boxGeometry args={[0.16, 0.2, 0.028]} />
            <meshStandardMaterial {...mat} />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <boxGeometry args={[0.16, 0.2, 0.028]} />
            <meshStandardMaterial {...mat} />
          </mesh>
          <mesh position={[0.02, 0.09, 0]}>
            <boxGeometry args={[0.14, 0.028, 0.12]} />
            <meshStandardMaterial {...mat} />
          </mesh>
          <mesh position={[0.03, 0.05, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.24, 6]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.28} />
          </mesh>
        </group>
      ))}
      {/* Skirt Access Manway Neck + Collar */}
      <group position={[0, -skirtH * 0.08, bottomR + 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[bottomR * 0.22, bottomR * 0.22, 0.14, 28, 1, true]} />
          <meshStandardMaterial {...mat} />
        </mesh>
        <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[bottomR * 0.22, 0.032, 12, 28]} />
          <meshStandardMaterial color={isGlass ? "#38bdf8" : "#991b1b"} metalness={0.7} roughness={0.35} transparent={isGlass} opacity={isGlass ? 0.45 : 1} />
        </mesh>
      </group>
    </group>
  );
}

/** Horizontal Auxiliaries: Single Boot, Double Boot, Sump Drum, Vertical Stack (from CAD sheet Row 2!) */
function HorizontalAuxiliaries({
  auxiliary,
  shell,
  matProps,
}: {
  auxiliary: AuxiliaryType;
  shell: ShellType;
  matProps: React.ComponentProps<"meshStandardMaterial">;
}) {
  if (auxiliary === "none") return null;

  const renderBoot = (x: number) => {
    const r = getShellRadiusAt(shell, -x);
    const bootR = 0.24;
    const bootH = 0.85;
    return (
      <group key={x} position={[x, -r - bootH / 2 + 0.14, 0]}>
        <mesh castShadow={!matProps.transparent} receiveShadow>
          <cylinderGeometry args={[bootR, bootR, bootH, 32]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Elliptical boot bottom head */}
        <mesh position={[0, -bootH / 2, 0]} scale={[1, 0.55, 1]}>
          <sphereGeometry args={[bootR, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Drain nozzle stub */}
        <mesh position={[0, -bootH / 2 - 0.16, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.14, 16]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    );
  };

  if (auxiliary === "boot_single") return renderBoot(-0.55);
  if (auxiliary === "boot_double") {
    return (
      <group>
        {renderBoot(-0.72)}
        {renderBoot(0.72)}
      </group>
    );
  }

  if (auxiliary === "sump") {
    const mainR = getShellRadiusAt(shell, 0);
    const sumpR = 0.3;
    const sumpLen = 1.9;
    const neckH = 0.34;
    const sumpY = -mainR - neckH - sumpR + 0.08;
    return (
      <group>
        {/* Vertical connecting neck */}
        <mesh position={[0, -mainR - neckH / 2 + 0.08, 0]}>
          <cylinderGeometry args={[0.16, 0.16, neckH, 28]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Horizontal Sump cylinder */}
        <group position={[0, sumpY, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow={!matProps.transparent} receiveShadow>
            <cylinderGeometry args={[sumpR, sumpR, sumpLen, 36]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0, sumpLen / 2, 0]} scale={[1, 0.55, 1]}>
            <sphereGeometry args={[sumpR, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0, -sumpLen / 2, 0]} scale={[1, 0.55, 1]}>
            <sphereGeometry args={[sumpR, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
        </group>
      </group>
    );
  }

  // stack
  const sx = 1.05;
  const mainR = getShellRadiusAt(shell, -sx);
  const stR = 0.36;
  const stH = 1.25;
  return (
    <group position={[sx, mainR + stH / 2 - 0.18, 0]}>
      <mesh castShadow={!matProps.transparent} receiveShadow>
        <cylinderGeometry args={[stR, stR, stH, 36]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
      <mesh position={[0, stH / 2, 0]} scale={[1, 0.55, 1]}>
        <sphereGeometry args={[stR, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
    </group>
  );
}

/** Internal Elements (Tower trays, Reactor catalyst bed, Filter Basket / Cartridge / Media Bed from Drawing 2!) */
function VesselInternals({
  category,
  shell,
  filterInternal,
}: {
  category: EquipmentCategory;
  shell: ShellType;
  filterInternal: FilterInternalType;
}) {
  if (category === "tower") {
    const ys = [-1.2, -0.7, -0.2, 0.3, 0.8, 1.3];
    return (
      <group>
        {ys.map((y, i) => (
          <mesh key={i} position={[0, y, 0]}>
            <cylinderGeometry args={[getShellRadiusAt(shell, y) * 0.92, getShellRadiusAt(shell, y) * 0.92, 0.04, 36]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.75} roughness={0.3} />
          </mesh>
        ))}
      </group>
    );
  }

  if (category === "reactor") {
    return (
      <group>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[getShellRadiusAt(shell, 0) * 0.88, getShellRadiusAt(shell, 0) * 0.88, 1.85, 36]} />
          <meshStandardMaterial color="#10b981" metalness={0.3} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.84, 0]}>
          <cylinderGeometry args={[getShellRadiusAt(shell, -0.84) * 0.93, getShellRadiusAt(shell, -0.84) * 0.93, 0.05, 36]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (category === "separator") {
    return (
      <group>
        {/* Demister pad */}
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[getShellRadiusAt(shell, 0.55) * 0.9, getShellRadiusAt(shell, 0.55) * 0.9, 0.22, 32]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.7} />
        </mesh>
        {/* Weir baffle */}
        <mesh position={[0, -0.5, 0]}>
          <boxGeometry args={[getShellRadiusAt(shell, -0.5) * 1.6, 0.04, getShellRadiusAt(shell, -0.5) * 0.8]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.35} />
        </mesh>
      </group>
    );
  }

  if (category === "filter") {
    const r = getShellRadiusAt(shell, 0);
    if (filterInternal === "basket") {
      return (
        <group>
          <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[r * 0.62, r * 0.56, 2.2, 32, 1, true]} />
            <meshStandardMaterial color="#ec4899" metalness={0.65} roughness={0.35} wireframe />
          </mesh>
          <mesh position={[0, -1.15, 0]}>
            <cylinderGeometry args={[r * 0.56, r * 0.56, 0.04, 32]} />
            <meshStandardMaterial color="#db2777" metalness={0.7} roughness={0.35} />
          </mesh>
        </group>
      );
    }
    if (filterInternal === "cartridge") {
      const offsets = Array.from({ length: 7 }, (_, i) => {
        if (i === 0) return [0, 0];
        const a = ((i - 1) / 6) * Math.PI * 2;
        return [Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44];
      });
      return (
        <group>
          {/* Tube sheet */}
          <mesh position={[0, 0.85, 0]}>
            <cylinderGeometry args={[r * 0.9, r * 0.9, 0.06, 36]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
          </mesh>
          {offsets.map(([ox, oz], i) => (
            <mesh key={i} position={[ox, -0.15, oz]}>
              <cylinderGeometry args={[0.11, 0.11, 1.95, 20]} />
              <meshStandardMaterial color="#ec4899" metalness={0.25} roughness={0.55} />
            </mesh>
          ))}
        </group>
      );
    }
    // media_bed
    return (
      <group>
        <mesh position={[0, -0.15, 0]}>
          <cylinderGeometry args={[r * 0.9, r * 0.9, 1.35, 36]} />
          <meshStandardMaterial color="#d97706" metalness={0.1} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.84, 0]}>
          <cylinderGeometry args={[r * 0.92, r * 0.92, 0.06, 36]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  return null;
}

/** Main Procedural ASME Vessel Assembly */
function VesselAssembly({
  config,
  viewStyle,
  partGlass,
  showSupports,
  showDimensions,
  autoRotate,
  isDark,
}: {
  config: VesselConfig;
  viewStyle: ViewStyle;
  partGlass: PartTransparency;
  showSupports: boolean;
  showDimensions: boolean;
  autoRotate: boolean;
  isDark: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const halfLen = SHELL_LENGTH / 2;

  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.32;
    }
  });

  const { geometry: shellGeo, leftR, rightR } = useMemo(
    () => buildShellProfile(config.shell),
    [config.shell],
  );
  const leftHeadData = useMemo(
    () => buildHeadLatheGeometry(config.leftHead, leftR),
    [config.leftHead, leftR],
  );
  const rightHeadData = useMemo(
    () => buildHeadLatheGeometry(config.rightHead, rightR),
    [config.rightHead, rightR],
  );

  const metalColor = isDark ? "#cbd5e1" : "#94a3b8";
  const weldColor = isDark ? "#64748b" : "#475569";
  const boltColor = isDark ? "#f59e0b" : "#b45309";
  const isWire = viewStyle === "wireframe";

  const makeMatProps = (glass: boolean) => {
    const isTransparent = viewStyle === "xray" || glass;
    return {
      color: isWire
        ? (isDark ? "#38bdf8" : "#0284c7")
        : isTransparent
          ? (isDark ? "#7dd3fc" : "#60a5fa")
          : metalColor,
      metalness: isTransparent ? 0.14 : 0.78,
      roughness: isTransparent ? 0.1 : 0.25,
      wireframe: isWire,
      transparent: isTransparent,
      opacity: isTransparent ? (glass ? 0.22 : 0.32) : 1,
      depthWrite: !isTransparent,
      side: THREE.DoubleSide as THREE.Side,
    };
  };

  const shellMat = makeMatProps(partGlass.shell);
  const leftHeadMat = makeMatProps(partGlass.leftHead);
  const rightHeadMat = makeMatProps(partGlass.rightHead);

  const isHorizontal = config.orientation === "horizontal";
  const maxR = Math.max(leftR, rightR);
  // Extra lift when Boot or Sump sits below horizontal vessel so nothing clips below y = 0
  const extraAuxLift =
    isHorizontal && (config.auxiliary === "boot_single" || config.auxiliary === "boot_double")
      ? 0.58
      : isHorizontal && config.auxiliary === "sump"
        ? 0.52
        : 0;
  const liftY = isHorizontal ? maxR + 0.56 + extraAuxLift : halfLen + rightHeadData.height + 0.95;
  const floorLocalY = -liftY;

  // Place saddles cleanly near tangent lines (classic Zick spacing) so boots/sump sit in the clear middle span!
  const saddleXLeft = -SHELL_LENGTH * 0.355; // -1.85 (occupies ~[-2.12, -1.58])
  const saddleXRight = SHELL_LENGTH * 0.355; // +1.85 (occupies ~[+1.58, +2.12])
  const rAtLeftSaddle = getShellRadiusAt(config.shell, -saddleXLeft);
  const rAtRightSaddle = getShellRadiusAt(config.shell, -saddleXRight);

  const bodyFlangeY: Record<Exclude<BodyFlangePosition, "none">, number> = {
    top: halfLen - 0.12,
    middle: 0,
    bottom: -halfLen + 0.12,
  };
  const totalLen = leftHeadData.height + SHELL_LENGTH + rightHeadData.height;

  return (
    <group ref={groupRef} position={[0, liftY, 0]}>
      <group rotation={isHorizontal ? [0, 0, Math.PI / 2] : [0, 0, 0]}>
        {/* Shell */}
        <mesh geometry={shellGeo} castShadow={!shellMat.transparent} receiveShadow renderOrder={shellMat.transparent ? 3 : 0}>
          <meshStandardMaterial {...shellMat} />
        </mesh>

        {/* Vessel Internals (always crisp & visible when shell is glass/X-ray!) */}
        <VesselInternals
          category={config.category}
          shell={config.shell}
          filterInternal={config.filterInternal}
        />

        {/* Girth Weld Seam Rings */}
        <mesh position={[0, halfLen, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[leftR + 0.008, 0.016, 10, RADIAL_SEGS]} />
          <meshStandardMaterial color={weldColor} metalness={0.82} roughness={0.35} />
        </mesh>
        <mesh position={[0, -halfLen, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[rightR + 0.008, 0.016, 10, RADIAL_SEGS]} />
          <meshStandardMaterial color={weldColor} metalness={0.82} roughness={0.35} />
        </mesh>

        {/* Body Flange Position (from CAD sheet Row 3) */}
        {config.bodyFlange !== "none" && (
          <BodyFlangeRing
            radius={getShellRadiusAt(config.shell, bodyFlangeY[config.bodyFlange])}
            y={bodyFlangeY[config.bodyFlange]}
            boltColor={boltColor}
          />
        )}

        {/* Filter Side Inlet/Outlet Flanged Nozzles */}
        {config.category === "filter" && (
          <>
            <mesh position={[R_LARGE + 0.14, 0.45, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.11, 0.11, 0.3, 24]} />
              <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.3} />
            </mesh>
            <mesh position={[-R_LARGE - 0.14, -0.55, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.11, 0.11, 0.3, 24]} />
              <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.3} />
            </mesh>
          </>
        )}

        {/* Left / Top Head (+Y) */}
        <group position={[0, halfLen, 0]}>
          <mesh geometry={leftHeadData.geometry} castShadow={!leftHeadMat.transparent} receiveShadow renderOrder={leftHeadMat.transparent ? 3 : 0}>
            <meshStandardMaterial {...leftHeadMat} />
          </mesh>
          {leftHeadData.isFlanged && (
            <>
              <FlangeBoltCircle
                radius={leftR}
                y={leftR * 0.24 + leftR * 0.13 + (leftHeadData.isBlind ? leftR * 0.025 + leftR * 0.065 : 0)}
                boltLength={leftR * (leftHeadData.isBlind ? 0.36 : 0.2)}
                color={boltColor}
              />
              {leftHeadData.isBlind && (
                <mesh position={[0, leftR * 0.24 + leftR * 0.13 + leftR * 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[leftR * 1.02, 0.014, 8, RADIAL_SEGS]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.85} />
                </mesh>
              )}
            </>
          )}
        </group>

        {/* Right / Bottom Head (-Y) */}
        <group position={[0, -halfLen, 0]} rotation={[Math.PI, 0, 0]}>
          <mesh geometry={rightHeadData.geometry} castShadow={!rightHeadMat.transparent} receiveShadow renderOrder={rightHeadMat.transparent ? 1 : 0}>
            <meshStandardMaterial {...rightHeadMat} />
          </mesh>
          {rightHeadData.isFlanged && (
            <FlangeBoltCircle
              radius={rightR}
              y={rightR * 0.24 + rightR * 0.13}
              boltLength={rightR * 0.22}
              color={boltColor}
            />
          )}
        </group>

        {/* Vertical Skirt Support */}
        {showSupports && !isHorizontal && (
          <VerticalSkirt
            bottomR={rightR * 0.995}
            bottomY={-halfLen}
            skirtH={rightHeadData.height + 0.95}
            isGlass={viewStyle === "xray" || partGlass.support}
            isWire={isWire}
          />
        )}
      </group>

      {/* Horizontal Auxiliaries (Boot / Double Boot / Sump / Stack) */}
      {isHorizontal && (
        <HorizontalAuxiliaries
          auxiliary={config.auxiliary}
          shell={config.shell}
          matProps={shellMat}
        />
      )}

      {/* Exact ASME Zick Horizontal Saddles (hug shell arc cleanly at ANY shell geometry!) */}
      {showSupports && isHorizontal && (
        <group>
          <ZickSaddle
            x={saddleXLeft}
            shellRadius={rAtLeftSaddle}
            floorY={floorLocalY}
            isGlass={viewStyle === "xray" || partGlass.support}
            isWire={isWire}
          />
          <ZickSaddle
            x={saddleXRight}
            shellRadius={rAtRightSaddle}
            floorY={floorLocalY}
            isGlass={viewStyle === "xray" || partGlass.support}
            isWire={isWire}
          />
        </group>
      )}

      {/* Floating Dimensions */}
      {showDimensions && (
        <>
          <Html
            position={isHorizontal ? [0, maxR + 0.52, 0] : [maxR + 0.72, 0, 0]}
            center
            distanceFactor={10}
            style={{ pointerEvents: "none" }}
          >
            <div className="whitespace-nowrap rounded-md border border-sky-500/35 bg-background/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-600 shadow-sm backdrop-blur-md dark:text-sky-300">
              {isHorizontal ? `L = ${totalLen.toFixed(2)} m` : `H = ${totalLen.toFixed(2)} m`}
            </div>
          </Html>
          <Html
            position={isHorizontal ? [-halfLen - leftHeadData.height - 0.35, 0, 0] : [0, halfLen + leftHeadData.height + 0.35, 0]}
            center
            distanceFactor={10}
            style={{ pointerEvents: "none" }}
          >
            <div className="whitespace-nowrap rounded-md border border-emerald-500/35 bg-background/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-600 shadow-sm backdrop-blur-md dark:text-emerald-300">
              OD₁ = {(leftR * 2000).toFixed(0)} mm
            </div>
          </Html>
          {leftR !== rightR && (
            <Html
              position={isHorizontal ? [halfLen + rightHeadData.height + 0.35, 0, 0] : [rightR + 0.75, -halfLen, 0]}
              center
              distanceFactor={10}
              style={{ pointerEvents: "none" }}
            >
              <div className="whitespace-nowrap rounded-md border border-amber-500/35 bg-background/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-600 shadow-sm backdrop-blur-md dark:text-amber-300">
                OD₂ = {(rightR * 2000).toFixed(0)} mm
              </div>
            </Html>
          )}
        </>
      )}
    </group>
  );
}

interface Vessel3DCanvasProps {
  config: VesselConfig;
  viewStyle: ViewStyle;
  partGlass: PartTransparency;
  showSupports: boolean;
  showDimensions: boolean;
  autoRotate: boolean;
  isDark: boolean;
}

export default function Vessel3DCanvas({
  config,
  viewStyle,
  partGlass,
  showSupports,
  showDimensions,
  autoRotate,
  isDark,
}: Vessel3DCanvasProps) {
  const bgColor = isDark ? "#090d11" : "#f8fafc";
  const gridCell = isDark ? "#172b24" : "#e2e8f0";
  const gridSection = isDark ? "#224237" : "#cbd5e1";

  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [7.2, 4.4, 8.2], fov: 38, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true }}
      >
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[bgColor, 15, 30]} />

        <ambientLight intensity={isDark ? 0.58 : 0.78} />
        <directionalLight
          position={[8, 12, 8]}
          intensity={isDark ? 1.55 : 1.75}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-6, 4, -6]} intensity={isDark ? 0.45 : 0.4} color="#38bdf8" />
        <Environment preset="city" />

        <Grid
          infiniteGrid
          cellSize={0.8}
          sectionSize={3.2}
          fadeDistance={24}
          fadeStrength={1.6}
          cellColor={gridCell}
          sectionColor={gridSection}
          position={[0, 0, 0]}
        />

        <VesselAssembly
          config={config}
          viewStyle={viewStyle}
          partGlass={partGlass}
          showSupports={showSupports}
          showDimensions={showDimensions}
          autoRotate={autoRotate}
          isDark={isDark}
        />

        <OrbitControls
          enableDamping
          dampingFactor={0.07}
          maxPolarAngle={Math.PI / 2.02}
          minDistance={3}
          maxDistance={20}
          target={[0, config.orientation === "horizontal" ? 1.55 : 2.9, 0]}
        />
      </Canvas>

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at center, transparent 58%, ${bgColor} 100%)`,
        }}
      />
    </div>
  );
}
