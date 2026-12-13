import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { GuidelinesPageContainer } from "@/modules/guidelines/components/GuidelinesPageContainer";
import { ModuleContentSkeleton } from "@/components/layout/module-sidebar-toggle";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa
      ? "دستورالعمل‌ها و استانداردها | Euroslot Pars CORE"
      : "Guidelines & Standards | Euroslot Pars CORE",
    description: isFa
      ? "مرجع دستورالعمل‌های مهندسی، استانداردهای ساخت، کنترل کیفیت و ایمنی کارگاه"
      : "Reference library for engineering standards, quality procedures, and HSE guidelines",
  };
}

export default async function GuidelinesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 flex-1 min-h-[calc(100dvh-var(--header-height)-var(--footer-height))]">
          <ModuleContentSkeleton />
        </div>
      }
    >
      <GuidelinesPageContainer />
    </Suspense>
  );
}
