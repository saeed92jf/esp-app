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
import { ArrowDown, ArrowUp, ArrowsDownUp as ArrowUpDown, Prohibit as CircleOff, SpinnerGap as Loader2, X } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { DataGridToolbar, type DataGridToolbarProps } from "./data-grid-toolbar";

export const EMPTY_CELL_FILTER_VALUE = "__EMPTY__";

function isCellValueEmpty(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  const s = String(val).trim();
  return s === "" || s === "--";
}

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
    const rawOptions =
      meta?.filterOptions ??
      Array.from(faceted.keys())
        .filter((v) => !isCellValueEmpty(v))
        .map(String)
        .sort();

    const comboOptions: ComboboxOption[] = [
      {
        value: EMPTY_CELL_FILTER_VALUE,
        label: isRtl ? "سلول‌های خالی" : "Empty cells",
        hint: "∅",
      },
      ...rawOptions
        .filter((opt) => !isCellValueEmpty(opt))
        .map((opt) => ({
          value: opt,
          label: opt,
        })),
    ];

    return (
      <div className="mt-1" onClick={(e) => e.stopPropagation()}>
        <Combobox
          options={comboOptions}
          value={(value as string) ?? ""}
          onChange={(nextVal) => column.setFilterValue(nextVal || undefined)}
          placeholder={isRtl ? "همه" : "All"}
          searchPlaceholder={isRtl ? "جستجو..." : "Search..."}
          searchThreshold={8}
          allowClear
          size="xs"
          triggerClassName="h-6 w-full rounded border border-border/60 bg-background px-1.5 text-[11px] font-normal text-foreground"
          popoverClassName="min-w-[190px]"
        />
      </div>
    );
  }

  const isEmptyActive = value === EMPTY_CELL_FILTER_VALUE;

  if (isEmptyActive) {
    return (
      <div
        className="mt-1 h-6 w-full rounded border border-primary/40 bg-primary/10 px-1.5 flex items-center justify-between gap-1 text-[11px] font-medium text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="truncate">{isRtl ? "سلول‌های خالی" : "Empty cells"}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => column.setFilterValue(undefined)}
          className="size-4 rounded hover:bg-primary/20 text-primary shrink-0"
          title={isRtl ? "حذف فیلتر" : "Clear filter"}
        >
          <X className="size-3" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className="mt-1 h-6 w-full flex items-center rounded border border-border/60 bg-background focus-within:ring-1 focus-within:ring-primary/40 overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      <Input
        type={variant === "number" ? "number" : "text"}
        value={(value as string) ?? ""}
        onChange={(e) => column.setFilterValue(e.target.value || undefined)}
        placeholder={isRtl ? "فیلتر..." : "Filter..."}
        aria-label={`Filter ${column.id}`}
        className="h-full flex-1 min-w-0 border-0 rounded-none bg-transparent px-1.5 text-[11px] font-normal text-foreground placeholder:text-muted-foreground/70 shadow-none focus-visible:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => column.setFilterValue(EMPTY_CELL_FILTER_VALUE)}
        className="size-5 rounded-none border-s border-border/40 text-muted-foreground/70 hover:text-primary shrink-0"
        title={isRtl ? "فیلتر سلول‌های خالی" : "Filter empty cells"}
      >
        <CircleOff className="size-3" />
      </Button>
    </div>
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
  const headerScrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollbarWidth, setScrollbarWidth] = useState(0);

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
    defaultColumn: {
      filterFn: (row, columnId, filterValue) => {
        const cellVal = row.getValue(columnId);
        if (filterValue === EMPTY_CELL_FILTER_VALUE) {
          return isCellValueEmpty(cellVal);
        }
        if (filterValue === undefined || filterValue === null || String(filterValue).trim() === "") {
          return true;
        }
        if (isCellValueEmpty(cellVal)) return false;
        const colDef = row.getAllCells().find((c) => c.column.id === columnId)?.column.columnDef;
        const meta = colDef?.meta as DataGridColumnMeta | undefined;
        const needle = String(filterValue).trim().toLowerCase();
        if (meta?.filterVariant === "select") {
          return String(cellVal).trim().toLowerCase() === needle;
        }
        return String(cellVal).toLowerCase().includes(needle);
      },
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

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const sbw = Math.max(0, el.offsetWidth - el.clientWidth);
      setScrollbarWidth((prev) => (prev === sbw ? prev : sbw));
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rows.length, visibleColCount, loading]);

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

      {/* Header + Body Split so Vertical Scrollbar Starts Below Header */}
      <div
        style={height === "100%" ? undefined : { height }}
        className={cn(
          "flex flex-col w-full min-h-0",
          height === "100%" && "flex-1"
        )}
      >
        {/* Fixed Header Table (horizontally synced with body scroll) */}
        <div
          ref={headerScrollRef}
          style={{ paddingInlineEnd: scrollbarWidth }}
          className="w-full overflow-x-hidden shrink-0 bg-muted/95 backdrop-blur-xs border-b border-border/70"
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
            <thead>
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
                          "relative select-none px-2.5 py-2 text-[11px] font-semibold text-foreground align-top border-e border-border/40 last:border-e-0",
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
          </table>
        </div>

        {/* Virtualized Body Scroll Container (scrollbar starts strictly below header) */}
        <div
          ref={scrollContainerRef}
          onScroll={(e) => {
            if (headerScrollRef.current) {
              headerScrollRef.current.scrollLeft = e.currentTarget.scrollLeft;
            }
          }}
          className={cn(
            "relative flex-1 min-h-0 w-full overflow-y-auto",
            fitWidth ? "overflow-x-hidden" : "overflow-x-auto"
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
            <colgroup>
              {visibleLeafColumns.map((col) => {
                const isSelectCol = enableRowSelection && col.id === "__select__";
                const colWidth =
                  fitWidth && !isSelectCol && nonSelectTotalSize > 0
                    ? `${((col.getSize() / nonSelectTotalSize) * 100).toFixed(3)}%`
                    : col.getSize();
                return (
                  <col
                    key={col.id}
                    style={{
                      width: colWidth,
                      ...(isSelectCol ? { minWidth: 40, maxWidth: 40 } : {}),
                    }}
                  />
                );
              })}
            </colgroup>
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
