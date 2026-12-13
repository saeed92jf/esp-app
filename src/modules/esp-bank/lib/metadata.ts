import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ESP_BANK_NODE_BY_ROUTE } from "@/config/esp-bank-navigation";

export async function buildEspBankMetadata(
  locale: string,
  route: string
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "EspBank" });
  const node = ESP_BANK_NODE_BY_ROUTE[route];
  const nodeTitle = node ? t(`nodes.${node.titleKey}`) : t("nodes.root");
  const rootTitle = t("nodes.root");

  return {
    title: route === "/esp-bank" ? rootTitle : `${nodeTitle} | ${rootTitle}`,
  };
}
