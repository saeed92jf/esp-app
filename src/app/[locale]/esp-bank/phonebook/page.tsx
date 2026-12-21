import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { CustomersPageContainer } from "@/modules/customers/components/CustomersPageContainer";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa ? "دفترچه تلفن | یورو اسلات پارس" : "ESP Phonebook | Euroslot Pars",
    description: isFa
      ? "دفترچه تلفن شرکت‌ها و مخاطبین سازمانی با پیش‌نمایش"
      : "Corporate phonebook and contacts directory with preview",
  };
}

export default async function EspBankPhonebookPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CustomersPageContainer initialTab="phonebook" />;
}
