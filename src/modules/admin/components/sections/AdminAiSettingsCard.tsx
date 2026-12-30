"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Sparkle,
  Check,
  SpinnerGap,
  CheckCircle,
  WarningCircle,
  Lock,
  Trash,
  Plug,
  ArrowsClockwise,
  ListMagnifyingGlass,
  Pulse,
} from "@phosphor-icons/react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { getAuthToken } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import {
  AdminAiUsageLogsDialog,
  type AiReviewStats,
} from "@/modules/admin/components/sections/AdminAiReviewLogsCard";

interface AiModelOption {
  value: string;
  label: string;
  display_name?: string;
  input_token_limit?: number | null;
  output_token_limit?: number | null;
  token_hint?: string;
  description?: string;
}

interface GoogleAiSettings {
  id: string;
  provider: "google";
  label: string;
  model_name: string;
  is_enabled: boolean;
  has_api_key: boolean;
  api_key_encrypted: boolean;
  last_test_at: string | null;
  last_test_status: "ok" | "failed" | null;
  last_test_message: string | null;
  updated_at: string | null;
  available_models?: AiModelOption[];
}

const DEFAULT_MODELS: AiModelOption[] = [
  { value: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite" },
  { value: "gemini-3.5-flash", label: "Gemini 3.5 Flash" },
  { value: "gemini-3.8-flash", label: "Gemini 3.8 Flash" },
  { value: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro Preview" },
  { value: "gemini-flash-latest", label: "Gemini Flash Latest" },
];

function formatTokenCount(n?: number | null): string {
  if (!n) return "—";
  return n.toLocaleString("en-US");
}

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function AdminAiSettingsCard() {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [data, setData] = useState<GoogleAiSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modelName, setModelName] = useState("gemini-2.5-flash");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [isEnabled, setIsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [liveModels, setLiveModels] = useState<AiModelOption[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [logsDialogOpen, setLogsDialogOpen] = useState(false);
  const [usageSummary, setUsageSummary] = useState<{
    stats: AiReviewStats;
    modelCount: number;
  } | null>(null);

  const fetchUsageSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/ai-settings/logs?limit=1&offset=0", {
        headers: authHeaders(),
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json().catch(() => ({}));
      if (json?.stats) {
        setUsageSummary({
          stats: json.stats,
          modelCount: Array.isArray(json?.by_model) ? json.by_model.length : 0,
        });
      }
    } catch {
      // Non-blocking summary fetch
    }
  }, []);

  const activeModelList = useMemo<AiModelOption[]>(() => {
    if (liveModels.length > 0) return liveModels;
    if (data?.available_models?.length) return data.available_models;
    return DEFAULT_MODELS;
  }, [liveModels, data?.available_models]);

  const modelOptions = useMemo<ComboboxOption[]>(() => {
    return activeModelList.map((m) => ({
      value: m.value,
      label: m.label,
      hint: m.token_hint,
      searchTerms: [m.value, m.display_name || "", m.label],
    }));
  }, [activeModelList]);

  const selectedModelMeta = useMemo(
    () => activeModelList.find((m) => m.value === modelName),
    [activeModelList, modelName]
  );

  const fetchAvailableModels = useCallback(
    async (explicitKey?: string, silent = false) => {
      setLoadingModels(true);
      try {
        const res = await fetchWithTimeout("/api/admin/ai-settings/google/models", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ api_key: explicitKey?.trim() || null }),
        }, 30000);
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json?.detail || `HTTP ${res.status}`);
        }
        const list: AiModelOption[] = Array.isArray(json?.models) ? json.models : [];
        setLiveModels(list);
        if (!silent) {
          toast.success(
            isRtl
              ? `${list.length} مدل فعال (پشتیبان generateContent) دریافت شد.`
              : `Loaded ${list.length} active models from Google ListModels.`
          );
        }
      } catch (err: unknown) {
        if (!silent) {
          toast.error(err instanceof Error ? err.message : "Failed to fetch models.");
        }
      } finally {
        setLoadingModels(false);
      }
    },
    [isRtl]
  );

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/ai-settings/google", {
        headers: authHeaders(),
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      const json: GoogleAiSettings = await res.json();
      setData(json);
      setModelName(json.model_name || "gemini-3.5-flash-lite");
      setIsEnabled(Boolean(json.is_enabled));
      if (json.has_api_key) {
        void fetchAvailableModels(undefined, true);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load AI settings.");
    } finally {
      setLoading(false);
    }
  }, [fetchAvailableModels]);

  useEffect(() => {
    fetchSettings();
    void fetchUsageSummary();
  }, [fetchSettings, fetchUsageSummary]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        model_name: modelName.trim() || "gemini-2.5-flash",
        is_enabled: isEnabled,
      };
      if (apiKeyInput.trim()) {
        payload.api_key = apiKeyInput.trim();
      }

      const res = await fetchWithTimeout("/api/admin/ai-settings/google", {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      }, 20000);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      const updated: GoogleAiSettings = await res.json();
      setData(updated);
      setApiKeyInput("");
      toast.success(
        isRtl
          ? "تنظیمات هوش مصنوعی گوگل با موفقیت ذخیره شد."
          : "Google AI settings saved successfully."
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save AI settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    setSaving(true);
    try {
      const res = await fetchWithTimeout("/api/admin/ai-settings/google", {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ clear_api_key: true }),
      }, 20000);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      const updated: GoogleAiSettings = await res.json();
      setData(updated);
      setApiKeyInput("");
      toast.success(isRtl ? "کلید API حذف شد." : "API key cleared.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to clear API key.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatsUpdated = useCallback((stats: AiReviewStats, modelCount: number) => {
    setUsageSummary({ stats, modelCount });
  }, []);

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await fetchWithTimeout("/api/admin/ai-settings/google/test", {
        method: "POST",
        headers: authHeaders(),
      }, 30000);
      const json = await res.json().catch(() => ({}));
      if (json?.ok) {
        toast.success(json.message || "Google AI connection succeeded.");
      } else {
        toast.error(json?.message || json?.detail || "Google AI connection failed.");
      }
      await fetchSettings();
      await fetchUsageSummary();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Google AI test failed.");
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card className="border-border/60 shadow-xs rounded-2xl bg-card">
      <CardHeader className="border-b border-border/40 pb-4">
        <div className="flex items-start sm:items-center justify-between flex-wrap gap-3">
          <div>
            <CardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
              <Sparkle weight="duotone" className="size-5 text-primary" />
              <span>{isRtl ? "تنظیمات هوش مصنوعی (Google Gemini)" : "AI Settings (Google Gemini)"}</span>
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-1">
              {isRtl
                ? "پیکربندی کلید API و مدل گوگل جیمنای برای قابلیت‌های هوش مصنوعی سامانه. کلید API به‌صورت رمزنگاری‌شده در دیتابیس ذخیره می‌شود."
                : "Configure the Google Gemini API key and model type. The API key is encrypted at rest and never shown again."}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full gap-1">
              <span>Google AI</span>
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                fetchSettings();
                void fetchUsageSummary();
              }}
              disabled={loading}
              className="rounded-xl text-xs gap-1.5"
            >
              <ArrowsClockwise className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{isRtl ? "بروزرسانی" : "Refresh"}</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {loading ? (
          <div className="h-32 rounded-2xl border border-border/50 bg-muted/30 animate-pulse" />
        ) : error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <WarningCircle className="size-5 shrink-0" />
              <span>{error}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={fetchSettings}>
              {isRtl ? "تلاش مجدد" : "Retry"}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground flex items-center justify-between gap-2">
                  <span>{isRtl ? "کلید API گوگل" : "Google API Key"}</span>
                  {data?.has_api_key && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <Lock className="size-3" />
                      <span>{isRtl ? "ثبت و رمزنگاری‌شده" : "Saved & Encrypted"}</span>
                    </span>
                  )}
                </label>
                <Input
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder={
                    data?.has_api_key
                      ? isRtl
                        ? "•••••••• (برای تغییر کلید جدید وارد کنید)"
                        : "•••••••• (leave blank to keep current key)"
                      : "AIza..."
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground flex items-center justify-between gap-2">
                  <span>{isRtl ? "مدل گوگل (Model Type)" : "Model Type"}</span>
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    onClick={() => fetchAvailableModels(apiKeyInput || undefined, false)}
                    disabled={loadingModels || (!data?.has_api_key && !apiKeyInput.trim())}
                    className="h-auto p-0 text-[11px] font-medium gap-1"
                  >
                    {loadingModels ? (
                      <SpinnerGap className="size-3 animate-spin" />
                    ) : (
                      <ListMagnifyingGlass className="size-3" />
                    )}
                    <span>
                      {isRtl
                        ? liveModels.length > 0
                          ? `${liveModels.length} مدل فعال`
                          : "دریافت مدل‌های فعال"
                        : liveModels.length > 0
                          ? `Refresh (${liveModels.length} live)`
                          : "Fetch Live Models"}
                    </span>
                  </Button>
                </label>
                <Combobox
                  options={modelOptions}
                  value={modelName}
                  onChange={(val) => setModelName(val || "gemini-3.5-flash-lite")}
                  showSearch
                  allowClear={false}
                  placeholder={isRtl ? "انتخاب مدل..." : "Select model..."}
                  searchPlaceholder={isRtl ? "جستجوی مدل..." : "Search model..."}
                />
                {selectedModelMeta && (selectedModelMeta.input_token_limit || selectedModelMeta.output_token_limit) && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-muted-foreground">
                    <Badge variant="outline" className="text-[10px] font-mono px-2 py-0">
                      {isRtl
                        ? `ورودی: ${formatTokenCount(selectedModelMeta.input_token_limit)} توکن`
                        : `Input: ${formatTokenCount(selectedModelMeta.input_token_limit)} tokens`}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] font-mono px-2 py-0">
                      {isRtl
                        ? `خروجی: ${formatTokenCount(selectedModelMeta.output_token_limit)} توکن`
                        : `Output: ${formatTokenCount(selectedModelMeta.output_token_limit)} tokens`}
                    </Badge>
                  </div>
                )}
              </div>
            </div>

            {data?.last_test_status && (
              <div className="flex items-center gap-1.5 text-xs pt-0.5">
                {data.last_test_status === "ok" ? (
                  <CheckCircle weight="fill" className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <WarningCircle weight="fill" className="size-4 text-destructive shrink-0" />
                )}
                <span
                  className={
                    data.last_test_status === "ok"
                      ? "text-emerald-700 dark:text-emerald-400 truncate"
                      : "text-destructive truncate"
                  }
                >
                  {data.last_test_message}
                </span>
              </div>
            )}

            <div className="rounded-xl border border-border/70 bg-muted/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                  <Pulse className="size-4 text-primary" weight="duotone" />
                  {isRtl ? "گزارش آنلاین مصرف:" : "Live Usage:"}
                </span>
                <span className="text-muted-foreground">
                  {isRtl ? "اجراها:" : "Calls:"}{" "}
                  <strong className="text-foreground">
                    {formatTokenCount(usageSummary?.stats.total_calls ?? 0)}
                  </strong>
                </span>
                <span className="text-muted-foreground">
                  {isRtl ? "توکن:" : "Tokens:"}{" "}
                  <strong className="text-foreground">
                    {formatTokenCount(usageSummary?.stats.total_tokens ?? 0)}
                  </strong>
                </span>
                <span className="text-muted-foreground">
                  {isRtl ? "مدل‌ها:" : "Models:"}{" "}
                  <strong className="text-foreground">{usageSummary?.modelCount ?? 0}</strong>
                </span>
                <span className="text-muted-foreground">
                  {isRtl ? "خطا:" : "Errors:"}{" "}
                  <strong
                    className={
                      (usageSummary?.stats.error_count ?? 0) > 0
                        ? "text-destructive"
                        : "text-foreground"
                    }
                  >
                    {formatTokenCount(usageSummary?.stats.error_count ?? 0)}
                  </strong>
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLogsDialogOpen(true)}
                className="rounded-xl text-xs gap-1.5 shrink-0 w-fit"
              >
                <Pulse className="size-3.5 text-primary" weight="duotone" />
                <span>{isRtl ? "مشاهده گزارش و لاگ‌ها" : "Usage & Trace Logs"}</span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/40">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
                <span>{isRtl ? "هوش مصنوعی گوگل فعال باشد" : "Enable Google AI"}</span>
              </label>

              <div className="flex items-center flex-wrap gap-2">
                {data?.has_api_key && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={saving || testing}
                    onClick={handleClearKey}
                    className="rounded-xl text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
                  >
                    <Trash className="size-3.5" />
                    <span>{isRtl ? "حذف کلید" : "Clear Key"}</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={testing || saving || !data?.has_api_key}
                  onClick={handleTest}
                  className="rounded-xl text-xs gap-1.5"
                >
                  {testing ? <SpinnerGap className="size-3.5 animate-spin" /> : <Plug className="size-3.5" />}
                  <span>{isRtl ? "تست اتصال" : "Test Connection"}</span>
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={saving || testing}
                  className="rounded-xl px-5 text-xs font-bold gap-1.5"
                >
                  {saving ? <SpinnerGap className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                  <span>{isRtl ? "ذخیره تنظیمات" : "Save AI Settings"}</span>
                </Button>
              </div>
            </div>
          </form>
        )}
      </CardContent>

      <AdminAiUsageLogsDialog
        open={logsDialogOpen}
        onOpenChange={setLogsDialogOpen}
        activeModel={modelName}
        hasApiKey={Boolean(data?.has_api_key)}
        onStatsUpdated={handleStatsUpdated}
      />
    </Card>
  );
}
