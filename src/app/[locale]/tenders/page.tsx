import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { TendersPageContainer } from "@/modules/tenders/components/TendersPageContainer";
import { ModuleContentSkeleton } from "@/components/layout/module-sidebar-toggle";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa
      ? "مناقصات | Euroslot Pars CORE"
      : "ESP Tender | Euroslot Pars CORE",
    description: isFa
      ? "مدیریت و پیگیری مناقصات، استعلام‌ها و پیشنهادهای فنی و مالی یورواسلات پارس"
      : "Tender tracking, inquiry management, and proposal workflows for Euroslot Pars",
  };
}

export default async function TendersPage({ params }: Props) {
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
      <TendersPageContainer />
    </Suspense>
  );
}
