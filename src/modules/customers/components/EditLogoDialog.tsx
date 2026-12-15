"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  CloudArrowUp as UploadCloud,
  Image as ImageIcon,
  SpinnerGap as Loader2,
  Trash as Trash2,
} from "@phosphor-icons/react";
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
  if (!low.endsWith(".png") && !low.endsWith(".svg")) return false;
  try {
    const canvas = document.createElement("canvas");
    const size = 48;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    let visible = 0;
    let whitePx = 0;
    let lumSum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a > 40) {
        visible++;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (r > 215 && g > 215 && b > 215) whitePx++;
        lumSum += 0.299 * r + 0.587 * g + 0.114 * b;
      }
    }
    const transparentRatio = 1 - visible / (size * size);
    if (visible >= 15 && transparentRatio >= 0.15) {
      const avgLum = lumSum / visible;
      return whitePx / visible >= 0.65 || avgLum >= 220;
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
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl || "");
  const [bgMode, setBgMode] = useState<LogoBgMode>(initialBgMode || "auto");
  const [autoDetectedDark, setAutoDetectedDark] = useState(Boolean(initialDarkBg));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setLogoUrl(initialLogoUrl || "");
      setBgMode(initialBgMode || "auto");
      setAutoDetectedDark(Boolean(initialDarkBg));
    }
  }, [open, initialLogoUrl, initialBgMode, initialDarkBg]);

  const effectiveDarkBg =
    bgMode === "dark" ? true : bgMode === "light" ? false : autoDetectedDark;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error(isRtl ? "حجم فایل نباید بیش از ۵ مگابایت باشد." : "Logo file must be under 5MB.");
      return;
    }
    setUploading(true);
    try {
      const res = await customersService.uploadLogo(file);
      setLogoUrl(res.url);
      setAutoDetectedDark(false);
      toast.success(isRtl ? "فایل لوگو با موفقیت آپلود شد." : "Logo uploaded successfully.");
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در آپلود فایل" : "Upload failed"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        logoUrl: logoUrl.trim(),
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
      await onSave({ logoUrl: "", bgMode: "auto", darkBg: false });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md p-0 gap-0 overflow-hidden rounded-2xl bg-card border-border/80 shadow-2xl"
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
          {/* Live Preview */}
          <div className="flex flex-col items-center gap-3">
            <div
              className={cn(
                "w-full h-36 rounded-2xl border border-border/80 flex items-center justify-center p-4 overflow-hidden shadow-inner transition-colors",
                effectiveDarkBg ? "bg-slate-900 dark:bg-zinc-950" : "bg-white dark:bg-zinc-900"
              )}
            >
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={title}
                  onLoad={(e) => {
                    const needsDark = detectImageNeedsDarkBg(e.currentTarget, logoUrl);
                    setAutoDetectedDark(needsDark);
                  }}
                  className="max-h-24 max-w-[85%] object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-muted-foreground/60">
                  <ImageIcon className="size-8 opacity-60" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider">No Image</span>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={handleFileUpload}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-xl h-9 text-xs gap-1.5 cursor-pointer"
            >
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4 text-primary" />}
              <span>{isRtl ? "آپلود فایل لوگو (SVG / PNG / JPG)" : "Upload Logo File (SVG / PNG / JPG)"}</span>
            </Button>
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
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="/customers/logos/example.svg"
              className="h-9 rounded-xl text-xs"
              dir="ltr"
            />
          </div>
        </div>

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
      </DialogContent>
    </Dialog>
  );
}
