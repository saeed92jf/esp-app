"use client";

import React from "react";
import { useLocale } from "next-intl";
import { FileText, FilePlus } from "@phosphor-icons/react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function EspQuotationView() {
  const locale = useLocale();
  const isFa = locale === "fa";

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 flex flex-col gap-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {isFa ? "کوتیشن‌ها" : "ESP Quotation"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isFa
              ? "فهرست و پیگیری تمامی کوتیشن‌ها و پیشنهادهای فنی و مالی ثبت‌شده"
              : "Browse and track all submitted technical and commercial quotations"}
          </p>
        </div>
        <Button asChild size="sm" className="w-fit gap-2">
          <Link href="/tenders/new-quotation">
            <FilePlus className="size-4" />
            {isFa ? "کوتیشن جدید" : "New Quotation"}
          </Link>
        </Button>
      </div>

      <Card className="p-10 flex flex-col items-center justify-center text-center gap-3 border-dashed">
        <div className="size-12 rounded-xl bg-muted flex items-center justify-center">
          <FileText className="size-6 text-muted-foreground" weight="duotone" />
        </div>
        <h2 className="text-base font-medium text-foreground">
          {isFa ? "هنوز کوتیشنی ثبت نشده است" : "No Quotations Yet"}
        </h2>
        <p className="text-sm text-muted-foreground max-w-md">
          {isFa
            ? "برای ثبت اولین کوتیشن از بخش «کوتیشن جدید» ایمیل‌های مارکتینگ را بررسی کرده یا مدارک را به‌صورت دستی وارد کنید."
            : "Start by creating a quotation from Marketing Emails or Manual Entry in New Quotation."}
        </p>
        <Button asChild variant="outline" size="sm" className="mt-2 gap-2">
          <Link href="/tenders/new-quotation">
            <FilePlus className="size-4" />
            {isFa ? "رفتن به کوتیشن جدید" : "Go to New Quotation"}
          </Link>
        </Button>
      </Card>
    </div>
  );
}
