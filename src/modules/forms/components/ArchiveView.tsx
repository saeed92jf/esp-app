"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Archive, CaretLeft as ChevronLeft, CaretRight as ChevronRight, DownloadSimple as Download, ArrowSquareOut as ExternalLink, Eye, FileArrowDown as FileDown, FilePlus as FilePlus2, FileText, FolderSimple as FolderArchive, SpinnerGap as Loader2, Printer, MagnifyingGlass as Search } from "@phosphor-icons/react";
import { useReactToPrint } from "react-to-print";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getStatusBadgeClass, useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type { FormDetail, FormSummary, SubmissionDetail, SubmissionSummary } from "../types/forms.types";
import { evaluateFormState } from "../utils/rule-evaluator";
import { PrintableFormDocument } from "./PrintableFormDocument";

const PAGE_LIMIT = 25;

export function ArchiveView() {
  const t = useTranslations("Forms");
  const { isFa, bootstrap, canManageArchive, localized, formatDateTime, navigateTab } = useFormsContext();

  const [archiveTab, setArchiveTab] = useState<"coded" | "submissions">("coded");

  // Coded documents registry state
  const [codedQ, setCodedQ] = useState("");
  const [codedPrefix, setCodedPrefix] = useState("");
  const [codedDeptId, setCodedDeptId] = useState("");
  const [codedCategoryId, setCodedCategoryId] = useState("");
  const [codedStatus, setCodedStatus] = useState("");
  const [codedPage, setCodedPage] = useState(1);
  const [codedLoading, setCodedLoading] = useState(true);
  const [codedDocs, setCodedDocs] = useState<FormSummary[]>([]);
  const [codedTotal, setCodedTotal] = useState(0);
  const [filesDialogDoc, setFilesDialogDoc] = useState<FormSummary | null>(null);

  // Submitted records archive state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<SubmissionSummary[]>([]);
  const [total, setTotal] = useState(0);

  const [inspectSub, setInspectSub] = useState<SubmissionDetail | null>(null);
  const [inspectForm, setInspectForm] = useState<FormDetail | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const printRef = useRef<HTMLDivElement>(null);

  const loadCodedDocuments = useCallback(async () => {
    setCodedLoading(true);
    try {
      const res = await FormsService.listForms({
        q: codedQ || undefined,
        doc_prefix: codedPrefix || undefined,
        department_id: codedDeptId || undefined,
        category_id: codedCategoryId || undefined,
        status: codedStatus || undefined,
        sort: "code",
        page: codedPage,
        limit: PAGE_LIMIT,
      });
      setCodedDocs(res.items);
      setCodedTotal(res.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load coded documents archive");
    } finally {
      setCodedLoading(false);
    }
  }, [codedQ, codedPrefix, codedDeptId, codedCategoryId, codedStatus, codedPage]);

  const loadArchive = useCallback(async () => {
    setLoading(true);
    try {
      const res = await FormsService.listSubmissions({
        scope: "archive",
        search: search || undefined,
        status: statusFilter || undefined,
        department_id: departmentId || undefined,
        page,
        limit: PAGE_LIMIT,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load archive");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, departmentId, page]);

  useEffect(() => {
    if (archiveTab === "coded") {
      void loadCodedDocuments();
    } else {
      void loadArchive();
    }
  }, [archiveTab, loadCodedDocuments, loadArchive]);

  const prefixOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: t("archive.allPrefixes") },
      { value: "ESP-FR", label: "ESP-FR (Forms)" },
      { value: "ESP-PR", label: "ESP-PR (Procedures)" },
      { value: "ESP-WI", label: "ESP-WI (Work Instructions)" },
      { value: "ESP-PL", label: "ESP-PL (Policies)" },
      { value: "ESP-CH", label: "ESP-CH (Charts)" },
      { value: "ESP-A", label: "ESP-A (Annexes)" },
      { value: "ESP-C", label: "ESP-C (Controlled Records)" },
    ],
    [t]
  );

  const categoryOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: t("library.allCategories") },
      ...(bootstrap?.categories || []).map((c) => ({
        value: c.id,
        label: localized(c.name_en, c.name_fa),
        badge: c.code,
      })),
    ],
    [bootstrap?.categories, localized, t]
  );

  const codedStatusOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: t("library.allStatuses") },
      { value: "published", label: t("statuses.published") },
      { value: "revoked", label: t("statuses.revoked") },
      { value: "draft", label: t("statuses.draft") },
    ],
    [t]
  );

  const statusOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: t("library.allStatuses") },
      { value: "approved", label: t("statuses.approved") },
      { value: "archived", label: t("statuses.archived") },
      { value: "rejected", label: t("statuses.rejected") },
      { value: "cancelled", label: t("statuses.cancelled") },
      { value: "submitted", label: t("statuses.submitted") },
      { value: "under_review", label: t("statuses.under_review") },
    ],
    [t]
  );

  const departmentOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: t("library.allDepartments") },
      ...(bootstrap?.departments || []).map((d) => ({
        value: d.id,
        label: isFa ? d.nameFa : d.nameEn,
        badge: d.code,
      })),
    ],
    [bootstrap?.departments, isFa, t]
  );

  const openInspect = async (summary: SubmissionSummary) => {
    setInspectLoading(true);
    try {
      const sub = await FormsService.getSubmissionDetail(summary.id);
      const frm = await FormsService.getFormDetail(sub.form_id, sub.version_id);
      setInspectSub(sub);
      setInspectForm(frm);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to open archived submission");
    } finally {
      setInspectLoading(false);
    }
  };

  const handleArchiveAction = async (subId: string) => {
    try {
      await FormsService.archiveSubmission(subId, { archived_from_ui: true });
      toast.success(isFa ? "سند در بایگانی ثبت شد" : "Document archived");
      if (inspectSub?.id === subId) {
        const refreshed = await FormsService.getSubmissionDetail(subId);
        setInspectSub(refreshed);
      }
      void loadArchive();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Archive action failed");
    }
  };

  const handleGeneratePdf = async () => {
    if (!inspectSub) return;
    setGeneratingPdf(true);
    try {
      const res = await FormsService.generatePdf(inspectSub.id, {
        locale: isFa ? "fa" : "en",
        paper_size: "A4",
        orientation: "portrait",
        reason: "Archive PDF regeneration",
      });
      await FormsService.downloadAuthorizedFile(res.download_url, res.filename);
      const refreshed = await FormsService.getSubmissionDetail(inspectSub.id);
      setInspectSub(refreshed);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate PDF");
    } finally {
      setGeneratingPdf(false);
    }
  };

  const triggerPrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${inspectSub?.form_code_snapshot || "ESP"}-${inspectSub?.submission_number || "ARCH"}`,
  });

  const evaluatedVisibility = useMemo(() => {
    const v = inspectSub?.form_version || inspectForm?.published_version || inspectForm?.active_version;
    if (!v) return {};
    return evaluateFormState(v.fields || [], v.rules || [], inspectSub?.data || {}).visibility;
  }, [inspectSub, inspectForm]);

  const codedTotalPages = Math.max(1, Math.ceil(codedTotal / PAGE_LIMIT));
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <div className="space-y-4">
      <Tabs value={archiveTab} onValueChange={(v) => setArchiveTab(v as "coded" | "submissions")}>
        <TabsList>
          <TabsTrigger value="coded">
            <FolderArchive className="size-4" />
            <span>{t("archive.codedDocsTab")}</span>
          </TabsTrigger>
          <TabsTrigger value="submissions">
            <Archive className="size-4" />
            <span>{t("archive.submissionsTab")}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {archiveTab === "coded" ? (
        <>
          <Card>
            <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4 relative">
                <Search className="size-4 text-muted-foreground absolute top-3 start-3 pointer-events-none" />
                <Input
                  value={codedQ}
                  onChange={(e) => {
                    setCodedQ(e.target.value);
                    setCodedPage(1);
                  }}
                  placeholder={t("archive.codedSearchPlaceholder")}
                  className="ps-9"
                />
              </div>
              <div className="md:col-span-2">
                <Combobox
                  fullWidth
                  options={prefixOptions}
                  value={codedPrefix}
                  dir={isFa ? "rtl" : "ltr"}
                  placeholder={t("archive.allPrefixes")}
                  onChange={(v) => {
                    setCodedPrefix(v);
                    setCodedPage(1);
                  }}
                />
              </div>
              <div className="md:col-span-2">
                <Combobox
                  fullWidth
                  options={categoryOptions}
                  value={codedCategoryId}
                  dir={isFa ? "rtl" : "ltr"}
                  placeholder={t("library.allCategories")}
                  onChange={(v) => {
                    setCodedCategoryId(v);
                    setCodedPage(1);
                  }}
                />
              </div>
              <div className="md:col-span-2">
                <Combobox
                  fullWidth
                  options={departmentOptions}
                  value={codedDeptId}
                  dir={isFa ? "rtl" : "ltr"}
                  placeholder={t("library.allDepartments")}
                  onChange={(v) => {
                    setCodedDeptId(v);
                    setCodedPage(1);
                  }}
                />
              </div>
              <div className="md:col-span-2">
                <Combobox
                  fullWidth
                  options={codedStatusOptions}
                  value={codedStatus}
                  dir={isFa ? "rtl" : "ltr"}
                  placeholder={t("library.allStatuses")}
                  onChange={(v) => {
                    setCodedStatus(v);
                    setCodedPage(1);
                  }}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              {codedLoading ? (
                <div className="p-4 space-y-2.5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full rounded-lg" />
                  ))}
                </div>
              ) : codedDocs.length === 0 ? (
                <div className="py-14 text-center space-y-1.5 px-4">
                  <div className="text-sm font-semibold">{t("archive.emptyCodedTitle")}</div>
                  <div className="text-xs text-muted-foreground">{t("archive.emptyCodedDesc")}</div>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("archive.docCode")}</TableHead>
                      <TableHead>{t("archive.docType")}</TableHead>
                      <TableHead>{t("archive.docTitle")}</TableHead>
                      <TableHead>{t("submissions.department")}</TableHead>
                      <TableHead>{t("archive.revDate")}</TableHead>
                      <TableHead>{t("submissions.status")}</TableHead>
                      <TableHead className="text-end">{t("archive.sourceFilesCol")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {codedDocs.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell className="font-mono text-xs font-bold">{doc.code}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-[10px] font-mono">
                            {doc.doc_prefix}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-sm">
                            <div className="text-xs font-medium truncate">
                              {localized(doc.title_en, doc.title_fa)}
                            </div>
                            <div className="text-[11px] text-muted-foreground truncate">
                              {localized(doc.category_name_en, doc.category_name_fa)}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {localized(doc.department_name_en, doc.department_name_fa) || "—"}
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-semibold">
                            {t("library.version", { rev: doc.latest_revision })}
                          </span>
                          {doc.issue_date && (
                            <span className="text-muted-foreground ms-1.5">• {doc.issue_date}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getStatusBadgeClass(doc.status)}>
                            {t(`statuses.${doc.status}` as Parameters<typeof t>[0])}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-end">
                          <div className="inline-flex items-center gap-1.5">
                            {doc.source_files?.length > 0 && (
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                onClick={() => setFilesDialogDoc(doc)}
                              >
                                <FileText className="size-3.5" />
                                {t("library.previewDoc")} ({doc.source_files.length})
                              </Button>
                            )}
                            {doc.is_fillable && doc.is_available && (
                              <Button
                                type="button"
                                size="xs"
                                onClick={() => navigateTab("submissions", { form: doc.id })}
                              >
                                <FilePlus2 className="size-3.5" />
                                {t("library.fillNow")}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {codedTotalPages > 1 && (
            <div className="flex items-center justify-between pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={codedPage <= 1}
                onClick={() => setCodedPage((p) => Math.max(1, p - 1))}
              >
                {isFa ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
                {isFa ? "قبلی" : "Previous"}
              </Button>
              <span className="text-xs text-muted-foreground tabular-nums">
                {codedPage} / {codedTotalPages} ({codedTotal})
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={codedPage >= codedTotalPages}
                onClick={() => setCodedPage((p) => Math.min(codedTotalPages, p + 1))}
              >
                {isFa ? "بعدی" : "Next"}
                {isFa ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
              </Button>
            </div>
          )}
        </>
      ) : (
        <>
          <Card>
            <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6 relative">
                <Search className="size-4 text-muted-foreground absolute top-3 start-3 pointer-events-none" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder={t("archive.searchPlaceholder")}
                  className="ps-9"
                />
              </div>
              <div className="md:col-span-3">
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
              <div className="md:col-span-3">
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
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-4 space-y-2.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full rounded-lg" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="py-14 text-center space-y-1.5 px-4">
                  <div className="text-sm font-semibold">{t("archive.emptyTitle")}</div>
                  <div className="text-xs text-muted-foreground">{t("archive.emptyDesc")}</div>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("submissions.submissionNo")}</TableHead>
                      <TableHead>{t("submissions.formTitle")}</TableHead>
                      <TableHead>{t("submissions.applicant")}</TableHead>
                      <TableHead>{t("submissions.department")}</TableHead>
                      <TableHead>{t("submissions.status")}</TableHead>
                      <TableHead>{t("submissions.date")}</TableHead>
                      <TableHead className="text-end">{t("submissions.actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {sub.submission_number || sub.id.slice(0, 8)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-xs">
                              {localized(sub.title_snapshot_en, sub.title_snapshot_fa)}
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {sub.form_code_snapshot}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          {isFa && sub.applicant_name_fa ? sub.applicant_name_fa : sub.applicant_name}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {sub.department_name || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getStatusBadgeClass(sub.status)}>
                            {t(`statuses.${sub.status}` as Parameters<typeof t>[0])}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDateTime(
                            sub.archived_at || sub.completed_at || sub.submitted_at || sub.created_at,
                            true
                          )}
                        </TableCell>
                        <TableCell className="text-end">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() => void openInspect(sub)}
                            >
                              <Eye className="size-3.5" />
                              {t("submissions.viewDetail")}
                            </Button>
                            {canManageArchive && sub.status !== "archived" && (
                              <Button
                                type="button"
                                size="xs"
                                variant="secondary"
                                onClick={() => void handleArchiveAction(sub.id)}
                              >
                                <Archive className="size-3.5" />
                                {t("archive.archiveAction")}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-1">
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
        </>
      )}

      {/* Source ISO Files Dialog for Coded Document */}
      <Dialog open={Boolean(filesDialogDoc)} onOpenChange={(o) => !o && setFilesDialogDoc(null)}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden">
          <DialogHeader className="px-5 py-4 border-b border-border">
            <DialogTitle>{t("library.sourceFiles")}</DialogTitle>
            <DialogDescription>
              {filesDialogDoc?.code} —{" "}
              {filesDialogDoc ? localized(filesDialogDoc.title_en, filesDialogDoc.title_fa) : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="p-5 space-y-2.5 max-h-[60dvh] overflow-y-auto">
            {(filesDialogDoc?.source_files || []).map((sf) => {
              const url = `/api/forms/${encodeURIComponent(filesDialogDoc!.id)}/sources/${encodeURIComponent(sf.filename)}`;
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
            <Button type="button" variant="ghost" size="sm" onClick={() => setFilesDialogDoc(null)}>
              {isFa ? "بستن" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Archived Submission & Revisions Inspector */}
      <Dialog
        open={Boolean(inspectSub) || inspectLoading}
        onOpenChange={(o) => {
          if (!o) {
            setInspectSub(null);
            setInspectForm(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-5xl max-h-[92dvh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-5 py-4 border-b border-border shrink-0">
            <DialogTitle>
              {inspectSub?.submission_number || ""} —{" "}
              {inspectForm ? localized(inspectForm.title_en, inspectForm.title_fa) : ""}
            </DialogTitle>
            <DialogDescription>
              {t("archive.originalData")} • {inspectSub?.form_code_snapshot}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-muted/20">
            {inspectLoading || !inspectSub || !inspectForm ? (
              <Skeleton className="h-72 w-full rounded-xl" />
            ) : (
              <>
                <PrintableFormDocument
                  ref={printRef}
                  form={inspectForm}
                  submission={inspectSub}
                  values={inspectSub.data || {}}
                  visibility={evaluatedVisibility}
                  docLocale={isFa ? "fa" : "en"}
                  paperSize="A4"
                  orientation="portrait"
                  employees={bootstrap?.employees || []}
                  departments={bootstrap?.departments || []}
                  attachments={inspectSub.attachments}
                  approvalHistory={inspectSub.approval_history}
                />

                {inspectSub.generated_documents.length > 0 && (
                  <Card>
                    <CardContent className="pt-4 space-y-2">
                      <div className="text-xs font-semibold">{t("archive.pdfRevisions")}</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {inspectSub.generated_documents.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs bg-background"
                          >
                            <div className="min-w-0">
                              <div className="font-medium truncate">{doc.filename}</div>
                              <div className="text-[11px] text-muted-foreground">
                                Rev {doc.revision} • {formatDateTime(doc.created_at, true)}
                              </div>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() =>
                                void FormsService.downloadAuthorizedFile(doc.download_url, doc.filename)
                              }
                            >
                              <Download className="size-3.5" />
                              {t("filler.downloadPdf")}
                            </Button>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>

          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 shrink-0 flex-wrap justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setInspectSub(null);
                setInspectForm(null);
              }}
            >
              {isFa ? "بستن" : "Close"}
            </Button>
            {inspectSub && (
              <div className="flex flex-wrap items-center gap-2">
                {canManageArchive && inspectSub.status !== "archived" && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void handleArchiveAction(inspectSub.id)}
                  >
                    <Archive className="size-4" />
                    {t("archive.archiveAction")}
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={() => triggerPrint()}>
                  <Printer className="size-4" />
                  {t("filler.printNow")}
                </Button>
                <Button type="button" disabled={generatingPdf} onClick={() => void handleGeneratePdf()}>
                  {generatingPdf ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                  {t("filler.generatePdf")}
                </Button>
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
