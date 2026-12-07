"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { Ellipsis, Filter, Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
import { Checkbox } from "@/components/joinery/checkbox/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/joinery/dropdown-menu/dropdown-menu";
import { FilterMenu, type FilterGroup, type FilterValue } from "@/components/joinery/filter-menu/filter-menu";
import { Input } from "@/components/joinery/input/input";
import { Pagination } from "@/components/joinery/pagination/pagination";
import { SegmentedControl } from "@/components/joinery/segmented-control/segmented-control";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type TableSort } from "@/components/joinery/table/table";
import {
  defaultBulkActions,
  defaultDataTableColumns,
  defaultDataTableCopy,
  defaultDataTableFilters,
  defaultDataTableRows,
  defaultDataTableViews,
  defaultRowActions,
  type DataTableBulkAction,
  type DataTableColumn,
  type DataTableMember,
  type DataTableRowAction,
  type DataTableView,
} from "./data-table-data";

export * from "./data-table-data";

type Row = { id: string; name?: string } & Record<string, unknown>;
type Sort = { column: string; dir: "asc" | "desc" } | null;

const countActive = (f: FilterValue) => Object.values(f).reduce((n, v) => n + v.length, 0);
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";

/** Rows arrive 40 ms apart (capped at 8) when they mount: on load, a new page, a new view or filter. */
const rowArrival = "animate-in fade-in-0 slide-in-from-bottom-1 duration-300 fill-mode-backwards motion-reduce:animate-none";

export type DataTableProps<T extends Row> = {
  rows?: T[];
  columns?: DataTableColumn<T>[];
  title?: string;
  description?: string;
  /** Saved views, as underline tabs. Each carries its filters. */
  views?: DataTableView[];
  defaultView?: string;
  filterGroups?: FilterGroup[];
  /** Filters on mount (on top of the view) */
  defaultFilters?: FilterValue;
  /** Opens the filter menu on mount */
  defaultFilterMenuOpen?: boolean;
  /** Selected row ids on mount */
  defaultSelected?: string[];
  defaultSort?: Sort;
  pageSize?: number;
  bulkActions?: DataTableBulkAction[];
  rowActions?: DataTableRowAction[];
  copy?: typeof defaultDataTableCopy;
  onBulkAction?: (actionId: string, rows: T[]) => void;
  onRowAction?: (actionId: string, row: T) => void;
  onSaveView?: (filters: FilterValue) => void;
  onExport?: () => void;
  onPrimary?: () => void;
  className?: string;
};

/**
 * Page header, saved views, search and filters, a selectable table with row actions and pagination.
 * Client side over `rows`: search on every text column, filters match the column of the group id.
 */
export function DataTable<T extends Row = DataTableMember & Row>({
  rows = defaultDataTableRows as unknown as T[],
  columns = defaultDataTableColumns as unknown as DataTableColumn<T>[],
  title = defaultDataTableCopy.title,
  description = defaultDataTableCopy.description,
  views = defaultDataTableViews,
  defaultView,
  filterGroups = defaultDataTableFilters,
  defaultFilters = {},
  defaultFilterMenuOpen = false,
  defaultSelected = [],
  defaultSort = null,
  pageSize = 8,
  bulkActions = defaultBulkActions,
  rowActions = defaultRowActions,
  copy = defaultDataTableCopy,
  onBulkAction,
  onRowAction,
  onSaveView,
  onExport,
  onPrimary,
  className,
}: DataTableProps<T>) {
  const [view, setView] = useState(defaultView ?? views[0]?.id ?? "");
  const [filters, setFilters] = useState<FilterValue>(defaultFilters);
  const [menuOpen, setMenuOpen] = useState(defaultFilterMenuOpen);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>(defaultSelected);
  const [sort, setSort] = useState<Sort>(defaultSort ?? (countActive(defaultFilters) ? { column: columns[0]?.id ?? "name", dir: "asc" } : null));
  const [page, setPage] = useState(1);

  const viewFilters = useMemo(() => views.find((v) => v.id === view)?.filters ?? {}, [views, view]);
  const active = countActive(filters);
  const noun = (n: number) => (n === 1 ? copy.noun.one : copy.noun.other);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (row: T, f: FilterValue) => Object.entries(f).every(([k, vals]) => !vals.length || vals.includes(String(row[k])));
    const list = rows.filter((r) => match(r, viewFilters) && match(r, filters) && (!q || columns.some((c) => String(r[c.id] ?? "").toLowerCase().includes(q))));
    if (!sort) return list;
    const col = columns.find((c) => c.id === sort.column);
    const key = (r: T) => (col?.sortValue ? col.sortValue(r) : String(r[sort.column] ?? ""));
    return [...list].sort((a, b) => {
      const x = key(a);
      const y = key(b);
      const d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return sort.dir === "asc" ? d : -d;
    });
  }, [rows, columns, viewFilters, filters, query, sort]);

  const narrowed = active > 0 || query.trim() !== "" || countActive(viewFilters) > 0;
  const pageCount = Math.max(1, Math.ceil(shown.length / pageSize));
  const current = Math.min(page, pageCount);
  const pageRows = narrowed && active > 0 ? shown : shown.slice((current - 1) * pageSize, current * pageSize);
  const pageIds = pageRows.map((r) => r.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const someOnPage = pageIds.some((id) => selected.includes(id));
  const selectedRows = rows.filter((r) => selected.includes(r.id));

  const toggleSort = (id: string) => setSort((s) => (s?.column !== id ? { column: id, dir: "asc" } : s.dir === "asc" ? { column: id, dir: "desc" } : null));
  const headSort = (c: DataTableColumn<T>): TableSort => (!c.sortable ? "none" : sort?.column === c.id ? sort.dir : "sortable");
  const chips = filterGroups.flatMap((g) =>
    (filters[g.id] ?? []).map((v) => ({ group: g.id, value: v, label: `${g.label}: ${g.options.find((o) => o.value === v)?.label ?? v}` })),
  );
  const sortedBy = sort ? columns.find((c) => c.id === sort.column)?.label.toLowerCase() : null;

  const cell = (row: T, c: DataTableColumn<T>): ReactNode => {
    const value = String(row[c.id] ?? "");
    if (c.kind === "user")
      return (
        <TableCell key={c.id} content="user">
          <div>
            <Avatar name={value} size="md" />
            <span className="truncate">{value}</span>
          </div>
        </TableCell>
      );
    if (c.kind === "badge")
      return (
        <TableCell key={c.id} content="badge">
          <Badge tone={c.tone?.(row) ?? "neutral"}>{value}</Badge>
        </TableCell>
      );
    return (
      <TableCell key={c.id} content={c.kind === "text" ? "text" : "muted"}>
        {value}
      </TableCell>
    );
  };

  return (
    <div className={"text-body " + cn("flex h-full w-full flex-col gap-4 overflow-hidden bg-background text-ink", staggerChildren, className)}>
      <header className="flex shrink-0 items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="text-heading text-ink">{title}</h1>
          {description && <p className="text-body text-muted-foreground">{description}</p>}
        </div>
        <Button onClick={onExport}>{copy.exportLabel}</Button>
        <Button variant="primary" icon={<Plus />} onClick={onPrimary}>
          {copy.primaryLabel}
        </Button>
      </header>

      {views.length > 1 && (
        <SegmentedControl
          variant="underline"
          aria-label="Views"
          value={view}
          onValueChange={(v) => {
            setView(v);
            setPage(1);
          }}
          items={views.map((v) => ({ value: v.id, label: v.label }))}
          listClassName="gap-1 [&>button]:px-3 [&>button]:font-medium"
          className="shrink-0"
        />
      )}

      <div className="flex min-h-0 flex-col rounded-xl bg-tray p-1">
        {/* Toolbar: search and filters, or the bulk actions while rows are selected */}
        <div className="flex h-11 shrink-0 items-center gap-3 pr-3 pb-1">
          {selected.length > 0 ? (
            <>
              <div className="flex h-8 items-center gap-2 pl-3 animate-in fade-in-0 duration-200 motion-reduce:animate-none">
                <span key={selected.length} className="text-body font-medium text-ink tabular-nums animate-in fade-in-0 slide-in-from-bottom-1 duration-200 motion-reduce:animate-none">
                  {selected.length} selected
                </span>
              </div>
              <div className={cn("flex items-center gap-1.5 animate-in fade-in-0 slide-in-from-left-1 duration-200 motion-reduce:animate-none", EASE)}>
                {bulkActions.map((a) => (
                  <Button key={a.id} size="sm" variant={a.tone === "danger" ? "destructive" : "secondary"} onClick={() => onBulkAction?.(a.id, selectedRows)}>
                    {a.label}
                  </Button>
                ))}
              </div>
              <span className="flex-1" />
              <Button size="sm" variant="ghost" icon={<X />} className="text-muted-foreground" onClick={() => setSelected([])}>
                Clear
              </Button>
            </>
          ) : (
            <>
              <Input
                icon={<Search />}
                placeholder={copy.searchPlaceholder}
                aria-label={copy.searchPlaceholder}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                className="w-60"
              />
              <PopoverPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
                <PopoverPrimitive.Trigger asChild>
                  <Button icon={<Filter />} className="data-[state=open]:before:bg-subtle">
                    Filters
                    {active > 0 && <span className="text-small font-normal text-muted-foreground tabular-nums">{active}</span>}
                  </Button>
                </PopoverPrimitive.Trigger>
                {/* No portal: the menu stays inside the frame, so it scales and clips with a staged block */}
                <PopoverPrimitive.Content
                  align="start"
                  sideOffset={6}
                  onOpenAutoFocus={(e) => e.preventDefault()}
                  className={cn(
                    "z-50 w-[300px] rounded-xl shadow-popover outline-none duration-200 motion-reduce:animate-none",
                    "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1",
                    "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
                    EASE,
                  )}
                >
                  <FilterMenu
                    groups={filterGroups}
                    value={filters}
                    onValueChange={(v) => {
                      setFilters(v);
                      setPage(1);
                      if (countActive(v) && !sort) setSort({ column: columns[0]?.id ?? "name", dir: "asc" });
                    }}
                    className="max-w-none"
                  />
                </PopoverPrimitive.Content>
              </PopoverPrimitive.Root>
              {chips.length > 0 && (
                <ul aria-label="Active filters" className="flex min-w-0 items-center gap-1.5">
                  {chips.map((c) => (
                    <li
                      key={c.group + c.value}
                      className="flex h-6 shrink-0 items-center gap-1 rounded-md bg-surface pr-1 pl-2 text-small font-medium text-ink shadow-card animate-in fade-in-0 zoom-in-95 duration-200 motion-reduce:animate-none"
                    >
                      {c.label}
                      <button
                        type="button"
                        aria-label={`Remove ${c.label}`}
                        onClick={() => setFilters((f) => ({ ...f, [c.group]: (f[c.group] ?? []).filter((v) => v !== c.value) }))}
                        className="grid size-4 place-items-center rounded-sm text-muted-foreground outline-none transition-[color,scale] duration-150 hover:text-ink active:scale-[0.94] focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none"
                      >
                        <X className="size-3" />
                      </button>
                    </li>
                  ))}
                  <li>
                    <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => setFilters({})}>
                      {copy.clearLabel}
                    </Button>
                  </li>
                </ul>
              )}
              <span className="flex-1" />
              <span className="shrink-0 text-small text-muted-foreground tabular-nums animate-in fade-in-0 duration-200 motion-reduce:animate-none">
                {narrowed ? `${shown.length} of ${rows.length} ${noun(rows.length)}` : `${rows.length} ${noun(rows.length)}`}
              </span>
            </>
          )}
        </div>

        <Table containerClassName="flex min-h-0 flex-1 flex-col rounded-lg p-0 bg-transparent [&>div]:min-h-0 [&>div]:flex-1 [&>div]:overflow-y-auto" className="table-fixed">
          <TableHeader className="sticky top-0 z-10 bg-surface">
            <TableRow>
              <TableHead className="w-10 pr-0 pl-3">
                <Checkbox
                  aria-label="Select all on this page"
                  checked={allOnPage ? true : someOnPage ? "indeterminate" : false}
                  onCheckedChange={(v) => setSelected((s) => (v === true ? [...new Set([...s, ...pageIds])] : s.filter((id) => !pageIds.includes(id))))}
                />
              </TableHead>
              {columns.map((c) => (
                <TableHead key={c.id} sort={headSort(c)} onSort={() => toggleSort(c.id)} style={c.width ? { width: c.width } : undefined}>
                  {c.label}
                </TableHead>
              ))}
              <TableHead className="w-11">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 2} className="h-40 text-center text-body text-muted-foreground animate-in fade-in-0 duration-300 motion-reduce:animate-none">
                  No {copy.noun.other} match. Clear the search or a filter.
                </td>
              </tr>
            ) : (
              pageRows.map((row, i) => {
                const isSelected = selected.includes(row.id);
                return (
                  <TableRow key={row.id} selected={isSelected} className={rowArrival} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                    <TableCell content="checkbox">
                      <Checkbox
                        aria-label={`Select ${row.name ?? row.id}`}
                        checked={isSelected}
                        onCheckedChange={(v) => setSelected((s) => (v === true ? [...s, row.id] : s.filter((id) => id !== row.id)))}
                      />
                    </TableCell>
                    {columns.map((c) => cell(row, c))}
                    <TableCell content="actions">
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" iconOnly icon={<Ellipsis />} aria-label={`Actions for ${row.name ?? row.id}`} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {rowActions.map((a, i) => (
                            <span key={a.id} className="contents">
                              {a.tone === "danger" && i > 0 && <DropdownMenuSeparator />}
                              <DropdownMenuItem tone={a.tone === "danger" ? "danger" : "default"} onSelect={() => onRowAction?.(a.id, row)}>
                                {a.label}
                              </DropdownMenuItem>
                            </span>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <div className="flex h-9 shrink-0 items-center pt-1.5 pr-1.5 pb-0.5 pl-3">
          {active > 0 ? (
            <>
              <span className="flex-1 text-small text-muted-foreground">
                {shown.length} {noun(shown.length)} match {active} {active === 1 ? "filter" : "filters"}
                {sortedBy ? `, sorted by ${sortedBy}` : ""}
              </span>
              <Button size="sm" onClick={() => onSaveView?.(filters)}>
                {copy.saveViewLabel}
              </Button>
            </>
          ) : (
            <Pagination total={shown.length} pageSize={pageSize} pageSizes={[]} page={current} onPageChange={setPage} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * DataTableBlock
 * ----------------------------------------------------------------------------------------------*/

export type DataTableBlockView = "default" | "selection" | "filtered" | "filter-menu";

export type DataTableBlockProps = DataTableProps<DataTableMember & Row> & {
  /** The Figma variant: the table, two rows selected with bulk actions, filtered by Active admins, or the filter menu open */
  view?: DataTableBlockView;
};

/** The Data table block: Northwind members, 8 per page, with views, search, filters, selection and row actions. */
export function DataTableBlock({ view = "default", ...props }: DataTableBlockProps) {
  const filtered = view === "filtered" || view === "filter-menu";
  return (
    <DataTable
      key={view}
      defaultSelected={view === "selection" ? ["sara-kim", "leo-martin"] : undefined}
      defaultFilters={filtered ? { status: ["Active"], role: ["Admin"] } : undefined}
      defaultFilterMenuOpen={view === "filter-menu"}
      {...props}
    />
  );
}
