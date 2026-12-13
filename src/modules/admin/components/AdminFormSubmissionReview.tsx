"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";
import { DownloadSimple as Download, ArrowSquareOut as ExternalLink, FileArrowDown as FileDown, SpinnerGap as Loader2, Printer } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FormsService } from "@/modules/forms/services/forms.service";
import type {
  FormsBootstrapData,
  FormDetail,
  SubmissionDetail,
} from "@/modules/forms/types/forms.types";
import { evaluateFormState } from "@/modules/forms/utils/rule-evaluator";
import { PrintableFormDocument } from "@/modules/forms/components/PrintableFormDocument";

export function AdminFormSubmissionReview({ submissionId }: { submissionId: string }) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const [loading, setLoading] = useState(true);
  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  const [form, setForm] = useState<FormDetail | null>(null);
  const [bootstrap, setBootstrap] = useState<FormsBootstrapData | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const sub = await FormsService.getSubmissionDetail(submissionId);
        const [frm, boot] = await Promise.all([
          FormsService.getFormDetail(sub.form_id, sub.version_id),
          FormsService.getBootstrap().catch(() => null),
        ]);
        if (!active) return;
        setSubmission(sub);
        setForm(frm);
        setBootstrap(boot);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load form details");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [submissionId]);

  const evaluatedVisibility = useMemo(() => {
    const v = submission?.form_version || form?.published_version || form?.active_version;
    if (!v) return {};
    return evaluateFormState(v.fields || [], v.rules || [], submission?.data || {}).visibility;
  }, [submission, form]);

  const triggerPrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${submission?.form_code_snapshot || "ESP"}-${submission?.submission_number || "SUB"}`,
  });

  const handleDownloadPdf = async () => {
    if (!submission) return;
    setGeneratingPdf(true);
    try {
      const res = await FormsService.generatePdf(submission.id, {
        locale: isFa ? "fa" : "en",
        paper_size: "A4",
        orientation: "portrait",
        reason: "Admin Panel Request Review",
      });
      await FormsService.downloadAuthorizedFile(res.download_url, res.filename);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "PDF generation failed");
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    );
  }

  if (!submission || !form) {
    return (
      <div className="p-6 rounded-xl border border-border/50 text-center text-xs text-muted-foreground">
        {isFa ? "جزئیات فرم در دسترس نیست." : "Unable to load form details."}
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="outline" className="font-mono font-bold">
            {submission.form_code_snapshot}
          </Badge>
          {submission.submission_number && (
            <Badge variant="secondary" className="font-mono">
              {submission.submission_number}
            </Badge>
          )}
          <span className="text-muted-foreground">
            {submission.department_name || "—"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="xs" onClick={() => triggerPrint()}>
            <Printer className="size-3.5" />
            {isFa ? "چاپ فرم" : "Print"}
          </Button>
          <Button type="button" variant="outline" size="xs" disabled={generatingPdf} onClick={() => void handleDownloadPdf()}>
            {generatingPdf ? <Loader2 className="size-3.5 animate-spin" /> : <FileDown className="size-3.5" />}
            {isFa ? "دانلود PDF دوزبانه" : "Download PDF"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => window.open(`/${locale}/forms/submissions?submission=${submission.id}`, "_blank")}
          >
            <ExternalLink className="size-3.5" />
            {isFa ? "باز کردن در ماژول فرم‌ها" : "Open in Forms"}
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border overflow-hidden bg-white">
        <PrintableFormDocument
          ref={printRef}
          form={form}
          submission={submission}
          values={submission.data || {}}
          visibility={evaluatedVisibility}
          docLocale={isFa ? "fa" : "en"}
          paperSize="A4"
          orientation="portrait"
          employees={bootstrap?.employees || []}
          departments={bootstrap?.departments || []}
          attachments={submission.attachments}
          approvalHistory={submission.approval_history}
        />
      </div>

      {submission.attachments.length > 0 && (
        <div className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-2">
          <div className="text-xs font-semibold">{isFa ? "فایل‌های پیوست‌شده" : "Attachments"}</div>
          <div className="flex flex-wrap gap-2">
            {submission.attachments.map((att) => (
              <Button
                key={att.id}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => void FormsService.downloadAuthorizedFile(att.download_url, att.original_filename)}
              >
                <Download className="size-3.5" />
                {att.original_filename}
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
