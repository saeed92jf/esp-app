// src/modules/customers/components/AtlasCreateWizardShell.tsx
"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Check } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface WizardStepDef {
  id: string;
  labelFa: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface AtlasCreateWizardShellProps {
  isRtl: boolean;
  icon: React.ComponentType<{ className?: string }>;
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
  badgeFa?: string;
  badgeEn?: string;
  steps: WizardStepDef[];
  activeStep: number;
  onStepChange: (stepIndex: number) => void;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
  submitLabelFa: string;
  submitLabelEn: string;
  isSubmitting?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shared compact stepped-wizard layout for ESP Atlas creation views.
 * Keeps all steps inline (no popups) and compact enough to avoid page scrolling.
 */
export function AtlasCreateWizardShell({
  isRtl,
  icon: HeaderIcon,
  titleFa,
  titleEn,
  subtitleFa,
  subtitleEn,
  badgeFa = "ثبت مرحله‌ای",
  badgeEn = "Step Wizard",
  steps,
  activeStep,
  onStepChange,
  onCancel,
  onSubmit,
  submitLabelFa,
  submitLabelEn,
  isSubmitting = false,
  headerActions,
  children,
}: AtlasCreateWizardShellProps) {
  const isFirst = activeStep === 0;
  const isLast = activeStep === steps.length - 1;

  return (
    <div className="max-w-5xl mx-auto w-full space-y-3.5 animate-in fade-in duration-150" dir={isRtl ? "rtl" : "ltr"}>
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-border bg-card shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <HeaderIcon className="size-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2 truncate">
              <span className="truncate">{isRtl ? titleFa : titleEn}</span>
              <Badge variant="outline" className="text-[11px] bg-primary/5 text-primary border-primary/20 shrink-0">
                {isRtl ? badgeFa : badgeEn}
              </Badge>
            </h2>
            <p className="text-xs text-muted-foreground truncate mt-0.5">
              {isRtl ? subtitleFa : subtitleEn}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
          {headerActions}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="rounded-xl h-9 px-3.5 text-xs font-semibold gap-1.5 shrink-0"
          >
            {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
            <span>{isRtl ? "بازگشت به فهرست" : "Back to List"}</span>
          </Button>
        </div>
      </div>

      {/* Step Indicator */}
      <div
        className={cn(
          "grid gap-2 p-1.5 bg-muted/60 rounded-xl",
          steps.length === 4 ? "grid-cols-2 sm:grid-cols-4" : steps.length === 3 ? "grid-cols-3" : "grid-cols-2"
        )}
      >
        {steps.map((step, idx) => {
          const StepIcon = step.icon;
          const isActive = idx === activeStep;
          const isCompleted = idx < activeStep;
          return (
            <Button
              key={step.id}
              type="button"
              variant={isActive ? "default" : "ghost"}
              size="sm"
              onClick={() => onStepChange(idx)}
              className={cn(
                "h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all",
                !isActive && isCompleted && "text-primary bg-primary/5 hover:bg-primary/10",
                !isActive && !isCompleted && "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "size-5 rounded-full text-[11px] flex items-center justify-center shrink-0",
                  isActive
                    ? "bg-white/20 text-white"
                    : isCompleted
                      ? "bg-primary/15 text-primary"
                      : "bg-muted text-muted-foreground"
                )}
              >
                {isCompleted ? <Check className="size-3" /> : idx + 1}
              </span>
              <StepIcon className="size-3.5 hidden sm:inline shrink-0" />
              <span className="truncate">{isRtl ? step.labelFa : step.labelEn}</span>
            </Button>
          );
        })}
      </div>

      {/* Step Content & Navigation Footer */}
      <form onSubmit={onSubmit} className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5">{children}</div>

        <div className="px-4 py-3 border-t border-border/70 bg-muted/20 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => (isFirst ? onCancel() : onStepChange(activeStep - 1))}
            className="rounded-xl h-9 px-4 text-xs font-semibold gap-1.5"
          >
            {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
            <span>{isFirst ? (isRtl ? "انصراف" : "Cancel") : (isRtl ? "مرحله قبل" : "Previous")}</span>
          </Button>

          {!isLast ? (
            <Button
              type="button"
              size="sm"
              onClick={() => onStepChange(activeStep + 1)}
              className="rounded-xl h-9 px-5 text-xs font-semibold gap-1.5"
            >
              <span>{isRtl ? "مرحله بعد" : "Next Step"}</span>
              {isRtl ? <ArrowLeft className="size-3.5" /> : <ArrowRight className="size-3.5" />}
            </Button>
          ) : (
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="rounded-xl h-9 px-5 text-xs font-semibold gap-1.5"
            >
              <Check className="size-3.5" />
              <span>{isRtl ? submitLabelFa : submitLabelEn}</span>
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
