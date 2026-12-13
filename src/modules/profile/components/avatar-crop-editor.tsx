"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, Check, FlipHorizontal as FlipHorizontal2, SpinnerGap as Loader2, ArrowsOutCardinal as Move, ArrowCounterClockwise as RotateCcw, ArrowClockwise as RotateCw, Trash, UploadSimple as Upload, MagnifyingGlassPlus as ZoomIn, MagnifyingGlassMinus as ZoomOut, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Crosshair } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const VIEWPORT_SIZE = 240;
const EXPORT_SIZE = 512;

const BG_PRESETS = [
  { id: "none", value: "transparent", labelFa: "شفاف", labelEn: "Transparent" },
  { id: "white", value: "#ffffff", labelFa: "سفید", labelEn: "White" },
  { id: "slate", value: "#f1f5f9", labelFa: "خاکستری روشن", labelEn: "Light Slate" },
  { id: "dark", value: "#0f172a", labelFa: "تیره", labelEn: "Dark" },
  { id: "blue", value: "#0284c7", labelFa: "آبی", labelEn: "Blue" },
] as const;

interface AvatarCropEditorProps {
  currentImage: string | null;
  fallbackColor: string;
  initialLetter: string;
  userName: string;
  isRtl: boolean;
  onSave: (croppedDataUrl: string | null) => Promise<void>;
  onCancel?: () => void;
}

export function AvatarCropEditor({
  currentImage,
  fallbackColor,
  initialLetter,
  userName,
  isRtl,
  onSave,
  onCancel,
}: AvatarCropEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ dragging: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const [sourceImage, setSourceImage] = useState<string | null>(currentImage);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [posX, setPosX] = useState<number>(0);
  const [posY, setPosY] = useState<number>(0);
  const [rotation, setRotation] = useState<number>(0);
  const [flipX, setFlipX] = useState<boolean>(false);
  const [bgColor, setBgColor] = useState<string>("#ffffff");
  const [maskShape, setMaskShape] = useState<"circle" | "rounded">("circle");
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    setSourceImage(currentImage);
    setZoom(1);
    setPosX(0);
    setPosY(0);
    setRotation(0);
    setFlipX(false);
  }, [currentImage]);

  useEffect(() => {
    if (!sourceImage) {
      setNaturalSize({ w: 0, h: 0 });
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      setNaturalSize({ w: img.naturalWidth || 512, h: img.naturalHeight || 512 });
    };
    img.src = sourceImage;
  }, [sourceImage]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(isRtl ? "لطفاً یک فایل تصویری معتبر انتخاب نمایید." : "Please select a valid image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error(isRtl ? "حجم تصویر نباید بیشتر از ۸ مگابایت باشد." : "Image size must not exceed 8MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setSourceImage(dataUrl);
      setZoom(1);
      setPosX(0);
      setPosY(0);
      setRotation(0);
      setFlipX(false);
      toast.info(
        isRtl
          ? "تصویر بارگذاری شد. کادر، بزرگ‌نمایی و موقعیت را تنظیم کرده و ذخیره کنید."
          : "Image loaded. Adjust crop, zoom, and position, then save."
      );
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const resetTransforms = () => {
    setZoom(1);
    setPosX(0);
    setPosY(0);
    setRotation(0);
    setFlipX(false);
  };

  // Base cover scale so image fills VIEWPORT_SIZE at zoom = 1
  const getBaseDisplaySize = () => {
    if (!naturalSize.w || !naturalSize.h) {
      return { width: VIEWPORT_SIZE, height: VIEWPORT_SIZE };
    }
    const ratio = naturalSize.w / naturalSize.h;
    if (ratio >= 1) {
      return { width: VIEWPORT_SIZE * ratio, height: VIEWPORT_SIZE };
    }
    return { width: VIEWPORT_SIZE, height: VIEWPORT_SIZE / ratio };
  };

  const baseSize = getBaseDisplaySize();

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceImage) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: posX,
      originY: posY,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.dragging) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    const limit = VIEWPORT_SIZE * zoom;
    setPosX(Math.max(-limit, Math.min(limit, dragStateRef.current.originX + dx)));
    setPosY(Math.max(-limit, Math.min(limit, dragStateRef.current.originY + dy)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.dragging) {
      dragStateRef.current.dragging = false;
      setIsDragging(false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!sourceImage) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((prev) => Number(Math.max(0.7, Math.min(3.5, prev + delta)).toFixed(2)));
  };

  const exportCroppedDataUrl = async (): Promise<string | null> => {
    if (!sourceImage) return null;
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Image load failed"));
      img.src = sourceImage;
    });

    const canvas = document.createElement("canvas");
    canvas.width = EXPORT_SIZE;
    canvas.height = EXPORT_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");

    if (bgColor && bgColor !== "transparent") {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
    } else {
      ctx.clearRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
    }

    const scaleFactor = EXPORT_SIZE / VIEWPORT_SIZE;
    const drawBase = getBaseDisplaySize();
    const drawW = drawBase.width * scaleFactor;
    const drawH = drawBase.height * scaleFactor;

    ctx.save();
    ctx.translate(EXPORT_SIZE / 2 + posX * scaleFactor, EXPORT_SIZE / 2 + posY * scaleFactor);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipX ? -zoom : zoom, zoom);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    const usePng = bgColor === "transparent";
    return usePng ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.9);
  };

  const handleConfirmSave = async () => {
    if (!sourceImage) {
      setIsSaving(true);
      try {
        await onSave(null);
      } finally {
        setIsSaving(false);
      }
      return;
    }

    setIsSaving(true);
    try {
      const cropped = await exportCroppedDataUrl();
      await onSave(cropped);
    } catch (err) {
      console.error("Crop export failed, falling back to direct image:", err);
      await onSave(sourceImage);
    } finally {
      setIsSaving(false);
    }
  };

  const hasChanges =
    sourceImage !== currentImage ||
    zoom !== 1 ||
    posX !== 0 ||
    posY !== 0 ||
    rotation !== 0 ||
    flipX;

  return (
    <div className="space-y-6">
      <input
        type="file"
        ref={fileInputRef}
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-6 items-start">
        {/* Left: Interactive Crop & Pan Stage */}
        <div className="flex flex-col items-center p-5 rounded-3xl bg-muted/20 border border-border/50 space-y-4">
          <div className="flex items-center justify-between w-full">
            <Badge variant="outline" className="text-[11px] font-semibold gap-1 bg-background/80">
              <Move className="size-3 text-primary" />
              <span>{isRtl ? "کادر برش و موقعیت" : "Crop & Frame"}</span>
            </Badge>
            <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/40">
              <Button
                type="button"
                variant={maskShape === "circle" ? "default" : "ghost"}
                size="sm"
                onClick={() => setMaskShape("circle")}
                className="h-6 px-2 text-[10px] rounded-md"
              >
                {isRtl ? "دایره" : "Circle"}
              </Button>
              <Button
                type="button"
                variant={maskShape === "rounded" ? "default" : "ghost"}
                size="sm"
                onClick={() => setMaskShape("rounded")}
                className="h-6 px-2 text-[10px] rounded-md"
              >
                {isRtl ? "مربع" : "Square"}
              </Button>
            </div>
          </div>

          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            style={{
              width: VIEWPORT_SIZE,
              height: VIEWPORT_SIZE,
              backgroundColor: sourceImage
                ? bgColor === "transparent"
                  ? undefined
                  : bgColor
                : fallbackColor || "#0284c7",
            }}
            className={cn(
              "relative overflow-hidden select-none touch-none border-2 shadow-inner flex items-center justify-center transition-shadow",
              maskShape === "circle" ? "rounded-full" : "rounded-2xl",
              sourceImage
                ? isDragging
                  ? "cursor-grabbing border-primary ring-4 ring-primary/20"
                  : "cursor-grab border-primary/50 hover:border-primary"
                : "border-border/50"
            )}
          >
            {sourceImage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sourceImage}
                  alt={userName}
                  draggable={false}
                  style={{
                    width: `${baseSize.width}px`,
                    height: `${baseSize.height}px`,
                    maxWidth: "none",
                    maxHeight: "none",
                    transform: `translate(${posX}px, ${posY}px) rotate(${rotation}deg) scale(${flipX ? -zoom : zoom}, ${zoom})`,
                  }}
                  className="pointer-events-none select-none will-change-transform"
                />
                {/* Subtle Alignment Rule-of-Thirds Grid */}
                <div
                  className={cn(
                    "pointer-events-none absolute inset-0 transition-opacity duration-150",
                    isDragging ? "opacity-80" : "opacity-25 hover:opacity-50"
                  )}
                >
                  <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-white/70 shadow-xs" />
                  <div className="absolute inset-x-0 top-2/3 border-t border-dashed border-white/70 shadow-xs" />
                  <div className="absolute inset-y-0 left-1/3 border-l border-dashed border-white/70 shadow-xs" />
                  <div className="absolute inset-y-0 left-2/3 border-l border-dashed border-white/70 shadow-xs" />
                </div>
              </>
            ) : (
              <span className="text-5xl font-black text-white select-none">
                {initialLetter}
              </span>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
            {sourceImage
              ? isRtl
                ? "تصویر را با ماوس بکشید یا با اسکرول بزرگ‌نمایی کنید"
                : "Drag image to reposition or scroll to zoom"
              : isRtl
              ? "برای شروع برش، یک عکس بارگذاری کنید"
              : "Upload an image to crop and adjust framing"}
          </p>

          {/* Compact Action Upload / Remove */}
          <div className="flex items-center gap-2 w-full justify-center">
            <Button
              type="button"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="gap-1.5 text-xs font-semibold rounded-xl h-9 px-3.5 cursor-pointer"
            >
              <Upload className="size-3.5" />
              <span>
                {sourceImage
                  ? isRtl
                    ? "تغییر عکس"
                    : "Change Photo"
                  : isRtl
                  ? "انتخاب عکس"
                  : "Upload Photo"}
              </span>
            </Button>

            {sourceImage && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSaving}
                onClick={async () => {
                  setSourceImage(null);
                  resetTransforms();
                  await onSave(null);
                }}
                className="gap-1 text-xs rounded-xl h-9 px-3 text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 border-border/60 cursor-pointer"
              >
                <Trash className="size-3.5" />
                <span>{isRtl ? "حذف" : "Remove"}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Right: Precision Framing Controls */}
        <div className="flex flex-col gap-5">
          <div>
            <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Camera className="size-4 text-primary" />
              <span>
                {isRtl ? "ویرایشگر پیشرفته برش و موقعیت تصویر" : "Advanced Photo Crop & Positioning"}
              </span>
            </h4>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {isRtl
                ? "می‌توانید بزرگ‌نمایی، چرخش، قرینه‌سازی و موقعیت دقیق چهره را تنظیم کنید تا تصویر نهایی با کیفیت بالا و به‌صورت پایدار ذخیره شود."
                : "Fine-tune zoom, rotation, flip, and alignment. Your cropped portrait saves durably across all sessions."}
            </p>
          </div>

          <div
            className={cn(
              "space-y-5 p-4 sm:p-5 rounded-2xl bg-muted/15 border border-border/50 transition-opacity",
              !sourceImage && "opacity-50 pointer-events-none"
            )}
          >
            {/* Zoom Control */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <ZoomIn className="size-3.5 text-primary" />
                  <span>{isRtl ? "بزرگ‌نمایی (Zoom)" : "Zoom"}</span>
                </span>
                <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md" dir="ltr">
                  {Math.round(zoom * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-3" dir="ltr">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg shrink-0"
                  onClick={() => setZoom((z) => Number(Math.max(0.7, z - 0.1).toFixed(2)))}
                >
                  <ZoomOut className="size-3.5" />
                </Button>
                <Slider
                  value={[zoom]}
                  min={0.7}
                  max={3.5}
                  step={0.05}
                  onValueChange={([v]) => setZoom(v)}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg shrink-0"
                  onClick={() => setZoom((z) => Number(Math.min(3.5, z + 0.1).toFixed(2)))}
                >
                  <ZoomIn className="size-3.5" />
                </Button>
              </div>
            </div>

            {/* Rotation & Flip Controls */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <RotateCw className="size-3.5 text-primary" />
                  <span>{isRtl ? "چرخش و تراز افقی" : "Rotation & Straighten"}</span>
                </span>
                <span className="font-mono font-bold text-muted-foreground" dir="ltr">
                  {rotation}°
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 rounded-xl text-xs gap-1 cursor-pointer"
                  onClick={() => setRotation((r) => ((r - 90 + 180) % 360) - 180)}
                >
                  <RotateCcw className="size-3.5" />
                  <span dir="ltr">-90°</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 rounded-xl text-xs gap-1 cursor-pointer"
                  onClick={() => setRotation((r) => ((r + 90 + 180) % 360) - 180)}
                >
                  <RotateCw className="size-3.5" />
                  <span dir="ltr">+90°</span>
                </Button>
                <Button
                  type="button"
                  variant={flipX ? "default" : "outline"}
                  size="sm"
                  className="h-8 px-2.5 rounded-xl text-xs gap-1 cursor-pointer"
                  onClick={() => setFlipX((f) => !f)}
                >
                  <FlipHorizontal2 className="size-3.5" />
                  <span>{isRtl ? "قرینه" : "Flip"}</span>
                </Button>
                <div className="flex-1 min-w-[120px] ps-2" dir="ltr">
                  <Slider
                    value={[rotation]}
                    min={-180}
                    max={180}
                    step={1}
                    onValueChange={([v]) => setRotation(v)}
                  />
                </div>
              </div>
            </div>

            {/* Position Nudge & Reset Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-foreground me-1">
                  {isRtl ? "تنظیم موقعیت:" : "Nudge Position:"}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  onClick={() => setPosX((x) => x - 8)}
                  title={isRtl ? "چپ" : "Left"}
                >
                  <ArrowLeft className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  onClick={() => setPosY((y) => y - 8)}
                  title={isRtl ? "بالا" : "Up"}
                >
                  <ArrowUp className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  onClick={() => setPosY((y) => y + 8)}
                  title={isRtl ? "پایین" : "Down"}
                >
                  <ArrowDown className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  onClick={() => setPosX((x) => x + 8)}
                  title={isRtl ? "راست" : "Right"}
                >
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetTransforms}
                className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1 rounded-lg cursor-pointer"
              >
                <Crosshair className="size-3.5" />
                <span>{isRtl ? "مرکز و بازنشانی" : "Reset Framing"}</span>
              </Button>
            </div>

            {/* PNG Canvas Background */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40">
              <span className="text-xs font-medium text-muted-foreground">
                {isRtl ? "پس‌زمینه برش:" : "Crop Background:"}
              </span>
              <div className="flex items-center gap-1.5">
                {BG_PRESETS.map((bg) => (
                  <Button
                    key={bg.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setBgColor(bg.value)}
                    title={isRtl ? bg.labelFa : bg.labelEn}
                    className={cn(
                      "h-7 px-2 rounded-lg text-[10px] font-medium cursor-pointer flex items-center gap-1",
                      bgColor === bg.value && "ring-2 ring-primary border-primary"
                    )}
                  >
                    <span
                      className="size-3 rounded-full border border-black/15 shrink-0"
                      style={{
                        background:
                          bg.value === "transparent"
                            ? "repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%) 50% / 8px 8px"
                            : bg.value,
                      }}
                    />
                    <span>{isRtl ? bg.labelFa : bg.labelEn}</span>
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Save / Cancel Bar */}
          <div className="flex items-center gap-2.5 pt-2">
            {sourceImage && (
              <Button
                type="button"
                disabled={isSaving}
                onClick={handleConfirmSave}
                className="gap-1.5 text-xs font-bold rounded-xl h-10 px-6 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
              >
                {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                <span>
                  {hasChanges
                    ? isRtl
                      ? "برش و ذخیره پایدار تصویر"
                      : "Crop & Save Photo"
                    : isRtl
                    ? "ذخیره تصویر پروفایل"
                    : "Save Profile Picture"}
                </span>
              </Button>
            )}
            {onCancel && (
              <Button
                type="button"
                variant="ghost"
                disabled={isSaving}
                onClick={onCancel}
                className="text-xs rounded-xl h-10 px-4 cursor-pointer"
              >
                {isRtl ? "بازگشت" : "Cancel"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
