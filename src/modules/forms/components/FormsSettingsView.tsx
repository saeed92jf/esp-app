"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2, Plus, RefreshCw, Shield, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";

export function FormsSettingsView() {
  const t = useTranslations("Forms");
  const { isFa, bootstrap, isAdmin, localized, refreshBootstrap } = useFormsContext();

  const [catCode, setCatCode] = useState("");
  const [catNameEn, setCatNameEn] = useState("");
  const [catNameFa, setCatNameFa] = useState("");

  const [ruleNameEn, setRuleNameEn] = useState("");
  const [ruleNameFa, setRuleNameFa] = useState("");
  const [rulePattern, setRulePattern] = useState("ESP-{DEPT}-{YYYY}-{SEQ:06d}");
  const [ruleReset, setRuleReset] = useState<"yearly" | "monthly" | "never">("yearly");

  const [permissions, setPermissions] = useState<
    Array<{ id: string; user_id: string; user_name: string; user_email?: string; role_key: string; department_id?: string }>
  >([]);
  const [permUserId, setPermUserId] = useState("");
  const [permRole, setPermRole] = useState("forms_admin");
  const [syncingIso, setSyncingIso] = useState(false);

  const loadPermissions = useCallback(async () => {
    try {
      const list = await FormsService.listPermissions();
      setPermissions(list);
    } catch {}
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void loadPermissions();
    }
  }, [isAdmin, loadPermissions]);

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

  const handleAddCategory = async () => {
    if (!catCode.trim() || !catNameEn.trim()) return;
    try {
      const slug = catNameEn.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await FormsService.createCategory({
        code: catCode.trim().toUpperCase(),
        slug,
        name_en: catNameEn.trim(),
        name_fa: catNameFa.trim() || catNameEn.trim(),
        color: "slate",
      });
      setCatCode("");
      setCatNameEn("");
      setCatNameFa("");
      toast.success(isFa ? "دسته‌بندی ایجاد شد" : "Category added");
      await refreshBootstrap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add category");
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await FormsService.deleteCategory(id);
      await refreshBootstrap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cannot delete category");
    }
  };

  const handleAddNumberingRule = async () => {
    if (!ruleNameEn.trim() || !rulePattern.trim()) return;
    try {
      await FormsService.createNumberingRule({
        name_en: ruleNameEn.trim(),
        name_fa: ruleNameFa.trim() || ruleNameEn.trim(),
        pattern: rulePattern.trim(),
        prefix: "ESP",
        reset_cycle: ruleReset,
        padding: 6,
      });
      setRuleNameEn("");
      setRuleNameFa("");
      toast.success(isFa ? "الگوی شماره‌گذاری اضافه شد" : "Numbering rule created");
      await refreshBootstrap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add numbering rule");
    }
  };

  const handleAssignPermission = async () => {
    if (!permUserId) return;
    try {
      await FormsService.assignPermission({ user_id: permUserId, role_key: permRole });
      setPermUserId("");
      toast.success(isFa ? "دسترسی ثبت شد" : "Role assigned");
      await loadPermissions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to assign role");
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

      {/* Categories & Numbering Side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">{t("settings.categoriesTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Input value={catCode} onChange={(e) => setCatCode(e.target.value)} placeholder="Code (e.g. RND)" dir="ltr" />
              <Input value={catNameFa} onChange={(e) => setCatNameFa(e.target.value)} placeholder={t("designer.titleFa")} />
              <div className="flex gap-1.5">
                <Input value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} placeholder={t("designer.titleEn")} dir="ltr" />
                <Button type="button" size="icon" onClick={() => void handleAddCategory()}>
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {(bootstrap?.categories || []).map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {cat.code}
                    </Badge>
                    <span className="font-medium">{localized(cat.name_en, cat.name_fa)}</span>
                  </div>
                  {!cat.is_system && (
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => void handleDeleteCategory(cat.id)}>
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">{t("settings.numberingTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input value={ruleNameFa} onChange={(e) => setRuleNameFa(e.target.value)} placeholder={t("designer.titleFa")} />
              <Input value={ruleNameEn} onChange={(e) => setRuleNameEn(e.target.value)} placeholder={t("designer.titleEn")} dir="ltr" />
              <Input value={rulePattern} onChange={(e) => setRulePattern(e.target.value)} dir="ltr" />
              <div className="flex gap-1.5">
                <div className="flex-1">
                  <Combobox
                    fullWidth
                    value={ruleReset}
                    options={[
                      { value: "yearly", label: "Yearly Reset" },
                      { value: "monthly", label: "Monthly Reset" },
                      { value: "never", label: "Never Reset" },
                    ]}
                    onChange={(v) => setRuleReset((v as "yearly" | "monthly" | "never") || "yearly")}
                  />
                </div>
                <Button type="button" size="icon" onClick={() => void handleAddNumberingRule()}>
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {(bootstrap?.numbering_rules || []).map((nr) => (
                <div key={nr.id} className="rounded-lg border border-border px-3 py-2 text-xs space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{localized(nr.name_en, nr.name_fa)}</span>
                    <Badge variant="secondary" className="text-[10px]">
                      {nr.reset_cycle} (#{nr.last_sequence})
                    </Badge>
                  </div>
                  <div className="font-mono text-[11px] text-muted-foreground">{nr.pattern}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Role Assignments */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Shield className="size-4 text-primary" />
            {t("settings.permissionsTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <div className="md:col-span-6">
              <Label className="text-xs mb-1">{isFa ? "کاربر" : "User"}</Label>
              <Combobox
                fullWidth
                value={permUserId}
                options={(bootstrap?.employees || []).map((e) => ({
                  value: e.id,
                  label: isFa ? e.fullNameFa || e.fullName || e.id : e.fullName || e.id,
                  subLabel: e.department || e.email,
                }))}
                onChange={setPermUserId}
              />
            </div>
            <div className="md:col-span-4">
              <Label className="text-xs mb-1">{isFa ? "نقش در ماژول" : "Forms Role"}</Label>
              <Combobox
                fullWidth
                value={permRole}
                options={[
                  { value: "forms_admin", label: "Forms Admin (Full Designer & Workflows)" },
                  { value: "archive_manager", label: "Archive Manager" },
                  { value: "department_reviewer", label: "Department Reviewer" },
                  { value: "designer", label: "Form Designer" },
                ]}
                onChange={setPermRole}
              />
            </div>
            <div className="md:col-span-2">
              <Button type="button" className="w-full" onClick={() => void handleAssignPermission()}>
                <Plus className="size-4" />
                {t("settings.assignRole")}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            {permissions.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium">{p.user_name}</span>
                  <Badge variant="outline">{p.role_key}</Badge>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() =>
                    void FormsService.revokePermission(p.id).then(() => {
                      toast.success(isFa ? "دسترسی حذف شد" : "Revoked");
                      void loadPermissions();
                    })
                  }
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
