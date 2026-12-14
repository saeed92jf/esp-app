// src/app/[locale]/interactions/page.tsx
import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { InteractionsShowcase } from "@/modules/interactions/components/InteractionsShowcase";
import { ModuleContentSkeleton } from "@/components/layout/module-sidebar-toggle";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa
      ? "سیستم تعاملات و هاور | Euroslot Pars CORE"
      : "Hover & Micro-Interaction System | Euroslot Pars CORE",
    description: isFa
      ? "نمایش استاندارد کامپوننت‌های هاور و میکروتعاملات ESP CORE"
      : "Demonstration of centralized hover and micro-interaction primitives for ESP CORE",
  };
}

export default async function InteractionsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<ModuleContentSkeleton />}>
      <InteractionsShowcase />
    </Suspense>
  );
}
