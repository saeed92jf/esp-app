'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import {
  Check,
  Cube,
  PencilSimple,
  Trash,
  UploadSimple,
  VideoCamera,
  X,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { fetchWithTimeout } from '@/lib/fetch-with-timeout';
import { getAuthToken } from '@/lib/auth/token-storage';
import { emitSyncEvent } from '@/lib/realtime-sync';
import { cn } from '@/lib/utils';
import type {
  ESPProductAssets,
  ESPProductExtraMediaItem,
  ProductAssetKind,
} from '../types';
import {
  formatAssetSize,
  getFileExtLower,
  PRODUCT_ASSET_RULES,
  validateProductAssetFileClient,
} from '../utils/product-assets';

interface ProductMediaAssetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productSlug: string;
  productName: string;
  kind: ProductAssetKind;
  assets: ESPProductAssets;
  onChanged: (next: ESPProductAssets) => void;
}

export function ProductMediaAssetDialog({
  open,
  onOpenChange,
  productSlug,
  productName,
  kind,
  assets,
  onChanged,
}: ProductMediaAssetDialogProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';
  const is3D = kind === 'model3d';
  const rule = PRODUCT_ASSET_RULES[kind];
  const items = is3D ? assets.models3d : assets.videos;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSelectedFile(null);
      setNewTitle('');
      setUploadProgress(0);
      setEditingId(null);
      setEditingTitle('');
      setIsDragOver(false);
    }
  }, [open, kind]);

  const handlePickFile = (file: File | undefined) => {
    if (!file) return;
    const err = validateProductAssetFileClient(file, kind, isFa);
    if (err) {
      toast.error(err);
      return;
    }
    setSelectedFile(file);
    const ext = getFileExtLower(file.name);
    const defaultTitle = file.name.slice(0, Math.max(0, file.name.length - ext.length)).trim();
    setNewTitle(defaultTitle || file.name);
  };

  const handleUpload = () => {
    if (!selectedFile || uploading) return;
    const err = validateProductAssetFileClient(selectedFile, kind, isFa);
    if (err) {
      toast.error(err);
      return;
    }

    const form = new FormData();
    form.append('kind', kind);
    form.append('title', newTitle.trim());
    form.append('file', selectedFile);

    setUploading(true);
    setUploadProgress(0);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/products/${encodeURIComponent(productSlug)}/assets`);
    xhr.timeout = 120000;
    const token = getAuthToken();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = () => {
      setUploading(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as { assets: ESPProductAssets };
          onChanged(data.assets);
          emitSyncEvent('product-media', { entityId: productSlug, action: 'update' });
          emitSyncEvent('gallery', { entityId: productSlug, action: 'create' });
          toast.success(
            isFa
              ? is3D ? 'مدل سه‌بعدی با موفقیت آپلود شد' : 'ویدیو با موفقیت آپلود شد'
              : is3D ? '3D model uploaded successfully' : 'Video uploaded successfully',
          );
          setSelectedFile(null);
          setNewTitle('');
          setUploadProgress(0);
        } catch {
          toast.error(isFa ? 'پاسخ نامعتبر از سرور' : 'Invalid server response');
        }
      } else {
        let msg = isFa ? 'آپلود ناموفق بود' : 'Upload failed';
        try {
          const parsed = JSON.parse(xhr.responseText) as { error?: string };
          if (parsed?.error) msg = parsed.error;
        } catch {}
        toast.error(msg);
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      toast.error(isFa ? 'خطای شبکه هنگام آپلود' : 'Network error during upload');
    };
    xhr.ontimeout = () => {
      setUploading(false);
      toast.error(isFa ? 'زمان آپلود به پایان رسید؛ دوباره تلاش کنید' : 'Upload timed out. Please try again.');
    };

    xhr.send(form);
  };

  const handleRename = async (item: ESPProductExtraMediaItem) => {
    const clean = editingTitle.trim();
    if (!clean) return;
    setBusyId(item.id);
    try {
      const token = getAuthToken();
      const res = await fetchWithTimeout(
        `/api/products/${encodeURIComponent(productSlug)}/assets`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ id: item.id, title: clean }),
        },
        20000,
      );
      const json = (await res.json()) as { assets?: ESPProductAssets; error?: string };
      if (!res.ok || !json.assets) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      onChanged(json.assets);
      emitSyncEvent('product-media', { entityId: productSlug, action: 'update' });
      emitSyncEvent('gallery', { entityId: item.id, action: 'update' });
      setEditingId(null);
      setEditingTitle('');
      toast.success(isFa ? 'نام فایل به‌روزرسانی شد' : 'Asset title updated');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : isFa ? 'خطا در ویرایش نام' : 'Failed to rename');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: ESPProductExtraMediaItem) => {
    setBusyId(item.id);
    try {
      const token = getAuthToken();
      const res = await fetchWithTimeout(
        `/api/products/${encodeURIComponent(productSlug)}/assets?id=${encodeURIComponent(item.id)}`,
        {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
        20000,
      );
      const json = (await res.json()) as { assets?: ESPProductAssets; error?: string };
      if (!res.ok || !json.assets) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      onChanged(json.assets);
      emitSyncEvent('product-media', { entityId: productSlug, action: 'delete' });
      emitSyncEvent('gallery', { entityId: item.id, action: 'delete' });
      toast.success(isFa ? 'فایل حذف شد' : 'Asset removed');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : isFa ? 'خطا در حذف فایل' : 'Failed to delete');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] w-[94vw] max-w-2xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border/70 px-5 py-4">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            {is3D ? (
              <Cube className="h-5 w-5 text-primary" />
            ) : (
              <VideoCamera className="h-5 w-5 text-primary" />
            )}
            <span>
              {isFa
                ? is3D
                  ? `مدیریت مدل‌های سه‌بعدی — ${productName}`
                  : `مدیریت ویدیوها — ${productName}`
                : is3D
                  ? `Manage 3D Models — ${productName}`
                  : `Manage Videos — ${productName}`}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isFa ? rule.maxLabelFa : rule.maxLabelEn}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Upload Zone */}
          <div className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                handlePickFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors',
                isDragOver
                  ? 'border-primary bg-primary/5'
                  : 'border-border/80 bg-background/60 hover:border-primary/50',
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={rule.accept}
                className="hidden"
                onChange={(e) => {
                  handlePickFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <UploadSimple className="h-6 w-6 text-primary" />
              <div className="text-xs font-medium text-foreground">
                {selectedFile
                  ? selectedFile.name
                  : isFa
                    ? 'فایل را اینجا رها کنید یا برای انتخاب کلیک کنید'
                    : 'Drop file here or click to browse'}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <Badge variant="outline" className="text-[10px]">
                  {isFa ? rule.maxLabelFa : rule.maxLabelEn}
                </Badge>
                {selectedFile && (
                  <Badge variant="secondary" dir="ltr" className="font-mono text-[10px] tabular-nums">
                    {formatAssetSize(selectedFile.size)}
                  </Badge>
                )}
              </div>
            </div>

            {selectedFile && (
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">
                    {isFa ? 'عنوان نمایشی' : 'Display Title'}
                  </Label>
                  <Input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    maxLength={120}
                    className="h-9 text-xs bg-background"
                  />
                </div>
                {uploading && (
                  <div className="space-y-1">
                    <Progress value={uploadProgress} className="h-1.5" />
                    <div className="text-end font-mono text-[10px] text-muted-foreground tabular-nums">
                      {uploadProgress}%
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={uploading}
                    onClick={() => {
                      setSelectedFile(null);
                      setNewTitle('');
                    }}
                  >
                    {isFa ? 'لغو انتخاب' : 'Clear'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    loading={uploading}
                    onClick={handleUpload}
                    className="gap-1.5"
                  >
                    {!uploading && <UploadSimple className="h-3.5 w-3.5" />}
                    <span>
                      {uploading
                        ? isFa ? 'در حال آپلود...' : 'Uploading...'
                        : isFa ? 'آپلود فایل' : 'Upload File'}
                    </span>
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Existing Items */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-foreground">
              {isFa
                ? `فایل‌های آپلودشده (${items.length})`
                : `Uploaded Files (${items.length})`}
            </div>
            {items.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/70 p-6 text-center text-xs text-muted-foreground">
                {isFa
                  ? is3D ? 'هنوز مدل سه‌بعدی آپلود نشده است.' : 'هنوز ویدیویی آپلود نشده است.'
                  : is3D ? 'No 3D models uploaded yet.' : 'No videos uploaded yet.'}
              </div>
            ) : (
              <ScrollArea className="max-h-56 pr-1">
                <div className="space-y-2">
                  {items.map((item) => {
                    const isEditing = editingId === item.id;
                    const ext = getFileExtLower(item.fileName).replace('.', '').toUpperCase();
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-2.5 rounded-lg border border-border/70 bg-background p-2.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border/60 bg-muted/40 text-primary">
                          {is3D ? <Cube className="h-4 w-4" /> : <VideoCamera className="h-4 w-4" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          {isEditing ? (
                            <Input
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              maxLength={120}
                              className="h-7 text-xs"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleRename(item);
                                if (e.key === 'Escape') {
                                  setEditingId(null);
                                  setEditingTitle('');
                                }
                              }}
                              autoFocus
                            />
                          ) : (
                            <>
                              <div className="truncate text-xs font-medium text-foreground">
                                {item.title}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                <Badge variant="secondary" dir="ltr" className="h-4 px-1.5 font-mono text-[9px]">
                                  {ext}
                                </Badge>
                                <span dir="ltr" className="font-mono tabular-nums">
                                  {formatAssetSize(item.sizeBytes)}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {isEditing ? (
                            <>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                loading={busyId === item.id}
                                className="h-7 w-7 text-emerald-600"
                                onClick={() => handleRename(item)}
                              >
                                {busyId !== item.id && <Check className="h-3.5 w-3.5" />}
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={() => {
                                  setEditingId(null);
                                  setEditingTitle('');
                                }}
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                title={isFa ? 'ویرایش نام' : 'Rename'}
                                className="h-7 w-7"
                                onClick={() => {
                                  setEditingId(item.id);
                                  setEditingTitle(item.title);
                                }}
                              >
                                <PencilSimple className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                loading={busyId === item.id}
                                title={isFa ? 'حذف' : 'Delete'}
                                className="h-7 w-7 text-destructive hover:bg-destructive/10"
                                onClick={() => handleDelete(item)}
                              >
                                {busyId !== item.id && <Trash className="h-3.5 w-3.5" />}
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </div>
        </div>

        <DialogFooter className="mx-0 mb-0 border-t border-border/70 bg-muted/15 px-5 py-3.5">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {isFa ? 'بستن' : 'Close'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
