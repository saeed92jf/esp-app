import { Suspense, type ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { AuthGate } from "@/modules/auth/components/auth-gate";
import { ProfilePage } from "@/modules/profile/components/profile-page";
import { ModulePageSkeleton } from "@/components/layout/module-page-skeleton";

interface ProfileLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Persistent application shell for all /profile and /profile/[tab] routes.
 * Keeps AuthGate, AppHeader, sidebar, and user profile state mounted across tab switches.
 */
export default async function ProfileLayout({ children, params }: ProfileLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AuthGate>
      <Suspense fallback={<ModulePageSkeleton />}>
        <ProfilePage />
        {children}
      </Suspense>
    </AuthGate>
  );
}
