import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { EspExperienceView } from "@/modules/projects/components/esp-experience-view";
import { ModuleContentSkeleton } from "@/components/layout/module-sidebar-toggle";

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

export default async function EspAllProjectsPage({ params }: Props) {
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
      <EspExperienceView />
    </Suspense>
  );
}
