"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  EnvelopeSimple,
  Plus,
  PencilSimple,
  Trash,
  PaperPlaneTilt,
  Tray,
  CheckCircle,
  WarningCircle,
  SpinnerGap,
  Star,
  ArrowsClockwise,
  Lock,
  Globe,
} from "@phosphor-icons/react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { Textarea } from "@/components/ui/textarea";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAuthToken } from "@/lib/auth/token-storage";

type EmailPurpose = "system_smtp" | "tender_marketing" | "support" | "hr" | "general";
type EmailDirection = "outgoing" | "incoming" | "both";
type IncomingProtocol = "imap" | "pop3";

interface EmailAccount {
  id: string;
  label: string;
  email: string;
  purpose: EmailPurpose;
  direction: EmailDirection;
  is_default_outgoing: boolean;
  is_enabled: boolean;
  smtp_host: string;
  smtp_port: number;
  smtp_use_tls: boolean;
  smtp_use_ssl: boolean;
  smtp_username: string;
  has_smtp_password: boolean;
  smtp_password_encrypted?: boolean;
  smtp_password_key_version?: number | null;
  from_name: string;
  incoming_protocol: IncomingProtocol;
  imap_host: string;
  imap_port: number;
  imap_use_ssl: boolean;
  imap_username: string;
  has_imap_password: boolean;
  imap_password_encrypted?: boolean;
  imap_password_key_version?: number | null;
  imap_folder: string;
  notes: string;
  last_test_at: string | null;
  last_test_status: "ok" | "failed" | null;
  last_test_message: string | null;
}

interface FormState {
  label: string;
  email: string;
  purpose: EmailPurpose;
  direction: EmailDirection;
  is_default_outgoing: boolean;
  is_enabled: boolean;
  smtp_host: string;
  smtp_port: string;
  smtp_use_tls: boolean;
  smtp_use_ssl: boolean;
  smtp_username: string;
  smtp_password: string;
  from_name: string;
  incoming_protocol: IncomingProtocol;
  imap_host: string;
  imap_port: string;
  imap_use_ssl: boolean;
  imap_username: string;
  imap_password: string;
  imap_folder: string;
  notes: string;
}

const EMPTY_FORM: FormState = {
  label: "",
  email: "",
  purpose: "general",
  direction: "both",
  is_default_outgoing: false,
  is_enabled: true,
  smtp_host: "",
  smtp_port: "587",
  smtp_use_tls: true,
  smtp_use_ssl: false,
  smtp_username: "",
  smtp_password: "",
  from_name: "",
  incoming_protocol: "imap",
  imap_host: "",
  imap_port: "993",
  imap_use_ssl: true,
  imap_username: "",
  imap_password: "",
  imap_folder: "INBOX",
  notes: "",
};

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function AdminEmailAccountsCard() {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<EmailAccount | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EmailAccount | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [smtpTestTarget, setSmtpTestTarget] = useState<EmailAccount | null>(null);
  const [smtpTestRecipient, setSmtpTestRecipient] = useState("");
  const [testingId, setTestingId] = useState<string | null>(null);

  const purposeOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "system_smtp", label: isRtl ? "ارسال ایمیل‌های سیستمی" : "System Notifications (SMTP)" },
      { value: "tender_marketing", label: isRtl ? "مارکتینگ و مناقصات" : "Tender & Marketing Inbox" },
      { value: "support", label: isRtl ? "پشتیبانی فنی" : "Technical Support" },
      { value: "hr", label: isRtl ? "منابع انسانی" : "Human Resources" },
      { value: "general", label: isRtl ? "عمومی" : "General Mailbox" },
    ],
    [isRtl]
  );

  const directionOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "outgoing", label: isRtl ? "فقط ارسال (SMTP)" : "Outgoing Only (SMTP)" },
      { value: "incoming", label: isRtl ? "فقط دریافت (IMAP/POP3)" : "Incoming Only (IMAP/POP3)" },
      { value: "both", label: isRtl ? "ارسال و دریافت" : "Both (Send & Receive)" },
    ],
    [isRtl]
  );

  const protocolOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "imap", label: "IMAP" },
      { value: "pop3", label: "POP3" },
    ],
    []
  );

  const purposeLabel = (p: EmailPurpose) =>
    purposeOptions.find((o) => o.value === p)?.label ?? p;

  const directionLabel = (d: EmailDirection) => {
    if (d === "outgoing") return isRtl ? "ارسالی" : "Outgoing";
    if (d === "incoming") return isRtl ? "دریافتی" : "Incoming";
    return isRtl ? "ارسال و دریافت" : "Both";
  };

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/email-accounts", {
        headers: authHeaders(),
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      const json = await res.json();
      setAccounts(Array.isArray(json?.data) ? json.data : []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load email accounts";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (acc: EmailAccount) => {
    setEditing(acc);
    setForm({
      label: acc.label,
      email: acc.email,
      purpose: acc.purpose,
      direction: acc.direction,
      is_default_outgoing: acc.is_default_outgoing,
      is_enabled: acc.is_enabled,
      smtp_host: acc.smtp_host || "",
      smtp_port: String(acc.smtp_port || 587),
      smtp_use_tls: acc.smtp_use_tls,
      smtp_use_ssl: acc.smtp_use_ssl,
      smtp_username: acc.smtp_username || "",
      smtp_password: "",
      from_name: acc.from_name || "",
      incoming_protocol: acc.incoming_protocol || "imap",
      imap_host: acc.imap_host || "",
      imap_port: String(acc.imap_port || 993),
      imap_use_ssl: acc.imap_use_ssl,
      imap_username: acc.imap_username || "",
      imap_password: "",
      imap_folder: acc.imap_folder || "INBOX",
      notes: acc.notes || "",
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim() || !form.email.trim()) {
      toast.error(isRtl ? "نام و نشانی ایمیل الزامی است." : "Label and email address are required.");
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        label: form.label.trim(),
        email: form.email.trim(),
        purpose: form.purpose,
        direction: form.direction,
        is_default_outgoing: form.is_default_outgoing,
        is_enabled: form.is_enabled,
        smtp_host: form.smtp_host.trim() || null,
        smtp_port: Number(form.smtp_port) || 587,
        smtp_use_tls: form.smtp_use_tls,
        smtp_use_ssl: form.smtp_use_ssl,
        smtp_username: form.smtp_username.trim() || null,
        from_name: form.from_name.trim() || null,
        incoming_protocol: form.incoming_protocol,
        imap_host: form.imap_host.trim() || null,
        imap_port: Number(form.imap_port) || 993,
        imap_use_ssl: form.imap_use_ssl,
        imap_username: form.imap_username.trim() || null,
        imap_folder: form.imap_folder.trim() || "INBOX",
        notes: form.notes.trim() || null,
      };
      if (form.smtp_password) payload.smtp_password = form.smtp_password;
      if (form.imap_password) payload.imap_password = form.imap_password;

      const url = editing
        ? `/api/admin/email-accounts/${editing.id}`
        : "/api/admin/email-accounts";
      const method = editing ? "PATCH" : "POST";

      const res = await fetchWithTimeout(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      }, 20000);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      toast.success(
        editing
          ? isRtl
            ? "تنظیمات حساب ایمیل با موفقیت به‌روزرسانی شد."
            : "Email account updated successfully."
          : isRtl
            ? "حساب ایمیل جدید با موفقیت ثبت شد."
            : "Email account created successfully."
      );
      setDialogOpen(false);
      await fetchAccounts();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save email account.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (acc: EmailAccount, checked: boolean) => {
    try {
      const res = await fetchWithTimeout(`/api/admin/email-accounts/${acc.id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ is_enabled: checked }),
      }, 20000);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      setAccounts((prev) =>
        prev.map((item) => (item.id === acc.id ? { ...item, is_enabled: checked } : item))
      );
      toast.success(
        checked
          ? isRtl
            ? "حساب ایمیل فعال شد."
            : "Email account enabled."
          : isRtl
            ? "حساب ایمیل غیرفعال شد."
            : "Email account disabled."
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetchWithTimeout(`/api/admin/email-accounts/${deleteTarget.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      }, 20000);
      if (!res.ok && res.status !== 204) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `HTTP ${res.status}`);
      }
      toast.success(isRtl ? "حساب ایمیل حذف شد." : "Email account deleted.");
      setDeleteTarget(null);
      await fetchAccounts();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete email account.");
    } finally {
      setDeleting(false);
    }
  };

  const handleTestSmtp = async () => {
    if (!smtpTestTarget) return;
    setTestingId(`smtp-${smtpTestTarget.id}`);
    try {
      const res = await fetchWithTimeout(`/api/admin/email-accounts/${smtpTestTarget.id}/test-smtp`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ test_recipient: smtpTestRecipient.trim() || null }),
      }, 30000);
      const json = await res.json().catch(() => ({}));
      if (json?.ok) {
        toast.success(json.message || "SMTP connection succeeded.");
      } else {
        toast.error(json?.message || json?.detail || "SMTP test failed.");
      }
      setSmtpTestTarget(null);
      setSmtpTestRecipient("");
      await fetchAccounts();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "SMTP test failed.");
    } finally {
      setTestingId(null);
    }
  };

  const handleTestIncoming = async (acc: EmailAccount) => {
    setTestingId(`in-${acc.id}`);
    try {
      const res = await fetchWithTimeout(`/api/admin/email-accounts/${acc.id}/test-incoming`, {
        method: "POST",
        headers: authHeaders(),
      }, 30000);
      const json = await res.json().catch(() => ({}));
      if (json?.ok) {
        toast.success(json.message || "Incoming connection succeeded.");
      } else {
        toast.error(json?.message || json?.detail || "Incoming connection failed.");
      }
      await fetchAccounts();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Incoming connection failed.");
    } finally {
      setTestingId(null);
    }
  };

  const showSmtpFields = form.direction === "outgoing" || form.direction === "both";
  const showIncomingFields = form.direction === "incoming" || form.direction === "both";

  return (
    <Card className="border-border/60 shadow-xs rounded-2xl bg-card">
      <CardHeader className="border-b border-border/40 pb-4">
        <div className="flex items-start sm:items-center justify-between flex-wrap gap-3">
          <div>
            <CardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
              <EnvelopeSimple weight="duotone" className="size-5 text-primary" />
              <span>{isRtl ? "حساب‌های ایمیل و سرورهای SMTP / IMAP" : "Email Accounts & Mail Servers"}</span>
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-1">
              {isRtl
                ? "مدیریت ایمیل‌های ارسالی سامانه (SMTP) و صندوق‌های دریافتی مانند ایمیل مارکتینگ برای ماژول مناقصات (IMAP/POP3)."
                : "Configure outgoing system SMTP accounts and incoming IMAP/POP3 mailboxes such as marketing for Tender quotations."}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchAccounts}
              disabled={loading}
              className="rounded-xl text-xs gap-1.5"
            >
              <ArrowsClockwise className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{isRtl ? "بروزرسانی" : "Refresh"}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={openCreate}
              className="rounded-xl text-xs font-semibold gap-1.5"
            >
              <Plus className="size-3.5" />
              <span>{isRtl ? "افزودن حساب ایمیل" : "Add Email Account"}</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {loading ? (
          <div className="space-y-3">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-24 rounded-2xl border border-border/50 bg-muted/30 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <WarningCircle className="size-5 shrink-0" />
              <span>{error}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={fetchAccounts}>
              {isRtl ? "تلاش مجدد" : "Retry"}
            </Button>
          </div>
        ) : accounts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <EnvelopeSimple className="size-9 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm font-medium text-foreground">
              {isRtl ? "هنوز هیچ حساب ایمیلی ثبت نشده است." : "No email accounts configured yet."}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {isRtl
                ? "برای ارسال اعلان‌ها یا خواندن ایمیل‌های مارکتینگ، یک حساب ایمیل اضافه کنید."
                : "Add an account to send system notifications or monitor incoming tender emails."}
            </p>
          </div>
        ) : (
          <div className="space-y-3 animate-in fade-in duration-150">
            {accounts.map((acc) => {
              const canSmtp = acc.direction === "outgoing" || acc.direction === "both";
              const canIncoming = acc.direction === "incoming" || acc.direction === "both";
              return (
                <div
                  key={acc.id}
                  className="rounded-2xl border border-border/60 bg-muted/15 p-4 transition-colors hover:border-primary/40"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="text-sm font-bold text-foreground truncate">{acc.label}</span>
                        {acc.is_default_outgoing && (
                          <Badge variant="default" className="text-[10px] gap-1 px-2 py-0.5 rounded-full">
                            <Star weight="fill" className="size-3" />
                            <span>{isRtl ? "پیش‌فرض ارسال" : "Default Outgoing"}</span>
                          </Badge>
                        )}
                        <Badge variant="secondary" className="text-[10px] px-2 py-0.5 rounded-full">
                          {purposeLabel(acc.purpose)}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded-full">
                          {directionLabel(acc.direction)}
                        </Badge>
                      </div>

                      <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="font-mono text-foreground" dir="ltr">
                          {acc.email}
                        </span>
                        {canSmtp && (
                          <span className="inline-flex items-center gap-1" dir="ltr">
                            <PaperPlaneTilt className="size-3.5 text-primary shrink-0" />
                            {acc.smtp_host ? `${acc.smtp_host}:${acc.smtp_port}` : isRtl ? "تنظیم نشده" : "SMTP unset"}
                            {acc.has_smtp_password && (
                              <Lock className="size-3 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </span>
                        )}
                        {canIncoming && (
                          <span className="inline-flex items-center gap-1" dir="ltr">
                            <Tray className="size-3.5 text-primary shrink-0" />
                            {acc.imap_host
                              ? `${acc.incoming_protocol.toUpperCase()} ${acc.imap_host}:${acc.imap_port}`
                              : isRtl
                                ? "تنظیم نشده"
                                : "Incoming unset"}
                            {acc.has_imap_password && (
                              <Lock className="size-3 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </span>
                        )}
                      </div>

                      {acc.last_test_status && (
                        <div className="flex items-center gap-1.5 text-[11px] pt-0.5">
                          {acc.last_test_status === "ok" ? (
                            <CheckCircle weight="fill" className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <WarningCircle weight="fill" className="size-3.5 text-destructive shrink-0" />
                          )}
                          <span
                            className={
                              acc.last_test_status === "ok"
                                ? "text-emerald-700 dark:text-emerald-400 truncate"
                                : "text-destructive truncate"
                            }
                          >
                            {acc.last_test_message}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center flex-wrap gap-2 shrink-0">
                      <Switch
                        checked={acc.is_enabled}
                        onCheckedChange={(checked) => handleToggleEnabled(acc, checked)}
                        aria-label={isRtl ? "فعال یا غیرفعال کردن حساب" : "Toggle account enabled"}
                      />
                      {canSmtp && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={testingId !== null}
                          onClick={() => {
                            setSmtpTestTarget(acc);
                            setSmtpTestRecipient("");
                          }}
                          className="h-8 rounded-xl text-xs gap-1"
                        >
                          <PaperPlaneTilt className="size-3.5" />
                          <span>{isRtl ? "تست SMTP" : "Test SMTP"}</span>
                        </Button>
                      )}
                      {canIncoming && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={testingId !== null}
                          onClick={() => handleTestIncoming(acc)}
                          className="h-8 rounded-xl text-xs gap-1"
                        >
                          {testingId === `in-${acc.id}` ? (
                            <SpinnerGap className="size-3.5 animate-spin" />
                          ) : (
                            <Tray className="size-3.5" />
                          )}
                          <span>{isRtl ? `تست ${acc.incoming_protocol.toUpperCase()}` : `Test ${acc.incoming_protocol.toUpperCase()}`}</span>
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(acc)}
                        className="size-8 rounded-xl"
                        aria-label={isRtl ? "ویرایش" : "Edit"}
                      >
                        <PencilSimple className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(acc)}
                        className="size-8 rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10"
                        aria-label={isRtl ? "حذف" : "Delete"}
                      >
                        <Trash className="size-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl p-0 overflow-hidden">
          <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/50">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <EnvelopeSimple weight="duotone" className="size-5 text-primary" />
              <span>
                {editing
                  ? isRtl
                    ? "ویرایش حساب ایمیل"
                    : "Edit Email Account"
                  : isRtl
                    ? "افزودن حساب ایمیل جدید"
                    : "Add Email Account"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isRtl
                ? "در صورت خالی گذاشتن فیلد رمز عبور در حالت ویرایش، رمز عبور فعلی حفظ می‌شود."
                : "Passwords are stored securely and never shown again. Leave blank while editing to keep the current password."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="flex flex-col">
            <div className="px-5 py-4 space-y-5 max-h-[65vh] overflow-y-auto">
              {/* General */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Globe className="size-3.5" />
                  <span>{isRtl ? "اطلاعات پایه" : "General"}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">
                      {isRtl ? "عنوان حساب" : "Account Label"} *
                    </label>
                    <Input
                      value={form.label}
                      onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                      placeholder={isRtl ? "مثال: ایمیل مارکتینگ" : "e.g. Marketing Inbox"}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">
                      {isRtl ? "نشانی ایمیل" : "Email Address"} *
                    </label>
                    <Input
                      type="email"
                      dir="ltr"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      placeholder="info@company.com"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">
                      {isRtl ? "کاربرد حساب" : "Purpose"}
                    </label>
                    <Combobox
                      options={purposeOptions}
                      value={form.purpose}
                      onChange={(val) => setForm((f) => ({ ...f, purpose: (val || "general") as EmailPurpose }))}
                      showSearch={false}
                      allowClear={false}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">
                      {isRtl ? "نوع استفاده" : "Direction"}
                    </label>
                    <Combobox
                      options={directionOptions}
                      value={form.direction}
                      onChange={(val) => setForm((f) => ({ ...f, direction: (val || "both") as EmailDirection }))}
                      showSearch={false}
                      allowClear={false}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <Switch
                      checked={form.is_enabled}
                      onCheckedChange={(checked) => setForm((f) => ({ ...f, is_enabled: checked }))}
                    />
                    <span>{isRtl ? "حساب فعال باشد" : "Enabled"}</span>
                  </label>
                  {showSmtpFields && (
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <Switch
                        checked={form.is_default_outgoing}
                        onCheckedChange={(checked) =>
                          setForm((f) => ({ ...f, is_default_outgoing: checked }))
                        }
                      />
                      <span>{isRtl ? "حساب پیش‌فرض ارسال ایمیل" : "Default Outgoing Sender"}</span>
                    </label>
                  )}
                </div>
              </div>

              {/* Outgoing SMTP */}
              {showSmtpFields && (
                <div className="space-y-3 pt-4 border-t border-border/50">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <PaperPlaneTilt className="size-3.5 text-primary" />
                    <span>{isRtl ? "تنظیمات ارسال (SMTP)" : "Outgoing Server (SMTP)"}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-medium text-foreground">
                        {isRtl ? "میزبان SMTP" : "SMTP Host"}
                      </label>
                      <Input
                        dir="ltr"
                        value={form.smtp_host}
                        onChange={(e) => setForm((f) => ({ ...f, smtp_host: e.target.value }))}
                        placeholder="mail.company.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        {isRtl ? "پورت SMTP" : "SMTP Port"}
                      </label>
                      <Input
                        dir="ltr"
                        type="number"
                        min={1}
                        max={65535}
                        value={form.smtp_port}
                        onChange={(e) => setForm((f) => ({ ...f, smtp_port: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        {isRtl ? "نام فرستنده" : "From Name"}
                      </label>
                      <Input
                        value={form.from_name}
                        onChange={(e) => setForm((f) => ({ ...f, from_name: e.target.value }))}
                        placeholder="Technical Support"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        {isRtl ? "نام کاربری SMTP" : "SMTP Username"}
                      </label>
                      <Input
                        dir="ltr"
                        value={form.smtp_username}
                        onChange={(e) => setForm((f) => ({ ...f, smtp_username: e.target.value }))}
                        placeholder="support@company.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-medium text-foreground">
                          {isRtl ? "رمز عبور SMTP" : "SMTP Password"}
                        </label>
                        {editing?.has_smtp_password && (
                          <Badge
                            variant="outline"
                            className="h-5 px-1.5 text-[10px] font-semibold gap-1 border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-full shrink-0"
                          >
                            <CheckCircle className="size-3" weight="fill" />
                            <span>
                              {isRtl ? "ذخیره شده" : "Saved"}
                              {editing.smtp_password_key_version ? ` (v${editing.smtp_password_key_version})` : ""}
                            </span>
                          </Badge>
                        )}
                      </div>
                      <div className="relative">
                        <Input
                          dir="ltr"
                          type="password"
                          autoComplete="new-password"
                          value={form.smtp_password}
                          onChange={(e) => setForm((f) => ({ ...f, smtp_password: e.target.value }))}
                          className={editing?.has_smtp_password ? "pe-9" : undefined}
                          placeholder={
                            editing?.has_smtp_password
                              ? isRtl
                                ? "•••••••• (برای تغییر، رمز جدید وارد کنید)"
                                : "•••••••• (enter new password to replace)"
                              : isRtl
                                ? "رمز عبور را وارد کنید"
                                : "Enter password"
                          }
                        />
                        {editing?.has_smtp_password && (
                          <CheckCircle
                            weight="fill"
                            className="size-4 text-emerald-600 dark:text-emerald-400 pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2"
                            aria-label={isRtl ? "رمز ذخیره شده است" : "Password saved"}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-6">
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <Switch
                        checked={form.smtp_use_tls}
                        onCheckedChange={(checked) =>
                          setForm((f) => ({ ...f, smtp_use_tls: checked, smtp_use_ssl: checked ? false : f.smtp_use_ssl }))
                        }
                      />
                      <span>STARTTLS</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <Switch
                        checked={form.smtp_use_ssl}
                        onCheckedChange={(checked) =>
                          setForm((f) => ({ ...f, smtp_use_ssl: checked, smtp_use_tls: checked ? false : f.smtp_use_tls }))
                        }
                      />
                      <span>SSL/TLS</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Incoming IMAP / POP3 */}
              {showIncomingFields && (
                <div className="space-y-3 pt-4 border-t border-border/50">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Tray className="size-3.5 text-primary" />
                    <span>{isRtl ? "تنظیمات دریافت (IMAP / POP3)" : "Incoming Mailbox (IMAP / POP3)"}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        {isRtl ? "پروتکل" : "Protocol"}
                      </label>
                      <Combobox
                        options={protocolOptions}
                        value={form.incoming_protocol}
                        onChange={(val) => {
                          const proto = (val || "imap") as IncomingProtocol;
                          setForm((f) => ({
                            ...f,
                            incoming_protocol: proto,
                            imap_port: proto === "pop3" ? "995" : "993",
                          }));
                        }}
                        showSearch={false}
                        allowClear={false}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        {isRtl ? "میزبان دریافتی" : "Incoming Host"}
                      </label>
                      <Input
                        dir="ltr"
                        value={form.imap_host}
                        onChange={(e) => setForm((f) => ({ ...f, imap_host: e.target.value }))}
                        placeholder="mail.company.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        {isRtl ? "پورت" : "Port"}
                      </label>
                      <Input
                        dir="ltr"
                        type="number"
                        min={1}
                        max={65535}
                        value={form.imap_port}
                        onChange={(e) => setForm((f) => ({ ...f, imap_port: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        {isRtl ? "پوشه (فقط IMAP)" : "Folder (IMAP)"}
                      </label>
                      <Input
                        dir="ltr"
                        value={form.imap_folder}
                        onChange={(e) => setForm((f) => ({ ...f, imap_folder: e.target.value }))}
                        placeholder="INBOX"
                        disabled={form.incoming_protocol === "pop3"}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        {isRtl ? "نام کاربری" : "Username"}
                      </label>
                      <Input
                        dir="ltr"
                        value={form.imap_username}
                        onChange={(e) => setForm((f) => ({ ...f, imap_username: e.target.value }))}
                        placeholder="info@company.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-medium text-foreground">
                          {isRtl ? "رمز عبور" : "Password"}
                        </label>
                        {editing?.has_imap_password && (
                          <Badge
                            variant="outline"
                            className="h-5 px-1.5 text-[10px] font-semibold gap-1 border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-full shrink-0"
                          >
                            <CheckCircle className="size-3" weight="fill" />
                            <span>
                              {isRtl ? "ذخیره شده" : "Saved"}
                              {editing.imap_password_key_version ? ` (v${editing.imap_password_key_version})` : ""}
                            </span>
                          </Badge>
                        )}
                      </div>
                      <div className="relative">
                        <Input
                          dir="ltr"
                          type="password"
                          autoComplete="new-password"
                          value={form.imap_password}
                          onChange={(e) => setForm((f) => ({ ...f, imap_password: e.target.value }))}
                          className={editing?.has_imap_password ? "pe-9" : undefined}
                          placeholder={
                            editing?.has_imap_password
                              ? isRtl
                                ? "•••••••• (برای تغییر، رمز جدید وارد کنید)"
                                : "•••••••• (enter new password to replace)"
                              : isRtl
                                ? "رمز عبور را وارد کنید"
                                : "Enter password"
                          }
                        />
                        {editing?.has_imap_password && (
                          <CheckCircle
                            weight="fill"
                            className="size-4 text-emerald-600 dark:text-emerald-400 pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2"
                            aria-label={isRtl ? "رمز ذخیره شده است" : "Password saved"}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <Switch
                      checked={form.imap_use_ssl}
                      onCheckedChange={(checked) => setForm((f) => ({ ...f, imap_use_ssl: checked }))}
                    />
                    <span>{isRtl ? "استفاده از SSL/TLS" : "Use SSL/TLS"}</span>
                  </label>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-1.5 pt-4 border-t border-border/50">
                <label className="text-xs font-medium text-foreground">
                  {isRtl ? "توضیحات" : "Notes"}
                </label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder={isRtl ? "یادداشت یا توضیحات تکمیلی..." : "Optional notes about this mailbox..."}
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/50 bg-muted/20">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
              >
                {isRtl ? "انصراف" : "Cancel"}
              </Button>
              <Button type="submit" size="sm" disabled={saving} className="gap-1.5">
                {saving && <SpinnerGap className="size-3.5 animate-spin" />}
                <span>{isRtl ? "ذخیره تنظیمات" : "Save Account"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SMTP Test Dialog */}
      <Dialog open={Boolean(smtpTestTarget)} onOpenChange={(open) => !open && setSmtpTestTarget(null)}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden">
          <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/50">
            <DialogTitle className="text-base font-bold">
              {isRtl ? "آزمایش اتصال SMTP" : "Test SMTP Connection"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isRtl
                ? `بررسی اتصال و احراز هویت برای ${smtpTestTarget?.email}. وارد کردن ایمیل گیرنده اختیاری است.`
                : `Verify login for ${smtpTestTarget?.email}. Entering a recipient sends a test email.`}
            </DialogDescription>
          </DialogHeader>
          <div className="px-5 py-4 space-y-2">
            <label className="text-xs font-medium text-foreground">
              {isRtl ? "ایمیل گیرنده تست (اختیاری)" : "Test Recipient Email (Optional)"}
            </label>
            <Input
              type="email"
              dir="ltr"
              value={smtpTestRecipient}
              onChange={(e) => setSmtpTestRecipient(e.target.value)}
              placeholder="name@company.com"
            />
          </div>
          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/50 bg-muted/20">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSmtpTestTarget(null)}
              disabled={testingId !== null}
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button type="button" size="sm" onClick={handleTestSmtp} disabled={testingId !== null} className="gap-1.5">
              {testingId !== null ? <SpinnerGap className="size-3.5 animate-spin" /> : <PaperPlaneTilt className="size-3.5" />}
              <span>{isRtl ? "اجرای تست" : "Run Test"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden">
          <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/50">
            <DialogTitle className="text-base font-bold text-destructive">
              {isRtl ? "حذف حساب ایمیل" : "Delete Email Account"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isRtl
                ? `آیا از حذف حساب «${deleteTarget?.label}» (${deleteTarget?.email}) مطمئن هستید؟`
                : `Are you sure you want to delete "${deleteTarget?.label}" (${deleteTarget?.email})?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/50 bg-muted/20">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button type="button" variant="destructive" size="sm" onClick={handleDelete} disabled={deleting} className="gap-1.5">
              {deleting && <SpinnerGap className="size-3.5 animate-spin" />}
              <span>{isRtl ? "حذف" : "Delete"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
