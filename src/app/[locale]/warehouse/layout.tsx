import { Suspense, type ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { WarehouseModuleShell } from "@/modules/warehouse/components/WarehouseModuleShell";
import { ModulePageSkeleton } from "@/components/layout/module-page-skeleton";

interface WarehouseLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Persistent application shell for all /warehouse and /warehouse/[tab] routes.
 * Keeps AppHeader and the module sidebar mounted across tab navigations.
 */
export default async function WarehouseLayout({ children, params }: WarehouseLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<ModulePageSkeleton />}>
      <WarehouseModuleShell />
      {children}
    </Suspense>
  );
}
