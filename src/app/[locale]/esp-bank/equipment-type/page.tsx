import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { EquipmentTypeStudio } from "@/modules/equipment-type/EquipmentTypeStudio";

export const metadata: Metadata = {
  title: "Equipment Type — 3D Vessel Studio | Euroslot Pars",
  description:
    "Interactive 3D ASME pressure vessel body configurator covering all horizontal and vertical head/shell combinations.",
};

export default async function EquipmentTypePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <EquipmentTypeStudio />;
}
