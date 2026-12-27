"use client";

import dynamic from "next/dynamic";
import { SpinnerGap } from "@phosphor-icons/react";

export const DynamicToolModel3DViewer = dynamic(
  () => import("./ToolModel3DViewer").then((mod) => mod.ToolModel3DViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[300px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-border bg-muted/30 text-muted-foreground">
        <SpinnerGap className="size-6 animate-spin text-primary" />
        <span className="text-xs">Loading 3D Viewer...</span>
      </div>
    ),
  }
);
