'use client';

import { useState } from 'react';
import { fetchWithTimeout } from '@/lib/fetch-with-timeout';
import { useLocale, useTranslations } from 'next-intl';
import { FileText, FloppyDisk, NotePencil } from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type {
  LifecycleLeafItem,
  LifecycleSection,
} from '../data/lifecycle-schema';
import type { ProductLifecycleData, ProductLifecycleEntry } from '../types';

interface ProductLifecycleSectionPanelProps {
  productSlug: string;
  section: LifecycleSection;
  lifecycleData: ProductLifecycleData;
  onUpdated: (next: ProductLifecycleData) => void;
}

export function ProductLifecycleSectionPanel({
  productSlug,
  section,
  lifecycleData,
  onUpdated,
}: ProductLifecycleSectionPanelProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';
  const t = useTranslations('Products.lifecycle');

  // Dialog editor state for grouped document categories
  const [editingItem, setEditingItem] = useState<{
    groupLabel: string;
    item: LifecycleLeafItem;
  } | null>(null);
  const [draftRefCode, setDraftRefCode] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Direct inline editor state for standalone sections (Fabrication, Test & Inspection, Installation)
  const standaloneEntry = lifecycleData.entries?.[section.id];
  const [directRefCode, setDirectRefCode] = useState(
    standaloneEntry?.referenceCode ?? '',
  );
  const [directNote, setDirectNote] = useState(standaloneEntry?.note ?? '');
  const [directSavedNotice, setDirectSavedNotice] = useState(false);

  async function persistEntry(key: string, entry: ProductLifecycleEntry) {
    setSaving(true);
    setErrorMsg(null);
    setDirectSavedNotice(false);
    try {
      const res = await fetchWithTimeout(
        `/api/products/${encodeURIComponent(productSlug)}/lifecycle`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, entry }),
        },
        20000,
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        ok: boolean;
        lifecycle: ProductLifecycleData;
      };
      if (data?.lifecycle) {
        onUpdated(data.lifecycle);
      }
      return true;
    } catch {
      setErrorMsg(t('saveError'));
      return false;
    } finally {
      setSaving(false);
    }
  }

  function openItemEditor(groupLabel: string, item: LifecycleLeafItem) {
    const existing = lifecycleData.entries?.[item.key];
    setEditingItem({ groupLabel, item });
    setDraftRefCode(existing?.referenceCode ?? '');
    setDraftNote(existing?.note ?? '');
    setErrorMsg(null);
  }

  async function handleDialogSave() {
    if (!editingItem) return;
    const ok = await persistEntry(editingItem.item.key, {
      referenceCode: draftRefCode,
      note: draftNote,
    });
    if (ok) {
      setEditingItem(null);
    }
  }

  async function handleDirectSave() {
    const ok = await persistEntry(section.id, {
      referenceCode: directRefCode,
      note: directNote,
    });
    if (ok) {
      setDirectSavedNotice(true);
      window.setTimeout(() => setDirectSavedNotice(false), 2500);
    }
  }

  // Standalone direct section view (Fabrication, Test & Inspection, Installation)
  if (section.groups.length === 0) {
    return (
      <Card
        dir={isFa ? 'rtl' : 'ltr'}
        className="border-border/70 text-start animate-in fade-in duration-150"
      >
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            {isFa ? section.labelFa : section.labelEn}
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            {isFa ? section.descriptionFa : section.descriptionEn}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              {t('fields.referenceCode')}
            </label>
            <Input
              value={directRefCode}
              onChange={(e) => setDirectRefCode(e.target.value)}
              placeholder={t('fields.referenceCodePlaceholder')}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              {t('fields.note')}
            </label>
            <Textarea
              value={directNote}
              onChange={(e) => setDirectNote(e.target.value)}
              placeholder={t('fields.notePlaceholder')}
              className="min-h-24"
            />
          </div>

          {errorMsg && <p className="text-xs text-destructive">{errorMsg}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
              {directSavedNotice ? (
                <span className="font-medium">{t('saved')}</span>
              ) : null}
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleDirectSave}
              disabled={saving}
              className="gap-1.5"
            >
              <FloppyDisk className="h-4 w-4" />
              <span>{saving ? t('saving') : t('save')}</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Grouped document reference view (Design, Procurement)
  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className="space-y-4 text-start animate-in fade-in duration-150"
    >
      <p className="text-xs text-muted-foreground sm:text-sm">
        {isFa ? section.descriptionFa : section.descriptionEn}
      </p>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {section.groups.map((group) => {
          const groupLabel = isFa ? group.labelFa : group.labelEn;

          return (
            <Card key={group.id} className="border-border/70">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-semibold text-foreground sm:text-base">
                    {groupLabel}
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className="font-mono text-[11px] tabular-nums"
                  >
                    {group.items.length}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.items.map((item) => {
                    const entry = lifecycleData.entries?.[item.key];
                    const itemLabel = isFa ? item.labelFa : item.labelEn;
                    const hasContent = Boolean(
                      entry?.referenceCode || entry?.note,
                    );

                    return (
                      <Button
                        key={item.key}
                        type="button"
                        variant="outline"
                        onClick={() => openItemEditor(groupLabel, item)}
                        className="h-auto w-full flex-col items-stretch justify-between gap-1.5 rounded-lg border-border/70 bg-background p-3 text-start font-normal transition-colors hover:border-primary/50 hover:bg-muted/30"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText
                              className={
                                hasContent
                                  ? 'h-4 w-4 shrink-0 text-primary'
                                  : 'h-4 w-4 shrink-0 text-muted-foreground/50'
                              }
                            />
                            <span className="truncate text-xs font-semibold text-foreground">
                              {itemLabel}
                            </span>
                          </div>
                          <NotePencil className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70" />
                        </div>

                        {entry?.referenceCode ? (
                          <span
                            dir="ltr"
                            className="inline-block truncate text-start font-mono text-[10px] text-primary"
                          >
                            {entry.referenceCode}
                          </span>
                        ) : entry?.note ? (
                          <span className="line-clamp-1 text-[11px] text-muted-foreground">
                            {entry.note}
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted-foreground/60">
                            {isFa
                              ? 'بدون مدرک ثبت‌شده'
                              : 'No document linked'}
                          </span>
                        )}
                      </Button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Edit Dialog for any document reference slot */}
      <Dialog
        open={Boolean(editingItem)}
        onOpenChange={(open) => {
          if (!open) setEditingItem(null);
        }}
      >
        <DialogContent
          dir={isFa ? 'rtl' : 'ltr'}
          className="overflow-hidden p-0 text-start sm:max-w-lg"
        >
          <DialogHeader className="border-b border-border/60 px-5 py-4 text-start">
            <DialogTitle className="text-base font-semibold">
              {editingItem
                ? isFa
                  ? editingItem.item.labelFa
                  : editingItem.item.labelEn
                : ''}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {isFa ? section.labelFa : section.labelEn} /{' '}
              {editingItem?.groupLabel}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-5 py-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                {t('fields.referenceCode')}
              </label>
              <Input
                value={draftRefCode}
                onChange={(e) => setDraftRefCode(e.target.value)}
                placeholder={t('fields.referenceCodePlaceholder')}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                {t('fields.note')}
              </label>
              <Textarea
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder={t('fields.notePlaceholder')}
                className="min-h-24"
              />
            </div>

            {errorMsg && <p className="text-xs text-destructive">{errorMsg}</p>}
          </div>

          <DialogFooter className="mx-0 mb-0 border-t border-border/60 bg-muted/20 px-5 py-3.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingItem(null)}
              disabled={saving}
            >
              {t('cancel')}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleDialogSave}
              disabled={saving}
              className="gap-1.5"
            >
              <FloppyDisk className="h-4 w-4" />
              <span>{saving ? t('saving') : t('save')}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
