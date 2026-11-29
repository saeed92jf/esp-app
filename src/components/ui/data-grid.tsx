"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type FilterFn,
  type Row,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp, ArrowUpDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DataGridToolbar, type DataGridToolbarProps } from "./data-grid-toolbar";

export interface DataGridColumnMeta {
  filterVariant?: "text" | "number" | "select";
  filterOptions?: string[];
  pinned?: "start";
  align?: "start" | "center" | "end";
}

export interface DataGridProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  height?: number | string;
  dir?: "ltr" | "rtl";
  estimateRowHeight?: number;
  overscan?: number;
  enableRowSelection?: boolean;
  enableColumnFilters?: boolean;
  enableColumnResizing?: boolean;
  enableMultiSort?: boolean;
  zebra?: boolean;
  fitWidth?: boolean;
  loading?: boolean;
  emptyMessage?: string;
  initialColumnVisibility?: VisibilityState;
  renderToolbar?: boolean;
  toolbarProps?: Partial<
    Omit<
      DataGridToolbarProps<TData>,
      "table" | "globalFilter" | "onGlobalFilterChange" | "totalRows" | "filteredRows" | "selectedCount"
    >
  >;
  onRowClick?: (row: TData) => void;
  onSelectionChange?: (selectedRows: TData[]) => void;
  globalFilterFn?: FilterFn<TData>;
  onGlobalFilterChange?: (value: string) => void;
  onColumnFiltersChange?: (filters: ColumnFiltersState) => void;
  onEndReached?: () => void;
  getRowId?: (originalRow: TData, index: number) => string;
  className?: string;
}

function ColumnFilterInput<TData>({
  column,
  isRtl,
}: {
  column: ReturnType<ReturnType<typeof useReactTable<TData>>["getAllLeafColumns"]>[number];
  isRtl: boolean;
}) {
  const meta = column.columnDef.meta as DataGridColumnMeta | undefined;
  const variant = meta?.filterVariant ?? "text";
  const value = column.getFilterValue();

  if (variant === "select") {
    const faceted = column.getFacetedUniqueValues();
    const options =
      meta?.filterOptions ??
      Array.from(faceted.keys())
        .filter((v) => v !== null && v !== undefined && String(v).trim() !== "")
        .map(String)
        .sort();

    return (
      <select
        value={(value as string) ?? ""}
        onChange={(e) => column.setFilterValue(e.target.value || undefined)}
        onClick={(e) => e.stopPropagation()}
        aria-label={`Filter ${column.id}`}
        className="mt-1 h-6 w-full rounded border border-border/60 bg-background px-1 text-[11px] font-normal text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
      >
        <option value="">{isRtl ? "همه" : "All"}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  return (
    <input
      type={variant === "number" ? "number" : "text"}
      value={(value as string) ?? ""}
      onChange={(e) => column.setFilterValue(e.target.value || undefined)}
      onClick={(e) => e.stopPropagation()}
      placeholder={isRtl ? "فیلتر..." : "Filter..."}
      aria-label={`Filter ${column.id}`}
      className="mt-1 h-6 w-full rounded border border-border/60 bg-background px-1.5 text-[11px] font-normal text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary/40"
    />
  );
}

interface VirtualRowProps<TData> {
  row: Row<TData>;
  isSelected: boolean;
  globalFilter: string;
  zebra: boolean;
  rowIndex: number;
  enableRowSelection: boolean;
  fitWidth: boolean;
  nonSelectTotalSize: number;
  pinnedOffsets: Record<string, number>;
  onRowClick?: (row: TData) => void;
}

function DataGridRowInner<TData>({
  row,
  isSelected,
  zebra,
  rowIndex,
  enableRowSelection,
  fitWidth,
  nonSelectTotalSize,
  pinnedOffsets,
  onRowClick,
}: VirtualRowProps<TData>) {
  return (
    <tr
      data-index={rowIndex}
      data-selected={isSelected || undefined}
      onClick={onRowClick ? () => onRowClick(row.original) : undefined}
      className={cn(
        "border-b border-border/40 transition-colors hover:bg-primary/5",
        zebra && rowIndex % 2 === 1 && !isSelected && "bg-muted/20",
        isSelected && "bg-primary/10 hover:bg-primary/15",
        onRowClick && "cursor-pointer"
      )}
    >
      {row.getVisibleCells().map((cell) => {
        const meta = cell.column.columnDef.meta as DataGridColumnMeta | undefined;
        const isSelectCol = enableRowSelection && cell.column.id === "__select__";
        const isPinned = meta?.pinned === "start" || isSelectCol;
        const pinnedOffset = isPinned ? (pinnedOffsets[cell.column.id] ?? 0) : undefined;
        const colWidth =
          fitWidth && !isSelectCol && nonSelectTotalSize > 0
            ? `${((cell.column.getSize() / nonSelectTotalSize) * 100).toFixed(3)}%`
            : cell.column.getSize();

        return (
          <td
            key={cell.id}
            style={{
              width: colWidth,
              ...(isSelectCol ? { minWidth: 40, maxWidth: 40 } : {}),
              ...(isPinned ? { insetInlineStart: pinnedOffset } : {}),
            }}
            className={cn(
              "px-2.5 py-1.5 text-xs text-foreground truncate align-middle border-b border-border/40 border-e border-border/30 last:border-e-0",
              meta?.align === "center" && "text-center",
              meta?.align === "end" && "text-end",
              (!meta?.align || meta.align === "start") && "text-start",
              isPinned &&
                "sticky z-10 bg-background shadow-[inset_-1px_0_0_0_rgba(0,0,0,0.08)] dark:shadow-[inset_-1px_0_0_0_rgba(255,255,255,0.1)]",
              isPinned && zebra && rowIndex % 2 === 1 && !isSelected && "bg-slate-50 dark:bg-slate-900",
              isPinned && isSelected && "bg-blue-50 dark:bg-slate-800"
            )}
          >
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </td>
        );
      })}
    </tr>
  );
}

const DataGridRow = React.memo(DataGridRowInner) as typeof DataGridRowInner;

export function DataGrid<TData>({
  data,
  columns,
  height = 560,
  dir = "ltr",
  estimateRowHeight = 38,
  overscan = 15,
  enableRowSelection = true,
  enableColumnFilters = true,
  enableColumnResizing = true,
  enableMultiSort = true,
  zebra = true,
  fitWidth = false,
  loading = false,
  emptyMessage,
  initialColumnVisibility = {},
  renderToolbar = true,
  toolbarProps,
  onRowClick,
  onSelectionChange,
  globalFilterFn,
  onGlobalFilterChange: onGlobalFilterChangeExternal,
  onColumnFiltersChange: onColumnFiltersChangeExternal,
  onEndReached,
  getRowId,
  className,
}: DataGridProps<TData>) {
  const isRtl = dir === "rtl";
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    initialColumnVisibility
  );
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const stableData = useMemo(() => data, [data]);

  const effectiveColumns = useMemo<ColumnDef<TData, unknown>[]>(() => {
    if (!enableRowSelection) return columns;
    const selectColumn: ColumnDef<TData, unknown> = {
      id: "__select__",
      size: 40,
      minSize: 40,
      maxSize: 40,
      enableSorting: false,
      enableColumnFilter: false,
      enableResizing: false,
      enableHiding: false,
      meta: { pinned: "start", align: "center" } satisfies DataGridColumnMeta,
      header: ({ table }) => (
        <input
          type="checkbox"
          checked={table.getIsAllRowsSelected()}
          ref={(el) => {
            if (el) el.indeterminate = table.getIsSomeRowsSelected();
          }}
          onChange={table.getToggleAllRowsSelectedHandler()}
          aria-label={isRtl ? "انتخاب همه" : "Select all rows"}
          className="size-3.5 rounded border-border accent-primary cursor-pointer align-middle"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={row.getIsSelected()}
          disabled={!row.getCanSelect()}
          onChange={row.getToggleSelectedHandler()}
          onClick={(e) => e.stopPropagation()}
          aria-label={isRtl ? "انتخاب ردیف" : "Select row"}
          className="size-3.5 rounded border-border accent-primary cursor-pointer align-middle"
        />
      ),
    };
    return [selectColumn, ...columns];
  }, [columns, enableRowSelection, isRtl]);

  const table = useReactTable({
    data: stableData,
    columns: effectiveColumns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      columnVisibility,
      rowSelection,
    },
    getRowId,
    enableRowSelection,
    enableColumnResizing,
    enableMultiSort,
    columnResizeMode: "onChange",
    columnResizeDirection: isRtl ? "rtl" : "ltr",
    globalFilterFn,
    onSortingChange: setSorting,
    onColumnFiltersChange: (updater) => {
      setColumnFilters((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        onColumnFiltersChangeExternal?.(next);
        return next;
      });
    },
    onGlobalFilterChange: (updater) => {
      setGlobalFilter((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        onGlobalFilterChangeExternal?.(next);
        return next;
      });
    },
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });

  const rows = table.getRowModel().rows;
  const selectedRows = table.getSelectedRowModel().flatRows;
  const selectedCount = selectedRows.length;

  useEffect(() => {
    if (!onSelectionChange) return;
    onSelectionChange(selectedRows.map((r) => r.original));
  }, [onSelectionChange, selectedRows]);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => estimateRowHeight,
    overscan,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0;
  const paddingBottom =
    virtualRows.length > 0 ? totalSize - virtualRows[virtualRows.length - 1].end : 0;

  const lastVirtualIndex = virtualRows.length > 0 ? virtualRows[virtualRows.length - 1].index : -1;
  useEffect(() => {
    if (!onEndReached || rows.length === 0 || lastVirtualIndex < 0) return;
    if (lastVirtualIndex >= rows.length - 20) {
      onEndReached();
    }
  }, [lastVirtualIndex, rows.length, onEndReached]);

  const visibleLeafColumns = table.getVisibleLeafColumns();
  const visibleColCount = visibleLeafColumns.length;

  const nonSelectTotalSize = useMemo(() => {
    let sum = 0;
    for (const col of visibleLeafColumns) {
      if (col.id !== "__select__") sum += col.getSize();
    }
    return sum;
  }, [visibleLeafColumns]);

  const pinnedOffsets = useMemo(() => {
    const map: Record<string, number> = {};
    let acc = 0;
    for (const col of visibleLeafColumns) {
      const meta = col.columnDef.meta as DataGridColumnMeta | undefined;
      const isPinned = meta?.pinned === "start" || (enableRowSelection && col.id === "__select__");
      if (isPinned) {
        map[col.id] = acc;
        acc += col.getSize();
      }
    }
    return map;
  }, [visibleLeafColumns, enableRowSelection]);

  return (
    <div
      dir={dir}
      className={cn(
        "flex flex-col w-full rounded-xl border border-border/60 bg-background shadow-2xs overflow-hidden",
        className
      )}
    >
      {renderToolbar && (
        <DataGridToolbar
          table={table}
          globalFilter={globalFilter}
          onGlobalFilterChange={(val) => table.setGlobalFilter(val)}
          totalRows={stableData.length}
          filteredRows={rows.length}
          selectedCount={selectedCount}
          dir={dir}
          {...toolbarProps}
        />
      )}

      {/* Virtualized Scroll Container */}
      <div
        ref={scrollContainerRef}
        style={height === "100%" ? undefined : { height }}
        className={cn(
          "relative w-full overflow-y-auto",
          fitWidth ? "overflow-x-hidden" : "overflow-x-auto",
          height === "100%" && "flex-1 min-h-0"
        )}
      >
        <table
          style={
            fitWidth
              ? { width: "100%" }
              : {
                  width: "100%",
                  minWidth: table.getCenterTotalSize(),
                }
          }
          className="w-full border-separate border-spacing-0 table-fixed text-xs"
        >
          <thead className="sticky top-0 z-20 bg-muted/95 backdrop-blur-xs">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const meta = header.column.columnDef.meta as DataGridColumnMeta | undefined;
                  const isSelectCol = enableRowSelection && header.column.id === "__select__";
                  const isPinned = meta?.pinned === "start" || isSelectCol;
                  const pinnedOffset = isPinned ? (pinnedOffsets[header.column.id] ?? 0) : undefined;
                  const colWidth =
                    fitWidth && !isSelectCol && nonSelectTotalSize > 0
                      ? `${((header.getSize() / nonSelectTotalSize) * 100).toFixed(3)}%`
                      : header.getSize();
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  const sortIndex = header.column.getSortIndex();

                  return (
                    <th
                      key={header.id}
                      style={{
                        width: colWidth,
                        ...(isSelectCol ? { minWidth: 40, maxWidth: 40 } : {}),
                        ...(isPinned ? { insetInlineStart: pinnedOffset } : {}),
                      }}
                      className={cn(
                        "relative select-none px-2.5 py-2 text-[11px] font-semibold text-foreground align-top border-b border-border/70 border-e border-border/40 last:border-e-0",
                        meta?.align === "center" && "text-center",
                        meta?.align === "end" && "text-end",
                        (!meta?.align || meta.align === "start") && "text-start",
                        isPinned && "sticky z-30 bg-slate-100 dark:bg-slate-900 shadow-[inset_-1px_0_0_0_rgba(0,0,0,0.08)] dark:shadow-[inset_-1px_0_0_0_rgba(255,255,255,0.1)]"
                      )}
                    >
                      <div
                        onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                        className={cn(
                          "flex items-center gap-1 min-w-0",
                          meta?.align === "center" && "justify-center",
                          canSort && "cursor-pointer hover:text-primary"
                        )}
                      >
                        <span className="truncate">
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </span>
                        {canSort && (
                          <span className="inline-flex items-center shrink-0 text-muted-foreground">
                            {sorted === "asc" ? (
                              <ArrowUp className="size-3 text-primary" />
                            ) : sorted === "desc" ? (
                              <ArrowDown className="size-3 text-primary" />
                            ) : (
                              <ArrowUpDown className="size-3 opacity-40" />
                            )}
                            {sorted && sorting.length > 1 && (
                              <span className="text-[9px] font-bold text-primary ms-0.5 tabular-nums">
                                {sortIndex + 1}
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      {enableColumnFilters && header.column.getCanFilter() && (
                        <ColumnFilterInput column={header.column} isRtl={isRtl} />
                      )}

                      {enableColumnResizing && header.column.getCanResize() && (
                        <div
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          onDoubleClick={() => header.column.resetSize()}
                          className={cn(
                            "absolute top-0 end-0 h-full w-1.5 cursor-col-resize select-none touch-none hover:bg-primary/50",
                            header.column.getIsResizing() && "bg-primary"
                          )}
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={visibleColCount} className="py-16 text-center text-muted-foreground">
                  <div className="inline-flex items-center gap-2 text-xs">
                    <Loader2 className="size-4 animate-spin text-primary" />
                    <span>{isRtl ? "در حال بارگذاری..." : "Loading records..."}</span>
                  </div>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={visibleColCount} className="py-16 text-center text-xs text-muted-foreground">
                  {emptyMessage ??
                    (isRtl ? "موردی مطابق فیلترها یافت نشد." : "No matching records.")}
                </td>
              </tr>
            ) : (
              <>
                {paddingTop > 0 && (
                  <tr aria-hidden="true">
                    <td colSpan={visibleColCount} style={{ height: paddingTop, padding: 0 }} />
                  </tr>
                )}
                {virtualRows.map((virtualRow) => {
                  const row = rows[virtualRow.index];
                  return (
                    <DataGridRow
                      key={row.id}
                      row={row}
                      isSelected={row.getIsSelected()}
                      globalFilter={globalFilter}
                      rowIndex={virtualRow.index}
                      zebra={zebra}
                      enableRowSelection={enableRowSelection}
                      fitWidth={fitWidth}
                      nonSelectTotalSize={nonSelectTotalSize}
                      pinnedOffsets={pinnedOffsets}
                      onRowClick={onRowClick}
                    />
                  );
                })}
                {paddingBottom > 0 && (
                  <tr aria-hidden="true">
                    <td colSpan={visibleColCount} style={{ height: paddingBottom, padding: 0 }} />
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-t border-border/60 bg-muted/20 text-[11px] text-muted-foreground tabular-nums">
        <div className="flex items-center gap-3">
          <span>
            {isRtl ? "کل ردیف‌ها:" : "Total:"}{" "}
            <strong className="text-foreground">
              {isRtl ? stableData.length.toLocaleString("fa-IR") : stableData.length.toLocaleString()}
            </strong>
          </span>
          <span>
            {isRtl ? "نمایش:" : "Filtered:"}{" "}
            <strong className="text-foreground">
              {isRtl ? rows.length.toLocaleString("fa-IR") : rows.length.toLocaleString()}
            </strong>
          </span>
        </div>
        <div>
          <span>
            {isRtl ? "انتخاب‌شده:" : "Selected:"}{" "}
            <strong className="text-primary">
              {isRtl ? selectedCount.toLocaleString("fa-IR") : selectedCount.toLocaleString()}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
}
