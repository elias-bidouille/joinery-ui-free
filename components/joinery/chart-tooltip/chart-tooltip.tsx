"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

// The shared parts of the Joinery charts (line, bar, area, donut, sparkline): the palette, the
// tooltip, the scale and path helpers. Charts stay plain SVG, no chart library.
//
// Motion: the tooltip pops in from a soft blur next to the guide, then glides from point to point
// on a spring; past the middle of the plot it slides over to the other side of the guide instead
// of jumping. Reduced motion keeps fades only.

export const POP: Transition = { type: "spring", stiffness: 520, damping: 34, mass: 0.65 };
export const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
export const SETTLE: Transition = { type: "spring", stiffness: 420, damping: 36 };
/** Data morphs a touch slower than UI, so the eye can follow each shape to its new place. */
export const MORPH: Transition = { type: "spring", stiffness: 170, damping: 26, mass: 1 };
/** Bars: about 800 ms with a hint of overshoot, enough to feel weight */
export const FILL: Transition = { type: "spring", stiffness: 150, damping: 20, mass: 1 };
/** Lines and areas sweep open from the left on mount */
export const SWEEP: Transition = { duration: 0.95, ease: [0.22, 1, 0.36, 1] };

/** Palette tokens a series can use. "neutral" is the quiet grey for a minor series or "Other". */
export type ChartColor = "blue" | "pink" | "purple" | "teal" | "green" | "amber" | "orange" | "red" | "cyan" | "neutral";

/** One series of a chart: a key into the data, a name for the legend and tooltip, a colour. */
export type ChartSeries = { key: string; name: string; color: ChartColor };

/** One point of a chart over time or categories: a value per series key. */
export type ChartDatum = {
  /** Day or category, e.g. "Nov 7" or "Organic search" */
  label: string;
  /** Value per series key */
  values: Record<string, number>;
  /** Same day of the previous period, per series key. Drawn dashed when the chart compares. */
  previous?: Record<string, number>;
  /** Label of that previous day, e.g. "Oct 31" */
  previousLabel?: string;
};

export const chartSwatch: Record<ChartColor, string> = {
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

export const chartStroke: Record<ChartColor, string> = {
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

export const chartFill: Record<ChartColor, string> = {
  blue: "fill-blue",
  pink: "fill-pink",
  purple: "fill-purple",
  teal: "fill-teal",
  green: "fill-green",
  amber: "fill-amber",
  orange: "fill-orange",
  red: "fill-red",
  cyan: "fill-cyan",
  neutral: "fill-border-strong",
};

/** Text colour of a palette token, for gradient stops drawn with currentColor. */
export const chartText: Record<ChartColor, string> = {
  blue: "text-blue",
  pink: "text-pink",
  purple: "text-purple",
  teal: "text-teal",
  green: "text-green",
  amber: "text-amber",
  orange: "text-orange",
  red: "text-red",
  cyan: "text-cyan",
  neutral: "text-border-strong",
};

/** The colour key of a series: a square, or a short dashed line for a comparison. */
export function ChartSwatch({ color, dashed = false, className }: { color: ChartColor; dashed?: boolean; className?: string }) {
  if (dashed) {
    return (
      <svg aria-hidden viewBox="0 0 10 8" className={cn("h-2 w-2.5 shrink-0 overflow-visible", className)}>
        <line x1="0" x2="10" y1="4" y2="4" className={chartStroke[color]} strokeWidth="2" strokeDasharray="3 2" />
      </svg>
    );
  }
  return <span aria-hidden className={cn("size-2 shrink-0 rounded-xs", chartSwatch[color], className)} />;
}

/* Numbers */

/** $6k, $12.4k, $940 */
export function formatCompactUsd(n: number) {
  if (Math.abs(n) >= 1000) return `$${+(n / 1000).toFixed(1)}k`;
  return `$${Math.round(n)}`;
}

/** 1,284 */
export function formatNumber(n: number) {
  return Math.round(n).toLocaleString("en-US");
}

/** +8.3% between a value and its previous one, or null without a previous one. */
export function formatChange(value: number, previous: number | undefined) {
  if (previous === undefined || previous === 0) return null;
  const pct = ((value - previous) / previous) * 100;
  const rounded = Math.abs(pct) >= 10 ? Math.round(pct) : +pct.toFixed(1);
  return `${rounded > 0 ? "+" : rounded < 0 ? "-" : ""}${Math.abs(rounded)}%`;
}

/** A round top for the axis, close above the data, whose half reads well too ($16k, $8k). */
export function niceMax(n: number) {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  return ([1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find((m) => m * p >= n) ?? 10) * p;
}

/* Geometry */

export type ChartPoint = { x: number; y: number };

/** Straight segments through the points */
export function linearPath(pts: ChartPoint[]) {
  return pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
}

/**
 * A smooth curve through the points that never overshoots them (monotone cubic), so a peak in
 * the curve is a peak in the data. Works left to right and right to left.
 */
export function smoothPath(pts: ChartPoint[]) {
  const n = pts.length;
  if (n < 3) return linearPath(pts);
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x;
    m[i] = dx[i] === 0 ? 0 : (pts[i + 1].y - pts[i].y) / dx[i];
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) {
    t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  }
  t[n - 1] = m[n - 2];
  let d = `M${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const h = dx[i] / 3;
    d += ` C${(a.x + h).toFixed(2)} ${(a.y + t[i] * h).toFixed(2)} ${(b.x - h).toFixed(2)} ${(b.y - t[i + 1] * h).toFixed(2)} ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  }
  return d;
}

/** Width of an element, kept in sync with its size, so charts draw in real pixels at any width. */
export function useChartWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/* Tooltip */

export type ChartTooltipRow = {
  key: string;
  name: ReactNode;
  color: ChartColor;
  /** The value, already formatted */
  value: ReactNode;
  /** Change against the previous period, already formatted, e.g. "+8.3%" */
  change?: ReactNode;
  /** A comparison row: dashed swatch, muted value */
  dashed?: boolean;
};

export type ChartTooltipContentProps = {
  /** The date or category, e.g. "Nov 9" */
  title?: ReactNode;
  rows: ChartTooltipRow[];
  /** A last line under the rows, e.g. the total */
  footer?: { name: ReactNode; value: ReactNode };
  className?: string;
};

/** The tooltip card on its own: the date, one row per series with its value and change. */
export function ChartTooltipContent({ title, rows, footer, className }: ChartTooltipContentProps) {
  return (
    <div data-slot="chart-tooltip" className={cn("w-max max-w-64 min-w-40 rounded-lg bg-overlay p-2 shadow-popover", className)}>
      {title ? <p className="text-small px-0.5 pb-1.5 font-medium text-ink">{title}</p> : null}
      <div className="flex flex-col gap-1">
        {rows.map((r) => (
          <div key={r.key} className="text-small flex items-center gap-1.5 px-0.5">
            <ChartSwatch color={r.color} dashed={r.dashed} />
            <span className="min-w-0 flex-1 truncate pr-2 text-muted-foreground">{r.name}</span>
            <span className={cn("tabular-nums", r.dashed ? "text-muted-foreground" : "font-medium text-ink")}>{r.value}</span>
            {r.change ? <span className="w-10 shrink-0 text-right text-muted-foreground tabular-nums">{r.change}</span> : null}
          </div>
        ))}
      </div>
      {footer ? (
        <div className="text-small mt-1.5 flex items-center gap-1.5 border-t border-border px-0.5 pt-1.5">
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{footer.name}</span>
          <span className="font-medium text-ink tabular-nums">{footer.value}</span>
        </div>
      ) : null}
    </div>
  );
}

export type ChartTooltipProps = ChartTooltipContentProps & {
  /** Shown or not, e.g. while a point is hovered */
  open: boolean;
  /** Horizontal position of the guide in the plot, in px */
  x: number;
  /** Top of the tooltip in the plot, in px. Default 0. */
  y?: number;
  /** Sit on the left of the guide instead of its right, e.g. past the middle of the plot */
  flip?: boolean;
  /** Gap between the guide and the tooltip, in px */
  gap?: number;
};

/** The tooltip placed in a plot: it sits beside the guide and glides with it from point to point. */
export function ChartTooltip({ open, x, y = 0, flip = false, gap = 12, ...content }: ChartTooltipProps) {
  const left = flip ? x - gap : x + gap;
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open ? (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 z-10"
            initial={{ x: left, y }}
            animate={{ x: left, y }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ x: GLIDE, y: GLIDE }}
          >
            <motion.div initial={false} animate={{ x: flip ? "-100%" : "0%" }} transition={GLIDE}>
              <motion.div
                style={{ originX: flip ? 1 : 0, originY: 0 }}
                initial={{ opacity: 0, scale: 0.95, filter: "blur(4px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.97, filter: "blur(2px)" }}
                transition={POP}
              >
                <ChartTooltipContent {...content} />
              </motion.div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}

/* States shared by the charts */

/** Message centred over an empty plot; the axis stays so the card keeps its shape. */
export function ChartEmpty({ title = "No data for this period", description }: { title?: ReactNode; description?: ReactNode }) {
  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center px-6 text-center"
      initial={{ opacity: 0, y: 4, filter: "blur(3px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={SETTLE}
    >
      <div className="flex flex-col items-center gap-0.5 rounded-md bg-surface px-3 py-1.5">
        <p className="text-body font-medium text-ink">{title}</p>
        {description ? <p className="text-small max-w-72 text-muted-foreground">{description}</p> : null}
      </div>
    </motion.div>
  );
}
