import { useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type {
  ColumnDef,
  PaginationState,
  SortingState,
} from "@tanstack/react-table";
import { Button } from "./ui/button";
import { Empty } from "./shared";
import { useI18n } from "../lib/i18n";
export interface Filter {
  id: string;
  name: string;
  options?: [string, string][];
  type?: "date";
  matches: (value: string, row: unknown) => boolean;
}
export function DataTable<T>({
  rows,
  columns,
  search,
  filters = [],
  compact = false,
  empty,
  controls,
}: {
  rows: T[];
  columns: ColumnDef<T>[];
  search?: (row: T) => string;
  filters?: Filter[];
  compact?: boolean;
  empty?: string;
  controls?: ReactNode;
}) {
  const { t, number, direction } = useI18n();
  const [term, setTerm] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 8,
  });
  const filtered = rows.filter(
    (row) =>
      (!search ||
        search(row).toLowerCase().includes(term.trim().toLowerCase())) &&
      filters.every((f) => !values[f.id] || f.matches(values[f.id], row)),
  );
  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: compact ? undefined : getPaginationRowModel(),
  });
  const resetPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }));
  const last = Math.max(
    0,
    Math.ceil(filtered.length / pagination.pageSize) - 1,
  );
  if (pagination.pageIndex > last)
    setPagination((p) => ({ ...p, pageIndex: last }));
  const clear = () => {
    setTerm("");
    setValues({});
    resetPage();
  };
  const dirty = term || Object.values(values).some(Boolean);
  const resultsLabel = dirty
    ? "{count} of {total} results"
    : filtered.length === 1
      ? "{count} result"
      : "{count} results";
  const PreviousIcon = direction === "rtl" ? ChevronRight : ChevronLeft;
  const NextIcon = direction === "rtl" ? ChevronLeft : ChevronRight;
  return (
    <>
      {!compact && (search || filters.length > 0) && (
        <div className="filters">
          {search && (
            <label className="search">
              <Search size={16} />
              <input
                aria-label={t("Search records")}
                placeholder={t("Search records…")}
                value={term}
                onChange={(e) => {
                  setTerm(e.target.value);
                  resetPage();
                }}
              />
            </label>
          )}
          {filters.map((f) =>
            f.type === "date" ? (
              <label className="date-filter" key={f.id}>
                {f.name}
                <input
                  type="date"
                  value={values[f.id] ?? ""}
                  onChange={(e) => {
                    setValues({ ...values, [f.id]: e.target.value });
                    resetPage();
                  }}
                />
              </label>
            ) : (
              <select
                key={f.id}
                aria-label={f.name}
                value={values[f.id] ?? ""}
                onChange={(e) => {
                  setValues({ ...values, [f.id]: e.target.value });
                  resetPage();
                }}
              >
                <option value="">{f.name}</option>
                {f.options?.map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
            ),
          )}
          {dirty && (
            <Button variant="ghost" size="small" onClick={clear}>
              {t("Clear filters")}
            </Button>
          )}
          {controls}
        </div>
      )}
      {filtered.length === 0 ? (
        <Empty
          title={empty ?? "No records found"}
          description={
            dirty
              ? "Try another search or clear your filters."
              : "Records will appear here as they are added."
          }
        />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((h) => (
                    <th
                      key={h.id}
                      scope="col"
                      aria-sort={
                        h.column.getIsSorted() === "asc"
                          ? "ascending"
                          : h.column.getIsSorted() === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
                      {h.column.getCanSort() && !compact ? (
                        <button
                          className="sort"
                          type="button"
                          onClick={h.column.getToggleSortingHandler()}
                        >
                          {flexRender(
                            h.column.columnDef.header,
                            h.getContext(),
                          )}
                          {h.column.getIsSorted() === "asc" ? (
                            <ArrowUp size={13} />
                          ) : h.column.getIsSorted() === "desc" ? (
                            <ArrowDown size={13} />
                          ) : (
                            <ArrowUpDown size={13} />
                          )}
                        </button>
                      ) : (
                        flexRender(h.column.columnDef.header, h.getContext())
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!compact && (
        <div className="table-footer">
          <span>
            {t(resultsLabel, { count: filtered.length, total: rows.length })}
          </span>
          <div className="actions">
            <label className="rows-select">
              {t("Rows")}{" "}
              <select
                aria-label={t("Rows per page")}
                value={pagination.pageSize}
                onChange={(e) =>
                  setPagination({
                    pageIndex: 0,
                    pageSize: Number(e.target.value),
                  })
                }
              >
                {[8, 15, 25].map((n) => (
                  <option key={n} value={n}>
                    {number(n)}
                  </option>
                ))}
              </select>
            </label>
            <span>
              {t("Page {page} of {pages}", {
                page: pagination.pageIndex + 1,
                pages: last + 1,
              })}
            </span>
            <Button
              title={t("Previous page")}
              aria-label={t("Previous page")}
              size="icon"
              variant="outline"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <PreviousIcon size={16} />
            </Button>
            <Button
              title={t("Next page")}
              aria-label={t("Next page")}
              size="icon"
              variant="outline"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <NextIcon size={16} />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
export const selectFilter = <T,>(
  id: string,
  name: string,
  options: [string, string][],
  value: (row: T) => unknown,
): Filter => ({
  id,
  name,
  options,
  matches: (selected, row) => String(value(row as T)) === selected,
});
