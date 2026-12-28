"use client";

import React from "react";
import { Gear as Settings } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminEmailAccountsCard } from "@/modules/admin/components/sections/AdminEmailAccountsCard";
import { AdminAiSettingsCard } from "@/modules/admin/components/sections/AdminAiSettingsCard";
import { AdminStoragePathsCard } from "@/modules/admin/components/sections/AdminStoragePathsCard";
import { AdminTelegramBotCard } from "@/modules/admin/components/sections/AdminTelegramBotCard";

export function AdminSettingsSection() {
  const t = useTranslations("Admin");

  return (
    <div className="max-w-3xl mx-auto w-full space-y-5 animate-in fade-in duration-150">
      {/* Section Header Card */}
      <Card className="border-border/60 shadow-xs rounded-2xl bg-card">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
                <Settings className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg sm:text-xl font-bold text-foreground">
                  {t("tabSettingsTitle")}
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  {t("tabSettingsDesc")}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Email Accounts & Mail Servers Card */}
      <AdminEmailAccountsCard />

      {/* AI Settings (Google Gemini) Card */}
      <AdminAiSettingsCard />

      {/* Module Storage Paths Card */}
      <AdminStoragePathsCard />

      {/* Telegram Channel Bot (Docker Forwarder & AI) Card */}
      <AdminTelegramBotCard />
    </div>
  );
}
