"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, Center, Grid } from "@react-three/drei";
import {
  CornersOut,
  Cube,
  CubeTransparent,
  GridNine,
  Sphere,
  SpinnerGap,
  WarningCircle,
} from "@phosphor-icons/react";
import * as THREE from "three";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

export type RenderMode3D = "solid" | "shaded-edges" | "wireframe" | "xray" | "clay";

interface ToolModel3DViewerProps {
  url: string;
  isFa?: boolean;
  className?: string;
}

class ModelErrorBoundary extends React.Component<
  { children: React.ReactNode; isFa?: boolean },
  { error: string | null }
> {
  constructor(props: { children: React.ReactNode; isFa?: boolean }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error: error.message || "Failed to load 3D model" };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
          <WarningCircle className="size-8 text-amber-500" />
          <p className="text-xs font-medium">
            {this.props.isFa ? "خطا در بارگذاری مدل سه‌بعدی" : "Failed to load 3D model"}
          </p>
          <p className="max-w-xs text-[11px] opacity-75">{this.state.error}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

function FittedGlbModel({
  url,
  mode,
  resetSignal,
  controlsRef,
}: {
  url: string;
  mode: RenderMode3D;
  resetSignal: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const gltf = useGLTF(url);
  const { camera, size } = useThree();

  const { clonedScene, edgeLines, baseBox } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const edgesGroup = new THREE.Group();

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // Build crisp CAD edge overlay once (35° threshold keeps smooth curved faces clean)
        if (mesh.geometry) {
          const edgesGeo = new THREE.EdgesGeometry(mesh.geometry, 35);
          const edgesMat = new THREE.LineBasicMaterial({
            color: "#0f172a",
            transparent: true,
            opacity: 0.55,
          });
          const lines = new THREE.LineSegments(edgesGeo, edgesMat);
          mesh.updateWorldMatrix(true, false);
          lines.applyMatrix4(mesh.matrixWorld);
          edgesGroup.add(lines);
        }

        // Preserve original color if present
        let origColor = new THREE.Color("#94a3b8");
        if (mesh.material && !Array.isArray(mesh.material) && (mesh.material as THREE.MeshStandardMaterial).color) {
          origColor = (mesh.material as THREE.MeshStandardMaterial).color.clone();
        }
        mesh.userData.__origColor = origColor;
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const bSize = new THREE.Vector3();
    const bCenter = new THREE.Vector3();
    box.getSize(bSize);
    box.getCenter(bCenter);

    const maxDim = Math.max(bSize.x, bSize.y, bSize.z, 0.001);
    const scale = 3.2 / maxDim;

    clone.scale.setScalar(scale);
    clone.position.set(-bCenter.x * scale, -bCenter.y * scale, -bCenter.z * scale);
    edgesGroup.scale.setScalar(scale);
    edgesGroup.position.set(-bCenter.x * scale, -bCenter.y * scale, -bCenter.z * scale);

    const scaledBox = new THREE.Box3().setFromObject(clone);
    return { clonedScene: clone, edgeLines: edgesGroup, baseBox: scaledBox };
  }, [gltf.scene]);

  // Apply render mode materials dynamically without reloading GLB
  useEffect(() => {
    clonedScene.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      const origColor: THREE.Color = mesh.userData.__origColor || new THREE.Color("#94a3b8");

      if (mode === "wireframe") {
        mesh.material = new THREE.MeshBasicMaterial({
          color: "#0284c7",
          wireframe: true,
        });
      } else if (mode === "xray") {
        mesh.material = new THREE.MeshStandardMaterial({
          color: "#38bdf8",
          transparent: true,
          opacity: 0.22,
          roughness: 0.2,
          metalness: 0.1,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
      } else if (mode === "clay") {
        mesh.material = new THREE.MeshStandardMaterial({
          color: "#cbd5e1",
          roughness: 0.92,
          metalness: 0.02,
          side: THREE.DoubleSide,
        });
      } else {
        mesh.material = new THREE.MeshStandardMaterial({
          color: origColor,
          metalness: mode === "shaded-edges" ? 0.32 : 0.58,
          roughness: mode === "shaded-edges" ? 0.45 : 0.32,
          side: THREE.DoubleSide,
          polygonOffset: mode === "shaded-edges",
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        });
      }
    });

    edgeLines.visible = mode === "shaded-edges" || mode === "xray";
    edgeLines.traverse((obj) => {
      if ((obj as THREE.LineSegments).isLineSegments) {
        const mat = (obj as THREE.LineSegments).material as THREE.LineBasicMaterial;
        mat.color.set(mode === "xray" ? "#0ea5e9" : "#0f172a");
        mat.opacity = mode === "xray" ? 0.55 : 0.48;
      }
    });
  }, [clonedScene, edgeLines, mode]);

  // Exact FOV-aware zoom-to-fit on load & Fit button click
  useEffect(() => {
    if (baseBox.isEmpty()) return;
    const sphere = new THREE.Sphere();
    baseBox.getBoundingSphere(sphere);
    const radius = Math.max(sphere.radius, 0.1);

    const persp = camera as THREE.PerspectiveCamera;
    const vFov = THREE.MathUtils.degToRad(persp.fov || 40);
    const aspect = size.width / Math.max(size.height, 1);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const limitingFov = Math.min(vFov, hFov);

    // Distance to fit sphere comfortably (~78% of frame)
    const dist = (radius / Math.sin(limitingFov / 2)) * 1.12;
    const dir = new THREE.Vector3(0.75, 0.55, 0.85).normalize();

    camera.position.copy(dir.multiplyScalar(dist));
    camera.near = Math.max(0.01, dist / 200);
    camera.far = dist * 25;
    camera.updateProjectionMatrix();

    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.minDistance = radius * 0.45;
      controlsRef.current.maxDistance = radius * 10;
      controlsRef.current.update();
    }
  }, [baseBox, camera, controlsRef, resetSignal, size.width, size.height]);

  return (
    <Center>
      <group>
        <primitive object={clonedScene} />
        <primitive object={edgeLines} />
      </group>
    </Center>
  );
}

const RENDER_MODES: { id: RenderMode3D; en: string; fa: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "shaded-edges", en: "CAD Edges", fa: "لبه CAD", icon: Cube },
  { id: "solid", en: "Solid", fa: "سالید", icon: Sphere },
  { id: "wireframe", en: "Wireframe", fa: "وایرفریم", icon: GridNine },
  { id: "xray", en: "X-Ray", fa: "اشعه ایکس", icon: CubeTransparent },
  { id: "clay", en: "Clay", fa: "مات (Clay)", icon: Cube },
];

export function ToolModel3DViewer({ url, isFa = false, className = "" }: ToolModel3DViewerProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [renderMode, setRenderMode] = useState<RenderMode3D>("shaded-edges");

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden rounded-lg border border-border bg-gradient-to-b from-slate-100 to-slate-200/80 dark:from-slate-900 dark:to-slate-950",
        className
      )}
    >
      {/* Top-center render mode switcher */}
      <div className="absolute start-2.5 top-2.5 z-10 flex flex-wrap items-center gap-1 rounded-lg border border-border/80 bg-background/85 p-1 shadow-sm backdrop-blur-md">
        {RENDER_MODES.map((m) => {
          const IconComp = m.icon;
          const active = renderMode === m.id;
          return (
            <Button
              key={m.id}
              type="button"
              size="xs"
              variant={active ? "default" : "ghost"}
              onClick={() => setRenderMode(m.id)}
              className={cn(
                "h-6 gap-1 rounded-md px-2 text-[10px] font-medium cursor-pointer",
                !active && "text-muted-foreground hover:text-foreground"
              )}
            >
              <IconComp className="size-3" />
              <span>{isFa ? m.fa : m.en}</span>
            </Button>
          );
        })}
      </div>

      {/* Fit / Reset Camera Button */}
      <Button
        type="button"
        variant="secondary"
        size="xs"
        onClick={() => setResetSignal((s) => s + 1)}
        title={isFa ? "زوم و فیت روی مدل" : "Zoom to fit model"}
        className="absolute end-2.5 top-2.5 z-10 h-7 gap-1 px-2 text-[11px] shadow-sm cursor-pointer"
      >
        <CornersOut className="size-3.5" />
        <span>{isFa ? "فیت" : "Fit"}</span>
      </Button>

      <ModelErrorBoundary isFa={isFa} key={url}>
        <Suspense
          fallback={
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <SpinnerGap className="size-7 animate-spin text-primary" />
              <span className="text-xs">
                {isFa ? "در حال بارگذاری مدل سه‌بعدی..." : "Loading 3D model..."}
              </span>
            </div>
          }
        >
          <Canvas
            dpr={[1, 2]}
            camera={{ position: [4.2, 3.0, 4.4], fov: 38 }}
            gl={{ antialias: true, preserveDrawingBuffer: false }}
          >
            {/* Offline-safe studio lighting rig */}
            <ambientLight intensity={0.7} />
            <hemisphereLight args={["#f8fafc", "#334155", 0.95]} />
            <directionalLight position={[6, 10, 8]} intensity={1.35} />
            <directionalLight position={[-6, 4, -6]} intensity={0.75} color="#bae6fd" />
            <directionalLight position={[0, -6, 4]} intensity={0.4} />

            <FittedGlbModel
              url={url}
              mode={renderMode}
              resetSignal={resetSignal}
              controlsRef={controlsRef}
            />

            <Grid
              position={[0, -1.65, 0]}
              args={[14, 14]}
              cellSize={0.5}
              cellThickness={0.5}
              cellColor="#94a3b8"
              sectionSize={2}
              sectionThickness={1}
              sectionColor="#64748b"
              fadeDistance={16}
              fadeStrength={1.2}
              infiniteGrid
            />

            <OrbitControls
              ref={controlsRef}
              makeDefault
              enableDamping
              dampingFactor={0.08}
            />
          </Canvas>
        </Suspense>
      </ModelErrorBoundary>

      <div className="pointer-events-none absolute bottom-2.5 start-3 rounded-md border border-border/60 bg-background/85 px-2 py-0.5 text-[10px] text-muted-foreground backdrop-blur-xs">
        {isFa
          ? "درگ: چرخش • اسکرول: زوم • راست‌کلیک: جابه‌جایی"
          : "Drag: rotate • Scroll: zoom • Right-drag: pan"}
      </div>
    </div>
  );
}
