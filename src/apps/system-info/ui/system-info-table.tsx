import type { ReactNode } from "react";

import { cn } from "@/shared/lib";

export type TableRow = { id: string; cells: ReactNode[] };

type SystemInfoTableProps = {
  columns: string[];
  rows: TableRow[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function SystemInfoTable({ columns, rows, selectedId, onSelect }: SystemInfoTableProps) {
  return (
    <table className="w-full table-fixed border-collapse text-left text-[12px]">
      <thead className="sticky top-0 bg-mac-content">
        <tr className="border-b border-mac-separator text-[11px] text-mac-secondary">
          {columns.map((column, index) => (
            <th key={column} className={cn("px-3 py-1 font-medium", index === 0 && "w-2/5", index > 1 && "@max-xl:hidden")}>
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.id}
            tabIndex={0}
            aria-selected={row.id === selectedId}
            onClick={() => onSelect(row.id)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(row.id);
              }
            }}
            className={cn(
              "cursor-default outline-none focus-visible:underline",
              row.id === selectedId ? "bg-accent text-white" : "even:bg-mac-fill",
            )}
          >
            {row.cells.map((cell, index) => (
              <td
                key={columns[index]}
                className={cn("truncate px-3 py-1 pointer-coarse:py-3", index > 1 && "@max-xl:hidden")}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
