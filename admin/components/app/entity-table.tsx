"use client";

import { useMemo, useState } from "react";
import {
  getCoreRowModel,
  getFilteredRowModel,
  useLegacyTable,
} from "@tanstack/react-table/legacy";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type Column<T> = {
  header: string;
  className?: string;
  cell: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
};

export function EntityTable<T extends { id: string }>({
  rows,
  columns,
  searchPlaceholder = "Search",
  search,
  empty,
  onRowClick,
  toolbar,
}: {
  rows: T[];
  columns: Column<T>[];
  searchPlaceholder?: string;
  search?: (row: T, query: string) => boolean;
  empty: React.ReactNode;
  onRowClick?: (row: T) => void;
  toolbar?: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const tableColumns = useMemo(
    () =>
      columns.map((column, index) => ({
        id: `col-${index}`,
        header: column.header,
        accessorFn: (row: T) => (column.sortValue ? String(column.sortValue(row)) : row.id),
        cell: ({ row }: { row: { original: T } }) => column.cell(row.original),
      })),
    [columns],
  );

  const table = useLegacyTable({
    data: rows,
    columns: tableColumns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: { globalFilter: query },
    onGlobalFilterChange: setQuery,
    globalFilterFn: (row, _columnId, value) => {
      if (!search) return true;
      return search(row.original, String(value).toLowerCase());
    },
  });

  const visibleRows = table.getRowModel().rows;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-3">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchPlaceholder}
          className="max-w-xs"
        />
        {toolbar}
      </div>
      {visibleRows.length === 0 ? (
        empty
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {table.getHeaderGroups()[0]?.headers.map((header, index) => (
                <TableHead key={header.id} className={cn("h-9 text-[12px]", columns[index]?.className)}>
                  {String(header.column.columnDef.header ?? "")}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(onRowClick && "cursor-pointer")}
                onClick={() => onRowClick?.(row.original)}
              >
                {row.getVisibleCells().map((cell, index) => (
                  <TableCell
                    key={cell.id}
                    className={cn("py-2.5 text-[13px]", columns[index]?.className)}
                  >
                    {cell.column.columnDef.cell
                      ? (cell.column.columnDef.cell as (ctx: { row: { original: T } }) => React.ReactNode)({
                          row,
                        })
                      : null}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
