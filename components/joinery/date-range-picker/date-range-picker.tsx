"use client";

import { useId, useState } from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";
import { controlClassName } from "@/components/joinery/input/input";
import { SegmentedControl } from "@/components/joinery/segmented-control/segmented-control";
import {
  CalendarMonth,
  CalendarNavButton,
  addDays,
  addMonths,
  daysBetween,
  formatMonth,
  isSameDay,
  isSameMonth,
  startOfDay,
} from "@/components/joinery/date-picker/calendar";

// Motion: the panel springs out of the trigger with a blur that clears. The preset highlight glides
// to the preset you pick (or to Custom), the months slide the way you go, the range band sweeps day
// by day to its new end, and the range line on the tray rolls to the new dates. Closing is a quick
// CSS fade so Radix can unmount. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 500, damping: 34, mass: 0.7 };
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const ROLL: Transition = { type: "spring", stiffness: 520, damping: 38 };
const SLIDE: Transition = { type: "spring", stiffness: 420, damping: 38, mass: 0.8 };
const EXIT = "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.98] data-[state=closed]:duration-100";

const roll: Variants = {
  enter: { opacity: 0, y: 6, filter: "blur(2px)" },
  rest: { opacity: 1, y: 0, filter: "blur(0px)", transition: ROLL },
  exit: { opacity: 0, y: -6, filter: "blur(2px)", transition: { duration: 0.14, ease: "easeOut" } },
};
const slide: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 20, filter: "blur(3px)" }),
  rest: { opacity: 1, x: 0, filter: "blur(0px)", transition: SLIDE },
  exit: (dir: number) => ({ opacity: 0, x: dir * -20, filter: "blur(3px)", transition: { duration: 0.16, ease: "easeOut" } }),
};

/** A month name that slides the way the months moved */
function MonthName({ month, dir }: { month: Date; dir: number }) {
  return (
    <p className="text-body relative flex flex-1 justify-center overflow-x-clip font-medium text-ink">
      <AnimatePresence initial={false} mode="popLayout" custom={dir}>
        <motion.span key={formatMonth(month)} custom={dir} variants={slide} initial="enter" animate="rest" exit="exit" className="inline-block whitespace-nowrap">
          {formatMonth(month)}
        </motion.span>
      </AnimatePresence>
    </p>
  );
}

export type DateRange = { from: Date; to: Date };
export type CompareMode = "off" | "previous-period" | "previous-year";

export type DateRangePreset = {
  label: string;
  /** The range for a given today */
  range: (today: Date) => DateRange;
};

export type DateRangeValue = { range: DateRange; compare: CompareMode };

const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const year = (d: Date) => d.getFullYear();

/** "Oct 15 to Nov 13, 2026", with both years when they differ. */
export function formatRange({ from, to }: DateRange, withYear = true) {
  if (!withYear) return `${short.format(from)} to ${short.format(to)}`;
  if (year(from) === year(to)) return `${short.format(from)} to ${short.format(to)}, ${year(to)}`;
  return `${short.format(from)}, ${year(from)} to ${short.format(to)}, ${year(to)}`;
}

/** The range compared against: the same number of days just before, or the same days a year earlier. */
export function compareRange(range: DateRange, mode: CompareMode): DateRange | null {
  if (mode === "off") return null;
  if (mode === "previous-year") {
    const back = (d: Date) => new Date(d.getFullYear() - 1, d.getMonth(), d.getDate());
    return { from: back(range.from), to: back(range.to) };
  }
  const length = daysBetween(range.from, range.to);
  return { from: addDays(range.from, -length), to: addDays(range.from, -1) };
}

export const defaultPresets: DateRangePreset[] = [
  { label: "Today", range: (t) => ({ from: t, to: t }) },
  { label: "Yesterday", range: (t) => ({ from: addDays(t, -1), to: addDays(t, -1) }) },
  { label: "Last 7 days", range: (t) => ({ from: addDays(t, -6), to: t }) },
  { label: "Last 30 days", range: (t) => ({ from: addDays(t, -29), to: t }) },
  { label: "Last 90 days", range: (t) => ({ from: addDays(t, -89), to: t }) },
  { label: "This month", range: (t) => ({ from: new Date(t.getFullYear(), t.getMonth(), 1), to: t }) },
  { label: "Last month", range: (t) => ({ from: new Date(t.getFullYear(), t.getMonth() - 1, 1), to: new Date(t.getFullYear(), t.getMonth(), 0) }) },
  { label: "This quarter", range: (t) => ({ from: new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 1), to: t }) },
  { label: "Year to date", range: (t) => ({ from: new Date(t.getFullYear(), 0, 1), to: t }) },
];

const compareItems = [
  { value: "off", label: "Off" },
  { value: "previous-period", label: "Previous period" },
  { value: "previous-year", label: "Previous year" },
];

export type DateRangePanelProps = {
  /** Range and compare mode the panel starts from */
  initial: DateRangeValue;
  today: Date;
  presets?: DateRangePreset[];
  /** Called by Apply */
  onApply?: (value: DateRangeValue) => void;
  /** Called by Cancel */
  onCancel?: () => void;
  className?: string;
};

/** The open panel: presets, two months, the picked range with its length, compare switch, Cancel and Apply. */
export function DateRangePanel({ initial, today, presets = defaultPresets, onApply, onCancel, className }: DateRangePanelProps) {
  const [from, setFrom] = useState<Date | null>(initial.range.from);
  const [to, setTo] = useState<Date | null>(initial.range.to);
  const [hover, setHover] = useState<Date | null>(null);
  const [compare, setCompare] = useState<CompareMode>(initial.compare);
  // the right month shows the end of the range, the left one the month before
  const [right, setRight] = useState<Date>(() => new Date(initial.range.to.getFullYear(), initial.range.to.getMonth(), 1));
  const left = addMonths(right, -1);
  const rightKey = right.getFullYear() * 12 + right.getMonth();
  const [shownKey, setShownKey] = useState(rightKey);
  const [dir, setDir] = useState(1);
  if (shownKey !== rightKey) {
    setDir(rightKey > shownKey ? 1 : -1);
    setShownKey(rightKey);
  }
  const glideId = useId();

  const picking = !!from && !to;
  const previewTo = picking && hover ? hover : to;
  const complete = from && to ? { from, to } : null;
  const active = complete ? presets.find((p) => {
    const r = p.range(today);
    return isSameDay(r.from, complete.from) && isSameDay(r.to, complete.to);
  }) : undefined;

  function pick(d: Date) {
    if (!from || to) {
      setFrom(d);
      setTo(null);
    } else if (d < from) {
      setTo(from);
      setFrom(d);
    } else {
      setTo(d);
    }
  }

  function applyPreset(p: DateRangePreset) {
    const r = p.range(today);
    setFrom(r.from);
    setTo(r.to);
    if (!isSameMonth(r.to, right) && !isSameMonth(r.to, left)) setRight(new Date(r.to.getFullYear(), r.to.getMonth(), 1));
    else if (isSameMonth(r.to, left) && !isSameMonth(r.from, left)) setRight(new Date(r.to.getFullYear(), r.to.getMonth(), 1));
  }

  const month = (m: Date, nav: "previous" | "next") => (
    <div className="flex w-56 flex-col gap-0.5">
      <div className="flex h-7 items-center">
        {nav === "previous" ? <CalendarNavButton direction="previous" onClick={() => setRight(addMonths(right, -1))} /> : <span className="size-7" />}
        <MonthName month={m} dir={dir} />
        {nav === "next" ? <CalendarNavButton direction="next" onClick={() => setRight(addMonths(right, 1))} /> : <span className="size-7" />}
      </div>
      <CalendarMonth
        month={m}
        today={today}
        range={{ from, to: previewTo }}
        outsideDays="inert"
        weekdayStyle="text"
        onSelect={pick}
        onHoverDate={picking ? setHover : undefined}
      />
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div data-slot="date-range-panel" className={cn("flex w-161 max-w-full flex-col rounded-xl bg-tray p-1 shadow-popover", className)}>
        <div className="flex overflow-x-auto rounded-lg bg-surface shadow-card">
          <div className="flex w-34 shrink-0 flex-col gap-px border-r border-border p-1.5">
            <LayoutGroup id={glideId}>
              {presets.map((p) => {
                const on = p === active;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p)}
                    aria-pressed={on}
                    className={
                      "text-body " +
                      cn(
                        "relative isolate flex h-7 shrink-0 items-center rounded-sm px-2.5 text-left text-ink outline-none transition-[background-color,scale] duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] motion-reduce:transition-none",
                        on && "font-medium hover:bg-transparent",
                      )
                    }
                  >
                    {on && <motion.span layoutId="preset" transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-sm bg-subtle" />}
                    {p.label}
                  </button>
                );
              })}
              <span
                className={
                  "text-body " + cn("relative isolate flex h-7 items-center rounded-sm px-2.5 text-muted-foreground", complete && !active && "font-medium text-ink")
                }
              >
                {complete && !active && <motion.span layoutId="preset" transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-sm bg-subtle" />}
                Custom
              </span>
            </LayoutGroup>
          </div>
          <div className="flex shrink-0 gap-6 px-3.5 py-6">
            {month(left, "previous")}
            {month(right, "next")}
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3 pt-2.5 pr-1 pb-1 pl-3">
          <div className="flex flex-col gap-1.5">
            <div className="relative flex h-5 items-center overflow-hidden">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={complete ? formatRange(complete) : "picking"}
                  variants={roll}
                  initial="enter"
                  animate="rest"
                  exit="exit"
                  className="flex items-center gap-1.5 whitespace-nowrap"
                >
                  {complete ? (
                    <>
                      <span className="text-body font-medium text-ink">{formatRange(complete)}</span>
                      <span className="text-small text-muted-foreground">{daysBetween(complete.from, complete.to)} days</span>
                    </>
                  ) : (
                    <span className="text-body text-muted-foreground">Pick the last day</span>
                  )}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-small text-muted-foreground">Compare</span>
              <SegmentedControl aria-label="Compare" items={compareItems} value={compare} onValueChange={(v) => setCompare(v as CompareMode)} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" className="text-muted-foreground" onClick={onCancel}>
              Cancel
            </Button>
            <Button variant="primary" disabled={!complete} onClick={() => complete && onApply?.({ range: complete, compare })}>
              Apply
            </Button>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

export type DateRangePickerProps = {
  /** Range and compare mode (controlled) */
  value?: DateRangeValue;
  /** Range and compare mode at first render. Defaults to the last 30 days against the previous period. */
  defaultValue?: DateRangeValue;
  /** Called by Apply */
  onValueChange?: (value: DateRangeValue) => void;
  /** Today, the anchor of every preset. Defaults to the real today. */
  today?: Date;
  /** Shortcuts in the left column */
  presets?: DateRangePreset[];
  /** Opens the panel at first render */
  defaultOpen?: boolean;
  disabled?: boolean;
  "aria-label"?: string;
  className?: string;
};

/** A range of days with its comparison: the trigger shows both, the panel has presets, two months and a compare switch. */
export function DateRangePicker({
  value,
  defaultValue,
  onValueChange,
  today: todayProp,
  presets = defaultPresets,
  defaultOpen = false,
  disabled,
  "aria-label": ariaLabel = "Date range",
  className,
}: DateRangePickerProps) {
  const today = startOfDay(todayProp ?? new Date());
  const [own, setOwn] = useState<DateRangeValue>(() => defaultValue ?? { range: { from: addDays(today, -29), to: today }, compare: "previous-period" });
  const [open, setOpen] = useState(defaultOpen);
  const current = value ?? own;
  const against = compareRange(current.range, current.compare);
  // the compared range names its year only when it is not the year of the range
  const againstLabel = against ? formatRange(against, against.to.getFullYear() !== current.range.to.getFullYear()) : null;

  return (
    <MotionConfig reducedMotion="user">
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger
          disabled={disabled}
          aria-label={`${ariaLabel}: ${formatRange(current.range)}${againstLabel ? `, compared with ${againstLabel}` : ""}`}
          data-disabled={!!disabled}
          className={
            "text-body " +
            cn(
              controlClassName,
              "group/trigger inline-flex h-8 max-w-full items-center gap-2 pr-2 pl-2.5 outline-none disabled:cursor-not-allowed disabled:opacity-50",
              "data-[state=open]:outline-2 data-[state=open]:outline-focus",
              className,
            )
          }
        >
          <CalendarDays aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="relative flex min-w-0 overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={`${formatRange(current.range)}-${againstLabel}`}
                variants={roll}
                initial="enter"
                animate="rest"
                exit="exit"
                className="flex min-w-0 items-center gap-2"
              >
                <span className="truncate font-medium">{formatRange(current.range)}</span>
                {againstLabel ? <span className="text-small truncate text-muted-foreground">vs. {againstLabel}</span> : null}
              </motion.span>
            </AnimatePresence>
          </span>
          <ChevronDown aria-hidden className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[state=open]/trigger:rotate-180 motion-reduce:transition-none" />
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content align="start" sideOffset={8} collisionPadding={16} asChild>
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -6, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              transition={POP}
              className={cn("z-50 max-w-[calc(100vw-2rem)] origin-(--radix-popover-content-transform-origin) outline-none will-change-transform", EXIT)}
            >
              <DateRangePanel
                initial={current}
                today={today}
                presets={presets}
                onCancel={() => setOpen(false)}
                onApply={(v) => {
                  setOwn(v);
                  onValueChange?.(v);
                  setOpen(false);
                }}
              />
            </motion.div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </MotionConfig>
  );
}
