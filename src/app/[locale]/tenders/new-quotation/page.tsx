import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { NewQuotationView } from "@/modules/tenders/components/NewQuotationView";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa
      ? "کوتیشن جدید | Euroslot Pars CORE"
      : "New Quotation | Euroslot Pars CORE",
    description: isFa
      ? "ایجاد درخواست کوتیشن جدید از ایمیل‌های مارکتینگ یا ثبت دستی مدارک"
      : "Create a new quotation from marketing inbox emails or manual document upload",
  };
}

export default async function NewQuotationPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <NewQuotationView />;
}
