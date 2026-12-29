import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { EspBankPlaceholderPage } from "@/modules/esp-bank/components/EspBankPlaceholderPage";
import { buildEspBankMetadata } from "@/modules/esp-bank/lib/metadata";

type Props = {
  params: Promise<{ locale: string }>;
};

const ROUTE = "/esp-bank/equipment/factory-tools/packing-press-dies";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return buildEspBankMetadata(locale, "/esp-bank/equipment/factory-tools");
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <EspBankPlaceholderPage route={ROUTE} />;
}
