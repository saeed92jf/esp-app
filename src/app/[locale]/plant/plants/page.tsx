import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PlantsDirectoryView } from "@/modules/customers/components/PlantsDirectoryView";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const title = locale === "fa" ? "پلنت‌های صنعتی" : "Industrial Plants";
  return { title: `${title} | ESP` };
}

export default async function PlantsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PlantsDirectoryView />;
}
