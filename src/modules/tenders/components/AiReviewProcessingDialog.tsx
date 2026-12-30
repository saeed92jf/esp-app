"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  Cpu,
  FolderOpen,
  Sparkle,
  SpinnerGap,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import { useRouter } from "@/i18n/navigation";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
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
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getAuthToken } from "@/lib/auth/token-storage";
import { cn } from "@/lib/utils";
import {
  TenderRegistrationPanel,
  type TenderRegistrationData,
} from "./TenderRegistrationPanel";

export interface AiReviewPayload {
  source: "email" | "manual";
  output_language?: "en" | "fa";
  rfq_code?: string;
  company?: string;
  subject?: string;
  body_text: string;
  files: Array<{
    name: string;
    relative_path?: string;
    size_bytes?: number;
    file_type?: string;
  }>;
  rawFiles?: File[];
}

interface OrganizedResult {
  package_folder: string;
  saved_count: number;
  excel_file: string;
  skipped_junk?: string[];
}

interface ClassificationItem {
  file: string;
  folder: string;
  confidence: string;
  reason: string;
}

interface AiSummary {
  classifications?: ClassificationItem[];
  risks?: string[];
  emphases?: string[];
  questions?: string[];
}

interface ExpertStepItem {
  key: string;
  status: "done" | "info" | "warn";
  title_en: string;
  title_fa: string;
  detail_en?: string;
  detail_fa?: string;
}

export interface AiReviewResumeData {
  indent_number: string;
  initial_step: 0 | 1 | 2 | 3;
  registration: TenderRegistrationData;
  ai_summary?: AiSummary | null;
  organized?: OrganizedResult | null;
  model_name?: string | null;
}

interface AiReviewProcessingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  payload: AiReviewPayload | null;
  resumeData?: AiReviewResumeData | null;
  onSaved?: () => void;
}

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function todayFormatted(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${now.getFullYear()}`;
}

const SLIDES = [
  { id: 0, en: "Customer & Consultants", fa: "کارفرما و مشاورین" },
  { id: 1, en: "Plant & Project", fa: "پلنت و پروژه" },
  { id: 2, en: "Contacts", fa: "رابطین" },
  { id: 3, en: "Analyze Files", fa: "تحلیل فایل‌ها" },
] as const;

export function AiReviewProcessingDialog({
  open,
  onOpenChange,
  title,
  payload,
  resumeData,
  onSaved,
}: AiReviewProcessingDialogProps) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const router = useRouter();

  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState<0 | 1 | 2 | 3>(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [skippedSteps, setSkippedSteps] = useState<number[]>([]);
  const [phase, setPhase] = useState<"checking" | "resolving" | "ready" | "running" | "done" | "error">("checking");
  const [modelName, setModelName] = useState<string>("");
  const [storagePath, setStoragePath] = useState<string>("");
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<AiSummary | null>(null);
  const [organized, setOrganized] = useState<OrganizedResult | null>(null);
  const [savingDecision, setSavingDecision] = useState(false);
  const [showDeclineInput, setShowDeclineInput] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [draftSavedNo, setDraftSavedNo] = useState<string>("");
  const [dirtyStep, setDirtyStep] = useState<number | null>(null);
  const [expertSteps, setExpertSteps] = useState<ExpertStepItem[]>([]);
  const [showExpertReport, setShowExpertReport] = useState(false);
  const [registration, setRegistration] = useState<TenderRegistrationData>(() => ({
    calendar_mode: "christian",
    christian_date: todayFormatted(),
    esp_production: "Tower Internal",
    rev: "00",
    is_new: true,
    contacts: [],
  }));

  const saveDraftSilently = async (opts: {
    stepToSave: number;
    regToSave: TenderRegistrationData;
    summaryToSave?: AiSummary | null;
    organizedToSave?: OrganizedResult | null;
    modelToSave?: string;
    completedToSave?: number[];
    skippedToSave?: number[];
  }) => {
    if (!payload) return;
    try {
      const regWithMeta = {
        ...opts.regToSave,
        _current_step: Math.max(0, Math.min(3, opts.stepToSave)),
        _completed_steps: opts.completedToSave ?? completedSteps,
        _skipped_steps: opts.skippedToSave ?? skippedSteps,
      };
      const res = await fetchWithTimeout("/api/tenders/ai-review/indents", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          status: "draft",
          source: payload.source,
          indent_number: opts.regToSave.indent_number || draftSavedNo || undefined,
          quotation_number: opts.regToSave.quotation_number || payload.rfq_code || undefined,
          registration: regWithMeta,
          ai_summary: opts.summaryToSave ?? summary,
          organized_folder: (opts.organizedToSave ?? organized)?.package_folder || null,
          excel_file: (opts.organizedToSave ?? organized)?.excel_file || null,
          file_count: payload.files.length,
          model_name: opts.modelToSave ?? (modelName || null),
        }),
      }, 20000);
      const json = await res.json().catch(() => ({}));
      const savedNo = json?.item?.indent_number;
      if (savedNo && typeof savedNo === "string") {
        setDraftSavedNo(savedNo);
        setRegistration((prev) =>
          prev.indent_number === savedNo ? prev : { ...prev, indent_number: savedNo }
        );
      }
    } catch {
      // Fail-safe: never interrupt user flow if background draft save fails
    }
  };

  useEffect(() => {
    if (!open || !payload) return;

    // If resuming from "In Progress", hydrate directly without re-running AI extraction!
    if (resumeData) {
      const regMeta = resumeData.registration as TenderRegistrationData & {
        _completed_steps?: number[];
        _skipped_steps?: number[];
      };
      setStep(resumeData.initial_step);
      setMaxUnlockedStep(resumeData.initial_step);
      setCompletedSteps(Array.isArray(regMeta._completed_steps) ? regMeta._completed_steps : []);
      setSkippedSteps(Array.isArray(regMeta._skipped_steps) ? regMeta._skipped_steps : []);
      setModelName(resumeData.model_name || "");
      setDraftSavedNo(resumeData.indent_number || "");
      setRegistration({
        ...resumeData.registration,
        indent_number: resumeData.indent_number || resumeData.registration.indent_number,
      });
      setSummary(resumeData.ai_summary || null);
      setOrganized(resumeData.organized || null);
      setErrorMsg(null);
      setPhase(resumeData.organized ? "done" : "ready");
      setProgress(resumeData.organized ? 100 : 65);
      setStatusText(
        isFa
          ? `ادامه بررسی ${resumeData.indent_number} از مرحله ${resumeData.initial_step + 1}`
          : `Resuming ${resumeData.indent_number} from step ${resumeData.initial_step + 1}`
      );
      return;
    }

    let cancelled = false;
    setStep(0);
    setMaxUnlockedStep(0);
    setCompletedSteps([]);
    setSkippedSteps([]);
    setDraftSavedNo("");
    setExpertSteps([]);
    setShowExpertReport(false);
    setPhase("checking");
    setModelName("");
    setStoragePath("");
    setProgress(12);
    setErrorMsg(null);
    setSummary(null);
    setOrganized(null);
    setStatusText(
      isFa ? "در حال بررسی اتصال به هوش مصنوعی..." : "Checking live AI connection..."
    );

    const runInitialFlow = async () => {
      try {
        // 1. Live AI preflight
        const preRes = await fetchWithTimeout("/api/tenders/ai-review/preflight", {
          method: "POST",
          headers: authHeaders(),
        }, 30000);
        const preJson = await preRes.json().catch(() => ({}));
        if (cancelled) return;

        if (preJson.model_name) setModelName(preJson.model_name);
        if (preJson.storage_path) setStoragePath(preJson.storage_path);

        if (!preRes.ok || !preJson.ok) {
          setPhase("error");
          setProgress(100);
          if (preRes.status === 401) {
            setStatusText(
              isFa ? "ابتدا وارد حساب کاربری خود شوید." : "Please sign in first."
            );
            setErrorMsg(
              isFa
                ? "برای اجرای بررسی هوشمند (AI Review)، لطفاً ابتدا وارد سامانه شوید."
                : "Authentication required. Please log in first to run AI Review."
            );
            return;
          }
          setStatusText(isFa ? "اتصال به هوش مصنوعی برقرار نشد." : "AI connection failed.");
          setErrorMsg(
            preJson.error || preJson.detail || "Could not connect to the configured Google AI model."
          );
          void saveDraftSilently({
            stepToSave: 0,
            regToSave: {
              christian_date: todayFormatted(),
              esp_production: "Tower Internal",
              rev: "00",
              is_new: true,
              customer: payload.company || "",
              project_title: payload.subject || "",
              quotation_number: payload.rfq_code || "",
              contacts: [],
            },
            modelToSave: preJson.model_name || "",
          });
          return;
        }

        // 2. Resolve Customer, Project, Plant, Contact(s) & Consultants using CUSTORERAI.md
        // When real files (PDF/Excel/Word/DXF/ZIP) are attached, upload them so their REAL text is read first!
        setPhase("resolving");
        setProgress(40);
        setStatusText(
          isFa
            ? payload.rawFiles && payload.rawFiles.length > 0
              ? `در حال خواندن ${payload.rawFiles.length} فایل (PDF/Excel/Word) و استخراج اطلاعات...`
              : "در حال استخراج اطلاعات کارفرما، پروژه و رابطین..."
            : payload.rawFiles && payload.rawFiles.length > 0
              ? `Reading ${payload.rawFiles.length} file(s) and extracting details...`
              : "Extracting customer, project, and contact details..."
        );

        let regRes: Response;
        if (payload.rawFiles && payload.rawFiles.length > 0) {
          const fd = new FormData();
          const relativePaths = payload.rawFiles.map(
            (f) => (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name
          );
          fd.append(
            "metadata_json",
            JSON.stringify({
              source: payload.source,
              output_language: payload.output_language || "en",
              rfq_code: payload.rfq_code,
              company: payload.company,
              subject: payload.subject,
              body_text: payload.body_text,
              relative_paths: relativePaths,
            })
          );
          for (const file of payload.rawFiles) {
            fd.append("files", file, file.name);
          }
          const token = getAuthToken();
          const headers: Record<string, string> = { Accept: "application/json" };
          if (token) headers.Authorization = `Bearer ${token}`;
          regRes = await fetchWithTimeout("/api/tenders/ai-review/resolve-registration-files", {
            method: "POST",
            headers,
            body: fd,
          }, 180000);
        } else {
          regRes = await fetchWithTimeout("/api/tenders/ai-review/resolve-registration", {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({
              source: payload.source,
              output_language: payload.output_language || "en",
              rfq_code: payload.rfq_code,
              company: payload.company,
              subject: payload.subject,
              body_text: payload.body_text,
              files: payload.files,
            }),
          }, 120000);
        }
        const regJson = await regRes.json().catch(() => ({}));
        if (cancelled) return;
        if (Array.isArray(regJson.expert_steps)) {
          setExpertSteps(regJson.expert_steps);
        }
        if (regJson.organized) {
          setOrganized(regJson.organized);
        }

        let nextReg: TenderRegistrationData;
        if (regRes.ok && regJson.registration) {
          nextReg = {
            calendar_mode: "christian",
            christian_date: todayFormatted(),
            esp_production: "Tower Internal",
            rev: "00",
            is_new: true,
            ...regJson.registration,
            customer: regJson.registration.customer || payload.company || "",
            quotation_number: payload.rfq_code || "",
          };
          setRegistration((prev) => ({ ...prev, ...nextReg }));
          setProgress(65);
          setStatusText(
            isFa
              ? "اطلاعات استخراج و در «در حال بررسی» ذخیره شد. مراحل را تأیید کنید."
              : "Data extracted and saved to In Progress. Review and confirm each step."
          );
        } else {
          nextReg = {
            calendar_mode: "christian",
            christian_date: todayFormatted(),
            esp_production: "Tower Internal",
            rev: "00",
            is_new: true,
            customer: payload.company || "",
            project_title: payload.subject || "",
            quotation_number: payload.rfq_code || "",
            contacts: [],
          };
          setRegistration((prev) => ({ ...prev, ...nextReg }));
          setProgress(55);
          setStatusText(
            isFa
              ? "ذخیره در «در حال بررسی» انجام شد — لطفاً فیلدهای خالی را تکمیل کنید."
              : "Saved to In Progress — please complete any missing fields."
          );
          if (regJson.error) {
            setErrorMsg(regJson.error);
          }
        }
        setPhase("ready");
        void saveDraftSilently({
          stepToSave: 0,
          regToSave: nextReg,
          modelToSave: regJson.model_name || preJson.model_name || "",
        });
      } catch (err: unknown) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : "Network error during AI review.";
        setErrorMsg(msg);
        setPhase("error");
        setProgress(100);
        setStatusText(isFa ? "خطا در ارتباط با سرور" : "Connection error");
        void saveDraftSilently({
          stepToSave: 0,
          regToSave: {
            christian_date: todayFormatted(),
            esp_production: "Tower Internal",
            rev: "00",
            is_new: true,
            customer: payload.company || "",
            project_title: payload.subject || "",
            quotation_number: payload.rfq_code || "",
            contacts: [],
          },
        });
      }
    };

    void runInitialFlow();
    return () => {
      cancelled = true;
    };
  }, [open, payload, resumeData, isFa]);

  const handleAnalyzeFiles = async () => {
    if (!payload) return;
    setPhase("running");
    setProgress(75);
    setErrorMsg(null);
    setSummary(null);
    setOrganized(null);
    setStatusText(
      isFa
        ? `در حال تحلیل و دسته‌بندی ${payload.files.length} فایل...`
        : `Analyzing and organizing ${payload.files.length} file(s)...`
    );

    try {
      let runRes: Response;
      // If Stage 1 already saved the package folder & AI_Quotation_Summary.xlsx on disk,
      // organize straight from that Excel — zero re-reading of PDFs and zero extra tokens!
      if (organized?.package_folder) {
        runRes = await fetchWithTimeout("/api/tenders/ai-review/organize-from-excel", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ package_folder: organized.package_folder }),
        }, 120000);
      } else if (payload.rawFiles && payload.rawFiles.length > 0) {
        const fd = new FormData();
        const relativePaths = payload.rawFiles.map(
          (f) => (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name
        );
        fd.append(
          "metadata_json",
          JSON.stringify({
            source: payload.source,
            output_language: payload.output_language || "en",
            rfq_code: registration.quotation_number || payload.rfq_code,
            company: registration.customer || payload.company,
            subject: registration.project_title || payload.subject,
            body_text: payload.body_text,
            relative_paths: relativePaths,
          })
        );
        for (const file of payload.rawFiles) {
          fd.append("files", file, file.name);
        }
        const token = getAuthToken();
        const headers: Record<string, string> = { Accept: "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;
        runRes = await fetchWithTimeout("/api/tenders/ai-review/execute", {
          method: "POST",
          headers,
          body: fd,
        }, 180000);
      } else {
        runRes = await fetchWithTimeout("/api/tenders/ai-review/run", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            source: payload.source,
            rfq_code: registration.quotation_number || payload.rfq_code,
            company: registration.customer || payload.company,
            subject: registration.project_title || payload.subject,
            body_text: payload.body_text,
            files: payload.files,
          }),
        }, 180000);
      }

      const runJson = await runRes.json().catch(() => ({}));
      if (runJson.model_name) setModelName(runJson.model_name);
      if (runJson.storage_path) setStoragePath(runJson.storage_path);

      if (!runRes.ok || !runJson.ok) {
        setPhase("error");
        setProgress(100);
        setStatusText(isFa ? "خطا در تحلیل فایل‌ها" : "File analysis failed");
        setErrorMsg(runJson.error || runJson.detail || "AI file analysis failed.");
        return;
      }

      if (runJson.summary) setSummary(runJson.summary);
      if (runJson.organized) setOrganized(runJson.organized);
      setPhase("done");
      setProgress(100);
      setStatusText(
        isFa ? "تحلیل و دسته‌بندی با موفقیت کامل شد." : "Analysis and organization completed."
      );
    } catch (err: unknown) {
      setPhase("error");
      setProgress(100);
      setStatusText(isFa ? "خطا در تحلیل فایل‌ها" : "File analysis failed");
      setErrorMsg(err instanceof Error ? err.message : "Network error during analysis.");
    }
  };

  const handleSaveDecision = async (decision: "quoted" | "declined") => {
    if (!payload) return;
    setSavingDecision(true);
    try {
      const res = await fetchWithTimeout("/api/tenders/ai-review/indents", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          status: decision,
          decline_reason: decision === "declined" ? declineReason.trim() || null : null,
          source: payload.source,
          indent_number: registration.indent_number || undefined,
          quotation_number: registration.quotation_number || payload.rfq_code || undefined,
          registration,
          ai_summary: summary,
          organized_folder: organized?.package_folder || null,
          excel_file: organized?.excel_file || null,
          file_count: payload.files.length,
          model_name: modelName || null,
        }),
      }, 20000);
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        throw new Error(json?.detail || `HTTP ${res.status}`);
      }
      const savedNo = json?.item?.indent_number || "";
      toast.success(
        decision === "quoted"
          ? isFa
            ? `پروژه با شماره ${savedNo} در بخش کوتیشن‌ها ثبت شد.`
            : `Saved ${savedNo} to Quotations.`
          : isFa
            ? `پروژه با شماره ${savedNo} در بخش دکلاین‌ها ثبت شد.`
            : `Saved ${savedNo} to Declines.`
      );
      setShowDeclineInput(false);
      setDeclineReason("");
      onOpenChange(false);
      onSaved?.();
      router.push(decision === "quoted" ? "/tenders/quotations" : "/tenders/declines");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save indent.");
    } finally {
      setSavingDecision(false);
    }
  };

  const isBusy = phase === "checking" || phase === "resolving" || phase === "running" || savingDecision;
  const contactCount = Array.isArray(registration.contacts) ? registration.contacts.length : 0;

  // Live file inventory for the Expert Briefing while AI is reading
  const fileInventory = (() => {
    const files = payload?.files || [];
    let pdf = 0, xls = 0, doc = 0, zip = 0, cad = 0, img = 0;
    for (const f of files) {
      const name = (f.relative_path || f.name || "").toLowerCase();
      const ext = name.includes(".") ? name.split(".").pop() || "" : "";
      if (ext === "pdf") pdf++;
      else if (ext === "xlsx" || ext === "xls") xls++;
      else if (ext === "docx" || ext === "doc") doc++;
      else if (ext === "zip" || ext === "rar") zip++;
      else if (ext === "dwg" || ext === "dxf") cad++;
      else if (["png", "jpg", "jpeg", "webp", "tif", "tiff", "bmp"].includes(ext)) img++;
    }
    const labels: string[] = [];
    if (pdf) labels.push(`${pdf} PDF`);
    if (xls) labels.push(`${xls} Excel`);
    if (doc) labels.push(`${doc} Word`);
    if (zip) labels.push(`${zip} ZIP/RAR`);
    if (cad) labels.push(`${cad} CAD`);
    if (img) labels.push(`${img} Image`);
    return { total: files.length, pdf, zip, cad, img, labels };
  })();

  const handleRegistrationChange = (next: TenderRegistrationData) => {
    setRegistration(next);
    // Editing any step invalidates its Confirm/Skip state and locks subsequent steps
    // until the user explicitly confirms or skips this step again.
    if (step < 3) {
      setCompletedSteps((prev) => prev.filter((x) => x !== step));
      setSkippedSteps((prev) => prev.filter((x) => x !== step));
      setMaxUnlockedStep((prev) => (prev > step ? step : prev));
      setDirtyStep(step);
    }
  };

  // True only when steps 0, 1, 2 are each explicitly confirmed or skipped
  const allPriorStepsResolved = [0, 1, 2].every(
    (s) => completedSteps.includes(s) || skippedSteps.includes(s)
  );
  // 1) AI Data Extraction (checking -> resolving -> ready/done)
  const extractPct =
    phase === "checking"
      ? 35
      : phase === "resolving"
        ? 72
        : phase === "error"
          ? Math.min(100, Math.round(progress))
          : 100;
  const extractDone = phase === "ready" || phase === "running" || phase === "done";

  // 2) User Review & Confirmation (slides 0..3 + final file analysis)
  const confirmPct =
    phase === "checking" || phase === "resolving"
      ? 0
      : phase === "done"
        ? 100
        : phase === "running"
          ? 92
          : Math.round((step / 3) * 85);
  const overallPct = Math.round((extractPct + confirmPct) / 2);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl w-[calc(100%-2rem)] max-h-[88vh] p-0 overflow-hidden flex flex-col gap-0 rounded-2xl">
        {/* Clean Header + Percentage Progress (No Console) */}
        <DialogHeader className="px-6 pt-5 pb-4 pe-14 border-b border-border/60 shrink-0 text-start space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              {phase === "error" ? (
                <WarningCircle className="size-5 text-destructive shrink-0" weight="fill" />
              ) : phase === "done" ? (
                <CheckCircle className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0" weight="fill" />
              ) : (
                <Sparkle className="size-5 text-primary shrink-0" weight="duotone" />
              )}
              <span>{title || (isFa ? "بررسی هوشمند مناقصه" : "AI Tender Review")}</span>
            </DialogTitle>

            <div className="flex items-center gap-2">
              {modelName && (
                <Badge variant="secondary" className="text-[11px] font-mono gap-1">
                  <Cpu className="size-3 text-primary" />
                  {modelName}
                </Badge>
              )}
              <Badge
                variant="outline"
                className={cn(
                  "text-[11px] font-semibold tabular-nums",
                  phase === "done" && "border-emerald-500/40 text-emerald-700 dark:text-emerald-400",
                  phase === "error" && "border-destructive/40 text-destructive"
                )}
              >
                {overallPct}%
              </Badge>
            </div>
          </div>

          <DialogDescription className="sr-only">
            {isFa ? "فرآیند مرحله‌به‌مرحله بررسی هوشمند مناقصه" : "Step-by-step AI tender review wizard"}
          </DialogDescription>

          {/* Dual Continuous Progress Bars: Extraction (Blue->Green) + Confirmation (Violet->Green) */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5 w-full">
              {/* Bar 1: AI Data Extraction */}
              <div className="h-2.5 w-full rounded-s-full rounded-e-sm bg-muted overflow-hidden">
                <div
                  className={cn(
                    "h-full transition-all duration-500 ease-out",
                    phase === "error"
                      ? "bg-destructive"
                      : extractDone
                        ? "bg-emerald-500"
                        : "bg-sky-500"
                  )}
                  style={{ width: `${extractPct}%` }}
                />
              </div>
              {/* Bar 2: User Review & Confirmation */}
              <div className="h-2.5 w-full rounded-s-sm rounded-e-full bg-muted overflow-hidden">
                <div
                  className={cn(
                    "h-full transition-all duration-500 ease-out",
                    phase === "done"
                      ? "bg-emerald-500"
                      : "bg-violet-500"
                  )}
                  style={{ width: `${confirmPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 truncate text-muted-foreground">
                  <span
                    className={cn(
                      "size-2 rounded-full shrink-0",
                      phase === "error"
                        ? "bg-destructive"
                        : extractDone
                          ? "bg-emerald-500"
                          : "bg-sky-500 animate-pulse"
                    )}
                  />
                  <span className={cn("truncate", extractDone && "text-emerald-700 dark:text-emerald-400 font-medium")}>
                    {extractDone
                      ? isFa ? "۱. استخراج داده‌ها (تکمیل شد)" : "1. Data Extraction (Done)"
                      : isFa ? "۱. در حال استخراج داده‌ها..." : "1. Extracting Data..."}
                  </span>
                </span>
                <span className="tabular-nums font-semibold shrink-0 text-foreground">{extractPct}%</span>
              </div>

              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 truncate text-muted-foreground">
                  <span
                    className={cn(
                      "size-2 rounded-full shrink-0",
                      phase === "done"
                        ? "bg-emerald-500"
                        : confirmPct > 0
                          ? "bg-violet-500"
                          : "bg-muted-foreground/30"
                    )}
                  />
                  <span className={cn("truncate", phase === "done" && "text-emerald-700 dark:text-emerald-400 font-medium")}>
                    {phase === "done"
                      ? isFa ? "۲. بررسی و تأیید (تکمیل شد)" : "2. Review & Confirm (Done)"
                      : isFa ? "۲. بررسی و تأیید کاربر" : "2. Review & Confirm"}
                  </span>
                </span>
                <span className="tabular-nums font-semibold shrink-0 text-foreground">{confirmPct}%</span>
              </div>
            </div>

            {statusText && (
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-0.5">
                {isBusy && <SpinnerGap className="size-3 animate-spin text-primary shrink-0" />}
                <span>{statusText}</span>
              </div>
            )}
          </div>

          {/* Sleek Stepper */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-0.5">
            {SLIDES.map((s, idx) => {
              const isCurrent = step === s.id;
              const isSkipped = skippedSteps.includes(s.id) && !completedSteps.includes(s.id);
              const isDone = completedSteps.includes(s.id) || (s.id === 3 && phase === "done");
              const isLocked = s.id > maxUnlockedStep;
              return (
                <Button
                  key={s.id}
                  type="button"
                  variant={isCurrent ? "default" : "outline"}
                  size="sm"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) setStep(s.id);
                  }}
                  title={
                    isLocked
                      ? isFa
                        ? "ابتدا مرحله فعلی را تأیید یا رد (Skip) کنید"
                        : "Confirm or skip the current step first"
                      : undefined
                  }
                  className={cn(
                    "h-7 gap-1.5 px-2.5 rounded-lg text-[11px] font-medium whitespace-nowrap",
                    isDone &&
                      !isCurrent &&
                      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/15",
                    isSkipped &&
                      !isCurrent &&
                      "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 border-dashed hover:bg-amber-500/15",
                    isLocked && "opacity-45 cursor-not-allowed"
                  )}
                >
                  <span className="size-4 rounded-full bg-background/20 flex items-center justify-center text-[10px] font-bold">
                    {isDone && !isCurrent ? (
                      <Check className="size-2.5" weight="bold" />
                    ) : isSkipped && !isCurrent ? (
                      "—"
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span>
                    {isFa ? s.fa : s.en}
                    {isSkipped && !isCurrent ? (isFa ? " (رد شده)" : " (Skipped)") : ""}
                  </span>
                </Button>
              );
            })}
          </div>
        </DialogHeader>

        {/* Slide Body */}
        <ScrollArea className="flex-1 min-h-0">
          <div className="px-6 py-5 space-y-4">
            {errorMsg && (
              <div className="rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-3 text-xs text-destructive flex items-center gap-2">
                <WarningCircle className="size-4 shrink-0" weight="fill" />
                <span>{errorMsg}</span>
              </div>
            )}

            {phase === "checking" || phase === "resolving" ? (
              <div className="py-6 space-y-4">
                <div className="flex flex-col items-center justify-center gap-2.5 text-center">
                  <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <SpinnerGap className="size-6 text-primary animate-spin" />
                  </div>
                  <div className="text-sm font-semibold text-foreground">{statusText}</div>
                  {fileInventory.labels.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      {fileInventory.labels.map((lbl) => (
                        <Badge key={lbl} variant="secondary" className="text-[11px] font-medium tabular-nums">
                          {lbl}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live AI Expert Briefing Checklist */}
                <div className="max-w-xl mx-auto rounded-2xl border border-border/80 bg-card p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/60">
                    <span className="font-semibold text-foreground inline-flex items-center gap-1.5">
                      <Sparkle className="size-4 text-primary" weight="duotone" />
                      {isFa ? "گزارش زنده کارشناس هوشمند" : "AI Expert Briefing"}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      CUSTORERAI.md
                    </Badge>
                  </div>
                  <ul className="space-y-2">
                    {[
                      {
                        done: phase === "resolving",
                        active: phase === "checking",
                        text: isFa ? "اتصال زنده به مدل هوش مصنوعی" : "Connecting to active AI model",
                      },
                      {
                        done: phase === "resolving",
                        active: false,
                        text: fileInventory.total > 0
                          ? isFa
                            ? `دریافت ${fileInventory.total} فایل (${fileInventory.labels.join("، ") || "سند"})`
                            : `Received ${fileInventory.total} file(s) (${fileInventory.labels.join(", ") || "docs"})`
                          : isFa ? "دریافت متن نامه درخواست" : "Received request letter text",
                      },
                      ...(fileInventory.zip > 0
                        ? [
                            {
                              done: false,
                              active: phase === "resolving",
                              text: isFa
                                ? `بازکردن ${fileInventory.zip} فایل فشرده (ZIP/RAR) و بررسی مدارک داخلی`
                                : `Opening ${fileInventory.zip} archive(s) and scanning inner files`,
                            },
                          ]
                        : []),
                      {
                        done: false,
                        active: phase === "resolving",
                        text: isFa
                          ? "خواندن متن و تایتل‌بلاک PDFها (استخراج کارفرما، بهره‌بردار، مشاورین و رابطین)"
                          : "Reading PDFs & title blocks (customer, end user, consultants & contacts)",
                      },
                      {
                        done: false,
                        active: phase === "resolving",
                        text: isFa
                          ? "تطبیق با دیتابیس داخلی ESP و بررسی ظرفیت و لایسنسور در منابع رسمی"
                          : "Matching ESP CRM & verifying capacity and licensor from official sources",
                      },
                    ].map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-0.5 shrink-0">
                          {item.done ? (
                            <CheckCircle className="size-4 text-emerald-600 dark:text-emerald-400" weight="fill" />
                          ) : item.active ? (
                            <SpinnerGap className="size-4 text-sky-500 animate-spin" />
                          ) : (
                            <span className="block size-2 m-1 rounded-full bg-muted-foreground/35" />
                          )}
                        </span>
                        <span className={cn(item.done ? "text-foreground" : item.active ? "text-foreground font-medium" : "text-muted-foreground")}>
                          {item.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : step < 3 ? (
              <div className="space-y-3">
                {expertSteps.length > 0 && (
                  <div className="rounded-xl border border-border/70 bg-muted/20 overflow-hidden">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowExpertReport((v) => !v)}
                      className="w-full h-9 px-3.5 rounded-none flex items-center justify-between text-xs font-medium hover:bg-muted/40"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkle className="size-3.5 text-primary" weight="duotone" />
                        <span>
                          {isFa
                            ? `گزارش کارشناس هوشمند (${expertSteps.length} گام انجام شد)`
                            : `AI Expert Briefing (${expertSteps.length} steps completed)`}
                        </span>
                      </span>
                      <span className="text-[11px] text-primary">
                        {showExpertReport
                          ? isFa ? "بستن" : "Hide"
                          : isFa ? "مشاهده" : "Show"}
                      </span>
                    </Button>
                    {showExpertReport && (
                      <ul className="px-4 py-3 border-t border-border/60 space-y-2 text-[11px] bg-card">
                        {expertSteps.map((st, idx) => (
                          <li key={`${st.key}-${idx}`} className="flex items-start gap-2">
                            <CheckCircle
                              className={cn(
                                "size-3.5 mt-0.5 shrink-0",
                                st.status === "warn" ? "text-amber-500" : "text-emerald-600 dark:text-emerald-400"
                              )}
                              weight="fill"
                            />
                            <div className="min-w-0">
                              <div className="font-medium text-foreground">
                                {isFa ? st.title_fa : st.title_en}
                              </div>
                              {(st.detail_fa || st.detail_en) && (
                                <div className="text-muted-foreground">
                                  {isFa ? st.detail_fa : st.detail_en}
                                </div>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                {dirtyStep === step && (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <WarningCircle className="size-4 shrink-0" weight="fill" />
                    <span>
                      {isFa
                        ? "این مرحله ویرایش شد. برای ادامه به مراحل بعدی، باید دوباره آن را «تأیید» یا «رد (Skip)» کنید."
                        : "This step was modified. You must Confirm or Skip it again before continuing."}
                    </span>
                  </div>
                )}
                <TenderRegistrationPanel
                  step={step as 0 | 1 | 2}
                  value={registration}
                  onChange={handleRegistrationChange}
                  rawFiles={payload?.rawFiles}
                />
              </div>
            ) : (
              /* SLIDE 4: Analyze & Organize Files Summary */
              <div className="space-y-4 text-xs animate-in fade-in duration-150">
                <div>
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <FolderOpen className="size-4 text-primary" weight="duotone" />
                    {isFa ? "مرحله ۴: تحلیل و دسته‌بندی فایل‌ها" : "Step 4: Analyze & Organize Files"}
                  </h3>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {isFa
                      ? "خلاصه اطلاعات تأییدشده را ببینید و دکمه شروع تحلیل فایل‌ها را بزنید."
                      : "Review your confirmed summary and start file classification and extraction."}
                  </p>
                </div>

                {/* Confirmed Summary Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "کارفرما" : "Customer"}</div>
                    <div className="font-semibold text-foreground truncate mt-0.5">
                      {registration.customer || "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "بهره‌بردار" : "End User"}</div>
                    <div className="font-semibold text-foreground truncate mt-0.5">
                      {registration.end_user || "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "تعداد رابطین" : "Contacts"}</div>
                    <div className="font-semibold text-foreground tabular-nums mt-0.5">
                      {contactCount}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="text-[10px] text-muted-foreground">{isFa ? "تعداد فایل‌ها" : "Files"}</div>
                    <div className="font-semibold text-foreground tabular-nums mt-0.5">
                      {payload?.files.length ?? 0}
                    </div>
                  </div>
                </div>

                {storagePath && (
                  <div className="rounded-xl border border-border/70 bg-card px-4 py-2.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <FolderOpen className="size-4 text-primary shrink-0" />
                    <span className="truncate font-mono" dir="ltr">
                      {storagePath}
                    </span>
                  </div>
                )}

                {organized && (
                  <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-1.5">
                    <div className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle className="size-4 shrink-0" weight="fill" />
                      <span>
                        {isFa
                          ? `${organized.saved_count} فایل در ساختار ۱۳ پوشه‌ای دسته‌بندی و ذخیره شد`
                          : `Organized ${organized.saved_count} file(s) into the 13-folder structure`}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-foreground break-all" dir="ltr">
                      {organized.package_folder}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {isFa ? `فایل اکسل خلاصه: ${organized.excel_file}` : `Excel Summary: ${organized.excel_file}`}
                    </div>
                  </div>
                )}

                {summary && (
                  <div className="space-y-3">
                    {Array.isArray(summary.classifications) && summary.classifications.length > 0 && (
                      <div className="rounded-2xl border border-border bg-card overflow-hidden">
                        <div className="px-4 py-2.5 bg-muted/30 border-b border-border font-semibold">
                          {isFa ? "دسته‌بندی مدارک" : "Document Classifications"}
                        </div>
                        <div className="divide-y divide-border/70">
                          {summary.classifications.map((item, i) => (
                            <div key={i} className="px-4 py-2.5 flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-medium text-foreground truncate">{item.file}</div>
                                <div className="font-mono text-[11px] text-primary break-all" dir="ltr">
                                  {item.folder}
                                </div>
                              </div>
                              <Badge variant="outline" className="text-[10px] shrink-0">
                                {item.confidence}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {Array.isArray(summary.questions) && summary.questions.length > 0 && (
                      <div className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
                        <div className="font-semibold text-foreground">
                          {isFa ? "سوالات فنی و ابهامات" : "Open Questions"}
                        </div>
                        <ul className="list-disc ps-5 space-y-1 text-muted-foreground">
                          {summary.questions.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {Array.isArray(summary.risks) && summary.risks.length > 0 && (
                      <div className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
                        <div className="font-semibold text-foreground">
                          {isFa ? "ریسک‌های شناسایی‌شده" : "Identified Risks"}
                        </div>
                        <ul className="list-disc ps-5 space-y-1 text-muted-foreground">
                          {summary.risks.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
                {showDeclineInput && (
                  <div className="rounded-2xl border border-destructive/35 bg-destructive/5 p-4 space-y-2.5">
                    <div className="text-xs font-semibold text-destructive">
                      {isFa ? "دلیل دکلاین پروژه (اختیاری)" : "Decline Reason (Optional)"}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        value={declineReason}
                        onChange={(e) => setDeclineReason(e.target.value)}
                        placeholder={
                          isFa
                            ? "مثلاً خارج از اسکوپ تولید، زمان‌بندی نامناسب..."
                            : "e.g. Out of scope, tight delivery schedule..."
                        }
                        className="h-9 text-xs bg-background"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={savingDecision}
                        onClick={() => void handleSaveDecision("declined")}
                        className="h-9 px-4 shrink-0 gap-1.5"
                      >
                        {savingDecision && <SpinnerGap className="size-3.5 animate-spin" />}
                        <span>{isFa ? "ثبت در دکلاین‌ها" : "Confirm Decline"}</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Clean Slide Navigation Footer */}
        <DialogFooter className="mx-0 mb-0 px-6 py-3.5 border-t border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-2 shrink-0 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => (step > 0 ? setStep((step - 1) as 0 | 1 | 2 | 3) : onOpenChange(false))}
            disabled={isBusy}
            className="gap-1.5 rounded-xl"
          >
            {step > 0 && <ArrowLeft className="size-3.5" />}
            <span>{step > 0 ? (isFa ? "مرحله قبل" : "Back") : (isFa ? "بستن" : "Close")}</span>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {step < 3 ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const nextStep = (step + 1) as 0 | 1 | 2 | 3;
                    const nextSkipped = Array.from(new Set([...skippedSteps, step]));
                    const nextCompleted = completedSteps.filter((x) => x !== step);
                    setSkippedSteps(nextSkipped);
                    setCompletedSteps(nextCompleted);
                    setDirtyStep(null);
                    setMaxUnlockedStep((prev) => (nextStep > prev ? nextStep : prev));
                    setStep(nextStep);
                    void saveDraftSilently({
                      stepToSave: nextStep,
                      regToSave: registration,
                      completedToSave: nextCompleted,
                      skippedToSave: nextSkipped,
                    });
                  }}
                  disabled={isBusy}
                  className="gap-1.5 rounded-xl text-muted-foreground hover:text-foreground"
                >
                  <span>{isFa ? "رد کردن این مرحله" : "Skip Step"}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const nextStep = (step + 1) as 0 | 1 | 2 | 3;
                    const nextCompleted = Array.from(new Set([...completedSteps, step]));
                    const nextSkipped = skippedSteps.filter((x) => x !== step);
                    setCompletedSteps(nextCompleted);
                    setSkippedSteps(nextSkipped);
                    setDirtyStep(null);
                    setMaxUnlockedStep((prev) => (nextStep > prev ? nextStep : prev));
                    setStep(nextStep);
                    void saveDraftSilently({
                      stepToSave: nextStep,
                      regToSave: registration,
                      completedToSave: nextCompleted,
                      skippedToSave: nextSkipped,
                    });
                  }}
                  disabled={isBusy}
                  className="gap-1.5 rounded-xl px-5 font-semibold"
                >
                  <span>{isFa ? "تأیید و ادامه" : "Confirm & Next"}</span>
                  <ArrowRight className="size-3.5" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy || !allPriorStepsResolved}
                  onClick={() => setShowDeclineInput((v) => !v)}
                  className="gap-1.5 rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <XCircle className="size-4" />
                  <span>{isFa ? "دکلاین" : "Decline"}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy || !allPriorStepsResolved}
                  onClick={() => void handleSaveDecision("quoted")}
                  className="gap-1.5 rounded-xl border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                >
                  <CheckCircle className="size-4" weight="duotone" />
                  <span>{isFa ? "تبدیل به کوتیشن" : "Convert to Quotation"}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleAnalyzeFiles()}
                  disabled={isBusy || phase === "error" || !allPriorStepsResolved}
                  className="gap-1.5 rounded-xl px-4 font-semibold"
                >
                  {phase === "running" ? (
                    <SpinnerGap className="size-4 animate-spin" />
                  ) : (
                    <Sparkle className="size-4" weight="duotone" />
                  )}
                  <span>
                    {phase === "done"
                      ? isFa
                        ? "تحلیل مجدد فایل‌ها"
                        : "Re-Analyze Files"
                      : isFa
                        ? "تحلیل فایل‌ها"
                        : "Analyze Files"}
                  </span>
                </Button>
              </>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
