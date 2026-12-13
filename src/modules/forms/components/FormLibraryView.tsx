"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { CaretLeft as ChevronLeft, CaretRight as ChevronRight, Clock, DownloadSimple as Download, ArrowSquareOut as ExternalLink, FilePlus as FilePlus2, FileText, FolderOpen, GridFour as LayoutGrid, List, MagnifyingGlass as Search, ShieldCheck, Sparkle as Sparkles, Table as Table2, X } from "@phosphor-icons/react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getStatusBadgeClass, useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type { FormSummary } from "../types/forms.types";
import { HighlightedText } from "../utils/bilingual-highlight";

const PAGE_LIMIT = 24;
type LibraryViewMode = "grid" | "list" | "table";
const VIEW_MODE_STORAGE_KEY = "esp_forms_library_view_mode";

export function FormLibraryView() {
  const t = useTranslations("Forms");
  const { isFa, bootstrap, localized, navigateTab } = useFormsContext();

  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [formType, setFormType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fillableOnly, setFillableOnly] = useState(false);
  const [sortBy, setSortBy] = useState("code");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<LibraryViewMode>("grid");

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<FormSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [highlightTerms, setHighlightTerms] = useState<string[]>([]);
  const [filesDialogForm, setFilesDialogForm] = useState<FormSummary | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY) as LibraryViewMode | null;
      if (saved === "grid" || saved === "list" || saved === "table") {
        setViewMode(saved);
      }
    } catch {}
  }, []);

  const changeViewMode = (mode: LibraryViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {}
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 220);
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
      setHighlightTerms(res.highlight_terms || []);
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

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));
  const activeQuery = q.trim() || debouncedQ.trim();

  const renderPrimaryTitle = (form: FormSummary) => {
    const primary = isFa ? form.title_fa || form.title_en : form.title_en || form.title_fa;
    return <HighlightedText text={primary} query={activeQuery} extraTerms={highlightTerms} />;
  };

  const renderSecondaryTitle = (form: FormSummary) => {
    const secondary = isFa ? form.title_en : form.title_fa;
    if (!secondary || secondary.trim() === (isFa ? form.title_fa : form.title_en)?.trim()) return null;
    return (
      <div className="text-[11px] text-muted-foreground/85 truncate" dir={isFa ? "ltr" : "rtl"}>
        <HighlightedText text={secondary} query={activeQuery} extraTerms={highlightTerms} />
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Filters & Bilingual Search Bar */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5 relative">
              <Search className="size-4 text-muted-foreground absolute top-3 start-3 pointer-events-none" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("library.searchPlaceholder")}
                className="ps-9 pe-9"
              />
              {q && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("library.clearSearch")}
                  onClick={() => setQ("")}
                  className="absolute top-2 end-2"
                >
                  <X className="size-3.5" />
                </Button>
              )}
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

          {/* Bilingual Expanded Match Chips */}
          {debouncedQ.trim() && highlightTerms.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-1">
              <span className="inline-flex items-center gap-1 text-muted-foreground font-medium">
                <Sparkles className="size-3 text-amber-500" />
                {t("library.bilingualMatched")}
              </span>
              {highlightTerms.slice(0, 8).map((term) => (
                <Badge
                  key={term}
                  variant="outline"
                  className="text-[10px] bg-amber-500/10 border-amber-500/30 text-foreground"
                >
                  {term}
                </Badge>
              ))}
            </div>
          )}

          {/* Controls Strip: Fillable Filter + Result Count + Sort + View Mode Switcher */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-border/50">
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

            <div className="flex flex-wrap items-center gap-2.5">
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

              {/* View Mode Switcher (Cards / List / Table) */}
              <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
                <Button
                  type="button"
                  size="icon-xs"
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  title={t("library.viewModeGrid")}
                  aria-label={t("library.viewModeGrid")}
                  onClick={() => changeViewMode("grid")}
                >
                  <LayoutGrid className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant={viewMode === "list" ? "default" : "ghost"}
                  title={t("library.viewModeList")}
                  aria-label={t("library.viewModeList")}
                  onClick={() => changeViewMode("list")}
                >
                  <List className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant={viewMode === "table" ? "default" : "ghost"}
                  title={t("library.viewModeTable")}
                  aria-label={t("library.viewModeTable")}
                  onClick={() => changeViewMode("table")}
                >
                  <Table2 className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Catalog Content across Grid / List / Table Modes */}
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
      ) : viewMode === "grid" ? (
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
                        <HighlightedText text={form.code} query={activeQuery} extraTerms={highlightTerms} />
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
                      {renderPrimaryTitle(form)}
                    </h3>
                    {renderSecondaryTitle(form)}
                    {(form.description_en || form.description_fa) && (
                      <p className="text-xs text-muted-foreground line-clamp-2 pt-0.5">
                        <HighlightedText
                          text={localized(form.description_en, form.description_fa)}
                          query={activeQuery}
                          extraTerms={highlightTerms}
                        />
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span>
                      <HighlightedText
                        text={localized(form.category_name_en, form.category_name_fa)}
                        query={activeQuery}
                        extraTerms={highlightTerms}
                      />
                    </span>
                    {(form.department_name_en || form.department_name_fa) && (
                      <span>
                        •{" "}
                        <HighlightedText
                          text={localized(form.department_name_en, form.department_name_fa)}
                          query={activeQuery}
                          extraTerms={highlightTerms}
                        />
                      </span>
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
                </div>
              </Card>
            );
          })}
        </div>
      ) : viewMode === "list" ? (
        <Card>
          <CardContent className="p-0 divide-y divide-border/60">
            {items.map((form) => {
              const typeKey = `types.${form.form_type}`;
              return (
                <div
                  key={form.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-muted/25 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="font-mono font-semibold text-[11px]">
                        <HighlightedText text={form.code} query={activeQuery} extraTerms={highlightTerms} />
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {t(typeKey as Parameters<typeof t>[0])}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {t("library.version", { rev: form.latest_revision })}
                      </Badge>
                      <Badge variant="outline" className={getStatusBadgeClass(form.status)}>
                        {t(`statuses.${form.status}` as Parameters<typeof t>[0])}
                      </Badge>
                    </div>

                    <div className="space-y-0.5">
                      <h3 className="text-sm font-semibold text-foreground">
                        {renderPrimaryTitle(form)}
                      </h3>
                      {renderSecondaryTitle(form)}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                      <span>
                        <HighlightedText
                          text={localized(form.category_name_en, form.category_name_fa)}
                          query={activeQuery}
                          extraTerms={highlightTerms}
                        />
                      </span>
                      {(form.department_name_en || form.department_name_fa) && (
                        <span>
                          •{" "}
                          <HighlightedText
                            text={localized(form.department_name_en, form.department_name_fa)}
                            query={activeQuery}
                            extraTerms={highlightTerms}
                          />
                        </span>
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
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {form.source_files?.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setFilesDialogForm(form)}
                      >
                        <FileText className="size-3.5" />
                        {t("library.previewDoc")} ({form.source_files.length})
                      </Button>
                    )}
                    {form.is_fillable && form.is_available && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => navigateTab("submissions", { form: form.id })}
                      >
                        <FilePlus2 className="size-3.5" />
                        {t("library.fillNow")}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("archive.docCode")}</TableHead>
                  <TableHead>{t("archive.docTitle")}</TableHead>
                  <TableHead>{t("submissions.department")}</TableHead>
                  <TableHead>{t("archive.docType")}</TableHead>
                  <TableHead>{t("submissions.status")}</TableHead>
                  <TableHead className="text-end">{t("submissions.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((form) => {
                  const typeKey = `types.${form.form_type}`;
                  return (
                    <TableRow key={form.id}>
                      <TableCell className="font-mono text-xs font-bold">
                        <HighlightedText text={form.code} query={activeQuery} extraTerms={highlightTerms} />
                      </TableCell>
                      <TableCell>
                        <div className="max-w-md space-y-0.5">
                          <div className="text-xs font-semibold">{renderPrimaryTitle(form)}</div>
                          {renderSecondaryTitle(form)}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div>
                          <HighlightedText
                            text={localized(form.department_name_en, form.department_name_fa) || "—"}
                            query={activeQuery}
                            extraTerms={highlightTerms}
                          />
                        </div>
                        <div className="text-[10px]">
                          <HighlightedText
                            text={localized(form.category_name_en, form.category_name_fa)}
                            query={activeQuery}
                            extraTerms={highlightTerms}
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px]">
                          {t(typeKey as Parameters<typeof t>[0])}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getStatusBadgeClass(form.status)}>
                          {t(`statuses.${form.status}` as Parameters<typeof t>[0])}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {form.source_files?.length > 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => setFilesDialogForm(form)}
                            >
                              <FileText className="size-3.5" />
                              {form.source_files.length}
                            </Button>
                          )}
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
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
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
                        onClick={() =>
                          void FormsService.openAuthorizedInline(`${url}?inline=true`).catch((e) =>
                            toast.error(e instanceof Error ? e.message : "Failed to open source file")
                          )
                        }
                      >
                        <ExternalLink className="size-3.5" />
                        {isFa ? "مشاهده" : "Open"}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      onClick={() =>
                        void FormsService.downloadAuthorizedFile(url, sf.filename).catch((e) =>
                          toast.error(e instanceof Error ? e.message : "Failed to download source file")
                        )
                      }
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
