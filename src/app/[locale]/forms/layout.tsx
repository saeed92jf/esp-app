import { Suspense, type ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { ModulePageSkeleton } from "@/components/layout/module-page-skeleton";
import { FormsModuleShell } from "@/modules/forms/components/FormsModuleShell";

interface FormsLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Persistent application shell for all /forms and /forms/[tab] routes.
 * Keeps AppHeader and the module sidebar mounted across tab navigations.
 */
export default async function FormsLayout({ children, params }: FormsLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<ModulePageSkeleton />}>
      <FormsModuleShell />
      {children}
    </Suspense>
  );
}
