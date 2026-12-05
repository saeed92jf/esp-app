// src/modules/project-gallery/components/GalleryUploadDialog.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, UploadCloud, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { projectGalleryService } from "../services/gallery.service";
import { buildCategoryTreeOptions } from "../utils/photo-metadata";
import type { SimplifiedProject } from "@/modules/projects/types/simplified-projects.types";
import type { GalleryCategory, GalleryPhoto, GalleryScope } from "../types/gallery.types";

interface QueuedFile {
  id: string;
  file: File;
  previewUrl: string;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
}

interface GalleryUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scope: GalleryScope;
  projects: SimplifiedProject[];
  categories: GalleryCategory[];
  defaultProjectId?: string;
  lockedProjectId?: string;
  onUploaded: (photos: GalleryPhoto[]) => void;
}

export function GalleryUploadDialog({
  open,
  onOpenChange,
  scope,
  projects,
  categories,
  defaultProjectId = "",
  lockedProjectId,
  onUploaded,
}: GalleryUploadDialogProps) {
  const t = useTranslations("ProjectGallery");
  const locale = useLocale();
  const isRtl = locale === "fa";

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [projectId, setProjectId] = useState(lockedProjectId || defaultProjectId || "");
  const [categoryId, setCategoryId] = useState("cat-general");
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [captureDate, setCaptureDate] = useState("");
  const [description, setDescription] = useState("");
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (open) {
      setProjectId(lockedProjectId || defaultProjectId || projects[0]?.id || "");
      setCategoryId(categories[0]?.id || "cat-general");
      setProgress(0);
    }
  }, [open, lockedProjectId, defaultProjectId, projects, categories]);

  useEffect(() => {
    return () => {
      queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
    };
  }, [queue]);

  const addFiles = (filesList: FileList | File[]) => {
    const incoming = Array.from(filesList).filter((f) => f.type.startsWith("image/"));
    if (incoming.length === 0) {
      toast.error(t("upload.invalidFileType"));
      return;
    }
    const items: QueuedFile[] = incoming.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      status: "pending",
    }));
    setQueue((prev) => [...prev, ...items]);
  };

  const removeQueuedFile = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((x) => x.id !== id);
    });
  };

  const runUpload = async (targetItems: QueuedFile[]) => {
    if (scope === "project" && !projectId) {
      toast.error(t("upload.selectProjectError"));
      return;
    }
    if (targetItems.length === 0) {
      toast.error(t("upload.selectFilesError"));
      return;
    }

    setIsUploading(true);
    setProgress(5);
    setQueue((prev) =>
      prev.map((item) =>
        targetItems.some((tItem) => tItem.id === item.id)
          ? { ...item, status: "uploading", error: undefined }
          : item
      )
    );

    try {
      const uploaded = await projectGalleryService.uploadPhotos(
        {
          scope,
          project_id: scope === "project" ? projectId : undefined,
          category_id: categoryId,
          title: title.trim() || undefined,
          description: description.trim() || undefined,
          tags: tags.trim() || undefined,
          capture_date: captureDate || undefined,
          files: targetItems.map((i) => i.file),
        },
        (pct) => setProgress(pct)
      );

      setQueue((prev) =>
        prev.map((item) =>
          targetItems.some((tItem) => tItem.id === item.id)
            ? { ...item, status: "done" }
            : item
        )
      );
      toast.success(t("upload.success"));
      onUploaded(uploaded);
      setQueue([]);
      setTitle("");
      setTags("");
      setCaptureDate("");
      setDescription("");
      onOpenChange(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("upload.failed");
      setQueue((prev) =>
        prev.map((item) =>
          targetItems.some((tItem) => tItem.id === item.id)
            ? { ...item, status: "error", error: msg }
            : item
        )
      );
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pending = queue.filter((q) => q.status !== "done");
    runUpload(pending);
  };

  const failedItems = queue.filter((q) => q.status === "error");

  return (
    <Dialog open={open} onOpenChange={(next) => !isUploading && onOpenChange(next)}>
      <DialogContent className="sm:max-w-2xl p-0 gap-0 overflow-hidden bg-card border-border rounded-2xl">
        <DialogHeader className="p-4 sm:p-5 border-b border-border/70 bg-muted/20 text-start">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <UploadCloud className="size-4.5 text-primary" />
            <span>{t("upload.dialogTitle")}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t("upload.dialogSubtitle")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="p-4 sm:p-5 space-y-4 max-h-[70dvh] overflow-y-auto text-start">
            {/* Drag & Drop Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors",
                isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/20"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <UploadCloud className="size-8 mx-auto text-primary/70 mb-2" />
              <p className="text-xs font-semibold text-foreground">{t("upload.dropzoneTitle")}</p>
              <p className="text-[11px] text-muted-foreground mt-1">{t("upload.dropzoneHint")}</p>
            </div>

            {/* Preview Strip */}
            {queue.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {queue.map((item) => (
                  <div
                    key={item.id}
                    className="relative aspect-square rounded-lg overflow-hidden border border-border bg-muted/40"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.previewUrl} alt={item.file.name} className="size-full object-cover" />
                    {item.status === "error" && (
                      <div className="absolute inset-0 bg-destructive/70 flex items-center justify-center text-white" title={item.error}>
                        <AlertCircle className="size-5" />
                      </div>
                    )}
                    {item.status === "done" && (
                      <div className="absolute inset-0 bg-emerald-600/60 flex items-center justify-center text-white">
                        <CheckCircle2 className="size-5" />
                      </div>
                    )}
                    {!isUploading && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => removeQueuedFile(item.id)}
                        className="absolute top-1 end-1 size-5 rounded-full bg-black/60 text-white hover:bg-black/80"
                      >
                        <X className="size-3" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Metadata Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {scope === "project" && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{t("fields.project")} *</Label>
                  <Select
                    value={projectId}
                    onValueChange={setProjectId}
                    disabled={Boolean(lockedProjectId)}
                  >
                    <SelectTrigger className="w-full h-9 text-xs">
                      <SelectValue placeholder={t("upload.selectProject")} />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id} className="text-xs">
                          {p.espNumber ? `${p.espNumber} — ${p.name}` : p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{t("fields.category")} *</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="w-full h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {buildCategoryTreeOptions(categories, isRtl).map(({ category: c, pathLabel }) => (
                      <SelectItem key={c.id} value={c.id} className="text-xs">
                        {pathLabel}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{t("fields.title")}</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("upload.titlePlaceholder")}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{t("fields.captureDate")}</Label>
                <Input
                  type="date"
                  value={captureDate}
                  onChange={(e) => setCaptureDate(e.target.value)}
                  className="h-9 text-xs"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-medium">{t("fields.tags")}</Label>
                <Input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder={t("upload.tagsPlaceholder")}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-medium">{t("fields.description")}</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder={t("upload.descriptionPlaceholder")}
                  className="text-xs resize-none"
                />
              </div>
            </div>

            {isUploading && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{t("upload.uploading")}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/70 bg-muted/10 flex items-center justify-between gap-2">
            {failedItems.length > 0 && !isUploading ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => runUpload(failedItems)}
                className="rounded-xl text-xs gap-1.5"
              >
                <RefreshCw className="size-3.5" />
                <span>{t("upload.retryFailed")}</span>
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploading}
                onClick={() => onOpenChange(false)}
                className="rounded-xl text-xs"
              >
                {t("actions.cancel")}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isUploading || queue.length === 0}
                className="rounded-xl text-xs gap-1.5"
              >
                {isUploading && <Loader2 className="size-3.5 animate-spin" />}
                <span>{t("upload.submit")}</span>
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
