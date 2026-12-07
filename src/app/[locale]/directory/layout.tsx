import { type ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { PersonnelDirectory } from "@/modules/directory/components/PersonnelDirectory";

interface DirectoryLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Persistent application shell for /directory and /directory/settings routes.
 * Keeps AppHeader, DirectorySidebar, and fetched directory state mounted across navigations.
 */
export default async function DirectoryLayout({ children, params }: DirectoryLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="w-full flex-1 flex flex-col min-h-full bg-panel dark:bg-background text-foreground">
      <PersonnelDirectory />
      {children}
    </div>
  );
}
