import { Suspense, type ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { AssetsModuleShell } from "@/modules/assets/components/AssetsModuleShell";
import { ModulePageSkeleton } from "@/components/layout/module-page-skeleton";

interface AssetsLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Persistent application shell for all /assets and /assets/[tab] routes.
 * Keeps AppHeader and the module sidebar mounted across tab navigations.
 */
export default async function AssetsLayout({ children, params }: AssetsLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<ModulePageSkeleton />}>
      <AssetsModuleShell />
      {children}
    </Suspense>
  );
}
