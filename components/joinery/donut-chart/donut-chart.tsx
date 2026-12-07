"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { MORPH, POP, SETTLE, chartStroke, formatCompactUsd, type ChartColor } from "@/components/joinery/chart-tooltip/chart-tooltip";
import { ChartLegend } from "@/components/joinery/chart-legend/chart-legend";
import { Skeleton } from "@/components/joinery/skeleton/skeleton";

// Motion: on mount the segments fan out around the ring from the top, each to its place, and
// the total settles in the middle. Hovering a segment (or its legend row) thickens it, dims the
// others and swaps the middle to its share with a soft blur. A segment switched off in the
// legend closes up and the others spread to fill the ring. Reduced motion keeps fades only.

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

/** Gap between two segments, in px along the ring */
const GAP = 2;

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
  defaultActive,
  loading = false,
  emptyTitle = "No data for this period",
  emptyDescription,
  live = true,
  className,
}: DonutChartProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const animated = live && !reduce;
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
  const C = 2 * Math.PI * r;
  const gap = visible.length > 1 ? GAP : 0;

  function toggle(key: string) {
    setHidden((list) => (list.includes(key) ? list.filter((k) => k !== key) : data.length - list.length > 1 ? [...list, key] : list));
  }

  let acc = 0;
  const arcs = data.map((d) => {
    const off = hidden.includes(d.key);
    const frac = total && !off ? Math.max(0, d.value) / total : 0;
    const start = acc * C;
    acc += frac;
    const len = frac ? Math.max(0.5, frac * C - gap) : 0;
    return { ...d, off, start, len };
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
              {/* the track: the ring while loading or empty, a hairline under the segments otherwise */}
              <motion.circle
                cx={c}
                cy={c}
                r={r}
                fill="none"
                className={loading || empty ? "stroke-border" : "stroke-subtle"}
                strokeWidth={thickness}
                initial={{ opacity: 0 }}
                animate={{ opacity: loading && !reduce ? [1, 0.55, 1] : 1 }}
                transition={loading && !reduce ? { duration: 1.8, repeat: Infinity, ease: "easeInOut", delay: 0.3 } : { duration: 0.3 }}
              />
              {!loading && !empty
                ? arcs.map((a, i) => (
                    <motion.circle
                      key={a.key}
                      cx={c}
                      cy={c}
                      r={r}
                      fill="none"
                      transform={`rotate(-90 ${c} ${c})`}
                      className={cn(chartStroke[a.color], "cursor-pointer outline-none")}
                      pointerEvents="stroke"
                      onMouseEnter={() => setHover(a.key)}
                      onMouseLeave={() => setHover(null)}
                      initial={animated ? { strokeDasharray: `0 ${C}`, strokeDashoffset: 0, strokeWidth: thickness, opacity: 1 } : false}
                      animate={{
                        strokeDasharray: `${a.len} ${C}`,
                        strokeDashoffset: -a.start,
                        strokeWidth: active === a.key ? thickness + 4 : thickness,
                        opacity: active && active !== a.key ? 0.4 : 1,
                      }}
                      transition={{
                        strokeDasharray: { ...MORPH, delay: animated ? 0.05 + i * 0.04 : 0 },
                        strokeDashoffset: { ...MORPH, delay: animated ? 0.05 + i * 0.04 : 0 },
                        strokeWidth: POP,
                        opacity: { duration: 0.2, ease: "easeOut" },
                      }}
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
                    initial={animated ? { opacity: 0, y: 4, filter: "blur(3px)" } : false}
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
