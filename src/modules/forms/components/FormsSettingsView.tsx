"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Buildings as Building2, CheckCircle as CheckCircle2, Hash, SpinnerGap as Loader2, PencilSimple as Pencil, Plus, ArrowsClockwise as RefreshCw, FloppyDisk as Save, Sparkle as Sparkles, Star, Trash as Trash2, X } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type { NumberingRuleDef } from "../types/forms.types";

const TOKEN_SUGGESTIONS = [
  "{PREFIX}",
  "{DEPT}",
  "{CAT}",
  "{FORM}",
  "{JYYYY}",
  "{JYY}",
  "{JMM}",
  "{YYYY}",
  "{YY}",
  "{MM}",
  "{DD}",
  "{SEQ:06d}",
];

const PATTERN_PRESETS = [
  { labelEn: "Standard Dept + Jalali", labelFa: "واحد + سال شمسی", pattern: "ESP-{DEPT}-{JYYYY}-{SEQ:06d}" },
  { labelEn: "Form Code + Jalali", labelFa: "کد فرم + سال/ماه شمسی", pattern: "ESP-{FORM}-{JYYYY}{JMM}-{SEQ:05d}" },
  { labelEn: "Standard ISO Gregorian", labelFa: "استاندارد ایزو (میلادی)", pattern: "ESP-{DEPT}-{YYYY}-{SEQ:06d}" },
];

function formatLivePreview(
  pattern: string,
  prefix: string,
  padding: number,
  seqNum: number
): string {
  const now = new Date();
  const gy = now.getFullYear();
  const gm = String(now.getMonth() + 1).padStart(2, "0");
  const gd = String(now.getDate()).padStart(2, "0");

  // Compute current Jalali parts via Intl
  let jy = "1405";
  let jm = "09";
  let jd = "16";
  try {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const yPart = parts.find((p) => p.type === "year")?.value.replace(/\D/g, "");
    const mPart = parts.find((p) => p.type === "month")?.value.replace(/\D/g, "");
    const dPart = parts.find((p) => p.type === "day")?.value.replace(/\D/g, "");
    if (yPart) jy = yPart.padStart(4, "0");
    if (mPart) jm = mPart.padStart(2, "0");
    if (dPart) jd = dPart.padStart(2, "0");
  } catch {}

  let out = (pattern || "ESP-{DEPT}-{JYYYY}-{SEQ:06d}").trim();
  out = out
    .replaceAll("{PREFIX}", (prefix || "ESP").toUpperCase())
    .replaceAll("{DEPT}", "HR")
    .replaceAll("{CAT}", "ENG")
    .replaceAll("{FORM}", "ESP-FR-222")
    .replaceAll("{JYYYY}", jy)
    .replaceAll("{JYY}", jy.slice(-2))
    .replaceAll("{JMM}", jm)
    .replaceAll("{JDD}", jd)
    .replaceAll("{YYYY}", String(gy))
    .replaceAll("{YY}", String(gy).slice(-2))
    .replaceAll("{MM}", gm)
    .replaceAll("{DD}", gd);

  const nextNum = Math.max(1, seqNum + 1);
  if (out.includes("{SEQ")) {
    out = out.replace(/\{SEQ([^}]*)\}/g, (_, fmt: string) => {
      const m = fmt?.match(/^:0(\d+)d$/);
      const w = m ? Number(m[1]) : padding;
      return String(nextNum).padStart(Math.max(2, Math.min(10, w || padding)), "0");
    });
  } else {
    out = `${out}-${String(nextNum).padStart(padding, "0")}`;
  }
  return out;
}

export function FormsSettingsView() {
  const t = useTranslations("Forms");
  const { isFa, bootstrap, isAdmin, localized, refreshBootstrap } = useFormsContext();

  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleNameEn, setRuleNameEn] = useState("");
  const [ruleNameFa, setRuleNameFa] = useState("");
  const [rulePrefix, setRulePrefix] = useState("ESP");
  const [rulePattern, setRulePattern] = useState("ESP-{DEPT}-{JYYYY}-{SEQ:06d}");
  const [ruleReset, setRuleReset] = useState<"yearly" | "monthly" | "never">("yearly");
  const [rulePadding, setRulePadding] = useState("6");
  const [ruleSequence, setRuleSequence] = useState("0");
  const [ruleDefault, setRuleDefault] = useState(false);

  const [savingRule, setSavingRule] = useState(false);
  const [syncingDepts, setSyncingDepts] = useState(false);
  const [syncingIso, setSyncingIso] = useState(false);

  const livePreview = useMemo(
    () =>
      formatLivePreview(
        rulePattern,
        rulePrefix,
        Number(rulePadding) || 6,
        Number(ruleSequence) || 0
      ),
    [rulePattern, rulePrefix, rulePadding, ruleSequence]
  );

  if (!isAdmin) {
    return (
      <Card>
        <CardContent className="py-14 text-center text-sm text-muted-foreground">
          {isFa
            ? "تنظیمات ماژول فقط برای مدیران سیستم در دسترس است."
            : "Module settings are restricted to Super Admins and Forms Admins."}
        </CardContent>
      </Card>
    );
  }

  const resetRuleForm = () => {
    setEditingRuleId(null);
    setRuleNameEn("");
    setRuleNameFa("");
    setRulePrefix("ESP");
    setRulePattern("ESP-{DEPT}-{JYYYY}-{SEQ:06d}");
    setRuleReset("yearly");
    setRulePadding("6");
    setRuleSequence("0");
    setRuleDefault(false);
  };

  const startEditRule = (nr: NumberingRuleDef) => {
    setEditingRuleId(nr.id);
    setRuleNameEn(nr.name_en);
    setRuleNameFa(nr.name_fa);
    setRulePrefix(nr.prefix || "ESP");
    setRulePattern(nr.pattern);
    setRuleReset(nr.reset_cycle);
    setRulePadding(String(nr.padding || 6));
    setRuleSequence(String(nr.last_sequence ?? 0));
    setRuleDefault(Boolean(nr.is_default));
  };

  const handleSaveNumberingRule = async () => {
    if (!rulePattern.trim() || (!ruleNameFa.trim() && !ruleNameEn.trim())) {
      toast.error(isFa ? "عنوان و الگوی شماره‌گذاری را وارد کنید." : "Enter rule name and pattern.");
      return;
    }
    setSavingRule(true);
    try {
      const payload = {
        name_en: ruleNameEn.trim() || ruleNameFa.trim(),
        name_fa: ruleNameFa.trim() || ruleNameEn.trim(),
        prefix: rulePrefix.trim().toUpperCase() || "ESP",
        pattern: rulePattern.trim(),
        reset_cycle: ruleReset,
        padding: Number(rulePadding) || 6,
        last_sequence: Math.max(0, Number(ruleSequence) || 0),
        is_default: ruleDefault,
      };
      if (editingRuleId) {
        await FormsService.updateNumberingRule(editingRuleId, payload);
        toast.success(isFa ? "الگوی شماره‌گذاری ویرایش شد" : "Numbering rule updated");
      } else {
        await FormsService.createNumberingRule(payload);
        toast.success(isFa ? "الگوی شماره‌گذاری جدید ثبت شد" : "Numbering rule created");
      }
      resetRuleForm();
      await refreshBootstrap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save numbering rule");
    } finally {
      setSavingRule(false);
    }
  };

  const handleSetDefaultRule = async (id: string) => {
    try {
      await FormsService.setDefaultNumberingRule(id);
      toast.success(isFa ? "الگوی پیش‌فرض سیستم تغییر یافت" : "Default numbering rule updated");
      await refreshBootstrap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to set default rule");
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      await FormsService.deleteNumberingRule(id);
      if (editingRuleId === id) resetRuleForm();
      toast.success(isFa ? "الگو حذف شد" : "Rule deleted");
      await refreshBootstrap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cannot delete rule");
    }
  };

  const handleSyncCategoriesFromDepartments = async () => {
    setSyncingDepts(true);
    try {
      const res = await FormsService.syncCategoriesFromDepartments();
      toast.success(
        isFa
          ? `دسته‌بندی‌ها بر اساس دپارتمان‌ها همگام شد (${res.created} جدید، مجموع ${res.total})`
          : `Synced categories from departments (${res.created} added, ${res.total} total)`
      );
      await refreshBootstrap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Department sync failed");
    } finally {
      setSyncingDepts(false);
    }
  };

  const handleIsoSync = async () => {
    setSyncingIso(true);
    try {
      const res = await FormsService.runIsoSync(false);
      toast.success(
        isFa
          ? `همگام‌سازی کامل شد: ${res.imported} جدید، ${res.updated} به‌روزرسانی، مجموع ${res.total_forms}`
          : `ISO sync done: ${res.imported} imported, ${res.updated} updated (${res.total_forms} total)`
      );
      await refreshBootstrap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ISO sync failed");
    } finally {
      setSyncingIso(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Professional Enterprise Numbering Studio */}
      <Card>
        <CardHeader className="pb-3 border-b border-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Hash className="size-4 text-primary" />
                {t("settings.numberingTitle")}
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">{t("settings.numberingDesc")}</CardDescription>
            </div>
            {editingRuleId && (
              <Button type="button" variant="ghost" size="xs" onClick={resetRuleForm}>
                <X className="size-3.5" />
                {t("settings.cancelEdit")}
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            {PATTERN_PRESETS.map((preset) => (
              <Button
                key={preset.pattern}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setRulePattern(preset.pattern)}
                className="font-mono text-[11px]"
              >
                <Sparkles className="size-3 text-primary" />
                <span>{isFa ? preset.labelFa : preset.labelEn}:</span>
                <span dir="ltr">{preset.pattern}</span>
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3">
              <Label className="text-xs mb-1">{t("settings.titleFa")}</Label>
              <Input value={ruleNameFa} onChange={(e) => setRuleNameFa(e.target.value)} />
            </div>
            <div className="md:col-span-3">
              <Label className="text-xs mb-1">{t("settings.titleEn")}</Label>
              <Input value={ruleNameEn} onChange={(e) => setRuleNameEn(e.target.value)} dir="ltr" />
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs mb-1">{t("settings.prefixLabel")}</Label>
              <Input value={rulePrefix} onChange={(e) => setRulePrefix(e.target.value)} dir="ltr" />
            </div>
            <div className="md:col-span-4">
              <Label className="text-xs mb-1">{t("settings.patternLabel")}</Label>
              <Input value={rulePattern} onChange={(e) => setRulePattern(e.target.value)} dir="ltr" className="font-mono" />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs mb-1">{t("settings.resetCycleLabel")}</Label>
              <Combobox
                fullWidth
                value={ruleReset}
                options={[
                  { value: "yearly", label: t("settings.resetYearly") },
                  { value: "monthly", label: t("settings.resetMonthly") },
                  { value: "never", label: t("settings.resetNever") },
                ]}
                onChange={(v) => setRuleReset((v as "yearly" | "monthly" | "never") || "yearly")}
              />
            </div>
            <div className="md:col-span-3">
              <Label className="text-xs mb-1">{t("settings.paddingLabel")}</Label>
              <Combobox
                fullWidth
                value={rulePadding}
                options={[
                  { value: "3", label: "3 Digits (001)" },
                  { value: "4", label: "4 Digits (0001)" },
                  { value: "5", label: "5 Digits (00001)" },
                  { value: "6", label: "6 Digits (000001)" },
                  { value: "7", label: "7 Digits (0000001)" },
                  { value: "8", label: "8 Digits (00000001)" },
                ]}
                onChange={(v) => setRulePadding(v || "6")}
              />
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs mb-1">{t("settings.startSeqLabel")}</Label>
              <Input
                type="number"
                min={0}
                value={ruleSequence}
                onChange={(e) => setRuleSequence(e.target.value)}
                dir="ltr"
              />
            </div>
            <div className="md:col-span-4 flex items-end justify-between gap-3">
              <Label className="flex items-center gap-2 text-xs cursor-pointer h-10">
                <Switch checked={ruleDefault} onCheckedChange={setRuleDefault} />
                <span>{t("settings.setAsDefault")}</span>
              </Label>
              <Button type="button" disabled={savingRule} onClick={() => void handleSaveNumberingRule()}>
                {savingRule ? <Loader2 className="size-4 animate-spin" /> : editingRuleId ? <Save className="size-4" /> : <Plus className="size-4" />}
                {editingRuleId ? t("settings.updateRule") : t("settings.saveRule")}
              </Button>
            </div>
          </div>

          {/* Clickable Token Palette + Live Preview */}
          <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground me-1">
                {t("settings.insertTokenHint")}
              </span>
              {TOKEN_SUGGESTIONS.map((tok) => (
                <Button
                  key={tok}
                  type="button"
                  variant="secondary"
                  size="xs"
                  dir="ltr"
                  className="font-mono text-[11px] h-6 px-2"
                  onClick={() =>
                    setRulePattern((p) => (p.endsWith("-") || p === "" ? `${p}${tok}` : `${p}-${tok}`))
                  }
                >
                  {tok}
                </Button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-border/50">
              <span className="text-xs font-medium text-muted-foreground">
                {t("settings.livePreviewLabel")}
              </span>
              <Badge variant="outline" className="font-mono text-sm font-bold px-3 py-1 bg-background" dir="ltr">
                {livePreview}
              </Badge>
            </div>
          </div>

          {/* Configured Rules List */}
          <div className="space-y-2 pt-1">
            {(bootstrap?.numbering_rules || []).map((nr) => (
              <div
                key={nr.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 text-xs bg-background"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{localized(nr.name_en, nr.name_fa)}</span>
                    {nr.is_default && (
                      <Badge className="text-[10px] gap-1">
                        <CheckCircle2 className="size-3" />
                        {t("settings.defaultBadge")}
                      </Badge>
                    )}
                    <Badge variant="secondary" className="text-[10px]">
                      {nr.reset_cycle} • #{nr.last_sequence}
                    </Badge>
                  </div>
                  <div className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                    {nr.pattern}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!nr.is_default && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => void handleSetDefaultRule(nr.id)}
                    >
                      <Star className="size-3.5 text-amber-500" />
                      {t("settings.setAsDefault")}
                    </Button>
                  )}
                  <Button type="button" variant="ghost" size="icon-xs" onClick={() => startEditRule(nr)}>
                    <Pencil className="size-3.5" />
                  </Button>
                  {!nr.is_default && nr.id !== "num-rule-default" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => void handleDeleteRule(nr.id)}
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Automatic Organization Department & Essential Categories */}
      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              {t("settings.categoriesTitle")}
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">{t("settings.categoriesDesc")}</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={syncingDepts}
            onClick={() => void handleSyncCategoriesFromDepartments()}
          >
            {syncingDepts ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            {t("settings.syncDepartments")}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(bootstrap?.categories || []).map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-xs bg-muted/15"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                    {cat.code}
                  </Badge>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{localized(cat.name_en, cat.name_fa)}</div>
                    {cat.department_id && (
                      <div className="text-[10px] text-muted-foreground font-mono truncate">
                        {cat.department_id}
                      </div>
                    )}
                  </div>
                </div>
                <Badge variant="secondary" className="text-[10px] shrink-0">
                  {cat.department_id ? t("settings.autoDeptBadge") : t("settings.systemBadge")}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ISO Sync Card */}
      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">{t("settings.isoSyncTitle")}</CardTitle>
            <CardDescription className="text-xs">{t("settings.isoSyncDesc")}</CardDescription>
          </div>
          <Button type="button" size="sm" disabled={syncingIso} onClick={() => void handleIsoSync()}>
            {syncingIso ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            {t("settings.runIsoSync")}
          </Button>
        </CardHeader>
      </Card>
    </div>
  );
}
