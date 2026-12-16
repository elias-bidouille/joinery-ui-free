"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, useSyncExternalStore } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
/** Reduced motion, hydration safe: false on the server and while hydrating, then the real value. */
function useReducedMotionSafe() {
  return useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => false);
}


// Motion: changing month slides the grid (and the title) out one side and in from the other, with
// a soft blur, in the direction you went. The picked day is one ink pill that glides to the day you
// click. In a range, the ends pop in and the soft band sweeps day by day from where it already was
// (or from the first day) to the new end. Reduced motion keeps fades only.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SLIDE: Transition = { type: "spring", stiffness: 420, damping: 38, mass: 0.8 };
const POP: Transition = { type: "spring", stiffness: 560, damping: 30, mass: 0.6 };
/** Delay between two days of the band as it sweeps, in seconds, and the longest wait */
const SWEEP_STEP = 0.012;
const SWEEP_MAX = 0.24;

/** Month grids and titles: dir 1 = later month, so the new one comes in from the right */
const monthSlide: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 28, filter: "blur(3px)" }),
  rest: { opacity: 1, x: 0, filter: "blur(0px)", transition: SLIDE },
  exit: (dir: number) => ({ opacity: 0, x: dir * -28, filter: "blur(3px)", transition: { duration: 0.16, ease: "easeOut" } }),
};

/* Date helpers. Days are local dates at midnight; weeks start on Monday. */

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
export function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
export function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}
export function isSameDay(a?: Date | null, b?: Date | null) {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
export function isSameMonth(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}
/** Whole days from a to b, both included. */
export function daysBetween(a: Date, b: Date) {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000) + 1;
}
/** The 42 days (six weeks, Monday first) shown for the month of `month`. */
export function monthGrid(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - lead));
}

const monthTitle = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const dayLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
export const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export function formatMonth(d: Date) {
  return monthTitle.format(d);
}

/** A day range. `to` is null while the second day is being picked. */
export type CalendarRange = { from: Date | null; to: Date | null };

export type CalendarMonthProps = {
  /** Any day of the month to show */
  month: Date;
  /** The selected day (single mode) */
  selected?: Date | null;
  /** The selected range (range mode): ends get the selected look, days between a soft band */
  range?: CalendarRange | null;
  /** Today, shown in the info colour. Defaults to the real today. */
  today?: Date;
  /** Days that cannot be picked */
  isDateDisabled?: (date: Date) => boolean;
  /** Called with the clicked day */
  onSelect?: (date: Date) => void;
  /** Called with the hovered day, then null, to preview a range */
  onHoverDate?: (date: Date | null) => void;
  /** Days of the previous and next month: "interactive" can be picked, "inert" are only shown */
  outsideDays?: "interactive" | "inert";
  /** Weekday letters as small labels (single calendar) or small text (range months) */
  weekdayStyle?: "label" | "text";
  /** Day that holds keyboard focus. Uncontrolled when left out. */
  focusedDate?: Date;
  /** Arrow keys moved focus to this day. When given, focus may leave the month (the parent changes month). */
  onFocusedDateChange?: (date: Date) => void;
  className?: string;
};

/** One month grid: weekday row and six weeks of 32 px days, with arrow key navigation. */
export function CalendarMonth({
  month,
  selected,
  range,
  today: todayProp,
  isDateDisabled,
  onSelect,
  onHoverDate,
  outsideDays = "interactive",
  weekdayStyle = "label",
  focusedDate,
  onFocusedDateChange,
  className,
}: CalendarMonthProps) {
  const today = startOfDay(todayProp ?? new Date());
  const days = monthGrid(month);
  const inMonth = (d: Date) => isSameMonth(d, month);
  const initialFocus = () =>
    selected && inMonth(selected) ? selected : range?.from && inMonth(range.from) ? range.from : inMonth(today) ? today : new Date(month.getFullYear(), month.getMonth(), 1);
  const [ownFocus, setOwnFocus] = useState<Date>(initialFocus);
  const focus = focusedDate ?? (inMonth(ownFocus) ? ownFocus : initialFocus());
  const gridRef = useRef<HTMLDivElement>(null);
  const keyboard = useRef(false);
  // which way the month moved, so the new grid slides in from that side
  const monthKey = month.getFullYear() * 12 + month.getMonth();
  const [shownMonth, setShownMonth] = useState(monthKey);
  const [direction, setDirection] = useState<0 | 1 | -1>(0);
  if (shownMonth !== monthKey) {
    setDirection(monthKey > shownMonth ? 1 : -1);
    setShownMonth(monthKey);
  }

  useEffect(() => {
    if (!keyboard.current) return;
    keyboard.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-month="${monthKey}"] [data-day="${focus.toDateString()}"]`)?.focus();
  }, [focus, monthKey]);

  const from = range?.from ? startOfDay(range.from) : null;
  const to = range?.to ? startOfDay(range.to) : null;
  const lo = from && to && to < from ? to : from;
  const hi = from && to && to < from ? from : to;

  // The band sweeps: days that join it wait a little, counted from the band it grows out of
  const uid = useId();
  const reduce = useReducedMotionSafe();
  const bandKey = lo && hi ? `${lo.getTime()}-${hi.getTime()}` : "";
  const [band, setBand] = useState({ key: bandKey, lo: lo?.getTime() ?? 0, hi: hi?.getTime() ?? 0 });
  const [before, setBefore] = useState<{ lo: number; hi: number } | null>(null);
  if (band.key !== bandKey) {
    setBefore(band.key ? { lo: band.lo, hi: band.hi } : null);
    setBand({ key: bandKey, lo: lo?.getTime() ?? 0, hi: hi?.getTime() ?? 0 });
  }
  const sweepDelay = (d: Date) => {
    if (reduce || !lo || !hi) return 0;
    const t = d.getTime();
    const grows = before && before.lo <= hi.getTime() && before.hi >= lo.getTime();
    if (grows && t >= before.lo && t <= before.hi) return 0;
    const fromDay = grows ? (t > before.hi ? new Date(before.hi) : new Date(before.lo)) : lo;
    const steps = Math.abs(daysBetween(fromDay, d)) - 1;
    return Math.min(steps * SWEEP_STEP, SWEEP_MAX);
  };

  function onKeyDown(e: KeyboardEvent) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next: Date | null = null;
    if (e.key in steps) next = addDays(focus, steps[e.key]);
    else if (e.key === "Home") next = addDays(focus, -((focus.getDay() + 6) % 7));
    else if (e.key === "End") next = addDays(focus, 6 - ((focus.getDay() + 6) % 7));
    else if (e.key === "PageUp") next = new Date(focus.getFullYear(), focus.getMonth() - 1, Math.min(focus.getDate(), 28));
    else if (e.key === "PageDown") next = new Date(focus.getFullYear(), focus.getMonth() + 1, Math.min(focus.getDate(), 28));
    if (!next) return;
    e.preventDefault();
    if (!inMonth(next) && !onFocusedDateChange) {
      // stay inside this month when the parent does not change months
      next = next < focus ? new Date(month.getFullYear(), month.getMonth(), 1) : new Date(month.getFullYear(), month.getMonth() + 1, 0);
    }
    keyboard.current = true;
    if (onFocusedDateChange) onFocusedDateChange(next);
    else setOwnFocus(next);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex flex-col", className)}>
        <div className="grid grid-cols-7" aria-hidden>
          {WEEKDAYS.map((w) => (
            <span key={w} className={"text-small " + cn("flex h-6 items-center justify-center text-muted-foreground", weekdayStyle === "label" && "font-medium")}>
              {w}
            </span>
          ))}
        </div>
        {/* clips the slide sideways only, so focus rings above and below stay visible */}
        <div ref={gridRef} className="relative -mx-1 overflow-x-clip px-1">
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            <motion.div
              key={monthKey}
              data-month={monthKey}
              custom={direction}
              variants={monthSlide}
              initial="enter"
              animate="rest"
              exit="exit"
              role="grid"
              aria-label={formatMonth(month)}
              onKeyDown={onKeyDown}
              onMouseLeave={() => onHoverDate?.(null)}
              className="grid grid-cols-7"
            >
              {days.map((d) => {
                const outside = !inMonth(d);
                const inert = outside && outsideDays === "inert";
                const disabled = !!isDateDisabled?.(d);
                const isStart = !outside && !!lo && isSameDay(d, lo);
                const isEnd = !outside && !!hi && isSameDay(d, hi);
                const isSelected = (!outside || !inert) && (isSameDay(d, selected) || isStart || isEnd);
                const inBand = !outside && !!lo && !!hi && d >= lo && d <= hi;
                const isToday = isSameDay(d, today);
                const focusable = isSameDay(d, focus) && !inert;
                // Which pill marks the day: the picked day, or the first or second end of a range
                const pill = !isSelected ? null : range ? (from && isSameDay(d, from) ? "from" : "to") : "pick";
                return (
                  <div
                    key={d.toISOString()}
                    role="gridcell"
                    aria-selected={isSelected || undefined}
                    style={inBand ? { transitionDelay: `${sweepDelay(d)}s` } : undefined}
                    className={cn(
                      "size-8 transition-colors duration-150 ease-out",
                      inBand && "bg-info-soft",
                      inBand && isStart && "rounded-l-md",
                      inBand && isEnd && "rounded-r-md",
                    )}
                  >
                    {inert ? (
                      <span className="text-body flex size-8 items-center justify-center text-placeholder">{d.getDate()}</span>
                    ) : (
                      <button
                        type="button"
                        data-day={d.toDateString()}
                        tabIndex={focusable ? 0 : -1}
                        disabled={disabled}
                        aria-label={dayLabel.format(d)}
                        aria-current={isToday ? "date" : undefined}
                        aria-pressed={isSelected}
                        onClick={() => onSelect?.(d)}
                        onMouseEnter={() => onHoverDate?.(d)}
                        onFocus={() => (onFocusedDateChange ? undefined : setOwnFocus(d))}
                        className={
                          "text-body " +
                          cn(
                            "relative isolate flex size-8 items-center justify-center rounded-md text-ink tabular-nums outline-none transition-[background-color,color,scale] duration-150 active:scale-[0.92] motion-reduce:transition-none",
                            "hover:bg-subtle focus-visible:ring-2 focus-visible:ring-focus",
                            outside && "text-placeholder",
                            isToday && "font-medium text-info",
                            isSelected && "font-medium text-on-primary hover:bg-transparent",
                            disabled && "cursor-not-allowed text-placeholder line-through hover:bg-transparent",
                          )
                        }
                      >
                        {pill && (
                          <motion.span
                            layoutId={`${uid}-${monthKey}-${pill}`}
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ ...POP, layout: GLIDE }}
                            aria-hidden
                            className="absolute inset-0 -z-10 rounded-md bg-primary"
                          />
                        )}
                        {d.getDate()}
                      </button>
                    )}
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

/** The 28 px square previous and next month buttons. */
export function CalendarNavButton({ direction, onClick, label }: { direction: "previous" | "next"; onClick?: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label ?? (direction === "previous" ? "Previous month" : "Next month")}
      className="group/nav grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-[background-color,color,scale] duration-150 hover:bg-subtle hover:text-ink focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.94] motion-reduce:transition-none"
    >
      {direction === "previous" ? (
        <ChevronLeft className="size-4 transition-transform duration-150 group-hover/nav:-translate-x-0.5 motion-reduce:transition-none" />
      ) : (
        <ChevronRight className="size-4 transition-transform duration-150 group-hover/nav:translate-x-0.5 motion-reduce:transition-none" />
      )}
    </button>
  );
}

/** The month name over the grid; it slides the same way as the grid when the month changes. */
function MonthTitle({ month, className }: { month: Date; className?: string }) {
  const key = month.getFullYear() * 12 + month.getMonth();
  const [shown, setShown] = useState(key);
  const [dir, setDir] = useState(1);
  if (shown !== key) {
    setDir(key > shown ? 1 : -1);
    setShown(key);
  }
  return (
    <MotionConfig reducedMotion="user">
      <p aria-live="polite" className={"text-body " + cn("relative flex flex-1 justify-center overflow-x-clip font-medium text-ink", className)}>
        <AnimatePresence initial={false} mode="popLayout" custom={dir}>
          <motion.span key={key} custom={dir} variants={monthSlide} initial="enter" animate="rest" exit="exit" className="inline-block whitespace-nowrap">
            {formatMonth(month)}
          </motion.span>
        </AnimatePresence>
      </p>
    </MotionConfig>
  );
}

export type CalendarProps = {
  /** The picked day (controlled) */
  value?: Date | null;
  /** The picked day at first render (uncontrolled) */
  defaultValue?: Date | null;
  /** Called with the clicked day */
  onValueChange?: (date: Date) => void;
  /** The month on screen at first render. Defaults to the picked day, or today. */
  defaultMonth?: Date;
  /** Today, shown in the info colour. Defaults to the real today. */
  today?: Date;
  /** Days that cannot be picked */
  isDateDisabled?: (date: Date) => boolean;
  /** Extra content under the grid, inside the tray */
  footer?: ReactNode;
  className?: string;
};

/**
 * A month on a tray: previous and next buttons with the month name on the tray, the grid in a white card.
 * Monday first, six weeks, today in the info colour, the picked day in ink.
 */
export function Calendar({ value, defaultValue = null, onValueChange, defaultMonth, today, isDateDisabled, footer, className }: CalendarProps) {
  const [own, setOwn] = useState<Date | null>(defaultValue);
  const selected = value === undefined ? own : value;
  const [month, setMonth] = useState<Date>(() => startOfDay(defaultMonth ?? selected ?? today ?? new Date()));
  const [focus, setFocus] = useState<Date>(() => startOfDay(selected ?? today ?? new Date()));
  const focusInMonth = isSameMonth(focus, month) ? focus : new Date(month.getFullYear(), month.getMonth(), 1);

  function pick(d: Date) {
    if (!isSameMonth(d, month)) setMonth(d);
    setFocus(d);
    setOwn(d);
    onValueChange?.(d);
  }

  return (
    <div data-slot="calendar" className={cn("flex w-60 flex-col rounded-xl bg-tray p-1", className)}>
      <div className="flex items-center gap-1 px-0.5 pt-0.5 pb-1">
        <CalendarNavButton direction="previous" onClick={() => setMonth(addMonths(month, -1))} />
        <MonthTitle month={month} />
        <CalendarNavButton direction="next" onClick={() => setMonth(addMonths(month, 1))} />
      </div>
      <div className="rounded-lg bg-surface p-1 shadow-card">
        <CalendarMonth
          month={month}
          selected={selected}
          today={today}
          isDateDisabled={isDateDisabled}
          onSelect={pick}
          focusedDate={focusInMonth}
          onFocusedDateChange={(d) => {
            if (!isSameMonth(d, month)) setMonth(d);
            setFocus(d);
          }}
        />
      </div>
      {footer}
    </div>
  );
}
