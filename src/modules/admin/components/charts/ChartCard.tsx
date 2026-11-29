"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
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
        "rounded-2xl border-border/60 bg-card/85 backdrop-blur-md shadow-xs overflow-hidden flex flex-col",
        className
      )}
    >
      <CardHeader className="px-4 py-3 border-b border-border/40 flex flex-row items-center justify-between gap-2 space-y-0 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && (
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
              <Icon className="size-4" />
            </div>
          )}
          <div className="flex flex-col min-w-0">
            <CardTitle className="text-xs sm:text-sm font-bold text-foreground truncate">
              {title}
            </CardTitle>
            {subtitle && (
              <span className="text-[10px] text-muted-foreground truncate">
                {subtitle}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {badge && (
            <Badge
              variant="outline"
              className="text-[10px] h-5 px-2 bg-primary/10 text-primary border-primary/25 font-semibold fa-num"
            >
              {badge}
            </Badge>
          )}
          {headerAction}
        </div>
      </CardHeader>

      <CardContent className={cn("p-3 sm:p-4 flex-1 min-h-0", contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
}
