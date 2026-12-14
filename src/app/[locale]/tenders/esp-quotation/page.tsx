import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { EspQuotationView } from "@/modules/tenders/components/EspQuotationView";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa
      ? "کوتیشن‌ها | Euroslot Pars CORE"
      : "ESP Quotation | Euroslot Pars CORE",
    description: isFa
      ? "فهرست و پیگیری تمامی کوتیشن‌ها و پیشنهادهای فنی و مالی"
      : "Browse and track all technical and commercial quotations",
  };
}

export default async function EspQuotationPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <EspQuotationView />;
}
