// src/modules/projects/components/simplified/ProjectDetailView.tsx
"use client";

import React, { useState, useRef } from "react";
import { useLocale } from "next-intl";
import { motion } from "motion/react";
import { ArrowRight, ArrowLeft, Buildings as Building2, UserCheck, Clock, Paperclip, CheckCircle as CheckCircle2, Trash as Trash2, DownloadSimple as Download, Plus, X, FileText, CloudArrowUp as UploadCloud, SpinnerGap as Loader2, WarningCircle as AlertCircle, CalendarBlank as Calendar, EnvelopeOpen as MailCheck, Users, ShieldWarning, Sparkle, Tag, ClipboardText, FolderOpen, SquaresFour, Truck, BookOpen } from "@phosphor-icons/react";
import { IncotermsGuideDialog } from "./IncotermsGuideDialog";
import {
  ProjectTeamTab,
  ProjectRisksTab,
  ProjectSimilarTab,
  ProjectTagsTab,
} from "./ProjectEngineeringTabs";
import { ProjectDccCenter } from "./ProjectDccCenter";
import { ProjectMrTab } from "./ProjectMrTab";
import { ProjectOverviewDashboard } from "./ProjectOverviewDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BidiText } from "@/components/ui/bidi-text";
import { cn } from "@/lib/utils";
import { formatPersonName } from "@/lib/person-names";
import { toast } from "sonner";
import {
  PROJECT_TYPE_OPTIONS,
  type SimplifiedProject,
  type ProjectDocument,
  type ProjectStatus,
} from "../../types/simplified-projects.types";
import { simplifiedProjectsService } from "../../services/simplified-projects.service";
import { ProjectCategoryBadge } from "./ProjectCategoryBadge";
import { ProjectLettersList } from "../letters/ProjectLettersList";
import {
  getAttachmentIcon,
  readAttachmentFile,
  downloadAttachment,
} from "@/modules/tasks/components/TaskAttachmentList";

interface ProjectDetailViewProps {
  project: SimplifiedProject;
  isAdmin: boolean;
  onProjectUpdated: (project: SimplifiedProject) => void;
  onProjectDeleted: (projectId: string) => void;
  onBack: () => void;
}

const STATUS_CONFIG: Record<ProjectStatus, { labelFa: string; labelEn: string; color: string }> = {
  todo: { labelFa: "برای شروع و برنامه‌ریزی", labelEn: "To Start", color: "text-slate-600 bg-slate-100 dark:bg-slate-800" },
  in_progress: { labelFa: "در حال مهندسی و ساخت", labelEn: "In Progress", color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30" },
  review: { labelFa: "بازبینی و تایید کارفرما", labelEn: "Review & Approval", color: "text-pink-600 bg-pink-100 dark:bg-pink-900/30" },
  done: { labelFa: "تکمیل و تحویل نهایی", labelEn: "Completed", color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30" },
  on_hold: { labelFa: "متوقف شده", labelEn: "On Hold", color: "text-red-600 bg-red-100 dark:bg-red-900/30" },
};

function getProjectTypeLabel(typeKey: string, isRtl: boolean): string {
  const match = PROJECT_TYPE_OPTIONS.find(
    (opt) => opt.id === typeKey || opt.labelEn.toLowerCase() === typeKey.toLowerCase()
  );
  if (!match) return typeKey;
  return isRtl ? match.labelFa.split("(")[0].trim() : match.labelEn;
}

export function ProjectDetailView({
  project,
  isAdmin,
  onProjectUpdated,
  onProjectDeleted,
  onBack,
}: ProjectDetailViewProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "team" | "mr" | "risks" | "similar" | "tags" | "dcc">("overview");
  const [isIncotermsOpen, setIsIncotermsOpen] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const urgentRisks = (project.risks || []).filter(
    (r) => (r.severity === "critical" || r.severity === "high") && r.status !== "closed"
  );

  const statusCfg = STATUS_CONFIG[project.status] || STATUS_CONFIG.todo;

  const handleStatusChange = async (newStatus: ProjectStatus) => {
    setIsUpdatingStatus(true);
    try {
      const updated = await simplifiedProjectsService.updateProject(project.id, {
        status: newStatus,
      });
      onProjectUpdated(updated);
      toast.success(isRtl ? "وضعیت پروژه تغییر یافت." : "Project status updated.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update project status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handlePhaseToggle = async (phaseIndex: number) => {
    const phases = [...(project.schedule?.phases || [])];
    const ph = phases[phaseIndex];
    if (!ph) return;

    // Toggle: pending -> in_progress -> completed -> pending
    let nextStatus: "pending" | "in_progress" | "completed" = "in_progress";
    let nextProgress = 50;

    if (ph.status === "in_progress") {
      nextStatus = "completed";
      nextProgress = 100;
    } else if (ph.status === "completed") {
      nextStatus = "pending";
      nextProgress = 0;
    }

    phases[phaseIndex] = {
      ...ph,
      status: nextStatus,
      progress: nextProgress,
    };

    // Principled automated calculation of overall project status
    const totalPhases = phases.length;
    const completedPhases = phases.filter((p) => p.status === "completed" || p.progress >= 100).length;
    const totalProgress = phases.reduce((acc, p) => acc + (p.progress || 0), 0);
    const avgProgress = totalPhases > 0 ? Math.round(totalProgress / totalPhases) : 0;

    let computedStatus: ProjectStatus = "in_progress";
    if (completedPhases === totalPhases || avgProgress >= 100) {
      computedStatus = "done";
    } else if (phases.every((p) => p.status === "pending" && p.progress === 0)) {
      computedStatus = "todo";
    } else {
      const activePhases = phases.filter((p) => p.status === "in_progress");
      const hasReview = activePhases.some((p) => {
        const titleStr = ((p.title || "") + " " + (p.titleEn || "")).toLowerCase();
        return titleStr.includes("approval") || titleStr.includes("review") || titleStr.includes("تایید") || titleStr.includes("بازبینی");
      });
      computedStatus = hasReview ? "review" : "in_progress";
    }

    try {
      const updated = await simplifiedProjectsService.updateProject(project.id, {
        status: computedStatus,
        progressPercentage: avgProgress,
        schedule: {
          ...project.schedule,
          phases,
        },
      });
      onProjectUpdated(updated);
      toast.success(isRtl ? "وضعیت فاز به‌روزرسانی و وضعیت کلی پروژه به صورت خودکار محاسبه شد." : "Phase updated and project status recalculated.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update phase");
    }
  };

  const handleAddDocument = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const title = newDocTitle.trim() || (isRtl ? "مستند تکمیلی" : "Supplementary Document");
    setIsUploadingDoc(true);

    try {
      const newDocs: ProjectDocument[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const item = await readAttachmentFile(f);
        newDocs.push({
          id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          title: files.length > 1 ? `${title} (${i + 1})` : title,
          fileName: item.name,
          fileSize: item.size,
          fileType: item.type,
          url: item.url,
          uploadedAt: new Date().toISOString(),
          uploadedBy: isRtl ? "مدیر سیستم" : "System Admin",
        });
      }

      const updatedDocs = [...(project.documents || []), ...newDocs];
      const updated = await simplifiedProjectsService.updateProject(project.id, {
        documents: updatedDocs,
      });

      onProjectUpdated(updated);
      setNewDocTitle("");
      toast.success(isRtl ? "مستندات با موفقیت پیوست شدند." : "Documents uploaded.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload document");
    } finally {
      setIsUploadingDoc(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteDocument = async (docIndex: number) => {
    if (!confirm(isRtl ? "آیا از حذف این مستند اطمینان دارید؟" : "Delete document?")) return;
    const updatedDocs = (project.documents || []).filter((_, idx) => idx !== docIndex);
    try {
      const updated = await simplifiedProjectsService.updateProject(project.id, {
        documents: updatedDocs,
      });
      onProjectUpdated(updated);
      toast.success(isRtl ? "مستند حذف شد." : "Document removed.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete document");
    }
  };

  const handleDeleteProject = async () => {
    if (
      !confirm(
        isRtl
          ? `آیا از حذف کامل پروژه "${project.name}" اطمینان دارید؟`
          : `Permanently delete project "${project.name}"?`
      )
    )
      return;

    try {
      await simplifiedProjectsService.deleteProject(project.id);
      toast.success(isRtl ? "پروژه حذف شد." : "Project deleted.");
      onProjectDeleted(project.id);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete project");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12">
      {/* ── Back button ── */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onBack}
        className="rounded-xl gap-2 text-xs font-bold text-muted-foreground hover:text-foreground"
      >
        {isRtl ? <ArrowRight className="size-4" /> : <ArrowLeft className="size-4" />}
        <span>{isRtl ? "بازگشت به پروژه‌های اخیر" : "Back to Recent Projects"}</span>
      </Button>

      {/* ── Pinned Critical / High Risk Banner (Visible Across ALL Tabs) ── */}
      {urgentRisks.length > 0 && (
        <div className="p-3.5 sm:p-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="size-2.5 rounded-full bg-rose-600 animate-pulse mt-1.5 shrink-0" />
            <div className="min-w-0 text-start">
              <p className="text-xs sm:text-sm font-extrabold text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                <ShieldWarning className="size-4 shrink-0" weight="fill" />
                <span>
                  {isRtl
                    ? `هشدار: ${urgentRisks.length} ریسک بحرانی / بالا در این پروژه فعال است`
                    : `Alert: ${urgentRisks.length} Critical / High Open Risk${urgentRisks.length > 1 ? "s" : ""}`}
                </span>
              </p>
              <p className="text-[11px] text-rose-700/90 dark:text-rose-300/90 truncate mt-0.5">
                {urgentRisks.slice(0, 2).map((r) => r.title).join("  •  ")}
                {urgentRisks.length > 2 ? `  (+${urgentRisks.length - 2})` : ""}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setActiveTab("risks")}
            className="h-8 px-3 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shrink-0 self-start sm:self-center"
          >
            {isRtl ? "مشاهده ریسک‌ها" : "View Risks"}
          </Button>
        </div>
      )}

      {/* ── 1. Project Main Card ── */}
      <div className="bg-card rounded-3xl border border-border/60 shadow-xs overflow-hidden">
        {/* Top Tinted Header Band */}
        <div className="px-5 sm:px-7 py-5 bg-muted/20 border-b border-border/50 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  dir="ltr"
                  className="font-mono text-xs font-extrabold text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-lg"
                >
                  {project.espNumber}
                </span>
                <ProjectCategoryBadge category={project.category} size="sm" />
                <span className={cn("text-xs font-bold px-2.5 py-0.5 rounded-full", statusCfg.color)}>
                  {isRtl ? statusCfg.labelFa : statusCfg.labelEn}
                </span>
                <button
                  type="button"
                  onClick={() => setIsIncotermsOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 font-mono text-xs font-bold transition-colors cursor-pointer"
                  title={isRtl ? "مشاهده راهنمای Incoterms 2020" : "Open Incoterms® 2020 Guide"}
                >
                  <Truck className="size-3.5 shrink-0" />
                  <span dir="ltr">{project.incoterms || "EXW"}</span>
                  <BookOpen className="size-3 opacity-75" />
                </button>
              </div>

              <BidiText
                as="h1"
                text={project.name}
                className="text-xl sm:text-2xl font-extrabold text-foreground leading-snug"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex flex-col items-end px-3.5 py-1.5 rounded-xl bg-background border border-border/60">
                <span className="text-[10px] font-semibold text-muted-foreground">
                  {isRtl ? "مدت کل / پیشرفت" : "Duration / Progress"}
                </span>
                <span className="text-xs font-extrabold text-primary fa-num">
                  {project.schedule?.totalDays || 0} {isRtl ? "روز" : "days"} · {project.progressPercentage || 0}%
                </span>
              </div>
              {isAdmin && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleDeleteProject}
                  className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl shrink-0"
                  title={isRtl ? "حذف پروژه" : "Delete Project"}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}
            </div>
          </div>

          {project.description && (() => {
            const desc = project.description;
            const scopeKeywords = [
              { rx: /\bdesign\b/i, en: "Design", fa: "طراحی" },
              { rx: /\bengineering\b/i, en: "Engineering", fa: "مهندسی" },
              { rx: /\bmaterial\b/i, en: "Material Supply", fa: "تامین متریال" },
              { rx: /\bfabrication\b/i, en: "Fabrication", fa: "ساخت" },
              { rx: /\bshop\s*assembly\b/i, en: "Shop Assembly", fa: "مونتاژ کارگاهی" },
              { rx: /\btesting|inspection\b/i, en: "Testing", fa: "تست و بازرسی" },
              { rx: /\bpainting\b/i, en: "Painting", fa: "رنگ‌آمیزی" },
              { rx: /\bpacking\b/i, en: "Packing", fa: "بسته‌بندی" },
              { rx: /\bsupervision\b/i, en: "Supervision", fa: "نظارت" },
            ];
            const matchedScope = scopeKeywords.filter((k) => k.rx.test(desc));
            const mcMatch = desc.match(/\bMC\s*:\s*([A-Z0-9._-]+)/i);
            const porMatch = desc.match(/\bPOR\s*:\s*([A-Z0-9._/-]+)/i);

            return (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {matchedScope.length > 0 && (
                    <span className="text-[10.5px] font-bold text-muted-foreground me-1">
                      {isRtl ? "محدوده کار:" : "Scope:"}
                    </span>
                  )}
                  {matchedScope.map((k) => (
                    <span
                      key={k.en}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-background border border-border/70 text-[11px] font-semibold text-foreground/85"
                    >
                      <CheckCircle2 className="size-3 text-emerald-500 shrink-0" weight="fill" />
                      {isRtl ? k.fa : k.en}
                    </span>
                  ))}
                  {mcMatch && (
                    <span dir="ltr" className="px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/25 text-[10.5px] font-mono font-bold text-sky-700 dark:text-sky-300">
                      MC: {mcMatch[1]}
                    </span>
                  )}
                  {porMatch && (
                    <span dir="ltr" className="px-2 py-0.5 rounded-md bg-violet-500/10 border border-violet-500/25 text-[10.5px] font-mono font-bold text-violet-700 dark:text-violet-300">
                      POR: {porMatch[1]}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowFullDesc((v) => !v)}
                    className="ms-auto text-[11px] font-semibold text-primary hover:underline cursor-pointer shrink-0"
                  >
                    {showFullDesc
                      ? isRtl ? "بستن متن کامل" : "Hide Notes"
                      : isRtl ? "نمایش متن کامل" : "Full Notes"}
                  </button>
                </div>

                {showFullDesc && (
                  <div className="p-3 rounded-xl bg-background border border-border/60">
                    <BidiText
                      as="p"
                      text={desc}
                      className="text-xs text-muted-foreground leading-relaxed"
                    />
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Clean Symmetrical 3-Column Metadata Grid */}
        <div className="px-5 sm:px-7 py-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
            <div className="flex items-start gap-2.5 min-w-0">
              <Building2 className="size-4 text-primary shrink-0 mt-0.5" />
              <div className="min-w-0 text-start">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "کارفرما (Client)" : "Client"}
                </span>
                <BidiText text={project.client} className="font-bold text-foreground text-[13px] block leading-snug mt-0.5" />
              </div>
            </div>

            <div className="flex items-start gap-2.5 min-w-0">
              <Building2 className="size-4 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0 text-start">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "بهره‌بردار نهایی (End User)" : "End User"}
                </span>
                <BidiText text={project.endUser || "—"} className="font-bold text-foreground text-[13px] block leading-snug mt-0.5" />
              </div>
            </div>

            <div className="flex items-start gap-2.5 min-w-0">
              <Truck className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0 text-start">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "نحوه تحویل (Incoterms)" : "Delivery Terms (Incoterms)"}
                </span>
                <button
                  type="button"
                  onClick={() => setIsIncotermsOpen(true)}
                  className="inline-flex items-center gap-1.5 font-mono font-bold text-amber-700 dark:text-amber-300 hover:underline text-[13px] mt-0.5 cursor-pointer"
                >
                  <span dir="ltr">{project.incoterms || "EX-Work (EXW)"}</span>
                  <BookOpen className="size-3.5 opacity-80" />
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2.5 min-w-0">
              <FileText className="size-4 text-primary shrink-0 mt-0.5" />
              <div className="min-w-0 text-start">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "شماره قرارداد / P/O" : "P/O or Contract No."}
                </span>
                <span dir="ltr" className="font-mono font-bold text-foreground text-[13px] block mt-0.5">
                  {project.contractNo || "—"}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 min-w-0">
              <FileText className="size-4 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0 text-start">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "شماره کوتییشن" : "Quotation No."}
                </span>
                <span dir="ltr" className="font-mono font-bold text-foreground text-[13px] block mt-0.5">
                  {project.quotationNo || "—"}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 min-w-0">
              <Clock className="size-4 text-primary shrink-0 mt-0.5" />
              <div className="min-w-0 text-start">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "مدت کل اجرا" : "Total Time"}
                </span>
                <span className="font-bold text-primary text-[13px] fa-num block mt-0.5">
                  {project.schedule?.totalDays || 0} {isRtl ? "روز" : "days"}
                </span>
              </div>
            </div>
          </div>

          {/* Coordinators Row */}
          <div className="pt-4 border-t border-border/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
            <div className="flex items-start gap-2.5 min-w-0">
              <UserCheck className="size-4 text-primary shrink-0 mt-0.5" />
              <div className="min-w-0 text-start">
                <span className="text-[11px] text-muted-foreground block">
                  {isRtl ? "هماهنگ‌کننده مهندسی" : "Engineering Coordinator"}
                </span>
                <BidiText
                  text={formatPersonName(project.managerName, locale)}
                  className="font-bold text-foreground text-[13px] block mt-0.5"
                />
              </div>
            </div>

            {project.planningCoordinatorName && (
              <div className="flex items-start gap-2.5 min-w-0">
                <UserCheck className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                <div className="min-w-0 text-start">
                  <span className="text-[11px] text-muted-foreground block">
                    {isRtl ? "برنامه‌ریزی و کنترل پروژه" : "Planning & Control Coordinator"}
                  </span>
                  <BidiText
                    text={formatPersonName(project.planningCoordinatorName, locale)}
                    className="font-bold text-foreground text-[13px] block mt-0.5"
                  />
                </div>
              </div>
            )}

            {(project.clientCoordinatorName ||
              project.clientCoordinatorPhone ||
              project.clientCoordinatorEmail) && (
              <div className="flex items-start gap-2.5 min-w-0">
                <Building2 className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                <div className="min-w-0 text-start space-y-0.5">
                  <span className="text-[11px] text-muted-foreground block">
                    {isRtl ? "هماهنگ‌کننده کارفرما" : "Client Coordinator"}
                  </span>
                  {project.clientCoordinatorName && (
                    <BidiText
                      text={project.clientCoordinatorName}
                      className="font-bold text-foreground text-[13px] block leading-snug"
                    />
                  )}
                  {(project.clientCoordinatorPhone || project.clientCoordinatorEmail) && (
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-mono text-muted-foreground">
                      {project.clientCoordinatorPhone && (
                        <a dir="ltr" href={`tel:${project.clientCoordinatorPhone}`} className="hover:text-primary">
                          {project.clientCoordinatorPhone}
                        </a>
                      )}
                      {project.clientCoordinatorEmail && (
                        <a dir="ltr" href={`mailto:${project.clientCoordinatorEmail}`} className="hover:text-primary">
                          {project.clientCoordinatorEmail}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Service + Stages + Progress Footer */}
          <div className="pt-4 border-t border-border/40 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 flex-wrap">
              <div className="text-start min-w-0">
                <span className="text-[11px] text-muted-foreground me-1.5">
                  {isRtl ? "سرویس:" : "Service:"}
                </span>
                <BidiText text={project.service || "—"} className="font-semibold text-foreground text-xs" />
              </div>

              {project.projectTypes?.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                  <span className="text-[11px] text-muted-foreground me-1">
                    {isRtl ? "مراحل:" : "Stages:"}
                  </span>
                  {project.projectTypes.map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-bold text-[11px]"
                    >
                      <BidiText text={getProjectTypeLabel(t, isRtl)} />
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] font-semibold text-muted-foreground whitespace-nowrap">
                {isRtl ? "پیشرفت کل:" : "Progress:"}
              </span>
              <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${Math.max(0, Math.min(100, project.progressPercentage || 0))}%` }}
                />
              </div>
              <span className="text-xs font-extrabold text-primary fa-num whitespace-nowrap">
                {project.progressPercentage || 0}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Engineering Workspace Tab Bar ── */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-muted/50 border border-border/60 overflow-x-auto">
        {(
          [
            { key: "overview", labelFa: "نمای کلی و مدارک", labelEn: "Overview", icon: SquaresFour, count: 0 },
            { key: "mr", labelFa: "MR", labelEn: "MR", icon: FileText, count: (project.mrPackages || []).length },
            { key: "team", labelFa: "افراد درگیر", labelEn: "Team", icon: Users, count: (project.teamMembers || []).length },
            { key: "risks", labelFa: "ریسک‌ها", labelEn: "Risks", icon: ShieldWarning, count: (project.risks || []).length, alert: urgentRisks.length > 0 },
            { key: "similar", labelFa: "پروژه‌های مشابه", labelEn: "Similar Projects", icon: Sparkle, count: (project.similarProjects || []).length },
            { key: "tags", labelFa: "تگ‌ها", labelEn: "Tags", icon: Tag, count: (project.tags || []).length },
            { key: "dcc", labelFa: "کنترل مدارک (DCC)", labelEn: "DCC", icon: FolderOpen, count: (project.vdis || []).length + (project.dccDocuments || []).length },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all shrink-0 cursor-pointer",
                isActive
                  ? "bg-background text-primary shadow-xs border border-border/60"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span>{isRtl ? tab.labelFa : tab.labelEn}</span>
              {"alert" in tab && tab.alert && (
                <span className="size-2 rounded-full bg-rose-600 animate-pulse shrink-0" />
              )}
              {tab.count > 0 && (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px] font-bold fa-num",
                    "alert" in tab && tab.alert
                      ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      : isActive
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Active Engineering Workspace Tab ── */}
      {activeTab === "team" && (
        <ProjectTeamTab project={project} isRtl={isRtl} locale={locale} onProjectUpdated={onProjectUpdated} />
      )}
      {activeTab === "mr" && (
        <ProjectMrTab project={project} isRtl={isRtl} onProjectUpdated={onProjectUpdated} />
      )}
      {activeTab === "risks" && (
        <ProjectRisksTab project={project} isRtl={isRtl} locale={locale} onProjectUpdated={onProjectUpdated} />
      )}
      {activeTab === "similar" && (
        <ProjectSimilarTab project={project} isRtl={isRtl} locale={locale} onProjectUpdated={onProjectUpdated} />
      )}
      {activeTab === "tags" && (
        <ProjectTagsTab project={project} isRtl={isRtl} locale={locale} onProjectUpdated={onProjectUpdated} />
      )}
      {activeTab === "dcc" && (
        <ProjectDccCenter project={project} isRtl={isRtl} onProjectUpdated={onProjectUpdated} />
      )}

      {activeTab === "overview" && (
      <>
      {/* ── Visual Overview Dashboard (Phases + Tags Charts + KPIs) ── */}
      <ProjectOverviewDashboard
        project={project}
        isRtl={isRtl}
        onPhaseToggle={handlePhaseToggle}
        onNavigateTab={(t) => setActiveTab(t)}
      />

      {/* ── Project Letters & Correspondence (مکاتبات و تایید نامه‌ها) ── */}
      <div className="bg-card rounded-3xl border border-border/60 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/40 pb-4">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <MailCheck className="size-4.5 text-primary" />
              <span>{isRtl ? "نامه‌ها، مکاتبات و تاییدات اداری پروژه" : "Project Letters & Correspondence"}</span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isRtl
                ? "ثبت و آپلود پیش‌نویس توسط بخش اداری، بررسی، تایید/رد و کامنت‌گذاری توسط مدیر پروژه، و ارسال نهایی"
                : "Office letter drafting, manager review & approval with comments and file attachments, and dispatch tracking"}
            </p>
          </div>
        </div>

        <ProjectLettersList
          projects={[project]}
          scopedProjectId={project.id}
          onLettersChange={() => {
            // Project updated
          }}
        />
      </div>
      </>
      )}

      {/* Interactive Incoterms® 2020 Guide Dialog */}
      <IncotermsGuideDialog
        open={isIncotermsOpen}
        onOpenChange={setIsIncotermsOpen}
        value={project.incoterms || "EX-Work"}
        onSelect={async (val) => {
          try {
            const updated = await simplifiedProjectsService.updateProject(project.id, { incoterms: val });
            onProjectUpdated(updated);
            toast.success(isRtl ? `نحوه تحویل به ${val} تغییر یافت.` : `Incoterms updated to ${val}.`);
          } catch (err: any) {
            toast.error(err?.message || "Failed to update Incoterms");
          }
        }}
        isRtl={isRtl}
      />
    </div>
  );
}

