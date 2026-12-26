"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import { BookOpen, Binary, Shapes, Atom, CheckCircle as CheckCircle2, Warning as AlertTriangle, Stack as Layers, MagnifyingGlass as Search, Ruler, ShieldCheck } from "@phosphor-icons/react";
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
  defaultTab?: "product" | "form" | "material" | "architecture";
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
        className="w-[95vw] max-w-5xl sm:max-w-5xl p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden"
      >
        <DialogHeader className="m-0 p-5 pb-4 border-b border-border/40 bg-muted/20">
          <div className="flex items-center gap-3 pe-8">
            <div className="size-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <BookOpen className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                {isRtl
                  ? "راهنمای جامع و استاندارد کدگذاری مهندسی ESP"
                  : "Comprehensive ESP Engineering Coding Standard Guide"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {isRtl
                  ? "مرجع کامل ساختار کدهای هم‌اندازه (Fixed-Length)، قواعد MTO، پیوند فرم↔متریال و کنترل کیفیت بدون تداخل"
                  : "Complete reference for Fixed-Length Coding, MTO Dimension Parameters, Form↔Material Linking & Zero-Collision QA"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
          <Tabs defaultValue={defaultTab} className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="product">
                <Binary />
                <span>{isRtl ? "کد محصول (۲۲)" : "Product (22)"}</span>
              </TabsTrigger>
              <TabsTrigger value="form">
                <Shapes />
                <span>{isRtl ? "فرم و MTO (۱۲+)" : "Form & MTO (12+)"}</span>
              </TabsTrigger>
              <TabsTrigger value="material">
                <Atom />
                <span>{isRtl ? "متریال (۱۶)" : "Material (16)"}</span>
              </TabsTrigger>
              <TabsTrigger value="architecture">
                <ShieldCheck />
                <span>{isRtl ? "معماری و MTO" : "Architecture & QA"}</span>
              </TabsTrigger>
            </TabsList>

            {/* ── TAB 1: PRODUCT CODING ── */}
            <TabsContent value="product" className="space-y-4 mt-0">
              <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold text-foreground">
                    {isRtl
                      ? "آناتومی کد محصول استاندارد (۲۲ کاراکتر با خط تیره — طول ثابت)"
                      : "Standard Product Code Anatomy (22 Chars — Fixed Length)"}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs" dir="ltr">
                    E-01-01-01-01-01-01-00
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs" dir="ltr">
                  {[
                    { code: "E", title: "ESP Code (1)", desc: "Fixed prefix (EPT..EPP)", color: "bg-primary/10 text-primary border-primary/25" },
                    { code: "01", title: "Production Category (2d)", desc: "01..10 (incl. 05 Well Screen, 10 Special Eq.)", color: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25" },
                    { code: "01", title: "Internal Product (2d)", desc: "01..99 unique per category (0 conflicts)", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25" },
                    { code: "01", title: "Product Type (2d)", desc: "01..99 unique leaf code (no -01 suffix)", color: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25" },
                    { code: "01", title: "Shape (2d)", desc: "00..99 ('00' if N/A)", color: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25" },
                    { code: "01", title: "Type (2d)", desc: "00..99 (Unique in Package/Support)", color: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25" },
                    { code: "01", title: "Lift / Hole Size (2d)", desc: "00..99 zero-padded", color: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25" },
                    { code: "00", title: "Tech Spec / MTO (2d)", desc: "'00' for MTO Thk/Len; 01..99 for Tech", color: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25" },
                  ].map((seg, i) => (
                    <div key={i} className={cn("p-2.5 rounded-xl border space-y-1", seg.color)}>
                      <div className="font-mono font-black text-sm">{seg.code}</div>
                      <div className="font-semibold text-[11px]">{seg.title}</div>
                      <div className="text-[10px] opacity-80 leading-snug">{seg.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Production Categories Reference */}
              <div className="p-4 rounded-2xl bg-background border border-border/50 space-y-2.5">
                <span className="text-xs font-bold text-foreground block">
                  {isRtl ? "جدول دسته‌های تولید (Production_Code: 01 تا 09):" : "Production Category Codes (01–09):"}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]" dir="ltr">
                  {[
                    "01 • Tower Internal (EPT)",
                    "02 • Separation Internal (EPS)",
                    "03 • Reactor Internal (EPR)",
                    "04 • Filtration (EPF)",
                    "06 • Miscellaneous (EPM)",
                    "07 • Hardware (EPH)",
                    "08 • Vessel Body (EPV)",
                    "09 • Package (EPP)",
                  ].map((c) => (
                    <div key={c} className="px-2.5 py-1.5 rounded-lg bg-muted/40 border border-border/40 font-mono">
                      {c}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                  {isRtl
                    ? "در دسته 08 (Vessel Body) و Support تمام ابعاد پیوسته، بازه‌های قطر (مثل ۸۰ ردیف Saddle)، سایز پروفیل/پیچ، سایز Body Flange و اجزای فرعی BOM در لایه MTO نگهداری می‌شوند و کد پایه محصول با مقدار 00 ثابت می‌ماند تا کل کاتالوگ Vessel Body به ۷۴ کد پایه محدود شود (بخش Support از ۱۱۰ ردیف به ۱۰ کد پایه و Body Flange از ۸۹ به ۵ کد کاهش یافته است)."
                    : "In Vessel Body (08) & Support, continuous dimensions, 80 Saddle diameter bands, profile/bolt/NPS sizes, and Support BOM sub-components stay in the MTO/Engineering spec layer with 00 slots—bounding Vessel Body to 74 canonical base codes (Support reduced from 110 rows to 10 base codes, Body Flange from 89 to 5)."}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-background border border-border/50 space-y-2 text-xs text-muted-foreground leading-relaxed">
                <p className="font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-500" />
                  {isRtl ? "نحوه کار با پارامترهای مهندسی (P1–P4) و پرچم‌های فرم (-1 / 0)" : "Engineering Parameters (P1–P4) & Form Flags"}
                </p>
                <ul className="list-disc ps-5 space-y-1">
                  <li>
                    {isRtl
                      ? "ردیف‌هایی که P4 آن‌ها ضخامت یا طول است (Thickness, Deck/Pad/Vane Thickness, Length) در کد پایه محصول با Tech_Spec_Code=00 تجمیع شده‌اند و مقادیر مجاز آن‌ها در جدول MTO_Dimension_Parameters نگهداری می‌شود."
                      : "Rows where P4 is Thickness or Length are deduplicated into base codes with Tech_Spec_Code=00, while allowed dimensions live in MTO_Dimension_Parameters."}
                  </li>
                  <li>
                    {isRtl
                      ? "ویژگی‌های غیرضخامتی (مانند License، Riser Type، Mode، Class (psi)، Shape && Ring) مستقیماً در بخش پایانی کد (Tech_Spec_Code: 01–99) حفظ می‌شوند."
                      : "Non-thickness attributes (License, Riser Type, Mode, Class (psi), Shape && Ring) are preserved directly in Tech_Spec_Code (01–99)."}
                  </li>
                  <li>
                    {isRtl
                      ? "پرچم‌های -1 نشان‌دهنده فرم‌های مهندسی فعال برای آن محصول هستند: Geometry، Arrangement، Technical، Weight، Connection، MTO، Mechanical و Hydraulic."
                      : "Flags marked -1 indicate active engineering forms: Geometry, Arrangement, Technical, Weight, Connection, MTO, Mechanical, and Hydraulic."}
                  </li>
                </ul>
              </div>
              {/* Updated Canonical Categories 01..10 + 7-Char Base Code Rule */}
              <div className="p-4 rounded-2xl bg-card border border-border/60 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold text-foreground">
                    {isRtl
                      ? "دسته‌های رسمی تولید (01 تا 10) و کد پایه ۷ کاراکتری محصول (بدون پسوند)"
                      : "Canonical Production Categories (01–10) & 7-Char Product Base Code"}
                  </span>
                  <Badge variant="secondary" className="font-mono text-[11px]" dir="ltr">
                    E + PP + II + TT (e.g. E010101, E050101, E100101)
                  </Badge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  {[
                    { c: "01", en: "Tower Internals", fa: "اینترنال برج" },
                    { c: "02", en: "Separator Internals", fa: "اینترنال سپراتور" },
                    { c: "03", en: "Reactor Internals", fa: "اینترنال راکتور" },
                    { c: "04", en: "Filtration", fa: "فیلتراسیون" },
                    { c: "05", en: "Well Screen", fa: "اسکرین چاه" },
                    { c: "06", en: "Miscellaneous", fa: "متفرقه" },
                    { c: "07", en: "Hardware", fa: "سخت‌افزار و اتصالات" },
                    { c: "08", en: "Vessel Body", fa: "بدنه مخزن" },
                    { c: "09", en: "Package", fa: "پکیج فرآیندی" },
                    { c: "10", en: "Special Equipment", fa: "تجهیزات ویژه" },
                  ].map((cat) => (
                    <div key={cat.c} className="rounded-xl border border-border/50 bg-muted/20 p-2 flex flex-col gap-0.5">
                      <span dir="ltr" className="font-mono text-[11px] font-bold text-primary">
                        {cat.c}
                      </span>
                      <span className="text-[11px] font-medium text-foreground truncate">
                        {isRtl ? cat.fa : cat.en}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                  {isRtl
                    ? "هر ۱۶۳ محصول کاتالوگ دارای کد پایه ۷ کاراکتری کاملاً یکتا بدون پسوند (-01/-02) است، در هر سه منبع (products.json، esp_coding_products.json و Coding.xlsx) همگام شده، و منبع واحد تصویر آن عکس کارت محصول در گالری مرکزی (show_on_card=true) است."
                    : "All 163 catalog products carry a unique 7-character base code (no -01/-02 suffix), synchronized 1:1 across products.json, esp_coding_products.json, and Coding.xlsx. Product coding images are sourced solely from the central Gallery card image (show_on_card=true)."}
                </p>
              </div>
            </TabsContent>

            {/* ── TAB 2: FORM & MTO CODING ── */}
            <TabsContent value="form" className="space-y-4 mt-0">
              <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold text-foreground">
                    {isRtl
                      ? "آناتومی کد فرم استاندارد (۱۲ کاراکتر پایه GG-CC-SS-OOO + کد ابعادی)"
                      : "Standard Form Code Anatomy (12-Char Base GG-CC-SS-OOO + Dimensions)"}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs" dir="ltr">
                    R01-01-01-000-100150006000
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isRtl
                    ? "کد پایه فرم از ۴ بخش تشکیل می‌شود: General_Form_ID (۲ رقم: 01 تا 09)، Category_Form_ID (۲ رقم)، Sub_Form_ID (۲ رقم) و Sub_Form_ID_OtherTbl (۳ رقم: 000 تا 999 برای تمایز زیرحالت‌ها). سپس کد ابعادی متناسب با نوع فرم (ضخامت×۱۰ در ۳ رقم + عرض ۴ رقمی + طول ۵ رقمی یا حرف C برای کویل/رول) به آن متصل می‌شود."
                    : "Base Form Code consists of General_Form_ID (2d), Category_Form_ID (2d), Sub_Form_ID (2d), and Sub_Form_ID_OtherTbl (3d: 000–999), followed by dynamic dimensions (e.g. Thk×10 in 3d + Width 4d + Length 5d or 'C' for Coil)."}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/25 space-y-2.5">
                <p className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="size-4" />
                  {isRtl
                    ? "قانون مرزی ضخامت و عرض در فرم‌های مسطح (اعتبارسنجی خودکار)"
                    : "Flat Form Thickness & Width Boundary Rules (Auto-Validated)"}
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

              <div className="p-4 rounded-2xl bg-background border border-border/50 space-y-2.5 text-xs">
                <span className="font-bold text-foreground block">
                  {isRtl ? "کدهای استاندارد ۲ حرفی MTO Format و سند مرجع (ESP-F-MTO-):" : "Standard 2-Letter MTO Format Codes:"}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" dir="ltr">
                  {[
                    "PL • Plate / Sheet",
                    "FG • Flange (was F)",
                    "FI • Fitting",
                    "PP • Pipe (was P)",
                    "CS • Connection/Bolt (was C)",
                    "GS • Gasket (was G)",
                    "WL • Wire/Mesh (was W)",
                    "PR • Profile",
                  ].map((item) => (
                    <Badge key={item} variant="secondary" className="text-[11px] font-mono justify-start">
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* ── TAB 3: MATERIAL CODING ── */}
            <TabsContent value="material" className="space-y-4 mt-0">
              <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold text-foreground">
                    {isRtl
                      ? "آناتومی کد متریال استاندارد (۱۶ کاراکتر با خط تیره — طول ثابت)"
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
                    { code: "01", title: "SPEC Code (2d)", desc: "01..99 unique per Group (e.g. SA-516)" },
                    { code: "01", title: "GRADE Code (2d)", desc: "00..99 unique per SPEC (SA-387 fixed)" },
                    { code: "00", title: "CLASS Code (2d)", desc: "00 if '--', else 01..99 unique" },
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
                  {isRtl ? "پیوند هوشمند فرم ↔ متریال و خواص مهندسی" : "Smart Form ↔ Material Linking & Engineering Properties"}
                </p>
                <p>
                  {isRtl
                    ? "با فعال بودن پیوند فرم، متریال‌هایی که ستون FORM آن‌ها ترکیبی است (مانند «Plate, Sheet and Strip» یا «Bar, Rod, Wire») نیز به‌درستی توکن‌سازی و با زیرفرم انتخابی تطبیق داده می‌شوند. مشخصات متالورژیکی شامل MAT_ID، UNS، THK_Range، P-No، A-No، چگالی و ترکیب شیمیایی نمایش داده می‌شوند."
                    : "Smart linking tokenizes compound FORM values (e.g. 'Plate, Sheet and Strip') and matches synonyms (Forgings/Flange, Bolting/Stud/Bolt), exposing MAT_ID, UNS, THK_Range, P-No, A-No, Density & Composition."}
                </p>
              </div>
            </TabsContent>

            {/* ── TAB 4: ARCHITECTURE, MTO & QA ── */}
            <TabsContent value="architecture" className="space-y-4 mt-0">
              <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 space-y-2.5 text-xs">
                <p className="font-bold text-foreground flex items-center gap-1.5">
                  <Ruler className="size-4 text-primary" />
                  {isRtl ? "جداسازی ابعاد MTO و کد ترکیبی نهایی" : "MTO Separation & Composite Engineering Item Code"}
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  {isRtl
                    ? "برای جلوگیری از تکرار کد محصول پایه در انبار و BOM، پارامترهای ضخامت و طول از کد ۲۲ کاراکتری محصول جدا شده و در شیت MTO_Dimension_Parameters (۴,۶۸۲ رکورد مجاز متصل به ۱,۰۷۸ کد پایه) نگهداری می‌شوند. کد ترکیبی کامل در میزکار یکپارچه به‌صورت زیر مونتاژ می‌شود:"
                    : "Thickness & Length parameters are decoupled from base product codes into MTO_Dimension_Parameters (4,682 rows across 1,078 base products). The Unified Workbench assembles:"}
                </p>
                <div className="p-3 rounded-xl bg-background border border-border/60 font-mono text-xs text-primary break-all" dir="ltr">
                  E-01-01-01-01-01-01-00 / R01-01-01-000-100150006000 / 1-01-01-01-01-00
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/25 space-y-2 text-xs">
                <p className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="size-4" />
                  {isRtl ? "تضمین کیفیت بدون برخورد (Zero-Collision QA)" : "Zero-Collision Quality Assurance"}
                </p>
                <ul className="list-disc ps-5 space-y-1 text-muted-foreground">
                  <li>{isRtl ? "محصولات پایه: ۳,۴۲۵ ردیف ← کد کامل ثابت ۲۲ کاراکتری / کد فشرده یکسان دقیقاً ۸ کاراکتری Base-62 (۰ برخورد)" : "Base Products: 3,425 rows → Fixed 22-char full / Uniform 8-char Base-62 (0 collisions)"}</li>
                  <li>{isRtl ? "فرم و MTO: ۲۸۲ کد یکتا (طول ۱۲ پایه) — ۰ برخورد" : "Forms & MTO: 282 unique base codes (Len 12) — 0 collisions"}</li>
                  <li>{isRtl ? "متریال: ۱,۳۹۶ کد یکتا (طول ۱۶) — ۰ برخورد" : "Materials: 1,396 unique codes (Len 16) — 0 collisions"}</li>
                </ul>
              </div>

              <div className="p-3.5 rounded-2xl bg-background border border-border/50 text-xs text-muted-foreground flex items-center gap-2">
                <Search className="size-4 text-primary shrink-0" />
                <span>
                  {isRtl
                    ? "جستجوی معکوس (Reverse Lookup) در هر دو حالت با خط تیره و فشرده (بدون خط تیره) پشتیبانی می‌شود."
                    : "Reverse Lookup supports both hyphenated (E-01-...) and compact (E01...) code inputs."}
                </span>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
