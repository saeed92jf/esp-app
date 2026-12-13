"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import SignaturePadLib from "signature_pad";
import { toast } from "sonner";
import { Check, Clock, Eraser, ArrowSquareOut as ExternalLink, PenNib as PenTool, ArrowCounterClockwise as RotateCcw, Sparkle as Sparkles, Trash as Trash2 } from "@phosphor-icons/react";
import { Link } from "@/i18n/navigation";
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
import { cn } from "@/lib/utils";
import { FormsService } from "../services/forms.service";

const PEN_COLORS = [
  { id: "ink", value: "#0f172a", labelFa: "مشکی", labelEn: "Ink Black" },
  { id: "navy", value: "#1e3a8a", labelFa: "آبی رسمی", labelEn: "Navy Blue" },
  { id: "royal", value: "#1d4ed8", labelFa: "آبی", labelEn: "Royal Blue" },
];

const PEN_PRESETS = [
  { id: "thin", minWidth: 0.7, maxWidth: 1.9, dotPx: 4, labelFa: "نازک", labelEn: "Fine" },
  { id: "medium", minWidth: 1.1, maxWidth: 3.1, dotPx: 6, labelFa: "متوسط", labelEn: "Medium" },
  { id: "bold", minWidth: 1.8, maxWidth: 4.6, dotPx: 8, labelFa: "ضخیم", labelEn: "Bold" },
];

export function SignatureDrawDialog({
  open,
  onOpenChange,
  initialValue,
  isFa,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialValue?: string;
  isFa: boolean;
  onConfirm: (dataUrl: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const padRef = useRef<SignaturePadLib | null>(null);

  const [penColor, setPenColor] = useState("#0f172a");
  const [penPresetId, setPenPresetId] = useState("medium");
  const [isEraser, setIsEraser] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [hasInitialBg, setHasInitialBg] = useState(false);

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
        setHasInitialBg(true);
        void pad.fromDataURL(initialValue, {
          ratio,
          width: rect.width,
          height: rect.height,
        });
      } else {
        setHasInitialBg(false);
      }
    }, 40);

    return () => {
      window.clearTimeout(timer);
      padRef.current?.off();
      padRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialValue]);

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
    setHasInitialBg(false);
  };

  const handleApply = () => {
    const pad = padRef.current;
    if (!pad) return;
    if (pad.isEmpty() && !hasInitialBg) {
      toast.error(isFa ? "لطفاً ابتدا امضا را رسم کنید." : "Please draw your signature first.");
      return;
    }
    onConfirm(pad.toDataURL("image/png"));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="px-5 py-4 border-b border-border bg-muted/20">
          <DialogTitle className="flex items-center gap-2 text-base">
            <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <PenTool className="size-4" />
            </div>
            <span>{isFa ? "رسم امضای الکترونیک" : "Draw Electronic Signature"}</span>
          </DialogTitle>
          <DialogDescription>
            {isFa
              ? "با ماوس، لمس یا قلم نوری امضای خود را با کیفیت بالا رسم کنید. رنگ و ضخامت قلم قابل تنظیم است."
              : "Draw smoothly with mouse, touch, or stylus. Customize pen ink color and stroke thickness."}
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Stylish Pen & Tool Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/25 p-2.5">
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
                  className="px-2 gap-1.5"
                >
                  <span
                    className="size-3 rounded-full border border-black/20 shrink-0 shadow-2xs"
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
                  className="gap-1.5"
                >
                  <span
                    className="rounded-full bg-current shrink-0"
                    style={{ width: w.dotPx, height: w.dotPx }}
                  />
                  <span>{isFa ? w.labelFa : w.labelEn}</span>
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
        </div>

        <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border bg-muted/20">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {isFa ? "انصراف" : "Cancel"}
          </Button>
          <Button type="button" size="sm" onClick={handleApply}>
            <Check className="size-4" />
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
  const [pendingRequest, setPendingRequest] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(true);

  const isImageData = typeof value === "string" && value.startsWith("data:image/");

  useEffect(() => {
    let active = true;
    setLoadingSaved(true);
    FormsService.getMySignature()
      .then((res) => {
        if (!active) return;
        if (res.has_signature && res.data_url) {
          setSavedSig(res.data_url);
        } else {
          setSavedSig(null);
        }
        setPendingRequest(Boolean(res.pending_request));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSaved(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
          <div className="text-xs text-muted-foreground flex items-center gap-2 min-h-[38px]">
            <PenTool className="size-4 opacity-50 shrink-0" />
            <span className="leading-relaxed">
              {disabled
                ? isFa
                  ? "در انتظار امضا در مرحله مربوطه"
                  : "Awaiting signature in approval step"
                : loadingSaved
                ? isFa
                  ? "در حال بررسی امضای پروفایل..."
                  : "Checking profile signature..."
                : savedSig
                ? isFa
                  ? "امضای پروفایل را درج کنید یا در پاپ‌آپ امضا رسم نمایید"
                  : "Apply your profile signature or draw in the popup"
                : isFa
                ? "امضا را رسم کنید یا از پروفایل درخواست بارگذاری PNG دهید"
                : "Draw signature or request profile PNG upload"}
            </span>
          </div>
        )}

        {!disabled && !loadingSaved && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/50 w-full min-w-0">
            {savedSig ? (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => onChange(savedSig)}
              >
                <Sparkles className="size-3.5" />
                {isFa ? "ثبت امضای پروفایل من" : "Use Profile Signature"}
              </Button>
            ) : pendingRequest ? (
              <Badge variant="outline" className="text-[11px] text-amber-700 border-amber-300 bg-amber-50 gap-1">
                <Clock className="size-3" />
                {isFa ? "درخواست پروفایل در انتظار مدیر" : "Profile PNG Pending"}
              </Badge>
            ) : (
              <Button type="button" variant="outline" size="xs" asChild>
                <Link href="/profile/requests">
                  <ExternalLink className="size-3.5" />
                  {isFa ? "درخواست امضای پروفایل" : "Request Profile PNG"}
                </Link>
              </Button>
            )}

            <Button type="button" variant="outline" size="xs" onClick={() => setDrawOpen(true)}>
              <PenTool className="size-3.5" />
              {isFa ? "رسم امضا" : "Draw Signature"}
            </Button>

            {isImageData && (
              <Button type="button" variant="ghost" size="xs" onClick={() => onChange("")}>
                <Eraser className="size-3.5" />
                {isFa ? "پاک کردن" : "Clear"}
              </Button>
            )}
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
      />
    </div>
  );
}
