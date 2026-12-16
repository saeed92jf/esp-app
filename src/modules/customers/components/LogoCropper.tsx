"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowsCounterClockwise,
  Check,
  Crop,
  MagicWand,
  X,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AspectPreset = "free" | "1:1" | "16:9" | "3:1";

interface CropRect {
  x: number; // normalized 0..1 relative to rendered image
  y: number;
  w: number;
  h: number;
}

type DragHandle = "move" | "nw" | "ne" | "sw" | "se";

export interface LogoCropperProps {
  imageSrc: string;
  fileName?: string;
  mimeType?: string;
  darkBg?: boolean;
  isRtl?: boolean;
  onApply: (croppedFile: File) => void;
  onCancel: () => void;
}

const MIN_CROP = 0.08;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getAspectValue(preset: AspectPreset): number | null {
  switch (preset) {
    case "1:1":
      return 1;
    case "16:9":
      return 16 / 9;
    case "3:1":
      return 3;
    default:
      return null;
  }
}

export function LogoCropper({
  imageSrc,
  fileName = "logo.webp",
  mimeType,
  darkBg = false,
  isRtl = false,
  onApply,
  onCancel,
}: LogoCropperProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [crop, setCrop] = useState<CropRect>({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });
  const [aspect, setAspect] = useState<AspectPreset>("free");
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [applying, setApplying] = useState(false);

  const dragStateRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropRect;
    stageW: number;
    stageH: number;
  } | null>(null);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
    setCrop({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });
  };

  const applyAspectPreset = useCallback(
    (preset: AspectPreset) => {
      setAspect(preset);
      const ratio = getAspectValue(preset);
      if (!ratio || !naturalSize.w || !naturalSize.h) {
        if (preset === "free") return;
        return;
      }
      // Desired visual ratio (w_px / h_px) = (crop.w * natW) / (crop.h * natH)
      const imgRatio = naturalSize.w / naturalSize.h;
      const normRatio = ratio / imgRatio; // crop.w / crop.h in normalized coords

      let w = 0.85;
      let h = w / normRatio;
      if (h > 0.85) {
        h = 0.85;
        w = h * normRatio;
      }
      w = clamp(w, MIN_CROP, 1);
      h = clamp(h, MIN_CROP, 1);
      setCrop({
        x: (1 - w) / 2,
        y: (1 - h) / 2,
        w,
        h,
      });
    },
    [naturalSize]
  );

  const handleAutoTrim = () => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    try {
      const sampleMax = 256;
      const scale = Math.min(1, sampleMax / Math.max(img.naturalWidth, img.naturalHeight));
      const sw = Math.max(1, Math.round(img.naturalWidth * scale));
      const sh = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, sw, sh);
      const { data } = ctx.getImageData(0, 0, sw, sh);

      // Determine background: transparent or corner color
      const cornerAlpha = data[3];
      const isTransparentBg = cornerAlpha < 24;
      const bgR = data[0];
      const bgG = data[1];
      const bgB = data[2];

      let minX = sw;
      let minY = sh;
      let maxX = -1;
      let maxY = -1;

      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const i = (y * sw + x) * 4;
          const a = data[i + 3];
          const isContent = isTransparentBg
            ? a > 20
            : a > 20 &&
              (Math.abs(data[i] - bgR) > 18 ||
                Math.abs(data[i + 1] - bgG) > 18 ||
                Math.abs(data[i + 2] - bgB) > 18);
          if (isContent) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX <= minX || maxY <= minY) return;

      const pad = 0.02;
      const nx = clamp(minX / sw - pad, 0, 1 - MIN_CROP);
      const ny = clamp(minY / sh - pad, 0, 1 - MIN_CROP);
      const nw = clamp((maxX - minX + 1) / sw + pad * 2, MIN_CROP, 1 - nx);
      const nh = clamp((maxY - minY + 1) / sh + pad * 2, MIN_CROP, 1 - ny);
      setAspect("free");
      setCrop({ x: nx, y: ny, w: nw, h: nh });
    } catch {
      // Ignore tainted canvas
    }
  };

  const handleReset = () => {
    setAspect("free");
    setCrop({ x: 0, y: 0, w: 1, h: 1 });
  };

  const onPointerDown = (handle: DragHandle) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    dragStateRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
      stageW: rect.width || 1,
      stageH: rect.height || 1,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      const dx = (e.clientX - ds.startX) / ds.stageW;
      const dy = (e.clientY - ds.startY) / ds.stageH;
      const sc = ds.startCrop;
      const targetRatio = getAspectValue(aspect);
      const imgRatio = naturalSize.w && naturalSize.h ? naturalSize.w / naturalSize.h : 1;
      const normRatio = targetRatio ? targetRatio / imgRatio : null;

      if (ds.handle === "move") {
        setCrop({
          x: clamp(sc.x + dx, 0, 1 - sc.w),
          y: clamp(sc.y + dy, 0, 1 - sc.h),
          w: sc.w,
          h: sc.h,
        });
        return;
      }

      let left = sc.x;
      let top = sc.y;
      let right = sc.x + sc.w;
      let bottom = sc.y + sc.h;

      if (ds.handle === "nw" || ds.handle === "sw") {
        left = clamp(sc.x + dx, 0, right - MIN_CROP);
      }
      if (ds.handle === "ne" || ds.handle === "se") {
        right = clamp(sc.x + sc.w + dx, left + MIN_CROP, 1);
      }
      if (ds.handle === "nw" || ds.handle === "ne") {
        top = clamp(sc.y + dy, 0, bottom - MIN_CROP);
      }
      if (ds.handle === "sw" || ds.handle === "se") {
        bottom = clamp(sc.y + sc.h + dy, top + MIN_CROP, 1);
      }

      let w = right - left;
      let h = bottom - top;

      if (normRatio) {
        h = w / normRatio;
        if (ds.handle === "nw" || ds.handle === "ne") {
          top = bottom - h;
          if (top < 0) {
            top = 0;
            h = bottom;
            w = h * normRatio;
            if (ds.handle === "nw") left = right - w;
            else right = left + w;
          }
        } else {
          bottom = top + h;
          if (bottom > 1) {
            bottom = 1;
            h = 1 - top;
            w = h * normRatio;
            if (ds.handle === "sw") left = right - w;
            else right = left + w;
          }
        }
        left = clamp(left, 0, 1 - MIN_CROP);
        top = clamp(top, 0, 1 - MIN_CROP);
        w = clamp(w, MIN_CROP, 1 - left);
        h = clamp(h, MIN_CROP, 1 - top);
      }

      setCrop({ x: left, y: top, w, h });
    };

    const onPointerUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [aspect, naturalSize]);

  const handleApply = async () => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    setApplying(true);
    try {
      const sx = Math.round(crop.x * img.naturalWidth);
      const sy = Math.round(crop.y * img.naturalHeight);
      const sw = Math.max(1, Math.round(crop.w * img.naturalWidth));
      const sh = Math.max(1, Math.round(crop.h * img.naturalHeight));

      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const lowerMime = (mimeType || "").toLowerCase();
      const lowerName = fileName.toLowerCase();
      let outMime = "image/png";
      let outExt = ".png";
      if (lowerMime === "image/jpeg" || lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) {
        outMime = "image/jpeg";
        outExt = ".jpg";
      } else if (lowerMime === "image/webp" || lowerName.endsWith(".webp")) {
        outMime = "image/webp";
        outExt = ".webp";
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outMime, outMime === "image/png" ? undefined : 0.92)
      );
      if (!blob) return;

      const baseName = fileName.replace(/\.[^.]+$/, "") || "logo";
      const croppedFile = new File([blob], `${baseName}_cropped${outExt}`, {
        type: outMime,
        lastModified: Date.now(),
      });
      onApply(croppedFile);
    } finally {
      setApplying(false);
    }
  };

  const outPxW = Math.round(crop.w * naturalSize.w);
  const outPxH = Math.round(crop.h * naturalSize.h);

  return (
    <div className="space-y-3" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Crop className="size-4 text-primary" />
          <span>{isRtl ? "برش تصویر لوگو" : "Crop Logo Image"}</span>
        </div>
        {naturalSize.w > 0 && (
          <span className="text-[11px] font-mono text-muted-foreground" dir="ltr">
            {outPxW} × {outPxH} px
          </span>
        )}
      </div>

      {/* Crop Stage */}
      <div
        className={cn(
          "relative w-full flex items-center justify-center rounded-2xl border border-border/80 p-3 overflow-hidden select-none",
          darkBg
            ? "bg-slate-900 dark:bg-zinc-950"
            : "bg-[linear-gradient(45deg,#e5e7eb_25%,transparent_25%),linear-gradient(-45deg,#e5e7eb_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e5e7eb_75%),linear-gradient(-45deg,transparent_75%,#e5e7eb_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0] dark:bg-zinc-900"
        )}
      >
        <div ref={stageRef} className="relative inline-block max-w-full leading-none touch-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Crop preview"
            crossOrigin="anonymous"
            onLoad={handleImageLoad}
            draggable={false}
            className="block max-h-56 max-w-full w-auto h-auto pointer-events-none select-none"
          />

          {/* Dimmed overlay outside crop box */}
          <div
            className="absolute inset-0 pointer-events-none bg-black/45"
            style={{
              clipPath: `polygon(
                0% 0%, 100% 0%, 100% 100%, 0% 100%,
                0% ${crop.y * 100}%,
                ${crop.x * 100}% ${crop.y * 100}%,
                ${crop.x * 100}% ${(crop.y + crop.h) * 100}%,
                ${(crop.x + crop.w) * 100}% ${(crop.y + crop.h) * 100}%,
                ${(crop.x + crop.w) * 100}% ${crop.y * 100}%,
                0% ${crop.y * 100}%
              )`,
            }}
          />

          {/* Active crop rectangle */}
          <div
            onPointerDown={onPointerDown("move")}
            className="absolute border-2 border-primary shadow-[0_0_0_1px_rgba(255,255,255,0.65)] cursor-move"
            style={{
              left: `${crop.x * 100}%`,
              top: `${crop.y * 100}%`,
              width: `${crop.w * 100}%`,
              height: `${crop.h * 100}%`,
            }}
          >
            {/* Subtle rule-of-thirds grid */}
            <div className="absolute inset-0 pointer-events-none opacity-35">
              <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white" />
              <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white" />
              <div className="absolute top-1/3 left-0 right-0 h-px bg-white" />
              <div className="absolute top-2/3 left-0 right-0 h-px bg-white" />
            </div>

            {/* Corner Resize Handles */}
            <span
              onPointerDown={onPointerDown("nw")}
              className="absolute -top-2 -left-2 size-4 rounded-full bg-primary border-2 border-white shadow cursor-nwse-resize"
            />
            <span
              onPointerDown={onPointerDown("ne")}
              className="absolute -top-2 -right-2 size-4 rounded-full bg-primary border-2 border-white shadow cursor-nesw-resize"
            />
            <span
              onPointerDown={onPointerDown("sw")}
              className="absolute -bottom-2 -left-2 size-4 rounded-full bg-primary border-2 border-white shadow cursor-nesw-resize"
            />
            <span
              onPointerDown={onPointerDown("se")}
              className="absolute -bottom-2 -right-2 size-4 rounded-full bg-primary border-2 border-white shadow cursor-nwse-resize"
            />
          </div>
        </div>
      </div>

      {/* Presets & Quick Tools */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(
            [
              { id: "free", fa: "آزاد", en: "Free" },
              { id: "1:1", fa: "1:1", en: "1:1" },
              { id: "16:9", fa: "16:9", en: "16:9" },
              { id: "3:1", fa: "3:1", en: "3:1" },
            ] as const
          ).map((p) => (
            <Button
              key={p.id}
              type="button"
              size="sm"
              variant={aspect === p.id ? "default" : "outline"}
              onClick={() => applyAspectPreset(p.id)}
              className="h-7 px-2.5 text-[11px] rounded-lg cursor-pointer"
            >
              {isRtl ? p.fa : p.en}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleAutoTrim}
            className="h-7 px-2.5 text-[11px] rounded-lg gap-1 cursor-pointer"
            title={isRtl ? "حذف خودکار حاشیه‌های خالی یا سفید" : "Auto-trim empty or white borders"}
          >
            <MagicWand className="size-3.5 text-primary" />
            <span>{isRtl ? "حذف حاشیه" : "Auto Trim"}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleReset}
            className="h-7 px-2 text-[11px] rounded-lg cursor-pointer"
            title={isRtl ? "بازگردانی به تمام تصویر" : "Reset to full image"}
          >
            <ArrowsCounterClockwise className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Crop Action Buttons */}
      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onCancel}
          className="h-8 px-3 text-xs rounded-xl gap-1 cursor-pointer"
        >
          <X className="size-3.5" />
          <span>{isRtl ? "انصراف از برش" : "Cancel Crop"}</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="default"
          disabled={applying || !naturalSize.w}
          onClick={handleApply}
          className="h-8 px-3 text-xs rounded-xl gap-1 cursor-pointer"
        >
          <Check className="size-3.5" />
          <span>{isRtl ? "اعمال برش" : "Apply Crop"}</span>
        </Button>
      </div>
    </div>
  );
}
