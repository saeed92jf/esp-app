"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  CloudArrowUp as UploadCloud,
  Crop,
  SpinnerGap as Loader2,
  Trash as Trash2,
} from "@phosphor-icons/react";
import { LogoCropper } from "./LogoCropper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { customersService } from "../services/customers.service";

export type LogoBgMode = "auto" | "light" | "dark";

export function detectImageNeedsDarkBg(img: HTMLImageElement, url: string): boolean {
  const low = (url || "").toLowerCase().split("?")[0];
  if (
    !low.endsWith(".png") &&
    !low.endsWith(".svg") &&
    !low.endsWith(".webp") &&
    !low.endsWith(".avif") &&
    !low.startsWith("data:image/") &&
    !low.startsWith("blob:")
  ) {
    return false;
  }
  if (!img.naturalWidth || !img.naturalHeight) return false;
  try {
    const canvas = document.createElement("canvas");
    const size = 128;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.clearRect(0, 0, size, size);
    const scale = Math.min(size / img.naturalWidth, size / img.naturalHeight);
    const dw = Math.max(1, Math.round(img.naturalWidth * scale));
    const dh = Math.max(1, Math.round(img.naturalHeight * scale));
    const dx = Math.floor((size - dw) / 2);
    const dy = Math.floor((size - dh) / 2);
    ctx.drawImage(img, dx, dy, dw, dh);
    const data = ctx.getImageData(dx, dy, dw, dh).data;
    let visible = 0;
    let whitePx = 0;
    let darkPx = 0;
    let lumSum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a > 24) {
        visible++;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const chroma = maxC - minC;
        if (lum >= 205 && chroma < 40) whitePx++;
        if (lum < 110) darkPx++;
        lumSum += lum;
      }
    }
    const transparentRatio = 1 - visible / Math.max(1, dw * dh);
    if (visible >= 10 && transparentRatio >= 0.08) {
      const avgLum = lumSum / visible;
      const whiteRatio = whitePx / visible;
      const darkRatio = darkPx / visible;
      // Pure white/light logo OR colored emblem with white text (few dark pixels)
      return (
        whiteRatio >= 0.45 ||
        avgLum >= 190 ||
        (whiteRatio >= 0.22 && darkRatio <= 0.2)
      );
    }
  } catch {
    // Ignore tainted canvas
  }
  return false;
}

export interface EditLogoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initialLogoUrl?: string | null;
  initialBgMode?: LogoBgMode | null;
  initialDarkBg?: boolean | null;
  isRtl?: boolean;
  onSave: (result: { logoUrl: string; bgMode: LogoBgMode; darkBg: boolean }) => Promise<void> | void;
}

export function EditLogoDialog({
  open,
  onOpenChange,
  title,
  initialLogoUrl,
  initialBgMode,
  initialDarkBg,
  isRtl = false,
  onSave,
}: EditLogoDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const localPreviewRef = useRef<string | null>(null);
  const uploadPromiseRef = useRef<Promise<string | null> | null>(null);
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl || "");
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [bgMode, setBgMode] = useState<LogoBgMode>(initialBgMode || "auto");
  const [autoDetectedDark, setAutoDetectedDark] = useState(Boolean(initialDarkBg));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isCropping, setIsCropping] = useState(false);

  const revokeLocalPreview = () => {
    if (localPreviewRef.current) {
      URL.revokeObjectURL(localPreviewRef.current);
      localPreviewRef.current = null;
    }
    setLocalPreviewUrl(null);
  };

  useEffect(() => {
    if (open) {
      revokeLocalPreview();
      setLogoUrl(initialLogoUrl || "");
      setLastFile(null);
      setBgMode(initialBgMode || "auto");
      setAutoDetectedDark(Boolean(initialDarkBg));
      setIsDragging(false);
      setIsCropping(false);
      dragDepthRef.current = 0;
      uploadPromiseRef.current = null;
    } else {
      revokeLocalPreview();
      setIsCropping(false);
    }
  }, [open, initialLogoUrl, initialBgMode, initialDarkBg]);

  useEffect(() => {
    return () => {
      if (localPreviewRef.current) {
        URL.revokeObjectURL(localPreviewRef.current);
      }
    };
  }, []);

  const displaySrc = localPreviewUrl || logoUrl;
  const detectUrlHint = lastFile?.name || logoUrl;
  const canCrop = Boolean(displaySrc) && !(
    (lastFile?.type || "").toLowerCase().includes("svg") ||
    detectUrlHint.toLowerCase().split("?")[0].endsWith(".svg")
  );

  const effectiveDarkBg =
    bgMode === "dark" ? true : bgMode === "light" ? false : autoDetectedDark;

  const isSupportedImageFile = (file: File): boolean => {
    if (file.type && file.type.startsWith("image/")) return true;
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    return ["png", "jpg", "jpeg", "webp", "svg", "gif", "avif", "ico"].includes(ext);
  };

  const uploadImageFile = async (file: File) => {
    if (!isSupportedImageFile(file)) {
      toast.error(
        isRtl
          ? "فرمت فایل مجاز نیست. فرمت‌های مجاز: SVG, PNG, JPG, WEBP, GIF, AVIF, ICO"
          : "Unsupported image format. Allowed: SVG, PNG, JPG, WEBP, GIF, AVIF, ICO."
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(isRtl ? "حجم فایل نباید بیش از ۵ مگابایت باشد." : "Logo file must be under 5MB.");
      return;
    }

    // 1. Instant local preview (0ms before upload completes & before Save!)
    revokeLocalPreview();
    const previewUrl = URL.createObjectURL(file);
    localPreviewRef.current = previewUrl;
    setLocalPreviewUrl(previewUrl);
    setLastFile(file);
    setAutoDetectedDark(false);
    setIsCropping(false);

    // 2. Upload in background while instant preview stays visible
    setUploading(true);
    const task = (async (): Promise<string | null> => {
      try {
        const res = await customersService.uploadLogo(file);
        setLogoUrl(res.url);
        toast.success(isRtl ? "فایل لوگو با موفقیت آپلود شد." : "Logo uploaded successfully.");
        return res.url;
      } catch (err: any) {
        toast.error(err?.message || (isRtl ? "خطا در آپلود فایل" : "Upload failed"));
        return null;
      } finally {
        setUploading(false);
        uploadPromiseRef.current = null;
      }
    })();
    uploadPromiseRef.current = task;
    await task;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadImageFile(file);
    e.target.value = "";
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    if (e.dataTransfer.types.includes("Files")) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "copy";
    }
    if (!isDragging && e.dataTransfer.types.includes("Files")) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current -= 1;
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0;
      setIsDragging(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await uploadImageFile(file);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let finalUrl = logoUrl.trim();
      if (uploadPromiseRef.current) {
        const uploadedUrl = await uploadPromiseRef.current;
        if (uploadedUrl) {
          finalUrl = uploadedUrl;
        }
      }
      await onSave({
        logoUrl: finalUrl,
        bgMode,
        darkBg: effectiveDarkBg,
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      revokeLocalPreview();
      setLastFile(null);
      await onSave({ logoUrl: "", bgMode: "auto", darkBg: false });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "p-0 gap-0 overflow-hidden rounded-2xl bg-card border-border/80 shadow-2xl transition-all",
          isCropping ? "sm:max-w-lg" : "sm:max-w-md"
        )}
        dir={isRtl ? "rtl" : "ltr"}
      >
        <DialogHeader className="p-5 pb-3 border-b border-border/60 bg-muted/20">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Camera className="size-4 text-primary" />
            <span>{isRtl ? "ویرایش و آپلود لوگو" : "Edit & Upload Logo"}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground truncate">
            {title}
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4">
          {isCropping && displaySrc ? (
            <LogoCropper
              imageSrc={displaySrc}
              fileName={lastFile?.name || logoUrl.split("/").pop()?.split("?")[0] || "logo.webp"}
              mimeType={lastFile?.type}
              darkBg={effectiveDarkBg}
              isRtl={isRtl}
              onApply={(croppedFile) => {
                void uploadImageFile(croppedFile);
              }}
              onCancel={() => setIsCropping(false)}
            />
          ) : (
            <>
              {/* Live Preview & Drag-and-Drop Zone */}
              <div className="flex flex-col items-center gap-3">
                <div
                  onDragEnter={handleDragEnter}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !uploading) {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={cn(
                    "relative w-full h-36 rounded-2xl border-2 border-dashed flex items-center justify-center p-4 overflow-hidden shadow-inner transition-all cursor-pointer select-none",
                    isDragging
                      ? "border-primary bg-primary/10 ring-2 ring-primary/20 scale-[1.01]"
                      : effectiveDarkBg
                      ? "border-slate-700 bg-slate-900 dark:bg-zinc-950 hover:border-primary/60"
                      : "border-border/80 bg-white dark:bg-zinc-900 hover:border-primary/60"
                  )}
                >
                  {isDragging ? (
                    <div className="flex flex-col items-center gap-1.5 text-primary pointer-events-none">
                      <UploadCloud className="size-9 animate-bounce" />
                      <span className="text-xs font-bold">
                        {isRtl ? "فایل تصویر را اینجا رها کنید" : "Drop Image Here"}
                      </span>
                    </div>
                  ) : displaySrc ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={displaySrc}
                        alt={title}
                        onLoad={(e) => {
                          const needsDark = detectImageNeedsDarkBg(e.currentTarget, detectUrlHint);
                          setAutoDetectedDark(needsDark);
                        }}
                        className={cn(
                          "max-h-24 max-w-[85%] object-contain pointer-events-none transition-opacity",
                          uploading && "opacity-75"
                        )}
                      />
                      {uploading ? (
                        <span className="absolute bottom-2 end-2 inline-flex items-center gap-1 rounded-full bg-background/90 border border-border px-2 py-0.5 text-[10px] font-medium text-primary shadow-sm backdrop-blur-sm">
                          <Loader2 className="size-3 animate-spin" />
                          {isRtl ? "در حال آپلود..." : "Uploading..."}
                        </span>
                      ) : localPreviewUrl ? (
                        <span className="absolute bottom-2 end-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 backdrop-blur-sm">
                          <Check className="size-3" />
                          {isRtl ? "آماده ذخیره" : "Ready"}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-muted-foreground/70 pointer-events-none">
                      <UploadCloud className="size-8 opacity-60" />
                      <span className="text-[11px] font-semibold">
                        {isRtl
                          ? "تصویر را بکشید و اینجا رها کنید یا کلیک کنید"
                          : "Drag & Drop Image Here or Click"}
                      </span>
                    </div>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/avif,image/x-icon,.svg,.png,.jpg,.jpeg,.webp,.gif,.avif,.ico"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                <div className="flex items-center gap-2 w-full">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 rounded-xl h-9 text-xs gap-1.5 cursor-pointer"
                  >
                    {uploading ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4 text-primary" />}
                    <span className="truncate">
                      {isRtl
                        ? "آپلود یا کشیدن فایل لوگو"
                        : "Upload or Drop Logo"}
                    </span>
                  </Button>
                  {canCrop && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploading}
                      onClick={() => setIsCropping(true)}
                      className="rounded-xl h-9 px-3 text-xs gap-1.5 cursor-pointer shrink-0"
                    >
                      <Crop className="size-4 text-primary" />
                      <span>{isRtl ? "برش" : "Crop"}</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Background Color Mode (Auto Default / Light / Dark) */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  {isRtl ? "رنگ پس‌زمینه لوگو" : "Logo Background Color"}
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "auto", fa: "خودکار (پیش‌فرض)", en: "Auto (Default)" },
                      { id: "light", fa: "روشن (سفید)", en: "Light" },
                      { id: "dark", fa: "تیره (مشکی)", en: "Dark" },
                    ] as const
                  ).map((opt) => (
                    <Button
                      key={opt.id}
                      type="button"
                      size="sm"
                      variant={bgMode === opt.id ? "default" : "outline"}
                      onClick={() => setBgMode(opt.id)}
                      className="h-8 rounded-lg text-[11px] font-medium cursor-pointer"
                    >
                      {isRtl ? opt.fa : opt.en}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Direct URL */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  {isRtl ? "یا لینک مستقیم تصویر (URL)" : "Or Direct Image URL"}
                </Label>
                <Input
                  value={logoUrl}
                  onChange={(e) => {
                    revokeLocalPreview();
                    setLastFile(null);
                    setLogoUrl(e.target.value);
                  }}
                  placeholder="/customers/logos/example.svg"
                  className="h-9 rounded-xl text-xs"
                  dir="ltr"
                />
              </div>
            </>
          )}
        </div>

        {!isCropping && (
        <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/60 bg-muted/10 flex items-center justify-between sm:justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={saving}
            onClick={handleClear}
            className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl cursor-pointer"
          >
            <Trash2 className="size-3.5 me-1" />
            <span>{isRtl ? "حذف لوگو" : "Remove"}</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs rounded-xl px-4 cursor-pointer"
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="text-xs rounded-xl px-4 cursor-pointer"
            >
              <Check className="size-3.5 me-1" />
              <span>{isRtl ? "ذخیره" : "Save"}</span>
            </Button>
          </div>
        </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
