// src/app/[locale]/projects/[projectId]/gallery/page.tsx
import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ProjectGalleryContainer } from "@/modules/project-gallery/components/ProjectGalleryContainer";
import { ModulePageSkeleton } from "@/components/layout/module-page-skeleton";

type Props = {
  params: Promise<{ locale: string; projectId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa ? "گالری پروژه | یورواسلات پارس" : "ESP Gallery | Project Photos",
    description: isFa
      ? "گالری تصاویر اختصاصی پروژه"
      : "Project-specific photo gallery",
  };
}

export default async function SingleProjectGalleryPage({ params }: Props) {
  const { locale, projectId } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<ModulePageSkeleton />}>
      <ProjectGalleryContainer lockedProjectId={decodeURIComponent(projectId)} />
    </Suspense>
  );
}
