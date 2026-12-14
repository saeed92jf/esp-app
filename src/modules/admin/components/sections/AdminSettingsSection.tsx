"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, SpinnerGap as Loader2, Palette, ArrowCounterClockwise as RotateCcw, Gear as Settings } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { motion } from "motion/react";
import { Palette as PalettePh } from "@phosphor-icons/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PRIMARY_COLORS, DEFAULT_PRIMARY_COLOR, type PrimaryColorId } from "@/config/settings";
import { usePrimaryColor } from "@/hooks/use-primary-color";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { AdminEmailAccountsCard } from "@/modules/admin/components/sections/AdminEmailAccountsCard";
import { AdminAiSettingsCard } from "@/modules/admin/components/sections/AdminAiSettingsCard";
import { AdminStoragePathsCard } from "@/modules/admin/components/sections/AdminStoragePathsCard";

export function AdminSettingsSection() {
  const t = useTranslations("Admin");
  const tColors = useTranslations("Settings.colors");
  const locale = useLocale();
  const isRtl = locale === "fa";

  const { colorId } = usePrimaryColor();
  const { user, updatePrimaryColor } = useAuth();

  const resolvedInitial: PrimaryColorId =
    user?.primaryColor && PRIMARY_COLORS.some((c) => c.id === user.primaryColor)
      ? (user.primaryColor as PrimaryColorId)
      : colorId;

  const [draftColor, setDraftColor] = useState<PrimaryColorId>(resolvedInitial);
  const [savedColor, setSavedColor] = useState<PrimaryColorId>(resolvedInitial);
  const [isSaving, setIsSaving] = useState(false);
  const lastExternalColorRef = useRef<PrimaryColorId>(resolvedInitial);

  useEffect(() => {
    const resolved =
      user?.primaryColor && PRIMARY_COLORS.some((c) => c.id === user.primaryColor)
        ? (user.primaryColor as PrimaryColorId)
        : colorId;
    if (resolved !== lastExternalColorRef.current) {
      const wasPristine = draftColor === lastExternalColorRef.current;
      lastExternalColorRef.current = resolved;
      setSavedColor(resolved);
      if (wasPristine) {
        setDraftColor(resolved);
      }
    }
  }, [user?.primaryColor, colorId, draftColor]);

  const activePreset = PRIMARY_COLORS.find((c) => c.id === draftColor) || PRIMARY_COLORS[0];
  const savedPreset = PRIMARY_COLORS.find((c) => c.id === savedColor) || PRIMARY_COLORS[0];
  const hasUnsavedChanges = draftColor !== savedColor;

  const handleSaveColor = async () => {
    setIsSaving(true);
    try {
      await updatePrimaryColor(draftColor);
      lastExternalColorRef.current = draftColor;
      setSavedColor(draftColor);
      toast.success(
        isRtl
          ? "رنگ سازمانی و تم اصلی با موفقیت در دیتابیس ذخیره و روی کل سایت اعمال شد."
          : "Primary system color has been saved and applied across the site."
      );
    } catch {
      toast.error(
        isRtl ? "خطا در ذخیره‌سازی رنگ سازمانی در دیتابیس" : "Failed to persist primary theme color"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setDraftColor(savedColor);
  };

  const handleResetDefault = async () => {
    setIsSaving(true);
    try {
      await updatePrimaryColor(DEFAULT_PRIMARY_COLOR);
      lastExternalColorRef.current = DEFAULT_PRIMARY_COLOR;
      setDraftColor(DEFAULT_PRIMARY_COLOR);
      setSavedColor(DEFAULT_PRIMARY_COLOR);
      toast.success(
        isRtl ? "رنگ اصلی به حالت پیش‌فرض بازگردانی و ذخیره شد." : "Restored default primary theme color."
      );
    } catch {
      toast.error(
        isRtl ? "خطا در بازگردانی رنگ پیش‌فرض در دیتابیس" : "Failed to reset primary theme color"
      );
    } finally {
      setIsSaving(false);
    }
  };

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
            <Badge variant="outline" className="text-xs font-semibold gap-1.5 px-3 py-1 rounded-full">
              <Palette className="size-3.5 text-primary" />
              <span>{isRtl ? "پیکربندی ظاهر و برندینگ" : "Theme & Appearance"}</span>
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Primary Brand Color Selection Card */}
      <Card className="border-border/60 shadow-xs rounded-2xl bg-card">
        <CardHeader className="border-b border-border/40 pb-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <CardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                <PalettePh weight="duotone" className="size-5 text-primary" />
                <span>{isRtl ? "انتخاب رنگ سازمانی و پوسته سامانه" : "Primary Theme Color"}</span>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-1">
                {isRtl
                  ? "رنگ تأکیدی اصلی رابط کاربری و اجزای برندینگ سامانه را از این بخش مدیریت و ذخیره کنید."
                  : "Manage and persist the primary accent color across interface controls and highlights."}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 text-xs bg-muted/40 px-3 py-1.5 rounded-xl border border-border/50">
              <span
                className="size-3.5 rounded-full border border-black/10 dark:border-white/20 shrink-0"
                style={{ backgroundColor: savedPreset.hex }}
              />
              <span className="font-semibold text-foreground">{tColors(savedPreset.labelKey)}</span>
              <span className="font-mono text-[11px] text-muted-foreground uppercase" dir="ltr">
                {savedPreset.hex}
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <div className="grid grid-cols-1 md:grid-cols-[230px_1fr] gap-5 items-stretch">
            {/* Live Theme Preview Box */}
            <div
              className="flex flex-col items-center justify-center text-center p-5 rounded-3xl bg-muted/20 border transition-colors duration-200"
              style={{
                borderColor: hasUnsavedChanges ? `${activePreset.hex}70` : undefined,
              }}
            >
              {hasUnsavedChanges && (
                <Badge
                  variant="outline"
                  className="text-[10px] font-semibold mb-3 px-2 py-0.5"
                  style={{
                    borderColor: `${activePreset.hex}45`,
                    color: activePreset.hex,
                    backgroundColor: `${activePreset.hex}12`,
                  }}
                >
                  {isRtl ? "پیش‌نمایش ذخیره نشده" : "Unsaved Preview"}
                </Badge>
              )}
              <div
                style={{ backgroundColor: activePreset.hex }}
                className="size-16 rounded-2xl flex items-center justify-center text-white shadow-lg transition-colors duration-300 select-none shrink-0 mb-3.5"
              >
                <PalettePh weight="duotone" className="size-9 text-white drop-shadow-md" />
              </div>

              <h4 className="text-sm font-bold text-foreground">
                {isRtl ? "پیش‌نمایش رنگ انتخابی" : "Live Color Preview"}
              </h4>

              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs font-bold text-foreground">{tColors(activePreset.labelKey)}</span>
                <span
                  className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border/50 uppercase"
                  dir="ltr"
                >
                  {activePreset.hex}
                </span>
              </div>

              <div className="w-full mt-4 pt-3.5 border-t border-border/40 flex flex-col items-center gap-2.5">
                <Button
                  type="button"
                  size="sm"
                  className="w-full h-8.5 rounded-xl text-xs font-semibold shadow-xs pointer-events-none transition-colors duration-200"
                  style={{
                    backgroundColor: activePreset.hex,
                    color: "#ffffff",
                  }}
                >
                  <Check className="size-3.5 me-1" />
                  <span>{isRtl ? "دکمه نمونه" : "Sample Button"}</span>
                </Button>
                <Badge
                  variant="outline"
                  className="text-[10px] font-medium transition-colors duration-200"
                  style={{
                    borderColor: `${activePreset.hex}40`,
                    color: activePreset.hex,
                    backgroundColor: `${activePreset.hex}15`,
                  }}
                >
                  {isRtl ? "برچسب وضعیت فعال" : "Active Status Badge"}
                </Badge>
              </div>
            </div>

            {/* Interactive Sliding Color Picker */}
            <div className="flex flex-col justify-between h-full space-y-5">
              <div className="space-y-3">
                <div className="flex w-full h-24 rounded-2xl overflow-hidden bg-muted/20 border border-border/60 shadow-inner">
                  {PRIMARY_COLORS.map((preset) => {
                    const active = draftColor === preset.id;
                    return (
                      <motion.button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setDraftColor(preset.id);
                        }}
                        initial="initial"
                        animate="animate"
                        whileHover="hover"
                        variants={{
                          initial: { flex: 1 },
                          animate: { flex: 1 },
                          hover: { flex: 4 },
                        }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        style={{ backgroundColor: preset.hex }}
                        className="relative h-full flex flex-col items-center justify-center overflow-hidden shrink-0 cursor-pointer transition-colors"
                      >
                        {active && (
                          <div className="absolute top-2 end-2 size-5 rounded-full bg-white/95 flex items-center justify-center shadow-sm">
                            <Check className="size-3 text-slate-900" />
                          </div>
                        )}
                        <motion.div
                          variants={{
                            initial: { opacity: 0 },
                            animate: { opacity: 0 },
                            hover: { opacity: 1, transition: { delay: 0.1, duration: 0.2 } },
                          }}
                          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pt-1"
                        >
                          <span className="text-sm font-bold text-white drop-shadow-md whitespace-nowrap">
                            {tColors(preset.labelKey)}
                          </span>
                          <span className="text-xs font-semibold text-white/95 drop-shadow-md whitespace-nowrap uppercase tracking-wider mt-0.5">
                            {preset.hex}
                          </span>
                        </motion.div>
                      </motion.button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {isRtl
                    ? "رنگ دلخواه را برای پیش‌نمایش انتخاب کنید؛ پس از کلیک روی «ذخیره رنگ سازمانی» در کل سامانه اعمال و ذخیره می‌شود."
                    : "Select a color to preview; it applies site-wide only after saving."}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-border/40">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isSaving}
                  onClick={handleResetDefault}
                  className="rounded-xl text-xs text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  <span>{isRtl ? "بازگشت به پیش‌فرض" : "Reset Default"}</span>
                </Button>

                <div className="flex items-center gap-2">
                  {draftColor !== savedColor && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSaving}
                      onClick={handleReset}
                      className="rounded-xl px-4 text-xs cursor-pointer"
                    >
                      {isRtl ? "انصراف" : "Cancel"}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    disabled={isSaving}
                    onClick={handleSaveColor}
                    className="rounded-xl px-6 text-xs font-bold gap-1.5 cursor-pointer shadow-xs"
                  >
                    {isSaving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                    <span>{isRtl ? "ذخیره رنگ سازمانی" : "Save Primary Color"}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Email Accounts & Mail Servers Card */}
      <AdminEmailAccountsCard />

      {/* AI Settings (Google Gemini) Card */}
      <AdminAiSettingsCard />

      {/* Module Storage Paths Card */}
      <AdminStoragePathsCard />
    </div>
  );
}
