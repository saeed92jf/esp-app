import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { ProjectsShell } from "@/modules/projects/components/projects-shell";

interface ProjectsLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function ProjectsLayout({ children, params }: ProjectsLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ProjectsShell>{children}</ProjectsShell>;
}
