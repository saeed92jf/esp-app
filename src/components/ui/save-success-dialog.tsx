"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { CheckCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface SuccessModalPayload {
  title?: string;
  description?: string;
  confirmLabel?: string;
  onConfirm?: () => void;
}

const EVENT_NAME = "core:show-success-modal";

/**
 * Imperatively opens a centered success modal that stays open
 * until the user explicitly confirms ("تایید" / "OK").
 */
export function showSuccessModal(payload: SuccessModalPayload = {}): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<SuccessModalPayload>(EVENT_NAME, { detail: payload }));
}

/**
 * Global host mounted once inside src/app/[locale]/layout.tsx.
 */
export function SaveSuccessDialogHost() {
  const locale = useLocale();
  const isFa = locale === "fa";
  const [modal, setModal] = useState<SuccessModalPayload | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<SuccessModalPayload>).detail || {};
      setModal(detail);
    };
    window.addEventListener(EVENT_NAME, onOpen);
    return () => window.removeEventListener(EVENT_NAME, onOpen);
  }, []);

  const handleConfirm = () => {
    const cb = modal?.onConfirm;
    setModal(null);
    if (cb) cb();
  };

  return (
    <Dialog
      open={Boolean(modal)}
      onOpenChange={(open) => {
        if (!open) handleConfirm();
      }}
    >
      <DialogContent
        dir={isFa ? "rtl" : "ltr"}
        className="sm:max-w-[380px] rounded-2xl border-border/80 bg-card p-6 text-center shadow-2xl"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
          <CheckCircle weight="duotone" className="h-9 w-9" />
        </div>
        <DialogHeader className="mt-2 space-y-1.5 text-center sm:text-center">
          <DialogTitle className="text-base font-bold text-foreground">
            {modal?.title || (isFa ? "تغییرات با موفقیت ذخیره شد" : "Changes Saved Successfully")}
          </DialogTitle>
          {modal?.description && (
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {modal.description}
            </DialogDescription>
          )}
        </DialogHeader>
        <DialogFooter className="mt-4 sm:justify-center">
          <Button
            type="button"
            size="sm"
            onClick={handleConfirm}
            className="min-w-[120px] rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
            autoFocus
          >
            {modal?.confirmLabel || (isFa ? "تایید" : "OK")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
