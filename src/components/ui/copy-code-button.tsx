"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import { Check, Copy } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CopyCodeButtonProps {
  code: string;
  className?: string;
}

export function CopyCodeButton({ code, className }: CopyCodeButtonProps) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const text = (code || "").trim();
    if (!text) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
      toast.success(isFa ? `کد ${text} کپی شد` : `Copied ${text}`);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(isFa ? "کپی کد ناموفق بود" : "Failed to copy code");
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      onClick={handleCopy}
      title={isFa ? "کپی کد محصول" : "Copy product code"}
      aria-label={isFa ? "کپی کد محصول" : "Copy product code"}
      className={cn(
        "h-5 w-5 shrink-0 rounded-sm text-muted-foreground hover:bg-primary/10 hover:text-primary",
        copied && "text-emerald-600 hover:text-emerald-600 dark:text-emerald-400",
        className
      )}
    >
      {copied ? <Check className="size-3" weight="bold" /> : <Copy className="size-3" />}
    </Button>
  );
}
