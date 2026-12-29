"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Grid, Html, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import type { TwinMachine } from "./data/machines";

/** Smooth one-shot camera focus transition that yields immediately to user drag/zoom */
function CameraFocusRig({
  targetPos,
  targetZoom,
}: {
  targetPos: [number, number, number];
  targetZoom: number;
}) {
  const { camera, controls } = useThree();
  const goalPos = useMemo(() => new THREE.Vector3(...targetPos), [targetPos[0], targetPos[1], targetPos[2]]);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
  }, [goalPos, targetZoom]);

  useFrame(() => {
    if (!activeRef.current) return;
    const ctrl = controls as OrbitControlsImpl | null;
    if (ctrl) {
      ctrl.target.lerp(goalPos, 0.1);
      ctrl.update();
    }
    const ortho = camera as THREE.OrthographicCamera;
    if (typeof ortho.zoom === "number") {
      ortho.zoom = THREE.MathUtils.lerp(ortho.zoom, targetZoom, 0.1);
      ortho.updateProjectionMatrix();
    }
    const targetDone = !ctrl || ctrl.target.distanceTo(goalPos) < 0.03;
    const zoomDone = typeof ortho.zoom !== "number" || Math.abs(ortho.zoom - targetZoom) < 0.2;
    if (targetDone && zoomDone) {
      activeRef.current = false;
    }
  });

  return null;
}

function CircularMiniGauge({ value, color }: { value: number; color: string }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(0, Math.min(100, value)) / 100) * c;
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" className="shrink-0">
      <circle cx="12" cy="12" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.4" />
      <circle
        cx="12"
        cy="12"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 12 12)"
      />
      <text x="12" y="14.5" textAnchor="middle" fill="#f8fafc" fontSize="6.5" fontWeight="700">
        {value}%
      </text>
    </svg>
  );
}

/** Realistic V-Wire Screen Winding Machine with FIXED welding head, moving front pulling chuck on rails,
 *  support rods pulled from behind the head, and side-fed helical V-wire welded at the fixed head. */
function WindingMachineModel({
  isRepair,
  selected,
  screenRadius = 0.24,
}: {
  isRepair: boolean;
  selected: boolean;
  screenRadius?: number;
}) {
  const pullGroupRef = useRef<THREE.Group>(null);
  const cageRotateRef = useRef<THREE.Group>(null);
  const helixWrapRef = useRef<THREE.Group>(null);
  const sparkRef = useRef<THREE.Mesh>(null);
  const spoolRef = useRef<THREE.Mesh>(null);
  const orange = "#d95f18";
  const steel = "#cbd5e1";
  const darkMetal = "#1e293b";
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.22 : selected ? 0.12 : 0;

  const WELD_HEAD_X = 0.88; // Fixed welding head moved further back on the rails
  const CHUCK_START_X = -1.08; // Starts inside rails [-1.97, +1.97]
  const PULL_STROKE = 0.62; // Max chuck position: -1.70 (stays well inside rails)

  const rodCount = screenRadius > 0.28 ? 16 : screenRadius > 0.22 ? 12 : 10;
  const rodAngles = useMemo(
    () => Array.from({ length: rodCount }, (_, i) => (i * Math.PI * 2) / rodCount),
    [rodCount]
  );

  // Unit-length dense helical V-wire (from x = 0 to x = -1), scaled dynamically between WELD_HEAD_X and moving chuck
  const helixGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 42;
    const r = screenRadius + 0.022;
    const segs = turns * 10;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = -t; // 0 at welding head -> -1 toward front chuck
      const angle = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(x, Math.cos(angle) * r, Math.sin(angle) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, segs, 0.011, 5, false);
  }, [screenRadius]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (!isRepair) {
      const pull = (t * 0.2) % PULL_STROKE;
      const chuckX = CHUCK_START_X - pull; // strictly stays in [-1.70, -1.08]
      const screenLen = WELD_HEAD_X - chuckX; // distance from weld head to chuck
      if (pullGroupRef.current) pullGroupRef.current.position.x = chuckX;
      if (cageRotateRef.current) cageRotateRef.current.rotation.x = t * 1.6;
      if (helixWrapRef.current) {
        helixWrapRef.current.scale.x = screenLen;
        helixWrapRef.current.rotation.x = t * 1.6;
      }
      if (spoolRef.current) spoolRef.current.rotation.x = t * 2.2;
      if (sparkRef.current) {
        const pulse = Math.sin(t * 28) > 0.1;
        sparkRef.current.visible = pulse;
        const s = pulse ? 0.75 + Math.random() * 0.55 : 0.1;
        sparkRef.current.scale.set(s, s, s);
      }
    } else if (sparkRef.current) {
      sparkRef.current.visible = false;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* 4 Orange Support Legs */}
      {[-1.55, -0.5, 0.55, 1.55].map((x) => (
        <group key={x} position={[x, 0.19, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.22, 0.38, 0.62]} />
            <meshStandardMaterial color={orange} metalness={0.45} roughness={0.4} emissive={glow} emissiveIntensity={glowInt} />
          </mesh>
          <mesh position={[0, -0.17, 0]}>
            <boxGeometry args={[0.34, 0.04, 0.74]} />
            <meshStandardMaterial color={darkMetal} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Main Long Orange Bed */}
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.95, 0.3, 0.7]} />
        <meshStandardMaterial color={orange} metalness={0.45} roughness={0.38} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      {/* Twin Linear Rails */}
      {[-0.22, 0.22].map((z) => (
        <mesh key={z} position={[0, 0.69, z]}>
          <boxGeometry args={[3.86, 0.045, 0.055]} />
          <meshStandardMaterial color={steel} metalness={0.9} roughness={0.2} />
        </mesh>
      ))}

      {/* MOVING Front Tailstock Chuck (strictly clamped inside the bed rails [-1.70, -1.08]) */}
      <group ref={pullGroupRef} position={[CHUCK_START_X, 0, 0]}>
        <group position={[0, 0.94, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.34, 0.44, 0.58]} />
            <meshStandardMaterial color={orange} metalness={0.45} roughness={0.4} />
          </mesh>
          <mesh position={[0.14, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[screenRadius + 0.07, screenRadius + 0.07, 0.12, 22]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>

        {/* ONE-PIECE continuous bare support rods & mandrel attached to chuck, running through & behind the weld head */}
        <group ref={cageRotateRef} position={[0, 1.08, 0]}>
          {/* Front end flange holding the circular rods */}
          <mesh position={[0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[screenRadius + 0.03, screenRadius + 0.03, 0.07, 24]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
          </mesh>
          {/* Central mandrel */}
          <mesh position={[1.45, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 2.7, 14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.22} />
          </mesh>
          {/* Continuous longitudinal support rods rotating together behind & inside the weld head */}
          {rodAngles.map((a, idx) => (
            <mesh
              key={idx}
              position={[1.45, Math.cos(a) * screenRadius, Math.sin(a) * screenRadius]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.013, 0.013, 2.68, 6]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Dense helical V-wire pinned EXACTLY from the fixed weld head (WELD_HEAD_X) to the moving front chuck — ZERO bare rods in front! */}
      <group
        ref={helixWrapRef}
        position={[WELD_HEAD_X, 1.08, 0]}
        scale={[WELD_HEAD_X - CHUCK_START_X, 1, 1]}
      >
        <mesh geometry={helixGeo}>
          <meshStandardMaterial color="#f1f5f9" metalness={0.95} roughness={0.15} />
        </mesh>
      </group>

      {/* FIXED Welding & Winding Head Portal seated DIRECTLY on the twin rails at WELD_HEAD_X */}
      <group position={[WELD_HEAD_X, 0.71, 0]}>
        {/* Lower saddle block seated firmly on top of both linear rails (z = ±0.22) */}
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.74, 0.16, 0.72]} />
          <meshStandardMaterial color={darkMetal} metalness={0.8} roughness={0.32} />
        </mesh>

        {/* Left & Right upright gantry cheeks straddling the rod cage */}
        {[-0.38, 0.38].map((z) => (
          <mesh key={z} position={[0, 0.48, z]} castShadow>
            <boxGeometry args={[0.56, 0.78, 0.12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.36} emissive={glow} emissiveIntensity={glowInt * 0.5} />
          </mesh>
        ))}

        {/* Top gantry bridge spanning across the rails above the rods */}
        <mesh position={[0, 0.88, 0]} castShadow>
          <boxGeometry args={[0.64, 0.18, 0.88]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.36} emissive={glow} emissiveIntensity={glowInt * 0.5} />
        </mesh>

        {/* Hollow circular chuck / weld ring centered on the rod axis */}
        <mesh position={[0, 0.37, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[screenRadius + 0.085, 0.065, 14, 28]} />
          <meshStandardMaterial color={orange} metalness={0.5} roughness={0.35} emissive={glow} emissiveIntensity={glowInt} />
        </mesh>
        <mesh position={[-0.24, 0.37, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[screenRadius + 0.045, 0.032, 10, 24]} />
          <meshStandardMaterial color={darkMetal} metalness={0.85} roughness={0.28} />
        </mesh>

        {/* Top pneumatic press cylinder */}
        <mesh position={[0, 1.22, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.52, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Side V-wire feed spool — AXIS PARALLEL to the screen cylinder (X axis) */}
        <group position={[0, 0.37, 0.72]}>
          <mesh ref={spoolRef} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.16, 20]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Spool flanges */}
          {[-0.085, 0.085].map((fx) => (
            <mesh key={fx} position={[fx, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.23, 0.23, 0.018, 20]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
          {/* Wire strand feeding tangentially from the spool straight into the weld point */}
          <mesh position={[-0.06, 0.06, -0.34]} rotation={[1.38, 0, 0]}>
            <cylinderGeometry args={[0.009, 0.009, 0.68, 6]} />
            <meshBasicMaterial color="#e2e8f0" />
          </mesh>
        </group>

        {/* Fixed copper welding electrode tip pressing down on the emerging helix */}
        <mesh position={[0, 0.5 + screenRadius + 0.08, 0]}>
          <cylinderGeometry args={[0.045, 0.02, 0.26, 12]} />
          <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.25} />
        </mesh>
        {/* Live welding spark flash right where wire welds onto the rods emerging from the head */}
        <mesh ref={sparkRef} position={[-0.08, 0.37 + screenRadius + 0.03, 0]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>

        {/* Swinging Blue CNC Pendant Control Box */}
        <group position={[0.48, 0.96, -0.25]}>
          <mesh position={[-0.22, 0.02, 0]}>
            <boxGeometry args={[0.4, 0.07, 0.07]} />
            <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[0.38, 0.38, 0.16]} />
            <meshStandardMaterial color="#1e3a5f" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.16, 0.085]}>
            <planeGeometry args={[0.26, 0.18]} />
            <meshBasicMaterial color={isRepair ? "#f97316" : "#38bdf8"} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Realistic EUROMAC MTX6 CNC Punch Machine with sliding metal sheet & punched holes pattern */
function PunchMachineModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const headRef = useRef<THREE.Mesh>(null);
  const sheetRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.Mesh>(null);
  const blue = "#0ea5e9";
  const whiteShroud = "#e2e8f0";
  const brushTable = "#181d22";
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.22 : selected ? 0.12 : 0;

  const holes = useMemo(() => {
    const arr: [number, number][] = [];
    for (let r = -2; r <= 2; r++) {
      for (let c = -3; c <= 3; c++) {
        arr.push([c * 0.22, r * 0.22]);
      }
    }
    return arr;
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (!isRepair) {
      const cycle = Math.sin(t * 5);
      if (headRef.current) headRef.current.position.y = 1.15 - Math.max(0, cycle) * 0.12;
      if (flashRef.current) flashRef.current.visible = cycle > 0.92;
      if (sheetRef.current) {
        sheetRef.current.position.x = -0.35 + Math.sin(t * 0.55) * 0.48;
        sheetRef.current.position.z = 0.28 + Math.cos(t * 0.35) * 0.22;
      }
    } else if (flashRef.current) {
      flashRef.current.visible = false;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Sky-Blue Rear Base Pedestal */}
      <mesh position={[0, 0.48, -0.55]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.96, 1.45]} />
        <meshStandardMaterial color={blue} metalness={0.45} roughness={0.38} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      <mesh position={[-0.35, 0.36, 0.55]} castShadow>
        <boxGeometry args={[0.76, 0.72, 0.72]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Wide Black Brush Table Deck + Aluminum Trim */}
      <mesh position={[0, 0.88, 0.25]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.12, 2.25]} />
        <meshStandardMaterial color={brushTable} metalness={0.3} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.88, 1.4]}>
        <boxGeometry args={[3.44, 0.14, 0.06]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.28} />
      </mesh>
      {[-1.25, 1.25].map((x) => (
        <mesh key={x} position={[x, 0.48, 0.65]} rotation={[0.45, 0, x < 0 ? -0.35 : 0.35]}>
          <boxGeometry args={[0.08, 0.9, 0.08]} />
          <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
        </mesh>
      ))}

      {/* Sliding Stainless Metal Sheet with Punched Hole Matrix */}
      <group ref={sheetRef} position={[-0.35, 0.965, 0.28]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.75, 0.03, 1.18]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
        </mesh>
        {/* Punched dark holes array on the sheet */}
        {holes.map(([hx, hz], idx) => (
          <mesh key={idx} position={[hx, 0.017, hz]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.042, 10]} />
            <meshBasicMaterial color="#0b1117" />
          </mesh>
        ))}
        {/* Moving aluminum clamp rail gripping back edge of sheet */}
        <mesh position={[0, 0.06, -0.62]} castShadow>
          <boxGeometry args={[1.9, 0.1, 0.2]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.82} roughness={0.26} />
        </mesh>
      </group>

      {/* Iconic Blue C-Frame Upper Arm */}
      <mesh position={[0.45, 1.56, -0.62]} castShadow>
        <boxGeometry args={[1.38, 1.22, 1.15]} />
        <meshStandardMaterial color={blue} metalness={0.45} roughness={0.36} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      <mesh position={[0.08, 1.72, -0.1]} castShadow>
        <boxGeometry args={[1.05, 0.92, 1.48]} />
        <meshStandardMaterial color={blue} metalness={0.45} roughness={0.36} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>

      {/* Slanted White Turret Head Shroud */}
      <mesh position={[-0.35, 1.68, 0.38]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[0.96, 0.94, 0.98]} />
        <meshStandardMaterial color={whiteShroud} metalness={0.3} roughness={0.35} emissive={glow} emissiveIntensity={glowInt * 0.4} />
      </mesh>
      <mesh position={[-0.35, 1.38, 0.88]}>
        <boxGeometry args={[0.72, 0.05, 0.02]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>

      {/* Animated Circular Blue MTX6 Turret Head + Punch Hit Flash */}
      <mesh ref={headRef} position={[-0.35, 1.15, 0.32]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.28, 24]} />
        <meshStandardMaterial color="#0284c7" metalness={0.65} roughness={0.3} />
      </mesh>
      <mesh ref={flashRef} position={[-0.35, 0.99, 0.32]}>
        <cylinderGeometry args={[0.11, 0.11, 0.06, 12]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
    </group>
  );
}

/** Realistic Fiber Laser Engraving / Cutting Station */
function LaserMachineModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const beamRef = useRef<THREE.Mesh>(null);
  const dotRef = useRef<THREE.Mesh>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.25 : selected ? 0.14 : 0;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const on = !isRepair && Math.sin(t * 10) > -0.35;
    if (beamRef.current) beamRef.current.visible = on;
    if (dotRef.current) {
      dotRef.current.visible = on;
      dotRef.current.position.x = -0.45 + Math.sin(t * 3.5) * 0.18;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      <mesh position={[-0.45, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.16, 1.75]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.28} />
      </mesh>
      {[[-1.3, -0.72], [0.4, -0.72], [-1.3, 0.72], [0.4, 0.72]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.02, z]}>
          <cylinderGeometry args={[0.07, 0.07, 0.06, 12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[-0.45, 1.12, -0.58]} castShadow>
        <boxGeometry args={[0.38, 1.9, 0.34]} />
        <meshStandardMaterial color="#d4dce6" metalness={0.82} roughness={0.25} emissive={glow} emissiveIntensity={glowInt * 0.4} />
      </mesh>
      <group position={[-0.45, 2.16, -0.58]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.07, 20]} />
          <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.45} />
        </mesh>
        <mesh position={[0.16, 0.11, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.18, 10]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>
      <group position={[-0.45, 1.48, 0.08]}>
        <mesh position={[0, 0, -0.18]} castShadow>
          <boxGeometry args={[0.42, 0.4, 0.92]} />
          <meshStandardMaterial color="#1e3a8a" metalness={0.65} roughness={0.32} emissive={glow} emissiveIntensity={glowInt} />
        </mesh>
        <mesh position={[0, 0.02, 0.42]} castShadow>
          <boxGeometry args={[0.46, 0.42, 0.46]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.25, 0.42]} castShadow>
          <cylinderGeometry args={[0.16, 0.14, 0.12, 20]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh ref={beamRef} position={[0, -0.8, 0.42]}>
          <cylinderGeometry args={[0.014, 0.014, 1.05, 8]} />
          <meshBasicMaterial color="#4ade80" transparent opacity={0.9} />
        </mesh>
      </group>
      <mesh ref={dotRef} position={[-0.45, 0.2, 0.5]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshBasicMaterial color="#86efac" />
      </mesh>
      <group position={[1.15, 0.62, -0.25]}>
        <mesh castShadow>
          <boxGeometry args={[1.05, 1.24, 1.1]} />
          <meshStandardMaterial color="#1e3a8a" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.56]}>
          <boxGeometry args={[0.98, 1.16, 0.04]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.28} />
        </mesh>
        <mesh position={[-0.2, 0.36, 0.59]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.04, 12]} />
          <meshBasicMaterial color="#22c55e" />
        </mesh>
        <mesh position={[0.22, 0.36, 0.59]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.06, 14]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
      </group>
    </group>
  );
}

/** Photo-accurate CNC Hydraulic Press Brake (ESP-EQ-HPC-001 — white body, twin RED Y1/Y2 covers, red safety mesh fences, sheet bending & yellow pedal) */
function PressBrakeModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const ramRef = useRef<THREE.Group>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.2 : selected ? 0.1 : 0;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (ramRef.current && !isRepair) {
      ramRef.current.position.y = 1.24 - Math.abs(Math.sin(t * 1.15)) * 0.22;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Main white/light-gray rear body enclosure */}
      <mesh position={[0, 1.15, -0.32]} castShadow receiveShadow>
        <boxGeometry args={[2.95, 2.3, 0.85]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.35} roughness={0.42} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      {/* Lower white apron bed */}
      <mesh position={[0, 0.42, 0.14]} castShadow receiveShadow>
        <boxGeometry args={[2.95, 0.84, 0.56]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.35} roughness={0.42} />
      </mesh>
      {/* Dark lower die rail + stainless front support shelf */}
      <mesh position={[0, 0.89, 0.28]}>
        <boxGeometry args={[2.75, 0.1, 0.24]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.9, 0.58]} castShadow>
        <boxGeometry args={[1.45, 0.04, 0.52]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
      </mesh>
      {/* Moving upper bending ram beam + dark segmented punch clamps */}
      <group ref={ramRef} position={[0, 1.24, 0.22]}>
        <mesh castShadow>
          <boxGeometry args={[2.8, 0.42, 0.24]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.4} roughness={0.38} />
        </mesh>
        {[-1.1, -0.66, -0.22, 0.22, 0.66, 1.1].map((x) => (
          <mesh key={x} position={[x, -0.23, 0.06]}>
            <boxGeometry args={[0.36, 0.16, 0.14]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.28} />
          </mesh>
        ))}
      </group>
      {/* Iconic twin vertical RED cylinder covers (Y1 / Y2) */}
      {[-1.18, 1.18].map((x) => (
        <mesh key={x} position={[x, 1.72, 0.2]} castShadow>
          <boxGeometry args={[0.42, 1.18, 0.34]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.45} roughness={0.35} />
        </mesh>
      ))}
      {/* Red side safety mesh guard fences */}
      {[-1.62, 1.62].map((x) => (
        <mesh key={x} position={[x, 0.95, 0.38]}>
          <boxGeometry args={[0.04, 1.15, 0.95]} />
          <meshStandardMaterial color="#991b1b" metalness={0.6} roughness={0.4} wireframe />
        </mesh>
      ))}
      {/* Swinging CNC pendant arm + yellow foot pedal */}
      <mesh position={[1.55, 1.72, -0.05]}>
        <boxGeometry args={[0.48, 0.06, 0.06]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[1.76, 1.48, 0.15]} castShadow>
        <boxGeometry args={[0.38, 0.42, 0.16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[1.76, 1.54, 0.24]}>
        <planeGeometry args={[0.24, 0.18]} />
        <meshBasicMaterial color={isRepair ? "#f97316" : "#38bdf8"} />
      </mesh>
      <mesh position={[0.45, 0.08, 0.92]}>
        <boxGeometry args={[0.22, 0.14, 0.28]} />
        <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.45} />
      </mesh>
    </group>
  );
}

/** Photo-accurate Green C-Frame Eccentric Power Presses (BXP-50 red/blue motor, BXP-80 hazard/exposed yellow gear, BXP-100 yellow ram) */
function PowerPressModel({
  isRepair,
  selected,
  scale = 1,
  ramColor = "#eab308",
  bolsterLipColor = "#334155",
  motorColor = "#334155",
  hasExposedGear = false,
  phaseOffset = 0,
}: {
  isRepair: boolean;
  selected: boolean;
  scale?: number;
  ramColor?: string;
  bolsterLipColor?: string;
  motorColor?: string;
  hasExposedGear?: boolean;
  phaseOffset?: number;
}) {
  const wheelRef = useRef<THREE.Group>(null);
  const rightDiscRef = useRef<THREE.Group>(null);
  const slideRef = useRef<THREE.Group>(null);
  const partRef = useRef<THREE.Mesh>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.22 : selected ? 0.12 : 0;

  useFrame((state) => {
    const t = state.clock.getElapsedTime() + phaseOffset;
    if (!isRepair) {
      if (wheelRef.current) wheelRef.current.rotation.x = t * 2.8;
      if (rightDiscRef.current) rightDiscRef.current.rotation.x = t * 2.8;
      const stroke = Math.max(0, Math.sin(t * 2.5));
      if (slideRef.current) slideRef.current.position.y = 1.62 - stroke * 0.295;
      if (partRef.current) {
        const press = Math.max(0, (stroke - 0.65) / 0.35);
        partRef.current.scale.set(1 + press * 0.38, 1 - press * 0.58, 1 + press * 0.38);
      }
    }
  });

  return (
    <group position={[0, 0.2, 0]} scale={[scale, scale, scale]}>
      {/* Green lower side legs with recessed inner core */}
      {[-0.58, 0.58].map((x) => (
        <mesh key={x} position={[x, 0.42, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.22, 0.84, 1.18]} />
          <meshStandardMaterial color="#15803d" metalness={0.42} roughness={0.42} emissive={glow} emissiveIntensity={glowInt} />
        </mesh>
      ))}
      <mesh position={[0, 0.36, -0.18]}>
        <boxGeometry args={[0.96, 0.72, 0.72]} />
        <meshStandardMaterial color={hasExposedGear ? "#166534" : "#ca8a04"} metalness={0.35} roughness={0.48} />
      </mesh>
      {/* Heavy green upright C-column */}
      <mesh position={[0, 1.42, -0.3]} castShadow>
        <boxGeometry args={[1.18, 1.56, 0.82]} />
        <meshStandardMaterial color="#15803d" metalness={0.42} roughness={0.4} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      {/* Steel bolster die table + colored front lip (red on BXP-50, yellow on BXP-80) */}
      <mesh position={[0, 0.88, 0.28]} castShadow>
        <boxGeometry args={[1.38, 0.14, 0.86]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.88, 0.72]} castShadow>
        <boxGeometry args={[1.38, 0.14, 0.06]} />
        <meshStandardMaterial color={bolsterLipColor} metalness={0.4} roughness={0.42} />
      </mesh>
      {/* Metallic silver workpiece disc being stamped */}
      <mesh ref={partRef} position={[0, 0.995, 0.28]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.09, 18]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
      </mesh>
      {/* Reciprocating ram slide + lower punch block */}
      <group ref={slideRef} position={[0, 1.62, 0.28]}>
        <mesh castShadow>
          <boxGeometry args={[0.68, 0.42, 0.54]} />
          <meshStandardMaterial color={ramColor} metalness={0.38} roughness={0.38} />
        </mesh>
        {hasExposedGear && (
          <mesh position={[0, 0, 0.28]}>
            <boxGeometry args={[0.66, 0.09, 0.03]} />
            <meshStandardMaterial color="#0f172a" roughness={0.6} />
          </mesh>
        )}
        <mesh position={[0, -0.27, 0]} castShadow>
          <boxGeometry args={[0.48, 0.14, 0.42]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.28} />
        </mesh>
      </group>
      {/* RIGHT side: rotating green vertical disc or exposed yellow bull gear (BXP-80) */}
      <group ref={rightDiscRef} position={[0.78, 1.88, -0.05]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[hasExposedGear ? 0.64 : 0.56, hasExposedGear ? 0.64 : 0.56, 0.24, 24]} />
          <meshStandardMaterial color={hasExposedGear ? "#eab308" : "#16a34a"} metalness={0.5} roughness={0.36} />
        </mesh>
        <mesh position={[0.13, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.05, 18]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      {/* LEFT side: EXPOSED rotating spoked flywheel */}
      <group ref={wheelRef} position={[-0.78, 1.88, -0.05]}>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.48, 0.075, 12, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 0.18, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
        </mesh>
        {[0, Math.PI / 2].map((ang) => (
          <mesh key={ang} rotation={[ang, 0, 0]}>
            <boxGeometry args={[0.07, 0.92, 0.08]} />
            <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.3} />
          </mesh>
        ))}
      </group>
      {/* Top drive motor (blue on BXP-50, dark steel on BXP-100) */}
      <mesh position={[-0.14, 2.34, -0.18]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.56, 16]} />
        <meshStandardMaterial color={motorColor} metalness={0.62} roughness={0.36} />
      </mesh>
    </group>
  );
}

/** Photo-accurate CNC BOHN Press (BXP-45 & BXP-60 — beige frame, purple ram housing, yellow light curtains & front console, side feeder arm) */
function BohnPressModel({
  isRepair,
  selected,
  scale = 1,
  phaseOffset = 0,
}: {
  isRepair: boolean;
  selected: boolean;
  scale?: number;
  phaseOffset?: number;
}) {
  const ramRef = useRef<THREE.Group>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.2 : selected ? 0.12 : 0;

  useFrame((state) => {
    if (!isRepair && ramRef.current) {
      const stroke = Math.max(0, Math.sin(state.clock.getElapsedTime() * 2.8 + phaseOffset));
      ramRef.current.position.y = 1.62 - stroke * 0.26;
    }
  });

  return (
    <group position={[0, 0.2, 0]} scale={[scale, scale, scale]}>
      {/* Beige C-frame lower legs */}
      {[-0.56, 0.56].map((x) => (
        <mesh key={x} position={[x, 0.44, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.88, 1.18]} />
          <meshStandardMaterial color="#b8b09c" metalness={0.28} roughness={0.5} emissive={glow} emissiveIntensity={glowInt} />
        </mesh>
      ))}
      {/* Main beige rear column & heavy upper crown */}
      <mesh position={[0, 1.48, -0.28]} castShadow>
        <boxGeometry args={[1.38, 1.68, 0.78]} />
        <meshStandardMaterial color="#b8b09c" metalness={0.28} roughness={0.48} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      <mesh position={[0, 2.26, 0.12]} castShadow>
        <boxGeometry args={[1.34, 0.62, 0.92]} />
        <meshStandardMaterial color="#b8b09c" metalness={0.3} roughness={0.46} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      {/* Top dark nameplate strip */}
      <mesh position={[0, 2.42, 0.59]}>
        <boxGeometry args={[0.92, 0.16, 0.03]} />
        <meshStandardMaterial color="#1f2937" roughness={0.4} />
      </mesh>
      {/* Steel bolster table */}
      <mesh position={[0, 0.92, 0.24]} castShadow>
        <boxGeometry args={[1.38, 0.16, 0.84]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
      </mesh>
      {/* Bold PURPLE ram housing + orange lower plate */}
      <group ref={ramRef} position={[0, 1.62, 0.28]}>
        <mesh castShadow>
          <boxGeometry args={[0.72, 0.58, 0.56]} />
          <meshStandardMaterial color="#6d28a0" metalness={0.36} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.32, 0]} castShadow>
          <boxGeometry args={[0.78, 0.09, 0.58]} />
          <meshStandardMaterial color="#eab308" metalness={0.35} roughness={0.4} />
        </mesh>
      </group>
      {/* Twin vertical YELLOW safety light-curtain bars */}
      {[-0.58, 0.58].map((x) => (
        <mesh key={x} position={[x, 1.18, 0.64]} castShadow>
          <boxGeometry args={[0.07, 0.56, 0.07]} />
          <meshStandardMaterial color="#facc15" metalness={0.25} roughness={0.4} />
        </mesh>
      ))}
      {/* Yellow 2-hand front control console */}
      <mesh position={[0, 0.72, 0.74]} castShadow>
        <boxGeometry args={[0.96, 0.22, 0.2]} />
        <meshStandardMaterial color="#eab308" metalness={0.3} roughness={0.42} />
      </mesh>
      {/* Right side grey electrical control cabinet */}
      <mesh position={[0.88, 1.48, -0.18]} castShadow>
        <boxGeometry args={[0.38, 1.12, 0.62]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.3} roughness={0.45} />
      </mesh>
      {/* Left side diagonal coil feeder arm */}
      <mesh position={[-0.78, 1.56, 0.42]} rotation={[0, 0, -0.45]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 1.55, 12]} />
        <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.3} />
      </mesh>
      <mesh position={[-1.08, 0.88, 0.28]} castShadow>
        <boxGeometry args={[0.42, 0.48, 0.56]} />
        <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.38} />
      </mesh>
    </group>
  );
}

/** Photo-accurate Blue H-Frame Hydraulic Press 100T (ESP-EQ-HPR-001) */
function HFrameHydraulicPressModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const pistonRef = useRef<THREE.Mesh>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.2 : selected ? 0.12 : 0;

  useFrame((state) => {
    if (!isRepair && pistonRef.current) {
      const stroke = Math.max(0, Math.sin(state.clock.getElapsedTime() * 1.6));
      pistonRef.current.position.y = 1.68 - stroke * 0.28;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Twin blue H-frame side uprights */}
      {[-0.86, 0.86].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.32, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 2.64, 0.88]} />
            <meshStandardMaterial color="#0369a1" metalness={0.42} roughness={0.4} emissive={glow} emissiveIntensity={glowInt} />
          </mesh>
          <mesh position={[x, 0.06, 0]} castShadow>
            <boxGeometry args={[0.46, 0.12, 1.24]} />
            <meshStandardMaterial color="#0369a1" metalness={0.45} roughness={0.42} />
          </mesh>
        </group>
      ))}
      {/* Heavy upper blue crossbeam */}
      <mesh position={[0, 2.38, 0]} castShadow>
        <boxGeometry args={[2.0, 0.56, 0.92]} />
        <meshStandardMaterial color="#0284c7" metalness={0.42} roughness={0.38} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      {/* Downward blue hydraulic cylinder + animated chrome piston */}
      <mesh position={[0, 1.96, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.36, 20]} />
        <meshStandardMaterial color="#0369a1" metalness={0.5} roughness={0.34} />
      </mesh>
      <mesh ref={pistonRef} position={[0, 1.68, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.11, 0.36, 18]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
      </mesh>
      {/* Adjustable mid blue bolster table + 2 dark steel V-blocks */}
      <mesh position={[0, 1.02, 0]} castShadow>
        <boxGeometry args={[1.92, 0.44, 0.9]} />
        <meshStandardMaterial color="#0284c7" metalness={0.42} roughness={0.4} />
      </mesh>
      {[-0.22, 0.22].map((z) => (
        <mesh key={z} position={[0, 1.32, z]} castShadow>
          <boxGeometry args={[1.05, 0.18, 0.18]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
        </mesh>
      ))}
      {/* Lower blue hydraulic pump unit resting on bottom rails */}
      <mesh position={[-0.36, 0.24, 0.12]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.34, 14]} />
        <meshStandardMaterial color="#0f4c81" metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.05, 0.38]}>
        <boxGeometry args={[1.64, 0.06, 0.08]} />
        <meshStandardMaterial color="#0369a1" metalness={0.45} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.05, -0.38]}>
        <boxGeometry args={[1.64, 0.06, 0.08]} />
        <meshStandardMaterial color="#0369a1" metalness={0.45} roughness={0.45} />
      </mesh>
    </group>
  );
}

/** Photo-accurate Orange Dual-Cylinder Hydraulic Portal Press (ESP-EQ-HPM-001) */
function OrangeHydraulicPressModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const ramRef = useRef<THREE.Group>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.2 : selected ? 0.12 : 0;

  useFrame((state) => {
    if (!isRepair && ramRef.current) {
      const stroke = Math.max(0, Math.sin(state.clock.getElapsedTime() * 1.9 + 0.8));
      ramRef.current.position.y = 1.48 - stroke * 0.24;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Orange support stand */}
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 0.84, 0.72]} />
          <meshStandardMaterial color="#c2410c" metalness={0.35} roughness={0.46} emissive={glow} emissiveIntensity={glowInt} />
        </mesh>
      ))}
      {/* Bright orange square welded I-beam portal frame */}
      <mesh position={[-0.86, 1.54, 0]} castShadow>
        <boxGeometry args={[0.24, 1.48, 0.68]} />
        <meshStandardMaterial color="#ea580c" metalness={0.35} roughness={0.44} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      <mesh position={[0.86, 1.54, 0]} castShadow>
        <boxGeometry args={[0.24, 1.48, 0.68]} />
        <meshStandardMaterial color="#ea580c" metalness={0.35} roughness={0.44} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      <mesh position={[0, 2.22, 0]} castShadow>
        <boxGeometry args={[1.96, 0.24, 0.68]} />
        <meshStandardMaterial color="#ea580c" metalness={0.35} roughness={0.44} />
      </mesh>
      <mesh position={[0, 0.88, 0]} castShadow>
        <boxGeometry args={[1.96, 0.22, 0.68]} />
        <meshStandardMaterial color="#ea580c" metalness={0.35} roughness={0.44} />
      </mesh>
      {/* Dual large vertical chrome hydraulic cylinders */}
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x, 1.88, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.56, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
        </mesh>
      ))}
      {/* Heavy steel cross-ram + dual red-trimmed clamping jaws */}
      <group ref={ramRef} position={[0, 1.48, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.38, 0.22, 0.42]} />
          <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.32} />
        </mesh>
        {[-0.28, 0.28].map((x) => (
          <mesh key={x} position={[x, -0.16, 0.12]} castShadow>
            <boxGeometry args={[0.28, 0.12, 0.22]} />
            <meshStandardMaterial color="#dc2626" metalness={0.4} roughness={0.4} />
          </mesh>
        ))}
      </group>
      {/* Right side: blue hydraulic power tank + beige control cabinet perched above */}
      <mesh position={[1.28, 0.48, 0.04]} castShadow>
        <boxGeometry args={[0.56, 0.96, 0.68]} />
        <meshStandardMaterial color="#0369a1" metalness={0.45} roughness={0.4} />
      </mesh>
      <mesh position={[1.28, 1.54, 0.04]} castShadow>
        <boxGeometry args={[0.52, 0.92, 0.46]} />
        <meshStandardMaterial color="#d6d3d1" metalness={0.22} roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Photo-accurate Compact Bench Hydraulic Press (ESP-EQ-PUM-001) */
function BenchHydraulicPressModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const ramRef = useRef<THREE.Mesh>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.2 : selected ? 0.12 : 0;

  useFrame((state) => {
    if (!isRepair && ramRef.current) {
      const stroke = Math.max(0, Math.sin(state.clock.getElapsedTime() * 2.4 + 1.5));
      ramRef.current.position.y = 1.44 - stroke * 0.18;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Steel table frame */}
      <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.38, 0.1, 1.04]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
      </mesh>
      {[
        [-0.6, -0.44],
        [0.6, -0.44],
        [-0.6, 0.44],
        [0.6, 0.44],
      ].map(([x, z], idx) => (
        <mesh key={idx} position={[x, 0.46, z]} castShadow>
          <boxGeometry args={[0.09, 0.92, 0.09]} />
          <meshStandardMaterial color="#0f4c81" metalness={0.55} roughness={0.4} emissive={glow} emissiveIntensity={glowInt} />
        </mesh>
      ))}
      {/* Machined bare-steel C-frame bench press */}
      <mesh position={[0, 1.12, 0]} castShadow>
        <boxGeometry args={[0.76, 0.24, 0.68]} />
        <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
      </mesh>
      <mesh position={[0, 1.52, -0.24]} castShadow>
        <boxGeometry args={[0.64, 0.64, 0.26]} />
        <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
      </mesh>
      <mesh position={[0, 1.76, 0.02]} castShadow>
        <boxGeometry args={[0.68, 0.22, 0.72]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.84} roughness={0.28} />
      </mesh>
      {/* Top vertical chrome cylinder + moving punch block */}
      <mesh position={[0, 2.08, 0.08]} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.44, 18]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh ref={ramRef} position={[0, 1.44, 0.08]} castShadow>
        <boxGeometry args={[0.38, 0.16, 0.34]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
      </mesh>
      {/* Right side narrow feed rail */}
      <mesh position={[0.68, 1.24, 0.14]} castShadow>
        <boxGeometry args={[0.88, 0.07, 0.18]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.3} />
      </mesh>
      {/* Blue hydraulic power pack + motor tucked beside table */}
      <mesh position={[-0.92, 0.42, -0.18]} castShadow>
        <boxGeometry args={[0.56, 0.84, 0.62]} />
        <meshStandardMaterial color="#0284c7" metalness={0.45} roughness={0.38} />
      </mesh>
      <mesh position={[-0.92, 1.02, -0.18]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.36, 16]} />
        <meshStandardMaterial color="#1d4ed8" metalness={0.62} roughness={0.34} />
      </mesh>
    </group>
  );
}

/** Photo-accurate Blue Twin-Cylinder Roller Press (ESP-EQ-VBM-001) */
function RollerPressModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const rollerRef = useRef<THREE.Mesh>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.2 : selected ? 0.12 : 0;

  useFrame((state) => {
    if (!isRepair && rollerRef.current) {
      rollerRef.current.rotation.x = state.clock.getElapsedTime() * 1.4;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Bright blue 4-post open frame */}
      {[
        [-0.78, -0.44],
        [0.78, -0.44],
        [-0.78, 0.44],
        [0.78, 0.44],
      ].map(([x, z], idx) => (
        <mesh key={idx} position={[x, 0.92, z]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 1.84, 0.14]} />
          <meshStandardMaterial color="#0284c7" metalness={0.42} roughness={0.4} emissive={glow} emissiveIntensity={glowInt} />
        </mesh>
      ))}
      <mesh position={[0, 1.76, -0.14]} castShadow>
        <boxGeometry args={[1.76, 0.22, 0.56]} />
        <meshStandardMaterial color="#0284c7" metalness={0.42} roughness={0.38} />
      </mesh>
      {/* Twin dark-blue/red-banded vertical hydraulic cylinders on top */}
      {[-0.36, 0.36].map((x) => (
        <group key={x} position={[x, 2.26, -0.14]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.14, 0.14, 0.78, 18]} />
            <meshStandardMaterial color="#0f172a" metalness={0.68} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.26, 0]}>
            <cylinderGeometry args={[0.145, 0.145, 0.08, 18]} />
            <meshStandardMaterial color="#dc2626" metalness={0.35} roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Large horizontal polished chrome rollers */}
      <mesh ref={rollerRef} position={[0, 1.18, 0.32]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.24, 0.24, 1.66, 22]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.88, 0.22]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 1.62, 18]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
      </mesh>
      {/* Lower grey gear-motor */}
      <mesh position={[0.12, 0.28, -0.08]} castShadow>
        <boxGeometry args={[0.62, 0.42, 0.56]} />
        <meshStandardMaterial color="#64748b" metalness={0.72} roughness={0.36} />
      </mesh>
    </group>
  );
}

/** Photo-accurate DENER CNC Guillotine Shear (ESP-EQ-GCM-001 — off-white enclosure, 3 black front support decks, red side guard & yellow rear mesh) */
function GuillotineModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const clampRef = useRef<THREE.Mesh>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.2 : selected ? 0.1 : 0;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (clampRef.current && !isRepair) {
      clampRef.current.position.y = 1.0 - Math.abs(Math.sin(t * 1.5)) * 0.08;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Main off-white/light-gray heavy enclosure */}
      <mesh position={[0, 1.24, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[3.18, 1.22, 0.96]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.35} roughness={0.42} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      {/* Lower white side legs */}
      {[-1.42, 0, 1.42].map((x) => (
        <mesh key={x} position={[x, 0.42, 0.08]} castShadow>
          <boxGeometry args={[0.24, 0.84, 1.05]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.35} roughness={0.44} />
        </mesh>
      ))}
      {/* 3 iconic BLACK front sheet support decks + long rails */}
      {[-0.95, 0, 0.95].map((x) => (
        <group key={x} position={[x, 0.82, 0.54]}>
          <mesh castShadow>
            <boxGeometry args={[0.78, 0.09, 0.62]} />
            <meshStandardMaterial color="#181d22" metalness={0.4} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.02, 0.54]}>
            <boxGeometry args={[0.07, 0.06, 0.62]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Animated hold-down beam & blade */}
      <mesh ref={clampRef} position={[0, 1.0, 0.24]}>
        <boxGeometry args={[2.95, 0.14, 0.18]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
      </mesh>
      {/* Red side safety plate & yellow rear guard */}
      <mesh position={[1.6, 0.86, 0.18]}>
        <boxGeometry args={[0.05, 0.58, 0.56]} />
        <meshStandardMaterial color="#b91c1c" metalness={0.45} roughness={0.38} />
      </mesh>
      <mesh position={[1.56, 0.72, -0.82]}>
        <boxGeometry args={[0.04, 1.05, 0.8]} />
        <meshStandardMaterial color="#eab308" wireframe />
      </mesh>
      {/* Left swinging CNC pendant */}
      <mesh position={[-1.62, 1.64, 0.16]}>
        <boxGeometry args={[0.38, 0.42, 0.16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[-1.62, 1.68, 0.25]}>
        <planeGeometry args={[0.24, 0.18]} />
        <meshBasicMaterial color={isRepair ? "#f97316" : "#38bdf8"} />
      </mesh>
    </group>
  );
}

/** Photo-accurate Flat CNC Drilling Machine (ESP-EQ-D100-001 — bright BLUE twin-beam bed, center ballscrew, white gantry & ORANGE 8-spindle head) */
function DrillingMachineModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const gantryRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.22 : selected ? 0.12 : 0;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (!isRepair) {
      if (gantryRef.current) gantryRef.current.position.x = -0.35 + Math.sin(t * 0.5) * 0.65;
      if (headRef.current) headRef.current.position.y = 0.78 - Math.abs(Math.sin(t * 2.4)) * 0.16;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Twin long bright BLUE longitudinal bed rails */}
      {[-0.68, 0.68].map((z) => (
        <mesh key={z} position={[0, 0.24, z]} castShadow receiveShadow>
          <boxGeometry args={[3.5, 0.26, 0.52]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.55} roughness={0.34} emissive={glow} emissiveIntensity={glowInt} />
        </mesh>
      ))}
      {/* Cross tie beams */}
      {[-1.55, -0.5, 0.5, 1.55].map((x) => (
        <mesh key={x} position={[x, 0.18, 0]}>
          <boxGeometry args={[0.18, 0.18, 1.9]} />
          <meshStandardMaterial color="#1e40af" metalness={0.55} roughness={0.36} />
        </mesh>
      ))}
      {/* Center chrome ballscrew */}
      <mesh position={[0, 0.26, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.055, 0.055, 3.35, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.18} />
      </mesh>
      {/* Moving WHITE gantry portal + ORANGE multi-spindle crossbeam */}
      <group ref={gantryRef} position={[-0.35, 0.36, 0]}>
        {[-0.95, 0.95].map((z) => (
          <mesh key={z} position={[0, 0.68, z]} castShadow>
            <boxGeometry args={[0.42, 1.38, 0.28]} />
            <meshStandardMaterial color="#f1f5f9" metalness={0.35} roughness={0.38} />
          </mesh>
        ))}
        <mesh position={[0, 1.34, 0]} castShadow>
          <boxGeometry args={[0.4, 0.28, 2.2]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.35} roughness={0.38} />
        </mesh>
        {/* Top orange drive shaft */}
        <mesh position={[0, 1.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 2.1, 10]} />
          <meshStandardMaterial color="#ea580c" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* Bright ORANGE 8-spindle drilling crossbeam */}
        <group ref={headRef} position={[0, 0.78, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.28, 1.65]} />
            <meshStandardMaterial color="#ea580c" metalness={0.45} roughness={0.36} />
          </mesh>
          {[-0.68, -0.49, -0.29, -0.1, 0.1, 0.29, 0.49, 0.68].map((z, i) => (
            <mesh key={i} position={[0, -0.22, z]}>
              <cylinderGeometry args={[0.045, 0.025, 0.26, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/** Photo-accurate Column & Boom Submerged Welding (ESP-EQ-SUW-001 — wheeled base on rails, taupe column curtain, YELLOW telescopic boom & dangling pendant) */
function SubmergedWeldingModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const boomRef = useRef<THREE.Group>(null);
  const sparkRef = useRef<THREE.Mesh>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.22 : selected ? 0.12 : 0;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (!isRepair) {
      if (boomRef.current) boomRef.current.position.y = 1.62 + Math.sin(t * 0.45) * 0.12;
      if (sparkRef.current) sparkRef.current.visible = Math.sin(t * 22) > 0.25;
    } else if (sparkRef.current) {
      sparkRef.current.visible = false;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Twin steel floor rails */}
      {[-0.52, 0.52].map((z) => (
        <mesh key={z} position={[-0.75, 0.04, z]}>
          <boxGeometry args={[1.95, 0.08, 0.08]} />
          <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.3} />
        </mesh>
      ))}
      {/* Dark wheeled rail carriage */}
      <mesh position={[-0.85, 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.34, 1.15]} />
        <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.38} />
      </mesh>
      {/* Yellow power generator box on back */}
      <mesh position={[-1.25, 0.68, 0]} castShadow>
        <boxGeometry args={[0.42, 0.58, 0.58]} />
        <meshStandardMaterial color="#eab308" metalness={0.45} roughness={0.4} />
      </mesh>
      {/* Tall vertical column wrapped in taupe/brown protective curtain */}
      <mesh position={[-0.8, 1.35, 0]} castShadow>
        <boxGeometry args={[0.56, 2.05, 0.62]} />
        <meshStandardMaterial color="#6b5d4d" metalness={0.18} roughness={0.78} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      {/* Horizontal YELLOW telescopic boom + dangling pendant */}
      <group ref={boomRef} position={[-0.8, 1.62, 0]}>
        <mesh position={[0.78, 0, 0]} castShadow>
          <boxGeometry args={[2.45, 0.19, 0.2]} />
          <meshStandardMaterial color="#eab308" metalness={0.45} roughness={0.36} />
        </mesh>
        {/* SAW head + spark */}
        <mesh position={[1.88, -0.32, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.055, 0.52, 14]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh ref={sparkRef} position={[1.88, -0.62, 0]}>
          <sphereGeometry args={[0.068, 8, 8]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
        {/* Hanging yellow pendant */}
        <mesh position={[1.45, -0.34, 0.16]}>
          <cylinderGeometry args={[0.008, 0.008, 0.56, 6]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
        <mesh position={[1.45, -0.64, 0.16]}>
          <boxGeometry args={[0.06, 0.18, 0.05]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
      </group>
      {/* Cylindrical vessel on rollers */}
      <mesh position={[1.08, 0.52, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.38, 1.25, 22]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
      </mesh>
    </group>
  );
}

/** Photo-accurate Fixed Spot Welding Machine (ESP-EQ-SPF-001 — deep ROYAL BLUE cabinet, top pneumatic cylinder & copper electrode jaws) */
function SpotWeldModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const jawRef = useRef<THREE.Mesh>(null);
  const sparkRef = useRef<THREE.Mesh>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.22 : selected ? 0.12 : 0;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (!isRepair) {
      const hit = Math.sin(t * 3.8);
      if (jawRef.current) jawRef.current.position.y = 1.24 - Math.max(0, hit) * 0.14;
      if (sparkRef.current) sparkRef.current.visible = hit > 0.9;
    } else if (sparkRef.current) {
      sparkRef.current.visible = false;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Deep royal blue vertical cabinet */}
      <mesh position={[-0.25, 0.92, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 1.84, 0.72]} />
        <meshStandardMaterial color="#1d4ed8" metalness={0.5} roughness={0.36} emissive={glow} emissiveIntensity={glowInt} />
      </mesh>
      {/* Upper projecting jaw overhang */}
      <mesh position={[0.38, 1.56, 0]} castShadow>
        <boxGeometry args={[0.62, 0.42, 0.56]} />
        <meshStandardMaterial color="#1d4ed8" metalness={0.5} roughness={0.36} />
      </mesh>
      {/* Top silver pneumatic cylinder */}
      <mesh position={[0.52, 2.02, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.52, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
      </mesh>
      {/* Upper moving copper electrode */}
      <mesh ref={jawRef} position={[0.52, 1.24, 0]}>
        <cylinderGeometry args={[0.04, 0.025, 0.34, 12]} />
        <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Lower fixed copper/brass electrode arm */}
      <mesh position={[0.32, 0.88, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.07, 0.62, 12]} />
        <meshStandardMaterial color="#a16207" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0.52, 0.98, 0]}>
        <cylinderGeometry args={[0.028, 0.038, 0.2, 10]} />
        <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh ref={sparkRef} position={[0.52, 1.08, 0]}>
        <sphereGeometry args={[0.065, 8, 8]} />
        <meshBasicMaterial color="#fde047" />
      </mesh>
    </group>
  );
}

/** Realistic 3-Roll Plate Rolling Machine (ESP-EQ-RM1-001) */
function RollingMachineModel({ isRepair, selected }: { isRepair: boolean; selected: boolean }) {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const r3 = useRef<THREE.Mesh>(null);
  const glow = isRepair ? "#f97316" : selected ? "#4ade80" : "#000000";
  const glowInt = isRepair ? 0.22 : selected ? 0.12 : 0;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (!isRepair) {
      if (r1.current) r1.current.rotation.x = t * 1.5;
      if (r2.current) r2.current.rotation.x = -t * 1.5;
      if (r3.current) r3.current.rotation.x = -t * 1.5;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* Twin side housings */}
      {[-1.15, 1.15].map((x) => (
        <mesh key={x} position={[x, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 1.24, 1.25]} />
          <meshStandardMaterial color="#0369a1" metalness={0.5} roughness={0.38} emissive={glow} emissiveIntensity={glowInt} />
        </mesh>
      ))}
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[2.75, 0.36, 1.1]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.38} />
      </mesh>
      {/* 3 pyramid steel rollers */}
      <mesh ref={r1} position={[0, 0.96, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 2.0, 18]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh ref={r2} position={[0, 0.66, -0.24]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 2.0, 18]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh ref={r3} position={[0, 0.66, 0.24]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 2.0, 18]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.22} />
      </mesh>
    </group>
  );
}

function RealMachinePlatform({
  machine,
  selected,
  onSelect,
}: {
  machine: TwinMachine;
  selected: boolean;
  onSelect: (m: TwinMachine) => void;
}) {
  const [hovered, setHovered] = useState(false);

  const isRepair = machine.status === "repair";
  const accentHex = isRepair ? "#f97316" : "#4ade80";

  const key = `${machine.id} ${machine.code} ${machine.name}`.toLowerCase();
  const isWinding = key.includes("wim") || key.includes("winding");
  const isPunch = key.includes("puc") || key.includes("punch");
  const isPressBrake = key.includes("hpc") || key.includes("brake");
  const isBohn45 = key.includes("p45");
  const isBohn60 = key.includes("p60");
  const isP50 = key.includes("p50");
  const isP80 = key.includes("p80");
  const isP100 = key.includes("p100");
  const isPowerPress = isP50 || isP80 || isP100 || key.includes("power press");
  const isHFramePress = key.includes("hpr");
  const isOrangePress = key.includes("hpm");
  const isBenchPress = key.includes("pum");
  const isRollerPress = key.includes("vbm");
  const isGuillotine = key.includes("gcm") || key.includes("guillotine");
  const isDrill = key.includes("d100") || key.includes("drill");
  const isSubWeld = key.includes("suw") || key.includes("submerge") || key.includes("boom");
  const isSpotWeld = key.includes("spf") || key.includes("spot");
  const isRolling = key.includes("rm1") || key.includes("roll");

  // Different screen diameters for M1 (largest), M2, M3, M4 (compact)
  const screenRadius = key.includes("01")
    ? 0.31
    : key.includes("02")
      ? 0.25
      : key.includes("03")
        ? 0.19
        : 0.15;

  const platW = isWinding
    ? 4.35
    : isPunch
      ? 3.8
      : isPressBrake || isGuillotine
        ? 3.7
        : isDrill
          ? 3.9
          : isOrangePress
            ? 3.45
            : isHFramePress
              ? 2.9
              : isBohn60
                ? 2.85
                : isBohn45
                  ? 2.5
                  : isP80 || isP100
                    ? 2.65
                    : isP50 || isBenchPress || isRollerPress || isSpotWeld
                      ? 2.45
                      : 3.4;
  const platD = isWinding ? 1.95 : isPunch ? 3.1 : isDrill ? 2.5 : isBohn45 || isP50 ? 2.1 : 2.3;

  const borderGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(platW + 0.04, 0.21, platD + 0.04);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [platW, platD]);

  return (
    <group
      position={machine.position}
      rotation={[0, machine.rotationY || 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(machine);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[platW, 0.2, platD]} />
        <meshStandardMaterial
          color={selected ? "#1a2e28" : "#101916"}
          metalness={0.7}
          roughness={0.35}
        />
      </mesh>
      <lineSegments position={[0, 0.11, 0]} geometry={borderGeo}>
        <lineBasicMaterial color={accentHex} transparent opacity={selected || hovered ? 1 : 0.65} />
      </lineSegments>

      {isWinding ? (
        <WindingMachineModel isRepair={isRepair} selected={selected} screenRadius={screenRadius} />
      ) : isPunch ? (
        <PunchMachineModel isRepair={isRepair} selected={selected} />
      ) : isPressBrake ? (
        <PressBrakeModel isRepair={isRepair} selected={selected} />
      ) : isBohn45 ? (
        <BohnPressModel isRepair={isRepair} selected={selected} scale={0.86} phaseOffset={key.includes("02") ? 1.4 : 0} />
      ) : isBohn60 ? (
        <BohnPressModel isRepair={isRepair} selected={selected} scale={1.0} phaseOffset={key.includes("02") ? 2.1 : 0.6} />
      ) : isHFramePress ? (
        <HFrameHydraulicPressModel isRepair={isRepair} selected={selected} />
      ) : isOrangePress ? (
        <OrangeHydraulicPressModel isRepair={isRepair} selected={selected} />
      ) : isBenchPress ? (
        <BenchHydraulicPressModel isRepair={isRepair} selected={selected} />
      ) : isRollerPress ? (
        <RollerPressModel isRepair={isRepair} selected={selected} />
      ) : isPowerPress ? (
        <PowerPressModel
          isRepair={isRepair}
          selected={selected}
          scale={isP50 ? 0.88 : isP80 ? 1.0 : 1.08}
          ramColor={isP50 ? "#dc2626" : "#eab308"}
          bolsterLipColor={isP50 ? "#dc2626" : isP80 ? "#eab308" : "#334155"}
          motorColor={isP50 ? "#1d4ed8" : "#334155"}
          hasExposedGear={isP80}
          phaseOffset={key.includes("02") ? 1.7 : isP80 ? 0.9 : 0}
        />
      ) : isGuillotine ? (
        <GuillotineModel isRepair={isRepair} selected={selected} />
      ) : isDrill ? (
        <DrillingMachineModel isRepair={isRepair} selected={selected} />
      ) : isSubWeld ? (
        <SubmergedWeldingModel isRepair={isRepair} selected={selected} />
      ) : isSpotWeld ? (
        <SpotWeldModel isRepair={isRepair} selected={selected} />
      ) : isRolling ? (
        <RollingMachineModel isRepair={isRepair} selected={selected} />
      ) : (
        <LaserMachineModel isRepair={isRepair} selected={selected} />
      )}

      <Html position={[0, 2.75, 0]} center zIndexRange={[10, 0]}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(machine);
          }}
          className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 backdrop-blur-xl transition-colors cursor-pointer whitespace-nowrap ${
            selected
              ? "border-white/45 bg-[#0d1513]/95 shadow-lg shadow-black/50"
              : "border-white/15 bg-[#0d1513]/80 hover:border-white/35"
          }`}
        >
          <span
            className="size-2 rounded-full shrink-0"
            style={{ backgroundColor: accentHex, boxShadow: `0 0 8px ${accentHex}` }}
          />
          <span className="font-mono text-[11px] font-bold tracking-wider text-white">
            {machine.code}
          </span>
          <CircularMiniGauge value={machine.efficiency} color={accentHex} />
        </button>
      </Html>
    </group>
  );
}

export interface FactoryTwinCanvasProps {
  machines: TwinMachine[];
  selectedMachineId: string | null;
  focusedMachine?: TwinMachine | null;
  isDark?: boolean;
  onSelectMachine: (machine: TwinMachine) => void;
}

export function FactoryTwinCanvas({
  machines,
  selectedMachineId,
  focusedMachine = null,
  isDark = true,
  onSelectMachine,
}: FactoryTwinCanvasProps) {
  const gridCell = isDark ? "#1e293b" : "#cbd5e1";
  const gridSection = isDark ? "#334155" : "#94a3b8";

  // When a machine is focused solo, render it alone and smoothly zoom camera closely to it
  const displayMachines = focusedMachine ? [focusedMachine] : machines;
  const focusTarget: [number, number, number] = focusedMachine
    ? [focusedMachine.position[0] + 0.9, 0.85, focusedMachine.position[2]]
    : [0, 0.7, 0];
  const focusZoom = focusedMachine ? 115 : 44;

  return (
    <Canvas
      orthographic
      shadows
      dpr={[1, 2]}
      camera={{ zoom: 44, position: [24, 17, 24], near: 0.1, far: 260 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >

      <ambientLight intensity={isDark ? 0.62 : 0.88} />
      <directionalLight
        position={[16, 26, 14]}
        intensity={isDark ? 1.55 : 1.7}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      <pointLight position={[-12, 7, -6]} intensity={isDark ? 0.55 : 0.25} color="#4ade80" />
      <pointLight position={[12, 6, 6]} intensity={isDark ? 0.45 : 0.2} color="#f97316" />

      <Environment preset="city" />

      <Grid
        position={[0, 0, 0]}
        args={[80, 80]}
        cellSize={1}
        cellThickness={0.6}
        cellColor={gridCell}
        sectionSize={5}
        sectionThickness={1.2}
        sectionColor={gridSection}
        fadeDistance={36}
        fadeStrength={2.2}
        infiniteGrid
      />

      {!focusedMachine && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[21, 0.12]} />
          <meshBasicMaterial color={isDark ? "#22c55e" : "#0284c7"} transparent opacity={isDark ? 0.28 : 0.35} />
        </mesh>
      )}

      {displayMachines.map((m) => (
        <RealMachinePlatform
          key={m.id}
          machine={m}
          selected={selectedMachineId === m.id}
          onSelect={onSelectMachine}
        />
      ))}

      <CameraFocusRig targetPos={focusTarget} targetZoom={focusZoom} />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2.2}
        minZoom={14}
        maxZoom={160}
      />
    </Canvas>
  );
}
