import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { EspBankDiagram } from "@/modules/esp-bank/components/EspBankDiagram";
import { buildEspBankMetadata } from "@/modules/esp-bank/lib/metadata";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return buildEspBankMetadata(locale, "/esp-bank");
}

export default async function EspBankPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <EspBankDiagram />;
}
