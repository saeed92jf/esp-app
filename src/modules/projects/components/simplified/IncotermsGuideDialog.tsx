"use client";

import React, { useMemo, useState } from "react";
import {
  Anchor,
  CheckCircle,
  Info,
  Package,
  ShieldCheck,
  Table as TableIcon,
  Truck,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  INCOTERMS_2020_KEY_NOTES,
  INCOTERMS_2020_RULES,
  INCOTERM_JOURNEY_STEPS,
  INCOTERM_OBLIGATION_ROWS,
  OBLIGATION_CODE_LEGEND,
  type IncotermRule,
  type ResponsibilityParty,
} from "../../data/incoterms-2020";

function normalizeCodeFromValue(val: string): string {
  const s = String(val || "").trim().toUpperCase();
  if (s === "EX-WORK" || s === "EX-WORKS" || s === "EXW") return "EXW";
  if (s === "DAT") return "DPU";
  const match = INCOTERMS_2020_RULES.find(
    (r) => r.code === s || r.comboValue.toUpperCase() === s
  );
  return match?.code || "EXW";
}

function partyBadge(party: ResponsibilityParty, isRtl: boolean, compact = false) {
  if (party === "seller" || party === "seller_c" || party === "seller_a") {
    const suffix = party === "seller_c" ? " (C)*" : party === "seller_a" ? " (A)**" : "";
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-md border font-semibold whitespace-nowrap",
          "bg-amber-500/15 text-amber-800 border-amber-500/35 dark:text-amber-300",
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
        )}
      >
        {isRtl ? `فروشنده${suffix}` : `Seller${suffix}`}
      </span>
    );
  }
  if (party === "buyer") {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-md border font-semibold whitespace-nowrap",
          "bg-sky-500/15 text-sky-800 border-sky-500/35 dark:text-sky-300",
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
        )}
      >
        {isRtl ? "خریدار" : "Buyer"}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-md border font-semibold whitespace-nowrap",
        "bg-muted text-muted-foreground border-border/70",
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
      )}
    >
      {isRtl ? "توافقی" : "Negotiable"}
    </span>
  );
}

export function IncotermsGuideDialog({
  open,
  onOpenChange,
  value,
  onSelect,
  isRtl,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  onSelect: (comboValue: string) => void;
  isRtl: boolean;
}) {
  const [activeCode, setActiveCode] = useState<string>(() => normalizeCodeFromValue(value));
  const [tab, setTab] = useState<string>("explorer");

  React.useEffect(() => {
    if (open) {
      setActiveCode(normalizeCodeFromValue(value));
    }
  }, [open, value]);

  const activeRule: IncotermRule = useMemo(
    () => INCOTERMS_2020_RULES.find((r) => r.code === activeCode) || INCOTERMS_2020_RULES[0],
    [activeCode]
  );

  const selectedCode = normalizeCodeFromValue(value);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={isRtl ? "rtl" : "ltr"}
        className="w-[96vw] max-w-5xl sm:max-w-5xl p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden"
      >
        <DialogHeader className="m-0 p-5 pb-3.5 border-b border-border/50 bg-gradient-to-b from-muted/40 to-muted/10">
          <div className="flex flex-wrap items-center justify-between gap-3 pe-8">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-10 rounded-2xl bg-primary/10 text-primary border border-primary/25 flex items-center justify-center shrink-0">
                <Anchor className="size-5" weight="duotone" />
              </div>
              <div className="min-w-0 text-start">
                <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                  {isRtl ? "راهنمای تعاملی اینکوترمز ۲۰۲۰ (Incoterms® 2020)" : "Incoterms® 2020 Interactive Guide"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {isRtl
                    ? "مقایسه تعهدات، هزینه‌ها و نقطه انتقال ریسک فروشنده و خریدار — بر اساس مرجع IncoDocs و چارت یورو اسلات پارس"
                    : "Visual cost, risk, and obligation reference based on IncoDocs & Euroslot Pars Global Trade Guide"}
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-amber-500" />
                <span className="text-muted-foreground">{isRtl ? "تعهد فروشنده" : "Seller"}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-sky-500" />
                <span className="text-muted-foreground">{isRtl ? "تعهد خریدار" : "Buyer"}</span>
              </span>
            </div>
          </div>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab} className="w-full min-w-0 gap-0">
          <div className="px-5 pt-2 bg-muted/10">
            <TabsList>
              <TabsTrigger value="explorer">
                <Package />
                <span>{isRtl ? "نمای تعاملی" : "Visual Explorer"}</span>
              </TabsTrigger>
              <TabsTrigger value="matrix">
                <TableIcon />
                <span>{isRtl ? "ماتریس مقایسه (۱۱ قاعده)" : "Comparison Matrix"}</span>
              </TabsTrigger>
              <TabsTrigger value="notes">
                <Info />
                <span>{isRtl ? "نکات کلیدی ۲۰۲۰" : "2020 Key Notes"}</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-5 max-h-[70vh] overflow-y-auto custom-scrollbar space-y-4">
            {/* TAB 1: VISUAL EXPLORER */}
            <TabsContent value="explorer" className="mt-0 space-y-4 animate-in fade-in duration-150">
              {/* 11 Rule Selector Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {INCOTERMS_2020_RULES.map((rule) => {
                  const isActive = rule.code === activeRule.code;
                  const isCurrentlyPicked = rule.code === selectedCode;
                  return (
                    <button
                      key={rule.code}
                      type="button"
                      onClick={() => setActiveCode(rule.code)}
                      className={cn(
                        "h-8 px-3 rounded-xl border text-xs font-mono font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer",
                        isActive
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : "bg-background border-border/70 text-foreground hover:bg-muted/60"
                      )}
                    >
                      <span>{rule.code}</span>
                      {isCurrentlyPicked && (
                        <CheckCircle
                          className={cn("size-3.5", isActive ? "text-white" : "text-emerald-600")}
                          weight="fill"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Rule Hero Card */}
              <div className="rounded-2xl border border-border/70 bg-muted/15 p-4 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0 text-start">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="font-mono text-sm px-2.5 py-0.5 h-7">{activeRule.code}</Badge>
                      <Badge variant="outline" className="text-[11px]">
                        {isRtl ? `گروه ${activeRule.group}` : `Group ${activeRule.group}`}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px]",
                          activeRule.freight === "collect"
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                            : "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                        )}
                      >
                        {activeRule.freight === "collect"
                          ? isRtl
                            ? "پس‌کرایه (Freight Collect)"
                            : "Freight Collect"
                          : isRtl
                          ? "پیش‌پرداخت (Freight Prepaid)"
                          : "Freight Prepaid"}
                      </Badge>
                      <Badge variant="secondary" className="text-[11px] gap-1">
                        {activeRule.mode === "sea" ? <Anchor className="size-3" /> : <Truck className="size-3" />}
                        <span>
                          {activeRule.mode === "sea"
                            ? isRtl
                              ? "فقط دریایی و آبراه‌های داخلی"
                              : "Sea & Inland Waterway"
                            : isRtl
                            ? "همه روش‌های حمل"
                            : "Any Mode of Transport"}
                        </span>
                      </Badge>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-foreground">
                      {isRtl ? (
                        <>
                          {activeRule.nameFa} <span className="text-xs font-normal text-muted-foreground">(<bdi dir="ltr">{activeRule.nameEn}</bdi>)</span>
                        </>
                      ) : (
                        activeRule.nameEn
                      )}
                    </h3>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      onSelect(activeRule.comboValue);
                      onOpenChange(false);
                    }}
                    className="h-9 px-4 rounded-xl text-xs font-semibold gap-1.5 shrink-0 cursor-pointer"
                  >
                    <CheckCircle className="size-4" />
                    <span>
                      {isRtl
                        ? `انتخاب ${activeRule.code}`
                        : `Select ${activeRule.code}`}
                    </span>
                  </Button>
                </div>

                {/* Visual Journey Bar (Euroslot Pars Style: Seller vs Buyer Cost & Risk) */}
                <div className="space-y-2 rounded-xl border border-border/60 bg-background p-3.5" dir="ltr">
                  <div className="grid grid-cols-8 gap-1 text-[10px] font-semibold text-muted-foreground text-center">
                    {INCOTERM_JOURNEY_STEPS.map((st) => (
                      <span key={st.key} className="truncate">
                        {isRtl ? st.labelFa : st.labelEn}
                      </span>
                    ))}
                  </div>

                  {/* Cost Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-semibold">
                      <span className="text-amber-700 dark:text-amber-400">
                        {isRtl ? "هزینه‌ها (Cost): فروشنده" : "Seller's Cost"}
                      </span>
                      <span className="text-sky-700 dark:text-sky-400">
                        {isRtl ? "خریدار" : "Buyer's Cost"}
                      </span>
                    </div>
                    <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-sky-500/80 border border-border/40">
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${activeRule.sellerCostPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Risk Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-semibold">
                      <span className="text-amber-700 dark:text-amber-400">
                        {isRtl ? "ریسک (Risk): فروشنده" : "Seller's Risk"}
                      </span>
                      <span className="text-rose-600 dark:text-rose-400">
                        {isRtl ? "نقطه انتقال ریسک:" : "Transfer:"}{" "}
                        {isRtl ? activeRule.transferOfRiskFa : activeRule.transferOfRiskEn}
                      </span>
                    </div>
                    <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-sky-500/80 border border-border/40 relative">
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${activeRule.sellerRiskPct}%` }}
                      />
                      <span
                        className="absolute top-0 bottom-0 w-1 bg-rose-600 shadow-sm transition-all duration-300"
                        style={{ left: `calc(${activeRule.sellerRiskPct}% - 2px)` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Summary & Note */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="md:col-span-2 rounded-xl border border-border/60 bg-background p-3 space-y-1.5 text-start">
                    <p className="leading-relaxed text-foreground">
                      {isRtl ? activeRule.summaryFa : activeRule.summaryEn}
                    </p>
                    {(activeRule.noteFa || activeRule.noteEn) && (
                      <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5">
                        {isRtl ? activeRule.noteFa : activeRule.noteEn}
                      </p>
                    )}
                  </div>
                  <div className="rounded-xl border border-border/60 bg-background p-3 space-y-2 text-start">
                    <div>
                      <span className="text-[10.5px] text-muted-foreground block">
                        {isRtl ? "مثال استاندارد درج در قرارداد:" : "Contract Example:"}
                      </span>
                      <code dir="ltr" className="text-[11px] font-mono font-semibold text-primary block mt-0.5 break-words">
                        {activeRule.exampleEn}
                      </code>
                    </div>
                    {activeRule.codes.length > 0 && (
                      <div className="pt-1.5 border-t border-border/50 space-y-1">
                        <span className="text-[10.5px] text-muted-foreground block">
                          {isRtl ? "کدهای تعهد فروشنده:" : "Seller Obligation Codes:"}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {activeRule.codes.map((c) => {
                            const meta = OBLIGATION_CODE_LEGEND.find((l) => l.code === c);
                            return (
                              <Badge
                                key={c}
                                variant="secondary"
                                className="text-[10px] font-mono"
                                title={meta ? (isRtl ? meta.fa : meta.en) : c}
                              >
                                {c} — {meta ? (isRtl ? meta.fa : meta.en) : c}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 12 Obligations & Charges Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {INCOTERM_OBLIGATION_ROWS.map((row) => {
                  const party = activeRule.obligations[row.key] || "buyer";
                  return (
                    <div
                      key={row.key}
                      className="rounded-xl border border-border/60 bg-background px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-foreground/90 font-medium text-start leading-snug">
                        {isRtl ? row.labelFa : row.labelEn}
                      </span>
                      {partyBadge(party, isRtl)}
                    </div>
                  );
                })}
              </div>
            </TabsContent>

            {/* TAB 2: FULL 11×12 COMPARISON MATRIX */}
            <TabsContent value="matrix" className="mt-0 animate-in fade-in duration-150">
              <div className="rounded-2xl border border-border/60 bg-background overflow-x-auto">
                <table className="w-full text-[11px] border-collapse" dir="ltr">
                  <thead>
                    <tr className="bg-muted/50 border-b border-border/60">
                      <th className="py-2 px-2.5 text-left font-bold text-foreground sticky left-0 bg-muted/95 z-10 min-w-[175px]">
                        Obligations & Charges
                      </th>
                      {INCOTERMS_2020_RULES.map((rule) => (
                        <th
                          key={rule.code}
                          onClick={() => {
                            setActiveCode(rule.code);
                            setTab("explorer");
                          }}
                          className={cn(
                            "py-2 px-1.5 text-center font-mono font-bold cursor-pointer hover:bg-primary/15 transition-colors whitespace-nowrap",
                            rule.code === selectedCode && "bg-primary/15 text-primary"
                          )}
                          title={`Click to inspect ${rule.code}`}
                        >
                          {rule.code}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    <tr className="bg-rose-500/[0.06]">
                      <td className="py-1.5 px-2.5 font-semibold text-rose-700 dark:text-rose-300 sticky left-0 bg-background z-10">
                        Freight Term
                      </td>
                      {INCOTERMS_2020_RULES.map((r) => (
                        <td key={r.code} className="py-1.5 px-1 text-center text-[10px] font-medium text-muted-foreground">
                          {r.freight === "collect" ? "Collect" : "Prepaid"}
                        </td>
                      ))}
                    </tr>
                    {INCOTERM_OBLIGATION_ROWS.map((row) => (
                      <tr key={row.key} className="hover:bg-muted/20">
                        <td className="py-1.5 px-2.5 font-medium text-foreground sticky left-0 bg-background z-10">
                          {isRtl ? row.labelFa : row.labelEn}
                        </td>
                        {INCOTERMS_2020_RULES.map((rule) => (
                          <td key={rule.code} className="py-1.5 px-1 text-center">
                            {partyBadge(rule.obligations[row.key] || "buyer", false, true)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10.5px] text-muted-foreground mt-2 text-start">
                {isRtl
                  ? "* در CIF حداقل پوشش بیمه Clause (C) و ** در CIP پوشش بیمه کامل Clause (A) بر عهده فروشنده است. روی نام هر قاعده کلیک کنید تا جزئیاتش باز شود."
                  : "*CIF requires Institute Cargo Clause (C). **CIP requires Clause (A) All-Risk cover. Click any column header to inspect that rule."}
              </p>
            </TabsContent>

            {/* TAB 3: KEY NOTES FROM PDF */}
            <TabsContent value="notes" className="mt-0 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {INCOTERMS_2020_KEY_NOTES.map((note) => (
                  <div
                    key={note.titleEn}
                    className="rounded-2xl border border-border/60 bg-background p-4 space-y-1.5 text-start"
                  >
                    <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
                      <ShieldCheck className="size-4 text-primary shrink-0" />
                      <span>{isRtl ? note.titleFa : note.titleEn}</span>
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {isRtl ? note.descFa : note.descEn}
                    </p>
                  </div>
                ))}
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
