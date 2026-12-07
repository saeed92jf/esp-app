import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { EspExperienceView } from "@/modules/projects/components/esp-experience-view";
import { ModulePageSkeleton } from "@/components/layout/module-page-skeleton";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa ? "همه پروژه‌ها | Euroslot Pars CORE" : "ESP All Projects | Euroslot Pars CORE",
    description: isFa
      ? "بانک کامل همه پروژه‌های یورواسلات پارس و فیلتر تخصصی تجهیزات"
      : "ESP All Projects repository with Field Activity filtering and engineering records",
  };
}

export default async function EspExperiencePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<ModulePageSkeleton />}>
      <EspExperienceView />
    </Suspense>
  );
}
