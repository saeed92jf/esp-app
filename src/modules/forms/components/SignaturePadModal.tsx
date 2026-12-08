"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import SignaturePadLib from "signature_pad";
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

const PEN_COLORS = [
  { id: "ink", value: "#0f172a", labelFa: "مشکی", labelEn: "Ink Black" },
  { id: "navy", value: "#1e3a8a", labelFa: "آبی رسمی", labelEn: "Navy Blue" },
  { id: "royal", value: "#1d4ed8", labelFa: "آبی", labelEn: "Royal Blue" },
];

const PEN_PRESETS = [
  { id: "thin", minWidth: 0.7, maxWidth: 1.9, labelFa: "نازک", labelEn: "Fine" },
  { id: "medium", minWidth: 1.1, maxWidth: 3.1, labelFa: "متوسط", labelEn: "Medium" },
  { id: "bold", minWidth: 1.8, maxWidth: 4.6, labelFa: "ضخیم", labelEn: "Bold" },
];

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
  const padRef = useRef<SignaturePadLib | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [penColor, setPenColor] = useState("#0f172a");
  const [penPresetId, setPenPresetId] = useState("medium");
  const [isEraser, setIsEraser] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [hasUploadedImage, setHasUploadedImage] = useState(false);
  const [saveAsPersonal, setSaveAsPersonal] = useState(false);
  const [saving, setSaving] = useState(false);

  const activePreset = PEN_PRESETS.find((p) => p.id === penPresetId) || PEN_PRESETS[1];

  const syncCanvasResolution = useCallback(() => {
    const canvas = canvasRef.current;
    const pad = padRef.current;
    if (!canvas || !pad) return;

    const existingData = pad.toData();
    const ratio = Math.max(window.devicePixelRatio || 1, 1.5);
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    pad.clear();
    if (existingData.length > 0) {
      pad.fromData(existingData);
    }
  }, []);

  // Initialize signature_pad instance when dialog opens
  useEffect(() => {
    if (!open) {
      padRef.current?.off();
      padRef.current = null;
      return;
    }

    const timer = window.setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ratio = Math.max(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * ratio));
      canvas.height = Math.max(1, Math.round(rect.height * ratio));
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      }

      const pad = new SignaturePadLib(canvas, {
        minWidth: activePreset.minWidth,
        maxWidth: activePreset.maxWidth,
        throttle: 8,
        minDistance: 2,
        velocityFilterWeight: 0.72,
        penColor,
        backgroundColor: "rgba(255,255,255,0)",
      });

      pad.addEventListener("endStroke", () => {
        setStrokeCount(pad.toData().length);
      });

      padRef.current = pad;
      setStrokeCount(0);
      setIsEraser(false);

      if (initialValue && initialValue.startsWith("data:image/")) {
        setHasUploadedImage(true);
        void pad.fromDataURL(initialValue, {
          ratio,
          width: rect.width,
          height: rect.height,
        });
      } else {
        setHasUploadedImage(false);
      }
    }, 40);

    return () => {
      window.clearTimeout(timer);
      padRef.current?.off();
      padRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialValue]);

  // Keep pen color, stroke weight, and eraser mode live-synced without clearing strokes
  useEffect(() => {
    const pad = padRef.current;
    if (!pad) return;
    if (isEraser) {
      pad.compositeOperation = "destination-out";
      pad.penColor = "rgba(0,0,0,1)";
      pad.minWidth = 8;
      pad.maxWidth = 14;
    } else {
      pad.compositeOperation = "source-over";
      pad.penColor = penColor;
      pad.minWidth = activePreset.minWidth;
      pad.maxWidth = activePreset.maxWidth;
    }
  }, [penColor, activePreset, isEraser]);

  useEffect(() => {
    if (!open) return;
    const onResize = () => syncCanvasResolution();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open, syncCanvasResolution]);

  const handleUndo = () => {
    const pad = padRef.current;
    if (!pad) return;
    const data = pad.toData();
    if (data.length === 0) return;
    data.pop();
    pad.fromData(data);
    setStrokeCount(data.length);
  };

  const handleClear = () => {
    const pad = padRef.current;
    if (!pad) return;
    pad.clear();
    setStrokeCount(0);
    setHasUploadedImage(false);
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
      const pad = padRef.current;
      const canvas = canvasRef.current;
      if (!pad || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      pad.clear();
      setStrokeCount(0);
      setHasUploadedImage(true);
      void pad.fromDataURL(result, {
        ratio: Math.max(window.devicePixelRatio || 1, 1.5),
        width: rect.width,
        height: rect.height,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAndApply = async () => {
    const pad = padRef.current;
    if (!pad) return;
    if (pad.isEmpty() && !hasUploadedImage) {
      toast.error(isFa ? "لطفاً امضا را رسم یا تصویر آن را انتخاب کنید." : "Please draw or upload a signature first.");
      return;
    }
    setSaving(true);
    try {
      const dataUrl = pad.toDataURL("image/png");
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
              ? "رسم فوق‌العاده نرم و روان با پشتیبانی کامل از صفحه لمسی، قلم نوری و ماوس همراه با ابزار ویرایش."
              : "Smooth Bezier signature drawing with full touch, stylus, and mouse support."}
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

              {PEN_PRESETS.map((w) => (
                <Button
                  key={w.id}
                  type="button"
                  variant={penPresetId === w.id && !isEraser ? "secondary" : "ghost"}
                  size="xs"
                  onClick={() => {
                    setPenPresetId(w.id);
                    setIsEraser(false);
                  }}
                >
                  {isFa ? w.labelFa : w.labelEn}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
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
    <div className="space-y-2 w-full min-w-0">
      <div
        className={cn(
          "rounded-lg border border-input bg-white dark:bg-slate-950 p-3 flex flex-col gap-2.5 w-full min-w-0 overflow-hidden",
          disabled && "bg-muted/30"
        )}
      >
        {isImageData ? (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full min-w-0">
            <div className="flex items-center justify-center rounded border border-border bg-white p-1.5 max-w-full overflow-hidden">
              <img
                src={value}
                alt="Signature"
                className="h-14 max-w-full object-contain"
              />
            </div>
            <Badge variant="outline" className="text-[11px] text-emerald-700 border-emerald-300 bg-emerald-50 shrink-0">
              {isFa ? "امضا شده" : "Signed"}
            </Badge>
          </div>
        ) : (
          <div className="text-xs text-muted-foreground flex items-center gap-2 min-h-[40px]">
            <PenTool className="size-4 opacity-50 shrink-0" />
            <span className="truncate">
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
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/50 w-full min-w-0">
            {savedSig ? (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => onChange(savedSig)}
              >
                <Sparkles className="size-3.5" />
                {isFa ? "امضای اختصاصی من" : "My E-Signature"}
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
                  {isFa ? "ثبت عکس امضا" : "Upload E-Sign"}
                </Button>
              )
            )}
            <Button type="button" variant="outline" size="xs" onClick={() => setDrawOpen(true)}>
              <PenTool className="size-3.5" />
              {isFa ? "رسم امضا" : "Draw"}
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
