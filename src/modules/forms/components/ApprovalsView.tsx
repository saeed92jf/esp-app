"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { CheckCircle as CheckCircle2, DownloadSimple as Download, Eye, FileArrowDown as FileDown, ArrowBendUpRight as Forward, SpinnerGap as Loader2, Printer, ArrowCounterClockwise as RotateCcw, XCircle } from "@phosphor-icons/react";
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
import { Label } from "@/components/ui/label";
import { filterActivePersonnel } from "@/lib/active-personnel";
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
import { Textarea } from "@/components/ui/textarea";
import { getStatusBadgeClass, useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type { ApprovalInboxItem, FormDetail, SubmissionDetail } from "../types/forms.types";
import { evaluateFormState } from "../utils/rule-evaluator";
import { PrintableFormDocument } from "./PrintableFormDocument";
import { SignatureFieldControl } from "./SignaturePadModal";

export function ApprovalsView() {
  const t = useTranslations("Forms");
  const searchParams = useSearchParams();
  const initialSubmissionId = searchParams.get("submission");
  const { isFa, bootstrap, localized, formatDateTime, navigateTab } = useFormsContext();

  const [tab, setTab] = useState<"pending" | "history">("pending");
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ApprovalInboxItem[]>([]);

  const [selectedTask, setSelectedTask] = useState<ApprovalInboxItem | null>(null);
  const [approvalSignature, setApprovalSignature] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [submissionDetail, setSubmissionDetail] = useState<SubmissionDetail | null>(null);
  const [formDetail, setFormDetail] = useState<FormDetail | null>(null);

  const [comment, setComment] = useState("");
  const [delegateUserId, setDelegateUserId] = useState("");
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    try {
      const list = await FormsService.listApprovals(tab === "history");
      setItems(list);
      if (initialSubmissionId && !selectedTask) {
        const match = list.find((x) => x.submission_id === initialSubmissionId);
        if (match) {
          void openReviewModal(match);
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load approval tasks");
    } finally {
      setLoading(false);
    }
  }, [tab, initialSubmissionId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const openReviewModal = useCallback(async (task: ApprovalInboxItem) => {
    setSelectedTask(task);
    setComment("");
    setDelegateUserId("");
    setDetailLoading(true);
    try {
      const sub = await FormsService.getSubmissionDetail(task.submission_id);
      const frm = await FormsService.getFormDetail(sub.form_id, sub.version_id);
      setSubmissionDetail(sub);
      setFormDetail(frm);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load submission");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeModal = () => {
    setSelectedTask(null);
    setSubmissionDetail(null);
    setFormDetail(null);
    if (initialSubmissionId) {
      navigateTab("approvals");
    }
  };

  const employeeOptions = useMemo<ComboboxOption[]>(() => {
    const meId = bootstrap?.user?.id;
    const defaultDept = isFa ? "سایر بخش‌ها" : "Other Departments";
    return filterActivePersonnel(bootstrap?.employees || [])
      .filter((e) => e.id !== meId)
      .sort((a, b) => (a.department || defaultDept).localeCompare(b.department || defaultDept, isFa ? "fa" : "en"))
      .map((emp) => ({
        value: emp.id,
        label: isFa
          ? emp.fullNameFa || emp.fullName || emp.name || emp.email || emp.id
          : emp.fullName || emp.name || emp.email || emp.id,
        group: (emp.department || "").trim() || defaultDept,
        subLabel: emp.department || emp.employeeId || undefined,
        searchTerms: [emp.fullNameFa || "", emp.fullName || "", emp.name || "", emp.email || "", emp.department || "", emp.employeeId || ""],
      }));
  }, [bootstrap?.employees, bootstrap?.user?.id, isFa]);

  const evaluatedVisibility = useMemo(() => {
    const v = submissionDetail?.form_version || formDetail?.published_version || formDetail?.active_version;
    if (!v) return {};
    return evaluateFormState(v.fields || [], v.rules || [], submissionDetail?.data || {}).visibility;
  }, [submissionDetail, formDetail]);

  const triggerPrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${submissionDetail?.form_code_snapshot || "ESP"}-${submissionDetail?.submission_number || "SUB"}`,
  });

  const handleDecision = async (decision: "approve" | "reject" | "return" | "delegate") => {
    if (!selectedTask) return;
    if ((decision === "reject" || decision === "return") && !comment.trim()) {
      toast.error(t("approvals.rejectReasonRequired"));
      return;
    }
    if (decision === "delegate" && !delegateUserId) {
      toast.error(t("approvals.selectDelegateUser"));
      return;
    }

    setSubmittingDecision(true);
    try {
      await FormsService.decideApproval(selectedTask.task_id, decision, {
        comment: comment.trim() || undefined,
        delegate_to_user_id: decision === "delegate" ? delegateUserId : undefined,
        signature_data_url: decision === "approve" && approvalSignature ? approvalSignature : undefined,
      });
      setApprovalSignature("");
      toast.success(isFa ? "اقدام تأیید با موفقیت ثبت شد" : "Decision recorded");
      closeModal();
      void loadInbox();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit decision");
    } finally {
      setSubmittingDecision(false);
    }
  };

  const handleGeneratePdf = async () => {
    if (!submissionDetail) return;
    try {
      const res = await FormsService.generatePdf(submissionDetail.id, {
        locale: isFa ? "fa" : "en",
        paper_size: "A4",
        orientation: "portrait",
        reason: "Reviewer generated PDF",
      });
      await FormsService.downloadAuthorizedFile(res.download_url, res.filename);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "PDF generation failed");
    }
  };

  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={(v) => setTab(v as "pending" | "history")}>
        <TabsList>
          <TabsTrigger value="pending">{t("approvals.pendingTab")}</TabsTrigger>
          <TabsTrigger value="history">{t("approvals.historyTab")}</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center space-y-1.5 px-4">
              <div className="text-sm font-semibold">{t("approvals.emptyTitle")}</div>
              <div className="text-xs text-muted-foreground">{t("approvals.emptyDesc")}</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("submissions.submissionNo")}</TableHead>
                  <TableHead>{t("submissions.formTitle")}</TableHead>
                  <TableHead>{t("submissions.applicant")}</TableHead>
                  <TableHead>{t("approvals.step")}</TableHead>
                  <TableHead>{t("submissions.status")}</TableHead>
                  <TableHead>{t("submissions.date")}</TableHead>
                  <TableHead className="text-end">{t("submissions.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.task_id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {item.submission_number || "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-xs">
                          {localized(item.title_en, item.title_fa)}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {item.form_code}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div>{item.applicant_name}</div>
                      {item.department_name && (
                        <div className="text-[11px] text-muted-foreground">{item.department_name}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <Badge variant="secondary" className="text-[11px]">
                        {item.step_order}. {localized(item.step_name_en, item.step_name_fa)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getStatusBadgeClass(item.status)}>
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(item.acted_at || item.created_at, true)}
                    </TableCell>
                    <TableCell className="text-end">
                      <Button
                        type="button"
                        size="xs"
                        variant={item.status === "pending" ? "default" : "outline"}
                        onClick={() => void openReviewModal(item)}
                      >
                        <Eye className="size-3.5" />
                        {item.status === "pending" ? t("overview.reviewTask") : t("submissions.viewDetail")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Review & Decision Modal */}
      <Dialog open={Boolean(selectedTask)} onOpenChange={(o) => !o && closeModal()}>
        <DialogContent className="sm:max-w-5xl max-h-[92dvh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-5 py-4 border-b border-border shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 pe-6">
              <div>
                <DialogTitle className="flex items-center gap-2">
                  <span>{selectedTask?.form_code}</span>
                  <span>—</span>
                  <span>{selectedTask ? localized(selectedTask.title_en, selectedTask.title_fa) : ""}</span>
                </DialogTitle>
                <DialogDescription>
                  {selectedTask?.submission_number || ""} •{" "}
                  {selectedTask
                    ? `${selectedTask.step_order}. ${localized(selectedTask.step_name_en, selectedTask.step_name_fa)}`
                    : ""}
                </DialogDescription>
              </div>
              {submissionDetail && (
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="xs" onClick={() => triggerPrint()}>
                    <Printer className="size-3.5" />
                    {t("filler.printNow")}
                  </Button>
                  <Button type="button" variant="outline" size="xs" onClick={() => void handleGeneratePdf()}>
                    <FileDown className="size-3.5" />
                    {t("filler.downloadPdf")}
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-muted/20">
            {detailLoading || !submissionDetail || !formDetail ? (
              <div className="space-y-3">
                <Skeleton className="h-44 w-full rounded-xl" />
                <Skeleton className="h-32 w-full rounded-xl" />
              </div>
            ) : (
              <>
                <PrintableFormDocument
                  ref={printRef}
                  form={formDetail}
                  submission={submissionDetail}
                  values={submissionDetail.data || {}}
                  visibility={evaluatedVisibility}
                  docLocale={isFa ? "fa" : "en"}
                  paperSize="A4"
                  orientation="portrait"
                  employees={bootstrap?.employees || []}
                  departments={bootstrap?.departments || []}
                  attachments={submissionDetail.attachments}
                  approvalHistory={submissionDetail.approval_history}
                />

                {submissionDetail.attachments.length > 0 && (
                  <Card>
                    <CardContent className="pt-4 space-y-2">
                      <div className="text-xs font-semibold">{t("filler.attachments")}</div>
                      <div className="flex flex-wrap gap-2">
                        {submissionDetail.attachments.map((att) => (
                          <Button
                            key={att.id}
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() =>
                              void FormsService.downloadAuthorizedFile(att.download_url, att.original_filename)
                            }
                          >
                            <Download className="size-3.5" />
                            {att.original_filename}
                          </Button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {selectedTask?.status === "pending" && (
                  <Card className="border-primary/30">
                    <CardContent className="pt-4 space-y-3">
                      <div>
                        <Label className="text-xs mb-1.5">
                          {isFa ? "امضای الکترونیک تأییدکننده (درج در زیر فرم)" : "Approver Electronic Signature"}
                        </Label>
                        <SignatureFieldControl
                          value={approvalSignature}
                          isFa={isFa}
                          hintText={
                            isFa
                              ? "می‌توانید امضای اختصاصی خود را درج کنید یا به صورت روان در پاپ‌آپ رسم نمایید."
                              : "Apply your saved e-signature or draw smoothly in the signature pad."
                          }
                          onChange={setApprovalSignature}
                        />
                      </div>
                      <div>
                        <Label className="text-xs mb-1.5">{t("approvals.commentPlaceholder")}</Label>
                        <Textarea
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder={t("approvals.commentPlaceholder")}
                          rows={2}
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1">
                        <div className="flex-1">
                          <Label className="text-xs mb-1.5">{t("approvals.selectDelegateUser")}</Label>
                          <Combobox
                            modal
                            fullWidth
                            options={employeeOptions}
                            value={delegateUserId}
                            dir={isFa ? "rtl" : "ltr"}
                            placeholder={t("approvals.selectDelegateUser")}
                            onChange={setDelegateUserId}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={!delegateUserId || submittingDecision}
                          onClick={() => void handleDecision("delegate")}
                        >
                          <Forward className="size-4" />
                          {t("approvals.delegate")}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>

          <DialogFooter className="mx-0 mb-0 px-5 py-3.5 shrink-0 flex-wrap justify-between">
            <Button type="button" variant="ghost" onClick={closeModal}>
              {isFa ? "بستن" : "Close"}
            </Button>

            {selectedTask?.status === "pending" && !detailLoading && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={submittingDecision}
                  onClick={() => void handleDecision("reject")}
                >
                  {submittingDecision ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                  {t("approvals.reject")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={submittingDecision}
                  onClick={() => void handleDecision("return")}
                >
                  <RotateCcw className="size-4" />
                  {t("approvals.returnForCorrection")}
                </Button>
                <Button
                  type="button"
                  disabled={submittingDecision}
                  onClick={() => void handleDecision("approve")}
                >
                  {submittingDecision ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                  {t("approvals.approve")}
                </Button>
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
