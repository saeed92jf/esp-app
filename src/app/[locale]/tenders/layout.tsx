import { Suspense, type ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { TenderSidebarShell } from "@/modules/tenders/components/TenderSidebarShell";
import { ModuleContentSkeleton } from "@/components/layout/module-sidebar-toggle";

interface TendersLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function TendersLayout({
  children,
  params,
}: TendersLayoutProps) {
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
      <TenderSidebarShell>{children}</TenderSidebarShell>
    </Suspense>
  );
}
