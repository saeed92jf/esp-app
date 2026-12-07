"use client";

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminTab } from "../context/AdminContext";

function ExecutiveDashboardSkeleton() {
  return (
    <div className="flex flex-col w-full max-w-[1680px] mx-auto gap-2.5 p-0.5 sm:p-1 animate-in fade-in duration-150">
      {/* Compact Header & Toolbar */}
      <div className="rounded-xl bg-card/85 border border-border/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Skeleton className="size-7 rounded-lg" />
          <Skeleton className="h-4 w-44 rounded-md" />
          <Skeleton className="h-5 w-10 rounded-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-40 rounded-lg" />
          <Skeleton className="h-7 w-24 rounded-lg" />
          <Skeleton className="h-7 w-20 rounded-lg" />
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl bg-card/80 border border-border/50 p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="size-7 rounded-lg" />
            </div>
            <Skeleton className="h-7 w-16 rounded-md" />
            <Skeleton className="h-2.5 w-28 rounded-md opacity-70" />
          </div>
        ))}
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        <div className="lg:col-span-5 rounded-2xl bg-card/80 border border-border/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-36 rounded-md" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <Skeleton className="h-[220px] w-full rounded-xl" />
        </div>
        <div className="lg:col-span-7 rounded-2xl bg-card/80 border border-border/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-40 rounded-md" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <Skeleton className="h-[220px] w-full rounded-xl" />
        </div>
        <div className="lg:col-span-4 rounded-2xl bg-card/80 border border-border/50 p-4 space-y-3">
          <Skeleton className="h-4 w-32 rounded-md" />
          <Skeleton className="h-[190px] w-full rounded-xl" />
        </div>
        <div className="lg:col-span-4 rounded-2xl bg-card/80 border border-border/50 p-4 space-y-3">
          <Skeleton className="h-4 w-32 rounded-md" />
          <Skeleton className="h-[190px] w-full rounded-xl" />
        </div>
        <div className="lg:col-span-4 rounded-2xl bg-card/80 border border-border/50 p-4 space-y-3">
          <Skeleton className="h-4 w-32 rounded-md" />
          <Skeleton className="h-[190px] w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function UsersTableSkeleton() {
  return (
    <div className="flex flex-col flex-1 h-full min-h-0 bg-slate-100/80 dark:bg-slate-900/40 border border-border/40 rounded-[2rem] p-2.5 sm:p-4 lg:p-5 max-w-[1440px] w-full mx-auto animate-in fade-in duration-150 space-y-4">
      {/* Top Header & Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-border/40">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Skeleton className="size-9 rounded-2xl shrink-0" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36 rounded-md" />
            <Skeleton className="h-3 w-24 rounded-md opacity-70" />
          </div>
          <Skeleton className="h-9 w-64 rounded-xl hidden sm:block ms-2" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-xl" />
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 flex-wrap">
        <Skeleton className="h-8 w-28 rounded-xl" />
        <Skeleton className="h-8 w-28 rounded-xl" />
        <Skeleton className="h-8 w-24 rounded-xl" />
        <Skeleton className="h-8 w-20 rounded-xl" />
      </div>

      {/* Table Rows */}
      <div className="rounded-2xl bg-card border border-border/50 overflow-hidden flex-1">
        <div className="grid grid-cols-6 gap-4 px-4 py-3 bg-muted/40 border-b border-border/50">
          <Skeleton className="h-3.5 w-24 rounded" />
          <Skeleton className="h-3.5 w-20 rounded" />
          <Skeleton className="h-3.5 w-24 rounded" />
          <Skeleton className="h-3.5 w-20 rounded" />
          <Skeleton className="h-3.5 w-16 rounded" />
          <Skeleton className="h-3.5 w-12 rounded ms-auto" />
        </div>
        <div className="divide-y divide-border/40">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="grid grid-cols-6 items-center gap-4 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-8 rounded-full shrink-0" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-28 rounded" />
                  <Skeleton className="h-2.5 w-20 rounded opacity-70" />
                </div>
              </div>
              <Skeleton className="h-3.5 w-24 rounded" />
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="size-7 rounded-lg ms-auto" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function OrgChartSkeleton() {
  return (
    <div className="max-w-[1360px] mx-auto w-full flex flex-col gap-4 animate-in fade-in duration-150">
      {/* Compact Header & View Controls */}
      <div className="px-3.5 py-2.5 rounded-2xl bg-card/85 border border-border/60 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-4 w-36 rounded-md" />
          <Skeleton className="h-5 w-20 rounded-full hidden sm:block" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-44 rounded-xl" />
          <Skeleton className="h-8 w-24 rounded-xl" />
        </div>
      </div>

      {/* Tree Canvas */}
      <div className="rounded-2xl bg-card/60 border border-border/50 p-6 sm:p-10 flex flex-col items-center gap-8 min-h-[540px]">
        {/* Root Node */}
        <div className="w-64 rounded-2xl bg-card border border-border/60 p-4 flex items-center gap-3">
          <Skeleton className="size-11 rounded-full shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="h-3 w-24 rounded opacity-70" />
          </div>
        </div>

        {/* Tier 2 Nodes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 w-full max-w-4xl">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-card border border-border/60 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-full shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-3.5 w-28 rounded" />
                  <Skeleton className="h-3 w-20 rounded opacity-70" />
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-border/40">
                <Skeleton className="h-8 w-full rounded-xl" />
                <Skeleton className="h-8 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function UserInfoSkeleton() {
  return (
    <div className="w-full max-w-[1600px] mx-auto flex flex-col gap-3 animate-in fade-in duration-150">
      {/* Toolbar & User Search Avatars */}
      <div className="rounded-2xl bg-card/80 border border-border/60 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-hidden">
          <Skeleton className="h-9 w-52 rounded-xl" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="size-9 rounded-full shrink-0" />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24 rounded-xl" />
          <Skeleton className="h-8 w-24 rounded-xl" />
        </div>
      </div>

      {/* Bento Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-4 rounded-2xl bg-card/80 border border-border/50 p-5 space-y-4">
          <div className="flex items-center gap-3.5">
            <Skeleton className="size-14 rounded-full shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-36 rounded" />
              <Skeleton className="h-3 w-24 rounded opacity-70" />
            </div>
          </div>
          <div className="space-y-2.5 pt-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-xl" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-card/80 border border-border/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-32 rounded" />
                <Skeleton className="size-7 rounded-lg" />
              </div>
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function UserConfigSkeleton() {
  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-5 px-2 sm:px-4 pb-12 animate-in fade-in duration-150">
      {/* Header Card */}
      <div className="bg-slate-100/90 dark:bg-slate-800/40 border border-border/40 rounded-[1.75rem] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Skeleton className="size-12 rounded-2xl shrink-0" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-48 rounded-md" />
            <Skeleton className="h-3.5 w-64 rounded-md opacity-70" />
          </div>
        </div>
        <Skeleton className="h-9 w-44 rounded-xl" />
      </div>

      {/* Form Sections */}
      {Array.from({ length: 3 }).map((_, idx) => (
        <div key={idx} className="rounded-2xl bg-card border border-border/60 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-border/40">
            <Skeleton className="size-8 rounded-xl" />
            <Skeleton className="h-4 w-40 rounded-md" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((__, j) => (
              <div key={j} className="space-y-2">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function RequestsSkeleton() {
  return (
    <div className="max-w-4xl mx-auto w-full py-6 sm:py-8 px-4 sm:px-8 space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-2xl shrink-0" />
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-8 w-44 rounded-lg" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-60 rounded-md opacity-70" />
          </div>
        </div>
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 flex-wrap">
        <Skeleton className="h-9 w-56 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>

      {/* Segmented List */}
      <div className="segmented-list">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="segmented-item no-hover-bg flex items-center justify-between px-4 sm:px-6 h-[72px]"
          >
            <div className="flex items-center gap-3.5">
              <Skeleton className="size-9 rounded-full shrink-0" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-36 rounded" />
                <Skeleton className="h-3 w-48 rounded opacity-70" />
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="size-5 rounded-md hidden sm:block" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ModuleRequestsTableRowsSkeleton() {
  return (
    <div className="divide-y divide-border/40">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="grid grid-cols-5 items-center gap-4 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-full shrink-0" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-28 rounded" />
              <Skeleton className="h-2.5 w-20 rounded opacity-70" />
            </div>
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-3.5 w-24 rounded" />
          <Skeleton className="h-6 w-20 rounded-full" />
          <div className="flex items-center justify-end gap-1.5">
            <Skeleton className="h-7 w-16 rounded-lg" />
            <Skeleton className="h-7 w-16 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ModuleRequestsSkeleton() {
  return (
    <div className="max-w-6xl mx-auto w-full space-y-4 animate-in fade-in duration-150">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-2xl shrink-0" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-48 rounded-md" />
            <Skeleton className="h-3 w-64 rounded-md opacity-70" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8.5 w-52 rounded-xl" />
          <Skeleton className="h-8.5 w-24 rounded-xl" />
        </div>
      </div>

      <div className="bg-background border border-border/50 rounded-2xl overflow-hidden">
        <ModuleRequestsTableRowsSkeleton />
      </div>
    </div>
  );
}

export function AuditLogsRowsSkeleton() {
  return (
    <div className="divide-y divide-border/30">
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-4 py-3.5">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Skeleton className="size-2.5 rounded-full shrink-0" />
            <Skeleton className="h-6 w-20 rounded-full shrink-0" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-3.5 w-64 max-w-full rounded" />
              <Skeleton className="h-3 w-40 rounded opacity-70" />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-3.5 w-24 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

function AuditLogsSkeleton() {
  return (
    <div className="max-w-[1440px] mx-auto w-full flex flex-col gap-3 animate-in fade-in duration-150">
      <div className="rounded-2xl bg-card border border-border/50 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-9 rounded-xl" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-3 w-52 rounded opacity-70" />
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Skeleton className="h-8 w-44 rounded-xl" />
          <Skeleton className="h-8 w-20 rounded-full" />
          <Skeleton className="h-8 w-20 rounded-full" />
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
      </div>

      <div className="bg-card border border-border/50 rounded-2xl overflow-hidden">
        <AuditLogsRowsSkeleton />
      </div>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="max-w-3xl mx-auto w-full space-y-5 animate-in fade-in duration-150">
      <div className="rounded-2xl bg-card border border-border/60 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-11 rounded-2xl shrink-0" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-44 rounded-md" />
            <Skeleton className="h-3.5 w-60 rounded-md opacity-70" />
          </div>
        </div>
        <Skeleton className="h-7 w-36 rounded-full" />
      </div>

      <div className="rounded-2xl bg-card border border-border/60 p-5 sm:p-6 space-y-4">
        <Skeleton className="h-4 w-40 rounded" />
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-2xl" />
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-border/40">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function AdminTabSkeleton({ tab }: { tab?: AdminTab }) {
  switch (tab) {
    case "executiveDashboard":
      return <ExecutiveDashboardSkeleton />;
    case "usersTable":
      return <UsersTableSkeleton />;
    case "orgChart":
      return <OrgChartSkeleton />;
    case "home":
      return <UserInfoSkeleton />;
    case "add":
      return <UserConfigSkeleton />;
    case "requests":
      return <RequestsSkeleton />;
    case "moduleRequests":
      return <ModuleRequestsSkeleton />;
    case "auditLogs":
      return <AuditLogsSkeleton />;
    case "settings":
      return <SettingsSkeleton />;
    default:
      return <ExecutiveDashboardSkeleton />;
  }
}
