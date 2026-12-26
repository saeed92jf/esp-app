'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import {
  ArrowSquareOut,
  ArrowsIn,
  ArrowsOut,
  CaretLeft,
  CaretRight,
  DownloadSimple,
  FilePdf,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
} from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { formatEspFileSize } from '../data/catalog';
import type { ESPDocument } from '../types';

interface EspPdfPreviewDialogProps {
  document: ESPDocument | null;
  onClose: () => void;
}

const ZOOM_STEPS = [75, 100, 125, 150, 175, 200];

export function EspPdfPreviewDialog({
  document: doc,
  onClose,
}: EspPdfPreviewDialogProps) {
  const locale = useLocale();
  const isFa = locale === 'fa';

  const [zoom, setZoom] = useState(125);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<{
    numPages: number;
    getPage: (n: number) => Promise<{
      getViewport: (opts: { scale: number }) => { width: number; height: number };
      render: (opts: {
        canvasContext: CanvasRenderingContext2D;
        canvas: HTMLCanvasElement;
        viewport: { width: number; height: number };
      }) => { promise: Promise<void>; cancel: () => void };
    }>;
    cleanup?: () => Promise<void> | void;
  } | null>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);

  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setNumPages(0);
    setCurrentPage(1);

    (async () => {
      try {
        const res = await fetch(
          `/api/pdf-preview?id=${encodeURIComponent(doc.id)}`,
          { cache: 'no-store' },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { data?: string };
        if (!json.data) throw new Error('Empty PDF payload');
        if (cancelled) return;

        const binary = atob(json.data);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }

        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const loadingTask = pdfjs.getDocument({ data: bytes });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          void pdf.cleanup?.();
          return;
        }
        pdfDocRef.current = pdf as unknown as typeof pdfDocRef.current;
        setNumPages(pdf.numPages);
        setCurrentPage(1);
        setIsLoading(false);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load PDF');
        setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      if (pdfDocRef.current) {
        void pdfDocRef.current.cleanup?.();
        pdfDocRef.current = null;
      }
    };
  }, [doc]);

  useEffect(() => {
    const pdf = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!pdf || !canvas || numPages === 0) return;

    let cancelled = false;
    renderTaskRef.current?.cancel();

    (async () => {
      try {
        const page = await pdf.getPage(currentPage);
        if (cancelled) return;
        const scale = zoom / 100;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, canvas, viewport });
        renderTaskRef.current = task;
        await task.promise;
      } catch {
        // ignore canceled render
      }
    })();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [currentPage, zoom, numPages]);

  if (!doc) return null;

  const downloadHref = doc.localUrl
    ? `/api/media/${doc.localUrl.replace(/^\/+/, '').replace(/^api\/media\//, '')}`
    : doc.originalUrl;

  return (
    <Dialog
      open={Boolean(doc)}
      onOpenChange={(open) => {
        if (!open) {
          setIsFullscreen(false);
          setZoom(125);
          onClose();
        }
      }}
    >
      <DialogContent
        className={cn(
          'flex flex-col gap-0 overflow-hidden p-0 transition-all duration-150',
          isFullscreen
            ? 'h-[96vh] w-[96vw] max-w-[96vw] sm:max-w-[96vw]'
            : 'h-[90vh] w-[92vw] max-w-[1160px] sm:max-w-[1160px]',
        )}
      >
        <DialogHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/30 px-4 py-3 pe-12">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FilePdf className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="truncate text-sm font-semibold text-foreground">
                {doc.title}
              </DialogTitle>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <Badge
                  variant="outline"
                  className="h-4 border-primary/30 bg-background px-1.5 text-[10px] uppercase text-primary"
                >
                  {doc.type}
                </Badge>
                <span>PDF</span>
                <span>•</span>
                <span className="tabular-nums">{formatEspFileSize(doc.fileSize)}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {numPages > 0 && (
              <div className="flex items-center rounded-lg border border-border/70 bg-background px-1 py-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                >
                  <CaretLeft className="h-3.5 w-3.5" />
                </Button>
                <span className="min-w-14 text-center text-[11px] font-medium tabular-nums">
                  {currentPage} / {numPages}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                  disabled={currentPage >= numPages}
                >
                  <CaretRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            <div className="hidden items-center rounded-lg border border-border/70 bg-background px-1 py-0.5 sm:flex">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => {
                  const prev = [...ZOOM_STEPS].reverse().find((z) => z < zoom);
                  if (prev) setZoom(prev);
                }}
                disabled={zoom <= ZOOM_STEPS[0]}
              >
                <MagnifyingGlassMinus className="h-3.5 w-3.5" />
              </Button>
              <span className="min-w-11 text-center text-[11px] font-medium tabular-nums">
                {zoom}%
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => {
                  const next = ZOOM_STEPS.find((z) => z > zoom);
                  if (next) setZoom(next);
                }}
                disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
              >
                <MagnifyingGlassPlus className="h-3.5 w-3.5" />
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="hidden h-8 w-8 sm:inline-flex"
              onClick={() => setIsFullscreen((p) => !p)}
            >
              {isFullscreen ? (
                <ArrowsIn className="h-3.5 w-3.5" />
              ) : (
                <ArrowsOut className="h-3.5 w-3.5" />
              )}
            </Button>

            <Button asChild variant="outline" size="icon" className="hidden h-8 w-8 sm:inline-flex">
              <a href={downloadHref} target="_blank" rel="noopener noreferrer">
                <ArrowSquareOut className="h-3.5 w-3.5" />
              </a>
            </Button>

            <Button asChild size="sm" className="h-8 gap-1.5 text-xs">
              <a href={downloadHref} download>
                <DownloadSimple className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{isFa ? 'دانلود' : 'Download'}</span>
              </a>
            </Button>
          </div>
        </DialogHeader>

        <div className="relative flex-1 overflow-auto bg-muted/60 p-4 sm:p-6">
          {isLoading && (
            <div className="flex h-full min-h-60 flex-col items-center justify-center gap-2.5">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <span className="text-xs font-medium text-muted-foreground">
                {isFa ? 'در حال بارگذاری پیش‌نمایش PDF...' : 'Loading PDF preview...'}
              </span>
            </div>
          )}

          {error && (
            <div className="flex h-full min-h-60 flex-col items-center justify-center gap-3 text-center">
              <FilePdf className="h-10 w-10 text-muted-foreground/50" />
              <p className="text-sm font-medium">{error}</p>
              <Button asChild size="sm">
                <a href={downloadHref} download>
                  {isFa ? 'دانلود' : 'Download'}
                </a>
              </Button>
            </div>
          )}

          <div
            className={cn(
              'mx-auto flex justify-center',
              (isLoading || error) && 'hidden',
            )}
          >
            <canvas
              ref={canvasRef}
              className="rounded-md bg-white shadow-lg ring-1 ring-black/10"
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
