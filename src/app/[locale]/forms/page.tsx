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
      ? "فرم‌های سازمانی | یورواسلات پارس"
      : "ESP Forms | Organizational Forms & Documents | Euroslot Pars",
    description: isFa
      ? "سامانه یکپارچه فرم‌های سازمانی، درخواست‌ها، گردش تأیید، تولید PDF و بایگانی اسناد ایزو ۹۰۰۱"
      : "ESP Forms: Enterprise organizational forms, ISO 9001:2015 library, visual designer, approvals, and PDF generation",
  };
}

export default async function FormsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return null;
}
