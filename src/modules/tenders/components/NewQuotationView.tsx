"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import {
  EnvelopeSimple,
  EnvelopeSimpleOpen,
  FolderOpen,
  FilePlus,
  MagnifyingGlass,
  Paperclip,
  Sparkle,
  UploadSimple,
  FilePdf,
  FileXls,
  FileDoc,
  FileZip,
  FileCode,
  X,
  CheckCircle,
  Folder,
  ListBullets,
  Eye,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { AttachmentPreviewPane } from "./AttachmentPreviewPane";
import { MLightCadViewerCanvas } from "@/modules/esp-drawing";
import { AiReviewProcessingDialog, type AiReviewPayload } from "./AiReviewProcessingDialog";
import {
  MOCK_MARKETING_EMAILS,
  type EmailAttachment,
  type MarketingEmail,
} from "../data/mock-marketing-emails";

interface DroppedFileItem {
  file: File;
  relativePath: string;
}

async function readAllDirectoryEntries(
  reader: FileSystemDirectoryReader
): Promise<FileSystemEntry[]> {
  const all: FileSystemEntry[] = [];
  while (true) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => {
      reader.readEntries(resolve, reject);
    });
    if (!batch.length) break;
    all.push(...batch);
  }
  return all;
}

async function collectEntries(
  entry: FileSystemEntry,
  parentPath = ""
): Promise<DroppedFileItem[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => {
      (entry as FileSystemFileEntry).file(resolve, reject);
    });
    const relativePath = parentPath ? `${parentPath}/${file.name}` : file.name;
    return [{ file, relativePath }];
  }
  if (entry.isDirectory) {
    const nextParent = parentPath ? `${parentPath}/${entry.name}` : entry.name;
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    const entries = await readAllDirectoryEntries(reader);
    const results: DroppedFileItem[] = [];
    for (const child of entries) {
      results.push(...(await collectEntries(child, nextParent)));
    }
    return results;
  }
  return [];
}

function AttachmentIcon({ type }: { type: EmailAttachment["type"] }) {
  switch (type) {
    case "pdf":
      return <FilePdf className="size-4 text-rose-500 shrink-0" weight="duotone" />;
    case "xlsx":
      return <FileXls className="size-4 text-emerald-600 shrink-0" weight="duotone" />;
    case "docx":
      return <FileDoc className="size-4 text-blue-600 shrink-0" weight="duotone" />;
    case "zip":
      return <FileZip className="size-4 text-amber-600 shrink-0" weight="duotone" />;
    default:
      return <FileCode className="size-4 text-muted-foreground shrink-0" weight="duotone" />;
  }
}

export function NewQuotationView() {
  const locale = useLocale();
  const isFa = locale === "fa";

  const [mode, setMode] = useState<"emails" | "manual">("emails");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEmailId, setSelectedEmailId] = useState<string>(
    MOCK_MARKETING_EMAILS[0]?.id ?? ""
  );
  const [selectedAttachmentId, setSelectedAttachmentId] = useState<string | null>(null);
  const READ_STORAGE_KEY = "esp-tenders-read-email-ids";
  const [readIds, setReadIds] = useState<Set<string>>(
    () =>
      new Set(
        MOCK_MARKETING_EMAILS.filter((e) => !e.unread).map((e) => e.id)
      )
  );
  useEffect(() => {
    try {
      const raw = localStorage.getItem(READ_STORAGE_KEY);
      if (!raw) return;
      const saved: unknown = JSON.parse(raw);
      if (Array.isArray(saved)) {
        setReadIds((prev) => {
          const next = new Set(prev);
          for (const id of saved) {
            if (typeof id === "string") next.add(id);
          }
          return next;
        });
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);
  const markAsRead = (id: string) => {
    setReadIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const isEmailUnread = (email: MarketingEmail) => !readIds.has(email.id);
  const unreadCount = MOCK_MARKETING_EMAILS.filter(isEmailUnread).length;

  // Manual quotation state
  const [manualTitle, setManualTitle] = useState("");
  const [manualClient, setManualClient] = useState("");
  const [manualRefCode, setManualRefCode] = useState("");
  const [manualLetterText, setManualLetterText] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [previewDxfFile, setPreviewDxfFile] = useState<{ name: string; file: File; fromDwg?: boolean } | null>(null);
  const [loadingPreviewIdx, setLoadingPreviewIdx] = useState<number | null>(null);
  const dwgCacheRef = useRef<Map<string, string>>(new Map());
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const filesInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);

  const uploadStats = useMemo(() => {
    const folders = new Set<string>();
    const extCounts = new Map<string, number>();

    for (const file of selectedFiles) {
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      const parts = rel.split("/").filter(Boolean);
      // Add every parent directory prefix (supports nested folders)
      if (parts.length > 1) {
        let accum = "";
        for (let i = 0; i < parts.length - 1; i++) {
          accum = accum ? `${accum}/${parts[i]}` : parts[i];
          folders.add(accum);
        }
      }
      const dotIdx = file.name.lastIndexOf(".");
      const ext =
        dotIdx > 0 && dotIdx < file.name.length - 1
          ? file.name.slice(dotIdx).toLowerCase()
          : isFa
            ? "بدون پسوند"
            : "(No Ext)";
      extCounts.set(ext, (extCounts.get(ext) ?? 0) + 1);
    }

    const breakdown = Array.from(extCounts.entries()).sort((a, b) => b[1] - a[1]);
    return {
      fileCount: selectedFiles.length,
      folderCount: folders.size,
      breakdown,
    };
  }, [selectedFiles, isFa]);

  const filteredEmails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return MOCK_MARKETING_EMAILS;
    return MOCK_MARKETING_EMAILS.filter(
      (e) =>
        e.subject.toLowerCase().includes(q) ||
        e.subjectFa.toLowerCase().includes(q) ||
        e.senderName.toLowerCase().includes(q) ||
        e.senderEmail.toLowerCase().includes(q) ||
        e.company.toLowerCase().includes(q) ||
        e.rfqCode.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const selectedEmail: MarketingEmail | null = useMemo(() => {
    return (
      filteredEmails.find((e) => e.id === selectedEmailId) ??
      filteredEmails[0] ??
      null
    );
  }, [filteredEmails, selectedEmailId]);

  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [aiDialogTitle, setAiDialogTitle] = useState("");
  const [aiDialogPayload, setAiDialogPayload] = useState<AiReviewPayload | null>(null);
  const [outputLanguage, setOutputLanguage] = useState<"en" | "fa">("en");

  const outputLangOptions: ComboboxOption[] = [
    { value: "en", label: isFa ? "انگلیسی (پیش‌فرض)" : "English (Default)" },
    { value: "fa", label: isFa ? "فارسی" : "Persian (فارسی)" },
  ];

  const handleAiReviewPlaceholder = (email: MarketingEmail, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setAiDialogTitle(
      isFa
        ? `بررسی هوشمند ${email.rfqCode} — ${email.company}`
        : `AI Review — ${email.rfqCode} (${email.company})`
    );
    setAiDialogPayload({
      source: "email",
      output_language: outputLanguage,
      rfq_code: email.rfqCode,
      company: email.company,
      subject: isFa ? email.subjectFa : email.subject,
      body_text: isFa ? email.bodyFa : email.body,
      files: email.attachments.map((att) => ({
        name: att.name,
        file_type: att.type,
      })),
    });
    setAiDialogOpen(true);
  };

  const addFilesDeduped = (incoming: File[]) => {
    if (incoming.length === 0) return;
    setSelectedFiles((prev) => {
      const keyOf = (f: File) =>
        `${(f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name}-${f.size}`;
      const seen = new Set(prev.map(keyOf));
      const next = [...prev];
      for (const f of incoming) {
        const key = keyOf(f);
        if (!seen.has(key)) {
          seen.add(key);
          next.push(f);
        }
      }
      return next;
    });
  };

  const handleFilesSelected = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    addFilesDeduped(Array.from(list));
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);

    const items = Array.from(e.dataTransfer.items || []);
    const entries = items
      .map((item) => item.webkitGetAsEntry?.())
      .filter((entry): entry is FileSystemEntry => Boolean(entry));

    if (entries.length > 0) {
      try {
        const collected: DroppedFileItem[] = [];
        for (const entry of entries) {
          collected.push(...(await collectEntries(entry)));
        }
        const filesWithPaths = collected.map(({ file, relativePath }) => {
          try {
            Object.defineProperty(file, "webkitRelativePath", {
              value: relativePath,
              configurable: true,
            });
          } catch {
            // Keep original File if webkitRelativePath is non-configurable
          }
          return file;
        });
        addFilesDeduped(filesWithPaths);
        if (filesWithPaths.length > 0) {
          toast.success(
            isFa
              ? `${filesWithPaths.length} فایل از پوشه/فایل‌های رهاشده اضافه شد.`
              : `Added ${filesWithPaths.length} file(s) from drop.`
          );
        }
        return;
      } catch {
        // Fallback to flat DataTransfer.files
      }
    }

    handleFilesSelected(e.dataTransfer.files);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualLetterText.trim() && selectedFiles.length === 0) {
      toast.error(
        isFa
          ? "لطفاً متن نامه درخواست را وارد کنید یا حداقل یک فایل انتخاب نمایید."
          : "Please enter the request letter or select at least one file."
      );
      return;
    }
    setAiDialogTitle(
      manualTitle.trim() ||
        manualRefCode.trim() ||
        (isFa ? "تحلیل هوشمند کوتیشن دستی" : "AI Review — Manual Quotation")
    );
    setAiDialogPayload({
      source: "manual",
      output_language: outputLanguage,
      rfq_code: manualRefCode.trim() || undefined,
      company: manualClient.trim() || undefined,
      subject: manualTitle.trim() || undefined,
      body_text: manualLetterText,
      files: selectedFiles.map((f) => ({
        name: f.name,
        relative_path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name,
        size_bytes: f.size,
        file_type: f.type || undefined,
      })),
      rawFiles: selectedFiles,
    });
    setAiDialogOpen(true);
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-5 animate-in fade-in duration-150">
      {/* Page Title & Description */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {isFa ? "ایندنت جدید" : "New Indent"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isFa
              ? "بررسی هوشمند پروژه و ثبت شماره Indent از ایمیل‌های مارکتینگ یا آپلود دستی مدارک"
              : "Review new project inquiries and issue an Indent Number from marketing emails or manual uploads"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              {isFa ? "زبان خروجی AI:" : "AI Output Language:"}
            </span>
            <div className="w-44">
              <Combobox
                options={outputLangOptions}
                value={outputLanguage}
                onChange={(v) => setOutputLanguage(v === "fa" ? "fa" : "en")}
                allowClear={false}
              />
            </div>
          </div>
          <Badge variant="outline" className="w-fit gap-1.5 text-xs font-medium h-9 px-3">
            <EnvelopeSimple className="size-3.5 text-primary" />
            {isFa
              ? `${unreadCount} ایمیل خوانده‌نشده`
              : `${unreadCount} Unread Inquiries`}
          </Badge>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <Tabs
        value={mode}
        onValueChange={(v) => setMode(v as "emails" | "manual")}
        className="w-full flex flex-col gap-4"
      >
        <TabsList className="w-fit">
          <TabsTrigger value="emails" className="gap-2">
            <EnvelopeSimple className="size-4" />
            {isFa ? "ایمیل‌های مارکتینگ" : "Marketing Emails"}
          </TabsTrigger>
          <TabsTrigger value="manual" className="gap-2">
            <FolderOpen className="size-4" />
            {isFa ? "ثبت دستی مدارک" : "Manual Entry"}
          </TabsTrigger>
        </TabsList>

        {/* MODE 1: OUTLOOK-STYLE MARKETING EMAILS */}
        <TabsContent value="emails" className="mt-0 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 xl:grid-cols-[440px_1fr] gap-4 items-start">
            {/* Left Panel: Compact Email Table */}
            <Card className="overflow-hidden p-0 gap-0 flex flex-col">
              <div className="p-3 border-b border-border flex items-center gap-2 justify-between bg-muted/20">
                <div className="relative flex-1 min-w-0">
                  <MagnifyingGlass className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isFa
                        ? "جستجو در فرستنده، موضوع یا کد RFQ..."
                        : "Search sender, subject, or RFQ..."
                    }
                    className="ps-9 h-9"
                  />
                </div>
                <span className="text-xs text-muted-foreground shrink-0">
                  {isFa
                    ? `${filteredEmails.length} ایمیل`
                    : `${filteredEmails.length} Emails`}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse table-fixed">
                  <thead>
                    <tr className="border-b border-border bg-muted/30 text-muted-foreground text-xs">
                      <th className="text-start font-medium py-2.5 px-3 w-[34%]">
                        {isFa ? "فرستنده / شرکت" : "Sender"}
                      </th>
                      <th className="text-start font-medium py-2.5 px-2.5 w-[52%]">
                        {isFa ? "موضوع / کد و تاریخ" : "Subject & RFQ"}
                      </th>
                      <th className="text-end font-medium py-2.5 px-2.5 w-[14%] whitespace-nowrap">
                        {isFa ? "AI" : "AI"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredEmails.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="py-10 text-center text-sm text-muted-foreground"
                        >
                          {isFa ? "ایمیلی پیدا نشد." : "No matching emails found."}
                        </td>
                      </tr>
                    ) : (
                      filteredEmails.map((email) => {
                        const isSelected = selectedEmail?.id === email.id;
                        const unread = isEmailUnread(email);
                        return (
                          <tr
                            key={email.id}
                            onClick={() => {
                              setSelectedEmailId(email.id);
                              setSelectedAttachmentId(null);
                              markAsRead(email.id);
                            }}
                            className={cn(
                              "cursor-pointer transition-colors hover:bg-muted/40",
                              isSelected && "bg-primary/5 hover:bg-primary/10"
                            )}
                          >
                            <td className="py-3 px-3 align-top">
                              <div className="flex items-start gap-2 min-w-0">
                                {unread ? (
                                  <EnvelopeSimple
                                    className="size-4 text-primary shrink-0 mt-0.5"
                                    weight="fill"
                                  />
                                ) : (
                                  <EnvelopeSimpleOpen className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                                )}
                                <div className="min-w-0">
                                  <div
                                    className={cn(
                                      "truncate text-xs text-foreground",
                                      unread ? "font-semibold" : "font-medium"
                                    )}
                                  >
                                    {email.company}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground truncate">
                                    {email.senderName}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3 px-2.5 align-top">
                              <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-mono">
                                  {email.rfqCode}
                                </Badge>
                                <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                                  {isFa ? email.receivedAtFa : email.receivedAt}
                                </span>
                                {email.attachments.length > 0 && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
                                    <Paperclip className="size-3" />
                                    {email.attachments.length}
                                  </span>
                                )}
                              </div>
                              <div
                                className={cn(
                                  "text-xs text-foreground line-clamp-1",
                                  unread ? "font-semibold" : "font-normal"
                                )}
                              >
                                {isFa ? email.subjectFa : email.subject}
                              </div>
                            </td>

                            <td className="py-3 px-2.5 align-top text-end whitespace-nowrap">
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                onClick={(e) => handleAiReviewPlaceholder(email, e)}
                                title={isFa ? "بررسی با هوش مصنوعی" : "Review with AI"}
                                aria-label={isFa ? "بررسی با هوش مصنوعی" : "Review with AI"}
                                className="size-8 border-primary/30 text-primary hover:bg-primary/10"
                              >
                                <Sparkle className="size-3.5" weight="duotone" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Right Panel: Outlook-Style Reading Pane */}
            <Card className="p-0 gap-0 overflow-hidden flex flex-col h-[calc(100dvh-230px)] min-h-[540px] max-h-[820px]">
              {!selectedEmail ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-10 text-muted-foreground gap-2">
                  <EnvelopeSimpleOpen className="size-10 opacity-40" />
                  <p className="text-sm">
                    {isFa
                      ? "یک ایمیل از جدول انتخاب کنید تا متن و پیوست‌های آن نمایش داده شود."
                      : "Select an email from the table to preview its contents and attachments."}
                  </p>
                </div>
              ) : (
                <>
                  {/* Reading Pane Header */}
                  <div className="p-4 border-b border-border space-y-3 bg-muted/15 shrink-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="text-xs">
                            {selectedEmail.rfqCode}
                          </Badge>
                          {selectedEmail.priority === "high" && (
                            <Badge variant="destructive" className="text-[11px]">
                              {isFa ? "فوری" : "High Priority"}
                            </Badge>
                          )}
                        </div>
                        <h2 className="text-base font-semibold text-foreground leading-snug">
                          {isFa ? selectedEmail.subjectFa : selectedEmail.subject}
                        </h2>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={(e) => handleAiReviewPlaceholder(selectedEmail, e)}
                        className="shrink-0 gap-1.5"
                      >
                        <Sparkle className="size-4" weight="duotone" />
                        {isFa ? "بررسی AI" : "AI Review"}
                      </Button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs text-muted-foreground">
                      <div>
                        <span className="font-medium text-foreground">
                          {selectedEmail.senderName}
                        </span>{" "}
                        <span>&lt;{selectedEmail.senderEmail}&gt;</span>
                      </div>
                      <span className="whitespace-nowrap">
                        {isFa ? selectedEmail.receivedAtFa : selectedEmail.receivedAt}
                      </span>
                    </div>
                  </div>

                  {/* Attachments Strip */}
                  {selectedEmail.attachments.length > 0 && (
                    <div className="px-4 py-3 border-b border-border bg-background space-y-2 shrink-0">
                      <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                        <Paperclip className="size-3.5" />
                        {isFa
                          ? `${selectedEmail.attachments.length} فایل پیوست`
                          : `${selectedEmail.attachments.length} Attachments`}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {selectedEmail.attachments.map((att) => {
                          const isAttActive = selectedAttachmentId === att.id;
                          return (
                            <Button
                              key={att.id}
                              type="button"
                              variant={isAttActive ? "default" : "outline"}
                              size="sm"
                              onClick={() =>
                                setSelectedAttachmentId((prev) =>
                                  prev === att.id ? null : att.id
                                )
                              }
                              className={cn(
                                "h-8 gap-2 px-2.5 text-xs font-normal",
                                isAttActive
                                  ? "ring-2 ring-primary/30"
                                  : "bg-muted/30 hover:bg-muted/60"
                              )}
                            >
                              <AttachmentIcon type={att.type} />
                              <span className="font-medium max-w-[180px] truncate">
                                {att.name}
                              </span>
                              <span
                                className={cn(
                                  "text-[11px]",
                                  isAttActive
                                    ? "text-primary-foreground/80"
                                    : "text-muted-foreground"
                                )}
                              >
                                {att.size}
                              </span>
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Email Body OR Inline Attachment Preview */}
                  {(() => {
                    const activeAttachment = selectedEmail.attachments.find(
                      (a) => a.id === selectedAttachmentId
                    );
                    if (activeAttachment) {
                      return (
                        <AttachmentPreviewPane
                          attachment={activeAttachment}
                          url={`/api/tenders/sample-attachment/${activeAttachment.id}`}
                          onBack={() => setSelectedAttachmentId(null)}
                        />
                      );
                    }
                    return (
                      <div
                        className="p-5 flex-1 min-h-0 overflow-y-scroll overscroll-contain text-sm text-foreground leading-7 whitespace-pre-line animate-in fade-in duration-150"
                        style={{ scrollbarGutter: "stable" }}
                      >
                        {isFa ? selectedEmail.bodyFa : selectedEmail.body}
                      </div>
                    );
                  })()}
                </>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* MODE 2: MANUAL QUOTATION ENTRY */}
        <TabsContent value="manual" className="mt-0 animate-in fade-in duration-150">
          <Card className="p-6 max-w-4xl">
            <form onSubmit={handleManualSubmit} className="flex flex-col gap-5">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-foreground">
                  {isFa ? "ثبت دستی مدارک" : "Manual Entry"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {isFa
                    ? "یادداشت یا متن پیام و فایل‌های مدارک را اضافه کنید؛ هوش مصنوعی بقیه اطلاعات را خودکار استخراج می‌کند."
                    : "Add a note or message and upload your documents — AI extracts all project and customer details automatically."}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  {isFa ? "یادداشت / پیام" : "Note / Message"}
                </label>
                <Textarea
                  value={manualLetterText}
                  onChange={(e) => setManualLetterText(e.target.value)}
                  rows={6}
                  placeholder={
                    isFa
                      ? "یادداشت یا متن پیام مربوط به پروژه را اینجا بنویسید..."
                      : "Write a note or paste the message here..."
                  }
                />
              </div>

              {/* Folder & Files Upload Zone */}
              <div className="space-y-2.5">
                <label className="text-sm font-medium text-foreground">
                  {isFa ? "پوشه یا فایل‌های مدارک" : "Document Folder / Files"}
                </label>

                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  // @ts-expect-error webkitdirectory is standard in Chromium browsers
                  webkitdirectory=""
                  className="hidden"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
                <input
                  ref={filesInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />

                <div
                  onDragEnter={handleDragEnter}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    "rounded-xl border border-dashed p-6 flex flex-col items-center justify-center text-center gap-3 transition-colors duration-150",
                    isDragOver
                      ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                      : "border-border bg-muted/20 hover:border-primary/40"
                  )}
                >
                  <div
                    className={cn(
                      "size-11 rounded-xl bg-background border flex items-center justify-center transition-colors",
                      isDragOver ? "border-primary text-primary" : "border-border"
                    )}
                  >
                    <UploadSimple className="size-5 text-primary" weight="duotone" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">
                      {isDragOver
                        ? isFa
                          ? "پوشه یا فایل‌ها را اینجا رها کنید..."
                          : "Drop folder or files here..."
                        : isFa
                          ? "پوشه کامل یا فایل‌های استعلام را اینجا بکشید و رها کنید یا انتخاب نمایید"
                          : "Drag & drop a complete folder or files here, or select below"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PDF, DWG, DXF, XLSX, DOCX, ZIP, RAR
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => folderInputRef.current?.click()}
                    >
                      <FolderOpen className="size-4" />
                      {isFa ? "انتخاب پوشه کامل" : "Select Folder"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => filesInputRef.current?.click()}
                    >
                      <FilePlus className="size-4" />
                      {isFa ? "انتخاب فایل‌ها" : "Select Files"}
                    </Button>
                  </div>
                </div>

                {selectedFiles.length > 0 && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                          <Paperclip className="size-3.5 text-primary" />
                          {isFa
                            ? `${uploadStats.fileCount} فایل`
                            : `${uploadStats.fileCount} Files`}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                          <Folder className="size-3.5 text-primary" weight="duotone" />
                          {isFa
                            ? `${uploadStats.folderCount} فولدر`
                            : `${uploadStats.folderCount} Folders`}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1.5 text-xs"
                        onClick={() => setDetailsDialogOpen(true)}
                      >
                        <ListBullets className="size-3.5" />
                        {isFa ? "جزئیات" : "Details"}
                      </Button>
                    </div>

                    <div className="rounded-lg border border-border divide-y divide-border max-h-48 overflow-y-auto">
                    {selectedFiles.map((file, idx) => {
                      const lowerName = file.name.toLowerCase();
                      const isDxf = lowerName.endsWith(".dxf");
                      const isDwg = lowerName.endsWith(".dwg");
                      const canPreviewCad = isDxf || isDwg;
                      const isConvertingThis = loadingPreviewIdx === idx;
                      return (
                        <div
                          key={`${file.name}-${idx}`}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Paperclip className="size-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate font-medium text-foreground">
                              {(file as File & { webkitRelativePath?: string }).webkitRelativePath ||
                                file.name}
                            </span>
                            <span className="text-muted-foreground shrink-0 tabular-nums">
                              {(file.size / 1024).toFixed(0)} KB
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {canPreviewCad && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-6 text-primary hover:text-primary"
                                title={
                                  isDwg
                                    ? isFa
                                      ? "تبدیل DWG به DXF و پیش‌نمایش"
                                      : "Convert DWG to DXF & Preview"
                                    : isFa
                                      ? "پیش‌نمایش DXF"
                                      : "Preview DXF"
                                }
                                aria-label={
                                  isDwg
                                    ? isFa
                                      ? "تبدیل DWG به DXF و پیش‌نمایش"
                                      : "Convert DWG to DXF & Preview"
                                    : isFa
                                      ? "پیش‌نمایش DXF"
                                      : "Preview DXF"
                                }
                                disabled={loadingPreviewIdx !== null}
                                onClick={async () => {
                                  setLoadingPreviewIdx(idx);
                                  try {
                                    if (isDxf) {
                                      setPreviewDxfFile({ name: file.name, file });
                                      return;
                                    }

                                    // DWG -> DXF via server converter (cached per file signature)
                                    const cacheKey = `${file.name}:${file.size}:${file.lastModified}`;
                                    const dxfName = file.name.replace(/\.dwg$/i, ".dxf");
                                    const cached = dwgCacheRef.current.get(cacheKey);
                                    if (cached) {
                                      setPreviewDxfFile({
                                        name: file.name,
                                        file: new File([cached], dxfName, { type: "application/dxf" }),
                                        fromDwg: true,
                                      });
                                      return;
                                    }

                                    const fd = new FormData();
                                    fd.append("file", file);
                                    const res = await fetchWithTimeout("/api/tenders/dwg-to-dxf", {
                                      method: "POST",
                                      body: fd,
                                    }, 60000);
                                    const data = await res.json().catch(() => ({}));
                                    if (!res.ok || !data?.ok || !data?.dxfText) {
                                      throw new Error(data?.error || `HTTP ${res.status}`);
                                    }
                                    dwgCacheRef.current.set(cacheKey, data.dxfText);
                                    setPreviewDxfFile({
                                      name: file.name,
                                      file: new File([data.dxfText], dxfName, { type: "application/dxf" }),
                                      fromDwg: true,
                                    });
                                  } catch (err: any) {
                                    toast.error(
                                      err?.message ||
                                        (isFa
                                          ? isDwg
                                            ? "تبدیل فایل DWG به DXF ناموفق بود"
                                            : "خطا در خواندن فایل DXF"
                                          : isDwg
                                            ? "Failed to convert DWG to DXF"
                                            : "Failed to read DXF file")
                                    );
                                  } finally {
                                    setLoadingPreviewIdx(null);
                                  }
                                }}
                              >
                                {isConvertingThis ? (
                                  <span className="size-3.5 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                                ) : (
                                  <Eye className="size-3.5" />
                                )}
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-6"
                              onClick={() => handleRemoveFile(idx)}
                              aria-label={isFa ? "حذف فایل" : "Remove file"}
                            >
                              <X className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  </>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setManualTitle("");
                    setManualClient("");
                    setManualRefCode("");
                    setManualLetterText("");
                    setSelectedFiles([]);
                  }}
                >
                  {isFa ? "پاک کردن فرم" : "Clear Form"}
                </Button>
                <Button type="submit" className="gap-2">
                  <Sparkle className="size-4" weight="duotone" />
                  {isFa ? "بررسی AI" : "AI Review"}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>
      </Tabs>

      <AiReviewProcessingDialog
        open={aiDialogOpen}
        onOpenChange={setAiDialogOpen}
        title={aiDialogTitle}
        payload={aiDialogPayload}
      />

      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden gap-0">
          <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/50">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <ListBullets className="size-5 text-primary" />
              <span>{isFa ? "جزئیات فایل‌ها بر اساس پسوند" : "File Breakdown by Extension"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isFa
                ? `مجموع: ${uploadStats.fileCount} فایل در ${uploadStats.folderCount} فولدر`
                : `Total: ${uploadStats.fileCount} files across ${uploadStats.folderCount} folders`}
            </DialogDescription>
          </DialogHeader>
          <div className="px-5 py-4 max-h-72 overflow-y-auto">
            <div className="rounded-lg border border-border divide-y divide-border">
              {uploadStats.breakdown.map(([ext, count]) => (
                <div
                  key={ext}
                  className="px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span className="font-mono font-semibold text-foreground uppercase" dir="ltr">
                    {ext}
                  </span>
                  <Badge variant="secondary" className="font-mono text-[11px] px-2 py-0.5">
                    {count}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/50 bg-muted/20">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDetailsDialogOpen(false)}
            >
              {isFa ? "بستن" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(previewDxfFile)}
        onOpenChange={(open) => {
          if (!open) setPreviewDxfFile(null);
        }}
      >
        <DialogContent className="max-w-5xl w-[92vw] h-[82vh] p-0 overflow-hidden flex flex-col gap-0 rounded-2xl">
          <DialogHeader className="px-5 py-3.5 border-b border-border/60 shrink-0">
            <DialogTitle className="text-sm font-semibold flex items-center gap-2 pe-8">
              <FileCode className="size-4 text-primary shrink-0" />
              <span className="truncate" dir="ltr">
                {previewDxfFile?.name}
              </span>
              <Badge variant="secondary" className="text-[10px] shrink-0" dir="ltr">
                {previewDxfFile?.fromDwg ? "DWG → DXF" : "DXF"}
              </Badge>
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isFa
                ? "پیش‌نمایش برداری فایل DXF بارگذاری‌شده"
                : "Vector preview of the uploaded DXF file"}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-hidden">
            {previewDxfFile && (
              <MLightCadViewerCanvas
                source={previewDxfFile.file}
                fileName={previewDxfFile.file.name}
                className="h-full w-full"
              />
            )}
          </div>
          <DialogFooter className="mx-0 mb-0 px-5 py-3 border-t border-border/50 bg-muted/20 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewDxfFile(null)}
            >
              {isFa ? "بستن" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
