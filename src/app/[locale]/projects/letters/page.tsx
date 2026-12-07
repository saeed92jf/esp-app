import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ProjectsPageContainer } from "@/modules/projects/components/projects-page-container";
import { ModuleContentSkeleton } from "@/components/layout/module-sidebar-toggle";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa ? "مکاتبات و نامه‌های پروژه‌ها | Euroslot Pars CORE" : "Project Letters & Correspondence | Euroslot Pars CORE",
    description: isFa
      ? "کارتابل بررسی و تایید نامه‌ها و مکاتبات پروژه‌ها"
      : "Project correspondence, manager approvals, and dispatch records",
  };
}

export default async function ProjectLettersPage({ params }: Props) {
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
      <ProjectsPageContainer initialTab="letters" />
    </Suspense>
  );
}
