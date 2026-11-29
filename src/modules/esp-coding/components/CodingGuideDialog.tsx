"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import {
  BookOpen,
  Binary,
  Shapes,
  Atom,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Search,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface CodingGuideDialogProps {
  defaultTab?: "product" | "form" | "material";
  triggerClassName?: string;
  variant?: "outline" | "default" | "secondary" | "ghost";
  size?: "sm" | "default";
}

export function CodingGuideDialog({
  defaultTab = "product",
  triggerClassName,
  variant = "outline",
  size = "sm",
}: CodingGuideDialogProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant={variant}
          size={size}
          className={cn("gap-1.5 rounded-xl font-semibold", triggerClassName)}
        >
          <BookOpen className="size-4 text-primary" />
          <span>{isRtl ? "راهنمای جامع کدگذاری" : "Coding Guide"}</span>
        </Button>
      </DialogTrigger>

      <DialogContent
        dir={isRtl ? "rtl" : "ltr"}
        className="w-[95vw] max-w-4xl sm:max-w-4xl p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden"
      >
        <DialogHeader className="m-0 p-5 pb-4 border-b border-border/40 bg-muted/20">
          <div className="flex items-center gap-3 pe-8">
            <div className="size-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <BookOpen className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                {isRtl
                  ? "راهنمای استاندارد کدگذاری مهندسی ESP"
                  : "ESP Engineering Coding Standard Guide"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {isRtl
                  ? "ساختار رسمی کدگذاری محصولات، فرم‌های ابعادی و متریال مطابق شیت‌های مرجع Coding.xlsx"
                  : "Official coding rules for Products, Forms, and Materials from Coding.xlsx"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 max-h-[72vh] overflow-y-auto custom-scrollbar">
          <Tabs defaultValue={defaultTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-4 rounded-xl">
              <TabsTrigger value="product" className="gap-1.5 text-xs sm:text-sm rounded-lg">
                <Binary className="size-3.5" />
                <span>{isRtl ? "کد محصول (E)" : "Product (E)"}</span>
              </TabsTrigger>
              <TabsTrigger value="form" className="gap-1.5 text-xs sm:text-sm rounded-lg">
                <Shapes className="size-3.5" />
                <span>{isRtl ? "کد فرم (R)" : "Form (R)"}</span>
              </TabsTrigger>
              <TabsTrigger value="material" className="gap-1.5 text-xs sm:text-sm rounded-lg">
                <Atom className="size-3.5" />
                <span>{isRtl ? "کد متریال (M)" : "Material (M)"}</span>
              </TabsTrigger>
            </TabsList>

            {/* ── TAB 1: PRODUCT CODING ── */}
            <TabsContent value="product" className="space-y-4 mt-0">
              <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold text-foreground">
                    {isRtl
                      ? "آناتومی کد محصول استاندارد (۲۲ کاراکتر — طول ثابت)"
                      : "Standard Product Code Anatomy (22 Chars — Fixed Length)"}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs" dir="ltr">
                    E-01-01-01-01-01-01-00
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs" dir="ltr">
                  {[
                    { code: "E", title: "ESP Code (1)", desc: "Fixed prefix (EPT..EPP)", color: "bg-primary/10 text-primary border-primary/25" },
                    { code: "01", title: "Production (2d)", desc: "01:Tower .. 08:Vessel .. 09:Package", color: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25" },
                    { code: "01", title: "Internal Prod (2d)", desc: "01..99 (Vessel Body 01..10)", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25" },
                    { code: "01", title: "Product Type (2d)", desc: "01..99 zero-padded", color: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25" },
                    { code: "01", title: "Shape (2d)", desc: "00..99 (00 if N/A)", color: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25" },
                    { code: "01", title: "Type (2d)", desc: "00..99 (Unique in Package/Support)", color: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25" },
                    { code: "01", title: "Lift / Hole (2d)", desc: "00..99 zero-padded", color: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25" },
                    { code: "00", title: "Tech Spec (2d)", desc: "00 for MTO Thk/Len; 01..99 for Tech", color: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25" },
                  ].map((seg, i) => (
                    <div key={i} className={cn("p-2.5 rounded-xl border space-y-1", seg.color)}>
                      <div className="font-mono font-black text-sm">{seg.code}</div>
                      <div className="font-semibold text-[11px]">{seg.title}</div>
                      <div className="text-[10px] opacity-80 leading-snug">{seg.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-background border border-border/50 space-y-2 text-xs text-muted-foreground leading-relaxed">
                <p className="font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-500" />
                  {isRtl ? "نکات کلیدی کدگذاری محصول" : "Key Product Coding Rules"}
                </p>
                <ul className="list-disc ps-5 space-y-1">
                  <li>
                    {isRtl
                      ? "انتخاب هر سطح به‌صورت آبشاری (Cascading) بر اساس ترکیب‌های مجاز اکسل انجام می‌شود تا کد نامعتبر تولید نشود."
                      : "Each dropdown filters downstream options strictly from valid Excel combinations."}
                  </li>
                  <li>
                    {isRtl
                      ? "بخش‌های ۲ رقمی (Product Type، Type، Lift Size) همیشه با صفر پیشرو (Zero-padding) حفظ می‌شوند."
                      : "2-digit segments (Product Type, Type, Lift Size) always preserve leading zeros."}
                  </li>
                  <li>
                    {isRtl
                      ? "با وارد کردن کد در حالت Reverse Lookup، تمام ۷ سطح محصول و تصویر فنی + پارامترهای P1..P4 بازیابی می‌شوند."
                      : "Reverse Lookup decodes any product code back into all 7 levels, technical drawing, and P1..P4 parameters."}
                  </li>
                </ul>
              </div>
            </TabsContent>

            {/* ── TAB 2: FORM CODING ── */}
            <TabsContent value="form" className="space-y-4 mt-0">
              <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold text-foreground">
                    {isRtl
                      ? "آناتومی کد فرم استاندارد (۱۲ کاراکتر پایه + کد ابعادی)"
                      : "Standard Form Code Anatomy (12-Char Base GG-CC-SS-OOO + Dimensions)"}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs" dir="ltr">
                    R01-01-01-000-100150006000
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isRtl
                    ? "پیشوند R به همراه شناسه فرم کلان (1..9)، شناسه دسته (1..9)، شناسه زیرفرم (1..9)، خط تیره و کد ابعادی. برای مثال Plate با ضخامت 10mm، عرض 1500mm و طول 6000mm برابر با R111-100150006000 است (ضخامت × 10 در ۳ رقم + عرض ۴ رقمی + طول ۵ رقمی، یا حرف C برای رول/کویل)."
                    : "Prefix R + General_Form_ID (1..9) + Category_Form_ID (1..9) + Sub_Form_ID (1..9) + hyphen + dimension code. E.g. 10×1500×6000 Plate = R111-100150006000 (Thk×10 in 3 digits + Width 4d + Length 5d or 'C' for Coil)."}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/25 space-y-2.5">
                <p className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="size-4" />
                  {isRtl
                    ? "قانون مرزی ضخامت و عرض در فرم‌های مسطح (Flat Form)"
                    : "Flat Form Thickness & Width Boundary Rules"}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-background border border-border/50">
                    <span className="font-bold text-foreground">Plate (ورق ضخیم):</span>{" "}
                    <span className="text-muted-foreground" dir="ltr">Thickness ≥ 4.76 mm, Width &gt; 250 mm</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-background border border-border/50">
                    <span className="font-bold text-foreground">Flat Bar (تسمه):</span>{" "}
                    <span className="text-muted-foreground" dir="ltr">Thickness ≥ 4.76 mm, Width ≤ 250 mm</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-background border border-border/50">
                    <span className="font-bold text-foreground">Sheet (ورق نازک):</span>{" "}
                    <span className="text-muted-foreground" dir="ltr">Thickness &lt; 4.76 mm, Width ≥ 610 mm</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-background border border-border/50">
                    <span className="font-bold text-foreground">Strip (نوار):</span>{" "}
                    <span className="text-muted-foreground" dir="ltr">Thickness &lt; 4.76 mm, Width &lt; 610 mm</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-background border border-border/50 space-y-2 text-xs">
                <span className="font-bold text-foreground block">
                  {isRtl ? "کدهای استاندارد MTO Format در فایل اکسل:" : "Standard MTO Format Codes:"}
                </span>
                <div className="flex flex-wrap gap-1.5" dir="ltr">
                  {[
                    "PL: Plate/Sheet",
                    "FG: Flange",
                    "FI: Fitting",
                    "PP: Pipe",
                    "CS: Connection/Bolt",
                    "GS: Gasket",
                    "WL: Wire/Mesh",
                    "PR: Profile",
                  ].map((item) => (
                    <Badge key={item} variant="secondary" className="text-[11px] font-mono">
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* ── TAB 3: MATERIAL & COMPOSITE CODING ── */}
            <TabsContent value="material" className="space-y-4 mt-0">
              <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold text-foreground">
                    {isRtl
                      ? "آناتومی کد متریال استاندارد (۱۶ کاراکتر — طول ثابت)"
                      : "Standard Material Code Anatomy (16 Chars — Fixed Length)"}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs" dir="ltr">
                    1-01-01-01-01-00
                  </Badge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs" dir="ltr">
                  {[
                    { code: "1", title: "Basic Material (1)", desc: "1: Metal-Group, 2: Non-Metal" },
                    { code: "01", title: "Sub Material (2d)", desc: "01:Ferritic, 03:Nickel, 05:Plastics..." },
                    { code: "01", title: "Material Group (2d)", desc: "01:Carbon Steel, 05:Austenitic..." },
                    { code: "01", title: "SPEC Code (2d)", desc: "01..99 (e.g. 01 = SA-516)" },
                    { code: "01", title: "GRADE Code (2d)", desc: "00..99 unique per SPEC" },
                    { code: "00", title: "CLASS Code (2d)", desc: "00 if '--', else 01..99" },
                  ].map((s, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-background border border-border/50 space-y-0.5">
                      <div className="font-mono font-bold text-primary">{s.code}</div>
                      <div className="font-semibold text-[11px]">{s.title}</div>
                      <div className="text-[10px] text-muted-foreground">{s.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-background border border-border/50 space-y-2 text-xs text-muted-foreground leading-relaxed">
                <p className="font-bold text-foreground flex items-center gap-1.5">
                  <Layers className="size-4 text-primary" />
                  {isRtl ? "کد ترکیبی نهایی و اتصال هوشمند فرم ↔ متریال" : "Composite Code & Smart Form ↔ Material Linking"}
                </p>
                <p>
                  {isRtl
                    ? "کد کامل هر قلم متریال مهندسی از ترکیب کد فرم و کد متریال به شکل «FormCode / MaterialCode» ساخته می‌شود (مثلاً R111-100150006000 / M11-101010). با فعال بودن لینک هوشمند، فقط متریال‌هایی که فرم انتخاب‌شده را پشتیبانی می‌کنند نمایش داده می‌شوند."
                    : "The full engineering item code combines Form + Material as 'FormCode / MaterialCode' (e.g. R111-100150006000 / M11-101010). With Smart Linking enabled, only materials valid for the selected form are offered."}
                </p>
                <p className="flex items-center gap-1.5 text-foreground font-medium pt-1">
                  <Search className="size-3.5 text-primary" />
                  {isRtl
                    ? "در حالت Reverse Lookup می‌توانید کد متریال را با یا بدون خط تیره (مثلاً M11-101010 یا M11101010) وارد کنید."
                    : "Reverse Lookup accepts Material codes with or without hyphens (e.g. M11-101010 or M11101010)."}
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
