"use client";

import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useSpring, useTransform, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import { Badge, type BadgeTone } from "@/components/joinery/badge/badge";

// Reduced motion as a store: the server and the hydrating render both read false, then the client
// value applies, so a page never hydrates differently for people who reduce motion.
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReduce(onChange: () => void) {
  const m = window.matchMedia(REDUCE_QUERY);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}
function useReducedMotionSafe() {
  return useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE_QUERY).matches, () => false);
}

// Motion: lines draw themselves in on mount (pathLength), the headline number rolls digit by
// digit like an odometer, new data morphs every line point to point instead of jumping (the
// axis rescales with it), the guide, dots and tooltip glide on a spring and snap to the nearest
// day, legend entries toggle a series off and the others rescale. Autoplay makes it a live
// metric: every few seconds a new day lands at the right edge, every line slides left by one
// step to make room (the oldest day leaves on the left), the axis rescales on the same move,
// the headline rolls to the new total and the change pill follows. Reduced motion keeps fades
// only and no autoplay.
const POP: Transition = { type: "spring", stiffness: 520, damping: 34, mass: 0.65 };
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 420, damping: 36 };
/** Data morphs a touch slower than UI, so the eye can follow each line to its new shape. */
const MORPH = { type: "spring", stiffness: 170, damping: 26, mass: 1 } as const;
const DRAW: Transition = { duration: 0.95, ease: [0.22, 1, 0.36, 1] };
const ROLL = { stiffness: 140, damping: 22, mass: 0.9 };
/** A new point slides in: steady, eased out, done well before the next one */
const SLIDE = { duration: 1.1, ease: [0.22, 1, 0.36, 1] } as const;
const TICK_MS = 2800;

/** Still (live off): the lines and the number are there on arrival, nothing draws or rolls in. */
const Still = createContext(false);

/** Palette tokens a series can use. "neutral" is the quiet grey for a minor series. */
export type SeriesColor = "blue" | "pink" | "purple" | "teal" | "green" | "amber" | "orange" | "red" | "cyan" | "neutral";

export type KpiSeries = {
  name: string;
  color: SeriesColor;
  /** One value per label, same order */
  values: number[];
};

export type KpiChartProps = {
  /** Heading on the tray */
  title?: ReactNode;
  /** Period on the right of the heading */
  period?: ReactNode;
  /** The headline number, already formatted */
  value?: ReactNode;
  /** The change pill next to the number, e.g. "+$7.9k" */
  change?: ReactNode;
  /** Tone of the change pill */
  changeTone?: BadgeTone;
  /** One label per point, e.g. days. Shown in the tooltip; a few of them on the x axis. */
  labels?: string[];
  /** Indexes of the labels shown under the chart. Default: first, middle and last. */
  xTicks?: number[];
  /** One line per series, drawn in order (the first on top) */
  series?: KpiSeries[];
  /** Top of the y axis. Default: a round number above the highest value. */
  max?: number;
  /** How y axis and tooltip values read */
  formatValue?: (n: number) => string;
  /** Plot height in px */
  height?: number;
  /** Point shown with the guide and tooltip at first render, as if hovered */
  defaultActive?: number;
  /** Time runs: on arrival the lines draw in and the number rolls. false renders the chart still. Default true. */
  live?: boolean;
  /** Streams new data: a day lands at the right edge every few seconds, the lines slide to make room, the number and change follow. Default false. */
  autoplay?: boolean;
  /** Pace of the autoplay, 1 is real time. Default 1. */
  speed?: number;
  className?: string;
};

const strokes: Record<SeriesColor, string> = {
  blue: "stroke-blue",
  pink: "stroke-pink",
  purple: "stroke-purple",
  teal: "stroke-teal",
  green: "stroke-green",
  amber: "stroke-amber",
  orange: "stroke-orange",
  red: "stroke-red",
  cyan: "stroke-cyan",
  neutral: "stroke-border-strong",
};

const fills: Record<SeriesColor, string> = {
  blue: "bg-blue",
  pink: "bg-pink",
  purple: "bg-purple",
  teal: "bg-teal",
  green: "bg-green",
  amber: "bg-amber",
  orange: "bg-orange",
  red: "bg-red",
  cyan: "bg-cyan",
  neutral: "bg-border-strong",
};

export const defaultKpiSeries: KpiSeries[] = [
  { name: "Organic", color: "blue", values: [4300, 4800, 3900, 4700, 5500, 5200, 6000] },
  { name: "Paid ads", color: "pink", values: [3600, 3300, 4400, 4900, 4000, 4500, 4200] },
  { name: "Referral", color: "purple", values: [1700, 2200, 1900, 1350, 2300, 2100, 2600] },
  { name: "Email", color: "teal", values: [1050, 950, 1600, 2000, 1500, 1150, 1350] },
  { name: "Direct", color: "neutral", values: [400, 750, 550, 650, 800, 1200, 950] },
];

const defaultLabels = ["Nov 7", "Nov 8", "Nov 9", "Nov 10", "Nov 11", "Nov 12", "Nov 13"];

/** $6k, $940... */
export function formatCompactUsd(n: number) {
  if (Math.abs(n) >= 1000) return `$${+(n / 1000).toFixed(1)}k`;
  return `$${Math.round(n)}`;
}

/** A round top for the axis: 1, 2, 2.5, 3, 5 or 6 times a power of ten, so halves read well. */
function niceMax(n: number) {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  return ([1, 2, 3, 4, 5, 6, 8, 10].find((m) => m * p >= n) ?? 10) * p;
}

// The plot keeps 8 px above the top line and under the base line, so axis labels centre on the lines.
const INSET = 8;
const TOOLTIP_W = 160;
const TOOLTIP_GAP = 12;

/* Rolling number: each digit is a 0 to 9 column that springs to its value, left digits first. */

const DIGITS = Array.from({ length: 10 }, (_, i) => i);

function Digit({ value, order }: { value: number; order: number }) {
  const reduce = useReducedMotionSafe();
  const still = useContext(Still);
  const spring = useSpring(still ? value : 0, ROLL);
  const y = useTransform(spring, (v) => `${-v * 10}%`);
  useEffect(() => {
    if (reduce) {
      spring.jump(value);
      return;
    }
    const t = setTimeout(() => spring.set(value), order * 45);
    return () => clearTimeout(t);
  }, [value, order, reduce, spring]);
  return (
    <span className="relative inline-block h-[1lh] overflow-hidden">
      <span className="invisible">0</span>
      <motion.span style={{ y }} className="absolute inset-x-0 top-0 flex flex-col items-center">
        {DIGITS.map((d) => (
          <span key={d} className="h-[1lh]">
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/** Rolls the digits of a display string ("$94.5k", "1,284") into place, keeping its other characters. */
function RollingText({ text }: { text: string }) {
  const chars = [...text];
  const digitOrder = chars.map((c, i) => chars.slice(0, i).filter((p) => p >= "0" && p <= "9").length);
  return (
    <span className="relative inline-flex">
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex">
        <AnimatePresence initial={false} mode="popLayout">
          {chars.map((c, i) => {
            const fromRight = chars.length - 1 - i;
            const isDigit = c >= "0" && c <= "9";
            return (
              <motion.span
                key={`${fromRight}-${isDigit ? "d" : c}`}
                layout="position"
                initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(3px)", transition: { duration: 0.12 } }}
                transition={SETTLE}
                className="inline-block whitespace-pre"
              >
                {isDigit ? <Digit value={Number(c)} order={digitOrder[i]} /> : c}
              </motion.span>
            );
          })}
        </AnimatePresence>
      </span>
    </span>
  );
}

/* One line: draws in on mount, then morphs point by point to new data. */

type Pt = { x: number; y: number };

const toPath = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");

/** Resamples a line to `n` points spread over its width, so 7 days can morph into 30. */
function resample(pts: Pt[], n: number, width: number): Pt[] {
  return Array.from({ length: n }, (_, j) => {
    const f = n <= 1 ? 0.5 : j / (n - 1);
    const pos = f * (pts.length - 1);
    const a = pts[Math.floor(pos)];
    const b = pts[Math.min(pts.length - 1, Math.ceil(pos))];
    const k = pos - Math.floor(pos);
    return { x: n <= 1 ? width / 2 : f * width, y: a.y + (b.y - a.y) * k };
  });
}

type SeriesLineProps = {
  points: Pt[];
  width: number;
  color: SeriesColor;
  hidden: boolean;
  order: number;
  /** Streaming: the point just before the window, off the left edge */
  lead?: Pt;
  /** Streaming: how many points have arrived. One more than last time slides the line by one step. */
  shift?: number;
};

function SeriesLine({ points, width, color, hidden, order, lead, shift = 0 }: SeriesLineProps) {
  const reduce = useReducedMotionSafe();
  const still = useContext(Still);
  const target = toPath(lead ? [lead, ...points] : points);
  const d = useMotionValue(target);
  const shown = useRef(points);
  const lastWidth = useRef(width);
  const lastShift = useRef(shift);

  useEffect(() => {
    const resized = lastWidth.current !== width;
    lastWidth.current = width;
    const arrived = shift === lastShift.current + 1;
    lastShift.current = shift;
    if (reduce || resized || !shown.current.length || !points.length) {
      shown.current = points;
      d.set(target);
      return;
    }
    // a new point arrived: everything slides one step left, the new point comes in from the right
    // edge and the oldest leaves on the left; heights ease to the new scale on the same move
    if (arrived && lead && shown.current.length === points.length) {
      const old = shown.current;
      const step = points.length > 1 ? points[1].x - points[0].x : width;
      const controls = animate(0, 1, {
        ...SLIDE,
        onUpdate: (t) => {
          const off = step * (1 - t);
          const now = points.map((p, j) => {
            const fromY = j < old.length - 1 ? old[j + 1].y : p.y;
            return { x: p.x + off, y: fromY + (p.y - fromY) * t };
          });
          const before = { x: lead.x + off, y: old[0].y + (lead.y - old[0].y) * t };
          shown.current = now;
          d.set(toPath([before, ...now]));
        },
      });
      return () => controls.stop();
    }
    const from = resample(shown.current, points.length, width);
    const controls = animate(0, 1, {
      ...MORPH,
      onUpdate: (t) => {
        const now = points.map((p, i) => ({ x: from[i].x + (p.x - from[i].x) * t, y: from[i].y + (p.y - from[i].y) * t }));
        shown.current = now;
        d.set(toPath(now));
      },
    });
    return () => controls.stop();
    // the path string stands for the points: same data, same string, nothing to animate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, width, reduce, shift]);

  return (
    <motion.path
      d={d}
      fill="none"
      className={strokes[color]}
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      initial={still ? false : { pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: hidden ? 0 : 1 }}
      transition={{ pathLength: { ...DRAW, delay: order * 0.07 }, opacity: { duration: hidden ? 0.18 : 0.25, ease: "easeOut" } }}
    />
  );
}

/** Width of an element, kept in sync with its size. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Deterministic noise in [0, 1) */
const noise = (n: number) => {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** Value `j` of a streamed series: the given values, then calm new days around their recent level. */
function streamValue(s: KpiSeries, si: number, j: number) {
  if (j < s.values.length) return s.values[j];
  const recent = s.values.slice(-5);
  const level = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length);
  const k = j - s.values.length + 1;
  // a gentle climb for the first days, then it holds; a slow wave and some daily noise on top
  const v = level * (1 + Math.min(0.06, 0.004 * k) + 0.05 * Math.sin(k * 0.55 + si * 1.3)) + level * 0.2 * (noise(j * 7.1 + si * 3.7) - 0.5) * 2;
  return Math.max(0, level >= 200 ? Math.round(v / 50) * 50 : Math.round(v));
}

/** Label `j` of a streamed axis: the given labels, then the next days ("Nov 14") when they read as dates. */
function streamLabel(labels: string[], j: number) {
  if (j < labels.length) return labels[j];
  const last = labels[labels.length - 1] ?? "";
  const date = new Date(`${last}, 2026`);
  if (Number.isNaN(date.getTime())) return labels[j % Math.max(1, labels.length)] ?? "";
  date.setDate(date.getDate() + j - labels.length + 1);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** A display number ("$94.5k", "+$7.9k", "1,284") moved by `delta`, written the same way. Null when it does not read as one. */
function shiftDisplay(text: string, delta: number) {
  const m = text.match(/^([+\-−]?)([^\d+\-−]*)(\d[\d,]*(?:\.\d+)?)([kKmM]?)(.*)$/);
  if (!m || m[5].includes("%")) return null;
  const [, sign, pre, num, unit, post] = m;
  const mult = unit.toLowerCase() === "k" ? 1e3 : unit.toLowerCase() === "m" ? 1e6 : 1;
  const decimals = num.includes(".") ? num.split(".")[1].length : 0;
  const next = Number(num.replace(/,/g, "")) * mult * (sign === "-" || sign === "−" ? -1 : 1) + delta;
  const body = (Math.abs(next) / mult).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: num.includes(",") });
  const nextSign = next < 0 ? (sign === "−" ? "−" : "-") : sign ? "+" : "";
  return { text: `${nextSign}${pre}${body}${unit}${post}`, negative: next < 0 };
}

/** The data after `n` new days: the window slides by n, the headline and change move by what it gained. */
function streamWindow(given: KpiSeries[], givenLabels: string[], value: ReactNode, change: ReactNode, changeTone: BadgeTone, n: number) {
  if (n <= 0) return { series: given, labels: givenLabels, value, change, changeTone };
  const len = Math.max(givenLabels.length, ...given.map((s) => s.values.length));
  const series = given.map((s, si) => ({ ...s, values: Array.from({ length: s.values.length }, (_, j) => streamValue(s, si, j + n)) }));
  const labels = Array.from({ length: len }, (_, j) => streamLabel(givenLabels, j + n));
  const sum = (list: KpiSeries[]) => list.reduce((a, s) => a + s.values.reduce((b, v) => b + v, 0), 0);
  const delta = sum(series) - sum(given);
  const nextValue = typeof value === "string" ? shiftDisplay(value, delta) : null;
  const nextChange = typeof change === "string" ? shiftDisplay(change, delta) : null;
  const flipped = nextChange ? (nextChange.negative && changeTone === "success" ? "danger" : !nextChange.negative && changeTone === "danger" ? "success" : changeTone) : changeTone;
  return { series, labels, value: nextValue ? nextValue.text : value, change: nextChange ? nextChange.text : change, changeTone: flipped as BadgeTone };
}

/** One headline number with its change and a line per series, with a hover guide, dots and a tooltip. */
export function KpiChart({
  title = "Revenue",
  period = "Last 7 days",
  value: givenValue = "$94.5k",
  change: givenChange = "+$7.9k",
  changeTone: givenTone = "success",
  labels: givenLabels = defaultLabels,
  xTicks,
  series: givenSeries = defaultKpiSeries,
  max,
  formatValue = formatCompactUsd,
  height = 116,
  defaultActive,
  live = true,
  autoplay = false,
  speed = 1,
  className,
}: KpiChartProps) {
  const id = useId();
  const [active, setActive] = useState<number | null>(defaultActive ?? null);
  const [off, setOff] = useState<string[]>([]);
  const [plotRef, width] = useWidth<HTMLDivElement>();
  const reduce = useReducedMotionSafe();
  const animated = live && !reduce;

  // Streaming: n days have arrived since this data was given; new data starts over at 0
  const playing = autoplay && animated;
  const dataKey = `${givenLabels.join()}|${givenSeries.map((s) => `${s.name}:${s.values.join()}`).join("|")}`;
  const [stream, setStream] = useState({ key: dataKey, n: 0 });
  useEffect(() => {
    if (!playing) return;
    const tick = setInterval(() => setStream((st) => ({ key: dataKey, n: st.key === dataKey ? st.n + 1 : 1 })), TICK_MS / speed);
    return () => clearInterval(tick);
  }, [playing, dataKey, speed]);
  const n = playing && stream.key === dataKey ? stream.n : 0;
  const { series, labels, value, change, changeTone } = streamWindow(givenSeries, givenLabels, givenValue, givenChange, givenTone, n);
  // the day that just left on the left, for the slide
  const leadValues = n > 0 ? givenSeries.map((s, si) => streamValue(s, si, n - 1)) : null;
  const visible = series.filter((s) => !off.includes(s.name));
  const count = Math.max(labels.length, ...series.map((s) => s.values.length));
  // the axis follows the lines on screen, so hiding a tall series lets the others grow
  const top = max ?? niceMax(Math.max(0, ...visible.flatMap((s) => s.values)));
  const ticks = xTicks ?? [0, Math.floor((count - 1) / 2), count - 1];
  const inner = height - INSET * 2;
  const x = (i: number) => (count <= 1 ? 50 : (i / (count - 1)) * 100);
  const px = (i: number) => (x(i) / 100) * width;
  const y = (v: number) => INSET + inner - (Math.min(Math.max(v, 0), top) / top) * inner;
  // a hovered day past the end of new, shorter data is dropped
  const at = active !== null && active < count && width ? active : null;

  function pointAt(clientX: number, rect: DOMRect) {
    const f = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(count - 1, Math.round(f * (count - 1))));
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const step = e.key === "ArrowRight" ? 1 : -1;
      setActive((a) => Math.max(0, Math.min(count - 1, (a ?? (step > 0 ? -1 : count)) + step)));
    } else if (e.key === "Escape") setActive(null);
  }

  function toggle(name: string) {
    setOff((list) => {
      if (list.includes(name)) return list.filter((n) => n !== name);
      // keep at least one line on the chart
      return series.length - list.length > 1 ? [...list, name] : list;
    });
  }

  // tooltip sits on the right of the guide, or on its left past the middle
  const flip = at !== null && x(at) > 55;
  const tipX = at === null ? 0 : flip ? px(at) - TOOLTIP_GAP - TOOLTIP_W : px(at) + TOOLTIP_GAP;

  return (
    <MotionConfig reducedMotion="user">
      <Still value={!animated}>
      <div data-slot="kpi-chart" className={cn("flex w-full max-w-115 flex-col rounded-xl bg-tray p-1", className)}>
        <div className="flex items-center justify-between gap-3 pt-1.5 pr-2.5 pb-2 pl-3">
          <h3 id={`${id}-title`} className="text-body font-medium text-ink">
            {title}
          </h3>
          <span className="text-small text-muted-foreground">{period}</span>
        </div>

        <div className="flex flex-col gap-5 rounded-lg bg-surface px-4 pt-4 pb-3.5 shadow-card">
          <div className="flex items-center gap-2">
            <span className="text-heading text-ink tabular-nums">{typeof value === "string" ? <RollingText text={value} /> : value}</span>
            <AnimatePresence mode="popLayout">
              {change ? (
                <motion.span
                  key={typeof change === "string" && !playing ? change : "change"}
                  layout="position"
                  className="inline-flex"
                  initial={live ? { opacity: 0, x: -6, scale: 0.94, filter: "blur(4px)" } : false}
                  animate={{ opacity: 1, x: 0, scale: 1, filter: "blur(0px)", transition: { ...POP, delay: 0.3 } }}
                  exit={{ opacity: 0, scale: 0.94, filter: "blur(2px)", transition: { duration: 0.12 } }}
                  transition={POP}
                >
                  <Badge tone={changeTone} className="transition-colors duration-300">
                    {playing && typeof change === "string" ? <RollingText text={change} /> : change}
                  </Badge>
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex gap-3" style={{ height }}>
              <div className="text-small relative w-6 shrink-0 text-right text-muted-foreground tabular-nums" aria-hidden>
                {[top, top / 2, 0].map((v, i) => (
                  <AnimatePresence key={i} initial={false} mode="popLayout">
                    <motion.span
                      key={formatValue(v)}
                      initial={{ opacity: 0, y: 5, filter: "blur(2px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -5, filter: "blur(2px)", transition: { duration: 0.15 } }}
                      transition={SETTLE}
                      className="absolute right-0 -translate-y-1/2 whitespace-nowrap"
                      style={{ top: INSET + (inner * i) / 2 }}
                    >
                      {formatValue(v)}
                    </motion.span>
                  </AnimatePresence>
                ))}
              </div>

              <div
                ref={plotRef}
                role="img"
                tabIndex={0}
                aria-labelledby={`${id}-title`}
                aria-describedby={`${id}-summary`}
                onMouseMove={(e) => setActive(pointAt(e.clientX, e.currentTarget.getBoundingClientRect()))}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive((a) => a ?? count - 1)}
                onBlur={() => setActive(null)}
                onKeyDown={onKeyDown}
                className="relative min-w-0 flex-1 cursor-crosshair rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <svg className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
                  {[0, 0.5, 1].map((f) => (
                    <line key={f} x1="0" x2="100" y1={INSET + inner * f} y2={INSET + inner * f} className="stroke-border" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  ))}
                </svg>

                {/* the guide glides from day to day */}
                <AnimatePresence>
                  {at !== null ? (
                    <motion.span
                      aria-hidden
                      className="pointer-events-none absolute left-0 w-px origin-bottom bg-border-strong"
                      style={{ top: INSET - 4, height: inner + 4 }}
                      initial={{ opacity: 0, x: px(at), scaleY: 0.4 }}
                      animate={{ opacity: 1, x: px(at), scaleY: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.12 } }}
                      transition={{ x: GLIDE, scaleY: POP, opacity: { duration: 0.15 } }}
                    />
                  ) : null}
                </AnimatePresence>

                {/* lines draw from left to right on mount, then morph when the data changes */}
                {width ? (
                  <svg
                    className="absolute inset-0 size-full overflow-visible"
                    // streaming: the day leaving and the day arriving stay outside the plot's edges
                    style={playing ? { clipPath: "inset(-8px -1px -8px -1px)" } : undefined}
                    viewBox={`0 0 ${width} ${height}`}
                    aria-hidden
                  >
                    {[...series].reverse().map((s, i) => {
                      const si = series.length - 1 - i;
                      return (
                        <SeriesLine
                          key={s.name}
                          color={s.color}
                          width={width}
                          hidden={off.includes(s.name)}
                          order={si}
                          points={s.values.map((v, j) => ({ x: px(j), y: y(v) }))}
                          lead={leadValues ? { x: px(-1), y: y(leadValues[si]) } : undefined}
                          shift={n}
                        />
                      );
                    })}
                  </svg>
                ) : null}

                <AnimatePresence>
                  {at !== null
                    ? visible.map((s) =>
                        s.values[at] === undefined ? null : (
                          <motion.span
                            key={s.name}
                            aria-hidden
                            className={cn("pointer-events-none absolute top-0 left-0 -mt-1 -ml-1 size-2 rounded-full ring-2 ring-surface", fills[s.color])}
                            initial={{ x: px(at), y: y(s.values[at]), scale: 0, opacity: 0 }}
                            animate={{ x: px(at), y: y(s.values[at]), scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0, transition: { duration: 0.12 } }}
                            transition={{ x: GLIDE, y: GLIDE, scale: POP, opacity: { duration: 0.12 } }}
                          />
                        ),
                      )
                    : null}
                </AnimatePresence>

                <AnimatePresence>
                  {at !== null ? (
                    <motion.div
                      aria-hidden
                      className="pointer-events-none absolute top-0 left-0 z-10 w-40 rounded-lg bg-overlay p-2 shadow-popover"
                      style={{ originX: flip ? 1 : 0, originY: 0 }}
                      initial={{ opacity: 0, x: tipX, scale: 0.95, filter: "blur(4px)" }}
                      animate={{ opacity: 1, x: tipX, scale: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0, scale: 0.97, filter: "blur(2px)", transition: { duration: 0.12 } }}
                      transition={{ x: GLIDE, default: POP }}
                    >
                      <p className="text-small px-0.5 pb-1.5 font-medium text-ink">{labels[at]}</p>
                      <div className="flex flex-col gap-1">
                        {visible.map((s) => (
                          <div key={s.name} className="text-small flex items-center gap-1.5 px-0.5">
                            <span className={cn("size-2 shrink-0 rounded-xs", fills[s.color])} />
                            <span className="flex-1 truncate text-muted-foreground">{s.name}</span>
                            <span className="font-medium text-ink tabular-nums">{s.values[at] === undefined ? "None" : formatValue(s.values[at])}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>

            <div className="text-small relative ml-9 h-4 text-muted-foreground" aria-hidden>
              <AnimatePresence initial={false} mode="popLayout">
                {ticks.map((i) => (
                  <motion.span
                    key={`${i}-${labels[i]}`}
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3, transition: { duration: 0.12 } }}
                    transition={SETTLE}
                    className={cn("absolute top-0 whitespace-nowrap", i === 0 ? "left-0" : i === count - 1 ? "right-0" : "-translate-x-1/2")}
                    style={i === 0 || i === count - 1 ? undefined : { left: `${x(i)}%` }}
                  >
                    {labels[i]}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <p id={`${id}-summary`} className="sr-only">
            {series.map((s) => `${s.name}: ${s.values.map((v, i) => `${labels[i]} ${formatValue(v)}`).join(", ")}`).join(". ")}
          </p>
        </div>

        {/* legend entries switch their series on and off */}
        <ul className="flex flex-wrap items-center gap-x-0.5 gap-y-0.5 pt-1 pr-2.5 pb-0.5 pl-1.5">
          {series.map((s) => {
            const isOff = off.includes(s.name);
            return (
              <li key={s.name}>
                <motion.button
                  type="button"
                  aria-pressed={!isOff}
                  onClick={() => toggle(s.name)}
                  whileTap={{ scale: 0.95 }}
                  transition={POP}
                  className={
                    "text-small " +
                    cn(
                      "flex h-6 items-center gap-1.5 rounded-sm px-1.5 text-muted-foreground outline-none transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:ring-2 focus-visible:ring-focus",
                      isOff && "text-placeholder",
                    )
                  }
                >
                  <motion.span
                    aria-hidden
                    className={cn("size-2 shrink-0 rounded-xs", fills[s.color])}
                    initial={false}
                    animate={{ scale: isOff ? 0.5 : 1, opacity: isOff ? 0.35 : 1 }}
                    transition={POP}
                  />
                  {s.name}
                </motion.button>
              </li>
            );
          })}
        </ul>
      </div>
      </Still>
    </MotionConfig>
  );
}
