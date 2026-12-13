"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight, CheckCircle as CheckCircle2, ClipboardText as ClipboardList, Clock, FileText as FileCheck2, FilePlus as FilePlus2, FileText, Folder as FolderKanban, Hourglass, Sparkle as Sparkles } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getStatusBadgeClass, useFormsContext } from "../context/FormsContext";
import { FormsService } from "../services/forms.service";
import type { FormsDashboardData, FormSummary } from "../types/forms.types";

export function FormsOverviewView() {
  const t = useTranslations("Forms");
  const { isFa, localized, formatDateTime, navigateTab } = useFormsContext();

  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<FormsDashboardData | null>(null);
  const [quickForms, setQuickForms] = useState<FormSummary[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [dashRes, quickRes] = await Promise.all([
          FormsService.getDashboard(),
          FormsService.listForms({ fillable_only: true, form_type: "request", limit: 6, sort: "popular" }),
        ]);
        if (!active) return;
        setDashboard(dashRes);
        setQuickForms(quickRes.items);
      } catch {
        // Error banner handled gracefully if data missing
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-44 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  const stats = dashboard?.stats || {
    total_forms: 0,
    published_forms: 0,
    draft_forms: 0,
    fillable_forms: 0,
    request_forms: 0,
    my_drafts: 0,
    pending_submissions: 0,
    awaiting_approval: 0,
    completed_submissions: 0,
  };

  const statCards = [
    {
      label: t("stats.totalForms"),
      value: stats.total_forms,
      sub: `${stats.published_forms} ${t("stats.publishedForms")} • ${stats.draft_forms} ${t("stats.draftForms")}`,
      icon: FolderKanban,
    },
    {
      label: t("stats.pendingSubmissions"),
      value: stats.pending_submissions,
      sub: `${stats.my_drafts} ${t("stats.myDrafts")}`,
      icon: FileText,
    },
    {
      label: t("stats.awaitingApproval"),
      value: stats.awaiting_approval,
      sub: t("nav.approvals"),
      icon: Hourglass,
    },
    {
      label: t("stats.completedSubmissions"),
      value: stats.completed_submissions,
      sub: `${stats.request_forms} ${t("stats.requestForms")}`,
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Minimal Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="py-4">
              <CardContent className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
                  <p className="text-2xl font-bold tracking-tight tabular-nums">
                    {new Intl.NumberFormat(isFa ? "fa-IR" : "en-US").format(item.value)}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">{item.sub}</p>
                </div>
                <div className="rounded-lg bg-primary/10 text-primary p-2.5 shrink-0">
                  <Icon className="size-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Employee Requests */}
      {quickForms.length > 0 && (
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                {t("overview.quickRequests")}
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {t("overview.quickRequestsDesc")}
              </CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => navigateTab("library")}>
              {t("nav.library")}
              <ArrowUpRight className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {quickForms.map((qf) => (
                <div
                  key={qf.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 p-3.5 hover:border-primary/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {qf.code}
                      </Badge>
                      {qf.expected_minutes && (
                        <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                          <Clock className="size-3" />
                          {t("library.minutesEst", { minutes: qf.expected_minutes })}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-semibold line-clamp-1">
                      {localized(qf.title_en, qf.title_fa)}
                    </div>
                    <div className="text-xs text-muted-foreground line-clamp-1">
                      {localized(qf.department_name_en, qf.department_name_fa) ||
                        localized(qf.category_name_en, qf.category_name_fa)}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="w-full justify-between"
                    onClick={() => navigateTab("submissions", { form: qf.id })}
                  >
                    <span>{t("overview.openForm")}</span>
                    <FilePlus2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending Tasks + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* My Pending Approval Tasks */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <FileCheck2 className="size-4 text-primary" />
              {t("overview.myPendingTasks")}
            </CardTitle>
            <Button type="button" variant="ghost" size="xs" onClick={() => navigateTab("approvals")}>
              {t("nav.approvals")}
            </Button>
          </CardHeader>
          <CardContent>
            {!dashboard?.my_pending_tasks.length ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {t("overview.noPendingTasks")}
              </div>
            ) : (
              <div className="space-y-2.5">
                {dashboard.my_pending_tasks.map((task) => (
                  <div
                    key={task.task_id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {task.submission_number || task.form_code || "ESP"}
                        </Badge>
                        <span className="text-xs font-semibold truncate">
                          {localized(task.title_en, task.title_fa)}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {task.applicant_name || "—"} • {localized(task.step_name_en, task.step_name_fa)} •{" "}
                        {formatDateTime(task.created_at)}
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      onClick={() => navigateTab("approvals", { submission: task.submission_id })}
                    >
                      {t("overview.reviewTask")}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recently Used & Recently Updated */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <ClipboardList className="size-4 text-primary" />
                {t("overview.recentlyUsed")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(dashboard?.recently_used_forms || []).slice(0, 4).map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/70 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                      {f.code}
                    </Badge>
                    <span className="truncate font-medium">{localized(f.title_en, f.title_fa)}</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => navigateTab("submissions", { form: f.id })}
                  >
                    {t("overview.openForm")}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("overview.recentlyUpdated")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(dashboard?.recently_updated_forms || []).slice(0, 4).map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/70 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                      {f.code}
                    </Badge>
                    <span className="truncate font-medium">{localized(f.title_en, f.title_fa)}</span>
                  </div>
                  <Badge variant="outline" className={getStatusBadgeClass(f.status)}>
                    {t(`statuses.${f.status}` as Parameters<typeof t>[0])}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
