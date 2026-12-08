"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Check,
  Eraser,
  PenTool,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { FormsService } from "../services/forms.service";

interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
  t: number;
}

interface StrokePath {
  points: StrokePoint[];
  color: string;
  baseWidth: number;
  isEraser: boolean;
}

const PEN_COLORS = [
  { id: "ink", value: "#0f172a", labelFa: "مشکی", labelEn: "Ink Black" },
  { id: "navy", value: "#1e3a8a", labelFa: "آبی رسمی", labelEn: "Navy Blue" },
  { id: "royal", value: "#1d4ed8", labelFa: "آبی", labelEn: "Royal Blue" },
];

const PEN_WIDTHS = [
  { id: "thin", value: 1.8, labelFa: "نازک", labelEn: "Fine" },
  { id: "medium", value: 2.8, labelFa: "متوسط", labelEn: "Medium" },
  { id: "bold", value: 4.2, labelFa: "ضخیم", labelEn: "Bold" },
];

function renderSmoothStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: StrokePath[],
  width: number,
  height: number,
  backgroundImage?: HTMLImageElement | null
) {
  ctx.clearRect(0, 0, width, height);
  if (backgroundImage) {
    const scale = Math.min(width / backgroundImage.width, height / backgroundImage.height, 1);
    const drawW = backgroundImage.width * scale;
    const drawH = backgroundImage.height * scale;
    ctx.drawImage(backgroundImage, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
  }

  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (stroke.isEraser) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = stroke.color;
    }

    if (stroke.points.length === 1) {
      const p = stroke.points[0];
      const r = Math.max(0.9, (stroke.baseWidth * (0.6 + p.pressure * 0.6)) / 2);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = stroke.isEraser ? "rgba(0,0,0,1)" : stroke.color;
      ctx.fill();
      ctx.restore();
      continue;
    }

    // Smooth quadratic Bezier midpoint interpolation with velocity/pressure modulation
    for (let i = 1; i < stroke.points.length; i++) {
      const p0 = stroke.points[i - 1];
      const p1 = stroke.points[i];
      const midX = (p0.x + p1.x) / 2;
      const midY = (p0.y + p1.y) / 2;
      const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const dt = Math.max(1, p1.t - p0.t);
      const velocity = dist / dt;
      const pressureFactor = p1.pressure > 0 && p1.pressure !== 0.5 ? 0.55 + p1.pressure * 0.8 : 1 - Math.min(0.35, velocity * 0.08);
      const targetWidth = stroke.isEraser
        ? stroke.baseWidth * 4.5
        : Math.max(1.1, stroke.baseWidth * pressureFactor);

      ctx.beginPath();
      if (i === 1) {
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(midX, midY);
      } else {
        const prev = stroke.points[i - 2];
        const prevMidX = (prev.x + p0.x) / 2;
        const prevMidY = (prev.y + p0.y) / 2;
        ctx.moveTo(prevMidX, prevMidY);
        ctx.quadraticCurveTo(p0.x, p0.y, midX, midY);
      }
      ctx.lineWidth = targetWidth;
      ctx.stroke();
    }

    const last = stroke.points[stroke.points.length - 1];
    const prev = stroke.points[stroke.points.length - 2];
    ctx.beginPath();
    ctx.moveTo((prev.x + last.x) / 2, (prev.y + last.y) / 2);
    ctx.lineTo(last.x, last.y);
    ctx.lineWidth = stroke.isEraser ? stroke.baseWidth * 4.5 : stroke.baseWidth * 0.85;
    ctx.stroke();
    ctx.restore();
  }
}

export function SignatureDrawDialog({
  open,
  onOpenChange,
  initialValue,
  isFa,
  onConfirm,
  onPersonalSignatureSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialValue?: string;
  isFa: boolean;
  onConfirm: (dataUrl: string) => void;
  onPersonalSignatureSaved?: (dataUrl: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const strokesRef = useRef<StrokePath[]>([]);
  const activeStrokeRef = useRef<StrokePath | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const drawingRef = useRef(false);

  const [penColor, setPenColor] = useState("#0f172a");
  const [penWidth, setPenWidth] = useState(2.8);
  const [isEraser, setIsEraser] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [hasBgImage, setHasBgImage] = useState(false);
  const [saveAsPersonal, setSaveAsPersonal] = useState(false);
  const [saving, setSaving] = useState(false);

  const CANVAS_W = 680;
  const CANVAS_H = 260;

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const all = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;
    renderSmoothStrokes(ctx, all, CANVAS_W, CANVAS_H, bgImgRef.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    strokesRef.current = [];
    activeStrokeRef.current = null;
    bgImgRef.current = null;
    setStrokeCount(0);
    setHasBgImage(false);
    setIsEraser(false);

    if (initialValue && initialValue.startsWith("data:image/")) {
      const img = new Image();
      img.onload = () => {
        bgImgRef.current = img;
        setHasBgImage(true);
        redraw();
      };
      img.src = initialValue;
    } else {
      window.requestAnimationFrame(() => redraw());
    }
  }, [open, initialValue, redraw]);

  // Ensure crisp HiDPI rendering whenever dialog mounts canvas
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = CANVAS_W * dpr;
      canvas.height = CANVAS_H * dpr;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      redraw();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, redraw]);

  const toCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
      pressure: typeof e.pressure === "number" && e.pressure > 0 ? e.pressure : 0.5,
      t: performance.now(),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = toCanvasPoint(e);
    activeStrokeRef.current = {
      points: [pt],
      color: penColor,
      baseWidth: penWidth,
      isEraser,
    };
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    e.preventDefault();
    const nativeEvt = e.nativeEvent as PointerEvent & { getCoalescedEvents?: () => PointerEvent[] };
    const coalesced = typeof nativeEvt.getCoalescedEvents === "function" ? nativeEvt.getCoalescedEvents() : [];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (coalesced.length > 0) {
      for (const ce of coalesced) {
        activeStrokeRef.current.points.push({
          x: ((ce.clientX - rect.left) / rect.width) * CANVAS_W,
          y: ((ce.clientY - rect.top) / rect.height) * CANVAS_H,
          pressure: typeof ce.pressure === "number" && ce.pressure > 0 ? ce.pressure : 0.5,
          t: performance.now(),
        });
      }
    } else {
      activeStrokeRef.current.points.push(toCanvasPoint(e));
    }
    redraw();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (activeStrokeRef.current && activeStrokeRef.current.points.length > 0) {
      strokesRef.current.push(activeStrokeRef.current);
      setStrokeCount(strokesRef.current.length);
    }
    activeStrokeRef.current = null;
    redraw();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setStrokeCount(strokesRef.current.length);
    redraw();
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    bgImgRef.current = null;
    setStrokeCount(0);
    setHasBgImage(false);
    redraw();
  };

  const handleUploadImage = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(isFa ? "فقط فایل تصویری مجاز است." : "Only image files are allowed.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error(isFa ? "حداکثر حجم تصویر امضا ۲ مگابایت است." : "Max signature image size is 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        strokesRef.current = [];
        setStrokeCount(0);
        bgImgRef.current = img;
        setHasBgImage(true);
        redraw();
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAndApply = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (strokesRef.current.length === 0 && !hasBgImage) {
      toast.error(isFa ? "لطفاً امضا را رسم یا تصویر آن را انتخاب کنید." : "Please draw or upload a signature first.");
      return;
    }
    setSaving(true);
    try {
      const dataUrl = canvas.toDataURL("image/png");
      if (saveAsPersonal) {
        await FormsService.saveMySignature(dataUrl);
        onPersonalSignatureSaved?.(dataUrl);
        toast.success(isFa ? "امضای الکترونیک اختصاصی شما ذخیره شد." : "Personal e-signature saved.");
      }
      onConfirm(dataUrl);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save signature");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="px-5 py-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-base">
            <PenTool className="size-4 text-primary" />
            {isFa ? "پد رسم و مدیریت امضای الکترونیک" : "Electronic Signature Pad"}
          </DialogTitle>
          <DialogDescription>
            {isFa
              ? "با لمس صفحه، قلم نوری یا ماوس امضای خود را به صورت روان رسم کنید یا تصویر امضا را بارگذاری نمایید."
              : "Draw smoothly using touch, stylus, or mouse, or upload your signature image."}
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 p-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant={!isEraser ? "default" : "outline"}
                size="xs"
                onClick={() => setIsEraser(false)}
              >
                <PenTool className="size-3.5" />
                {isFa ? "قلم" : "Pen"}
              </Button>
              <Button
                type="button"
                variant={isEraser ? "default" : "outline"}
                size="xs"
                onClick={() => setIsEraser(true)}
              >
                <Eraser className="size-3.5" />
                {isFa ? "پاک‌کن" : "Eraser"}
              </Button>

              <span className="mx-1 h-4 w-px bg-border" />

              {/* Pen Colors */}
              {PEN_COLORS.map((c) => (
                <Button
                  key={c.id}
                  type="button"
                  variant={penColor === c.value && !isEraser ? "secondary" : "ghost"}
                  size="xs"
                  onClick={() => {
                    setPenColor(c.value);
                    setIsEraser(false);
                  }}
                  title={isFa ? c.labelFa : c.labelEn}
                  className="px-2"
                >
                  <span
                    className="size-3 rounded-full border border-black/20 shrink-0"
                    style={{ backgroundColor: c.value }}
                  />
                  <span className="hidden sm:inline text-[11px]">{isFa ? c.labelFa : c.labelEn}</span>
                </Button>
              ))}

              <span className="mx-1 h-4 w-px bg-border" />

              {/* Stroke Width */}
              {PEN_WIDTHS.map((w) => (
                <Button
                  key={w.id}
                  type="button"
                  variant={penWidth === w.value ? "secondary" : "ghost"}
                  size="xs"
                  onClick={() => setPenWidth(w.value)}
                >
                  {isFa ? w.labelFa : w.labelEn}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={strokeCount === 0}
                onClick={handleUndo}
              >
                <RotateCcw className="size-3.5" />
                {isFa ? "بازگشت" : "Undo"}
              </Button>
              <Button type="button" variant="outline" size="xs" onClick={handleClear}>
                <Trash2 className="size-3.5" />
                {isFa ? "پاک کردن" : "Clear"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="size-3.5" />
                {isFa ? "آپلود تصویر" : "Upload"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  handleUploadImage(e.target.files?.[0] || null);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          {/* Drawing Surface */}
          <div className="relative rounded-xl border-2 border-dashed border-border bg-white overflow-hidden shadow-inner">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-56 sm:h-64 block touch-none select-none cursor-crosshair bg-white"
            />
            <div className="pointer-events-none absolute inset-x-8 bottom-7 border-b border-slate-200" />
            <div className="pointer-events-none absolute bottom-2 inset-x-4 flex items-center justify-between text-[10px] text-slate-400">
              <span>{isFa ? "محل رسم امضا (پشتیبانی کامل از لمس و قلم)" : "Sign above line (Touch & Stylus supported)"}</span>
              {strokeCount > 0 && <Badge variant="secondary">{strokeCount}</Badge>}
            </div>
          </div>

          {/* Save as personal signature option */}
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 px-3.5 py-2.5">
            <div className="space-y-0.5">
              <Label htmlFor="save-personal-sig" className="text-xs font-medium cursor-pointer">
                {isFa ? "ذخیره به عنوان امضای الکترونیک اختصاصی من" : "Save as my personal e-signature"}
              </Label>
              <p className="text-[11px] text-muted-foreground">
                {isFa
                  ? "در فرم‌ها و تأییدهای بعدی با یک کلیک قابل استفاده خواهد بود."
                  : "Reuse in one click across future forms and approvals."}
              </p>
            </div>
            <Switch
              id="save-personal-sig"
              checked={saveAsPersonal}
              onCheckedChange={setSaveAsPersonal}
            />
          </div>
        </div>

        <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border bg-muted/20">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {isFa ? "انصراف" : "Cancel"}
          </Button>
          <Button type="button" size="sm" disabled={saving} onClick={() => void handleSaveAndApply()}>
            {saveAsPersonal ? <Save className="size-4" /> : <Check className="size-4" />}
            {isFa ? "ثبت امضا" : "Apply Signature"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SignatureFieldControl({
  value,
  disabled,
  isFa,
  hintText,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  isFa: boolean;
  hintText?: string;
  onChange: (nextVal: string) => void;
}) {
  const [drawOpen, setDrawOpen] = useState(false);
  const [savedSig, setSavedSig] = useState<string | null>(null);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const uploadQuickRef = useRef<HTMLInputElement | null>(null);

  const isImageData = typeof value === "string" && value.startsWith("data:image/");

  useEffect(() => {
    let active = true;
    setLoadingSaved(true);
    FormsService.getMySignature()
      .then((res) => {
        if (active && res.has_signature && res.data_url) {
          setSavedSig(res.data_url);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSaved(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleQuickUploadPersonal = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
      toast.error(isFa ? "لطفاً یک تصویر معتبر زیر ۲ مگابایت انتخاب کنید." : "Select a valid image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      try {
        await FormsService.saveMySignature(dataUrl);
        setSavedSig(dataUrl);
        onChange(dataUrl);
        toast.success(isFa ? "تصویر امضای اختصاصی شما ذخیره و درج شد." : "Personal signature saved and applied.");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to save signature");
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <div
        className={cn(
          "rounded-lg border border-input bg-white dark:bg-slate-950 p-3 flex flex-col sm:flex-row items-center justify-between gap-3 min-h-[84px]",
          disabled && "bg-muted/30"
        )}
      >
        {isImageData ? (
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <img
              src={value}
              alt="Signature"
              className="h-16 max-w-[220px] object-contain rounded border border-border bg-white p-1"
            />
            <Badge variant="outline" className="text-[11px] text-emerald-700 border-emerald-300 bg-emerald-50">
              {isFa ? "امضا شده" : "Signed"}
            </Badge>
          </div>
        ) : (
          <div className="text-xs text-muted-foreground flex items-center gap-2">
            <PenTool className="size-4 opacity-50" />
            <span>
              {disabled
                ? isFa
                  ? "در انتظار امضا در مرحله مربوطه"
                  : "Awaiting signature in approval step"
                : isFa
                ? "هنوز امضایی ثبت نشده است"
                : "No signature applied yet"}
            </span>
          </div>
        )}

        {!disabled && (
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {savedSig ? (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => onChange(savedSig)}
              >
                <Sparkles className="size-3.5" />
                {isFa ? "درج امضای اختصاصی من" : "Use My E-Signature"}
              </Button>
            ) : (
              !loadingSaved && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => uploadQuickRef.current?.click()}
                >
                  <Upload className="size-3.5" />
                  {isFa ? "ثبت عکس امضای من" : "Upload My E-Signature"}
                </Button>
              )
            )}
            <Button type="button" variant="outline" size="xs" onClick={() => setDrawOpen(true)}>
              <PenTool className="size-3.5" />
              {isFa ? "رسم امضا (پاپ‌آپ)" : "Draw Signature"}
            </Button>
            {isImageData && (
              <Button type="button" variant="ghost" size="xs" onClick={() => onChange("")}>
                <Eraser className="size-3.5" />
                {isFa ? "پاک کردن" : "Clear"}
              </Button>
            )}
            <input
              ref={uploadQuickRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                handleQuickUploadPersonal(e.target.files?.[0] || null);
                e.target.value = "";
              }}
            />
          </div>
        )}
      </div>

      {hintText && <p className="text-xs text-muted-foreground">{hintText}</p>}

      <SignatureDrawDialog
        open={drawOpen}
        onOpenChange={setDrawOpen}
        initialValue={isImageData ? value : undefined}
        isFa={isFa}
        onConfirm={onChange}
        onPersonalSignatureSaved={(url) => setSavedSig(url)}
      />
    </div>
  );
}
