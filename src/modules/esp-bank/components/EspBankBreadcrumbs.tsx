"use client";

import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { getEspBankBreadcrumbs } from "@/config/esp-bank-navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

interface EspBankBreadcrumbsProps {
  route?: string;
  appendLabel?: string;
}

export function EspBankBreadcrumbs({ route, appendLabel }: EspBankBreadcrumbsProps) {
  const pathname = usePathname();
  const t = useTranslations("EspBank.nodes");
  const chain = getEspBankBreadcrumbs(route ?? pathname);

  if (chain.length === 0) return null;

  return (
    <Breadcrumb className="mb-4">
      <BreadcrumbList>
        {chain.map((node, idx) => {
          const isLast = !appendLabel && idx === chain.length - 1;
          const label = t(node.titleKey);
          return (
            <Fragment key={node.id}>
              <BreadcrumbItem>
                {isLast || !node.route ? (
                  <BreadcrumbPage>{label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={node.route}>{label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator />}
            </Fragment>
          );
        })}
        {appendLabel && (
          <BreadcrumbItem>
            <BreadcrumbPage>{appendLabel}</BreadcrumbPage>
          </BreadcrumbItem>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
