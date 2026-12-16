"use client";

import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { MotionConfig, motion, type Transition } from "motion/react";
import { ArrowUp, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Motion: body rows arrive staggered (CSS, first eight rows 40 ms apart). When rows change order
// (a sort, a new row on top, a row removed) every row glides to its new place on a spring
// instead of jumping, so the eye can follow a record. The sort arrow turns over between
// ascending and descending rather than swapping glyphs. Reduced motion keeps rows in place.
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };
const FLIP: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };

/** True inside TableBody: only body rows glide when they reorder. */
const BodyContext = createContext(false);

export type TableProps = ComponentProps<"table"> & {
  /** Row on the tray under the card, usually a Pagination */
  footer?: ReactNode;
  /** Class of the outer tray */
  containerClassName?: string;
};

/** Rows of records on one white card inside a grey tray. The footer sits on the tray. */
export function Table({ footer, className, containerClassName, ...props }: TableProps) {
  return (
    <div data-slot="table" className={cn("w-full rounded-xl bg-tray p-1", containerClassName)}>
      <div className="overflow-x-auto rounded-lg bg-surface shadow-card">
        <table className={cn("w-full border-collapse text-left", className)} {...props} />
      </div>
      {footer ? <div className="flex items-center pt-1.5 pr-1.5 pb-0.5 pl-3">{footer}</div> : null}
    </div>
  );
}

/** The head row group. Put one TableRow of TableHead cells inside. */
export function TableHeader({ className, ...props }: ComponentProps<"thead">) {
  return <thead className={cn("[&_tr]:h-9", className)} {...props} />;
}

/** Body rows arrive staggered (first eight rows, 40 ms apart), then rest. */
const rowArrival =
  "[&>tr]:animate-in [&>tr]:fade-in-0 [&>tr]:slide-in-from-bottom-1 [&>tr]:fill-mode-backwards [&>tr]:duration-300 motion-reduce:[&>tr]:animate-none " +
  "[&>tr:nth-child(2)]:[animation-delay:40ms] [&>tr:nth-child(3)]:[animation-delay:80ms] [&>tr:nth-child(4)]:[animation-delay:120ms] " +
  "[&>tr:nth-child(5)]:[animation-delay:160ms] [&>tr:nth-child(6)]:[animation-delay:200ms] [&>tr:nth-child(7)]:[animation-delay:240ms] " +
  "[&>tr:nth-child(n+8)]:[animation-delay:280ms]";

export function TableBody({ className, ...props }: ComponentProps<"tbody">) {
  return (
    <MotionConfig reducedMotion="user">
      <BodyContext.Provider value={true}>
        <tbody className={cn("[&_tr:hover]:bg-subtle [&_tr:last-child]:border-b-0", rowArrival, className)} {...props} />
      </BodyContext.Provider>
    </MotionConfig>
  );
}

export type TableRowProps = ComponentProps<"tr"> & {
  /** Selected look (soft fill). Sets aria-selected. */
  selected?: boolean;
};

/** 44 px row with a hairline under it (36 px in TableHeader). Body rows get the soft fill on hover and when selected. */
export function TableRow({ selected, className, ...props }: TableRowProps) {
  const inBody = useContext(BodyContext);
  const shared = {
    "data-state": selected ? "selected" : undefined,
    "aria-selected": selected || undefined,
    className: cn("h-11 border-b border-border transition-colors duration-150 ease-out data-[state=selected]:bg-subtle", className),
  };
  if (!inBody) return <tr {...shared} {...props} />;
  // position only: a row that changes height (wrapping, a taller cell) resizes at once
  return <motion.tr layout="position" transition={SETTLE} {...shared} {...(props as ComponentProps<typeof motion.tr>)} />;
}

export type TableSort = "none" | "sortable" | "asc" | "desc";

export type TableHeadProps = Omit<ComponentProps<"th">, "align"> & {
  /** Text alignment, right for numbers */
  align?: "left" | "right";
  /** Sort state. "sortable" shows the neutral arrows, asc and desc the active one. */
  sort?: TableSort;
  /** Called when a sortable head is clicked */
  onSort?: () => void;
};


/** Head cell: small medium label in grey. */
export function TableHead({ align = "left", sort = "none", onSort, className, children, ...props }: TableHeadProps) {
  const ariaSort = sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined;
  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={"text-small font-medium " + cn("h-9 px-3 align-middle text-muted-foreground", align === "right" && "text-right", className)}
      {...props}
    >
      {sort === "none" ? (
        children
      ) : (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            "group/sort inline-flex items-center gap-1 rounded-sm outline-none transition-[color,scale] duration-150 hover:text-ink focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] motion-reduce:transition-none",
            sort !== "sortable" && "text-ink",
            align === "right" && "flex-row-reverse",
          )}
        >
          {children}
          {sort === "sortable" ? (
            <span key="sortable" className="inline-flex animate-in opacity-60 fade-in-0 transition-opacity duration-200 group-hover/sort:opacity-100 motion-reduce:animate-none">
              <ChevronsUpDown className="size-3.5" />
            </span>
          ) : (
            // one arrow that turns over: up for ascending, down for descending
            <span key="sorted" className="inline-flex animate-in fade-in-0 slide-in-from-bottom-1 duration-200 motion-reduce:animate-none">
              <MotionConfig reducedMotion="user">
                <motion.span className="inline-flex" initial={false} animate={{ rotate: sort === "desc" ? 180 : 0 }} transition={FLIP}>
                  <ArrowUp className="size-3.5" />
                </motion.span>
              </MotionConfig>
            </span>
          )}
        </button>
      )}
    </th>
  );
}

export type TableCellContent = "text" | "muted" | "user" | "badge" | "checkbox" | "actions";

export type TableCellProps = Omit<ComponentProps<"td">, "align"> & {
  /** Matches the Figma Table cell kinds: sets padding, width and text colour */
  content?: TableCellContent;
  /** Text alignment, right for numbers */
  align?: "left" | "right";
};

const contentClass: Record<TableCellContent, string> = {
  text: "px-3 font-medium text-ink",
  muted: "px-3 text-muted-foreground",
  user: "px-3 font-medium text-ink [&>div]:flex [&>div]:items-center [&>div]:gap-2",
  badge: "px-3",
  checkbox: "w-10 pr-0 pl-3 [&_button]:align-middle",
  actions: "w-11 px-2 text-right",
};

/** Body cell. Right-aligned cells (numbers, dates) use tabular figures so digits line up down the column. */
export function TableCell({ content = "text", align = "left", className, ...props }: TableCellProps) {
  return <td className={"text-body " + cn("align-middle whitespace-nowrap", contentClass[content], align === "right" && "text-right tabular-nums", className)} {...props} />;
}
