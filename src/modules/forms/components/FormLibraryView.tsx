"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileEdit,
  FilePlus2,
  FileText,
  FolderOpen,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { getStatusBadgeClass, useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type { FormSummary } from "../types/forms.types";

const PAGE_LIMIT = 24;

export function FormLibraryView() {
  const t = useTranslations("Forms");
  const { isFa, bootstrap, canDesignForms, localized, navigateTab } = useFormsContext();

  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [formType, setFormType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fillableOnly, setFillableOnly] = useState(false);
  const [sortBy, setSortBy] = useState("code");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<FormSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [filesDialogForm, setFilesDialogForm] = useState<FormSummary | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [q]);

  const loadForms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await FormsService.listForms({
        q: debouncedQ || undefined,
        category_id: categoryId || undefined,
        department_id: departmentId || undefined,
        form_type: formType || undefined,
        status: statusFilter || undefined,
        fillable_only: fillableOnly || undefined,
        sort: sortBy,
        page,
        limit: PAGE_LIMIT,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load form library");
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, categoryId, departmentId, formType, statusFilter, fillableOnly, sortBy, page]);

  useEffect(() => {
    void loadForms();
  }, [loadForms]);

  const categoryOptions = useMemo<ComboboxOption[]>(() => {
    return [
      { value: "", label: t("library.allCategories") },
      ...(bootstrap?.categories || []).map((c) => ({
        value: c.id,
        label: localized(c.name_en, c.name_fa),
        badge: c.code,
      })),
    ];
  }, [bootstrap?.categories, localized, t]);

  const departmentOptions = useMemo<ComboboxOption[]>(() => {
    return [
      { value: "", label: t("library.allDepartments") },
      ...(bootstrap?.departments || []).map((d) => ({
        value: d.id,
        label: isFa ? d.nameFa : d.nameEn,
        badge: d.code,
      })),
    ];
  }, [bootstrap?.departments, isFa, t]);

  const typeOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: t("library.allTypes") },
      { value: "request", label: t("types.request") },
      { value: "checklist", label: t("types.checklist") },
      { value: "report", label: t("types.report") },
      { value: "record", label: t("types.record") },
      { value: "procedure", label: t("types.procedure") },
      { value: "instruction", label: t("types.instruction") },
      { value: "policy", label: t("types.policy") },
      { value: "chart", label: t("types.chart") },
    ],
    [t]
  );

  const statusOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: t("library.allStatuses") },
      { value: "published", label: t("statuses.published") },
      { value: "draft", label: t("statuses.draft") },
      { value: "revoked", label: t("statuses.revoked") },
    ],
    [t]
  );

  const sortOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "code", label: t("library.sortCode") },
      { value: "updated", label: t("library.sortRecent") },
      { value: "popular", label: t("library.sortPopular") },
      { value: "title", label: t("library.sortTitle") },
    ],
    [t]
  );

  const handleClone = async (form: FormSummary) => {
    try {
      const cloned = await FormsService.cloneForm(form.id);
      toast.success(isFa ? `فرم ${cloned.code} کپی شد` : `Cloned as ${cloned.code}`);
      navigateTab("designer", { form: cloned.id });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Clone failed");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <div className="space-y-4">
      {/* Filters & Search Bar */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5 relative">
              <Search className="size-4 text-muted-foreground absolute top-3 start-3 pointer-events-none" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("library.searchPlaceholder")}
                className="ps-9"
              />
            </div>
            <div className="lg:col-span-2">
              <Combobox
                fullWidth
                options={categoryOptions}
                value={categoryId}
                dir={isFa ? "rtl" : "ltr"}
                placeholder={t("library.allCategories")}
                onChange={(v) => {
                  setCategoryId(v);
                  setPage(1);
                }}
              />
            </div>
            <div className="lg:col-span-2">
              <Combobox
                fullWidth
                options={departmentOptions}
                value={departmentId}
                dir={isFa ? "rtl" : "ltr"}
                placeholder={t("library.allDepartments")}
                onChange={(v) => {
                  setDepartmentId(v);
                  setPage(1);
                }}
              />
            </div>
            <div className="lg:col-span-3 flex gap-2">
              <div className="flex-1">
                <Combobox
                  fullWidth
                  options={typeOptions}
                  value={formType}
                  dir={isFa ? "rtl" : "ltr"}
                  placeholder={t("library.allTypes")}
                  onChange={(v) => {
                    setFormType(v);
                    setPage(1);
                  }}
                />
              </div>
              <div className="flex-1">
                <Combobox
                  fullWidth
                  options={statusOptions}
                  value={statusFilter}
                  dir={isFa ? "rtl" : "ltr"}
                  placeholder={t("library.allStatuses")}
                  onChange={(v) => {
                    setStatusFilter(v);
                    setPage(1);
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-border/50">
            <Label
              htmlFor="fillable-only-switch"
              className="flex items-center gap-2.5 cursor-pointer text-xs font-medium"
            >
              <Switch
                id="fillable-only-switch"
                checked={fillableOnly}
                onCheckedChange={(c) => {
                  setFillableOnly(Boolean(c));
                  setPage(1);
                }}
              />
              <span>{t("library.fillableOnly")}</span>
            </Label>

            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground tabular-nums">
                {new Intl.NumberFormat(isFa ? "fa-IR" : "en-US").format(total)}{" "}
                {isFa ? "مورد" : "results"}
              </span>
              <div className="w-48">
                <Combobox
                  fullWidth
                  size="sm"
                  options={sortOptions}
                  value={sortBy}
                  dir={isFa ? "rtl" : "ltr"}
                  onChange={(v) => setSortBy(v || "code")}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <FolderOpen className="size-8 mx-auto text-muted-foreground/60" />
            <div className="text-sm font-semibold">{t("library.emptyTitle")}</div>
            <div className="text-xs text-muted-foreground">{t("library.emptyDesc")}</div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((form) => {
            const typeKey = `types.${form.form_type}`;
            return (
              <Card
                key={form.id}
                className="flex flex-col justify-between hover:border-primary/40 transition-colors"
              >
                <CardContent className="pt-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="font-mono font-semibold text-[11px]">
                        {form.code}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {t(typeKey as Parameters<typeof t>[0])}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {t("library.version", { rev: form.latest_revision })}
                      </Badge>
                    </div>
                    <Badge variant="outline" className={getStatusBadgeClass(form.status)}>
                      {t(`statuses.${form.status}` as Parameters<typeof t>[0])}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold leading-snug line-clamp-2">
                      {localized(form.title_en, form.title_fa)}
                    </h3>
                    {(form.description_en || form.description_fa) && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {localized(form.description_en, form.description_fa)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span>{localized(form.category_name_en, form.category_name_fa)}</span>
                    {(form.department_name_en || form.department_name_fa) && (
                      <span>• {localized(form.department_name_en, form.department_name_fa)}</span>
                    )}
                    {form.expected_minutes && (
                      <span className="inline-flex items-center gap-1">
                        • <Clock className="size-3" />
                        {t("library.minutesEst", { minutes: form.expected_minutes })}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      • <ShieldCheck className="size-3" />
                      {form.requires_approval ? t("library.approvalRequired") : t("library.noApproval")}
                    </span>
                  </div>
                </CardContent>

                <div className="px-4 py-3 border-t border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {form.is_fillable && form.is_available && (
                      <Button
                        type="button"
                        size="xs"
                        onClick={() => navigateTab("submissions", { form: form.id })}
                      >
                        <FilePlus2 className="size-3.5" />
                        {t("library.fillNow")}
                      </Button>
                    )}
                    {form.source_files?.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setFilesDialogForm(form)}
                      >
                        <FileText className="size-3.5" />
                        {t("library.previewDoc")} ({form.source_files.length})
                      </Button>
                    )}
                  </div>

                  {canDesignForms && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => navigateTab("designer", { form: form.id })}
                      >
                        <FileEdit className="size-3.5" />
                        {t("library.editInDesigner")}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        title={t("library.cloneForm")}
                        onClick={() => void handleClone(form)}
                      >
                        <Copy className="size-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            {isFa ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
            {isFa ? "قبلی" : "Previous"}
          </Button>
          <span className="text-xs text-muted-foreground tabular-nums">
            {page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            {isFa ? "بعدی" : "Next"}
            {isFa ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
          </Button>
        </div>
      )}

      {/* Original ISO Files Dialog */}
      <Dialog open={Boolean(filesDialogForm)} onOpenChange={(o) => !o && setFilesDialogForm(null)}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden">
          <DialogHeader className="px-5 py-4 border-b border-border">
            <DialogTitle>{t("library.sourceFiles")}</DialogTitle>
            <DialogDescription>
              {filesDialogForm?.code} —{" "}
              {filesDialogForm ? localized(filesDialogForm.title_en, filesDialogForm.title_fa) : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="p-5 space-y-2.5 max-h-[60dvh] overflow-y-auto">
            {(filesDialogForm?.source_files || []).map((sf) => {
              const url = `/api/forms/${encodeURIComponent(filesDialogForm!.id)}/sources/${encodeURIComponent(sf.filename)}`;
              return (
                <div
                  key={sf.filename}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{sf.filename}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {sf.ext.toUpperCase()} • {Math.max(1, Math.round(sf.size / 1024))} KB
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {sf.ext === ".pdf" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => void FormsService.openAuthorizedInline(`${url}?inline=true`)}
                      >
                        <ExternalLink className="size-3.5" />
                        {isFa ? "مشاهده" : "Open"}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      onClick={() => void FormsService.downloadAuthorizedFile(url, sf.filename)}
                    >
                      <Download className="size-3.5" />
                      {isFa ? "دانلود" : "Download"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
          <DialogFooter className="mx-0 mb-0 px-5 py-3.5">
            {filesDialogForm?.is_fillable && filesDialogForm.is_available && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const id = filesDialogForm.id;
                  setFilesDialogForm(null);
                  navigateTab("submissions", { form: id });
                }}
              >
                <FilePlus2 className="size-3.5" />
                {t("library.fillNow")}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
