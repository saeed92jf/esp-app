"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import {
  ArrowSquareOut,
  ArrowsClockwise,
  CheckCircle,
  Eye,
  EyeSlash,
  FloppyDisk,
  PaperPlaneTilt,
  Play,
  Broadcast,
  Robot,
  Sparkle,
  Stop,
  TerminalWindow,
  Trash,
  Users,
  WarningCircle,
} from "@phosphor-icons/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { Textarea } from "@/components/ui/textarea";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { showSuccessModal } from "@/components/ui/save-success-dialog";
import { getAuthToken } from "@/lib/auth/token-storage";
import { cn } from "@/lib/utils";

interface BotConfigState {
  bot_token: string;
  group1_chat_id: string;
  eng_topic_id: string;
  group2_chat_id: string;
  ai_enabled: boolean;
  gemini_model: string;
  ai_system_prompt: string;
  default_ai_models: string[];
}

interface DiscoveredItem {
  chat_id: number;
  chat_title?: string;
  message_thread_id?: number | null;
  topic_name?: string;
}

interface BotStatusState {
  running: boolean;
  mode: "stopped" | "forwarding" | "discover";
  logs: string[];
  discovered: DiscoveredItem[];
}

interface TelethonStatusState {
  configured: boolean;
  authorized: boolean;
  phone?: string;
  account?: string;
  has_api_id?: boolean;
  has_api_hash?: boolean;
}

interface ProjectRouteItem {
  project_id: string;
  esp_number: string;
  project_name: string;
  project_group_id: number | null;
  eng_hub_chat_id: number | null;
  eng_hub_topic_id: number | null;
  invite_link: string;
  added_members: string[];
  skipped_members: string[];
  status: string;
  error: string;
}

const DEFAULT_CONFIG: BotConfigState = {
  bot_token: "",
  group1_chat_id: "",
  eng_topic_id: "",
  group2_chat_id: "",
  ai_enabled: true,
  gemini_model: "gemini-3.5-flash-lite",
  ai_system_prompt: "",
  default_ai_models: [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-flash-latest",
  ],
};

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function AdminTelegramBotCard() {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [config, setConfig] = useState<BotConfigState>(DEFAULT_CONFIG);
  const [status, setStatus] = useState<BotStatusState>({
    running: false,
    mode: "stopped",
    logs: [],
    discovered: [],
  });
  const [models, setModels] = useState<string[]>(DEFAULT_CONFIG.default_ai_models);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [showToken, setShowToken] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [sharedAiHasKey, setSharedAiHasKey] = useState<boolean | null>(null);
  const [telethon, setTelethon] = useState<TelethonStatusState>({
    configured: false,
    authorized: false,
  });
  const [tgApiId, setTgApiId] = useState("");
  const [tgApiHash, setTgApiHash] = useState("");
  const [tgPhone, setTgPhone] = useState("");
  const [tgCode, setTgCode] = useState("");
  const [tgPassword, setTgPassword] = useState("");
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [routes, setRoutes] = useState<ProjectRouteItem[]>([]);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [cfgRes, stRes, aiRes, thRes, rtRes] = await Promise.all([
        fetch("/api/admin/telegram-bot/config", { cache: "no-store" }),
        fetch("/api/admin/telegram-bot/status", { cache: "no-store" }),
        fetch("/api/admin/ai-settings/google", { headers: authHeaders(), cache: "no-store" }).catch(() => null),
        fetch("/api/admin/telegram-bot/telethon/status", { cache: "no-store" }).catch(() => null),
        fetch("/api/admin/telegram-bot/routes", { cache: "no-store" }).catch(() => null),
      ]);
      if (aiRes && aiRes.ok) {
        const aiData = await aiRes.json().catch(() => ({}));
        setSharedAiHasKey(Boolean(aiData?.has_api_key));
      }
      if (thRes && thRes.ok) {
        const thData = (await thRes.json().catch(() => ({}))) as TelethonStatusState;
        setTelethon(thData);
        if (thData.phone && !tgPhone) setTgPhone(thData.phone);
      }
      if (rtRes && rtRes.ok) {
        const rtData = await rtRes.json().catch(() => ({}));
        if (Array.isArray(rtData?.routes)) setRoutes(rtData.routes);
      }
      if (!cfgRes.ok || !stRes.ok) {
        setOffline(true);
        return;
      }
      const cfg = (await cfgRes.json()) as Partial<BotConfigState>;
      const st = (await stRes.json()) as Partial<BotStatusState>;
      setOffline(false);
      setConfig((prev) => ({
        ...prev,
        ...cfg,
        default_ai_models: Array.isArray(cfg.default_ai_models)
          ? cfg.default_ai_models
          : prev.default_ai_models,
      }));
      if (Array.isArray(cfg.default_ai_models) && cfg.default_ai_models.length > 0) {
        setModels((prev) => {
          const merged = new Set([...cfg.default_ai_models!, ...prev]);
          if (cfg.gemini_model) merged.add(cfg.gemini_model);
          return Array.from(merged);
        });
      }
      setStatus({
        running: Boolean(st.running),
        mode: st.mode || "stopped",
        logs: Array.isArray(st.logs) ? st.logs : [],
        discovered: Array.isArray(st.discovered) ? st.discovered : [],
      });
    } catch {
      setOffline(true);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const modelOptions = useMemo(
    () =>
      models.map((m) => ({
        value: m,
        label: m,
      })),
    [models]
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      // First save bot token & chat IDs
      const currentRes = await fetchWithTimeout("/api/admin/telegram-bot/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await currentRes.json().catch(() => ({}));
      if (!currentRes.ok || data?.ok === false) {
        toast.error(
          data?.error ||
            data?.detail ||
            (isRtl ? "خطا در ذخیره تنظیمات ربات تلگرام" : "Failed to save Telegram bot settings")
        );
        return;
      }
      // Server-to-server sync: push shared Gemini API key from AI Settings into bot .env
      const syncRes = await fetchWithTimeout("/api/admin/ai-settings/google/sync-telegram-bot", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          model_name: config.gemini_model,
          ai_enabled: config.ai_enabled,
          ai_system_prompt: config.ai_system_prompt,
        }),
      });
      const syncData = await syncRes.json().catch(() => ({}));
      if (!syncRes.ok) {
        toast.warning(
          syncData?.detail ||
            (isRtl
              ? "تنظیمات ربات ذخیره شد، اما همگام‌سازی کلید AI Settings انجام نشد."
              : "Bot settings saved, but syncing the shared AI Settings key failed.")
        );
      }
      showSuccessModal({
        title: isRtl ? "تنظیمات ربات ذخیره شد" : "Telegram Bot Settings Saved",
        description: isRtl
          ? "تنظیمات ربات ذخیره و کلید هوش مصنوعی از بخش AI Settings (Google Gemini) به‌صورت امن همگام‌سازی شد."
          : "Bot settings were saved and the Gemini API key was synced securely from AI Settings.",
      });
      await loadAll(true);
    } catch {
      toast.error(isRtl ? "عدم ارتباط با سرویس ربات تلگرام" : "Could not reach Telegram bot service");
    } finally {
      setSaving(false);
    }
  };

  const handleBotAction = async (action: "start" | "discover" | "stop") => {
    setBusyAction(action);
    try {
      const res = await fetchWithTimeout(`/api/admin/telegram-bot/bot/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) {
        toast.error(data?.error || data?.detail || (isRtl ? "عملیات ناموفق بود" : "Bot action failed"));
        return;
      }
      toast.success(
        action === "start"
          ? isRtl
            ? "ربات در حالت فوروارد دوطرفه اجرا شد"
            : "Bot started in forwarding mode"
          : action === "discover"
          ? isRtl
            ? "حالت کشف شناسه (Discover) فعال شد"
            : "ID Discovery mode started"
          : isRtl
          ? "ربات متوقف شد"
          : "Bot stopped"
      );
      await loadAll(true);
    } catch {
      toast.error(isRtl ? "عدم ارتباط با کانتینر ربات" : "Could not reach bot container");
    } finally {
      setBusyAction(null);
    }
  };

  const handleTestToken = async () => {
    setBusyAction("test-token");
    try {
      const res = await fetchWithTimeout("/api/admin/telegram-bot/test-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bot_token: config.bot_token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        toast.error(data?.error || data?.detail || (isRtl ? "توکن نامعتبر است" : "Invalid bot token"));
        return;
      }
      const botUser = data?.bot?.username ? `@${data.bot.username}` : data?.bot?.first_name || "Bot";
      toast.success(
        isRtl ? `اتصال موفق با ${botUser}` : `Connected to ${botUser}`
      );
    } catch {
      toast.error(isRtl ? "خطا در تست توکن تلگرام" : "Failed to test Telegram token");
    } finally {
      setBusyAction(null);
    }
  };

  const handleFetchModels = async () => {
    setBusyAction("models");
    try {
      const res = await fetchWithTimeout(
        "/api/admin/ai-settings/google/models",
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ api_key: null }),
        },
        45000
      );
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data?.models) ? data.models : [];
      if (!res.ok || list.length === 0) {
        toast.error(data?.detail || (isRtl ? "دریافت مدل‌ها ناموفق بود" : "Failed to fetch models"));
        return;
      }
      setModels(list.map((m: string | { value: string }) => (typeof m === "string" ? m : m.value)));
      toast.success(
        isRtl ? `${list.length} مدل از AI Settings دریافت شد` : `Loaded ${list.length} models from AI Settings`
      );
    } catch {
      toast.error(isRtl ? "خطا در دریافت لیست مدل‌های Gemini" : "Failed to load Gemini models");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveTelethonConfig = async () => {
    setBusyAction("tg-save");
    try {
      const res = await fetchWithTimeout("/api/admin/telegram-bot/telethon/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_id: tgApiId, api_hash: tgApiHash, phone: tgPhone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) {
        toast.error(data?.error || data?.detail || (isRtl ? "ذخیره اطلاعات Telethon ناموفق بود" : "Failed to save Telethon config"));
        return;
      }
      setTelethon(data);
      toast.success(isRtl ? "اطلاعات اکانت شرکتی ذخیره شد" : "Telethon credentials saved");
    } catch {
      toast.error(isRtl ? "عدم ارتباط با سرویس ربات" : "Could not reach bot service");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendTelethonCode = async () => {
    setBusyAction("tg-send-code");
    try {
      const res = await fetchWithTimeout("/api/admin/telegram-bot/telethon/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        toast.error(data?.error || data?.detail || (isRtl ? "ارسال کد تایید ناموفق بود" : "Failed to send login code"));
        return;
      }
      setAwaitingCode(true);
      toast.success(isRtl ? "کد تایید به تلگرام/پیامک ارسال شد" : "Verification code sent");
    } catch {
      toast.error(isRtl ? "خطا در ارسال کد تایید" : "Error sending code");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSignInTelethon = async () => {
    setBusyAction("tg-sign-in");
    try {
      const res = await fetchWithTimeout("/api/admin/telegram-bot/telethon/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: tgCode, password: tgPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        toast.error(data?.error || data?.detail || (isRtl ? "ورود ناموفق بود" : "Sign-in failed"));
        return;
      }
      setAwaitingCode(false);
      setTgCode("");
      setTgPassword("");
      showSuccessModal({
        title: isRtl ? "اکانت شرکتی تلگرام متصل شد" : "Telegram Company Account Connected",
        description: isRtl
          ? "از این پس هنگام تعریف پروژه جدید در ESP، گروه تلگرام و تاپیک متناظر در peyman and saeed ENG به‌صورت کاملاً خودکار ساخته می‌شوند."
          : "New projects will now automatically create a Telegram group and matching ENG Hub topic.",
      });
      await loadAll(true);
    } catch {
      toast.error(isRtl ? "خطا در تکمیل ورود" : "Error signing in");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteRoute = async (projectId: string) => {
    try {
      const res = await fetchWithTimeout("/api/admin/telegram-bot/routes/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project_id: projectId }),
      });
      if (res.ok) {
        setRoutes((prev) => prev.filter((r) => r.project_id !== projectId));
        toast.success(isRtl ? "مسیر پروژه حذف شد" : "Project route removed");
      }
    } catch {
      toast.error(isRtl ? "خطا در حذف مسیر" : "Failed to remove route");
    }
  };

  const handleTestAi = async () => {
    setBusyAction("test-ai");
    try {
      const res = await fetchWithTimeout(
        "/api/admin/ai-settings/google/test",
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ model_name: config.gemini_model }),
        },
        45000
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) {
        toast.error(data?.message || data?.detail || (isRtl ? "تست AI ناموفق بود" : "AI test failed"));
        return;
      }
      toast.success(
        data?.message ||
          (isRtl ? "اتصال به Google Gemini از طریق AI Settings برقرار است." : "Shared Gemini API connection is active.")
      );
    } catch {
      toast.error(isRtl ? "خطا در ارتباط با Gemini" : "Failed to reach Gemini API");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <Card className="border-border/60 shadow-xs rounded-2xl bg-card" dir={isRtl ? "rtl" : "ltr"}>
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-500/20 shrink-0">
              <PaperPlaneTilt className="size-5" weight="duotone" />
            </div>
            <div className="min-w-0 text-start">
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-base font-bold text-foreground">
                  {isRtl ? "ربات تلگرام (Forwarder & AI)" : "Telegram Channel Bot (Forwarder & AI)"}
                </CardTitle>
                {offline ? (
                  <Badge variant="outline" className="text-[10.5px] border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 gap-1">
                    <WarningCircle className="size-3" />
                    {isRtl ? "کانتینر آفلاین" : "Container Offline"}
                  </Badge>
                ) : status.running ? (
                  <Badge variant="outline" className="text-[10.5px] border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 gap-1">
                    <CheckCircle className="size-3" />
                    {status.mode === "discover"
                      ? isRtl
                        ? "فعال (کشف شناسه)"
                        : "Running (Discover)"
                      : isRtl
                      ? "فعال (فوروارد دوطرفه)"
                      : "Running (Forwarding)"}
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-[10.5px]">
                    {isRtl ? "متوقف" : "Stopped"}
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                {isRtl ? (
                  <>
                    کانتینر داکر <bdi dir="ltr">esp-telegram-forwarder</bdi> روی پورت <bdi dir="ltr">8765</bdi> برای انتقال دوطرفه پیام‌ها و دستیار هوش مصنوعی تلگرام.
                  </>
                ) : (
                  "Docker container esp-telegram-forwarder (port 8765) for two-way Telegram forwarding and Gemini AI replies."
                )}
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => loadAll(true)}
              disabled={loading}
              className="h-8 px-2.5 rounded-lg text-[11px] gap-1 cursor-pointer"
            >
              <ArrowsClockwise className={cn("size-3.5", loading && "animate-spin")} />
              <span>{isRtl ? "بروزرسانی" : "Refresh"}</span>
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              asChild
              className="h-8 px-2.5 rounded-lg text-[11px] gap-1"
            >
              <a href="http://localhost:8765" target="_blank" rel="noopener noreferrer">
                <span>{isRtl ? "داشبورد مستقل" : "Open UI"}</span>
                <ArrowSquareOut className="size-3.5" />
              </a>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-muted/30 border border-border/60">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={offline || busyAction !== null}
              onClick={() => handleBotAction("start")}
              className="h-8 px-3 rounded-lg text-xs gap-1.5 cursor-pointer"
            >
              <Play className="size-3.5" weight="fill" />
              <span>{isRtl ? "شروع فوروارد" : "Start Forwarding"}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={offline || busyAction !== null}
              onClick={() => handleBotAction("discover")}
              className="h-8 px-3 rounded-lg text-xs gap-1.5 cursor-pointer"
            >
              <Broadcast className="size-3.5" />
              <span>{isRtl ? "کشف شناسه (ID)" : "Discover IDs"}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={offline || !status.running || busyAction !== null}
              onClick={() => handleBotAction("stop")}
              className="h-8 px-3 rounded-lg text-xs gap-1.5 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
            >
              <Stop className="size-3.5" weight="fill" />
              <span>{isRtl ? "توقف" : "Stop"}</span>
            </Button>
          </div>

          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => setShowLogs((v) => !v)}
            className="h-8 px-2.5 rounded-lg text-[11px] gap-1.5 cursor-pointer"
          >
            <TerminalWindow className="size-3.5" />
            <span>
              {showLogs
                ? isRtl
                  ? "بستن لاگ‌ها"
                  : "Hide Logs"
                : isRtl
                ? `مشاهده لاگ‌ها (${status.logs.length})`
                : `Live Logs (${status.logs.length})`}
            </span>
          </Button>
        </div>

        {/* Bot Token & Chat IDs */}
        <div className="space-y-3">
          <div className="space-y-1.5 text-start">
            <label className="text-xs font-semibold text-foreground block">
              {isRtl ? "توکن ربات تلگرام (Bot Token)" : "Telegram Bot Token"}
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Input
                  type={showToken ? "text" : "password"}
                  dir="ltr"
                  value={config.bot_token}
                  onChange={(e) => setConfig((p) => ({ ...p, bot_token: e.target.value }))}
                  placeholder="123456:ABC-DEF..."
                  className="h-9 pe-9 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Toggle token visibility"
                >
                  {showToken ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={offline || !config.bot_token.trim() || busyAction !== null}
                onClick={handleTestToken}
                className="h-9 px-3 rounded-lg text-xs shrink-0 gap-1.5 cursor-pointer"
              >
                <Robot className="size-3.5" />
                <span>{isRtl ? "تست توکن" : "Test Token"}</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 text-start">
              <label className="text-xs font-semibold text-foreground block">
                {isRtl ? "شناسه گروه ۱ (Group 1)" : "Group 1 Chat ID"}
              </label>
              <Input
                dir="ltr"
                value={config.group1_chat_id}
                onChange={(e) => setConfig((p) => ({ ...p, group1_chat_id: e.target.value }))}
                placeholder="-100..."
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="space-y-1.5 text-start">
              <label className="text-xs font-semibold text-foreground block">
                {isRtl ? "شناسه تاپیک Eng" : "Eng Topic ID"}
              </label>
              <Input
                dir="ltr"
                value={config.eng_topic_id}
                onChange={(e) => setConfig((p) => ({ ...p, eng_topic_id: e.target.value }))}
                placeholder="2"
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="space-y-1.5 text-start">
              <label className="text-xs font-semibold text-foreground block">
                {isRtl ? "شناسه گروه ۲ (Group 2)" : "Group 2 Chat ID"}
              </label>
              <Input
                dir="ltr"
                value={config.group2_chat_id}
                onChange={(e) => setConfig((p) => ({ ...p, group2_chat_id: e.target.value }))}
                placeholder="-100..."
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>
        </div>

        {/* AI Assistant Settings (uses shared AI Settings key — no duplicate API key input) */}
        <div className="p-3.5 rounded-xl border border-border/60 bg-muted/15 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-foreground cursor-pointer select-none">
              <Checkbox
                checked={config.ai_enabled}
                onCheckedChange={(v) => setConfig((p) => ({ ...p, ai_enabled: Boolean(v) }))}
              />
              <Sparkle className="size-4 text-primary" />
              <span>{isRtl ? "دستیار هوش مصنوعی (Google Gemini)" : "AI Assistant (Google Gemini)"}</span>
            </label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={sharedAiHasKey === false || busyAction !== null}
                onClick={handleFetchModels}
                className="h-7 px-2.5 rounded-lg text-[11px] cursor-pointer"
              >
                {isRtl ? "دریافت مدل‌ها" : "Fetch Models"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={sharedAiHasKey === false || busyAction !== null}
                onClick={handleTestAi}
                className="h-7 px-2.5 rounded-lg text-[11px] cursor-pointer"
              >
                {isRtl ? "تست AI" : "Test AI"}
              </Button>
            </div>
          </div>

          <div
            className={cn(
              "rounded-lg border px-3 py-2 text-[11px] flex items-center gap-2 text-start",
              sharedAiHasKey === false
                ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                : "border-emerald-500/30 bg-emerald-500/5 text-emerald-800 dark:text-emerald-300"
            )}
          >
            {sharedAiHasKey === false ? (
              <WarningCircle className="size-4 shrink-0" />
            ) : (
              <CheckCircle className="size-4 shrink-0" />
            )}
            <span>
              {sharedAiHasKey === false
                ? isRtl
                  ? <>ابتدا کلید API را در بخش <bdi dir="ltr">AI Settings (Google Gemini)</bdi> بالا تنظیم کنید.</>
                  : "Please configure the API key in AI Settings (Google Gemini) above first."
                : isRtl
                ? <>این بخش از کلید API فعال در <bdi dir="ltr">AI Settings (Google Gemini)</bdi> استفاده می‌کند و نیاز به وارد کردن کلید جداگانه ندارد.</>
                : "Uses the active API key from AI Settings (Google Gemini) above — no separate API key needed."}
            </span>
          </div>

          <div className="space-y-1.5 text-start">
            <label className="text-[11px] font-medium text-muted-foreground block">
              {isRtl ? "مدل پیش‌فرض (Model)" : "Default Model"}
            </label>
            <Combobox
              options={modelOptions}
              value={config.gemini_model}
              onChange={(val) => setConfig((p) => ({ ...p, gemini_model: val }))}
              placeholder={isRtl ? "انتخاب مدل..." : "Select model..."}
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5 text-start">
            <label className="text-[11px] font-medium text-muted-foreground block">
              {isRtl ? "پرامپت سیستم (System Prompt)" : "System Prompt"}
            </label>
            <Textarea
              value={config.ai_system_prompt}
              onChange={(e) => setConfig((p) => ({ ...p, ai_system_prompt: e.target.value }))}
              rows={2}
              className="text-xs resize-none"
              placeholder={
                isRtl
                  ? "نقش و لحن دستیار هوش مصنوعی در گروه..."
                  : "Assistant instructions for Telegram group replies..."
              }
            />
          </div>
        </div>

        {/* Auto-Provisioning (Telethon Company Account) */}
        <div className="p-3.5 rounded-xl border border-border/60 bg-muted/15 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-foreground">
              <Users className="size-4 text-primary" />
              <span>
                {isRtl
                  ? "ساخت خودکار گروه پروژه و تاپیک (Telethon)"
                  : "Auto Group & Topic Provisioning (Telethon)"}
              </span>
            </span>
            {telethon.authorized ? (
              <Badge variant="outline" className="text-[10.5px] border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 gap-1">
                <CheckCircle className="size-3" />
                <span>
                  {isRtl ? "متصل" : "Authorized"}
                  {telethon.account ? ` (@${telethon.account})` : ""}
                </span>
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10.5px] border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 gap-1">
                <WarningCircle className="size-3" />
                {isRtl ? "نیازمند ورود یک‌باره" : "One-Time Login Required"}
              </Badge>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground text-start leading-relaxed">
            {isRtl ? (
              <>
                برای ساخت خودکار گروه جدید و ادد کردن اعضای پروژه (محدودیت <bdi dir="ltr">Bot API</bdi>)، اطلاعات <bdi dir="ltr">api_id</bdi> و <bdi dir="ltr">api_hash</bdi> را از <bdi dir="ltr">my.telegram.org</bdi> یک‌بار وارد و لاگین کنید.
              </>
            ) : (
              "To automatically create supergroups and add members, enter api_id / api_hash from my.telegram.org once and sign in with the company Telegram account."
            )}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Input
              dir="ltr"
              value={tgApiId}
              onChange={(e) => setTgApiId(e.target.value)}
              placeholder="TG_API_ID"
              className="h-8 text-xs font-mono"
            />
            <Input
              type="password"
              dir="ltr"
              value={tgApiHash}
              onChange={(e) => setTgApiHash(e.target.value)}
              placeholder="TG_API_HASH"
              className="h-8 text-xs font-mono"
            />
            <Input
              dir="ltr"
              value={tgPhone}
              onChange={(e) => setTgPhone(e.target.value)}
              placeholder="+98912..."
              className="h-8 text-xs font-mono"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={offline || !tgApiId.trim() || !tgApiHash.trim() || !tgPhone.trim() || busyAction !== null}
              onClick={handleSaveTelethonConfig}
              className="h-7 px-2.5 rounded-lg text-[11px] cursor-pointer"
            >
              {isRtl ? "ذخیره اطلاعات اکانت" : "Save Credentials"}
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={offline || (!telethon.configured && !tgPhone.trim()) || busyAction !== null}
              onClick={handleSendTelethonCode}
              className="h-7 px-2.5 rounded-lg text-[11px] cursor-pointer"
            >
              {isRtl ? "ارسال کد تایید" : "Send Login Code"}
            </Button>
          </div>

          {awaitingCode && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
              <Input
                dir="ltr"
                value={tgCode}
                onChange={(e) => setTgCode(e.target.value)}
                placeholder={isRtl ? "کد تلگرام" : "Code"}
                className="h-8 w-28 text-xs font-mono"
              />
              <Input
                type="password"
                dir="ltr"
                value={tgPassword}
                onChange={(e) => setTgPassword(e.target.value)}
                placeholder={isRtl ? "رمز ۲مرحله‌ای (اختیاری)" : "2FA Password (optional)"}
                className="h-8 flex-1 min-w-[140px] text-xs"
              />
              <Button
                type="button"
                size="xs"
                disabled={!tgCode.trim() || busyAction !== null}
                onClick={handleSignInTelethon}
                className="h-8 px-3 rounded-lg text-[11px] cursor-pointer"
              >
                {isRtl ? "تایید و اتصال" : "Sign In"}
              </Button>
            </div>
          )}
        </div>

        {/* Active Dynamic Project Routes */}
        {routes.length > 0 && (
          <div className="rounded-xl border border-border/60 bg-background overflow-hidden">
            <div className="px-3 py-2 bg-muted/35 border-b border-border/50 flex items-center justify-between text-xs font-bold text-foreground">
              <span>
                {isRtl
                  ? `مسیرهای فعال پروژه‌ها (${routes.length})`
                  : `Active Project Routes (${routes.length})`}
              </span>
            </div>
            <div className="divide-y divide-border/40">
              {routes.map((rt) => (
                <div
                  key={rt.project_id}
                  className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 text-start space-y-0.5">
                    <div className="font-semibold text-foreground">
                      <bdi dir="ltr" className="font-mono text-primary me-1.5">
                        {rt.esp_number || rt.project_id}
                      </bdi>
                      <span>{rt.project_name}</span>
                    </div>
                    <div className="text-[10.5px] text-muted-foreground font-mono" dir="ltr">
                      Group: {rt.project_group_id ?? "—"} ↔ Topic: {rt.eng_hub_topic_id ?? "—"}
                      {rt.error ? ` | Error: ${rt.error}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px]",
                        rt.status === "active"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {rt.status}
                    </Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => handleDeleteRoute(rt.project_id)}
                      className="size-7 text-muted-foreground hover:text-destructive cursor-pointer"
                      title={isRtl ? "حذف مسیر" : "Delete route"}
                    >
                      <Trash className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Logs */}
        {showLogs && (
          <div className="rounded-xl border border-border/70 bg-zinc-950 text-zinc-100 p-3 max-h-56 overflow-y-auto font-mono text-[11px] leading-relaxed" dir="ltr">
            {status.logs.length === 0 ? (
              <div className="text-zinc-400">No logs yet.</div>
            ) : (
              status.logs.slice(-40).map((line, i) => (
                <div key={i} className="whitespace-pre-wrap break-all">
                  {line}
                </div>
              ))
            )}
          </div>
        )}

        {/* Discovered Chats */}
        {status.discovered.length > 0 && (
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-2">
            <div className="text-xs font-bold text-primary text-start">
              {isRtl ? "گروه‌ها / تاپیک‌های شناسایی‌شده:" : "Discovered Chats / Topics:"}
            </div>
            <div className="space-y-1.5">
              {status.discovered.map((item, idx) => (
                <div
                  key={`${item.chat_id}-${item.message_thread_id ?? "none"}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs bg-background rounded-lg border border-border/60 px-2.5 py-1.5"
                >
                  <div className="min-w-0 text-start">
                    <span className="font-semibold">{item.chat_title || "Chat"}</span>{" "}
                    <bdi dir="ltr" className="font-mono text-muted-foreground">
                      ({item.chat_id}
                      {item.message_thread_id ? ` / topic ${item.message_thread_id}` : ""})
                    </bdi>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() =>
                        setConfig((p) => ({
                          ...p,
                          group1_chat_id: String(item.chat_id),
                          eng_topic_id: item.message_thread_id
                            ? String(item.message_thread_id)
                            : p.eng_topic_id,
                        }))
                      }
                      className="h-6 px-2 text-[10px] rounded-md cursor-pointer"
                    >
                      {isRtl ? "تنظیم به‌عنوان گروه ۱" : "Set Group 1"}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() =>
                        setConfig((p) => ({ ...p, group2_chat_id: String(item.chat_id) }))
                      }
                      className="h-6 px-2 text-[10px] rounded-md cursor-pointer"
                    >
                      {isRtl ? "تنظیم به‌عنوان گروه ۲" : "Set Group 2"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Save Action */}
        <div className="flex items-center justify-end pt-1">
          <Button
            type="button"
            size="sm"
            disabled={offline || saving || loading}
            onClick={handleSave}
            className="h-9 px-4 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <FloppyDisk className="size-4" />
            <span>
              {saving
                ? isRtl
                  ? "در حال ذخیره..."
                  : "Saving..."
                : isRtl
                ? "ذخیره تنظیمات ربات"
                : "Save Bot Settings"}
            </span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
