"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";
import { Checkbox } from "@/components/joinery/checkbox/checkbox";
import { Kbd } from "@/components/joinery/kbd/kbd";

// Motion: chips pop in with a blur that clears and shrink away when removed, the others sliding over
// to close the gap; the chip row grows and shrinks on a spring, pushing the groups below. A group
// opens with a height spring while its options cascade in, the chevron turns on a spring, and the
// "N filters" count rolls. Checkboxes draw their own check. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 560, damping: 32, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };
const TURN: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };
const ROLL: Transition = { type: "spring", stiffness: 520, damping: 38 };

const panel: Variants = {
  closed: { height: 0, opacity: 0, transition: { ...SETTLE, opacity: { duration: 0.12 } } },
  open: { height: "auto", opacity: 1, transition: { ...SETTLE, staggerChildren: 0.03, delayChildren: 0.02 } },
};
const option: Variants = {
  closed: { opacity: 0, y: -4 },
  open: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 36 } },
};

/** Height of an element's content, kept up to date, so the chip row can spring to it */
function useContentHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setHeight(el.offsetHeight);
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, height };
}

export type FilterOption = {
  value: string;
  label: string;
  /** How many records match this option, shown at the end of the row */
  count?: number;
};

export type FilterGroup = {
  id: string;
  label: string;
  options: FilterOption[];
  /** Chips read "Role: Admin" instead of "Admin" */
  prefixChip?: boolean;
};

/** Selected option values per group id */
export type FilterValue = Record<string, string[]>;

export type FilterMenuProps = {
  title?: string;
  groups?: FilterGroup[];
  /** Selection on mount (uncontrolled) */
  defaultValue?: FilterValue;
  /** Controlled selection */
  value?: FilterValue;
  onValueChange?: (value: FilterValue) => void;
  /** Groups open on mount. Defaults to the first group. */
  defaultOpenGroups?: string[];
  clearLabel?: string;
  /** Keyboard hints under the card */
  showHints?: boolean;
  className?: string;
};

export const defaultFilterGroups: FilterGroup[] = [
  {
    id: "status",
    label: "Status",
    options: [
      { value: "active", label: "Active", count: 52 },
      { value: "invited", label: "Invited", count: 9 },
      { value: "suspended", label: "Suspended", count: 3 },
    ],
  },
  {
    id: "role",
    label: "Role",
    prefixChip: true,
    options: [
      { value: "owner", label: "Owner", count: 1 },
      { value: "admin", label: "Admin", count: 6 },
      { value: "member", label: "Member", count: 57 },
    ],
  },
  {
    id: "last-active",
    label: "Last active",
    prefixChip: true,
    options: [
      { value: "today", label: "Today", count: 28 },
      { value: "7d", label: "Last 7 days", count: 15 },
      { value: "30d", label: "Last 30 days", count: 7 },
      { value: "older", label: "Over 30 days", count: 5 },
    ],
  },
];

export const defaultFilterValue: FilterValue = { status: ["active"], role: ["admin"] };

export function FilterMenu({
  title = "Filters",
  groups = defaultFilterGroups,
  defaultValue = defaultFilterValue,
  value: valueProp,
  onValueChange,
  defaultOpenGroups,
  clearLabel = "Clear all",
  showHints = true,
  className,
}: FilterMenuProps) {
  // Ids per menu: two filter menus on one page must not share their checkbox and panel ids
  const uid = useId();
  const [inner, setInner] = useState<FilterValue>(defaultValue);
  const value = valueProp ?? inner;
  const [openGroups, setOpenGroups] = useState<string[]>(defaultOpenGroups ?? (groups[0] ? [groups[0].id] : []));

  const set = (next: FilterValue) => {
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  };
  const toggle = (groupId: string, option: string, on: boolean) => {
    const cur = value[groupId] ?? [];
    set({ ...value, [groupId]: on ? [...cur, option] : cur.filter((v) => v !== option) });
  };

  const chips = groups.flatMap((g) =>
    (value[g.id] ?? []).flatMap((v) => {
      const o = g.options.find((x) => x.value === v);
      return o ? [{ group: g.id, value: v, label: g.prefixChip ? `${g.label}: ${o.label}` : o.label }] : [];
    }),
  );

  // Up and Down move between visible rows; Enter ticks an option
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // rows inside a collapsed group are inert and skipped
    const rows = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-filter-row]")).filter((r) => !r.closest("[inert]"));
    const i = rows.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = i === -1 ? 0 : (i + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
      rows[n]?.focus();
    } else if (e.key === "Enter" && i !== -1 && rows[i].dataset.filterRow === "option") {
      e.preventDefault();
      rows[i].click();
    }
  };

  const { ref: chipRowRef, height: chipRowHeight } = useContentHeight();

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex w-full max-w-[320px] flex-col rounded-xl bg-tray p-1", className)}>
        <div className="flex h-[34px] items-center justify-between pt-1 pr-1 pb-1.5 pl-3">
          <p className="text-body font-medium text-ink">{title}</p>
          <Button variant="ghost" size="sm" className="text-muted-foreground" disabled={chips.length === 0} onClick={() => set({})}>
            {clearLabel}
          </Button>
        </div>
        <div onKeyDown={onKeyDown} className="flex flex-col gap-0.5 rounded-lg bg-surface p-1.5 shadow-card">
          <motion.div
            initial={false}
            animate={chipRowHeight === null ? undefined : { height: chips.length > 0 ? chipRowHeight : 0, opacity: chips.length > 0 ? 1 : 0 }}
            transition={SETTLE}
            className="shrink-0 overflow-hidden"
          >
            <div ref={chipRowRef}>
              <ul aria-label="Active filters" inert={chips.length === 0} className="flex flex-wrap gap-1.5 px-1 pt-1 pb-1.5">
                <AnimatePresence initial={false} mode="popLayout">
                  {chips.map((c) => (
                    <motion.li
                      key={c.group + c.value}
                      layout
                      initial={{ opacity: 0, scale: 0.8, filter: "blur(3px)" }}
                      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0, scale: 0.8, filter: "blur(2px)", transition: { duration: 0.12, ease: "easeOut" } }}
                      transition={POP}
                      className="flex h-6 items-center gap-1 rounded-sm bg-subtle pr-1 pl-2 text-body text-ink"
                    >
                      {c.label}
                      <button
                        type="button"
                        aria-label={`Remove ${c.label}`}
                        onClick={() => toggle(c.group, c.value, false)}
                        className="grid size-4 place-items-center rounded-sm text-muted-foreground outline-none transition-[color,scale] duration-150 hover:text-ink focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.85] motion-reduce:transition-none"
                      >
                        <X className="size-3" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>
          </motion.div>
          {groups.map((g) => {
            const open = openGroups.includes(g.id);
            const count = (value[g.id] ?? []).length;
            const panelId = `${uid}-group-${g.id}`;
            return (
              <div key={g.id} className="flex flex-col">
                <button
                  type="button"
                  data-filter-row="group"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenGroups((os) => (open ? os.filter((x) => x !== g.id) : [...os, g.id]))}
                  className="flex h-8 items-center gap-1.5 rounded-md pr-1.5 pl-1 text-left outline-none transition-[background-color,scale] duration-150 hover:bg-subtle focus-visible:bg-subtle focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.99] motion-reduce:transition-none"
                >
                  <motion.span aria-hidden initial={false} animate={{ rotate: open ? 90 : 0 }} transition={TURN} className="flex">
                    <ChevronRight className="size-3.5 text-muted-foreground" />
                  </motion.span>
                  <span className="text-body font-medium text-ink">{g.label}</span>
                  <span className="flex-1 text-small text-muted-foreground">{g.options.length}</span>
                  <span className="relative flex overflow-hidden">
                    <AnimatePresence initial={false} mode="popLayout">
                      {count > 0 && (
                        <motion.span
                          key={count}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8, transition: { duration: 0.12, ease: "easeOut" } }}
                          transition={ROLL}
                          className="text-small whitespace-nowrap text-muted-foreground"
                        >
                          {count} {count === 1 ? "filter" : "filters"}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </button>
                <motion.div initial={false} animate={open ? "open" : "closed"} variants={panel} className="overflow-hidden">
                  <div id={panelId} role="group" aria-label={g.label} inert={!open} className="flex flex-col">
                    {g.options.map((o) => {
                      const checked = (value[g.id] ?? []).includes(o.value);
                      const id = `${uid}-${g.id}-${o.value}`;
                      return (
                        <motion.div
                          key={o.value}
                          variants={option}
                          className="flex h-[30px] items-center gap-2.5 rounded-md pr-1.5 pl-6 transition-colors hover:bg-subtle has-focus-visible:bg-subtle"
                        >
                          <Checkbox id={id} data-filter-row="option" checked={checked} onCheckedChange={(v) => toggle(g.id, o.value, v === true)} />
                          <label htmlFor={id} className="flex flex-1 cursor-pointer items-center justify-between gap-2 text-body text-ink">
                            {o.label}
                            {o.count !== undefined && (
                              // the count of matching members, ink once the option is on
                              <span className={cn("text-small tabular-nums transition-colors duration-150", checked ? "text-ink" : "text-muted-foreground")}>
                                {o.count}
                              </span>
                            )}
                          </label>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
        {showHints && (
          <div className="flex h-7 items-center justify-between px-2 pt-2 pb-1 text-small text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Kbd>↑↓</Kbd>
              To navigate
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>↵</Kbd>
              To select
            </span>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
