"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Eye, FilePlus as FilePlus2, PencilSimple as Pencil, MagnifyingGlass as Search, XCircle } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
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
import { getStatusBadgeClass, useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type { FormSummary, SubmissionSummary } from "../types/forms.types";
import { DynamicFormFiller } from "./DynamicFormFiller";

export function SubmissionsView() {
  const t = useTranslations("Forms");
  const searchParams = useSearchParams();
  const { isFa, localized, formatDateTime, navigateTab } = useFormsContext();

  const selectedFormId = searchParams.get("form");
  const selectedSubmissionId = searchParams.get("submission");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState<SubmissionSummary[]>([]);
  const [fillableForms, setFillableForms] = useState<FormSummary[]>([]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const [subRes, formsRes] = await Promise.all([
        FormsService.listSubmissions({
          scope: "mine",
          search: search || undefined,
          status: statusFilter || undefined,
          limit: 50,
        }),
        FormsService.listForms({ fillable_only: true, limit: 100, sort: "code" }),
      ]);
      setSubmissions(subRes.items);
      setFillableForms(formsRes.items);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load submissions");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    if (!selectedFormId && !selectedSubmissionId) {
      void loadList();
    }
  }, [selectedFormId, selectedSubmissionId, loadList]);

  const statusOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: t("library.allStatuses") },
      { value: "draft", label: t("statuses.draft") },
      { value: "submitted", label: t("statuses.submitted") },
      { value: "under_review", label: t("statuses.under_review") },
      { value: "returned", label: t("statuses.returned") },
      { value: "approved", label: t("statuses.approved") },
      { value: "rejected", label: t("statuses.rejected") },
      { value: "cancelled", label: t("statuses.cancelled") },
      { value: "archived", label: t("statuses.archived") },
    ],
    [t]
  );

  const quickFormOptions = useMemo<ComboboxOption[]>(() => {
    return fillableForms.map((f) => ({
      value: f.id,
      label: localized(f.title_en, f.title_fa),
      badge: f.code,
    }));
  }, [fillableForms, localized]);

  const handleCancelSubmission = async (id: string) => {
    try {
      await FormsService.cancelSubmission(id);
      toast.success(t("statuses.cancelled"));
      void loadList();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cancel failed");
    }
  };

  if (selectedFormId || selectedSubmissionId) {
    return (
      <DynamicFormFiller
        formId={selectedFormId}
        submissionId={selectedSubmissionId}
        onBack={() => navigateTab("submissions")}
        onSubmissionChanged={(updated) => {
          if (!selectedSubmissionId && updated.id) {
            navigateTab("submissions", { submission: updated.id });
          }
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
            <div className="relative flex-1">
              <Search className="size-4 text-muted-foreground absolute top-3 start-3 pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("submissions.searchPlaceholder")}
                className="ps-9"
              />
            </div>
            <div className="w-full sm:w-52">
              <Combobox
                fullWidth
                options={statusOptions}
                value={statusFilter}
                dir={isFa ? "rtl" : "ltr"}
                placeholder={t("library.allStatuses")}
                onChange={setStatusFilter}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-full sm:w-72">
              <Combobox
                fullWidth
                options={quickFormOptions}
                value=""
                dir={isFa ? "rtl" : "ltr"}
                placeholder={t("submissions.newSubmission")}
                onChange={(formId) => {
                  if (formId) navigateTab("submissions", { form: formId });
                }}
              />
            </div>
            <Button type="button" variant="outline" onClick={() => navigateTab("library")}>
              <FilePlus2 className="size-4" />
              {t("nav.library")}
            </Button>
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
          ) : submissions.length === 0 ? (
            <div className="py-14 text-center space-y-2 px-4">
              <div className="text-sm font-semibold">{t("submissions.emptyTitle")}</div>
              <div className="text-xs text-muted-foreground">{t("submissions.emptyDesc")}</div>
              <div className="pt-2">
                <Button type="button" size="sm" onClick={() => navigateTab("library")}>
                  <FilePlus2 className="size-4" />
                  {t("submissions.newSubmission")}
                </Button>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("submissions.submissionNo")}</TableHead>
                  <TableHead>{t("submissions.formTitle")}</TableHead>
                  <TableHead>{t("submissions.department")}</TableHead>
                  <TableHead>{t("submissions.status")}</TableHead>
                  <TableHead>{t("submissions.date")}</TableHead>
                  <TableHead className="text-end">{t("submissions.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((sub) => {
                  const canEdit = sub.status === "draft" || sub.status === "returned";
                  return (
                    <TableRow key={sub.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {sub.submission_number || t("statuses.draft")}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-xs">
                            {localized(sub.title_snapshot_en, sub.title_snapshot_fa)}
                          </span>
                          <span className="text-[11px] font-mono text-muted-foreground">
                            {sub.form_code_snapshot}
                          </span>
                        </div>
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
                        {formatDateTime(sub.submitted_at || sub.updated_at, true)}
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant={canEdit ? "default" : "outline"}
                            size="xs"
                            onClick={() => navigateTab("submissions", { submission: sub.id })}
                          >
                            {canEdit ? <Pencil className="size-3.5" /> : <Eye className="size-3.5" />}
                            {canEdit ? t("submissions.continueDraft") : t("submissions.viewDetail")}
                          </Button>
                          {(sub.status === "draft" || sub.status === "returned") && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => void handleCancelSubmission(sub.id)}
                            >
                              <XCircle className="size-3.5 text-destructive" />
                              {t("submissions.cancelSubmission")}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
