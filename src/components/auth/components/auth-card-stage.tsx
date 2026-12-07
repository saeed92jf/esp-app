"use client";

import React from "react";
import { cn } from "@core/ui";

export type MascotRenderer =
  | React.ReactNode
  | ((ctx: { isSuccess: boolean }) => React.ReactNode);

export function resolveMascotNode(
  mascot: MascotRenderer | undefined,
  isSuccess: boolean
): React.ReactNode {
  if (!mascot) return null;
  return typeof mascot === "function" ? mascot({ isSuccess }) : mascot;
}

interface AuthCardStageProps {
  children: React.ReactNode;
  illustration?: React.ReactNode;
  maxWidthClass?: string;
}

/**
 * Shared responsive showcase stage for auth cards:
 * Side-by-side Card + Mascot on Desktop (lg+), compact Mascot above Card on mobile,
 * falling back seamlessly to a centered Card when no illustration is provided.
 */
export function AuthCardStage({
  children,
  illustration,
  maxWidthClass = "max-w-[860px]",
}: AuthCardStageProps) {
  return (
    <div className="w-full flex-1 min-h-[var(--home-height)] max-h-[var(--home-height)] flex items-center justify-center px-4 py-3 sm:px-6 sm:py-4 overflow-y-auto custom-scrollbar bg-transparent">
      {illustration ? (
        <div
          className={cn(
            "w-full flex flex-col lg:flex-row items-center justify-center gap-4 sm:gap-6 lg:gap-12 my-auto",
            maxWidthClass
          )}
        >
          {children}
          <div className="order-1 lg:order-2 flex items-center justify-center shrink-0">
            {illustration}
          </div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
