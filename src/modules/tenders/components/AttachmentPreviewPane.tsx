"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  DownloadSimple,
  FilePdf,
  FileXls,
  FileDoc,
  FileZip,
  FileCode,
  SpinnerGap,
  WarningCircle,
  ArrowSquareOut,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DxfPreviewCanvas } from "./DxfPreviewCanvas";
import { PdfPreviewCanvas } from "./PdfPreviewCanvas";
import type { EmailAttachment } from "../data/mock-marketing-emails";

interface AttachmentPreviewPaneProps {
  attachment: EmailAttachment;
  url: string;
  onBack: () => void;
}

function TypeIcon({ type }: { type: EmailAttachment["type"] }) {
  switch (type) {
    case "pdf":
      return <FilePdf className="size-4 text-rose-500 shrink-0" weight="duotone" />;
    case "xlsx":
      return <FileXls className="size-4 text-emerald-600 shrink-0" weight="duotone" />;
    case "docx":
      return <FileDoc className="size-4 text-blue-600 shrink-0" weight="duotone" />;
    case "zip":
      return <FileZip className="size-4 text-amber-600 shrink-0" weight="duotone" />;
    default:
      return <FileCode className="size-4 text-muted-foreground shrink-0" weight="duotone" />;
  }
}

export function AttachmentPreviewPane({
  attachment,
  url,
  onBack,
}: AttachmentPreviewPaneProps) {
  const locale = useLocale();
  const isFa = locale === "fa";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Excel state (SheetJS)
  const [sheets, setSheets] = useState<{ name: string; rows: string[][] }[]>([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);

  // Word state (Mammoth)
  const [docxHtml, setDocxHtml] = useState<string>("");

  // DXF / converted DWG state (dxf-parser)
  const [dxfText, setDxfText] = useState<string>("");

  const isExcel = attachment.type === "xlsx";
  const isWord = attachment.type === "docx";
  const isPdf = attachment.type === "pdf";
  const isCad = attachment.type === "dwg";
  const downloadUrl = url.includes("?") ? `${url}&download=1` : `${url}?download=1`;

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setSheets([]);
    setActiveSheetIdx(0);
    setDocxHtml("");
    setDxfText("");

    if (!isExcel && !isWord && !isCad) return;

    const loadPreview = async () => {
      setLoading(true);
      try {
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        if (isCad) {
          const text = await res.text();
          if (!cancelled) setDxfText(text);
          return;
        }

        const buffer = await res.arrayBuffer();

        if (isExcel) {
          const XLSX = await import("xlsx");
          const wb = XLSX.read(buffer, { type: "array" });
          const parsed = wb.SheetNames.map((name) => {
            const ws = wb.Sheets[name];
            const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
              header: 1,
              defval: "",
            });
            return {
              name,
              rows: matrix.slice(0, 200).map((row) =>
                row.map((cell) => String(cell ?? ""))
              ),
            };
          });
          if (!cancelled) setSheets(parsed);
        } else if (isWord) {
          const mammoth = await import("mammoth/mammoth.browser");
          const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
          if (!cancelled) setDocxHtml(result.value || "");
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.message ||
              (isFa ? "خطا در بارگذاری پیش‌نمایش فایل" : "Failed to load file preview")
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPreview();
    return () => {
      cancelled = true;
    };
  }, [attachment.id, url, isExcel, isWord, isCad, isFa]);

  const activeSheet = sheets[activeSheetIdx] ?? null;

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full overflow-hidden">
      {/* Preview Toolbar */}
      <div className="px-4 py-2.5 border-b border-border bg-muted/25 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="h-8 gap-1.5 text-xs shrink-0"
          >
            {isFa ? (
              <ArrowRight className="size-3.5" />
            ) : (
              <ArrowLeft className="size-3.5" />
            )}
            {isFa ? "بازگشت به متن ایمیل" : "Back to Email"}
          </Button>
          <span className="h-4 w-px bg-border shrink-0" />
          <TypeIcon type={attachment.type} />
          <span className="text-xs font-medium text-foreground truncate max-w-[200px]">
            {attachment.name}
          </span>
          <Badge variant="secondary" className="text-[11px] px-1.5 py-0 uppercase shrink-0">
            {isCad ? "DWG → DXF" : attachment.type}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isPdf && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-7 gap-1 text-xs"
            >
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ArrowSquareOut className="size-3.5" />
                {isFa ? "باز کردن" : "Open"}
              </a>
            </Button>
          )}
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-xs"
          >
            <a href={downloadUrl} download={attachment.name}>
              <DownloadSimple className="size-3.5" />
              {isFa ? "دانلود" : "Download"}
            </a>
          </Button>
        </div>
      </div>

      {/* Preview Body */}
      <div className="flex-1 min-h-0 flex flex-col bg-background overflow-hidden">
        {isPdf && (
          <PdfPreviewCanvas url={url} fileName={attachment.name} />
        )}

        {(isExcel || isWord || isCad) && loading && (
          <div className="flex-1 flex flex-col items-center justify-center p-10 gap-2 text-muted-foreground">
            <SpinnerGap className="size-6 animate-spin text-primary" />
            <span className="text-xs">
              {isFa ? "در حال خواندن فایل..." : "Loading document preview..."}
            </span>
          </div>
        )}

        {(isExcel || isWord || isCad) && !loading && error && (
          <div className="flex-1 flex flex-col items-center justify-center p-10 gap-2 text-center">
            <WarningCircle className="size-7 text-destructive" weight="duotone" />
            <p className="text-sm font-medium text-foreground">
              {isFa ? "خطا در نمایش فایل" : "Unable to Preview File"}
            </p>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
        )}

        {isExcel && !loading && !error && activeSheet && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden h-full">
            {sheets.length > 1 && (
              <div className="px-3 py-1.5 border-b border-border bg-muted/15 flex items-center gap-1 overflow-x-auto shrink-0">
                {sheets.map((sh, idx) => (
                  <Button
                    key={sh.name}
                    type="button"
                    size="sm"
                    variant={idx === activeSheetIdx ? "default" : "ghost"}
                    onClick={() => setActiveSheetIdx(idx)}
                    className="h-7 px-2.5 text-xs shrink-0"
                  >
                    {sh.name}
                  </Button>
                ))}
              </div>
            )}
            <div
              className="flex-1 min-h-0 w-full overflow-auto overscroll-contain"
              style={{ scrollbarGutter: "stable" }}
            >
              <table className="w-max min-w-full text-xs border-collapse">
                <tbody>
                  {activeSheet.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={cn(
                        "border-b border-border",
                        rIdx === 0
                          ? "bg-muted/50 font-semibold text-foreground sticky top-0"
                          : "hover:bg-muted/20 text-foreground/90"
                      )}
                    >
                      <td className="py-1.5 px-2 text-center text-[11px] text-muted-foreground bg-muted/30 border-e border-border w-9 select-none">
                        {rIdx + 1}
                      </td>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="py-1.5 px-2.5 border-e border-border/60 whitespace-nowrap"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {isWord && !loading && !error && (
          <div
            className="flex-1 overflow-auto max-h-[460px] p-5 text-sm leading-7 text-foreground prose prose-sm dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: docxHtml }}
          />
        )}

        {isCad && !loading && !error && dxfText && (
          <DxfPreviewCanvas dxfText={dxfText} fileName={attachment.name} />
        )}

        {!isPdf && !isExcel && !isWord && !isCad && (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center gap-3">
            <TypeIcon type={attachment.type} />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {isFa
                  ? "پیش‌نمایش داخلی برای این فرمت فعال نیست"
                  : "Inline preview is not available for this file type"}
              </p>
              <p className="text-xs text-muted-foreground">
                {isFa
                  ? "برای مشاهده فایل‌های PDF، Word (.docx) و Excel (.xlsx) روی آن‌ها کلیک کنید یا این فایل را دانلود نمایید."
                  : "Inline preview supports PDF, Word (.docx), and Excel (.xlsx). You can download this file instead."}
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <a href={downloadUrl} download={attachment.name}>
                <DownloadSimple className="size-4" />
                {isFa ? "دانلود فایل" : "Download File"}
              </a>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
