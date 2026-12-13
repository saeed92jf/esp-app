"use client";

import { useTranslations, useLocale } from "next-intl";
import { ArrowRight, ArrowLeft, House as Home } from "@phosphor-icons/react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { AuthRobotMascot } from "@core/auth-core";

export function NotFoundPage() {
  const t = useTranslations("NotFound");
  const locale = useLocale();
  const isFa = locale === "fa";
  const HomeArrow = isFa ? ArrowLeft : ArrowRight;

  return (
    <div className="flex-1 flex flex-col items-center justify-center w-full px-4 sm:px-8 py-8 overflow-hidden bg-background min-h-full">
      <div className="w-full max-w-4xl flex flex-col md:flex-row items-center justify-center gap-8 md:gap-14">
        {/* Front-Facing Thinking Robot with Floating "404" Above Head */}
        <div className="flex items-center justify-center shrink-0">
          <AuthRobotMascot variant="notFound" isFa={isFa} />
        </div>

        {/* Clean Status & Navigation Action */}
        <div className="flex flex-col justify-center items-center md:items-start text-center md:text-start max-w-md z-10">
          <h1 className="text-5xl sm:text-6xl font-black tracking-tight text-foreground mb-3 tabular-nums">
            404
          </h1>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2.5">
            {t("title")}
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base mb-7 leading-relaxed">
            {t("description")}
          </p>
          <Button asChild size="lg" className="rounded-full px-8 font-semibold shadow-md shadow-primary/20">
            <Link href="/" className="inline-flex items-center gap-2">
              <Home className="size-4" />
              <span>{t("backHome")}</span>
              <HomeArrow className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
