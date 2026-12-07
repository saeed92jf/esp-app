import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isFa = locale === "fa";
  return {
    title: isFa ? "پروفایل پرسنلی | Euroslot Pars CORE" : "Personnel Profile | Euroslot Pars CORE",
    description: isFa
      ? "پروفایل کاربری، اطلاعات پرسنلی و تنظیمات حساب"
      : "User profile, personnel records and account settings",
  };
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return null;
}

