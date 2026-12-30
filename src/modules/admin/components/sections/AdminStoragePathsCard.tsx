"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  FolderOpen,
  FloppyDisk,
  SpinnerGap,
  WarningCircle,
  ArrowsClockwise,
} from "@phosphor-icons/react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { getAuthToken } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";

interface StoragePathItem {
  id: string;
  path_key: string;
  label: string;
  description: string;
  directory_path: string;
  is_enabled: boolean;
  updated_at: string | null;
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

const FA_LABELS: Record<string, { label: string; description: string }> = {
  tender_quotations: {
    label: "مسیر دسته‌بندی کوتیشن‌ها (هوش مصنوعی)",
    description:
      "پوشه مقصد برای مرتب‌سازی و ذخیره مدارک کوتیشن/مناقصات پس از بررسی هوش مصنوعی بر اساس ساختار ۱۳ پوشه‌ای.",
  },
  tender_templates: {
    label: "مسیر پوشه الگوی کوتیشن (Template)",
    description: "پوشه مرجع ساختار استاندارد ۱۳ پوشه‌ای برای دسته‌بندی مدارک مناقصه.",
  },
  uploads_root: {
    label: "مسیر اصلی فایل‌ها و مدیا",
    description: "پوشه بیرونی اصلی برای نگهداری عکس‌ها، ویدیوها، PDFها و نقشه‌های CAD.",
  },
};

export function AdminStoragePathsCard() {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [items, setItems] = useState<StoragePathItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const fetchPaths = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/storage-paths", {
        headers: authHeaders(),
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      const json = await res.json();
      const rows: StoragePathItem[] = Array.isArray(json?.data) ? json.data : [];
      setItems(rows);
      const nextDrafts: Record<string, string> = {};
      for (const r of rows) {
        nextDrafts[r.path_key] = r.directory_path;
      }
      setDrafts(nextDrafts);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load storage paths.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPaths();
  }, [fetchPaths]);

  const handleSave = async (item: StoragePathItem) => {
    const nextPath = (drafts[item.path_key] || "").trim();
    if (!nextPath) {
      toast.error(isRtl ? "مسیر پوشه نمی‌تواند خالی باشد." : "Directory path cannot be empty.");
      return;
    }
    setSavingKey(item.path_key);
    try {
      const res = await fetchWithTimeout(`/api/admin/storage-paths/${item.path_key}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ directory_path: nextPath }),
      }, 20000);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      const updated: StoragePathItem = await res.json();
      setItems((prev) => prev.map((it) => (it.path_key === item.path_key ? updated : it)));
      setDrafts((prev) => ({ ...prev, [item.path_key]: updated.directory_path }));
      toast.success(isRtl ? "مسیر ذخیره‌سازی با موفقیت به‌روزرسانی شد." : "Storage path saved.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save storage path.");
    } finally {
      setSavingKey(null);
    }
  };

  const handleToggle = async (item: StoragePathItem, checked: boolean) => {
    setSavingKey(item.path_key);
    try {
      const res = await fetchWithTimeout(`/api/admin/storage-paths/${item.path_key}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ is_enabled: checked }),
      }, 20000);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      const updated: StoragePathItem = await res.json();
      setItems((prev) => prev.map((it) => (it.path_key === item.path_key ? updated : it)));
      toast.success(
        checked
          ? isRtl
            ? "مسیر فعال شد."
            : "Path enabled."
          : isRtl
            ? "مسیر غیرفعال شد."
            : "Path disabled."
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <Card className="border-border/60 shadow-xs rounded-2xl bg-card">
      <CardHeader className="border-b border-border/40 pb-4">
        <div className="flex items-start sm:items-center justify-between flex-wrap gap-3">
          <div>
            <CardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
              <FolderOpen weight="duotone" className="size-5 text-primary" />
              <span>{isRtl ? "مسیرهای ذخیره‌سازی ماژول‌ها" : "Module Storage Paths"}</span>
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-1">
              {isRtl
                ? "مدیریت متمرکز مسیر پوشه‌های سرور برای بخش‌های مختلف نرم‌افزار (از جمله محل دسته‌بندی کوتیشن‌ها توسط هوش مصنوعی)."
                : "Configure server directory paths for system modules, including where AI organizes quotation packages."}
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchPaths}
            disabled={loading}
            className="rounded-xl text-xs gap-1.5"
          >
            <ArrowsClockwise className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{isRtl ? "بروزرسانی" : "Refresh"}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-20 rounded-2xl border border-border/50 bg-muted/30 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <WarningCircle className="size-5 shrink-0" />
              <span>{error}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={fetchPaths}>
              {isRtl ? "تلاش مجدد" : "Retry"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3 animate-in fade-in duration-150">
            {items.map((item) => {
              const faText = FA_LABELS[item.path_key];
              const isDirty = (drafts[item.path_key] ?? "") !== item.directory_path;
              const isBusy = savingKey === item.path_key;
              return (
                <div
                  key={item.path_key}
                  className="rounded-2xl border border-border/60 bg-muted/15 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-foreground">
                          {isRtl && faText ? faText.label : item.label}
                        </span>
                        <Badge variant="outline" className="font-mono text-[10px] px-2 py-0">
                          {item.path_key}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {isRtl && faText ? faText.description : item.description}
                      </p>
                    </div>
                    <Switch
                      checked={item.is_enabled}
                      disabled={isBusy}
                      onCheckedChange={(checked) => handleToggle(item, checked)}
                      aria-label={isRtl ? "فعال یا غیرفعال کردن مسیر" : "Toggle path enabled"}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <Input
                      dir="ltr"
                      value={drafts[item.path_key] ?? ""}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [item.path_key]: e.target.value }))
                      }
                      className="font-mono text-xs flex-1"
                      placeholder="D:\DATA\live\..."
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={!isDirty || isBusy}
                      onClick={() => handleSave(item)}
                      className="rounded-xl text-xs font-semibold gap-1.5 shrink-0"
                    >
                      {isBusy ? (
                        <SpinnerGap className="size-3.5 animate-spin" />
                      ) : (
                        <FloppyDisk className="size-3.5" />
                      )}
                      <span>{isRtl ? "ذخیره مسیر" : "Save Path"}</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
