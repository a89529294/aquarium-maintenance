import { cn } from 'cn'
import type { ReactNode } from 'react'
import type { ReactTable } from '@tanstack/react-table'
import type { RowData, TableFeatures } from '@tanstack/table-core'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table.tsx'

export function DataTable<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({
  table,
  colSpan,
  onRowClick,
  cellClassName,
  emptyMessage = 'No results',
}: {
  table: ReactTable<TFeatures, TData>
  colSpan: number
  onRowClick?: (row: TData) => void
  cellClassName?: (row: TData) => string | undefined
  emptyMessage?: ReactNode
}) {
  const rows = table.getRowModel().rows
  return (
    <div className="overflow-x-auto rounded-md border">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} className="whitespace-nowrap">
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.id}
              className={
                onRowClick
                  ? 'group cursor-pointer focus-visible:bg-accent/50 focus-visible:outline-none'
                  : 'group'
              }
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              {...(onRowClick && {
                role: 'link',
                tabIndex: 0,
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onRowClick(row.original)
                  }
                },
              })}
            >
              {row.getAllCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={cn(
                    'whitespace-nowrap',
                    cellClassName?.(row.original),
                  )}
                >
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={colSpan}
                className="text-center text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
