import { Suspense, type ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { CustomersPageContainer } from "@/modules/customers/components/CustomersPageContainer";
import { ModulePageSkeleton } from "@/components/layout/module-page-skeleton";

interface CustomersLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Persistent application shell for /customers and /customers/new routes.
 * Keeps AppHeader, sidebar, and client views persistent across route switches.
 */
export default async function CustomersLayout({ children, params }: CustomersLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<ModulePageSkeleton />}>
      <CustomersPageContainer />
      {children}
    </Suspense>
  );
}
