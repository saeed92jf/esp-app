import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { LicensorsDirectoryView } from "@/modules/customers/components/LicensorsDirectoryView";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const title = locale === "fa" ? "لایسنسورها" : "Licensors";
  return { title: `${title} | ESP` };
}

export default async function LicensorsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LicensorsDirectoryView />;
}
