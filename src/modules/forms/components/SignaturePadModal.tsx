"use client";

import React, { useEffect, useState } from "react";
import { Clock, Eraser, ExternalLink, PenTool, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FormsService } from "../services/forms.service";

export function SignatureFieldControl({
  value,
  disabled,
  isFa,
  hintText,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  isFa: boolean;
  hintText?: string;
  onChange: (nextVal: string) => void;
}) {
  const [savedSig, setSavedSig] = useState<string | null>(null);
  const [pendingRequest, setPendingRequest] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(true);

  const isImageData = typeof value === "string" && value.startsWith("data:image/");

  useEffect(() => {
    let active = true;
    setLoadingSaved(true);
    FormsService.getMySignature()
      .then((res) => {
        if (!active) return;
        if (res.has_signature && res.data_url) {
          setSavedSig(res.data_url);
        } else {
          setSavedSig(null);
        }
        setPendingRequest(Boolean(res.pending_request));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSaved(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-2 w-full min-w-0">
      <div
        className={cn(
          "rounded-lg border border-input bg-white dark:bg-slate-950 p-3 flex flex-col gap-2.5 w-full min-w-0 overflow-hidden",
          disabled && "bg-muted/30"
        )}
      >
        {isImageData ? (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full min-w-0">
            <div className="flex items-center justify-center rounded border border-border bg-white p-1.5 max-w-full overflow-hidden">
              <img
                src={value}
                alt="Signature"
                className="h-14 max-w-full object-contain"
              />
            </div>
            <Badge variant="outline" className="text-[11px] text-emerald-700 border-emerald-300 bg-emerald-50 shrink-0">
              {isFa ? "امضا شده" : "Signed"}
            </Badge>
          </div>
        ) : (
          <div className="text-xs text-muted-foreground flex items-center gap-2 min-h-[38px]">
            <PenTool className="size-4 opacity-50 shrink-0" />
            <span className="leading-relaxed">
              {disabled
                ? isFa
                  ? "در انتظار امضا در مرحله مربوطه"
                  : "Awaiting signature in approval step"
                : loadingSaved
                ? isFa
                  ? "در حال بررسی امضای الکترونیک..."
                  : "Checking electronic signature..."
                : savedSig
                ? isFa
                  ? "برای درج امضای تأییدشده خود روی دکمه زیر کلیک کنید"
                  : "Click below to apply your approved PNG signature"
                : pendingRequest
                ? isFa
                  ? "درخواست امضای شما ثبت شده و در انتظار بارگذاری PNG توسط مدیر است"
                  : "Signature request pending administrator PNG upload"
                : isFa
                ? "امضای PNG توسط مدیر در پرونده شما ثبت نشده است"
                : "No admin-uploaded PNG signature on file yet"}
            </span>
          </div>
        )}

        {!disabled && !loadingSaved && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/50 w-full min-w-0">
            {savedSig ? (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => onChange(savedSig)}
              >
                <Sparkles className="size-3.5" />
                {isFa ? "ثبت امضای الکترونیک من" : "Apply My E-Signature"}
              </Button>
            ) : pendingRequest ? (
              <Badge variant="outline" className="text-[11px] text-amber-700 border-amber-300 bg-amber-50 gap-1">
                <Clock className="size-3" />
                {isFa ? "در انتظار بارگذاری PNG توسط مدیر" : "Pending Admin PNG Upload"}
              </Badge>
            ) : (
              <Button type="button" variant="outline" size="xs" asChild>
                <Link href="/profile/requests">
                  <ExternalLink className="size-3.5" />
                  {isFa ? "درخواست ثبت امضا در پروفایل" : "Request Signature in Profile"}
                </Link>
              </Button>
            )}

            {isImageData && (
              <Button type="button" variant="ghost" size="xs" onClick={() => onChange("")}>
                <Eraser className="size-3.5" />
                {isFa ? "پاک کردن" : "Clear"}
              </Button>
            )}
          </div>
        )}
      </div>

      {hintText && <p className="text-xs text-muted-foreground">{hintText}</p>}
    </div>
  );
}
