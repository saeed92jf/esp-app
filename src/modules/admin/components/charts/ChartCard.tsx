"use client";

import React from "react";
import type { Icon as LucideIcon } from "@phosphor-icons/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: string;
  headerAction?: React.ReactNode;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  icon: Icon,
  badge,
  headerAction,
  className,
  contentClassName,
  children,
}: ChartCardProps) {
  return (
    <Card
      className={cn(
        "p-0 gap-0 rounded-2xl border-border/60 bg-card/85 backdrop-blur-md shadow-xs overflow-hidden flex flex-col",
        className
      )}
    >
      <CardHeader className="px-2.5 py-2 border-b border-border/40 flex flex-row items-center justify-between gap-2 space-y-0 shrink-0 min-h-0">
        <div className="flex items-center gap-2 min-w-0" title={subtitle}>
          {Icon && (
            <div className="size-6 rounded-full bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
              <Icon className="size-3.5" />
            </div>
          )}
          <CardTitle className="text-xs font-bold text-foreground truncate leading-tight">
            {title}
          </CardTitle>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {badge && (
            <Badge
              variant="outline"
              className="text-[10px] h-4 px-1.5 bg-primary/10 text-primary border-primary/25 font-semibold fa-num"
            >
              {badge}
            </Badge>
          )}
          {headerAction}
        </div>
      </CardHeader>

      <CardContent className={cn("p-2 sm:p-2.5 flex-1 min-h-0", contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
}
