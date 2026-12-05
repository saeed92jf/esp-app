// src/app/[locale]/projects/gallery/page.tsx
import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ProjectGalleryContainer } from "@/modules/project-gallery/components/ProjectGalleryContainer";
import { ModulePageSkeleton } from "@/components/layout/module-page-skeleton";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa ? "گالری پروژه‌ها | یورواسلات پارس" : "ESP Gallery | Euroslot Pars",
    description: isFa
      ? "گالری متمرکز تصاویر، پیشرفت سایت و مستندات تصویری پروژه‌ها"
      : "Centralized Project Photo Gallery for engineering, manufacturing, and site progress",
  };
}

export default async function ProjectsGalleryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<ModulePageSkeleton />}>
      <ProjectGalleryContainer />
    </Suspense>
  );
}
