"use client";

import React, { useEffect, useState } from "react";
import type { Table } from "@tanstack/react-table";
import { Columns as Columns3, ArrowCounterClockwise as RotateCcw, MagnifyingGlass as Search, X } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export interface DataGridToolbarProps<TData> {
  table: Table<TData>;
  globalFilter: string;
  onGlobalFilterChange: (value: string) => void;
  totalRows: number;
  filteredRows: number;
  selectedCount: number;
  dir?: "ltr" | "rtl";
  searchPlaceholder?: string;
  bulkActions?: React.ReactNode;
  extraFilters?: React.ReactNode;
  hasExternalActiveFilters?: boolean;
  alwaysShowReset?: boolean;
  onResetFilters?: () => void;
  className?: string;
}

export function DataGridToolbar<TData>({
  table,
  globalFilter,
  onGlobalFilterChange,
  selectedCount,
  dir = "ltr",
  searchPlaceholder,
  bulkActions,
  extraFilters,
  hasExternalActiveFilters = false,
  alwaysShowReset = false,
  onResetFilters,
  className,
}: DataGridToolbarProps<TData>) {
  const isRtl = dir === "rtl";
  const [localSearch, setLocalSearch] = useState(globalFilter);
  const [columnsOpen, setColumnsOpen] = useState(false);

  useEffect(() => {
    setLocalSearch(globalFilter);
  }, [globalFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== globalFilter) {
        onGlobalFilterChange(localSearch);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [localSearch, globalFilter, onGlobalFilterChange]);

  const hasActiveFilters =
    Boolean(globalFilter) ||
    table.getState().columnFilters.length > 0 ||
    Boolean(hasExternalActiveFilters);

  const hideableColumns = table
    .getAllLeafColumns()
    .filter((col) => col.getCanHide() && col.id !== "__select__");

  return (
    <div
      dir={dir}
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-border/60 bg-muted/25",
        className
      )}
    >
      {/* Left / Start: Search & Extra Filters */}
      <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
        <div className="relative w-56 sm:w-72 max-w-full">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={
              searchPlaceholder ??
              (isRtl ? "جستجو در تمام ستون‌ها..." : "Search all columns...")
            }
            aria-label={isRtl ? "جستجوی سراسری" : "Global search"}
            className="h-8 w-full rounded-lg border border-border/60 bg-background ps-8 pe-7 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch("");
                onGlobalFilterChange("");
              }}
              aria-label={isRtl ? "پاک کردن جستجو" : "Clear search"}
              className="absolute end-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {extraFilters}

        {(hasActiveFilters || alwaysShowReset) && (
          <button
            type="button"
            disabled={!hasActiveFilters}
            onClick={() => {
              setLocalSearch("");
              onGlobalFilterChange("");
              table.resetColumnFilters();
              onResetFilters?.();
            }}
            className={cn(
              "inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors",
              hasActiveFilters
                ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15 cursor-pointer"
                : "border-border/50 bg-background/60 text-muted-foreground/50 cursor-not-allowed"
            )}
          >
            <RotateCcw className="size-3.5" />
            <span>{isRtl ? "حذف همه فیلترها" : "Clear All Filters"}</span>
          </button>
        )}
      </div>

      {/* Right / End: Selection Info, Bulk Actions & Column Visibility */}
      <div className="flex items-center gap-2 shrink-0">
        {selectedCount > 0 && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center h-7 px-2.5 rounded-md bg-primary/10 text-primary border border-primary/25 text-xs font-semibold tabular-nums">
              {isRtl
                ? `${selectedCount.toLocaleString("fa-IR")} انتخاب شده`
                : `${selectedCount.toLocaleString()} selected`}
            </span>
            {bulkActions}
          </div>
        )}

        {hideableColumns.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setColumnsOpen((prev) => !prev)}
              aria-expanded={columnsOpen}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border/60 bg-background text-xs font-medium text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
            >
              <Columns3 className="size-3.5 text-muted-foreground" />
              <span>{isRtl ? "ستون‌ها" : "Columns"}</span>
            </button>

            {columnsOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setColumnsOpen(false)}
                />
                <div className="absolute end-0 top-full mt-1.5 z-40 w-60 rounded-xl border border-border/70 bg-popover text-popover-foreground shadow-lg p-2">
                  <div className="flex items-center justify-between px-1.5 pb-1.5 mb-1.5 border-b border-border/50">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {isRtl ? "نمایش ستون‌ها" : "Toggle Columns"}
                    </span>
                    <button
                      type="button"
                      onClick={() => table.resetColumnVisibility()}
                      className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                    >
                      {isRtl ? "پیش‌فرض" : "Reset"}
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-0.5 pe-0.5">
                    {hideableColumns.map((column) => {
                      const label =
                        typeof column.columnDef.header === "string"
                          ? column.columnDef.header
                          : column.id;
                      return (
                        <label
                          key={column.id}
                          className="flex items-center gap-2 px-1.5 py-1 rounded-md text-xs hover:bg-muted/60 cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={column.getIsVisible()}
                            onChange={column.getToggleVisibilityHandler()}
                            className="size-3.5 rounded border-border accent-primary cursor-pointer"
                          />
                          <span className="truncate">{label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
