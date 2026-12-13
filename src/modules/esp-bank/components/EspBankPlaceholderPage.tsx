"use client";

import { useTranslations } from "next-intl";
import { ESP_BANK_NODE_BY_ROUTE } from "@/config/esp-bank-navigation";
import { EspBankBreadcrumbs } from "./EspBankBreadcrumbs";

interface EspBankPlaceholderPageProps {
  route: string;
}

export function EspBankPlaceholderPage({ route }: EspBankPlaceholderPageProps) {
  const t = useTranslations("EspBank");
  const node = ESP_BANK_NODE_BY_ROUTE[route];
  const title = node ? t(`nodes.${node.titleKey}`) : route;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 animate-in fade-in duration-150">
      <EspBankBreadcrumbs route={route} />
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
      </div>
      <div className="mt-6 rounded-xl border border-dashed border-border bg-card/40 p-8 text-center text-sm text-muted-foreground">
        {t("emptyState")}
      </div>
    </main>
  );
}
