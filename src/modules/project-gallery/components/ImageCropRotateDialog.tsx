"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  Check,
  Crop,
  FlipHorizontal,
  FlipVertical,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Sun,
  CircleHalf as ContrastIcon,
  Sliders,
} from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type AspectPresetId = "free" | "1:1" | "4:3" | "3:2" | "16:9";
type BgFillId = "transparent" | "white" | "dark";

const ASPECT_PRESETS: Array<{ id: AspectPresetId; label: string; ratio: number | null }> = [
  { id: "free", label: "Free", ratio: null },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
];

interface CropRect {
  /** Normalized 0..1 relative to the rendered viewport */
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ImageCropRotateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string | null;
  imageTitle: string;
  onApply: (file: File) => Promise<void>;
}

const DEFAULT_CROP: CropRect = { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };
const MIN_CROP = 0.12;

export function ImageCropRotateDialog({
  open,
  onOpenChange,
  imageUrl,
  imageTitle,
  onApply,
}: ImageCropRotateDialogProps) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [rotation, setRotation] = useState(0); // multiples of 90
  const [straighten, setStraighten] = useState(0); // -45..45
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [aspectId, setAspectId] = useState<AspectPresetId>("free");
  const [bgFill, setBgFill] = useState<BgFillId>("transparent");
  const [crop, setCrop] = useState<CropRect>(DEFAULT_CROP);
  const [showAdjust, setShowAdjust] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{
    mode: "move" | "nw" | "ne" | "sw" | "se";
    startX: number;
    startY: number;
    startCrop: CropRect;
    stageW: number;
    stageH: number;
  } | null>(null);

  const resetAll = useCallback(() => {
    setRotation(0);
    setStraighten(0);
    setFlipX(false);
    setFlipY(false);
    setZoom(1);
    setBrightness(100);
    setContrast(100);
    setAspectId("free");
    setBgFill("transparent");
    setCrop(DEFAULT_CROP);
  }, []);

  useEffect(() => {
    if (!open || !imageUrl) {
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setNaturalSize({ w: 0, h: 0 });
      setLoadError(null);
      return;
    }

    resetAll();
    let cancelled = false;
    let createdUrl: string | null = null;
    setLoading(true);
    setLoadError(null);

    fetch(imageUrl, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(
            isFa
              ? "امکان بارگذاری تصویر برای ویرایش وجود ندارد"
              : "Failed to load image for editing"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [open, imageUrl, isFa, resetAll]);

  const applyAspectPreset = (id: AspectPresetId) => {
    setAspectId(id);
    const preset = ASPECT_PRESETS.find((p) => p.id === id);
    if (!preset?.ratio || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const stageRatio = rect.width / Math.max(1, rect.height);
    const targetNormRatio = preset.ratio / stageRatio;

    let w = 0.84;
    let h = w / targetNormRatio;
    if (h > 0.84) {
      h = 0.84;
      w = h * targetNormRatio;
    }
    w = Math.max(MIN_CROP, Math.min(1, w));
    h = Math.max(MIN_CROP, Math.min(1, h));
    setCrop({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      w,
      h,
    });
  };

  const startDrag = (
    mode: "move" | "nw" | "ne" | "sw" | "se",
    e: React.PointerEvent
  ) => {
    if (!stageRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = stageRef.current.getBoundingClientRect();
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
      stageW: Math.max(1, rect.width),
      stageH: Math.max(1, rect.height),
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / d.stageW;
    const dy = (e.clientY - d.startY) / d.stageH;
    const s = d.startCrop;
    const preset = ASPECT_PRESETS.find((p) => p.id === aspectId);
    const normRatio = preset?.ratio ? preset.ratio / (d.stageW / d.stageH) : null;

    if (d.mode === "move") {
      setCrop({
        x: Math.max(0, Math.min(1 - s.w, s.x + dx)),
        y: Math.max(0, Math.min(1 - s.h, s.y + dy)),
        w: s.w,
        h: s.h,
      });
      return;
    }

    let x = s.x;
    let y = s.y;
    let w = s.w;
    let h = s.h;

    if (d.mode.includes("e")) {
      w = Math.max(MIN_CROP, Math.min(1 - s.x, s.w + dx));
    }
    if (d.mode.includes("w")) {
      const nextX = Math.max(0, Math.min(s.x + s.w - MIN_CROP, s.x + dx));
      w = s.x + s.w - nextX;
      x = nextX;
    }
    if (d.mode.includes("s")) {
      h = Math.max(MIN_CROP, Math.min(1 - s.y, s.h + dy));
    }
    if (d.mode.includes("n")) {
      const nextY = Math.max(0, Math.min(s.y + s.h - MIN_CROP, s.y + dy));
      h = s.y + s.h - nextY;
      y = nextY;
    }

    if (normRatio) {
      h = w / normRatio;
      if (y + h > 1) {
        h = 1 - y;
        w = h * normRatio;
      }
      if (x + w > 1) {
        w = 1 - x;
        h = w / normRatio;
      }
      w = Math.max(MIN_CROP, w);
      h = Math.max(MIN_CROP, h);
    }

    setCrop({ x, y, w, h });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const totalAngleDeg = rotation + straighten;

  const handleApply = async () => {
    if (!imgRef.current || !stageRef.current || !blobUrl || saving) return;
    setSaving(true);
    try {
      const stageRect = stageRef.current.getBoundingClientRect();
      const stageW = Math.max(1, stageRect.width);
      const stageH = Math.max(1, stageRect.height);
      const img = imgRef.current;
      const natW = Math.max(1, img.naturalWidth);
      const natH = Math.max(1, img.naturalHeight);

      // Compute rendered image size using object-contain inside stage
      const fitScale = Math.min(stageW / natW, stageH / natH);
      const dispW = natW * fitScale;
      const dispH = natH * fitScale;

      // Export scale: preserve high resolution (capped at 1800px on longest crop edge)
      const cropStageW = crop.w * stageW;
      const cropStageH = crop.h * stageH;
      const rawScale = 1 / fitScale;
      const maxEdge = Math.max(cropStageW * rawScale, cropStageH * rawScale);
      const exportScale = maxEdge > 1800 ? rawScale * (1800 / maxEdge) : rawScale;

      const outW = Math.max(1, Math.round(cropStageW * exportScale));
      const outH = Math.max(1, Math.round(cropStageH * exportScale));

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      if (bgFill === "white") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, outW, outH);
      } else if (bgFill === "dark") {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(0, 0, outW, outH);
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;

      // Shift coordinate system so crop top-left maps to (0,0)
      ctx.scale(exportScale, exportScale);
      ctx.translate(-crop.x * stageW, -crop.y * stageH);

      // Transform around stage center (exact match with CSS preview)
      ctx.translate(stageW / 2, stageH / 2);
      ctx.rotate((totalAngleDeg * Math.PI) / 180);
      ctx.scale(flipX ? -zoom : zoom, flipY ? -zoom : zoom);
      ctx.drawImage(img, -dispW / 2, -dispH / 2, dispW, dispH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png", 0.95)
      );
      if (!blob) throw new Error("Failed to export edited image");

      const safeBase =
        (imageTitle || "edited-image")
          .replace(/[^\w\u0600-\u06FF-]+/g, "_")
          .replace(/^_+|_+$/g, "")
          .slice(0, 48) || "edited-image";
      const file = new File([blob], `${safeBase}_edited.png`, {
        type: "image/png",
      });

      await onApply(file);
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : isFa
            ? "خطا در اعمال تغییرات تصویر"
            : "Failed to apply image edits"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[95vw] max-w-[920px] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[920px]">
        <DialogHeader className="border-b border-border/70 bg-muted/20 px-5 py-3.5 pe-12">
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Crop className="size-4.5 text-primary" />
            <span className="truncate">
              {isFa
                ? `ویرایش تصویر — ${imageTitle}`
                : `Edit Image — ${imageTitle}`}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 sm:p-5">
          {/* Quick Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/25 p-2">
            <div className="flex flex-wrap items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                title={isFa ? "چرخش ۹۰° چپ" : "Rotate 90° Left"}
              >
                <ArrowCounterClockwise className="size-3.5" />
                <span className="hidden sm:inline">{isFa ? "۹۰° چپ" : "-90°"}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                title={isFa ? "چرخش ۹۰° راست" : "Rotate 90° Right"}
              >
                <ArrowClockwise className="size-3.5" />
                <span className="hidden sm:inline">{isFa ? "۹۰° راست" : "+90°"}</span>
              </Button>
              <Button
                type="button"
                variant={flipX ? "default" : "outline"}
                size="sm"
                onClick={() => setFlipX((v) => !v)}
                className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                title={isFa ? "قرینه افقی" : "Flip Horizontal"}
              >
                <FlipHorizontal className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant={flipY ? "default" : "outline"}
                size="sm"
                onClick={() => setFlipY((v) => !v)}
                className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                title={isFa ? "قرینه عمودی" : "Flip Vertical"}
              >
                <FlipVertical className="size-3.5" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {ASPECT_PRESETS.map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  size="sm"
                  variant={aspectId === p.id ? "default" : "ghost"}
                  onClick={() => applyAspectPreset(p.id)}
                  className="h-7 rounded-md px-2 font-mono text-[11px]"
                >
                  {p.id === "free" ? (isFa ? "آزاد" : "Free") : p.label}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant={showAdjust ? "secondary" : "outline"}
                onClick={() => setShowAdjust((v) => !v)}
                className="h-8 gap-1 rounded-lg px-2.5 text-xs"
              >
                <Sliders className="size-3.5" />
                <span className="hidden sm:inline">{isFa ? "نور و کنتراست" : "Adjust"}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={resetAll}
                className="h-8 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                {isFa ? "بازنشانی" : "Reset"}
              </Button>
            </div>
          </div>

          {/* Interactive Stage */}
          <div
            ref={stageRef}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onWheel={(e) => {
              if (!blobUrl) return;
              e.preventDefault();
              setZoom((z) =>
                Math.max(0.5, Math.min(3, Number((z + (e.deltaY < 0 ? 0.1 : -0.1)).toFixed(2))))
              );
            }}
            className={cn(
              "relative mx-auto flex h-[340px] w-full max-w-[820px] touch-none select-none items-center justify-center overflow-hidden rounded-xl border border-border/80 sm:h-[400px]",
              bgFill === "white"
                ? "bg-white"
                : bgFill === "dark"
                  ? "bg-slate-800"
                  : "bg-[repeating-conic-gradient(#cbd5e1_0%_25%,#f1f5f9_0%_50%)] bg-[length:20px_20px] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)]"
            )}
          >
            {loading ? (
              <span className="text-xs font-medium text-muted-foreground">
                {isFa ? "در حال بارگذاری تصویر..." : "Loading image..."}
              </span>
            ) : loadError ? (
              <span className="text-xs font-medium text-destructive">{loadError}</span>
            ) : blobUrl ? (
              <>
                <img
                  ref={imgRef}
                  src={blobUrl}
                  alt={imageTitle}
                  draggable={false}
                  onLoad={(e) =>
                    setNaturalSize({
                      w: e.currentTarget.naturalWidth,
                      h: e.currentTarget.naturalHeight,
                    })
                  }
                  style={{
                    transform: `rotate(${totalAngleDeg}deg) scale(${flipX ? -zoom : zoom}, ${flipY ? -zoom : zoom})`,
                    filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                  }}
                  className="pointer-events-none h-full w-full object-contain transition-transform duration-75"
                />

                {/* Crop Frame Overlay */}
                <div
                  onPointerDown={(e) => startDrag("move", e)}
                  style={{
                    left: `${crop.x * 100}%`,
                    top: `${crop.y * 100}%`,
                    width: `${crop.w * 100}%`,
                    height: `${crop.h * 100}%`,
                    boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.52)",
                  }}
                  className="absolute cursor-move border-2 border-white/95 shadow-lg"
                >
                  {/* Rule of thirds grid */}
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                    <div className="border-b border-e border-white/30" />
                    <div className="border-b border-e border-white/30" />
                    <div className="border-b border-white/30" />
                    <div className="border-b border-e border-white/30" />
                    <div className="border-b border-e border-white/30" />
                    <div className="border-b border-white/30" />
                    <div className="border-e border-white/30" />
                    <div className="border-e border-white/30" />
                    <div />
                  </div>

                  {/* Corner resize handles */}
                  {(["nw", "ne", "sw", "se"] as const).map((corner) => (
                    <div
                      key={corner}
                      onPointerDown={(e) => startDrag(corner, e)}
                      className={cn(
                        "absolute h-4 w-4 rounded-sm border-2 border-primary bg-white shadow",
                        corner === "nw" && "-left-2 -top-2 cursor-nwse-resize",
                        corner === "ne" && "-right-2 -top-2 cursor-nesw-resize",
                        corner === "sw" && "-bottom-2 -left-2 cursor-nesw-resize",
                        corner === "se" && "-bottom-2 -right-2 cursor-nwse-resize"
                      )}
                    />
                  ))}
                </div>
              </>
            ) : null}
          </div>

          {/* Zoom + Straighten + Background Controls */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-muted/15 p-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <Label className="text-xs font-medium">{isFa ? "بزرگ‌نمایی" : "Zoom"}</Label>
                <span dir="ltr" className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MagnifyingGlassMinus className="size-3.5 shrink-0 text-muted-foreground" />
                <Slider
                  min={0.5}
                  max={3}
                  step={0.05}
                  value={[zoom]}
                  onValueChange={([v]) => setZoom(v)}
                />
                <MagnifyingGlassPlus className="size-3.5 shrink-0 text-muted-foreground" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <Label className="text-xs font-medium">{isFa ? "زاویه دقیق" : "Straighten"}</Label>
                <span dir="ltr" className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {totalAngleDeg}°
                </span>
              </div>
              <Slider
                min={-45}
                max={45}
                step={1}
                value={[straighten]}
                onValueChange={([v]) => setStraighten(v)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{isFa ? "پس‌زمینه خروجی" : "Output Fill"}</Label>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: "transparent", label: isFa ? "شفاف" : "Transparent" },
                    { id: "white", label: isFa ? "سفید" : "White" },
                    { id: "dark", label: isFa ? "تیره" : "Dark" },
                  ] as const
                ).map((opt) => (
                  <Button
                    key={opt.id}
                    type="button"
                    size="sm"
                    variant={bgFill === opt.id ? "default" : "outline"}
                    onClick={() => setBgFill(opt.id)}
                    className="h-7 flex-1 rounded-lg px-1.5 text-[11px]"
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Optional Brightness / Contrast */}
          {showAdjust && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-muted/15 p-3 sm:grid-cols-2 animate-in fade-in duration-150">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Sun className="size-3.5 text-amber-500" />
                    {isFa ? "روشنایی" : "Brightness"}
                  </span>
                  <span dir="ltr" className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {brightness}%
                  </span>
                </div>
                <Slider
                  min={50}
                  max={150}
                  step={1}
                  value={[brightness]}
                  onValueChange={([v]) => setBrightness(v)}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <ContrastIcon className="size-3.5 text-sky-500" />
                    {isFa ? "کنتراست" : "Contrast"}
                  </span>
                  <span dir="ltr" className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {contrast}%
                  </span>
                </div>
                <Slider
                  min={50}
                  max={150}
                  step={1}
                  value={[contrast]}
                  onValueChange={([v]) => setContrast(v)}
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mx-0 mb-0 flex items-center justify-between border-t border-border/70 bg-muted/10 px-5 py-3.5">
          <span dir="ltr" className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {naturalSize.w > 0 ? `${naturalSize.w}×${naturalSize.h} px` : ""}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              {isFa ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              loading={saving}
              disabled={!blobUrl || loading}
              onClick={handleApply}
              className="gap-1.5"
            >
              {!saving && <Check className="size-3.5" />}
              <span>{saving ? (isFa ? "در حال ذخیره..." : "Applying...") : isFa ? "اعمال و ذخیره تصویر" : "Apply & Save"}</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
