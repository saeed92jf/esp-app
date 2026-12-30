// src/modules/project-gallery/components/GalleryUploadDialog.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { WarningCircle as AlertCircle, CheckCircle as CheckCircle2, Cube, SpinnerGap as Loader2, ArrowsClockwise as RefreshCw, CloudArrowUp as UploadCloud, VideoCamera, X } from "@phosphor-icons/react";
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
import { Combobox } from "@/components/ui/combobox";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { projectGalleryService } from "../services/gallery.service";
import { buildCategoryTreeOptions } from "../utils/photo-metadata";
import type { SimplifiedProject } from "@/modules/projects/types/simplified-projects.types";
import type { GalleryCategory, GalleryPhoto, GalleryScope } from "../types/gallery.types";

interface QueuedFile {
  id: string;
  file: File;
  kind: "image" | "model3d" | "video";
  previewUrl: string;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
}

const MAX_3D_BYTES = 50 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

function classifyUploadFile(file: File): "image" | "model3d" | "video" | null {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".glb") || lower.endsWith(".gltf")) return "model3d";
  if (lower.endsWith(".mp4") || lower.endsWith(".webm")) return "video";
  if (file.type.startsWith("image/")) return "image";
  return null;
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
    const items: QueuedFile[] = [];
    let rejected = 0;
    for (const file of Array.from(filesList)) {
      const kind = classifyUploadFile(file);
      if (!kind) {
        rejected++;
        continue;
      }
      if (kind === "model3d" && file.size > MAX_3D_BYTES) {
        toast.error(isRtl ? `${file.name}: حداکثر حجم مدل سه‌بعدی ۵۰ مگابایت است` : `${file.name}: Max 3D model size is 50 MB`);
        continue;
      }
      if (kind === "video" && file.size > MAX_VIDEO_BYTES) {
        toast.error(isRtl ? `${file.name}: حداکثر حجم ویدیو ۱۰۰ مگابایت است` : `${file.name}: Max video size is 100 MB`);
        continue;
      }
      items.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        kind,
        previewUrl: kind === "image" ? URL.createObjectURL(file) : "",
        status: "pending",
      });
    }
    if (items.length === 0) {
      if (rejected > 0) toast.error(t("upload.invalidFileType"));
      return;
    }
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
                accept="image/*,.glb,.gltf,.mp4,.webm,model/gltf-binary,model/gltf+json,video/mp4,video/webm"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <UploadCloud className="size-8 mx-auto text-primary/70 mb-2" />
              <p className="text-xs font-semibold text-foreground">{t("upload.dropzoneTitle")}</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {isRtl
                  ? "تصاویر، مدل‌های سه‌بعدی (GLB/GLTF · حداکثر ۵۰MB) و ویدیو (MP4/WEBM · حداکثر ۱۰۰MB)"
                  : "Images, 3D Models (GLB/GLTF · Max 50 MB), and Videos (MP4/WEBM · Max 100 MB)"}
              </p>
            </div>

            {/* Preview Strip */}
            {queue.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {queue.map((item) => (
                  <div
                    key={item.id}
                    className="relative aspect-square rounded-lg overflow-hidden border border-border bg-muted/40"
                  >
                    {item.kind === "model3d" ? (
                      <div className="flex size-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 p-1.5 text-center text-sky-200">
                        <Cube className="size-6" weight="duotone" />
                        <span className="w-full truncate font-mono text-[9px]">{item.file.name}</span>
                      </div>
                    ) : item.kind === "video" ? (
                      <div className="flex size-full flex-col items-center justify-center gap-1 bg-slate-950 p-1.5 text-center text-sky-200">
                        <VideoCamera className="size-6" weight="duotone" />
                        <span className="w-full truncate font-mono text-[9px]">{item.file.name}</span>
                      </div>
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className={cn("size-full", scope === "project" ? "object-cover" : "object-contain p-1")}
                      />
                    )}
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
                  <Combobox
                    value={projectId}
                    onChange={setProjectId}
                    disabled={Boolean(lockedProjectId)}
                    allowClear={false}
                    placeholder={t("upload.selectProject")}
                    triggerClassName="h-9 text-xs"
                    options={projects.map((p) => ({
                      value: p.id,
                      label: p.espNumber ? `${p.espNumber} — ${p.name}` : p.name,
                    }))}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{t("fields.category")} *</Label>
                <Combobox
                  value={categoryId}
                  onChange={setCategoryId}
                  allowClear={false}
                  triggerClassName="h-9 text-xs"
                  options={buildCategoryTreeOptions(categories, isRtl).map(({ category: c, pathLabel }) => ({
                    value: c.id,
                    label: pathLabel,
                  }))}
                />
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
