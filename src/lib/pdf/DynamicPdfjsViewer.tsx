"use client";

import dynamic from "next/dynamic";
import { SpinnerGap } from "@phosphor-icons/react";
import type { PdfjsViewerProps } from "./PdfjsViewer";

export const DynamicPdfjsViewer = dynamic<PdfjsViewerProps>(
  () => import("./PdfjsViewer").then((mod) => mod.PdfjsViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col items-center justify-center h-full min-h-[360px] rounded-xl border border-border bg-muted/30 text-muted-foreground gap-2">
        <SpinnerGap className="size-6 animate-spin text-primary" />
        <span className="text-xs">Loading PDF Viewer...</span>
      </div>
    ),
  }
);

export type { PdfjsViewerProps };
