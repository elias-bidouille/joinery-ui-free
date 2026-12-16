"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import { MORPH, POP, SETTLE, chartFill, formatCompactUsd, type ChartColor } from "@/components/joinery/chart-tooltip/chart-tooltip";
import { ChartLegend } from "@/components/joinery/chart-legend/chart-legend";
import { Skeleton } from "@/components/joinery/skeleton/skeleton";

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

// Each segment is a ring sector with rounded corners, a small even gap between two segments.
// Motion: on mount the segments fan out around the ring from the top, each to its place, and
// the total settles in the middle. Hovering a segment (or its legend row) grows it outward, dims
// the others and swaps the middle to its share with a soft blur. A segment switched off in the
// legend closes up and the others spread to fill the ring. Reduced motion jumps to the end.

export type DonutSegment = {
  key: string;
  name: string;
  value: number;
  color: ChartColor;
};

export type DonutChartProps = {
  /** Heading on the tray */
  title?: ReactNode;
  /** Muted text on the right of the heading, e.g. "Last 7 days" */
  period?: ReactNode;
  /** Replaces the period, e.g. a SegmentedControl */
  action?: ReactNode;
  /** The parts, largest first */
  data?: DonutSegment[];
  /** How the total and values read */
  format?: (n: number) => string;
  /** Line under the total in the middle */
  totalLabel?: ReactNode;
  /** Diameter of the ring in px */
  size?: number;
  /** Width of the ring in px */
  thickness?: number;
  /** Corner radius of each segment in px, capped to half the thickness. Default 4. */
  cornerRadius?: number;
  /** Gap between two segments in px. Default 3. */
  gap?: number;
  /** Segment highlighted at first render, as if hovered */
  defaultActive?: string;
  /** Skeleton while the data loads */
  loading?: boolean;
  /** Shown beside the ring when there is no data */
  emptyTitle?: ReactNode;
  emptyDescription?: ReactNode;
  /** Time runs: on arrival the segments fan out. false renders the chart still. Default true. */
  live?: boolean;
  className?: string;
};

/** First orders by channel, Northwind, last 7 days */
export const defaultDonutData: DonutSegment[] = [
  { key: "direct", name: "Direct", value: 4820, color: "blue" },
  { key: "organic", name: "Organic search", value: 3910, color: "purple" },
  { key: "referrals", name: "Referrals", value: 2240, color: "teal" },
  { key: "social", name: "Social", value: 1680, color: "pink" },
  { key: "email", name: "Email", value: 940, color: "neutral" },
];

/** Where a point of the ring sits: angle in radians clockwise from the top. */
function polar(c: number, r: number, a: number) {
  return `${(c + r * Math.sin(a)).toFixed(3)} ${(c - r * Math.cos(a)).toFixed(3)}`;
}

/**
 * A ring sector from angle a0 to a1 (radians, clockwise from the top), between radii r0 and r1,
 * with its four corners rounded by cr. The corners shrink when the sector is too short for them.
 */
export function ringSectorPath(c: number, r0: number, r1: number, a0: number, a1: number, cr: number) {
  const span = a1 - a0;
  if (span <= 0.0005 || r1 <= r0) return "";
  if (span >= Math.PI * 2 - 0.0005) {
    return `M${polar(c, r1, 0)} A${r1} ${r1} 0 1 1 ${polar(c, r1, Math.PI)} A${r1} ${r1} 0 1 1 ${polar(c, r1, 0)} Z M${polar(c, r0, 0)} A${r0} ${r0} 0 1 0 ${polar(c, r0, Math.PI)} A${r0} ${r0} 0 1 0 ${polar(c, r0, 0)} Z`;
  }
  const half = Math.sin(Math.min(span / 2, Math.PI / 2));
  const k = Math.max(0, Math.min(cr, (r1 - r0) / 2, (r0 * half) / (1 - half || 1)));
  if (k < 0.01) {
    const large = span > Math.PI ? 1 : 0;
    return `M${polar(c, r1, a0)} A${r1} ${r1} 0 ${large} 1 ${polar(c, r1, a1)} L${polar(c, r0, a1)} A${r0} ${r0} 0 ${large} 0 ${polar(c, r0, a0)} Z`;
  }
  const dO = Math.asin(k / (r1 - k));
  const dI = Math.asin(k / (r0 + k));
  const rO = Math.sqrt((r1 - k) ** 2 - k * k);
  const rI = Math.sqrt((r0 + k) ** 2 - k * k);
  const largeO = span - 2 * dO > Math.PI ? 1 : 0;
  const largeI = span - 2 * dI > Math.PI ? 1 : 0;
  return [
    `M${polar(c, rO, a0)}`,
    `A${k} ${k} 0 0 1 ${polar(c, r1, a0 + dO)}`,
    `A${r1} ${r1} 0 ${largeO} 1 ${polar(c, r1, a1 - dO)}`,
    `A${k} ${k} 0 0 1 ${polar(c, rO, a1)}`,
    `L${polar(c, rI, a1)}`,
    `A${k} ${k} 0 0 1 ${polar(c, r0, a1 - dI)}`,
    `A${r0} ${r0} 0 ${largeI} 0 ${polar(c, r0, a0 + dI)}`,
    `A${k} ${k} 0 0 1 ${polar(c, rI, a0)}`,
    "Z",
  ].join(" ");
}

type ArcProps = {
  c: number;
  r0: number;
  r1: number;
  a0: number;
  a1: number;
  cr: number;
  /** Fan out from the top on mount */
  fan: boolean;
  delay: number;
  className?: string;
  dim: boolean;
  onEnter: () => void;
  onLeave: () => void;
};

/** One segment: its angles and outer radius are springs, so it fans out, grows and closes up smoothly. */
function DonutArc({ c, r0, r1, a0, a1, cr, fan, delay, className, dim, onEnter, onLeave }: ArcProps) {
  const reduce = useReducedMotionSafe();
  // same first frame on server and client: closed at the top when it fans out, in place otherwise
  const start = useMotionValue(fan ? 0 : a0);
  const end = useMotionValue(fan ? 0 : a1);
  const outer = useMotionValue(r1);
  // the stagger only plays on arrival (a timestamp rather than a flag, so a dev double effect keeps it)
  const mountedAt = useRef<number | null>(null);
  useEffect(() => {
    mountedAt.current ??= performance.now();
    const wait = performance.now() - mountedAt.current < 100 ? delay : 0;
    if (reduce) {
      start.set(a0);
      end.set(a1);
      return;
    }
    const a = animate(start, a0, { ...MORPH, delay: wait });
    const b = animate(end, a1, { ...MORPH, delay: wait });
    return () => {
      a.stop();
      b.stop();
    };
  }, [a0, a1, delay, reduce, start, end]);
  useEffect(() => {
    if (reduce) {
      outer.set(r1);
      return;
    }
    const a = animate(outer, r1, POP);
    return () => a.stop();
  }, [r1, reduce, outer]);
  const ref = useRef<SVGPathElement>(null);
  const d = useTransform(() => ringSectorPath(c, r0, outer.get(), start.get(), Math.max(start.get(), end.get()), cr));
  // the path is written straight to the DOM on each frame, no React render per frame
  useMotionValueEvent(d, "change", (v) => ref.current?.setAttribute("d", v));
  return (
    <motion.path
      ref={ref}
      d={d.get()}
      className={cn(className, "cursor-pointer outline-none")}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      initial={false}
      animate={{ opacity: dim ? 0.35 : 1 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    />
  );
}

/** Parts of a total around a ring: the total in the middle, a segment's share on hover, a legend with shares. */
export function DonutChart({
  title = "First orders by channel",
  period = "Last 7 days",
  action,
  data = defaultDonutData,
  format = formatCompactUsd,
  totalLabel = "Total revenue",
  size = 148,
  thickness = 14,
  cornerRadius = 4,
  gap: gapPx = 3,
  defaultActive,
  loading = false,
  emptyTitle = "No data for this period",
  emptyDescription,
  live = true,
  className,
}: DonutChartProps) {
  const id = useId();
  const reduce = useReducedMotionSafe();
  const [hidden, setHidden] = useState<string[]>([]);
  const [hover, setHover] = useState<string | null>(null);
  const active = hover ?? defaultActive ?? null;

  const visible = data.filter((d) => !hidden.includes(d.key));
  const total = visible.reduce((sum, d) => sum + Math.max(0, d.value), 0);
  const empty = !loading && data.every((d) => !d.value);
  const share = (v: number) => (total ? `${Math.round((v / total) * 100)}%` : "0%");
  const activeSeg = active ? visible.find((d) => d.key === active) : undefined;

  const c = size / 2;
  const r = (size - thickness - 6) / 2;
  const r0 = r - thickness / 2;
  const r1 = r + thickness / 2;
  // the gap is even in px: an angle at the middle of the ring
  const gapA = visible.length > 1 ? gapPx / r : 0;

  function toggle(key: string) {
    setHidden((list) => (list.includes(key) ? list.filter((k) => k !== key) : data.length - list.length > 1 ? [...list, key] : list));
  }

  let acc = 0;
  const arcs = data.map((d) => {
    const off = hidden.includes(d.key);
    const frac = total && !off ? Math.max(0, d.value) / total : 0;
    const from = acc * Math.PI * 2;
    acc += frac;
    const to = acc * Math.PI * 2;
    // a closed segment collapses to the middle of its slot, so it shrinks in place
    const mid = (from + to) / 2;
    const a0 = frac ? Math.min(mid - 0.004, from + gapA / 2) : mid;
    const a1 = frac ? Math.max(mid + 0.004, to - gapA / 2) : mid;
    return { ...d, off, a0, a1 };
  });

  return (
    <MotionConfig reducedMotion="user">
      <div data-slot="donut-chart" className={cn("flex w-full max-w-110 flex-col rounded-xl bg-tray p-1", className)}>
        <div className="flex min-h-9 items-center justify-between gap-3 pt-1.5 pr-2.5 pb-2 pl-3">
          <h3 id={`${id}-title`} className="text-body font-medium text-ink">
            {title}
          </h3>
          {action ?? (period ? <span className="text-small text-muted-foreground">{period}</span> : null)}
        </div>

        <div className="flex items-center gap-6 rounded-lg bg-surface py-4 pr-4.5 pl-5 shadow-card">
          <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg viewBox={`0 0 ${size} ${size}`} className="size-full overflow-visible" role="img" aria-labelledby={`${id}-title`} aria-describedby={`${id}-summary`} aria-busy={loading || undefined}>
              {/* the track: the ring while loading or empty; it fades out once the segments draw in */}
              <motion.circle
                cx={c}
                cy={c}
                r={r}
                fill="none"
                className="stroke-border"
                strokeWidth={thickness}
                initial={{ opacity: 0 }}
                animate={{ opacity: loading || empty ? (loading && !reduce ? [1, 0.55, 1] : 1) : 0 }}
                transition={loading && !reduce ? { duration: 1.8, repeat: Infinity, ease: "easeInOut", delay: 0.3 } : { duration: 0.3 }}
              />
              {!loading && !empty
                ? arcs.map((a, i) => (
                    <DonutArc
                      key={a.key}
                      c={c}
                      r0={r0}
                      r1={active === a.key ? r1 + 3 : r1}
                      a0={a.a0}
                      a1={a.a1}
                      cr={cornerRadius}
                      fan={live}
                      delay={0.05 + i * 0.05}
                      className={chartFill[a.color]}
                      dim={!!active && active !== a.key}
                      onEnter={() => setHover(a.key)}
                      onLeave={() => setHover(null)}
                    />
                  ))
                : null}
            </svg>

            {/* the middle: the total, or the share of the segment under the pointer */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              {loading ? (
                <div className="flex flex-col items-center gap-1.5">
                  <Skeleton className="h-4 w-14" />
                  <Skeleton className="h-2.5 w-16" />
                </div>
              ) : (
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={activeSeg ? activeSeg.key : "total"}
                    className="flex flex-col items-center gap-0.5"
                    initial={live ? { opacity: 0, y: 4, filter: "blur(3px)" } : false}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -4, filter: "blur(3px)", transition: { duration: 0.12 } }}
                    transition={SETTLE}
                  >
                    <span className="text-title font-semibold text-ink tabular-nums">{activeSeg ? share(activeSeg.value) : format(total)}</span>
                    <span className="text-small max-w-24 truncate text-muted-foreground">{activeSeg ? activeSeg.name : totalLabel}</span>
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            {loading ? (
              <div className="flex flex-col" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex h-7 items-center gap-2.5">
                    <Skeleton className="size-2 rounded-xs" />
                    <Skeleton className="h-2.5 w-20" />
                    <Skeleton className="ml-auto h-2.5 w-10" />
                  </div>
                ))}
              </div>
            ) : empty ? (
              <motion.div className="flex flex-col gap-0.5" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={SETTLE}>
                <p className="text-body font-medium text-ink">{emptyTitle}</p>
                {emptyDescription ? <p className="text-small text-muted-foreground">{emptyDescription}</p> : null}
              </motion.div>
            ) : (
              <ChartLegend
                layout="list"
                aria-label={`${typeof title === "string" ? title : "Chart"} legend`}
                items={data.map((d) => ({ key: d.key, name: d.name, color: d.color, value: format(d.value), share: hidden.includes(d.key) ? "" : share(d.value) }))}
                hidden={hidden}
                onToggle={toggle}
                onHighlight={setHover}
                highlighted={active}
              />
            )}
          </div>

          <p id={`${id}-summary`} className="sr-only">
            {loading ? "Loading" : empty ? "No data" : `Total ${format(total)}. ${visible.map((d) => `${d.name} ${format(d.value)}, ${share(d.value)}`).join(". ")}`}
          </p>
        </div>
      </div>
    </MotionConfig>
  );
}
