import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa
      ? "مخاطبین شرکت‌ها | دفترچه تلفن | Euroslot Pars CORE"
      : "Company Contacts | Directory | Euroslot Pars CORE",
    description: isFa
      ? "لیست کامل مخاطبین شرکت‌ها و مشتریان در دفترچه تلفن"
      : "Complete directory of company and customer contacts",
  };
}

export default async function DirectoryContactsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return null;
}
