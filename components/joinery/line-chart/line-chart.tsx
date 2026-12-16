"use client";

import { useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";
import {
  ChartEmpty,
  ChartTooltip,
  GLIDE,
  MORPH,
  POP,
  SETTLE,
  SWEEP,
  chartStroke,
  chartSwatch,
  chartText,
  formatChange,
  formatCompactUsd,
  linearPath,
  niceMax,
  smoothPath,
  useChartWidth,
  type ChartColor,
  type ChartDatum,
  type ChartPoint,
  type ChartSeries,
  type ChartTooltipRow,
} from "@/components/joinery/chart-tooltip/chart-tooltip";
import { ChartLegend, useHiddenSeries, type ChartLegendItem } from "@/components/joinery/chart-legend/chart-legend";
import { Skeleton } from "@/components/joinery/skeleton/skeleton";
import { revenueData, revenueSeries } from "./line-chart-data";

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

// Motion: on mount the lines (and areas) sweep open from left to right. New data morphs every
// line to its new shape on a weighted spring while the axis labels crossfade to the new scale.
// Legend entries switch a series off: its line fades and the axis rescales to the lines left
// (stacked areas fold their layer down). The guide, dots and tooltip glide on a spring and snap
// to the nearest day, and the day under the guide lights up on the axis. Reduced motion keeps
// fades only.

export type SeriesChartProps = {
  /** Heading on the tray */
  title?: ReactNode;
  /** Muted text on the right of the heading, e.g. "Last 7 days" */
  period?: ReactNode;
  /** Replaces the period, e.g. a SegmentedControl for the range */
  action?: ReactNode;
  /** One entry per day, in order */
  data?: ChartDatum[];
  /** Lines drawn, first on top */
  series?: ChartSeries[];
  /** How tooltip and legend values read */
  format?: (n: number) => string;
  /** How the y axis reads. Default: `format`. */
  axisFormat?: (n: number) => string;
  /** smooth: a curve that never overshoots the data. linear: straight segments. */
  curve?: "smooth" | "linear";
  /** Draw the previous period dashed when the data has one. Default true. */
  compare?: boolean;
  /** Name of the comparison in the legend and tooltip */
  compareLabel?: string;
  /** Top of the y axis. Default: a round number above the highest value. */
  max?: number;
  /** Indexes of the labels shown under the chart. Default: all of them up to 8 points, else first, middle and last. */
  xTicks?: number[];
  /** Plot height in px */
  height?: number;
  /** Point shown with the guide and tooltip at first render, as if hovered */
  defaultActive?: number;
  /** Show the legend on the tray. Default true. */
  legend?: boolean;
  /** Skeleton while the data loads */
  loading?: boolean;
  /** Shown over the plot when there is no data */
  emptyTitle?: ReactNode;
  emptyDescription?: ReactNode;
  /** Time runs: on arrival the lines sweep in. false renders the chart still. Default true. */
  live?: boolean;
  className?: string;
};

type BaseProps = SeriesChartProps & {
  /** line: strokes only. area: a soft gradient under each line. */
  kind: "line" | "area";
  /** Areas sit on top of each other and add up */
  stacked?: boolean;
  slot: string;
};

const INSET = 8;
const PREVIOUS = "__previous";

/** Day ticks: every label when they fit, else first, middle and last. */
function defaultTicks(count: number) {
  if (count <= 0) return [];
  if (count <= 8) return Array.from({ length: count }, (_, i) => i);
  return [0, Math.floor((count - 1) / 2), count - 1];
}

/** A plain id for SVG references (useId has characters url() does not take) */
const svgId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "");

/** Shared engine of LineChart and AreaChart: plain SVG, real pixels, a hover guide and tooltip. */
export function SeriesChart({
  kind,
  stacked = false,
  slot,
  title,
  period,
  action,
  data = [],
  series = [],
  format = formatCompactUsd,
  axisFormat,
  curve = "smooth",
  compare = true,
  compareLabel = "Previous period",
  max,
  xTicks,
  height = 160,
  defaultActive,
  legend = true,
  loading = false,
  emptyTitle,
  emptyDescription,
  live = true,
  className,
}: BaseProps) {
  const id = useId();
  const gid = svgId(id);
  const reduce = useReducedMotionSafe();
  const animated = live && !reduce;
  const [plotRef, width] = useChartWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(defaultActive ?? null);
  const [hidden, toggle] = useHiddenSeries(series.map((s) => s.key));
  const [previousOff, setPreviousOff] = useState(false);
  const fmtAxis = axisFormat ?? format;

  const count = data.length;
  const visible = series.filter((s) => !hidden.includes(s.key));
  const value = (d: ChartDatum, key: string) => d.values[key] ?? 0;
  const empty = !loading && (count === 0 || data.every((d) => series.every((s) => !value(d, s.key))));
  const hasPrevious = compare && data.some((d) => d.previous && Object.keys(d.previous).length);
  const showPrevious = hasPrevious && !previousOff;

  // stacked: each layer sits on the ones before it (the first series at the bottom); a hidden one folds to nothing
  const lower: Record<string, number[]> = {};
  const upper: Record<string, number[]> = {};
  if (stacked) {
    const acc = data.map(() => 0);
    for (const s of series) {
      lower[s.key] = [...acc];
      if (!hidden.includes(s.key)) data.forEach((d, i) => (acc[i] += value(d, s.key)));
      upper[s.key] = [...acc];
    }
  }
  const previousTotal = (d: ChartDatum) => visible.reduce((sum, s) => sum + (d.previous?.[s.key] ?? 0), 0);

  // the axis follows what is on screen, so hiding a tall series lets the others grow
  const highest = Math.max(
    0,
    ...data.flatMap((d) => (stacked ? [visible.reduce((sum, s) => sum + value(d, s.key), 0)] : visible.map((s) => value(d, s.key)))),
    ...(showPrevious ? data.flatMap((d) => (stacked ? [previousTotal(d)] : visible.map((s) => d.previous?.[s.key] ?? 0))) : []),
  );
  const top = max ?? niceMax(highest);
  const inner = height - INSET * 2;
  const base = INSET + inner;
  const ticks = xTicks ?? defaultTicks(count);
  const xPct = (i: number) => (count <= 1 ? 50 : (i / (count - 1)) * 100);
  const px = (i: number) => (xPct(i) / 100) * width;
  const py = (v: number) => base - (Math.min(Math.max(v, 0), top) / top) * inner;
  const at = active !== null && active < count && width && !empty && !loading ? active : null;
  const draw = curve === "smooth" ? smoothPath : linearPath;
  // paths are drawn on a fixed 1000 wide canvas stretched to the plot (strokes keep their width),
  // so a resize never changes them and only new data morphs
  const vx = (i: number) => xPct(i) * 10;
  const morph = animated ? MORPH : { duration: 0 };

  const linePoints = (s: ChartSeries): ChartPoint[] => data.map((d, i) => ({ x: vx(i), y: py(stacked ? upper[s.key][i] : value(d, s.key)) }));
  const areaPath = (s: ChartSeries) => {
    const topPts = linePoints(s);
    const bottomPts = stacked ? data.map((_, i) => ({ x: vx(i), y: py(lower[s.key][i]) })).reverse() : [{ x: vx(count - 1), y: base }, { x: vx(0), y: base }];
    const back = stacked ? draw(bottomPts).replace(/^M/, "L") : linearPath(bottomPts).replace(/^M/, "L");
    return `${draw(topPts)} ${back} Z`;
  };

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

  // tooltip: one row per series shown, its change against the previous period, then the comparison
  const datum = at !== null ? data[at] : null;
  const rows: ChartTooltipRow[] = datum
    ? visible.map((s) => ({
        key: s.key,
        name: s.name,
        color: s.color,
        value: format(value(datum, s.key)),
        change: showPrevious ? (formatChange(value(datum, s.key), datum.previous?.[s.key]) ?? undefined) : undefined,
      }))
    : [];
  if (datum && showPrevious && datum.previous && (visible.length === 1 || stacked)) {
    rows.push({
      key: PREVIOUS,
      name: datum.previousLabel ?? compareLabel,
      color: visible.length === 1 ? visible[0].color : "neutral",
      value: format(previousTotal(datum)),
      dashed: true,
    });
  }
  const footer = datum && stacked && visible.length > 1 ? { name: "Total", value: format(visible.reduce((sum, s) => sum + value(datum, s.key), 0)) } : undefined;

  // the tooltip keeps clear of the lines: above the highest point when it fits, else under the lowest
  const tipH = 30 + rows.length * 20 + (footer ? 26 : 0);
  const dotYs = datum
    ? [
        ...visible.map((s) => py(stacked ? upper[s.key][at as number] : value(datum, s.key))),
        // the dashed previous period counts too, so the card never sits on it
        ...(showPrevious ? (stacked ? [py(previousTotal(datum))] : visible.map((s) => py(datum.previous?.[s.key] ?? 0))) : []),
      ]
    : [];
  const tipY = !dotYs.length
    ? 0
    : Math.min(...dotYs) - 14 - tipH >= 0
      ? Math.min(...dotYs) - 14 - tipH
      : Math.max(0, Math.min(Math.max(...dotYs) + 14, height - tipH + 4));

  const legendItems: ChartLegendItem[] = series.map((s) => ({ key: s.key, name: s.name, color: s.color, value: format(data.reduce((sum, d) => sum + value(d, s.key), 0)) }));
  if (hasPrevious) {
    legendItems.push({
      key: PREVIOUS,
      name: compareLabel,
      color: series.length === 1 ? series[0].color : "neutral",
      dashed: true,
      value: format(data.reduce((sum, d) => sum + previousTotal(d), 0)),
    });
  }

  const sweepFrom = { clipPath: "inset(-12px 100% -12px -12px)" };
  const sweepTo = { clipPath: "inset(-12px -12px -12px -12px)" };
  const yLabels = empty || loading ? [] : [top, top / 2, 0];
  const longest = yLabels.reduce((a, v) => (fmtAxis(v).length > a.length ? fmtAxis(v) : a), "");

  return (
    <MotionConfig reducedMotion="user">
      <div data-slot={slot} className={cn("flex w-full max-w-140 flex-col rounded-xl bg-tray p-1", className)}>
        <div className="flex min-h-9 items-center justify-between gap-3 pt-1.5 pr-2.5 pb-2 pl-3">
          <h3 id={`${id}-title`} className="text-body font-medium text-ink">
            {title}
          </h3>
          {action ?? (period ? <span className="text-small text-muted-foreground">{period}</span> : null)}
        </div>

        <div className="rounded-lg bg-surface px-4 pt-4 pb-3 shadow-card">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2">
            {/* y axis: an invisible copy of the widest label sizes the column */}
            <div className={cn("text-small relative text-right text-muted-foreground tabular-nums", loading && "w-7")} style={{ height }} aria-hidden>
              {loading ? (
                [0, 0.5, 1].map((f) => <Skeleton key={f} className="absolute right-0 h-2.5 w-7 -translate-y-1/2" style={{ top: INSET + inner * f }} />)
              ) : (
                <>
                  <span className="invisible block h-0 overflow-hidden">{longest || "0"}</span>
                  {yLabels.map((v, i) => (
                    <AnimatePresence key={i} initial={false} mode="popLayout">
                      <motion.span
                        key={fmtAxis(v)}
                        initial={{ opacity: 0, y: 5, filter: "blur(2px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        exit={{ opacity: 0, y: -5, filter: "blur(2px)", transition: { duration: 0.15 } }}
                        transition={SETTLE}
                        className="absolute right-0 -translate-y-1/2 whitespace-nowrap"
                        style={{ top: INSET + (inner * i) / 2 }}
                      >
                        {fmtAxis(v)}
                      </motion.span>
                    </AnimatePresence>
                  ))}
                </>
              )}
            </div>

            <div
              ref={plotRef}
              role="img"
              tabIndex={empty || loading ? -1 : 0}
              aria-labelledby={`${id}-title`}
              aria-describedby={`${id}-summary`}
              aria-busy={loading || undefined}
              onMouseMove={(e) => !empty && !loading && setActive(pointAt(e.clientX, e.currentTarget.getBoundingClientRect()))}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive((a) => a ?? count - 1)}
              onBlur={() => setActive(null)}
              onKeyDown={onKeyDown}
              className={cn("relative min-w-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-focus", !empty && !loading && "cursor-crosshair")}
              style={{ height }}
            >
              <svg className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
                {[0, 0.5, 1].map((f) => (
                  <line key={f} x1="0" x2="100" y1={INSET + inner * f} y2={INSET + inner * f} className="stroke-border" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                ))}
              </svg>

              {loading && width ? <LoadingShape kind={kind} width={width} height={height} /> : null}
              {empty ? <ChartEmpty title={emptyTitle} description={emptyDescription} /> : null}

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

              {width && !empty && !loading ? (
                <motion.div className="absolute inset-0" initial={live ? sweepFrom : false} animate={sweepTo} transition={animated ? SWEEP : { duration: 0 }}>
                  <svg className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" aria-hidden>
                    {kind === "area" ? (
                      <defs>
                        {series.map((s) => (
                          <linearGradient key={s.key} id={`${gid}-${s.key}`} x1="0" y1="0" x2="0" y2="1" className={chartText[s.color]}>
                            <stop offset="0%" stopColor="currentColor" stopOpacity={stacked ? 0.3 : 0.22} />
                            <stop offset="100%" stopColor="currentColor" stopOpacity={stacked ? 0.12 : 0} />
                          </linearGradient>
                        ))}
                      </defs>
                    ) : null}

                    {/* previous period, dashed, under the lines */}
                    {showPrevious
                      ? stacked
                        ? (
                            <motion.path
                              initial={false}
                              animate={{ d: draw(data.map((d, i) => ({ x: vx(i), y: py(previousTotal(d)) }))) }}
                              transition={{ d: morph }}
                              fill="none"
                              className="stroke-border-strong"
                              strokeWidth={1.5}
                              vectorEffect="non-scaling-stroke"
                              strokeDasharray="4 4"
                              strokeLinecap="round"
                            />
                          )
                        : series.map((s) => (
                            <motion.path
                              key={s.key}
                              initial={false}
                              animate={{ d: draw(data.map((d, i) => ({ x: vx(i), y: py(d.previous?.[s.key] ?? 0) }))), opacity: hidden.includes(s.key) ? 0 : series.length === 1 ? 0.55 : 0.4 }}
                              transition={{ d: morph, opacity: { duration: 0.2 } }}
                              fill="none"
                              className={chartStroke[s.color]}
                              strokeWidth={1.5}
                              vectorEffect="non-scaling-stroke"
                              strokeDasharray="4 4"
                              strokeLinecap="round"
                            />
                          ))
                      : null}

                    {kind === "area"
                      ? [...series].reverse().map((s) => (
                          <motion.path
                            key={s.key}
                            initial={false}
                            animate={{ d: areaPath(s), opacity: !stacked && hidden.includes(s.key) ? 0 : 1 }}
                            transition={{ d: morph, opacity: { duration: 0.2 } }}
                            fill={`url(#${gid}-${s.key})`}
                          />
                        ))
                      : null}

                    {[...series].reverse().map((s) => (
                      <motion.path
                        key={s.key}
                        initial={false}
                        animate={{ d: draw(linePoints(s)), opacity: hidden.includes(s.key) ? 0 : 1 }}
                        transition={{ d: morph, opacity: { duration: hidden.includes(s.key) ? 0.18 : 0.25, ease: "easeOut" } }}
                        fill="none"
                        className={chartStroke[s.color]}
                        strokeWidth={2}
                        vectorEffect="non-scaling-stroke"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                    ))}
                  </svg>
                </motion.div>
              ) : null}

              <AnimatePresence>
                {at !== null && datum
                  ? visible.map((s) => (
                      <motion.span
                        key={s.key}
                        aria-hidden
                        className={cn("pointer-events-none absolute top-0 left-0 -mt-1 -ml-1 size-2 rounded-full ring-2 ring-surface", chartSwatch[s.color])}
                        initial={{ x: px(at), y: py(stacked ? upper[s.key][at] : value(datum, s.key)), scale: 0, opacity: 0 }}
                        animate={{ x: px(at), y: py(stacked ? upper[s.key][at] : value(datum, s.key)), scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0, transition: { duration: 0.12 } }}
                        transition={{ x: GLIDE, y: GLIDE, scale: POP, opacity: { duration: 0.12 } }}
                      />
                    ))
                  : null}
              </AnimatePresence>

              <ChartTooltip open={at !== null} x={at !== null ? px(at) : 0} y={tipY} flip={at !== null && xPct(at) > 55} title={datum?.label} rows={rows} footer={footer} />
            </div>

            <span aria-hidden />
            <div className="text-small relative h-4 text-muted-foreground" aria-hidden>
              {loading
                ? defaultTicks(7).map((i) => <Skeleton key={i} className={cn("absolute top-1 h-2.5 w-9", i === 6 ? "right-0" : i ? "-translate-x-1/2" : "left-0")} style={i && i < 6 ? { left: `${(i / 6) * 100}%` } : undefined} />)
                : empty
                  ? null
                  : (
                      <AnimatePresence initial={false} mode="popLayout">
                        {ticks.map((i) => (
                          <motion.span
                            key={`${i}-${data[i]?.label}`}
                            initial={{ opacity: 0, y: 3 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -3, transition: { duration: 0.12 } }}
                            transition={SETTLE}
                            className={cn("absolute top-0 whitespace-nowrap", i === 0 ? "left-0" : i === count - 1 ? "right-0" : "-translate-x-1/2")}
                            style={i === 0 || i === count - 1 ? undefined : { left: `${xPct(i)}%` }}
                          >
                            {data[i]?.label}
                          </motion.span>
                        ))}
                      </AnimatePresence>
                    )}
              {/* the day under the guide, in ink over the ticks, glides with it */}
              <AnimatePresence>
                {at !== null && datum ? (
                  <motion.span
                    key="active-day"
                    className="pointer-events-none absolute top-0 left-0"
                    initial={{ x: px(at), opacity: 0 }}
                    animate={{ x: px(at), opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ x: GLIDE, opacity: { duration: 0.15 } }}
                  >
                    <motion.span
                      className="block rounded-sm bg-surface px-1 font-medium whitespace-nowrap text-ink"
                      initial={false}
                      animate={{ x: at === 0 ? "-4px" : at === count - 1 ? "calc(-100% + 4px)" : "-50%" }}
                      transition={GLIDE}
                    >
                      {datum.label}
                    </motion.span>
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </div>
          </div>

          <p id={`${id}-summary`} className="sr-only">
            {loading ? "Loading" : empty ? "No data" : series.map((s) => `${s.name}: ${data.map((d) => `${d.label} ${format(value(d, s.key))}`).join(", ")}`).join(". ")}
          </p>
        </div>

        {legend ? (
          loading ? (
            <div className="flex h-7 items-center gap-4 pr-2.5 pl-3" aria-hidden>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-2.5 w-16" />
              ))}
            </div>
          ) : !empty && legendItems.length ? (
            <ChartLegend
              className="pt-1 pr-2.5 pb-0.5 pl-1.5"
              items={legendItems}
              hidden={[...hidden, ...(previousOff ? [PREVIOUS] : [])]}
              onToggle={(key) => (key === PREVIOUS ? setPreviousOff((o) => !o) : toggle(key))}
            />
          ) : null
        ) : null}
      </div>
    </MotionConfig>
  );
}

/** A quiet placeholder shape that breathes while the data loads. */
function LoadingShape({ kind, width, height }: { kind: "line" | "area"; width: number; height: number }) {
  const reduce = useReducedMotionSafe();
  const inner = height - INSET * 2;
  const pts = [0.42, 0.55, 0.48, 0.62, 0.58, 0.7, 0.66].map((f, i) => ({ x: (i / 6) * width, y: INSET + inner * (1 - f) }));
  const line = smoothPath(pts);
  return (
    <motion.svg
      aria-hidden
      className="absolute inset-0 size-full overflow-visible"
      viewBox={`0 0 ${width} ${height}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: reduce ? 1 : [1, 0.55, 1] }}
      transition={reduce ? { duration: 0.3 } : { duration: 1.8, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
    >
      {kind === "area" ? <path d={`${line} L${width} ${INSET + inner} L0 ${INSET + inner} Z`} className="fill-subtle" /> : null}
      <path d={line} fill="none" className="stroke-border" strokeWidth={2} strokeLinecap="round" />
    </motion.svg>
  );
}

export type LineChartProps = SeriesChartProps;

/** One or several series over dates: a hover guide, a tooltip, a legend that hides series, and the previous period dashed. */
export function LineChart({ title = "Revenue", period = "Last 7 days", data = revenueData, series = revenueSeries, ...props }: LineChartProps) {
  return <SeriesChart kind="line" slot="line-chart" title={title} period={period} data={data} series={series} {...props} />;
}

export type { ChartColor, ChartDatum, ChartSeries };
