import type React from "react";
import { Database, Stack as Layers, EnvelopeOpen as MailCheck, PlusCircle } from "@phosphor-icons/react/dist/ssr";

export type ProjectNavKey = "roadmap" | "all" | "letters" | "create";

export interface ProjectSideNavItem {
  id: ProjectNavKey;
  labelFa: string;
  labelEn: string;
  icon: React.ComponentType<{
    className?: string;
    weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
  }>;
  href: string;
}

/**
 * Unified sidebar navigation items for the ESP Projects module
 * across /projects (Recent Projects), /projects/all-projects (ESP All Projects),
 * /projects/letters, and /projects/new.
 */
export const PROJECTS_SIDE_NAV_ITEMS: ProjectSideNavItem[] = [
  {
    id: "roadmap",
    labelFa: "پروژه‌های اخیر",
    labelEn: "Recent Projects",
    icon: Layers,
    href: "/projects",
  },
  {
    id: "all",
    labelFa: "همه پروژه‌ها",
    labelEn: "ESP All Projects",
    icon: Database,
    href: "/projects/all-projects",
  },
  {
    id: "letters",
    labelFa: "مکاتبات و تایید نامه‌ها",
    labelEn: "Letters & Approvals",
    icon: MailCheck,
    href: "/projects/letters",
  },
  {
    id: "create",
    labelFa: "ساخت پروژه جدید",
    labelEn: "New Project",
    icon: PlusCircle,
    href: "/projects/new",
  },
];
