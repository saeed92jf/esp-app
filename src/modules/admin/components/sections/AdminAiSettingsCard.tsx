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

interface AiModelOption {
  value: string;
  label: string;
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
  { value: "gemini-3-flash-live", label: "Gemini 3 Flash Live" },
  { value: "gemini-2.5-flash", label: "Gemini 2.5 Flash (Recommended)" },
  { value: "gemini-2.5-pro", label: "Gemini 2.5 Pro (High Reasoning)" },
  { value: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite (Fast & Low Cost)" },
  { value: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
];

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

  const modelOptions = useMemo<ComboboxOption[]>(() => {
    const src = data?.available_models?.length ? data.available_models : DEFAULT_MODELS;
    return src.map((m) => ({ value: m.value, label: m.label }));
  }, [data?.available_models]);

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
      setModelName(json.model_name || "gemini-2.5-flash");
      setIsEnabled(Boolean(json.is_enabled));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load AI settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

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

      const res = await fetch("/api/admin/ai-settings/google", {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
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
      const res = await fetch("/api/admin/ai-settings/google", {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ clear_api_key: true }),
      });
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

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await fetch("/api/admin/ai-settings/google/test", {
        method: "POST",
        headers: authHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (json?.ok) {
        toast.success(json.message || "Google AI connection succeeded.");
      } else {
        toast.error(json?.message || json?.detail || "Google AI connection failed.");
      }
      await fetchSettings();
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
              onClick={fetchSettings}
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
                <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <span>{isRtl ? "مدل گوگل (Model Type)" : "Model Type"}</span>
                </label>
                <Combobox
                  options={modelOptions}
                  value={modelName}
                  onChange={(val) => setModelName(val || "gemini-2.5-flash")}
                  showSearch={false}
                  allowClear={false}
                  creatable
                  placeholder={isRtl ? "انتخاب مدل..." : "Select model..."}
                />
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
    </Card>
  );
}
