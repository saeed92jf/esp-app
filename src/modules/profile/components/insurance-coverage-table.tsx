"use client";

import React from "react";
import { ShieldCheck, Info } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { toPersianDigits } from "@/utils/textDirection";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SupplementaryInsurancePlan } from "../types/profile";

export interface InsuranceCoverageRow {
  row: number;
  descriptionFa: string;
  descriptionEn: string;
  silver: string;
  golden: string;
  special: string;
  franchise: string;
}

export interface InsurancePaymentSummaryRow {
  id: string;
  labelFa: string;
  labelEn: string;
  silver: string;
  golden: string;
  special: string;
  franchise: string;
  emphasis?: "total" | "company" | "personnel";
}

export const ESP_INSURANCE_COVERAGE_ROWS: InsuranceCoverageRow[] = [
  {
    row: 1,
    descriptionFa:
      "هزینه‌های بیمارستانی شامل هزینه‌های بستری شدن، جراحی در بیمارستان و مراکز جراحی محدود (DAY CARE) با بیش از شش ساعت بستری و هزینه‌های آنژیوگرافی قلب؛ و انواع سنگ‌شکن",
    descriptionEn:
      "Hospitalization expenses including inpatient admission, surgery in hospitals and limited surgery centers (DAY CARE) with over 6 hours of stay, coronary angiography, and all types of lithotripsy",
    silver: "650,000,000",
    golden: "780,000,000",
    special: "1,300,000,000",
    franchise: "10%",
  },
  {
    row: 2,
    descriptionFa:
      "اعمال جراحی مهم: پوشش‌های اصلی برای شیمی‌درمانی، رادیوتراپی، اعمال جراحی مهم شامل جراحی مغز و اعصاب و نخاع، دیسک و ستون فقرات، قلب، پیوند کلیه؛ ریه؛ کبد و مغز استخوان و جراحی مربوط به سرطان (با احتساب بند شماره یک)",
    descriptionEn:
      "Major surgeries: Primary coverage for chemotherapy, radiotherapy, major surgical procedures including neurosurgery & spinal cord, disc & spine, cardiac, kidney/lung/liver/bone marrow transplants, and cancer-related surgery (inclusive of Item 1)",
    silver: "1,300,000,000",
    golden: "1,560,000,000",
    special: "2,600,000,000",
    franchise: "10%",
  },
  {
    row: 3,
    descriptionFa:
      "پاراکلینیکی گروه اول: شامل انواع رادیوگرافی، آنژیوگرافی چشم، سونوگرافی، ماموگرافی، انواع اسکن؛ انواع سی‌تی اسکن؛ MRI؛ و دانسیتومتری",
    descriptionEn:
      "Paraclinical Group 1: Includes all types of radiography, ocular angiography, ultrasound (sonography), mammography, all types of scans, CT scan, MRI, and bone densitometry",
    silver: "130,000,000",
    golden: "180,000,000",
    special: "230,000,000",
    franchise: "10%",
  },
  {
    row: 4,
    descriptionFa:
      "پاراکلینیکی گروه دوم: شامل انواع آندوسکوپی، انواع اکوکاردیوگرافی، تست ورزش؛ تست تنفسی؛ نوار عضله؛ نوار عصب؛ نوار مغز؛ نوار قلب، نوار مثانه؛ شنوایی‌سنجی؛ هولتر مانیتورینگ قلب، استرس اکو",
    descriptionEn:
      "Paraclinical Group 2: Includes all types of endoscopy, echocardiography, exercise stress test, pulmonary function test, EMG, NCV, EEG, ECG, bladder/urodynamic test, audiometry, Holter cardiac monitoring, and stress echo",
    silver: "80,000,000",
    golden: "110,000,000",
    special: "140,000,000",
    franchise: "10%",
  },
  {
    row: 5,
    descriptionFa:
      "جراحی‌های مجاز سرپایی شامل شکستگی‌ها؛ گچ‌گیری؛ ختنه؛ بخیه؛ کرایوتراپی؛ اکسیزیون لیپوم؛ تخلیه کیست و لیزردرمانی و بیوپسی",
    descriptionEn:
      "Approved outpatient surgeries including fractures, casting, circumcision, suturing, cryotherapy, lipoma excision, cyst drainage, laser therapy, and biopsy",
    silver: "45,500,000",
    golden: "65,000,000",
    special: "91,000,000",
    franchise: "10%",
  },
  {
    row: 6,
    descriptionFa:
      "جبران هزینه‌های ویزیت پزشکان عمومی؛ متخصص و فوق تخصص و هزینه‌های دارو و ملزومات دارویی بر اساس فهرست داروهای مجاز کشور (صرفاً مازاد بر سقف تعهدات بیمه‌گر اول) و خدمات اورژانس در موارد غیربستری و انواع تزریقات",
    descriptionEn:
      "Reimbursement of GP, specialist & subspecialist visits, medications and pharmaceutical supplies per the national approved drug list (strictly excess over primary insurer limit), non-inpatient emergency services, and all types of injections",
    silver: "185,000,000",
    golden: "235,000,000",
    special: "290,000,000",
    franchise: "20%",
  },
  {
    row: 7,
    descriptionFa:
      "خدمات آزمایشگاهی شامل آزمایش تشخیص پزشکی؛ پاتولوژی یا آسیب‌شناسی و ژنتیک پزشکی؛ تست‌های آلرژیک؛ فیزیوتراپی؛ گفتاردرمانی و کاردرمانی",
    descriptionEn:
      "Laboratory services including medical diagnostic tests, pathology & medical genetics, allergy tests, physiotherapy, speech therapy, and occupational therapy",
    silver: "45,500,000",
    golden: "58,500,000",
    special: "71,500,000",
    franchise: "10%",
  },
  {
    row: 8,
    descriptionFa:
      "جبران هزینه‌های دندانپزشکی: صرفاً محدود به کشیدن؛ جرم‌گیری بروساژ؛ ترمیم؛ پر کردن؛ درمان ریشه و روکش با ارائه تصویر گرافی قبل و بعد از درمان (طبق تعرفه سندیکا) به استثناء ایمپلنت، ارتودنسی، دست دندان مصنوعی و اعمال زیبایی.",
    descriptionEn:
      "Dental expenses reimbursement: strictly limited to extraction, scaling & polishing (brossage), restoration, filling, root canal treatment, and crown with pre/post-treatment radiograph (per Syndicate tariff), excluding implants, orthodontics, dentures, and cosmetic procedures.",
    silver: "80,000,000",
    golden: "110,000,000",
    special: "130,000,000",
    franchise: "20%",
  },
];

export const ESP_INSURANCE_PAYMENT_SUMMARY_ROWS: InsurancePaymentSummaryRow[] = [
  {
    id: "total",
    labelFa: "مجموع پرداختی شرکت و پرسنل",
    labelEn: "Total Company & Personnel Contribution",
    silver: "8,000,000",
    golden: "10,000,000",
    special: "12,000,000",
    franchise: "**",
    emphasis: "total",
  },
  {
    id: "company",
    labelFa: "مبلغ پرداختی شرکت",
    labelEn: "Company Contribution",
    silver: "3,750,000",
    golden: "3,750,000",
    special: "3,750,000",
    franchise: "**",
    emphasis: "company",
  },
  {
    id: "personnel",
    labelFa: "مبلغ پرداختی پرسنل",
    labelEn: "Personnel Contribution",
    silver: "4,250,000",
    golden: "6,250,000",
    special: "8,250,000",
    franchise: "**",
    emphasis: "personnel",
  },
];

interface InsuranceCoverageTableProps {
  isRtl: boolean;
  selectedPlan?: SupplementaryInsurancePlan | string;
  compact?: boolean;
  embedded?: boolean;
  className?: string;
}

export function InsuranceCoverageTable({
  isRtl,
  selectedPlan,
  compact = false,
  embedded = false,
  className,
}: InsuranceCoverageTableProps) {
  const fmtNum = (val: string) =>
    isRtl ? toPersianDigits(val).replace(/%/g, "٪") : val;

  const isSilver = selectedPlan === "silver";
  const isGolden = selectedPlan === "golden";
  const isSpecial = selectedPlan === "special";

  return (
    <div
      className={cn(
        embedded
          ? "w-full overflow-hidden"
          : "bg-white dark:bg-card border border-border/60 rounded-[24px] overflow-hidden shadow-xs",
        className
      )}
    >
      {/* Section Header */}
      {!embedded && (
        <div
          className={cn(
            "flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-border/60 bg-muted/25",
            compact ? "px-4 py-3" : "px-5 sm:px-6 py-4"
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <ShieldCheck className="size-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
                {isRtl
                  ? "جدول پوشش‌های بیمه درمان تکمیلی (شرکت یورو اسلات پارس)"
                  : "Supplementary Health Insurance Coverage Table (Euroslot Pars)"}
              </h3>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                <Info className="size-3 shrink-0" />
                <span>
                  {isRtl
                    ? "جهت نمایش و اطلاع از سقف تعهدات سالیانه، درصد فرانشیز و مبالغ پرداختی طرح‌های سال ۱۴۰۵-۱۴۰۶"
                    : "Informational reference for annual coverage limits, franchise percentages, and plan contributions for 1405–1406"}
                </span>
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="w-fit text-[11px] font-bold px-2.5 py-0.5 rounded-full border-primary/30 text-primary bg-primary/5 fa-num shrink-0"
          >
            {isRtl ? "دوره ۱۴۰۵-۱۴۰۶" : "1405–1406"}
          </Badge>
        </div>
      )}

      {/* Coverage Matrix Table (Matching Document Structure) */}
      <Table className="text-xs sm:text-[13px]">
        <TableHeader className="bg-muted/40">
          {/* Top Merged Row */}
          <TableRow className="border-b border-border/60 hover:bg-transparent">
            <TableHead
              rowSpan={2}
              className="w-12 text-center align-middle font-bold text-foreground border-e border-border/60 px-2"
            >
              {isRtl ? "ردیف" : "#"}
            </TableHead>
            <TableHead
              colSpan={5}
              className="h-9 text-center font-bold text-foreground px-3 bg-muted/50"
            >
              {isRtl ? "حداکثر تعهد سالیانه" : "Maximum Annual Coverage Limit"}
            </TableHead>
          </TableRow>

          {/* Column Headers Row */}
          <TableRow className="border-b border-border/70 hover:bg-transparent">
            <TableHead className="min-w-[260px] whitespace-normal text-center font-bold text-foreground border-e border-border/60 px-3 py-2.5">
              {isRtl
                ? "جدول پوشش‌ها (شرکت یورو اسلات پارس) ۱۴۰۵-۱۴۰۶"
                : "Coverage Schedule (Euroslot Pars Co.) 1405–1406"}
            </TableHead>

            <TableHead
              className={cn(
                "min-w-[108px] text-center font-bold border-e border-border/60 px-2.5 py-2.5",
                isSilver
                  ? "bg-slate-500/15 text-foreground"
                  : "text-foreground"
              )}
            >
              <div className="flex flex-col items-center gap-0.5">
                <span>{isRtl ? "طرح نقره‌ای" : "Silver Plan"}</span>
                {isSilver && (
                  <span className="text-[10px] font-semibold text-primary">
                    {isRtl ? "طرح انتخابی" : "Active"}
                  </span>
                )}
              </div>
            </TableHead>

            <TableHead
              className={cn(
                "min-w-[108px] text-center font-bold border-e border-border/60 px-2.5 py-2.5",
                isGolden
                  ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  : "text-foreground"
              )}
            >
              <div className="flex flex-col items-center gap-0.5">
                <span>{isRtl ? "طرح طلایی" : "Golden Plan"}</span>
                {isGolden && (
                  <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                    {isRtl ? "طرح انتخابی" : "Active"}
                  </span>
                )}
              </div>
            </TableHead>

            <TableHead
              className={cn(
                "min-w-[112px] text-center font-bold border-e border-border/60 px-2.5 py-2.5",
                isSpecial
                  ? "bg-purple-500/15 text-purple-800 dark:text-purple-300"
                  : "text-foreground"
              )}
            >
              <div className="flex flex-col items-center gap-0.5">
                <span>{isRtl ? "طرح ویژه" : "Special Plan"}</span>
                {isSpecial && (
                  <span className="text-[10px] font-semibold text-purple-700 dark:text-purple-400">
                    {isRtl ? "طرح انتخابی" : "Active"}
                  </span>
                )}
              </div>
            </TableHead>

            <TableHead className="w-24 whitespace-normal text-center font-bold text-foreground px-2 py-2.5 leading-tight">
              {isRtl ? "درصد فرانشیز" : "Franchise %"}
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {ESP_INSURANCE_COVERAGE_ROWS.map((item) => (
            <TableRow
              key={item.row}
              className="border-b border-border/50 hover:bg-muted/30 transition-colors"
            >
              <TableCell className="text-center font-semibold text-muted-foreground border-e border-border/50 fa-num px-2 py-3">
                {fmtNum(String(item.row))}
              </TableCell>
              <TableCell className="whitespace-normal text-start text-foreground leading-relaxed border-e border-border/50 px-3.5 py-3">
                {isRtl ? item.descriptionFa : item.descriptionEn}
              </TableCell>
              <TableCell
                className={cn(
                  "text-center font-medium tabular-nums border-e border-border/50 fa-num px-2.5 py-3",
                  isSilver && "bg-slate-500/5 font-semibold text-foreground"
                )}
              >
                <span dir="ltr">{fmtNum(item.silver)}</span>
              </TableCell>
              <TableCell
                className={cn(
                  "text-center font-medium tabular-nums border-e border-border/50 fa-num px-2.5 py-3",
                  isGolden && "bg-amber-500/5 font-semibold text-foreground"
                )}
              >
                <span dir="ltr">{fmtNum(item.golden)}</span>
              </TableCell>
              <TableCell
                className={cn(
                  "text-center font-medium tabular-nums border-e border-border/50 fa-num px-2.5 py-3",
                  isSpecial && "bg-purple-500/5 font-semibold text-foreground"
                )}
              >
                <span dir="ltr">{fmtNum(item.special)}</span>
              </TableCell>
              <TableCell className="text-center font-semibold tabular-nums fa-num px-2 py-3">
                <Badge
                  variant="secondary"
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-md fa-num"
                >
                  {fmtNum(item.franchise)}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>

        <TableFooter className="bg-muted/35 border-t border-border/70">
          {ESP_INSURANCE_PAYMENT_SUMMARY_ROWS.map((sum) => (
            <TableRow
              key={sum.id}
              className={cn(
                "border-b border-border/50 last:border-b-0 hover:bg-muted/50",
                sum.emphasis === "total" && "bg-muted/50"
              )}
            >
              <TableCell
                colSpan={2}
                className="text-center font-bold text-foreground border-e border-border/50 px-3.5 py-3 whitespace-normal"
              >
                {isRtl ? sum.labelFa : sum.labelEn}
              </TableCell>
              <TableCell
                className={cn(
                  "text-center font-bold tabular-nums border-e border-border/50 fa-num px-2.5 py-3",
                  isSilver && "bg-slate-500/10"
                )}
              >
                <span dir="ltr">{fmtNum(sum.silver)}</span>
              </TableCell>
              <TableCell
                className={cn(
                  "text-center font-bold tabular-nums border-e border-border/50 fa-num px-2.5 py-3",
                  isGolden && "bg-amber-500/10"
                )}
              >
                <span dir="ltr">{fmtNum(sum.golden)}</span>
              </TableCell>
              <TableCell
                className={cn(
                  "text-center font-bold tabular-nums border-e border-border/50 fa-num px-2.5 py-3",
                  isSpecial && "bg-purple-500/10"
                )}
              >
                <span dir="ltr">{fmtNum(sum.special)}</span>
              </TableCell>
              <TableCell className="text-center font-bold text-muted-foreground px-2 py-3">
                {sum.franchise}
              </TableCell>
            </TableRow>
          ))}
        </TableFooter>
      </Table>
    </div>
  );
}
