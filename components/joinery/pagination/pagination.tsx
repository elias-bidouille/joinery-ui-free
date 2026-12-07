"use client";

import { useId, useState, type ComponentProps } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type PaginationProps = Omit<ComponentProps<"nav">, "children"> & {
  /** Total number of rows */
  total: number;
  /** Current page, 1-based (controlled) */
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Rows per page (controlled) */
  pageSize?: number;
  defaultPageSize?: number;
  onPageSizeChange?: (size: number) => void;
  /** Choices of the rows per page select. Pass [] to hide it. */
  pageSizes?: number[];
  /** Shows "1-20 of 1,284" and the rows per page select on the left */
  showInfo?: boolean;
};

const fmt = (n: number) => n.toLocaleString("en-US");

/** Page numbers with "gap" markers: 1 2 3 … 65, 1 … 31 32 33 … 65, 1 … 63 64 65. */
export function pageRange(page: number, count: number): (number | "gap")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  if (page <= 3) return [...Array.from({ length: Math.max(3, page + 1) }, (_, i) => i + 1), "gap", count];
  if (page >= count - 2) return [1, "gap", ...Array.from({ length: Math.max(3, count - page + 2) }, (_, i) => count - Math.max(3, count - page + 2) + i + 1)];
  return [1, "gap", page - 1, page, page + 1, "gap", count];
}

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// Motion: the current page is one soft pill that glides to the page you pick, while the numbers
// around it slide into their new places as the window of pages moves and ellipses fade in or out.
// The "1-20" range rolls up when you go forward and down when you go back. Reduced motion: fades only.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 520, damping: 40, mass: 0.6 };
const ROLL: Transition = { type: "spring", stiffness: 520, damping: 38 };
const roll: Variants = {
  enter: (dir: number) => ({ opacity: 0, y: dir * 8, filter: "blur(2px)" }),
  rest: { opacity: 1, y: 0, filter: "blur(0px)", transition: ROLL },
  exit: (dir: number) => ({ opacity: 0, y: dir * -8, filter: "blur(2px)", transition: { duration: 0.14, ease: "easeOut" } }),
};

const item =
  `inline-flex h-7 min-w-7 items-center justify-center rounded-md px-[7px] outline-none transition-[color,background-color,scale] duration-150 ${EASE} active:scale-[0.94] focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none ` +
  "[&_svg]:transition-[color,translate] [&_svg]:duration-200 motion-reduce:[&_svg]:transition-none";

export function Pagination({
  total,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  pageSize: sizeProp,
  defaultPageSize = 20,
  onPageSizeChange,
  pageSizes = [10, 20, 50, 100],
  showInfo = true,
  className,
  ...props
}: PaginationProps) {
  const [pageState, setPageState] = useState(defaultPage);
  const [sizeState, setSizeState] = useState(defaultPageSize);
  const pageSize = sizeProp ?? sizeState;
  const count = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(pageProp ?? pageState, 1), count);

  const go = (p: number) => {
    const next = Math.min(Math.max(p, 1), count);
    setPageState(next);
    onPageChange?.(next);
  };
  const resize = (s: number) => {
    setSizeState(s);
    onPageSizeChange?.(s);
    go(1);
  };

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  // Which way the range rolls: forward rolls up, back rolls down
  const [shownFrom, setShownFrom] = useState(from);
  const [dir, setDir] = useState(1);
  if (shownFrom !== from) {
    setDir(from > shownFrom ? 1 : -1);
    setShownFrom(from);
  }
  const glideId = useId();
  // Gaps are keyed by their side of the current page, so one never slides across the numbers
  const range = pageRange(page, count).map((p, i, all) => ({ key: p === "gap" ? (i < all.indexOf(page) ? "gap-before" : "gap-after") : `page-${p}`, p }));

  return (
    <MotionConfig reducedMotion="user">
      <nav aria-label="Pagination" className={cn("flex w-full items-center justify-between gap-4", className)} {...props}>
        {showInfo ? (
          <div className="flex items-center gap-4">
            <span className="text-body flex text-muted-foreground tabular-nums">
              <span className="relative flex overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout" custom={dir}>
                  <motion.span key={`${from}-${to}`} custom={dir} variants={roll} initial="enter" animate="rest" exit="exit" className="block whitespace-nowrap">
                    {fmt(from)}-{fmt(to)}
                  </motion.span>
                </AnimatePresence>
              </span>
              &nbsp;of {fmt(total)}
            </span>
            {pageSizes.length > 0 && (
              <label className="flex items-center gap-2 text-body text-muted-foreground">
                Rows per page
                <span className="relative inline-flex">
                  <select
                    value={pageSize}
                    onChange={(e) => resize(Number(e.target.value))}
                    className="h-7 cursor-pointer appearance-none rounded-md bg-surface pr-[26px] pl-2.5 text-body font-medium text-ink shadow-card outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {pageSizes.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-2 size-3 -translate-y-1/2 text-muted-foreground" />
                </span>
              </label>
            )}
          </div>
        ) : (
          <span />
        )}

        <ul className="flex items-center gap-0.5">
          <li>
            <button
              type="button"
              aria-label="Previous page"
              disabled={page === 1}
              onClick={() => go(page - 1)}
              className={"text-body " + cn(item, "px-0 text-ink hover:bg-subtle disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-3.5 [&_svg]:text-muted-foreground hover:[&_svg]:-translate-x-0.5 hover:[&_svg]:text-ink")}
            >
              <ChevronLeft />
            </button>
          </li>
          <LayoutGroup id={glideId}>
            <AnimatePresence initial={false} mode="popLayout">
              {range.map(({ key, p }) =>
                p === "gap" ? (
                  <motion.li
                    key={key}
                    layout="position"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                    transition={SETTLE}
                    aria-hidden
                    className="inline-flex h-7 w-5 items-center justify-center text-body text-placeholder"
                  >
                    …
                  </motion.li>
                ) : (
                  <motion.li
                    key={key}
                    layout="position"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.1 } }}
                    transition={SETTLE}
                  >
                    <button
                      type="button"
                      aria-label={`Page ${p}`}
                      aria-current={p === page ? "page" : undefined}
                      onClick={() => go(p)}
                      className={
                        "text-body " +
                        cn(item, "relative isolate tabular-nums", p === page ? "font-medium text-ink" : "text-muted-foreground hover:bg-subtle hover:text-ink")
                      }
                    >
                      {p === page && <motion.span layoutId="current" transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-md bg-subtle" />}
                      {p}
                    </button>
                  </motion.li>
                ),
              )}
            </AnimatePresence>
          </LayoutGroup>
          <li>
            <button
              type="button"
              aria-label="Next page"
              disabled={page === count}
              onClick={() => go(page + 1)}
              className={"text-body " + cn(item, "px-0 hover:bg-subtle disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-3.5 [&_svg]:text-muted-foreground hover:[&_svg]:translate-x-0.5 hover:[&_svg]:text-ink")}
            >
              <ChevronRight />
            </button>
          </li>
        </ul>
      </nav>
    </MotionConfig>
  );
}
