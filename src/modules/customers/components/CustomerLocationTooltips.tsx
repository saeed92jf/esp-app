"use client";

import React from "react";
import { Buildings, Factory, Phone, MapPin } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { Customer } from "../types/customers.types";

interface CustomerLocationTooltipsProps {
  customer: Customer;
  isRtl: boolean;
}

const TOOLTIP_CLASS =
  "rounded-xl bg-popover/95 text-popover-foreground border border-border/70 shadow-xl backdrop-blur-md px-3 py-2.5 max-w-[280px] text-xs leading-relaxed select-text animate-in fade-in-0 zoom-in-95 data-[side=top]:slide-in-from-bottom-1.5 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 duration-150 ease-out";

export function CustomerLocationTooltips({ customer, isRtl }: CustomerLocationTooltipsProps) {
  const officeAddr = (
    isRtl
      ? customer.office_address_fa || customer.office_address_en
      : customer.office_address_en || customer.office_address_fa
  )?.trim();
  const officePhone = (customer.tel_code1 || "").trim();
  const postalCode = (customer.postal_code || "").trim();
  const hasOffice = Boolean(officeAddr || officePhone || postalCode);

  const plantAddr = (
    isRtl
      ? customer.plant_address_fa || customer.plant_address_en
      : customer.plant_address_en || customer.plant_address_fa
  )?.trim();
  const plantPhone = (customer.tel_code2 || "").trim();
  const hasPlant = Boolean(plantAddr || plantPhone);

  if (!hasOffice && !hasPlant) return null;

  return (
    <TooltipProvider delayDuration={60} skipDelayDuration={0}>
      <div className="inline-flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
        {hasOffice && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="size-7 rounded-lg text-muted-foreground hover:text-sky-600 hover:bg-sky-500/10 dark:hover:text-sky-400 cursor-pointer"
                aria-label={isRtl ? "اطلاعات دفتر" : "Office Info"}
              >
                <Buildings className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={8} className={TOOLTIP_CLASS} dir={isRtl ? "rtl" : "ltr"}>
              <div className="space-y-1.5 text-start">
                <div className="flex items-center gap-1.5 font-semibold text-sky-600 dark:text-sky-400 text-[11px]">
                  <Buildings className="size-3.5 shrink-0" />
                  <span>{isRtl ? "دفتر مرکزی" : "Head Office"}</span>
                </div>
                {officeAddr && (
                  <p className="text-[11px] text-foreground/90 flex items-start gap-1.5">
                    <MapPin className="size-3 text-muted-foreground shrink-0 mt-0.5" />
                    <span>{officeAddr}</span>
                  </p>
                )}
                {(officePhone || postalCode) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground pt-0.5 border-t border-border/50">
                    {officePhone && (
                      <span className="inline-flex items-center gap-1 tabular-nums" dir="ltr">
                        <Phone className="size-3 text-emerald-500" />
                        {officePhone}
                      </span>
                    )}
                    {postalCode && (
                      <span className="tabular-nums" dir="ltr">
                        {isRtl ? `کد پستی: ${postalCode}` : `Postal: ${postalCode}`}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </TooltipContent>
          </Tooltip>
        )}

        {hasPlant && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="size-7 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 dark:hover:text-amber-400 cursor-pointer"
                aria-label={isRtl ? "اطلاعات کارخانه" : "Factory Info"}
              >
                <Factory className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={8} className={TOOLTIP_CLASS} dir={isRtl ? "rtl" : "ltr"}>
              <div className="space-y-1.5 text-start">
                <div className="flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400 text-[11px]">
                  <Factory className="size-3.5 shrink-0" />
                  <span>{isRtl ? "کارخانه / مجتمع" : "Factory / Plant"}</span>
                </div>
                {plantAddr && (
                  <p className="text-[11px] text-foreground/90 flex items-start gap-1.5">
                    <MapPin className="size-3 text-muted-foreground shrink-0 mt-0.5" />
                    <span>{plantAddr}</span>
                  </p>
                )}
                {plantPhone && (
                  <div className="flex items-center gap-1 text-[10.5px] text-muted-foreground pt-0.5 border-t border-border/50 tabular-nums" dir="ltr">
                    <Phone className="size-3 text-emerald-500" />
                    <span>{plantPhone}</span>
                  </div>
                )}
              </div>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  );
}
