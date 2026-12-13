import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { EspBankCustomerContainer } from "@/modules/esp-bank/components/EspBankCustomerContainer";
import { buildEspBankMetadata } from "@/modules/esp-bank/lib/metadata";

type Props = {
  params: Promise<{ locale: string }>;
};

const ROUTE = "/esp-bank/customer/manufacturer";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return buildEspBankMetadata(locale, ROUTE);
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <EspBankCustomerContainer route={ROUTE} />;
}