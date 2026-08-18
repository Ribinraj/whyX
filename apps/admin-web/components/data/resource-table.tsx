"use client";

import { useEffect, useMemo, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  RotateCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Button, Panel, Skeleton, SourcePill, StatusBadge } from "@/components/ui/primitives";
import type { DataSource, ResourceRow, TableQuery } from "@/lib/types";
import { cn, formatINR, rowValue } from "@/lib/utils";

export interface ColumnDefinition {
  key: string;
  label: string;
  sortable?: boolean;
  format?: "text" | "status" | "currency" | "mono" | "boolean";
  hideOnMobile?: boolean;
  hideBelow?: "sm" | "md" | "lg" | "xl";
  className?: string;
  render?: (value: unknown, row: ResourceRow) => ReactNode;
}

function visibilityClass(column: ColumnDefinition): string | undefined {
  if (column.hideBelow === "sm") return "hidden sm:table-cell";
  if (column.hideBelow === "md") return "hidden md:table-cell";
  if (column.hideBelow === "lg") return "hidden lg:table-cell";
  if (column.hideBelow === "xl") return "hidden xl:table-cell";
  if (column.hideOnMobile) return "hidden lg:table-cell";
  return undefined;
}

export interface FilterDefinition {
  key: string;
  label: string;
  options: Array<{ label: string; value: string }>;
}

function TableCell({ column, row }: { column: ColumnDefinition; row: ResourceRow }) {
  const value = row[column.key];
  if (column.render) return <>{column.render(value, row)}</>;
  if (column.format === "status") return <span className="[&>span]:text-sm"><StatusBadge status={value} /></span>;
  if (column.format === "currency") return <span className="tabular font-semibold">{formatINR(value)}</span>;
  if (column.format === "boolean") {
    return <span className="text-sm font-semibold">{value ? "Yes" : "No"}</span>;
  }
  return (
    <span className={cn(column.format === "mono" && "font-mono text-xs", "block min-w-0 truncate")} title={rowValue(row, column.key)}>
      {rowValue(row, column.key)}
    </span>
  );
}

function pagesFor(current: number, total: number): number[] {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  const candidates = new Set([1, total, current - 1, current, current + 1]);
  return [...candidates].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
}

export function ResourceTable({
  rows,
  total,
  source,
  loading,
  error,
  query,
  onQueryChange,
  onRetry,
  columns,
  filters = [],
  actions,
  onRowSelect,
  rowLabel = (row) => String(row.name ?? row.reference ?? row.code ?? row.id),
  searchPlaceholder = "Search records…",
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search or filters.",
}: {
  rows: ResourceRow[];
  total: number;
  source: DataSource;
  loading: boolean;
  error: string | null;
  query: TableQuery;
  onQueryChange: (query: TableQuery) => void;
  onRetry: () => void;
  columns: ColumnDefinition[];
  filters?: FilterDefinition[];
  actions?: (row: ResourceRow) => ReactNode;
  onRowSelect?: (row: ResourceRow) => void;
  rowLabel?: (row: ResourceRow) => string;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [search, setSearch] = useState(query.search);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => setSearch(query.search), [query.search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (search !== query.search) onQueryChange({ ...query, page: 1, search });
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [onQueryChange, query, search]);

  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const pageNumbers = useMemo(() => pagesFor(query.page, totalPages), [query.page, totalPages]);
  const activeFilterCount = Object.values(query.filters).filter(Boolean).length;

  function sortBy(key: string) {
    onQueryChange({
      ...query,
      page: 1,
      sortBy: key,
      sortDirection:
        query.sortBy === key && query.sortDirection === "asc" ? "desc" : "asc",
    });
  }

  function resetFilters() {
    setSearch("");
    onQueryChange({ ...query, page: 1, search: "", filters: {} });
  }

  function rowClick(event: MouseEvent<HTMLTableRowElement>, row: ResourceRow) {
    if (!onRowSelect) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, select, textarea")) return;
    onRowSelect(row);
  }

  function rowKeyDown(event: KeyboardEvent<HTMLTableRowElement>, row: ResourceRow) {
    if (!onRowSelect || event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onRowSelect(row);
    }
  }

  return (
    <Panel className="overflow-visible">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <label htmlFor="resource-search" className="sr-only">
            Search table
          </label>
          <input
            id="resource-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={searchPlaceholder}
            className="min-h-10 w-full rounded-full border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filters.length ? (
            <Button
              variant={activeFilterCount ? "dark" : "secondary"}
              size="sm"
              icon={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => setFiltersOpen((value) => !value)}
              aria-expanded={filtersOpen}
            >
              Filters{activeFilterCount ? ` · ${activeFilterCount}` : ""}
            </Button>
          ) : null}
          <SourcePill source={source} />
        </div>
      </div>

      {filtersOpen && filters.length ? (
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-end">
          {filters.map((filter) => (
            <div key={filter.key} className="min-w-44 flex-1 sm:max-w-56">
              <label htmlFor={`filter-${filter.key}`} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                {filter.label}
              </label>
              <select
                id={`filter-${filter.key}`}
                value={query.filters[filter.key] ?? ""}
                onChange={(event) =>
                  onQueryChange({
                    ...query,
                    page: 1,
                    filters: { ...query.filters, [filter.key]: event.target.value },
                  })
                }
                className="min-h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              >
                <option value="">All {filter.label.toLowerCase()}</option>
                {filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
          {(activeFilterCount > 0 || query.search) && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          )}
        </div>
      ) : null}

      {error ? (
        <div className="flex flex-col gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-2.5">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p className="text-sm leading-5 text-amber-900">{error}</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<RotateCw className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={onRetry}
          >
            Retry API
          </Button>
        </div>
      ) : null}

      <div className="min-h-56 max-w-full overflow-visible" aria-busy={loading}>
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/55">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    "px-3 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600",
                    visibilityClass(column),
                    column.className,
                  )}
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      className="group inline-flex cursor-pointer items-center gap-1.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                      onClick={() => sortBy(column.key)}
                    >
                      {column.label}
                      {query.sortBy === column.key ? (
                        query.sortDirection === "asc" ? (
                          <ArrowUp className="h-3 w-3 text-brand-500" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-3 w-3 text-brand-500" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-45 group-hover:opacity-100" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
              {actions ? <th scope="col" className="w-24 px-2 py-3 text-right"><span className="sr-only">Actions</span></th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && rows.length === 0
              ? Array.from({ length: 5 }, (_, index) => (
                  <tr key={index}>
                    {columns.map((column) => (
                      <td key={column.key} className={cn("px-3 py-3", visibilityClass(column))}>
                        <Skeleton className="h-4 w-24" />
                      </td>
                    ))}
                    {actions ? <td className="px-4 py-4"><Skeleton className="h-8 w-8 rounded-full" /></td> : null}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr
                    key={row.id}
                    tabIndex={onRowSelect ? 0 : undefined}
                    aria-label={onRowSelect ? `View ${rowLabel(row)}` : undefined}
                    onClick={(event) => rowClick(event, row)}
                    onKeyDown={(event) => rowKeyDown(event, row)}
                    className={cn(
                      "group transition hover:bg-brand-50/45 focus-visible:bg-brand-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500",
                      onRowSelect && "cursor-pointer",
                    )}
                  >
                    {columns.map((column, index) => (
                      <td
                        key={column.key}
                        className={cn(
                          "min-w-0 overflow-hidden px-3 py-3 text-[13px] leading-5 text-slate-700",
                          index === 0 && "font-bold text-ink",
                          visibilityClass(column),
                          column.className,
                        )}
                      >
                        <TableCell column={column} row={row} />
                      </td>
                    ))}
                    {actions ? <td className="w-24 px-2 py-2 text-right align-middle">{actions(row)}</td> : null}
                  </tr>
                ))}
          </tbody>
        </table>

        {!loading && rows.length === 0 ? (
          <div className="grid min-h-56 place-items-center px-5 py-12 text-center">
            <div>
              <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                <Search className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-extrabold text-ink">{emptyTitle}</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">{emptyDescription}</p>
              {(query.search || activeFilterCount > 0) && (
                <Button className="mt-4" size="sm" variant="secondary" onClick={resetFilters}>
                  Clear search and filters
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>
            {total === 0 ? "0" : `${(query.page - 1) * query.pageSize + 1}–${Math.min(query.page * query.pageSize, total)}`} of {total}
          </span>
          <label htmlFor="page-size" className="sr-only">Rows per page</label>
          <select
            id="page-size"
            value={query.pageSize}
            onChange={(event) => onQueryChange({ ...query, page: 1, pageSize: Number(event.target.value) })}
            className="min-h-8 cursor-pointer rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-600 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          >
            {[5, 10, 20, 50].map((size) => (
              <option key={size} value={size}>{size} / page</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1" aria-label="Pagination">
          <button
            type="button"
            disabled={query.page <= 1}
            onClick={() => onQueryChange({ ...query, page: query.page - 1 })}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          {pageNumbers.map((page, index) => {
            const previous = pageNumbers[index - 1];
            return (
              <span key={page} className="contents">
                {previous && page - previous > 1 ? <span className="px-1 text-xs text-slate-400">…</span> : null}
                <button
                  type="button"
                  onClick={() => onQueryChange({ ...query, page })}
                  aria-current={page === query.page ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                    page === query.page ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100",
                  )}
                >
                  {page}
                </button>
              </span>
            );
          })}
          <button
            type="button"
            disabled={query.page >= totalPages}
            onClick={() => onQueryChange({ ...query, page: query.page + 1 })}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Panel>
  );
}
