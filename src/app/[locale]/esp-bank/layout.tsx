import { Suspense, type ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { ModulePageSkeleton } from "@/components/layout/module-page-skeleton";
import { EspBankShell } from "@/modules/esp-bank/components/EspBankShell";

interface EspBankLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function EspBankLayout({
  children,
  params,
}: EspBankLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<ModulePageSkeleton />}>
      <EspBankShell />
      {children}
    </Suspense>
  );
}
